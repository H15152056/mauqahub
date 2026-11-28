import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { resolveFieldForCategory } from '../data/careerFields';
import { fetchPublicOpportunityById } from '../lib/api';
import {
  formatDeadline,
  getCountryFlag,
  isDeadlineActive,
  isSafeExternalUrl,
  normalizeApplyUrl,
  Opportunity,
} from '../types/opportunity';
import { NotFoundPage } from './NotFoundPage';

export function JobDetailsPage({ overrideId }: { overrideId?: string }) {
  const params = useParams<{ id?: string; slugOrId?: string }>();
  const id = overrideId ?? params.id ?? params.slugOrId;
  const [job, setJob] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setLoading(true);
      setNotFound(false);
      try {
        const fetched = await fetchPublicOpportunityById(id);
        if (active) {
          setJob(fetched);
        }
      } catch {
        if (active) {
          setNotFound(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const structuredData = useMemo(() => {
    if (!job) return null;
    const base: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: job.title,
      description: job.description,
      datePosted: (job.created_at || '').slice(0, 10),
      employmentType: job.job_type,
      hiringOrganization: {
        '@type': 'Organization',
        name: job.company,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: job.city,
          addressCountry: job.country,
        },
      },
    };
    if (job.deadline) {
      base.validThrough = job.deadline;
    }
    return base;
  }, [job]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6">
        <div className="h-5 w-40 rounded bg-[var(--mh-border)] animate-pulse" />
        <div className="mt-6 h-80 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8 animate-pulse" />
      </main>
    );
  }

  if (notFound || !job) {
    return <NotFoundPage />;
  }

  const safeApplyHref = isSafeExternalUrl(job.apply_url) ? normalizeApplyUrl(job.apply_url) : null;
  const safeSourceHref =
    job.source_url && isSafeExternalUrl(job.source_url) ? normalizeApplyUrl(job.source_url) : null;
  const safeWebsiteHref =
    job.company_website && isSafeExternalUrl(job.company_website)
      ? normalizeApplyUrl(job.company_website)
      : null;
  const safeEmail =
    job.recruitment_email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(job.recruitment_email.trim())
      ? job.recruitment_email.trim()
      : '';
  const expired = !isDeadlineActive(job.deadline);
  const matchedField = resolveFieldForCategory(job.category);

  const paragraphs = job.description
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title={`${job.title} – ${job.company} | MauqaHub`}
        description={`${job.type} in ${job.city}, ${job.country} (${job.category}). ${
          job.deadline ? `Apply by ${formatDeadline(job.deadline)}` : 'Verify current deadline'
        } on the official source via MauqaHub.`}
        canonicalPath={`/jobs/${job.id}`}
        structuredData={structuredData}
      />

      <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center gap-2 text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to opportunities
        </Link>
        {matchedField && (
          <>
            <span aria-hidden="true" className="text-[var(--mh-muted)]">
              ·
            </span>
            <Link
              to={`/jobs/${matchedField.slug}`}
              className="text-[var(--mh-muted)] hover:text-[var(--mh-primary)] hover:underline underline-offset-4"
            >
              More in {matchedField.name}
            </Link>
          </>
        )}
      </div>

      {/* Clean text-based details card (no images on opportunity detail pages) */}
      <article className="mt-5 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold">
          <span className="rounded bg-[var(--mh-soft-green)] px-2.5 py-0.5 text-xs text-[var(--mh-primary)]">
            {job.type}
          </span>
          <span className="rounded border border-[var(--mh-border)] px-2.5 py-0.5 text-xs text-[var(--mh-muted)]">
            {job.category}
          </span>
          {(job.additional_categories || []).map((extra) => (
            <span
              key={extra}
              className="rounded border border-[var(--mh-border)] px-2.5 py-0.5 text-xs text-[var(--mh-muted)]"
            >
              {extra}
            </span>
          ))}
          {job.subcategory && (
            <span className="text-xs text-[var(--mh-muted)]">· {job.subcategory}</span>
          )}
          {job.verified && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--mh-primary)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Official Source
            </span>
          )}
          {expired && (
            <span className="text-xs text-[var(--mh-error)]">· Application deadline passed</span>
          )}
        </div>

        <h1
          className="mt-3 font-display text-2xl sm:text-3xl font-bold leading-tight text-[var(--mh-text)]"
          style={{ textWrap: 'balance' }}
        >
          {job.title}
        </h1>

        <p className="mt-2 text-lg font-semibold text-[var(--mh-text)]">{job.company}</p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-[var(--mh-border)] py-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Country</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)]">
              <span aria-hidden="true" className="mr-1.5">
                {getCountryFlag(job.country)}
              </span>
              {job.country}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">City / Province</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)]">
              {job.city}
              {job.province ? `, ${job.province}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Format / Type</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)]">{job.job_type}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Experience level</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)]">
              {job.experience_level || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Education requirement</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)]">
              {job.education || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Funding or salary</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)] tabular-nums">
              {job.salary || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Application deadline</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)] tabular-nums">
              {job.deadline ? formatDeadline(job.deadline) : 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Company website</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)] truncate">
              {safeWebsiteHref ? (
                <a
                  href={safeWebsiteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--mh-primary)] hover:underline underline-offset-2"
                >
                  {job.company_website?.replace(/^https?:\/\/(www\.)?/i, '')}
                </a>
              ) : (
                'Not provided'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--mh-muted)]">Recruitment email</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--mh-text)] truncate">
              {safeEmail ? (
                <a
                  href={`mailto:${safeEmail}`}
                  className="text-[var(--mh-primary)] hover:underline underline-offset-2"
                >
                  {safeEmail}
                </a>
              ) : (
                'Not provided'
              )}
              {safeEmail && (
                <span className="block text-[11px] font-normal text-[var(--mh-muted)]">
                  {job.email_verified ? 'Verified company domain' : 'Domain not verified'}
                </span>
              )}
            </dd>
          </div>
        </dl>

        {job.eligibility && (
          <section
            aria-label="Eligibility summary"
            className="mt-6 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] p-4 sm:p-5"
          >
            <h2 className="font-display text-base font-bold text-[var(--mh-text)]">
              Eligibility Summary
            </h2>
            <p className="mt-1.5 text-sm sm:text-[15px] leading-relaxed text-[var(--mh-text)]">
              {job.eligibility}
            </p>
          </section>
        )}

        <section aria-label="Full opportunity description" className="mt-6">
          <h2 className="font-display text-lg font-bold text-[var(--mh-text)]">
            Opportunity Details
          </h2>
          <div className="mt-3 max-w-[72ch] space-y-4 text-[15px] sm:text-base leading-relaxed text-[var(--mh-text)]">
            {paragraphs.map((block, index) => {
              const lines = block.split('\n').map((l) => l.trim());
              const isBulletBlock =
                lines.length > 1 && lines.slice(1).every((l) => l.startsWith('- '));
              if (isBulletBlock) {
                return (
                  <div key={index} className="space-y-2">
                    <p className="font-semibold text-[var(--mh-text)]">{lines[0]}</p>
                    <ul className="list-disc space-y-1.5 pl-5 text-[var(--mh-text)]">
                      {lines.slice(1).map((item, i) => (
                        <li key={i}>{item.replace(/^- /, '')}</li>
                      ))}
                    </ul>
                  </div>
                );
              }
              return (
                <p key={index} className="whitespace-pre-line">
                  {block}
                </p>
              );
            })}
          </div>
        </section>

        <div className="mt-8 flex flex-col gap-4 border-t border-[var(--mh-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-[var(--mh-text)]">
              Source: {job.source_name || 'Official Source'}
              {job.posted_date ? ` · Posted ${formatDeadline(job.posted_date)}` : ''}
              {job.last_checked_at
                ? ` · Last verified ${formatDeadline(job.last_checked_at.slice(0, 10))}`
                : ''}
            </p>
            {safeSourceHref ? (
              <a
                href={safeSourceHref}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-xs text-[var(--mh-muted)] hover:text-[var(--mh-primary)] hover:underline underline-offset-2"
              >
                Original listing: {job.source_url}
              </a>
            ) : (
              <p className="truncate text-xs text-[var(--mh-muted)]">{job.apply_url}</p>
            )}
          </div>

          {safeApplyHref ? (
            <a
              href={safeApplyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-6 py-3 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]"
            >
              Apply on Official Website
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-sm font-semibold text-[var(--mh-error)]">
              Official source link unavailable
            </span>
          )}
        </div>
      </article>
    </main>
  );
}
