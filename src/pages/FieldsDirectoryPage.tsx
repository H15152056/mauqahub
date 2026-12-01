import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CategoryFieldCard } from '../components/CategoryFieldCard';
import { SeoHead } from '../components/SeoHead';
import { CAREER_FIELDS, resolveFieldForCategory } from '../data/careerFields';
import { fetchPublicOpportunities } from '../lib/api';
import { Opportunity } from '../types/opportunity';

export function FieldsDirectoryPage() {
  const [jobs, setJobs] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    fetchPublicOpportunities({})
      .then((res) => {
        if (active) setJobs(res.jobs);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title="Explore All Career Fields – Jobs, Internships & Scholarships | MauqaHub"
        description="Browse all 12 career fields on MauqaHub including Medical & Healthcare, Engineering, Information Technology, Education, Business & Finance, Science & Research, Solar & Electrical, and more."
        canonicalPath="/fields"
      />

      <Link
        to="/"
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>

      <div className="mt-4 border-b border-[var(--mh-border)] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]">
          All Career Fields
        </h1>
        <p className="mt-2 max-w-[65ch] text-base text-[var(--mh-muted)]">
          Select any career field to explore verified jobs, internships, and scholarships filtered specifically for that discipline.
        </p>
      </div>

      {loading ? (
        <div className="mh-stagger mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="mh-stagger mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAREER_FIELDS.map((field) => (
            <CategoryFieldCard
              key={field.slug}
              field={field}
              count={fieldCounts[field.slug] || 0}
            />
          ))}
        </div>
      )}
    </main>
  );
}
