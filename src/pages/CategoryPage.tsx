import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Briefcase, X } from 'lucide-react';
import { OpportunityCard } from '../components/OpportunityCard';
import { LiveJobSearch } from '../components/LiveJobSearch';
import { SeoHead } from '../components/SeoHead';
import { CareerField } from '../data/careerFields';
import { fetchPublicOpportunities } from '../lib/api';
import {
  COUNTRIES,
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  OPPORTUNITY_TYPES,
  Opportunity,
  PAKISTAN_PROVINCES,
} from '../types/opportunity';

interface CategoryPageProps {
  field: CareerField;
}

export function CategoryPage({ field }: CategoryPageProps) {
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [subcategory, setSubcategory] = useState<string>('');
  const [country, setCountry] = useState<string>('');
  const [province, setProvince] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [jobType, setJobType] = useState<string>('');
  const [experienceLevel, setExperienceLevel] = useState<string>('');
  const [salaryQuery, setSalaryQuery] = useState<string>('');
  const [deadlineMode, setDeadlineMode] = useState<string>('');

  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState<boolean>(false);

  // Reset filters when navigating between career fields
  useEffect(() => {
    setTypeFilter('');
    setSubcategory('');
    setCountry('');
    setProvince('');
    setCity('');
    setJobType('');
    setExperienceLevel('');
    setSalaryQuery('');
    setDeadlineMode('');
    setBannerImgFailed(false);
  }, [field.slug]);

  const loadFieldOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPublicOpportunities({
        field: field.slug,
        type: typeFilter,
        subcategory,
        country,
        province,
        city,
        job_type: jobType,
        experience_level: experienceLevel,
        salary: salaryQuery,
        deadline: deadlineMode,
      });
      setJobs(res.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load field opportunities.');
    } finally {
      setLoading(false);
    }
  }, [
    field.slug,
    typeFilter,
    subcategory,
    country,
    province,
    city,
    jobType,
    experienceLevel,
    salaryQuery,
    deadlineMode,
  ]);

  useEffect(() => {
    loadFieldOpportunities();
  }, [loadFieldOpportunities]);

  function clearFilters() {
    setTypeFilter('');
    setSubcategory('');
    setCountry('');
    setProvince('');
    setCity('');
    setJobType('');
    setExperienceLevel('');
    setSalaryQuery('');
    setDeadlineMode('');
  }

  const hasFilters = Boolean(
    typeFilter ||
      subcategory ||
      country ||
      province ||
      city ||
      jobType ||
      experienceLevel ||
      salaryQuery ||
      deadlineMode
  );

  const selectClass =
    'w-full min-h-[42px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-3 py-2 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--mh-primary)]/20';

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title={field.seoTitle}
        description={field.seoDescription}
        canonicalPath={`/jobs/${field.slug}`}
      />

      <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
        <Link
          to="/fields"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Career Fields
        </Link>
        <span aria-hidden="true" className="text-[var(--mh-muted)]">
          /
        </span>
        <span className="text-[var(--mh-muted)]">{field.name}</span>
      </div>

      {/* Career Field Hero Banner (keeps field-specific image) */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)]">
        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]">
              {field.name}
            </h1>
            <p className="mt-2.5 text-base text-[var(--mh-muted)]">{field.shortDescription}</p>
            <p className="mt-4 text-sm font-semibold text-[var(--mh-primary)] tabular-nums">
              {loading
                ? 'Loading opportunities...'
                : `${jobs.length} ${jobs.length === 1 ? 'opportunity' : 'opportunities'} available in ${field.name}`}
            </p>
          </div>

          <div className="aspect-video w-full overflow-hidden bg-[var(--mh-soft-green)] lg:col-span-5 lg:h-full">
            {!bannerImgFailed ? (
              <img
                src={field.image}
                alt={field.name}
                referrerPolicy="no-referrer"
                onError={() => setBannerImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Briefcase className="h-10 w-10 text-[var(--mh-primary)]" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </section>

      <LiveJobSearch field={field} />

      {/* Opportunity Type Tabs within this Field (Jobs, Internships, Scholarships) */}
      <section aria-label="Filter by opportunity type and specialty" className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              typeFilter === ''
                ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                : 'border border-[var(--mh-border)] bg-[var(--mh-card)] text-[var(--mh-text)] hover:border-[var(--mh-primary)]'
            }`}
          >
            All Opportunities
          </button>
          {OPPORTUNITY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                typeFilter === type
                  ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                  : 'border border-[var(--mh-border)] bg-[var(--mh-card)] text-[var(--mh-text)] hover:border-[var(--mh-primary)]'
              }`}
            >
              {type}s
            </button>
          ))}
        </div>

        {/* Field-Specific Subcategory Filters */}
        <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-4">
          <p className="text-xs font-semibold text-[var(--mh-muted)]">
            Specialties in {field.name}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubcategory('')}
              className={`min-h-[34px] whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                subcategory === ''
                  ? 'bg-[var(--mh-soft-green)] text-[var(--mh-primary)] border border-[var(--mh-primary)]/40'
                  : 'border border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)] hover:text-[var(--mh-text)]'
              }`}
            >
              All specialties
            </button>
            {field.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubcategory(sub)}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  subcategory === sub
                    ? 'bg-[var(--mh-soft-green)] text-[var(--mh-primary)] border border-[var(--mh-primary)]/40'
                    : 'border border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)] hover:text-[var(--mh-text)]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          {/* Country, City, Job type, Experience level, Salary, Deadline Filters */}
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--mh-border)] pt-4 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label htmlFor="cat-country" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                Country
              </label>
              <select
                id="cat-country"
                value={country}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setCountry(nextCountry);
                  if (nextCountry.toLowerCase() !== 'pakistan') {
                    setProvince('');
                  }
                }}
                className={selectClass}
              >
                <option value="">All countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {country.toLowerCase() === 'pakistan' && (
              <div>
                <label htmlFor="cat-province" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                  Province
                </label>
                <select
                  id="cat-province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className={selectClass}
                >
                  <option value="">All provinces</option>
                  {PAKISTAN_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="cat-city" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                City
              </label>
              <input
                id="cat-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Islamabad"
                className={selectClass}
              />
            </div>

            <div>
              <label htmlFor="cat-jobtype" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                Job type
              </label>
              <select
                id="cat-jobtype"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className={selectClass}
              >
                <option value="">All formats</option>
                {JOB_TYPES.map((jt) => (
                  <option key={jt} value={jt}>
                    {jt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-exp" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                Experience level
              </label>
              <select
                id="cat-exp"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className={selectClass}
              >
                <option value="">All levels</option>
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-salary" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                Salary / Funding
              </label>
              <input
                id="cat-salary"
                type="text"
                value={salaryQuery}
                onChange={(e) => setSalaryQuery(e.target.value)}
                placeholder="e.g. Fully Funded"
                className={selectClass}
              />
            </div>

            <div>
              <label htmlFor="cat-deadline" className="block text-xs font-semibold text-[var(--mh-muted)] mb-1">
                Deadline
              </label>
              <select
                id="cat-deadline"
                value={deadlineMode}
                onChange={(e) => setDeadlineMode(e.target.value)}
                className={selectClass}
              >
                <option value="">Any deadline</option>
                <option value="dated">Fixed deadline date</option>
                <option value="rolling">Rolling / Not specified</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mh-muted)] hover:text-[var(--mh-text)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset field filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Text-Based Opportunity Listings Grid */}
      <section aria-label={`${field.name} listings`} className="mt-6">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--mh-error)]/40 bg-[var(--mh-error-bg)] p-4 text-sm text-[var(--mh-error)]"
          >
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {loading && !error && (
          <div className="mh-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4 animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && !error && jobs.length === 0 && (
          <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8 text-center">
            <p className="text-base font-semibold text-[var(--mh-text)]">
              Nothing matches yet in {field.name}. Clear a filter or explore other fields.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
              >
                Clear field filters
              </button>
            )}
          </div>
        )}

        {!loading && !error && jobs.length > 0 && (
          <div className="mh-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <OpportunityCard key={job.id} opportunity={job} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
