-- MauqaHub Supabase PostgreSQL Schema & Row Level Security
-- Run this script in your Supabase SQL Editor to provision or safely upgrade
-- the jobs table, sync logs, and RLS policies without deleting existing data.

create extension if not exists "pgcrypto";

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Job', 'Internship', 'Scholarship')),
  title text not null check (char_length(trim(title)) > 0),
  company text not null check (char_length(trim(company)) > 0),
  country text not null check (char_length(trim(country)) > 0),
  city text not null check (char_length(trim(city)) > 0),
  province text not null default '',
  category text not null check (char_length(trim(category)) > 0),
  additional_categories text[] not null default '{}',
  subcategory text not null default '',
  job_type text not null check (char_length(trim(job_type)) > 0),
  experience_level text not null default 'All Levels',
  education text not null default '',
  salary text not null default '',
  eligibility text not null default '',
  posted_date date,
  deadline date,
  apply_url text not null check (char_length(trim(apply_url)) > 0),
  source_job_id text,
  source_name text not null default 'Official Source',
  source_url text not null default '',
  company_website text not null default '',
  recruitment_email text not null default '',
  email_verified boolean not null default false,
  thumbnail_url text not null default '',
  organization_logo_url text not null default '',
  description text not null check (char_length(trim(description)) > 0),
  is_remote boolean not null default false,
  verified boolean not null default true,
  verification_status text not null default 'verified' check (verification_status in ('verified', 'pending', 'flagged', 'rejected')),
  verification_notes text not null default '',
  manually_verified boolean not null default false,
  status text not null default 'active' check (status in ('active', 'expired', 'closed')),
  published boolean not null default true,
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Safe additive upgrades for existing installations (preserves all existing rows)
alter table public.jobs add column if not exists province text not null default '';
alter table public.jobs add column if not exists additional_categories text[] not null default '{}';
alter table public.jobs add column if not exists education text not null default '';
alter table public.jobs add column if not exists posted_date date;
alter table public.jobs add column if not exists source_job_id text;
alter table public.jobs add column if not exists source_name text not null default 'Official Source';
alter table public.jobs add column if not exists source_url text not null default '';
alter table public.jobs add column if not exists company_website text not null default '';
alter table public.jobs add column if not exists recruitment_email text not null default '';
alter table public.jobs add column if not exists email_verified boolean not null default false;
alter table public.jobs add column if not exists verification_status text not null default 'verified';
alter table public.jobs add column if not exists verification_notes text not null default '';
alter table public.jobs add column if not exists manually_verified boolean not null default false;
alter table public.jobs add column if not exists status text not null default 'active';
alter table public.jobs add column if not exists last_checked_at timestamptz;

create index if not exists idx_jobs_deadline on public.jobs (deadline asc nulls last);
create index if not exists idx_jobs_type on public.jobs (type);
create index if not exists idx_jobs_country on public.jobs (country);
create index if not exists idx_jobs_province on public.jobs (province);
create index if not exists idx_jobs_category on public.jobs (category);
create index if not exists idx_jobs_status on public.jobs (status);
create unique index if not exists idx_jobs_source_job_id
  on public.jobs (source_job_id)
  where source_job_id is not null and source_job_id <> '';

create table if not exists public.job_sync_logs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  trigger_type text not null default 'manual' check (trigger_type in ('manual', 'scheduled')),
  sources_checked text[] not null default '{}',
  fetched_count integer not null default 0,
  upserted_count integer not null default 0,
  auto_published_count integer not null default 0,
  flagged_count integer not null default 0,
  expired_marked_count integer not null default 0,
  errors jsonb not null default '[]'::jsonb
);

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.jobs enable row level security;
alter table public.job_sync_logs enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_mauqahub_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    or exists (
      select 1
      from public.admin_users a
      where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
$$;

drop policy if exists "Public can read published opportunities" on public.jobs;
create policy "Public can read published opportunities"
  on public.jobs
  for select
  to anon, authenticated
  using (published = true and verified = true and status = 'active');

drop policy if exists "Admins can read all opportunities" on public.jobs;
create policy "Admins can read all opportunities"
  on public.jobs
  for select
  to authenticated
  using (public.is_mauqahub_admin());

drop policy if exists "Admins can insert opportunities" on public.jobs;
create policy "Admins can insert opportunities"
  on public.jobs
  for insert
  to authenticated
  with check (public.is_mauqahub_admin());

drop policy if exists "Admins can update opportunities" on public.jobs;
create policy "Admins can update opportunities"
  on public.jobs
  for update
  to authenticated
  using (public.is_mauqahub_admin())
  with check (public.is_mauqahub_admin());

drop policy if exists "Admins can delete opportunities" on public.jobs;
create policy "Admins can delete opportunities"
  on public.jobs
  for delete
  to authenticated
  using (public.is_mauqahub_admin());

drop policy if exists "Admins can manage sync logs" on public.job_sync_logs;
create policy "Admins can manage sync logs"
  on public.job_sync_logs
  for all
  to authenticated
  using (public.is_mauqahub_admin())
  with check (public.is_mauqahub_admin());

drop policy if exists "No direct client access to admin_users" on public.admin_users;
create policy "No direct client access to admin_users"
  on public.admin_users
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- ---------------------------------------------------------------------------
-- Make yourself an admin (run AFTER creating the user in Supabase -> Authentication -> Users):
--   insert into public.admin_users (email) values ('you@example.com') on conflict do nothing;
-- ---------------------------------------------------------------------------
-- Allow the browser (static hosting) to ask "am I an admin?"
grant execute on function public.is_mauqahub_admin() to anon, authenticated;
