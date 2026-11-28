import { getFieldBySlug, resolveFieldForCategory } from '../data/careerFields';
import {
  JobListingStatus,
  Opportunity,
  OpportunityType,
  VerificationStatus,
} from '../types/opportunity';
import type { PublicJobsQuery } from './api';

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Browser-safe port of the server's normalizeJobRecord. */
export function normalizeJobRecord(raw: Partial<Opportunity>): Opportunity {
  const canonicalField = resolveFieldForCategory(raw.category);
  const primary = canonicalField ? canonicalField.name : raw.category;
  const additional = Array.isArray(raw.additional_categories)
    ? Array.from(
        new Set(
          raw.additional_categories
            .map((cat) => resolveFieldForCategory(cat)?.name || String(cat).trim())
            .filter((cat) => Boolean(cat) && cat !== primary)
        )
      )
    : [];
  const verified = raw.verified === undefined ? true : Boolean(raw.verified);
  const verification_status: VerificationStatus =
    raw.verification_status === 'verified' ||
    raw.verification_status === 'pending' ||
    raw.verification_status === 'flagged' ||
    raw.verification_status === 'rejected'
      ? raw.verification_status
      : verified
      ? 'verified'
      : 'pending';
  const status: JobListingStatus =
    raw.status === 'active' || raw.status === 'expired' || raw.status === 'closed'
      ? raw.status
      : 'active';

  return {
    id: String(raw.id || newId()),
    type: (raw.type as OpportunityType) || 'Job',
    title: String(raw.title || ''),
    company: String(raw.company || ''),
    country: String(raw.country || ''),
    city: String(raw.city || ''),
    province: String(raw.province || ''),
    category: canonicalField ? canonicalField.name : String(raw.category || 'Engineering'),
    additional_categories: additional,
    subcategory: String(raw.subcategory || ''),
    job_type: String(raw.job_type || 'Full-time'),
    experience_level: String(raw.experience_level || 'All Levels'),
    education: String(raw.education || ''),
    salary: String(raw.salary || ''),
    eligibility: String(raw.eligibility || ''),
    posted_date: raw.posted_date ? String(raw.posted_date) : null,
    deadline: raw.deadline ? String(raw.deadline) : null,
    apply_url: String(raw.apply_url || ''),
    source_job_id: String(raw.source_job_id || ''),
    source_name: String(raw.source_name || 'Official Source'),
    source_url: String(raw.source_url || raw.apply_url || ''),
    company_website: String(raw.company_website || ''),
    recruitment_email: String(raw.recruitment_email || ''),
    email_verified: Boolean(raw.email_verified),
    thumbnail_url: String(raw.thumbnail_url || ''),
    organization_logo_url: String(raw.organization_logo_url || ''),
    description: String(raw.description || ''),
    is_remote: Boolean(raw.is_remote || raw.country === 'Remote'),
    verified,
    verification_status,
    verification_notes: String(raw.verification_notes || ''),
    manually_verified: Boolean(raw.manually_verified),
    status,
    published: raw.published === undefined ? true : Boolean(raw.published),
    last_checked_at: raw.last_checked_at ? String(raw.last_checked_at) : null,
    created_at: String(raw.created_at || new Date().toISOString()),
  };
}

function matchesFieldSlug(job: Opportunity, slug: string): boolean {
  if (resolveFieldForCategory(job.category)?.slug === slug) return true;
  return (job.additional_categories || []).some((extra) => resolveFieldForCategory(extra)?.slug === slug);
}

/** Browser-safe port of the filtering done by GET /api/jobs on the Node server. */
export function filterJobs(source: Opportunity[], query: PublicJobsQuery): Opportunity[] {
  const q = (query.q ?? '').trim().toLowerCase();
  const type = (query.type ?? '').trim();
  const country = (query.country ?? '').trim();
  const province = (query.province ?? '').trim().toLowerCase();
  const city = (query.city ?? '').trim().toLowerCase();
  const category = (query.category ?? '').trim();
  const fieldSlug = (query.field ?? '').trim();
  const subcategory = (query.subcategory ?? '').trim().toLowerCase();
  const jobType = (query.job_type ?? '').trim();
  const experience = (query.experience_level ?? '').trim();
  const salaryQuery = (query.salary ?? '').trim().toLowerCase();
  const deadlineMode = (query.deadline ?? '').trim().toLowerCase();
  const scope = (query.scope ?? '').trim().toLowerCase();

  let jobs = [...source];

  if (fieldSlug) {
    const field = getFieldBySlug(fieldSlug);
    if (field) jobs = jobs.filter((j) => matchesFieldSlug(j, field.slug));
  } else if (category && category !== 'All categories') {
    const field = resolveFieldForCategory(category);
    jobs = jobs.filter((j) =>
      field
        ? matchesFieldSlug(j, field.slug)
        : j.category.toLowerCase() === category.toLowerCase() ||
          (j.additional_categories || []).some((e) => e.toLowerCase() === category.toLowerCase())
    );
  }
  if (type && type !== 'All types') jobs = jobs.filter((j) => j.type.toLowerCase() === type.toLowerCase());
  if (country && country !== 'All countries') {
    jobs = jobs.filter((j) => j.country.toLowerCase() === country.toLowerCase());
  }
  if (province && province !== 'all provinces') jobs = jobs.filter((j) => (j.province || '').toLowerCase() === province);
  if (city) jobs = jobs.filter((j) => j.city.toLowerCase().includes(city));
  if (subcategory) {
    jobs = jobs.filter(
      (j) =>
        j.subcategory.toLowerCase().includes(subcategory) ||
        j.title.toLowerCase().includes(subcategory) ||
        j.description.toLowerCase().includes(subcategory)
    );
  }
  if (jobType) jobs = jobs.filter((j) => j.job_type.toLowerCase() === jobType.toLowerCase());
  if (experience) jobs = jobs.filter((j) => j.experience_level.toLowerCase() === experience.toLowerCase());
  if (salaryQuery) jobs = jobs.filter((j) => j.salary.toLowerCase().includes(salaryQuery));
  if (deadlineMode === 'dated') jobs = jobs.filter((j) => Boolean(j.deadline));
  else if (deadlineMode === 'rolling') jobs = jobs.filter((j) => !j.deadline);

  if (scope === 'pakistan') {
    jobs = jobs.filter((j) => j.country.toLowerCase() === 'pakistan');
  } else if (scope === 'international') {
    jobs = jobs.filter((j) => j.country.toLowerCase() !== 'pakistan' && j.country.toLowerCase() !== 'remote');
  } else if (scope === 'remote') {
    jobs = jobs.filter(
      (j) => j.is_remote || j.country.toLowerCase() === 'remote' || j.job_type.toLowerCase().includes('remote')
    );
  }
  if (q) {
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.eligibility.toLowerCase().includes(q) ||
        j.category.toLowerCase().includes(q) ||
        j.subcategory.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q) ||
        j.country.toLowerCase().includes(q)
    );
  }
  return jobs;
}

/** Same duplicate rule as the server (company + title + city, or same source_job_id). */
export function deduplicateJobsClient(jobs: Opportunity[]): { removedIds: string[] } {
  const seenSourceIds = new Set<string>();
  const seenKeys = new Set<string>();
  const removedIds: string[] = [];
  const sorted = [...jobs].sort((a, b) => {
    const sa = (a.manually_verified ? 8 : 0) + (a.verified ? 4 : 0) + (a.published ? 2 : 0);
    const sb = (b.manually_verified ? 8 : 0) + (b.verified ? 4 : 0) + (b.published ? 2 : 0);
    if (sb !== sa) return sb - sa;
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
  for (const job of sorted) {
    const sid = (job.source_job_id || '').trim();
    const key = `${job.company.trim().toLowerCase()}|${job.title.trim().toLowerCase()}|${job.city.trim().toLowerCase()}`;
    if ((sid && seenSourceIds.has(sid)) || seenKeys.has(key)) {
      removedIds.push(job.id);
      continue;
    }
    if (sid) seenSourceIds.add(sid);
    seenKeys.add(key);
  }
  return { removedIds };
}
