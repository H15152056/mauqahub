/**
 * Backend-free mode.
 *
 * The Express server (server.ts) provides /api/*. On static hosts (Netlify, Vercel static,
 * Cloudflare Pages, GitHub Pages ...) that server does not exist, which produced
 * "Request failed with status 404". This module re-implements the same operations in the
 * browser:
 *   - With VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY: reads/writes go to Supabase directly
 *     (Row Level Security in supabase/schema.sql keeps admin writes admin-only).
 *   - Without them: the public site shows the bundled sample catalog (read-only).
 */
import { SAMPLE_OPPORTUNITIES } from '../data/sampleJobs';
import {
  compareDeadlines,
  getTodayIsoDate,
  isSafeExternalUrl,
  isSafeHttpUrl,
  normalizeApplyUrl,
  OPPORTUNITY_TYPES,
  Opportunity,
  OpportunityInput,
  SyncLogEntry,
} from '../types/opportunity';
import type { AdminStatusResponse, AdminSyncStatusResponse, PublicJobsQuery } from './api';
import { deduplicateJobsClient, filterJobs, normalizeJobRecord } from './jobFilters';
import { getBrowserSupabase, HAS_CLIENT_SUPABASE } from './supabaseClient';

const NEEDS_SERVER =
  'This action needs the Node server (it fetches other websites). Host the app with "npm run build && npm start" (e.g. Render/Railway) to use it. Adding jobs by hand works everywhere.';
const NEEDS_SUPABASE =
  'Admin panel needs Supabase on static hosting: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your host settings, run supabase/schema.sql, then redeploy.';

function requireSupabase() {
  const sb = getBrowserSupabase();
  if (!sb) throw new Error(NEEDS_SUPABASE);
  return sb;
}

async function requireAdminSupabase() {
  const sb = requireSupabase();
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error('Session expired. Please log in again.');
  return sb;
}

function isPublicActive(job: Opportunity): boolean {
  const today = getTodayIsoDate();
  return (
    job.published && job.verified && (job.status || 'active') === 'active' && (!job.deadline || job.deadline >= today)
  );
}

function sortPublic(jobs: Opportunity[]): Opportunity[] {
  return [...jobs].sort((a, b) => {
    const cmp = compareDeadlines(a.deadline, b.deadline);
    if (cmp !== 0) return cmp;
    return b.created_at.localeCompare(a.created_at);
  });
}

async function loadPublicCatalog(): Promise<Opportunity[]> {
  const sb = getBrowserSupabase();
  if (sb) {
    const today = getTodayIsoDate();
    const { data, error } = await sb
      .from('jobs')
      .select('*')
      .eq('published', true)
      .eq('verified', true)
      .or(`deadline.is.null,deadline.gte.${today}`);
    if (error) throw new Error(error.message);
    return sortPublic(((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord).filter(isPublicActive));
  }
  return sortPublic(SAMPLE_OPPORTUNITIES.map(normalizeJobRecord).filter(isPublicActive));
}

export async function staticFetchPublic(query: PublicJobsQuery): Promise<{ jobs: Opportunity[]; total: number }> {
  const jobs = filterJobs(await loadPublicCatalog(), query);
  return { jobs, total: jobs.length };
}

export async function staticFetchPublicCatalog(): Promise<Opportunity[]> {
  return loadPublicCatalog();
}

export async function staticFetchById(id: string): Promise<Opportunity> {
  const sb = getBrowserSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('jobs')
      .select('*')
      .eq('id', id)
      .eq('published', true)
      .eq('verified', true)
      .maybeSingle();
    if (error || !data) throw new Error('Opportunity not found.');
    const job = normalizeJobRecord(data as Partial<Opportunity>);
    if ((job.status || 'active') !== 'active') throw new Error('Opportunity not found.');
    return job;
  }
  const found = SAMPLE_OPPORTUNITIES.map(normalizeJobRecord).find((j) => j.id === id && isPublicActive(j));
  if (!found) throw new Error('Opportunity not found.');
  return found;
}

/* ----------------------------- Admin ----------------------------- */

async function isAdminUser(): Promise<boolean> {
  const sb = getBrowserSupabase();
  if (!sb) return false;
  const { data, error } = await sb.rpc('is_mauqahub_admin');
  return !error && data === true;
}

export async function staticAdminStatus(): Promise<AdminStatusResponse & { token?: string }> {
  const sb = getBrowserSupabase();
  if (!sb) {
    return { storageMode: 'local', setupRequired: false, authenticated: false, email: null };
  }
  const { data } = await sb.auth.getSession();
  const session = data.session;
  if (session && (await isAdminUser())) {
    return {
      storageMode: 'supabase',
      setupRequired: false,
      authenticated: true,
      email: session.user.email ?? null,
      token: session.access_token,
    };
  }
  return { storageMode: 'supabase', setupRequired: false, authenticated: false, email: null };
}

export async function staticAdminLogin(email: string, password: string): Promise<{ token: string; email: string }> {
  const sb = requireSupabase();
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error || !data.session) throw new Error('Invalid admin email or password.');
  if (!(await isAdminUser())) {
    await sb.auth.signOut();
    throw new Error(
      'This account is not an administrator. In Supabase SQL Editor run: insert into public.admin_users (email) values (\'your@email.com\');'
    );
  }
  return { token: data.session.access_token, email: data.user?.email || email };
}

export async function staticAdminBootstrap(): Promise<never> {
  throw new Error(
    'First-time admin creation is not available on static hosting. Create the user in Supabase → Authentication → Users, then add the email to public.admin_users (see README).'
  );
}

export async function staticAdminLogout(): Promise<void> {
  const sb = getBrowserSupabase();
  if (sb) await sb.auth.signOut();
}

export async function staticAdminList(): Promise<Opportunity[]> {
  const sb = await requireAdminSupabase();
  const { data, error } = await sb.from('jobs').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord);
}

function validateInput(input: OpportunityInput): void {
  if (!OPPORTUNITY_TYPES.includes(input.type)) throw new Error('Please select a valid opportunity type.');
  if (!input.title?.trim() || input.title.length > 200) throw new Error('Title is required (max 200 characters).');
  if (!input.company?.trim()) throw new Error('Organization or university name is required.');
  if (!input.country?.trim()) throw new Error('Country is required.');
  if (!input.city?.trim()) throw new Error('City or remote location is required.');
  if (!input.category?.trim()) throw new Error('Category is required.');
  if (!input.job_type?.trim()) throw new Error('Opportunity format / job type is required.');
  if (!input.description?.trim() || input.description.length > 8000) {
    throw new Error('Description is required (max 8000 characters).');
  }
  if (!isSafeExternalUrl(input.apply_url || '')) {
    throw new Error('Please provide a valid https://, http://, or email application link.');
  }
  if (input.source_url && !isSafeHttpUrl(input.source_url)) throw new Error('Source URL must begin with https:// or http://.');
  if (input.company_website && !isSafeHttpUrl(input.company_website)) {
    throw new Error('Company website URL must begin with https:// or http://.');
  }
}

function toRow(input: OpportunityInput): Record<string, unknown> {
  validateInput(input);
  const normalized = normalizeJobRecord({ ...input, id: 'tmp' } as Partial<Opportunity>);
  const apply = normalizeApplyUrl(input.apply_url);
  const { id: _id, created_at: _created, ...rest } = normalized;
  return {
    ...rest,
    apply_url: apply,
    source_url: input.source_url || (apply.startsWith('http') ? apply : ''),
    // the unique index ignores NULL, but not duplicate empty strings
    source_job_id: input.source_job_id?.trim() ? input.source_job_id.trim() : null,
    posted_date: input.posted_date?.trim() ? input.posted_date : null,
    deadline: input.deadline?.trim() ? input.deadline : null,
    last_checked_at: new Date().toISOString(),
  };
}

export async function staticAdminCreate(payload: OpportunityInput): Promise<Opportunity> {
  const sb = await requireAdminSupabase();
  const { data, error } = await sb.from('jobs').insert([toRow(payload)]).select('*').single();
  if (error) throw new Error(error.message);
  return normalizeJobRecord(data as Partial<Opportunity>);
}

export async function staticAdminUpdate(id: string, payload: OpportunityInput): Promise<Opportunity> {
  const sb = await requireAdminSupabase();
  const { data, error } = await sb.from('jobs').update(toRow(payload)).eq('id', id).select('*').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Opportunity not found.');
  return normalizeJobRecord(data as Partial<Opportunity>);
}

async function patchJob(id: string, patch: Partial<Opportunity>): Promise<Opportunity> {
  const sb = await requireAdminSupabase();
  const { data, error } = await sb.from('jobs').update(patch).eq('id', id).select('*').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Opportunity not found.');
  return normalizeJobRecord(data as Partial<Opportunity>);
}

export function staticAdminPublish(id: string, published: boolean): Promise<Opportunity> {
  return patchJob(id, { published });
}

export async function staticAdminDelete(id: string): Promise<void> {
  const sb = await requireAdminSupabase();
  const { error } = await sb.from('jobs').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export function staticAdminReview(
  id: string,
  action: 'approve' | 'flag' | 'reject' | 'expire' | 'reactivate',
  notes?: string
): Promise<Opportunity> {
  const now = new Date().toISOString();
  const custom = (notes || '').trim();
  const patches: Record<typeof action, Partial<Opportunity>> = {
    approve: {
      verified: true,
      verification_status: 'verified',
      published: true,
      status: 'active',
      manually_verified: true,
      last_checked_at: now,
      verification_notes: custom || 'Manually reviewed and verified by MauqaHub administrator.',
    },
    flag: {
      verified: false,
      verification_status: 'flagged',
      published: false,
      manually_verified: true,
      last_checked_at: now,
      verification_notes: custom || 'Flagged for manual verification.',
    },
    reject: {
      verified: false,
      verification_status: 'rejected',
      published: false,
      status: 'closed',
      manually_verified: true,
      last_checked_at: now,
      verification_notes: custom || 'Rejected during verification review.',
    },
    expire: {
      status: 'expired',
      published: false,
      last_checked_at: now,
      verification_notes: custom || 'Marked expired / closed.',
    },
    reactivate: { status: 'active', last_checked_at: now },
  };
  return patchJob(id, patches[action]);
}

export async function staticAdminDeduplicate(): Promise<{ removedCount: number }> {
  const sb = await requireAdminSupabase();
  const { data, error } = await sb.from('jobs').select('*');
  if (error) throw new Error(error.message);
  const jobs = ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord);
  const { removedIds } = deduplicateJobsClient(jobs);
  if (removedIds.length > 0) {
    const { error: delErr } = await sb.from('jobs').delete().in('id', removedIds);
    if (delErr) throw new Error(delErr.message);
  }
  return { removedCount: removedIds.length };
}

export async function staticAdminSyncStatus(): Promise<AdminSyncStatusResponse> {
  let recentLogs: SyncLogEntry[] = [];
  const sb = getBrowserSupabase();
  if (sb) {
    const { data, error } = await sb.from('job_sync_logs').select('*').order('started_at', { ascending: false }).limit(15);
    if (!error && Array.isArray(data)) recentLogs = data as SyncLogEntry[];
  }
  return {
    schedulerActive: false,
    schedulerEnabledEnv: false,
    schedulerNote:
      'Static hosting mode: automatic Pakistan job sync, link verification and URL import need the Node server. Manual add/edit/review/publish/dedupe work normally.',
    storageMode: HAS_CLIENT_SUPABASE ? 'supabase' : 'local',
    integrations: [],
    recentLogs,
  };
}

export async function staticAdminServerOnly(): Promise<never> {
  throw new Error(NEEDS_SERVER);
}
