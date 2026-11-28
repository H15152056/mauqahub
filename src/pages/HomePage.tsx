import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bot } from 'lucide-react';
import { CategoryFieldCard } from '../components/CategoryFieldCard';
import { HeroIllustration } from '../components/HeroIllustration';
import { HZLogo } from '../components/HZLogo';
import { OpportunityCard } from '../components/OpportunityCard';
import { PakistanPortalCard } from '../components/PakistanPortalCard';
import { SearchFilterBar, SearchFilters } from '../components/SearchFilterBar';
import { SeoHead } from '../components/SeoHead';
import { useAiAssistant } from '../context/AiAssistantContext';
import { CAREER_FIELDS, resolveFieldForCategory } from '../data/careerFields';
import { PAKISTAN_OFFICIAL_PORTALS, PAKISTAN_PORTALS_DISCLAIMER } from '../data/pakistanPortals';
import { fetchPublicOpportunities } from '../lib/api';
import { HERO_IMAGE_PATH, Opportunity } from '../types/opportunity';

interface SectionBlockProps {
  title: string;
  subtitle: string;
  viewAllTo: string;
  items: Opportunity[];
}

function OpportunitySectionBlock({ title, subtitle, viewAllTo, items }: SectionBlockProps) {
  if (items.length === 0) return null;

  return (
    <section aria-label={title} className="pt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--mh-border)] pb-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--mh-text)]">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--mh-muted)]">{subtitle}</p>
        </div>

        <Link
          to={viewAllTo}
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
        >
          View All
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 3).map((job) => (
          <OpportunityCard key={job.id} opportunity={job} />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { openWidget } = useAiAssistant();

  const urlFilters = useMemo<SearchFilters>(
    () => ({
      q: searchParams.get('q') || '',
      type: searchParams.get('type') || '',
      country: searchParams.get('country') || '',
      province: searchParams.get('province') || '',
      category: searchParams.get('category') || '',
      scope: searchParams.get('scope') || '',
    }),
    [searchParams]
  );

  const [draft, setDraft] = useState<SearchFilters>(urlFilters);
  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  useEffect(() => {
    setDraft(urlFilters);
  }, [urlFilters]);

  const loadOpportunities = useCallback(async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicOpportunities(filters);
      setJobs(data.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load opportunities right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOpportunities(urlFilters);
  }, [urlFilters, loadOpportunities]);

  function applyFilters(next: SearchFilters) {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set('q', next.q.trim());
    if (next.type) params.set('type', next.type);
    if (next.country) params.set('country', next.country);
    if (next.province) params.set('province', next.province);
    if (next.category) params.set('category', next.category);
    if (next.scope) params.set('scope', next.scope);
    setSearchParams(params);
  }

  function handleDraftChange(next: SearchFilters) {
    setDraft(next);
    if (
      next.type !== draft.type ||
      next.country !== draft.country ||
      next.province !== draft.province ||
      next.category !== draft.category ||
      next.scope !== draft.scope
    ) {
      applyFilters(next);
    }
  }

  function handleClear() {
    const empty: SearchFilters = {
      q: '',
      type: '',
      country: '',
      province: '',
      category: '',
      scope: '',
    };
    setDraft(empty);
    setSearchParams(new URLSearchParams());
  }

  const hasActiveUrlFilters = Boolean(
    urlFilters.q ||
      urlFilters.type ||
      urlFilters.country ||
      urlFilters.province ||
      urlFilters.category ||
      urlFilters.scope
  );
  const hasAnyDraftOrUrlFilters = hasActiveUrlFilters || Boolean(draft.q);

  const fieldCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const field of CAREER_FIELDS) {
      counts[field.slug] = 0;
    }
    for (const job of jobs) {
      const matchedSlugs = new Set<string>();
      const primary = resolveFieldForCategory(job.category);
      if (primary) matchedSlugs.add(primary.slug);
      for (const extra of job.additional_categories || []) {
        const extraField = resolveFieldForCategory(extra);
        if (extraField) matchedSlugs.add(extraField.slug);
      }
      for (const slug of matchedSlugs) {
        counts[slug] = (counts[slug] || 0) + 1;
      }
    }
    return counts;
  }, [jobs]);

  const latestJobs = useMemo(() => jobs.filter((j) => j.type === 'Job'), [jobs]);
  const latestInternships = useMemo(() => jobs.filter((j) => j.type === 'Internship'), [jobs]);
  const latestScholarships = useMemo(() => jobs.filter((j) => j.type === 'Scholarship'), [jobs]);
  const pakistanOpportunities = useMemo(
    () => jobs.filter((j) => j.country.toLowerCase() === 'pakistan'),
    [jobs]
  );
  const internationalOpportunities = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.country.toLowerCase() !== 'pakistan' && j.country.toLowerCase() !== 'remote'
      ),
    [jobs]
  );
  const remoteOpportunities = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.is_remote ||
          j.country.toLowerCase() === 'remote' ||
          j.job_type.toLowerCase().includes('remote')
      ),
    [jobs]
  );

  return (
    <main className="mx-auto max-w-[1080px] px-4 sm:px-6">
      <SeoHead
        title="MauqaHub – Jobs, Internships & Scholarships Worldwide"
        description="Find the latest jobs, internships and fully funded scholarships in Pakistan and around the world. Check eligibility, deadlines and official application links."
        canonicalPath="/"
      />

      {/* Two-Column Hero Section */}
      <section className="mh-hero-fade py-10 sm:py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="mb-3 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--mh-primary)]">
              <span className="inline-block h-0.5 w-5 shrink-0 bg-[var(--mh-orange)]" aria-hidden="true" />
              <span>One opportunity can change everything.</span>
            </p>

            <h1
              className="font-display font-bold leading-[1.12] text-[var(--mh-text)]"
              style={{ fontSize: 'clamp(2.1rem, 4vw, 3.05rem)', textWrap: 'balance' }}
            >
              Your <span className="text-[var(--mh-primary)]">Dreams</span> Deserve an{' '}
              <span className="text-[var(--mh-primary)] underline decoration-[var(--mh-orange)] decoration-2 underline-offset-4">
                Opportunity
              </span>
              .
            </h1>

            <p className="mt-4 max-w-[54ch] text-base sm:text-lg text-[var(--mh-muted)]">
              Every great journey begins with a single opportunity. Discover jobs, scholarships, and internships that bring you closer to the future you deserve.
            </p>

            <p className="mt-3 text-sm sm:text-base font-semibold text-[var(--mh-text)]">
              Your talent has no borders. Your future has no limits.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/fields"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]"
              >
                Explore Opportunities
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={openWidget}
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] px-5 py-2.5 text-sm font-semibold text-[var(--mh-text)] transition-colors duration-150 hover:border-[var(--mh-orange)] hover:text-[var(--mh-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] cursor-pointer"
              >
                Start Your Journey
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            {!heroImgFailed ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-soft-green)]">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="3D illustration of a modern laptop showing a job, internship, and scholarship discovery interface surrounded by a briefcase, CV resume, graduation cap, scholarship certificate, search icon, and upward career growth staircase"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="aspect-video w-full object-cover"
                />
              </div>
            ) : (
              <HeroIllustration />
            )}
          </div>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <SearchFilterBar
        draft={draft}
        hasActiveFilters={hasAnyDraftOrUrlFilters}
        onDraftChange={handleDraftChange}
        onSubmit={() => applyFilters(draft)}
        onClear={handleClear}
      />

      {/* Loading / Error States */}
      {error && (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-[var(--mh-error)]/40 bg-[var(--mh-error-bg)] p-4 text-sm text-[var(--mh-error)]"
        >
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => loadOpportunities(urlFilters)}
            className="mt-2 font-semibold underline underline-offset-2 cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}

      {loading && !error && (
        <section className="mt-8" aria-busy="true">
          <div className="mb-4 h-4 w-44 rounded bg-[var(--mh-border)] animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-44 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4 animate-pulse"
              >
                <div className="h-3 w-28 rounded bg-[var(--mh-border)]" />
                <div className="mt-3 h-5 w-4/5 rounded bg-[var(--mh-border)]" />
                <div className="mt-2.5 h-4 w-2/3 rounded bg-[var(--mh-border)]" />
                <div className="mt-2 h-3 w-1/2 rounded bg-[var(--mh-border)]" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filtered Search Results View (text-only opportunity cards) */}
      {!loading && !error && hasActiveUrlFilters && (
        <section aria-label="Filtered opportunities" className="mt-8">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-[var(--mh-text)] tabular-nums">
              {`${jobs.length} ${jobs.length === 1 ? 'opportunity' : 'opportunities'} matching your filters`}
            </p>
            <p className="text-xs text-[var(--mh-muted)]">Sorted by nearest application deadline</p>
          </div>

          {jobs.length === 0 ? (
            <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8 text-center">
              <p className="text-base font-semibold text-[var(--mh-text)]">
                Nothing matches yet. Clear a filter or try another keyword.
              </p>
              <button
                type="button"
                onClick={handleClear}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] transition-colors duration-150 hover:border-[var(--mh-primary)] cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <OpportunityCard key={job.id} opportunity={job} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Default Homepage View: Explore Jobs by Field + Separated Sections */}
      {!loading && !error && !hasActiveUrlFilters && (
        <div>
          {/* Explore Jobs by Field (keeps career field images) */}
          <section aria-label="Explore Jobs by Field" className="pt-12">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--mh-border)] pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[var(--mh-text)]">
                  Explore Jobs by Field
                </h2>
                <p className="mt-0.5 text-sm text-[var(--mh-muted)]">
                  Choose a career field to explore dedicated jobs, internships, and scholarships.
                </p>
              </div>
              <Link
                to="/fields"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
              >
                View All Fields
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAREER_FIELDS.map((field) => (
                <CategoryFieldCard
                  key={field.slug}
                  field={field}
                  count={fieldCounts[field.slug] || 0}
                />
              ))}
            </div>
          </section>

          {/* Separated Opportunity Sections (clean text-only cards) */}
          <OpportunitySectionBlock
            title="Latest Jobs"
            subtitle="Verified careers from global employers, research institutes, and public portals."
            viewAllTo="/?type=Job"
            items={latestJobs}
          />

          <OpportunitySectionBlock
            title="Latest Internships"
            subtitle="Paid, research, and international internships for students and recent graduates."
            viewAllTo="/?type=Internship"
            items={latestInternships}
          />

          <OpportunitySectionBlock
            title="Latest Scholarships"
            subtitle="Fully funded and merit scholarships open to international and Pakistani applicants."
            viewAllTo="/?type=Scholarship"
            items={latestScholarships}
          />

          <OpportunitySectionBlock
            title="Opportunities in Pakistan"
            subtitle="National jobs, federal portals, and scholarships for candidates in Pakistan."
            viewAllTo="/?country=Pakistan"
            items={pakistanOpportunities}
          />

          <OpportunitySectionBlock
            title="International Opportunities"
            subtitle="Study, research, and career openings across Europe, the Middle East, Asia, and North America."
            viewAllTo="/?scope=international"
            items={internationalOpportunities}
          />

          <OpportunitySectionBlock
            title="Remote Opportunities"
            subtitle="Location-independent jobs and internships open to applicants worldwide."
            viewAllTo="/?scope=remote"
            items={remoteOpportunities}
          />

          {/* Separate Dedicated Directory Section: Pakistan Official Job Portals */}
          <section
            aria-label="Pakistan Official Job Portals"
            className="mt-12 rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-5 sm:p-7"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--mh-border)] pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[var(--mh-text)]">
                  Pakistan Official Job Portals
                </h2>
                <p className="mt-0.5 text-sm text-[var(--mh-muted)]">
                  Explore trusted government job portals, public service commissions, and recruitment platforms across Pakistan.
                </p>
              </div>

              <Link
                to="/pakistan-job-portals"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
              >
                View All Portals
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {PAKISTAN_OFFICIAL_PORTALS.filter((portal) => portal.featuredOnHome).map((portal) => (
                <PakistanPortalCard key={portal.id} portal={portal} />
              ))}
            </div>

            <p className="mt-5 border-t border-[var(--mh-border)] pt-4 text-xs leading-relaxed text-[var(--mh-muted)]">
              {PAKISTAN_PORTALS_DISCLAIMER}
            </p>
          </section>

          {/* Compact MauqaHub AI Assistant Section (Final Homepage Section) */}
          <section aria-label="MauqaHub AI Assistant" className="mt-12">
            <div className="flex flex-col gap-4 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start gap-3.5">
                <div className="relative shrink-0 pt-0.5">
                  <HZLogo size="sm" />
                  <span
                    aria-hidden="true"
                    className="mt-1.5 flex h-6 w-8 items-center justify-center rounded-md bg-[var(--mh-orange)]/15 text-[var(--mh-orange)]"
                  >
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[var(--mh-primary)]">
                    MauqaHub AI · Your personal opportunity assistant
                  </p>
                  <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-[var(--mh-text)]">
                    Find the Right Opportunity with AI
                  </h2>
                  <p className="mt-1 max-w-[62ch] text-sm text-[var(--mh-muted)]">
                    Tell us about your education, skills, and interests. MauqaHub AI will help you discover relevant jobs, internships, and scholarships.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                <button
                  type="button"
                  onClick={openWidget}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-4 py-2 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] cursor-pointer"
                >
                  <Bot className="h-4 w-4 text-[var(--mh-orange)]" aria-hidden="true" />
                  Ask MauqaHub AI
                </button>
                <Link
                  to="/ai-assistant"
                  className="text-xs font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Open full assistant
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
