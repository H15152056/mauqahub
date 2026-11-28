import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import 'dotenv/config';
import { runMauqaHubAiAssistant } from './server/aiAssistant';
import {
  deduplicateJobsList,
  extractDomain,
  fetchAuthorizedPakistanJobs,
  getSyncIntegrationStatuses,
  inspectAndBuildJobFromUrl,
  mergeSyncCandidatesIntoJobs,
  runActiveLinkVerification,
} from './server/pakistanJobSync';
import { CAREER_FIELDS, getFieldBySlug, resolveFieldForCategory } from './src/data/careerFields';
import { SAMPLE_OPPORTUNITIES } from './src/data/sampleJobs';
import {
  compareDeadlines,
  getTodayIsoDate,
  isSafeExternalUrl,
  isSafeHttpUrl,
  JobListingStatus,
  normalizeApplyUrl,
  OPPORTUNITY_TYPES,
  Opportunity,
  OpportunityInput,
  OpportunityType,
  SyncLogEntry,
  VerificationStatus,
} from './src/types/opportunity';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.v3.json');
const SYNC_LOGS_FILE = path.join(DATA_DIR, 'sync-logs.v1.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface LocalAdminRecord {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface SessionPayload {
  email: string;
  mode: 'supabase' | 'local';
  supabaseAccessToken?: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  adminSession?: SessionPayload;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, data: unknown): void {
  ensureDataDir();
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function normalizeJobRecord(raw: Partial<Opportunity>): Opportunity {
  const canonicalField = resolveFieldForCategory(raw.category);
  const additionalCategories = Array.isArray(raw.additional_categories)
    ? Array.from(
        new Set(
          raw.additional_categories
            .map((cat) => resolveFieldForCategory(cat)?.name || String(cat).trim())
            .filter((cat) => Boolean(cat) && cat !== (canonicalField ? canonicalField.name : raw.category))
        )
      )
    : [];
  const verified = raw.verified === undefined ? true : Boolean(raw.verified);
  const verificationStatus: VerificationStatus =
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
    id: String(raw.id || crypto.randomUUID()),
    type: (raw.type as OpportunityType) || 'Job',
    title: String(raw.title || ''),
    company: String(raw.company || ''),
    country: String(raw.country || ''),
    city: String(raw.city || ''),
    province: String(raw.province || ''),
    category: canonicalField ? canonicalField.name : String(raw.category || 'Engineering'),
    additional_categories: additionalCategories,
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
    verification_status: verificationStatus,
    verification_notes: String(raw.verification_notes || ''),
    manually_verified: Boolean(raw.manually_verified),
    status,
    published: raw.published === undefined ? true : Boolean(raw.published),
    last_checked_at: raw.last_checked_at ? String(raw.last_checked_at) : null,
    created_at: String(raw.created_at || new Date().toISOString()),
  };
}

function readLocalJobs(): Opportunity[] {
  ensureDataDir();
  if (!fs.existsSync(JOBS_FILE)) {
    atomicWriteJson(JOBS_FILE, SAMPLE_OPPORTUNITIES);
    return SAMPLE_OPPORTUNITIES.map(normalizeJobRecord);
  }
  const raw = fs.readFileSync(JOBS_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<Opportunity>[];
  return Array.isArray(parsed) ? parsed.map(normalizeJobRecord) : [];
}

function writeLocalJobs(jobs: Opportunity[]): void {
  atomicWriteJson(JOBS_FILE, jobs);
}

function readLocalSyncLogs(): SyncLogEntry[] {
  ensureDataDir();
  if (!fs.existsSync(SYNC_LOGS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(SYNC_LOGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as SyncLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendLocalSyncLog(entry: SyncLogEntry): void {
  const current = readLocalSyncLogs();
  const next = [entry, ...current].slice(0, 30);
  atomicWriteJson(SYNC_LOGS_FILE, next);
}

function readLocalAdmin(): LocalAdminRecord | null {
  if (!fs.existsSync(ADMIN_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_FILE, 'utf8');
    return JSON.parse(raw) as LocalAdminRecord;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPassword(password, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function getSupabaseAnon(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getSupabaseAsUser(accessToken: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

function isValidIsoDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'aol.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'yandex.com',
]);

function validateOpportunityPayload(
  body: unknown
): { ok: true; data: OpportunityInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' };
  }
  const input = body as Record<string, unknown>;
  const type = String(input.type ?? '').trim() as OpportunityType;
  const title = String(input.title ?? '').trim();
  const company = String(input.company ?? '').trim();
  const country = String(input.country ?? '').trim();
  const city = String(input.city ?? '').trim();
  const province = String(input.province ?? '').trim();
  const rawCategory = String(input.category ?? '').trim();
  const canonicalField = resolveFieldForCategory(rawCategory);
  const category = canonicalField ? canonicalField.name : rawCategory;
  const additional_categories = Array.isArray(input.additional_categories)
    ? Array.from(
        new Set(
          input.additional_categories
            .map((cat) => resolveFieldForCategory(String(cat))?.name || String(cat).trim())
            .filter((cat) => Boolean(cat) && cat !== category)
        )
      ).slice(0, 4)
    : [];
  const subcategory = String(input.subcategory ?? '').trim();
  const job_type = String(input.job_type ?? '').trim();
  const experience_level = String(input.experience_level ?? '').trim() || 'All Levels';
  const education = String(input.education ?? '').trim();
  const salary = String(input.salary ?? '').trim();
  const eligibility = String(input.eligibility ?? '').trim();
  const rawPostedDate =
    input.posted_date === null || input.posted_date === undefined ? '' : String(input.posted_date).trim();
  const rawDeadline =
    input.deadline === null || input.deadline === undefined ? '' : String(input.deadline).trim();
  const rawApplyUrl = String(input.apply_url ?? '').trim();
  const source_job_id = String(input.source_job_id ?? '').trim();
  const source_name = String(input.source_name ?? '').trim() || 'Official Source';
  const rawSourceUrl = String(input.source_url ?? '').trim();
  const company_website = String(input.company_website ?? '').trim();
  const recruitment_email = String(input.recruitment_email ?? '').trim();
  const thumbnail_url = String(input.thumbnail_url ?? '').trim();
  const organization_logo_url = String(input.organization_logo_url ?? '').trim();
  const description = String(input.description ?? '').trim();
  const is_remote =
    Boolean(input.is_remote) ||
    country.toLowerCase() === 'remote' ||
    job_type.toLowerCase().includes('remote');
  const verified = input.verified === undefined ? true : Boolean(input.verified);
  const published = input.published === undefined ? true : Boolean(input.published);
  const verification_status: VerificationStatus =
    input.verification_status === 'verified' ||
    input.verification_status === 'pending' ||
    input.verification_status === 'flagged' ||
    input.verification_status === 'rejected'
      ? input.verification_status
      : verified
      ? 'verified'
      : 'pending';
  const verification_notes = String(input.verification_notes ?? '').trim();
  const manually_verified =
    input.manually_verified === undefined ? verified : Boolean(input.manually_verified);
  const status: JobListingStatus =
    input.status === 'active' || input.status === 'expired' || input.status === 'closed'
      ? input.status
      : 'active';

  if (!OPPORTUNITY_TYPES.includes(type)) {
    return { ok: false, error: 'Please select a valid opportunity type.' };
  }
  if (!title || title.length > 200) {
    return { ok: false, error: 'Title is required (max 200 characters).' };
  }
  if (!company || company.length > 180) {
    return { ok: false, error: 'Organization or university name is required.' };
  }
  if (!country || country.length > 80) {
    return { ok: false, error: 'Country is required.' };
  }
  if (!city || city.length > 120) {
    return { ok: false, error: 'City or remote location is required.' };
  }
  if (province.length > 100) {
    return { ok: false, error: 'Province name is too long.' };
  }
  if (!category || category.length > 80) {
    return { ok: false, error: 'Category is required.' };
  }
  if (!job_type || job_type.length > 80) {
    return { ok: false, error: 'Opportunity format / job type is required.' };
  }
  if (education.length > 200) {
    return { ok: false, error: 'Education requirement text is too long.' };
  }
  if (salary.length > 200) {
    return { ok: false, error: 'Funding or salary text is too long.' };
  }
  if (eligibility.length > 1500) {
    return { ok: false, error: 'Eligibility summary is too long (max 1500 characters).' };
  }

  let posted_date: string | null = null;
  if (rawPostedDate !== '') {
    if (!isValidIsoDateString(rawPostedDate)) {
      return { ok: false, error: 'Posted date must be a valid YYYY-MM-DD date or left blank.' };
    }
    posted_date = rawPostedDate;
  }

  let deadline: string | null = null;
  if (rawDeadline !== '') {
    if (!isValidIsoDateString(rawDeadline)) {
      return { ok: false, error: 'Deadline must be a valid YYYY-MM-DD date or left blank.' };
    }
    deadline = rawDeadline;
  }

  if (!isSafeExternalUrl(rawApplyUrl)) {
    return { ok: false, error: 'Please provide a valid https://, http://, or email application link.' };
  }
  const normalizedApply = normalizeApplyUrl(rawApplyUrl);

  if (rawSourceUrl && !isSafeHttpUrl(rawSourceUrl)) {
    return { ok: false, error: 'Source URL must begin with https:// or http://.' };
  }
  if (company_website && !isSafeHttpUrl(company_website)) {
    return { ok: false, error: 'Company website URL must begin with https:// or http://.' };
  }
  if (recruitment_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recruitment_email)) {
    return { ok: false, error: 'Recruitment email must be a valid email address.' };
  }
  if (thumbnail_url && !isSafeHttpUrl(thumbnail_url)) {
    return { ok: false, error: 'Thumbnail URL must begin with https://, http://, or /src/assets/.' };
  }
  if (organization_logo_url && !isSafeHttpUrl(organization_logo_url)) {
    return { ok: false, error: 'Organization logo URL must begin with https:// or http://.' };
  }
  if (!description || description.length > 8000) {
    return { ok: false, error: 'Description is required (max 8000 characters).' };
  }

  const emailDomain = extractDomain(recruitment_email);
  const siteDomain = extractDomain(company_website || normalizedApply);
  const domainMatchesSite =
    Boolean(emailDomain) &&
    !FREE_WEBMAIL_DOMAINS.has(emailDomain) &&
    Boolean(siteDomain) &&
    (emailDomain === siteDomain ||
      emailDomain.endsWith(`.${siteDomain}`) ||
      siteDomain.endsWith(`.${emailDomain}`));
  const email_verified = Boolean(recruitment_email) && (domainMatchesSite || Boolean(input.email_verified && !FREE_WEBMAIL_DOMAINS.has(emailDomain)));

  return {
    ok: true,
    data: {
      type,
      title,
      company,
      country,
      city,
      province,
      category,
      additional_categories,
      subcategory,
      job_type,
      experience_level,
      education,
      salary,
      eligibility,
      posted_date,
      deadline,
      apply_url: normalizedApply,
      source_job_id: source_job_id || undefined,
      source_name,
      source_url: rawSourceUrl || (normalizedApply.startsWith('http') ? normalizedApply : ''),
      company_website,
      recruitment_email,
      email_verified,
      thumbnail_url,
      organization_logo_url,
      description,
      is_remote,
      verified,
      verification_status,
      verification_notes,
      manually_verified,
      status,
      published,
      last_checked_at: new Date().toISOString(),
    },
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && configured !== 'MY_APP_URL') {
    return configured;
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function fetchPublicJobs(): Promise<Opportunity[]> {
  const today = getTodayIsoDate();
  if (HAS_SUPABASE) {
    const supabase = getSupabaseAnon();
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('published', true)
      .eq('verified', true)
      .or(`deadline.is.null,deadline.gte.${today}`);
    if (error) throw new Error(error.message);
    return ((data || []) as Partial<Opportunity>[])
      .map(normalizeJobRecord)
      .filter((job) => (job.status || 'active') === 'active')
      .sort((a, b) => compareDeadlines(a.deadline, b.deadline));
  }

  return readLocalJobs()
    .filter(
      (job) =>
        job.published &&
        job.verified &&
        (job.status || 'active') === 'active' &&
        (!job.deadline || job.deadline >= today)
    )
    .sort((a, b) => {
      const cmp = compareDeadlines(a.deadline, b.deadline);
      if (cmp !== 0) return cmp;
      return b.created_at.localeCompare(a.created_at);
    });
}

async function fetchPublicJobById(id: string): Promise<Opportunity | null> {
  if (HAS_SUPABASE) {
    const supabase = getSupabaseAnon();
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .eq('published', true)
      .eq('verified', true)
      .maybeSingle();
    if (error || !data) return null;
    const normalized = normalizeJobRecord(data as Partial<Opportunity>);
    if ((normalized.status || 'active') !== 'active') return null;
    return normalized;
  }

  const found = readLocalJobs().find(
    (job) => job.id === id && job.published && job.verified && (job.status || 'active') === 'active'
  );
  return found ?? null;
}

function getSupabaseAdminClient(accessToken?: string): SupabaseClient | null {
  if (!HAS_SUPABASE) return null;
  if (SUPABASE_SERVICE_ROLE_KEY) {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  if (accessToken) {
    return getSupabaseAsUser(accessToken);
  }
  return null;
}

async function persistSyncLog(entry: SyncLogEntry, supabaseClient: SupabaseClient | null): Promise<void> {
  appendLocalSyncLog(entry);
  if (!supabaseClient) return;
  try {
    await supabaseClient.from('job_sync_logs').insert([entry]);
  } catch {
    // Local log file already captured the run even if job_sync_logs migration is not yet applied
  }
}

async function loadRecentSyncLogs(supabaseClient: SupabaseClient | null): Promise<SyncLogEntry[]> {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('job_sync_logs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(15);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data as SyncLogEntry[];
      }
    } catch {
      // Fallback to local log history
    }
  }
  return readLocalSyncLogs().slice(0, 15);
}

async function performJobSync(
  triggerType: 'manual' | 'scheduled',
  accessToken?: string
): Promise<{ syncLog: SyncLogEntry; totalJobs: number }> {
  const startedAt = new Date().toISOString();
  const { candidates, sourcesChecked, errors } = await fetchAuthorizedPakistanJobs();

  const supabaseClient = getSupabaseAdminClient(accessToken);
  if (HAS_SUPABASE) {
    if (!supabaseClient) {
      throw new Error('Supabase admin session or service role key is required to sync.');
    }
    const { data, error } = await supabaseClient.from('jobs').select('*');
    if (error) throw new Error(error.message);
    const existingJobs = ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord);

    const merged = mergeSyncCandidatesIntoJobs({
      existingJobs,
      candidates,
      sourcesChecked,
      errors,
      triggerType,
      startedAt,
    });

    const changed = [...merged.upsertedItems, ...merged.expiredItems];
    if (changed.length > 0) {
      const { error: upsertErr } = await supabaseClient.from('jobs').upsert(changed, {
        onConflict: 'id',
      });
      if (upsertErr) {
        if (
          upsertErr.message.includes('column') ||
          upsertErr.message.includes('schema cache')
        ) {
          throw new Error(
            'Supabase schema update required: please run the latest supabase/schema.sql in your Supabase SQL Editor.'
          );
        }
        throw new Error(upsertErr.message);
      }
    }

    await persistSyncLog(merged.syncLog, supabaseClient);
    return { syncLog: merged.syncLog, totalJobs: merged.updatedJobs.length };
  }

  const existingJobs = readLocalJobs();
  const merged = mergeSyncCandidatesIntoJobs({
    existingJobs,
    candidates,
    sourcesChecked,
    errors,
    triggerType,
    startedAt,
  });
  writeLocalJobs(merged.updatedJobs);
  await persistSyncLog(merged.syncLog, null);
  return { syncLog: merged.syncLog, totalJobs: merged.updatedJobs.length };
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  if (HAS_SUPABASE && session.mode !== 'supabase') {
    res.status(401).json({ error: 'Invalid session mode.' });
    return;
  }
  req.adminSession = session;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.use('/admin', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /about',
        'Allow: /fields',
        'Allow: /pakistan-job-portals',
        'Allow: /ai-assistant',
        'Allow: /jobs/',
        'Disallow: /admin',
        'Disallow: /api/admin/',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const baseUrl = getBaseUrl(req);
      const jobs = await fetchPublicJobs();
      const urls = [
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/`)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/about`)}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/fields`)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/pakistan-job-portals`)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
        `  <url>\n    <loc>${escapeXml(`${baseUrl}/ai-assistant`)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
        ...CAREER_FIELDS.map(
          (field) =>
            `  <url>\n    <loc>${escapeXml(`${baseUrl}/jobs/${field.slug}`)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`
        ),
        ...jobs.map(
          (job) =>
            `  <url>\n    <loc>${escapeXml(`${baseUrl}/jobs/${job.id}`)}</loc>\n    <lastmod>${escapeXml(
              (job.created_at || getTodayIsoDate()).slice(0, 10)
            )}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        ),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
        '\n'
      )}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch {
      res.status(500).type('text/plain').send('Failed to generate sitemap');
    }
  });

  // Public API: List active, verified, published opportunities
  app.get('/api/jobs', async (req, res) => {
    try {
      const q = String(req.query.q ?? '').trim().toLowerCase();
      const type = String(req.query.type ?? '').trim();
      const country = String(req.query.country ?? '').trim();
      const province = String(req.query.province ?? '').trim().toLowerCase();
      const city = String(req.query.city ?? '').trim().toLowerCase();
      const category = String(req.query.category ?? '').trim();
      const fieldSlug = String(req.query.field ?? '').trim();
      const subcategory = String(req.query.subcategory ?? '').trim().toLowerCase();
      const jobType = String(req.query.job_type ?? '').trim();
      const experienceLevel = String(req.query.experience_level ?? '').trim();
      const salaryQuery = String(req.query.salary ?? '').trim().toLowerCase();
      const deadlineMode = String(req.query.deadline ?? '').trim().toLowerCase();
      const scope = String(req.query.scope ?? '').trim().toLowerCase();

      let jobs = await fetchPublicJobs();

      const matchesFieldSlug = (job: Opportunity, targetSlug: string): boolean => {
        if (resolveFieldForCategory(job.category)?.slug === targetSlug) return true;
        return (job.additional_categories || []).some(
          (extra) => resolveFieldForCategory(extra)?.slug === targetSlug
        );
      };

      if (fieldSlug) {
        const matchedField = getFieldBySlug(fieldSlug);
        if (matchedField) {
          jobs = jobs.filter((j) => matchesFieldSlug(j, matchedField.slug));
        }
      } else if (category && category !== 'All categories') {
        const matchedField = resolveFieldForCategory(category);
        jobs = jobs.filter((j) =>
          matchedField
            ? matchesFieldSlug(j, matchedField.slug)
            : j.category.toLowerCase() === category.toLowerCase() ||
              (j.additional_categories || []).some(
                (extra) => extra.toLowerCase() === category.toLowerCase()
              )
        );
      }

      if (type && type !== 'All types') {
        jobs = jobs.filter((j) => j.type.toLowerCase() === type.toLowerCase());
      }
      if (country && country !== 'All countries') {
        jobs = jobs.filter((j) => j.country.toLowerCase() === country.toLowerCase());
      }
      if (province && province !== 'all provinces') {
        jobs = jobs.filter((j) => (j.province || '').toLowerCase() === province);
      }
      if (city) {
        jobs = jobs.filter((j) => j.city.toLowerCase().includes(city));
      }
      if (subcategory) {
        jobs = jobs.filter(
          (j) =>
            j.subcategory.toLowerCase().includes(subcategory) ||
            j.title.toLowerCase().includes(subcategory) ||
            j.description.toLowerCase().includes(subcategory)
        );
      }
      if (jobType) {
        jobs = jobs.filter((j) => j.job_type.toLowerCase() === jobType.toLowerCase());
      }
      if (experienceLevel) {
        jobs = jobs.filter((j) => j.experience_level.toLowerCase() === experienceLevel.toLowerCase());
      }
      if (salaryQuery) {
        jobs = jobs.filter((j) => j.salary.toLowerCase().includes(salaryQuery));
      }
      if (deadlineMode === 'dated') {
        jobs = jobs.filter((j) => Boolean(j.deadline));
      } else if (deadlineMode === 'rolling') {
        jobs = jobs.filter((j) => !j.deadline);
      }

      if (scope === 'pakistan') {
        jobs = jobs.filter((j) => j.country.toLowerCase() === 'pakistan');
      } else if (scope === 'international') {
        jobs = jobs.filter(
          (j) => j.country.toLowerCase() !== 'pakistan' && j.country.toLowerCase() !== 'remote'
        );
      } else if (scope === 'remote') {
        jobs = jobs.filter(
          (j) =>
            j.is_remote ||
            j.country.toLowerCase() === 'remote' ||
            j.job_type.toLowerCase().includes('remote')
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

      res.json({ jobs, total: jobs.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load opportunities.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/jobs/:id', async (req, res) => {
    try {
      const job = await fetchPublicJobById(req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      res.json({ job });
    } catch {
      res.status(500).json({ error: 'Unable to load opportunity details.' });
    }
  });

  // Public AI Assistant endpoint (read-only public opportunity search + career guidance)
  const aiRateLimiter = new Map<string, { count: number; resetAt: number }>();

  app.post('/api/ai-assistant', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = aiRateLimiter.get(clientIp);
    if (!entry || entry.resetAt <= now) {
      aiRateLimiter.set(clientIp, { count: 1, resetAt: now + 60_000 });
    } else if (entry.count >= 25) {
      res.status(429).json({
        error: 'Too many requests in a short time. Please wait a moment and try again.',
      });
      return;
    } else {
      entry.count += 1;
    }

    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 1000) {
      res.status(400).json({
        error: 'Please enter a valid question (between 1 and 1000 characters).',
      });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const safeHistory = rawHistory
      .slice(-8)
      .filter(
        (item: unknown): item is { role: 'user' | 'assistant'; content: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { content?: unknown }).content === 'string'
      )
      .map((item: { role: 'user' | 'assistant'; content: string }) => ({
        role: item.role,
        content: item.content.trim().slice(0, 800),
      }))
      .filter((item: { role: 'user' | 'assistant'; content: string }) => item.content.length > 0);

    try {
      const publicJobs = await fetchPublicJobs();
      const result = await runMauqaHubAiAssistant({
        message: rawMessage,
        history: safeHistory,
        publicJobs,
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MauqaHub AI failed to respond.';
      const status = msg.includes('GEMINI_API_KEY') || msg.includes('high demand') ? 503 : 500;
      res.status(status).json({ error: msg });
    }
  });

  app.get('/api/admin/status', (req: AuthenticatedRequest, res) => {
    const envAdminConfigured = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
    const localAdminExists = Boolean(readLocalAdmin());
    const setupRequired = !HAS_SUPABASE && !envAdminConfigured && !localAdminExists;

    const authHeader = req.headers.authorization || '';
    let authenticated = false;
    let email: string | null = null;
    if (authHeader.startsWith('Bearer ')) {
      const session = verifySessionToken(authHeader.slice('Bearer '.length).trim());
      if (session) {
        authenticated = true;
        email = session.email;
      }
    }

    res.json({
      storageMode: HAS_SUPABASE ? 'supabase' : 'local',
      setupRequired,
      authenticated,
      email,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (HAS_SUPABASE) {
      res.status(403).json({ error: 'Bootstrap is disabled when Supabase Auth is active.' });
      return;
    }
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      res.status(403).json({ error: 'Admin credentials are configured via environment secrets.' });
      return;
    }
    if (readLocalAdmin()) {
      res.status(409).json({ error: 'Admin account has already been initialized. Please log in.' });
      return;
    }

    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const record: LocalAdminRecord = {
      email,
      passwordHash: hashPassword(password, salt),
      salt,
      createdAt: new Date().toISOString(),
    };
    atomicWriteJson(ADMIN_FILE, record);

    const token = signSessionToken({
      email,
      mode: 'local',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.status(201).json({ token, email });
  });

  app.post('/api/admin/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (HAS_SUPABASE) {
      try {
        const supabase = getSupabaseAnon();
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.session || !data.user) {
          res.status(401).json({ error: 'Invalid admin email or password.' });
          return;
        }

        const appRole = data.user.app_metadata?.role;
        const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        let isAdmin = appRole === 'admin' || (envAdminEmail !== '' && email === envAdminEmail);

        if (!isAdmin && SUPABASE_SERVICE_ROLE_KEY) {
          const serviceClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: adminRow } = await serviceClient
            .from('admin_users')
            .select('email')
            .ilike('email', email)
            .maybeSingle();
          isAdmin = Boolean(adminRow);
        }

        if (!isAdmin) {
          res.status(403).json({ error: 'This account does not have administrator privileges.' });
          return;
        }

        const token = signSessionToken({
          email: data.user.email || email,
          mode: 'supabase',
          supabaseAccessToken: data.session.access_token,
          exp: Date.now() + 1000 * 60 * 60 * 8,
        });
        res.json({ token, email: data.user.email || email });
        return;
      } catch {
        res.status(500).json({ error: 'Authentication service failed.' });
        return;
      }
    }

    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD || '';
    if (envEmail && envPassword) {
      const emailOk =
        email.length === envEmail.length &&
        crypto.timingSafeEqual(Buffer.from(email, 'utf8'), Buffer.from(envEmail, 'utf8'));
      const passBuf = Buffer.from(password, 'utf8');
      const expectedPassBuf = Buffer.from(envPassword, 'utf8');
      const passOk = passBuf.length === expectedPassBuf.length && crypto.timingSafeEqual(passBuf, expectedPassBuf);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }
      const token = signSessionToken({
        email: envEmail,
        mode: 'local',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ token, email: envEmail });
      return;
    }

    const stored = readLocalAdmin();
    if (!stored) {
      res.status(403).json({ error: 'Admin account has not been initialized yet.' });
      return;
    }

    if (stored.email !== email || !verifyPassword(password, stored.salt, stored.passwordHash)) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = signSessionToken({
      email: stored.email,
      mode: 'local',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.json({ token, email: stored.email });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/admin/jobs', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { data, error } = await supabase
          .from('jobs')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        res.json({
          jobs: ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord),
        });
        return;
      }

      const jobs = readLocalJobs().sort((a, b) => compareDeadlines(a.deadline, b.deadline));
      res.json({ jobs });
    } catch {
      res.status(500).json({ error: 'Failed to load opportunities.' });
    }
  });

  app.post('/api/admin/jobs', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const validation = validateOpportunityPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { data, error } = await supabase
          .from('jobs')
          .insert([validation.data])
          .select('*')
          .single();
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        res.status(201).json({ job: normalizeJobRecord(data as Partial<Opportunity>) });
        return;
      }

      const jobs = readLocalJobs();
      const newJob = normalizeJobRecord({
        id: crypto.randomUUID(),
        ...validation.data,
        created_at: new Date().toISOString(),
      });
      jobs.push(newJob);
      writeLocalJobs(jobs);
      res.status(201).json({ job: newJob });
    } catch {
      res.status(500).json({ error: 'Failed to create opportunity.' });
    }
  });

  app.put('/api/admin/jobs/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const validation = validateOpportunityPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const id = String(req.params.id);
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { data, error } = await supabase
          .from('jobs')
          .update(validation.data)
          .eq('id', id)
          .select('*')
          .maybeSingle();
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        if (!data) {
          res.status(404).json({ error: 'Opportunity not found.' });
          return;
        }
        res.json({ job: normalizeJobRecord(data as Partial<Opportunity>) });
        return;
      }

      const jobs = readLocalJobs();
      const index = jobs.findIndex((j) => j.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      const updated = normalizeJobRecord({
        ...jobs[index],
        ...validation.data,
        published: validation.data.published ?? jobs[index].published,
      });
      jobs[index] = updated;
      writeLocalJobs(jobs);
      res.json({ job: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update opportunity.' });
    }
  });

  app.patch('/api/admin/jobs/:id/publish', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const published = Boolean(req.body?.published);
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { data, error } = await supabase
          .from('jobs')
          .update({ published })
          .eq('id', id)
          .select('*')
          .maybeSingle();
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        if (!data) {
          res.status(404).json({ error: 'Opportunity not found.' });
          return;
        }
        res.json({ job: normalizeJobRecord(data as Partial<Opportunity>) });
        return;
      }

      const jobs = readLocalJobs();
      const index = jobs.findIndex((j) => j.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      jobs[index] = { ...jobs[index], published };
      writeLocalJobs(jobs);
      res.json({ job: jobs[index] });
    } catch {
      res.status(500).json({ error: 'Failed to update publish status.' });
    }
  });

  // Admin Pakistan Job Discovery, Verification, Link Check, URL Import & Deduplication APIs
  const schedulerEnabledEnv = process.env.ENABLE_AUTO_JOB_SYNC === 'true';
  const schedulerCanPersist = !HAS_SUPABASE || Boolean(SUPABASE_SERVICE_ROLE_KEY);
  const schedulerActive = schedulerEnabledEnv && schedulerCanPersist;

  app.get('/api/admin/sync/status', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const supabaseClient = getSupabaseAdminClient(req.adminSession?.supabaseAccessToken);
      const recentLogs = await loadRecentSyncLogs(supabaseClient);
      res.json({
        schedulerActive,
        schedulerEnabledEnv,
        schedulerNote: schedulerEnabledEnv && !schedulerCanPersist
          ? 'ENABLE_AUTO_JOB_SYNC=true is set, but scheduled background writes to Supabase require SUPABASE_SERVICE_ROLE_KEY.'
          : schedulerActive
          ? 'Automated Pakistan ATS sync runs every 6 hours.'
          : 'Automated background sync is paused (set ENABLE_AUTO_JOB_SYNC=true to enable). Manual sync is always available.',
        storageMode: HAS_SUPABASE ? 'supabase' : 'local',
        integrations: getSyncIntegrationStatuses(),
        recentLogs,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load sync integration status.' });
    }
  });

  app.post('/api/admin/sync', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const result = await performJobSync('manual', req.adminSession?.supabaseAccessToken);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Job sync failed.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/admin/verify-links', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      if (HAS_SUPABASE) {
        const supabaseClient = getSupabaseAdminClient(req.adminSession?.supabaseAccessToken);
        if (!supabaseClient) {
          res.status(403).json({ error: 'Supabase admin session required.' });
          return;
        }
        const { data, error } = await supabaseClient.from('jobs').select('*');
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        const existingJobs = ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord);
        const result = await runActiveLinkVerification(existingJobs);
        if (result.changedItems.length > 0) {
          const { error: upsertErr } = await supabaseClient
            .from('jobs')
            .upsert(result.changedItems, { onConflict: 'id' });
          if (upsertErr) {
            res.status(400).json({ error: upsertErr.message });
            return;
          }
        }
        res.json({ checkedCount: result.checkedCount, expiredCount: result.expiredCount });
        return;
      }

      const existingJobs = readLocalJobs();
      const result = await runActiveLinkVerification(existingJobs);
      writeLocalJobs(result.updatedJobs);
      res.json({ checkedCount: result.checkedCount, expiredCount: result.expiredCount });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Link verification failed.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/admin/jobs/import-url', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const rawUrl = String(req.body?.url ?? '').trim();
    const sourceName = String(req.body?.source_name ?? 'Company Careers').trim() || 'Company Careers';
    const overrideCompany = String(req.body?.company ?? '').trim();
    const overrideCategory = String(req.body?.category ?? '').trim();
    const overrideProvince = String(req.body?.province ?? '').trim();

    if (!rawUrl) {
      res.status(400).json({ error: 'Please enter a valid http:// or https:// job URL.' });
      return;
    }

    try {
      const inspected = await inspectAndBuildJobFromUrl({
        url: rawUrl,
        sourceName,
        overrideCompany,
        overrideCategory,
        overrideProvince,
      });

      if (HAS_SUPABASE) {
        const supabaseClient = getSupabaseAdminClient(req.adminSession?.supabaseAccessToken);
        if (!supabaseClient) {
          res.status(403).json({ error: 'Supabase admin session required.' });
          return;
        }
        const { data, error } = await supabaseClient
          .from('jobs')
          .insert([inspected.draft])
          .select('*')
          .single();
        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        res.status(201).json({
          job: normalizeJobRecord(data as Partial<Opportunity>),
          linkStatus: inspected.linkStatus,
          detectedJsonLd: inspected.detectedJsonLd,
        });
        return;
      }

      const jobs = readLocalJobs();
      const created = normalizeJobRecord({
        ...inspected.draft,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      });
      jobs.unshift(created);
      writeLocalJobs(jobs);
      res.status(201).json({
        job: created,
        linkStatus: inspected.linkStatus,
        detectedJsonLd: inspected.detectedJsonLd,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to inspect or import URL.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/admin/jobs/:id/review', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const action = String(req.body?.action ?? '').trim();
    const customNotes = String(req.body?.notes ?? '').trim();
    const nowIso = new Date().toISOString();

    let patch: Partial<Opportunity>;
    if (action === 'approve') {
      patch = {
        verified: true,
        verification_status: 'verified',
        published: true,
        status: 'active',
        manually_verified: true,
        last_checked_at: nowIso,
        verification_notes:
          customNotes || 'Manually reviewed and verified by MauqaHub administrator.',
      };
    } else if (action === 'flag') {
      patch = {
        verified: false,
        verification_status: 'flagged',
        published: false,
        manually_verified: true,
        last_checked_at: nowIso,
        verification_notes: customNotes || 'Flagged for manual verification.',
      };
    } else if (action === 'reject') {
      patch = {
        verified: false,
        verification_status: 'rejected',
        published: false,
        status: 'closed',
        manually_verified: true,
        last_checked_at: nowIso,
        verification_notes: customNotes || 'Rejected during verification review.',
      };
    } else if (action === 'expire') {
      patch = {
        status: 'expired',
        published: false,
        last_checked_at: nowIso,
        verification_notes: customNotes || 'Marked expired / closed.',
      };
    } else if (action === 'reactivate') {
      patch = {
        status: 'active',
        last_checked_at: nowIso,
      };
    } else {
      res.status(400).json({ error: 'Invalid review action.' });
      return;
    }

    try {
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { data, error } = await supabase
          .from('jobs')
          .update(patch)
          .eq('id', id)
          .select('*')
          .maybeSingle();
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        if (!data) {
          res.status(404).json({ error: 'Opportunity not found.' });
          return;
        }
        res.json({ job: normalizeJobRecord(data as Partial<Opportunity>) });
        return;
      }

      const jobs = readLocalJobs();
      const idx = jobs.findIndex((j) => j.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      const updated = normalizeJobRecord({ ...jobs[idx], ...patch });
      jobs[idx] = updated;
      writeLocalJobs(jobs);
      res.json({ job: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update review decision.' });
    }
  });

  app.post('/api/admin/jobs/deduplicate', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      if (HAS_SUPABASE) {
        const supabaseClient = getSupabaseAdminClient(req.adminSession?.supabaseAccessToken);
        if (!supabaseClient) {
          res.status(403).json({ error: 'Supabase admin session required.' });
          return;
        }
        const { data, error } = await supabaseClient.from('jobs').select('*');
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        const existingJobs = ((data || []) as Partial<Opportunity>[]).map(normalizeJobRecord);
        const { removedIds } = deduplicateJobsList(existingJobs);
        if (removedIds.length > 0) {
          const { error: delErr } = await supabaseClient.from('jobs').delete().in('id', removedIds);
          if (delErr) {
            res.status(403).json({ error: delErr.message });
            return;
          }
        }
        res.json({ removedCount: removedIds.length });
        return;
      }

      const existingJobs = readLocalJobs();
      const { deduplicated, removedIds } = deduplicateJobsList(existingJobs);
      if (removedIds.length > 0) {
        writeLocalJobs(deduplicated);
      }
      res.json({ removedCount: removedIds.length });
    } catch {
      res.status(500).json({ error: 'Failed to deduplicate job listings.' });
    }
  });

  app.delete('/api/admin/jobs/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      if (HAS_SUPABASE && req.adminSession?.supabaseAccessToken) {
        const supabase = getSupabaseAsUser(req.adminSession.supabaseAccessToken);
        const { error } = await supabase.from('jobs').delete().eq('id', id);
        if (error) {
          res.status(403).json({ error: error.message });
          return;
        }
        res.json({ ok: true });
        return;
      }

      const jobs = readLocalJobs();
      const nextJobs = jobs.filter((j) => j.id !== id);
      if (nextJobs.length === jobs.length) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }
      writeLocalJobs(nextJobs);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete opportunity.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MauqaHub server listening on http://localhost:${PORT}`);
    if (schedulerActive) {
      const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
      setInterval(() => {
        performJobSync('scheduled').catch((err) => {
          console.error('Scheduled Pakistan job sync failed:', err);
        });
      }, SIX_HOURS_MS);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start MauqaHub server:', err);
  process.exit(1);
});
