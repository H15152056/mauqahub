import {
  staticAdminBootstrap,
  staticAdminCreate,
  staticAdminDelete,
  staticAdminDeduplicate,
  staticAdminList,
  staticAdminLogin,
  staticAdminLogout,
  staticAdminPublish,
  staticAdminReview,
  staticAdminServerOnly,
  staticAdminStatus,
  staticAdminSyncStatus,
  staticAdminUpdate,
  staticFetchById,
  staticFetchPublic,
} from './staticBackend';
import {
  Opportunity,
  OpportunityInput,
  SyncIntegrationStatus,
  SyncLogEntry,
} from '../types/opportunity';

export interface PublicJobsQuery {
  q?: string;
  type?: string;
  country?: string;
  province?: string;
  city?: string;
  category?: string;
  field?: string;
  subcategory?: string;
  job_type?: string;
  experience_level?: string;
  salary?: string;
  deadline?: string;
  scope?: string;
}

export interface AdminStatusResponse {
  storageMode: 'supabase' | 'local';
  setupRequired: boolean;
  authenticated: boolean;
  email: string | null;
  /** Only set in static (Supabase-only) mode so a refreshed page can resume the admin session. */
  token?: string;
}

export interface AdminSyncStatusResponse {
  schedulerActive: boolean;
  schedulerEnabledEnv: boolean;
  schedulerNote: string;
  storageMode: 'supabase' | 'local';
  integrations: SyncIntegrationStatus[];
  recentLogs: SyncLogEntry[];
}

let apiMode: 'unknown' | 'server' | 'static' = 'unknown';

/**
 * Calls the Node API. Returns null when no API exists on this host (static hosting:
 * 404/405, an HTML fallback page, or the server being unreachable) so callers can fall back
 * to the browser-only implementation instead of showing "Request failed with status 404".
 */
async function tryApi(path: string, init?: RequestInit): Promise<Response | null> {
  if (apiMode === 'static') return null;
  try {
    const res = await fetch(path, init);
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    if (!isJson) {
      apiMode = 'static';
      return null;
    }
    apiMode = 'server';
    return res;
  } catch {
    if (apiMode === 'unknown') return null;
    throw new Error('Network error. Please check your connection and try again.');
  }
}

function authInit(token: string, method?: string, body?: unknown): RequestInit {
  return {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  };
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPublicOpportunities(query: PublicJobsQuery): Promise<{
  jobs: Opportunity[];
  total: number;
}> {
  const params = new URLSearchParams();
  (Object.keys(query) as Array<keyof PublicJobsQuery>).forEach((key) => {
    const value = query[key]?.trim();
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  const res = await tryApi(`/api/jobs${qs ? `?${qs}` : ''}`);
  if (!res) return staticFetchPublic(query);
  return parseJsonResponse<{ jobs: Opportunity[]; total: number }>(res);
}

export async function fetchPublicOpportunityById(id: string): Promise<Opportunity> {
  const res = await tryApi(`/api/jobs/${encodeURIComponent(id)}`);
  if (!res) return staticFetchById(id);
  const data = await parseJsonResponse<{ job: Opportunity }>(res);
  return data.job;
}

export async function fetchAdminStatus(token: string | null): Promise<AdminStatusResponse> {
  const res = await tryApi('/api/admin/status', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res) return staticAdminStatus();
  return parseJsonResponse<AdminStatusResponse>(res);
}

export async function bootstrapAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await tryApi('/api/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res) return staticAdminBootstrap();
  return parseJsonResponse<{ token: string; email: string }>(res);
}

export async function loginAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const res = await tryApi('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res) return staticAdminLogin(email, password);
  return parseJsonResponse<{ token: string; email: string }>(res);
}

export async function logoutAdmin(): Promise<void> {
  const res = await tryApi('/api/admin/logout', { method: 'POST' }).catch(() => null);
  if (!res) await staticAdminLogout().catch(() => {});
}

export async function fetchAdminOpportunities(token: string): Promise<Opportunity[]> {
  const res = await tryApi('/api/admin/jobs', authInit(token));
  if (!res) return staticAdminList();
  const data = await parseJsonResponse<{ jobs: Opportunity[] }>(res);
  return data.jobs;
}

export async function createAdminOpportunity(token: string, payload: OpportunityInput): Promise<Opportunity> {
  const res = await tryApi('/api/admin/jobs', authInit(token, 'POST', payload));
  if (!res) return staticAdminCreate(payload);
  const data = await parseJsonResponse<{ job: Opportunity }>(res);
  return data.job;
}

export async function updateAdminOpportunity(
  token: string,
  id: string,
  payload: OpportunityInput
): Promise<Opportunity> {
  const res = await tryApi(`/api/admin/jobs/${encodeURIComponent(id)}`, authInit(token, 'PUT', payload));
  if (!res) return staticAdminUpdate(id, payload);
  const data = await parseJsonResponse<{ job: Opportunity }>(res);
  return data.job;
}

export async function togglePublishOpportunity(token: string, id: string, published: boolean): Promise<Opportunity> {
  const res = await tryApi(`/api/admin/jobs/${encodeURIComponent(id)}/publish`, authInit(token, 'PATCH', { published }));
  if (!res) return staticAdminPublish(id, published);
  const data = await parseJsonResponse<{ job: Opportunity }>(res);
  return data.job;
}

export async function deleteAdminOpportunity(token: string, id: string): Promise<void> {
  const res = await tryApi(`/api/admin/jobs/${encodeURIComponent(id)}`, authInit(token, 'DELETE'));
  if (!res) return staticAdminDelete(id);
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function fetchAdminSyncStatus(token: string): Promise<AdminSyncStatusResponse> {
  const res = await tryApi('/api/admin/sync/status', authInit(token));
  if (!res) return staticAdminSyncStatus();
  return parseJsonResponse<AdminSyncStatusResponse>(res);
}

export async function triggerAdminSync(token: string): Promise<{ syncLog: SyncLogEntry; totalJobs: number }> {
  const res = await tryApi('/api/admin/sync', authInit(token, 'POST'));
  if (!res) return staticAdminServerOnly();
  return parseJsonResponse<{ syncLog: SyncLogEntry; totalJobs: number }>(res);
}

export async function triggerAdminVerifyLinks(token: string): Promise<{ checkedCount: number; expiredCount: number }> {
  const res = await tryApi('/api/admin/verify-links', authInit(token, 'POST'));
  if (!res) return staticAdminServerOnly();
  return parseJsonResponse<{ checkedCount: number; expiredCount: number }>(res);
}

export async function importAdminJobFromUrl(
  token: string,
  payload: { url: string; source_name: string; company?: string; category?: string; province?: string }
): Promise<{
  job: Opportunity;
  linkStatus: { alive: boolean; httpStatus: number | null; reason?: string };
  detectedJsonLd: boolean;
}> {
  const res = await tryApi('/api/admin/jobs/import-url', authInit(token, 'POST', payload));
  if (!res) return staticAdminServerOnly();
  return parseJsonResponse<{
    job: Opportunity;
    linkStatus: { alive: boolean; httpStatus: number | null; reason?: string };
    detectedJsonLd: boolean;
  }>(res);
}

export async function reviewAdminJob(
  token: string,
  id: string,
  action: 'approve' | 'flag' | 'reject' | 'expire' | 'reactivate',
  notes?: string
): Promise<Opportunity> {
  const res = await tryApi(`/api/admin/jobs/${encodeURIComponent(id)}/review`, authInit(token, 'PATCH', { action, notes }));
  if (!res) return staticAdminReview(id, action, notes);
  const data = await parseJsonResponse<{ job: Opportunity }>(res);
  return data.job;
}

export async function deduplicateAdminJobs(token: string): Promise<{ removedCount: number }> {
  const res = await tryApi('/api/admin/jobs/deduplicate', authInit(token, 'POST'));
  if (!res) return staticAdminDeduplicate();
  return parseJsonResponse<{ removedCount: number }>(res);
}
