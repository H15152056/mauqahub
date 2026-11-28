import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { CAREER_FIELDS, resolveFieldForCategory } from '../data/careerFields';
import {
  AdminSyncStatusResponse,
  bootstrapAdmin,
  createAdminOpportunity,
  deduplicateAdminJobs,
  deleteAdminOpportunity,
  fetchAdminOpportunities,
  fetchAdminStatus,
  fetchAdminSyncStatus,
  importAdminJobFromUrl,
  loginAdmin,
  logoutAdmin,
  reviewAdminJob,
  togglePublishOpportunity,
  triggerAdminSync,
  triggerAdminVerifyLinks,
  updateAdminOpportunity,
} from '../lib/api';
import {
  ADMIN_COUNTRY_OPTIONS,
  CATEGORIES,
  EXPERIENCE_LEVELS,
  formatDeadline,
  getCountryFlag,
  isDeadlineActive,
  JOB_SOURCE_NAMES,
  JOB_TYPES,
  JobListingStatus,
  OPPORTUNITY_TYPES,
  Opportunity,
  OpportunityInput,
  OpportunityType,
  PAKISTAN_PROVINCES,
  VerificationStatus,
} from '../types/opportunity';

type ReviewTab =
  | 'all'
  | 'pending'
  | 'flagged'
  | 'verified'
  | 'expired'
  | 'pakistan_private';

function createEmptyForm(): OpportunityInput {
  return {
    type: 'Job',
    title: '',
    company: '',
    country: 'Pakistan',
    city: '',
    province: '',
    category: CATEGORIES[0],
    additional_categories: [],
    subcategory: CAREER_FIELDS[0].subcategories[0],
    job_type: 'Full-time',
    experience_level: 'All Levels',
    education: '',
    salary: '',
    eligibility: '',
    posted_date: null,
    deadline: null,
    apply_url: '',
    source_name: 'Company Careers',
    source_url: '',
    company_website: '',
    recruitment_email: '',
    email_verified: false,
    thumbnail_url: '',
    organization_logo_url: '',
    description: '',
    is_remote: false,
    verified: true,
    verification_status: 'verified',
    verification_notes: '',
    manually_verified: true,
    status: 'active',
    published: true,
  };
}

export function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [setupRequired, setSetupRequired] = useState<boolean>(false);
  const [storageMode, setStorageMode] = useState<'supabase' | 'local'>('local');
  const [checkingStatus, setCheckingStatus] = useState<boolean>(true);

  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const [jobsLoading, setJobsLoading] = useState<boolean>(false);
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<OpportunityInput>(createEmptyForm);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [adminSearch, setAdminSearch] = useState<string>('');
  const [activeTab, setActiveTab] = useState<ReviewTab>('all');

  // Sync, URL Verifier & Logs state
  const [syncStatus, setSyncStatus] = useState<AdminSyncStatusResponse | null>(null);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [verifyingLinks, setVerifyingLinks] = useState<boolean>(false);
  const [deduplicating, setDeduplicating] = useState<boolean>(false);
  const [showSyncDetails, setShowSyncDetails] = useState<boolean>(false);

  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [importUrl, setImportUrl] = useState<string>('');
  const [importSource, setImportSource] = useState<string>('Company Careers');
  const [importCompany, setImportCompany] = useState<string>('');
  const [importCategory, setImportCategory] = useState<string>('');
  const [importProvince, setImportProvince] = useState<string>('');
  const [importingUrl, setImportingUrl] = useState<boolean>(false);

  const loadStatus = useCallback(async () => {
    setCheckingStatus(true);
    try {
      const status = await fetchAdminStatus(token);
      setSetupRequired(status.setupRequired);
      setStorageMode(status.storageMode);
      if (status.authenticated && status.email) {
        setAdminEmail(status.email);
        // Static (Supabase) mode: resume the saved session after a page refresh
        if (status.token && !token) setToken(status.token);
      }
    } catch {
      // Safe fallback
    } finally {
      setCheckingStatus(false);
    }
  }, [token]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const loadJobs = useCallback(async (activeToken: string) => {
    setJobsLoading(true);
    try {
      const list = await fetchAdminOpportunities(activeToken);
      setJobs(list);
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to load opportunities.',
      });
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadSyncStatus = useCallback(async (activeToken: string) => {
    try {
      const status = await fetchAdminSyncStatus(activeToken);
      setSyncStatus(status);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadJobs(token);
      loadSyncStatus(token);
    }
  }, [token, loadJobs, loadSyncStatus]);

  async function handleBootstrap(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const result = await bootstrapAdmin(emailInput, passwordInput);
      setToken(result.token);
      setAdminEmail(result.email);
      setSetupRequired(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to initialize admin account.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const result = await loginAdmin(emailInput, passwordInput);
      setToken(result.token);
      setAdminEmail(result.email);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await logoutAdmin();
    setToken(null);
    setAdminEmail('');
    setJobs([]);
    setSyncStatus(null);
    setFormOpen(false);
    setImportOpen(false);
    setEditingId(null);
    setFeedback(null);
  }

  function openNewForm() {
    setEditingId(null);
    setFormState(createEmptyForm());
    setFormOpen(true);
    setImportOpen(false);
    setFeedback(null);
  }

  function openEditForm(job: Opportunity) {
    setEditingId(job.id);
    setFormState({
      type: job.type,
      title: job.title,
      company: job.company,
      country: job.country,
      city: job.city,
      province: job.province || '',
      category: resolveFieldForCategory(job.category)?.name || job.category,
      additional_categories: job.additional_categories || [],
      subcategory: job.subcategory || '',
      job_type: job.job_type,
      experience_level: job.experience_level || 'All Levels',
      education: job.education || '',
      salary: job.salary,
      eligibility: job.eligibility,
      posted_date: job.posted_date || null,
      deadline: job.deadline,
      apply_url: job.apply_url,
      source_job_id: job.source_job_id || '',
      source_name: job.source_name || 'Official Source',
      source_url: job.source_url || '',
      company_website: job.company_website || '',
      recruitment_email: job.recruitment_email || '',
      email_verified: Boolean(job.email_verified),
      thumbnail_url: job.thumbnail_url,
      organization_logo_url: job.organization_logo_url,
      description: job.description,
      is_remote: job.is_remote,
      verified: job.verified,
      verification_status: job.verification_status || (job.verified ? 'verified' : 'pending'),
      verification_notes: job.verification_notes || '',
      manually_verified: Boolean(job.manually_verified),
      status: job.status || 'active',
      published: job.published,
    });
    setFormOpen(true);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveOpportunity(e: FormEvent, publishOverride?: boolean) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setFeedback(null);

    const payload: OpportunityInput = {
      ...formState,
      posted_date:
        formState.posted_date && formState.posted_date.trim() !== ''
          ? formState.posted_date
          : null,
      deadline:
        formState.deadline && formState.deadline.trim() !== '' ? formState.deadline : null,
      published: publishOverride !== undefined ? publishOverride : formState.published,
    };

    try {
      if (editingId) {
        const updated = await updateAdminOpportunity(token, editingId, payload);
        setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setFeedback({
          kind: 'success',
          message: `"${updated.title}" has been updated.`,
        });
      } else {
        const created = await createAdminOpportunity(token, payload);
        setJobs((prev) => [created, ...prev]);
        setFeedback({
          kind: 'success',
          message: created.published
            ? `"${created.title}" has been published under ${created.category}.`
            : `"${created.title}" has been saved as a draft.`,
        });
      }
      setFormOpen(false);
      setEditingId(null);
      setFormState(createEmptyForm());
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Could not save opportunity.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(job: Opportunity) {
    if (!token) return;
    setFeedback(null);
    try {
      const updated = await togglePublishOpportunity(token, job.id, !job.published);
      setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setFeedback({
        kind: 'success',
        message: updated.published
          ? `"${updated.title}" is now published on the public site.`
          : `"${updated.title}" has been unpublished.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to change publish state.',
      });
    }
  }

  async function handleReviewAction(
    job: Opportunity,
    action: 'approve' | 'flag' | 'reject' | 'expire' | 'reactivate'
  ) {
    if (!token) return;
    setFeedback(null);
    try {
      const updated = await reviewAdminJob(token, job.id, action);
      setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      const labels: Record<typeof action, string> = {
        approve: `"${updated.title}" verified and published live.`,
        flag: `"${updated.title}" flagged for manual review.`,
        reject: `"${updated.title}" marked rejected.`,
        expire: `"${updated.title}" marked expired / closed.`,
        reactivate: `"${updated.title}" reactivated.`,
      };
      setFeedback({ kind: 'success', message: labels[action] });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to update review state.',
      });
    }
  }

  async function handleRunSync() {
    if (!token) return;
    setSyncing(true);
    setFeedback(null);
    try {
      const result = await triggerAdminSync(token);
      await Promise.all([loadJobs(token), loadSyncStatus(token)]);
      const log = result.syncLog;
      setFeedback({
        kind: 'success',
        message: `Synced ${log.sources_checked.length} sources: fetched ${log.fetched_count} Pakistan/remote roles, upserted ${log.upserted_count}, auto-published ${log.auto_published_count}, flagged ${log.flagged_count}, marked ${log.expired_marked_count} expired.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Pakistan job sync failed.',
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleVerifyLinks() {
    if (!token) return;
    setVerifyingLinks(true);
    setFeedback(null);
    try {
      const result = await triggerAdminVerifyLinks(token);
      await loadJobs(token);
      setFeedback({
        kind: 'success',
        message: `Verified ${result.checkedCount} active application links. Marked ${result.expiredCount} closed or expired.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Link verification failed.',
      });
    } finally {
      setVerifyingLinks(false);
    }
  }

  async function handleDeduplicate() {
    if (!token) return;
    setDeduplicating(true);
    setFeedback(null);
    try {
      const res = await deduplicateAdminJobs(token);
      await loadJobs(token);
      setFeedback({
        kind: 'success',
        message:
          res.removedCount > 0
            ? `Removed ${res.removedCount} duplicate job ${res.removedCount === 1 ? 'listing' : 'listings'}.`
            : 'No duplicate job listings found.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Deduplication failed.',
      });
    } finally {
      setDeduplicating(false);
    }
  }

  async function handleImportFromUrl(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setImportingUrl(true);
    setFeedback(null);
    try {
      const res = await importAdminJobFromUrl(token, {
        url: importUrl,
        source_name: importSource,
        company: importCompany,
        category: importCategory,
        province: importProvince,
      });
      setJobs((prev) => [res.job, ...prev]);
      setImportUrl('');
      setImportCompany('');
      setImportOpen(false);
      openEditForm(res.job);
      setFeedback({
        kind: 'success',
        message: `Imported "${res.job.title}" (${res.detectedJsonLd ? 'JobPosting schema detected' : 'page metadata extracted'}, HTTP ${res.linkStatus.httpStatus ?? 'N/A'}). Review details before publishing.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to inspect or import URL.',
      });
    } finally {
      setImportingUrl(false);
    }
  }

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteAdminOpportunity(token, deleteTarget.id);
      setJobs((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setFeedback({
        kind: 'success',
        message: `"${deleteTarget.title}" was permanently deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete opportunity.',
      });
    } finally {
      setDeleting(false);
    }
  }

  function toggleAdditionalCategory(catName: string) {
    const current = formState.additional_categories || [];
    if (catName === formState.category) return;
    const exists = current.includes(catName);
    setFormState({
      ...formState,
      additional_categories: exists
        ? current.filter((c) => c !== catName)
        : [...current, catName].slice(0, 4),
    });
  }

  const inputClass =
    'w-full min-h-[44px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--mh-primary)]/20';

  const activeFieldSubcategories =
    resolveFieldForCategory(formState.category)?.subcategories || [];

  const liveCount = jobs.filter(
    (j) =>
      j.published &&
      j.verified &&
      (j.status || 'active') === 'active' &&
      isDeadlineActive(j.deadline)
  ).length;
  const pendingReviewCount = jobs.filter(
    (j) =>
      (j.verification_status === 'pending' || (!j.verified && j.verification_status !== 'flagged' && j.verification_status !== 'rejected')) &&
      (j.status || 'active') === 'active'
  ).length;
  const flaggedCount = jobs.filter((j) => j.verification_status === 'flagged').length;
  const expiredCount = jobs.filter(
    (j) => (j.status || 'active') !== 'active' || !isDeadlineActive(j.deadline)
  ).length;

  const filteredAdminJobs = jobs.filter((j) => {
    const active = (j.status || 'active') === 'active' && isDeadlineActive(j.deadline);
    if (activeTab === 'pending') {
      const isPending =
        j.verification_status === 'pending' ||
        (!j.verified && j.verification_status !== 'flagged' && j.verification_status !== 'rejected');
      if (!isPending || !active) return false;
    } else if (activeTab === 'flagged') {
      if (j.verification_status !== 'flagged') return false;
    } else if (activeTab === 'verified') {
      if (!(j.published && j.verified && active)) return false;
    } else if (activeTab === 'expired') {
      if (active) return false;
    } else if (activeTab === 'pakistan_private') {
      if (j.country.toLowerCase() !== 'pakistan' || j.type === 'Scholarship') return false;
    }

    const term = adminSearch.trim().toLowerCase();
    if (!term) return true;
    return (
      j.title.toLowerCase().includes(term) ||
      j.company.toLowerCase().includes(term) ||
      j.country.toLowerCase().includes(term) ||
      (j.province || '').toLowerCase().includes(term) ||
      j.category.toLowerCase().includes(term) ||
      (j.source_name || '').toLowerCase().includes(term)
    );
  });

  const tabs: Array<{ id: ReviewTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: jobs.length },
    { id: 'pending', label: 'Pending Review', count: pendingReviewCount },
    { id: 'flagged', label: 'Flagged', count: flaggedCount },
    { id: 'verified', label: 'Verified & Live', count: liveCount },
    { id: 'expired', label: 'Expired / Closed', count: expiredCount },
    {
      id: 'pakistan_private',
      label: 'Pakistan Private',
      count: jobs.filter((j) => j.country.toLowerCase() === 'pakistan' && j.type !== 'Scholarship')
        .length,
    },
  ];

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title="Admin Panel – MauqaHub"
        description="Restricted MauqaHub administrator workspace."
        canonicalPath="/admin"
        noIndex={true}
      />

      {checkingStatus && !token ? (
        <div className="mx-auto max-w-md rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8">
          <p className="text-sm text-[var(--mh-muted)]">Checking admin session...</p>
        </div>
      ) : !token ? (
        <div className="mx-auto max-w-md rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[var(--mh-text)]">
            {setupRequired ? 'Initialize Admin Access' : 'MauqaHub Admin Login'}
          </h1>
          <p className="mt-2 text-sm text-[var(--mh-muted)]">
            {setupRequired
              ? 'Create the initial administrator credentials to manage MauqaHub listings.'
              : 'Sign in with your administrator email and password to manage opportunities.'}
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[var(--mh-error)]/40 bg-[var(--mh-error-bg)] p-3 text-sm font-semibold text-[var(--mh-error)]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={setupRequired ? handleBootstrap : handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-[var(--mh-text)]">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@mauqahub.org"
                className={`${inputClass} mt-1.5`}
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[var(--mh-text)]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={setupRequired ? 8 : 1}
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={setupRequired ? 'At least 8 characters' : 'Enter password'}
                className={`${inputClass} mt-1.5`}
              />
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-sm font-semibold text-[var(--mh-text)]"
                >
                  Confirm password
                </label>
                <input
                  id="admin-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Re-enter password"
                  className={`${inputClass} mt-1.5`}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="min-h-[44px] w-full rounded-lg bg-[var(--mh-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] disabled:opacity-60 cursor-pointer"
            >
              {authLoading
                ? 'Please wait...'
                : setupRequired
                ? 'Create Admin Account'
                : 'Log in'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 border-b border-[var(--mh-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]">
                Admin Dashboard
              </h1>
              <p className="mt-1 text-sm text-[var(--mh-muted)]">
                Signed in as <span className="font-semibold text-[var(--mh-text)]">{adminEmail}</span>{' '}
                · Database: {storageMode === 'supabase' ? 'Supabase PostgreSQL' : 'Local persistent store'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openNewForm}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-4 py-2 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add opportunity
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] transition-colors duration-150 hover:border-[var(--mh-primary)] cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            </div>
          </div>

          {/* Summary Counts */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4">
              <p className="text-xs font-semibold text-[var(--mh-muted)]">Total listings</p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--mh-text)] tabular-nums">
                {jobs.length}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4">
              <p className="text-xs font-semibold text-[var(--mh-muted)]">Verified &amp; live</p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--mh-primary)] tabular-nums">
                {liveCount}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4">
              <p className="text-xs font-semibold text-[var(--mh-muted)]">Pending / Flagged</p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--mh-orange)] tabular-nums">
                {pendingReviewCount + flaggedCount}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4">
              <p className="text-xs font-semibold text-[var(--mh-muted)]">Expired / Closed</p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--mh-muted)] tabular-nums">
                {expiredCount}
              </p>
            </div>
          </div>

          {/* Pakistan Private Jobs Sync & Verification Tools */}
          <section
            aria-label="Pakistan job discovery and verification tools"
            className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--mh-text)]">
                  Pakistan Private Jobs Discovery &amp; Verification
                </h2>
                <p className="mt-0.5 text-xs text-[var(--mh-muted)]">
                  {syncStatus?.schedulerNote ||
                    'Collects verified private-sector roles from official ATS feeds, Remotive, and authorized APIs.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleRunSync}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--mh-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--mh-primary-contrast)] hover:bg-[var(--mh-primary-hover)] disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {syncing ? 'Syncing...' : 'Sync Pakistan Sources'}
                </button>

                <button
                  type="button"
                  disabled={verifyingLinks}
                  onClick={handleVerifyLinks}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--mh-primary)]" aria-hidden="true" />
                  {verifyingLinks ? 'Checking...' : 'Verify Links & Expiry'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setImportOpen((prev) => !prev);
                    setFormOpen(false);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
                >
                  <Link2 className="h-3.5 w-3.5 text-[var(--mh-orange)]" aria-hidden="true" />
                  Import Official URL
                </button>

                <button
                  type="button"
                  disabled={deduplicating}
                  onClick={handleDeduplicate}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-muted)] hover:text-[var(--mh-text)] disabled:opacity-60 cursor-pointer"
                >
                  {deduplicating ? 'Cleaning...' : 'Deduplicate'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSyncDetails((prev) => !prev)}
                  className="min-h-[38px] px-2 text-xs font-semibold text-[var(--mh-primary)] hover:underline cursor-pointer"
                >
                  {showSyncDetails ? 'Hide sources & logs' : 'Sources & logs'}
                </button>
              </div>
            </div>

            {importOpen && (
              <form
                onSubmit={handleImportFromUrl}
                className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--mh-border)] pt-4 sm:grid-cols-2 lg:grid-cols-6"
              >
                <div className="lg:col-span-2">
                  <label htmlFor="import-url" className="block text-xs font-semibold text-[var(--mh-text)]">
                    Job Posting URL
                  </label>
                  <input
                    id="import-url"
                    type="url"
                    required
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="https://company.com/careers/role"
                    className={`${inputClass} mt-1`}
                  />
                </div>
                <div>
                  <label htmlFor="import-source" className="block text-xs font-semibold text-[var(--mh-text)]">
                    Source Label
                  </label>
                  <select
                    id="import-source"
                    value={importSource}
                    onChange={(e) => setImportSource(e.target.value)}
                    className={`${inputClass} mt-1`}
                  >
                    {JOB_SOURCE_NAMES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="import-company" className="block text-xs font-semibold text-[var(--mh-text)]">
                    Company (optional)
                  </label>
                  <input
                    id="import-company"
                    type="text"
                    value={importCompany}
                    onChange={(e) => setImportCompany(e.target.value)}
                    placeholder="Employer name"
                    className={`${inputClass} mt-1`}
                  />
                </div>
                <div>
                  <label htmlFor="import-province" className="block text-xs font-semibold text-[var(--mh-text)]">
                    Province (optional)
                  </label>
                  <select
                    id="import-province"
                    value={importProvince}
                    onChange={(e) => setImportProvince(e.target.value)}
                    className={`${inputClass} mt-1`}
                  >
                    <option value="">Auto-detect</option>
                    {PAKISTAN_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    disabled={importingUrl}
                    className="min-h-[44px] w-full rounded-lg bg-[var(--mh-primary)] px-4 py-2 text-xs font-semibold text-[var(--mh-primary-contrast)] hover:bg-[var(--mh-primary-hover)] disabled:opacity-60 cursor-pointer"
                  >
                    {importingUrl ? 'Inspecting...' : 'Inspect & Import'}
                  </button>
                </div>
                <p className="sm:col-span-2 lg:col-span-6 text-[11px] text-[var(--mh-muted)]">
                  Portal links (LinkedIn, Indeed, Rozee.pk, Mustakbil.com, BrightSpyre) are saved as Pending Review until confirmed against the employer career page.
                </p>
              </form>
            )}

            {showSyncDetails && syncStatus && (
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--mh-border)] pt-4 lg:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--mh-muted)]">
                    Configured &amp; Optional Sources
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {syncStatus.integrations.map((intg) => (
                      <li
                        key={intg.name}
                        className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--mh-text)]">{intg.name}</span>
                          <span
                            className={`font-semibold ${
                              intg.configured ? 'text-[var(--mh-primary)]' : 'text-[var(--mh-orange)]'
                            }`}
                          >
                            {intg.configured ? 'Active' : 'Env Key Needed'}
                          </span>
                        </div>
                        <p className="mt-1 text-[var(--mh-muted)]">{intg.description}</p>
                        {!intg.configured && intg.envVars && (
                          <p className="mt-1 text-[11px] font-semibold text-[var(--mh-text)]">
                            Required env: {intg.envVars.join(', ')}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--mh-muted)]">
                    Recent Sync Runs
                  </h3>
                  {syncStatus.recentLogs.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--mh-muted)]">
                      No sync runs recorded yet. Click “Sync Pakistan Sources” to fetch verified Pakistan private-sector openings.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {syncStatus.recentLogs.slice(0, 5).map((log) => (
                        <li
                          key={log.id}
                          className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 font-semibold text-[var(--mh-text)]">
                            <span>
                              {log.trigger_type === 'scheduled' ? 'Scheduled Sync' : 'Manual Sync'} ·{' '}
                              {new Date(log.started_at).toLocaleString()}
                            </span>
                            <span className="text-[var(--mh-primary)] tabular-nums">
                              +{log.upserted_count} updated
                            </span>
                          </div>
                          <p className="mt-1 text-[var(--mh-muted)] tabular-nums">
                            Fetched {log.fetched_count} · Published {log.auto_published_count} · Flagged{' '}
                            {log.flagged_count} · Expired {log.expired_marked_count}
                          </p>
                          {log.errors.length > 0 && (
                            <p className="mt-1 text-[var(--mh-error)]">
                              Source warnings: {log.errors.map((e) => `${e.source} (${e.message})`).join('; ')}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>

          {feedback && (
            <div
              role="status"
              className={`rounded-lg border p-4 text-sm font-semibold ${
                feedback.kind === 'success'
                  ? 'border-[var(--mh-primary)]/40 bg-[var(--mh-soft-green)] text-[var(--mh-text)]'
                  : 'border-[var(--mh-error)]/40 bg-[var(--mh-error-bg)] text-[var(--mh-error)]'
              }`}
            >
              {feedback.message}
            </div>
          )}

          {formOpen && (
            <section
              aria-label={editingId ? 'Edit opportunity' : 'Add opportunity'}
              className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[var(--mh-border)] pb-4">
                <h2 className="font-display text-xl font-bold text-[var(--mh-text)]">
                  {editingId ? 'Edit opportunity' : 'Add new opportunity'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setEditingId(null);
                  }}
                  className="text-sm font-semibold text-[var(--mh-muted)] hover:text-[var(--mh-text)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={(e) => handleSaveOpportunity(e)} className="mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label htmlFor="field-type" className="block text-sm font-semibold text-[var(--mh-text)]">
                      Opportunity type
                    </label>
                    <select
                      id="field-type"
                      required
                      value={formState.type}
                      onChange={(e) =>
                        setFormState({ ...formState, type: e.target.value as OpportunityType })
                      }
                      className={`${inputClass} mt-1.5`}
                    >
                      {OPPORTUNITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="field-title" className="block text-sm font-semibold text-[var(--mh-text)]">
                      Official opportunity title
                    </label>
                    <input
                      id="field-title"
                      type="text"
                      required
                      value={formState.title}
                      onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                      placeholder="e.g. Senior Backend Engineer"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-company"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Organization or company name
                    </label>
                    <input
                      id="field-company"
                      type="text"
                      required
                      value={formState.company}
                      onChange={(e) => setFormState({ ...formState, company: e.target.value })}
                      placeholder="e.g. Systems Limited / Careem"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-country"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Country
                    </label>
                    <select
                      id="field-country"
                      required
                      value={formState.country}
                      onChange={(e) => setFormState({ ...formState, country: e.target.value })}
                      className={`${inputClass} mt-1.5`}
                    >
                      {ADMIN_COUNTRY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="field-city" className="block text-sm font-semibold text-[var(--mh-text)]">
                      City or remote location
                    </label>
                    <input
                      id="field-city"
                      type="text"
                      required
                      value={formState.city}
                      onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                      placeholder="e.g. Lahore or Remote"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label htmlFor="field-province" className="block text-sm font-semibold text-[var(--mh-text)]">
                      Province (Pakistan, optional)
                    </label>
                    <select
                      id="field-province"
                      value={formState.province || ''}
                      onChange={(e) => setFormState({ ...formState, province: e.target.value })}
                      className={`${inputClass} mt-1.5`}
                    >
                      <option value="">Not applicable / Nationwide</option>
                      {PAKISTAN_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-category"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Primary career field
                    </label>
                    <select
                      id="field-category"
                      required
                      value={formState.category}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        const subs = resolveFieldForCategory(nextCat)?.subcategories || [];
                        setFormState({
                          ...formState,
                          category: nextCat,
                          subcategory: subs[0] || '',
                          additional_categories: (formState.additional_categories || []).filter(
                            (c) => c !== nextCat
                          ),
                        });
                      }}
                      className={`${inputClass} mt-1.5`}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-subcategory"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Specialty / Subcategory
                    </label>
                    <select
                      id="field-subcategory"
                      value={formState.subcategory || ''}
                      onChange={(e) => setFormState({ ...formState, subcategory: e.target.value })}
                      className={`${inputClass} mt-1.5`}
                    >
                      <option value="">General</option>
                      {activeFieldSubcategories.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-job-type"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Format / Level
                    </label>
                    <select
                      id="field-job-type"
                      required
                      value={formState.job_type}
                      onChange={(e) => setFormState({ ...formState, job_type: e.target.value })}
                      className={`${inputClass} mt-1.5`}
                    >
                      {JOB_TYPES.map((jt) => (
                        <option key={jt} value={jt}>
                          {jt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-exp-level"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Experience level
                    </label>
                    <select
                      id="field-exp-level"
                      value={formState.experience_level || 'All Levels'}
                      onChange={(e) =>
                        setFormState({ ...formState, experience_level: e.target.value })
                      }
                      className={`${inputClass} mt-1.5`}
                    >
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-education"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Education requirement (optional)
                    </label>
                    <input
                      id="field-education"
                      type="text"
                      value={formState.education || ''}
                      onChange={(e) => setFormState({ ...formState, education: e.target.value })}
                      placeholder="e.g. Bachelor's degree in CS"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-posted-date"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Posted date (optional)
                    </label>
                    <input
                      id="field-posted-date"
                      type="date"
                      value={formState.posted_date ?? ''}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          posted_date: e.target.value ? e.target.value : null,
                        })
                      }
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-deadline"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Deadline (optional)
                    </label>
                    <input
                      id="field-deadline"
                      type="date"
                      value={formState.deadline ?? ''}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          deadline: e.target.value ? e.target.value : null,
                        })
                      }
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-salary"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Funding or salary (optional)
                    </label>
                    <input
                      id="field-salary"
                      type="text"
                      value={formState.salary}
                      onChange={(e) => setFormState({ ...formState, salary: e.target.value })}
                      placeholder="Leave blank if not disclosed"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="field-apply-url"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Official application URL
                    </label>
                    <input
                      id="field-apply-url"
                      type="text"
                      required
                      value={formState.apply_url}
                      onChange={(e) => setFormState({ ...formState, apply_url: e.target.value })}
                      placeholder="https://official-organization.org/apply"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-source-name"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Source name
                    </label>
                    <select
                      id="field-source-name"
                      value={formState.source_name || 'Official Source'}
                      onChange={(e) => setFormState({ ...formState, source_name: e.target.value })}
                      className={`${inputClass} mt-1.5`}
                    >
                      {JOB_SOURCE_NAMES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-source-url"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Original source URL (optional)
                    </label>
                    <input
                      id="field-source-url"
                      type="url"
                      value={formState.source_url || ''}
                      onChange={(e) => setFormState({ ...formState, source_url: e.target.value })}
                      placeholder="https://..."
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-company-website"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Company website (optional)
                    </label>
                    <input
                      id="field-company-website"
                      type="url"
                      value={formState.company_website || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, company_website: e.target.value })
                      }
                      placeholder="https://company.com"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-recruitment-email"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Recruitment email (optional)
                    </label>
                    <input
                      id="field-recruitment-email"
                      type="email"
                      value={formState.recruitment_email || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, recruitment_email: e.target.value })
                      }
                      placeholder="careers@company.com"
                      className={`${inputClass} mt-1.5`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="field-verif-status"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Verification status
                    </label>
                    <select
                      id="field-verif-status"
                      value={formState.verification_status || 'verified'}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          verification_status: e.target.value as VerificationStatus,
                          verified: e.target.value === 'verified',
                        })
                      }
                      className={`${inputClass} mt-1.5`}
                    >
                      <option value="verified">Verified</option>
                      <option value="pending">Pending Review</option>
                      <option value="flagged">Flagged</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="field-listing-status"
                      className="block text-sm font-semibold text-[var(--mh-text)]"
                    >
                      Listing status
                    </label>
                    <select
                      id="field-listing-status"
                      value={formState.status || 'active'}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          status: e.target.value as JobListingStatus,
                        })
                      }
                      className={`${inputClass} mt-1.5`}
                    >
                      <option value="active">Active</option>
                      <option value="expired">Expired</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="block text-sm font-semibold text-[var(--mh-text)]">
                    Additional career fields (optional multi-category mapping)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {CATEGORIES.filter((cat) => cat !== formState.category).map((cat) => {
                      const active = (formState.additional_categories || []).includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleAdditionalCategory(cat)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                            active
                              ? 'border-[var(--mh-primary)] bg-[var(--mh-soft-green)] text-[var(--mh-primary)]'
                              : 'border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="field-eligibility"
                    className="block text-sm font-semibold text-[var(--mh-text)]"
                  >
                    Eligibility
                  </label>
                  <textarea
                    id="field-eligibility"
                    rows={3}
                    value={formState.eligibility}
                    onChange={(e) => setFormState({ ...formState, eligibility: e.target.value })}
                    placeholder="Summarize who can apply (education, experience, or nationality requirements)."
                    className={`${inputClass} mt-1.5 py-2.5 leading-relaxed`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-description"
                    className="block text-sm font-semibold text-[var(--mh-text)]"
                  >
                    Description
                  </label>
                  <textarea
                    id="field-description"
                    required
                    rows={6}
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                    placeholder="Provide clear responsibilities, funding details, and official application steps."
                    className={`${inputClass} mt-1.5 py-3 leading-relaxed`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-verif-notes"
                    className="block text-sm font-semibold text-[var(--mh-text)]"
                  >
                    Verification notes (admin only)
                  </label>
                  <input
                    id="field-verif-notes"
                    type="text"
                    value={formState.verification_notes || ''}
                    onChange={(e) =>
                      setFormState({ ...formState, verification_notes: e.target.value })
                    }
                    placeholder="Verification check notes or flag reason"
                    className={`${inputClass} mt-1.5`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mh-border)] pt-4">
                  <div className="flex flex-wrap items-center gap-5">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--mh-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.published)}
                        onChange={(e) => setFormState({ ...formState, published: e.target.checked })}
                        className="h-4 w-4 accent-[var(--mh-primary)]"
                      />
                      Publish on MauqaHub
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--mh-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.verified)}
                        onChange={(e) => setFormState({ ...formState, verified: e.target.checked })}
                        className="h-4 w-4 accent-[var(--mh-primary)]"
                      />
                      Verified official source
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--mh-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.manually_verified)}
                        onChange={(e) =>
                          setFormState({ ...formState, manually_verified: e.target.checked })
                        }
                        className="h-4 w-4 accent-[var(--mh-primary)]"
                      />
                      Lock from auto-overwrite
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--mh-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.is_remote)}
                        onChange={(e) => setFormState({ ...formState, is_remote: e.target.checked })}
                        className="h-4 w-4 accent-[var(--mh-primary)]"
                      />
                      Remote-eligible
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!editingId && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={(e) => handleSaveOpportunity(e, false)}
                        className="min-h-[44px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] disabled:opacity-60 cursor-pointer"
                      >
                        Save as draft
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[44px] rounded-lg bg-[var(--mh-primary)] px-5 py-2 text-sm font-semibold text-[var(--mh-primary-contrast)] hover:bg-[var(--mh-primary-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      {saving
                        ? 'Saving...'
                        : editingId
                        ? 'Save changes'
                        : formState.published
                        ? 'Publish opportunity'
                        : 'Save opportunity'}
                    </button>
                  </div>
                </div>
              </form>
            </section>
          )}

          {/* Review Queue & Opportunities List */}
          <section
            aria-label="Opportunities and verification queue"
            className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)]"
          >
            <div className="flex flex-col gap-3 border-b border-[var(--mh-border)] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-bold text-[var(--mh-text)]">
                  Opportunities &amp; Verification Queue
                </h2>
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Filter by title, company, province, source..."
                  aria-label="Filter admin listings"
                  className="min-h-[40px] w-full sm:w-72 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-3 py-1.5 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                        : 'border border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)] hover:text-[var(--mh-text)]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>
            </div>

            {jobsLoading ? (
              <div className="p-6 text-sm text-[var(--mh-muted)]">Loading listings...</div>
            ) : filteredAdminJobs.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--mh-muted)]">
                No listings match this filter.
              </div>
            ) : (
              <div className="divide-y divide-[var(--mh-border)]">
                {filteredAdminJobs.map((job) => {
                  const active =
                    (job.status || 'active') === 'active' && isDeadlineActive(job.deadline);
                  const statusLabel =
                    (job.status || 'active') !== 'active' || !isDeadlineActive(job.deadline)
                      ? 'Expired / Closed'
                      : job.verification_status === 'flagged'
                      ? 'Flagged'
                      : job.verification_status === 'rejected'
                      ? 'Rejected'
                      : !job.verified || job.verification_status === 'pending'
                      ? 'Pending Review'
                      : !job.published
                      ? 'Draft'
                      : 'Verified & Live';

                  const statusClass =
                    statusLabel === 'Verified & Live'
                      ? 'text-[var(--mh-primary)]'
                      : statusLabel === 'Flagged' || statusLabel === 'Pending Review'
                      ? 'text-[var(--mh-orange)]'
                      : statusLabel === 'Expired / Closed' || statusLabel === 'Rejected'
                      ? 'text-[var(--mh-error)]'
                      : 'text-[var(--mh-muted)]';

                  return (
                    <div
                      key={job.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                          <span className="text-[var(--mh-primary)]">{job.type}</span>
                          <span aria-hidden="true" className="text-[var(--mh-muted)]">
                            ·
                          </span>
                          <span className="text-[var(--mh-muted)]">{job.category}</span>
                          {(job.additional_categories || []).map((extra) => (
                            <span key={extra} className="text-[var(--mh-muted)]">
                              + {extra}
                            </span>
                          ))}
                          <span aria-hidden="true" className="text-[var(--mh-muted)]">
                            ·
                          </span>
                          <span className={statusClass}>{statusLabel}</span>
                          {job.manually_verified && (
                            <span className="inline-flex items-center gap-1 text-[var(--mh-primary)]">
                              · <Sparkles className="h-3 w-3" aria-hidden="true" /> Manual Lock
                            </span>
                          )}
                        </div>

                        <p className="font-display text-base font-bold text-[var(--mh-text)]">
                          {job.title}
                        </p>
                        <p className="text-sm text-[var(--mh-muted)]">
                          {job.company} · {getCountryFlag(job.country)} {job.country}
                          {job.city ? `, ${job.city}` : ''}
                          {job.province ? ` (${job.province})` : ''} ·{' '}
                          <span className="tabular-nums">{formatDeadline(job.deadline)}</span>
                        </p>
                        <p className="text-xs text-[var(--mh-muted)]">
                          Source: <span className="font-semibold">{job.source_name || 'Official Source'}</span>
                          {job.last_checked_at
                            ? ` · Checked ${job.last_checked_at.slice(0, 10)}`
                            : ''}
                          {job.source_url ? (
                            <>
                              {' · '}
                              <a
                                href={job.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--mh-primary)] hover:underline"
                              >
                                Source link
                              </a>
                            </>
                          ) : null}
                        </p>
                        {job.verification_notes && (
                          <p className="text-xs text-[var(--mh-muted)]">{job.verification_notes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {job.published && job.verified && active && (
                          <Link
                            to={`/jobs/${job.id}`}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)]"
                          >
                            View
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}

                        {(!job.verified || !job.published || job.verification_status === 'flagged' || job.verification_status === 'pending') && (
                          <button
                            type="button"
                            onClick={() => handleReviewAction(job, 'approve')}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--mh-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-primary-contrast)] hover:bg-[var(--mh-primary-hover)] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve &amp; Publish
                          </button>
                        )}

                        {active ? (
                          <button
                            type="button"
                            onClick={() => handleReviewAction(job, 'expire')}
                            className="min-h-[36px] rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-muted)] hover:border-[var(--mh-error)] hover:text-[var(--mh-error)] cursor-pointer"
                          >
                            Mark Expired
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReviewAction(job, 'reactivate')}
                            className="min-h-[36px] rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-primary)] hover:border-[var(--mh-primary)] cursor-pointer"
                          >
                            Reactivate
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleTogglePublish(job)}
                          className="min-h-[36px] rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
                        >
                          {job.published ? 'Unpublish' : 'Publish'}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditForm(job)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(job)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--mh-error)]/40 px-3 py-1.5 text-xs font-semibold text-[var(--mh-error)] hover:bg-[var(--mh-error-bg)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6">
            <h2 id="delete-modal-title" className="font-display text-xl font-bold text-[var(--mh-text)]">
              Delete this opportunity?
            </h2>
            <p className="mt-2 text-sm text-[var(--mh-muted)]">
              Are you sure you want to permanently remove{' '}
              <span className="font-semibold text-[var(--mh-text)]">{deleteTarget.title}</span>? This
              action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] rounded-lg border border-[var(--mh-border)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="min-h-[44px] rounded-lg bg-[var(--mh-error)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
