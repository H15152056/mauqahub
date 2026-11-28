import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AiChatPanel } from '../components/AiChatPanel';
import { SeoHead } from '../components/SeoHead';

export function AiAssistantPage() {
  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'MauqaHub AI',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'All',
      description:
        'Personal AI opportunity assistant helping students and job seekers find verified jobs, internships, and scholarships worldwide.',
    }),
    []
  );

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title="MauqaHub AI – Your Personal Opportunity Assistant | MauqaHub"
        description="Tell MauqaHub AI your education, career field, and preferred country to find verified jobs, internships, and scholarships worldwide."
        canonicalPath="/ai-assistant"
        structuredData={structuredData}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <Link
          to="/"
          className="text-[var(--mh-primary)] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
        >
          Home
        </Link>
        <span aria-hidden="true" className="text-[var(--mh-muted)]">
          /
        </span>
        <span className="text-[var(--mh-muted)]">MauqaHub AI</span>
      </nav>

      <header className="mt-4 pb-5">
        <h1
          className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]"
          style={{ textWrap: 'balance' }}
        >
          MauqaHub AI
        </h1>
        <p className="mt-1.5 max-w-[66ch] text-base text-[var(--mh-muted)]">
          Your personal opportunity assistant for discovering verified jobs, internships, and scholarships, plus practical CV and career guidance.
        </p>
      </header>

      <AiChatPanel variant="page" />

      <section
        aria-label="Explore MauqaHub directories"
        className="mt-8 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-5"
      >
        <h2 className="font-display text-base font-bold text-[var(--mh-text)]">
          Prefer browsing directories directly?
        </h2>
        <div className="mt-3 flex flex-wrap gap-5 text-sm font-semibold">
          <Link
            to="/fields"
            className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
          >
            Explore Career Fields
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/pakistan-job-portals"
            className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
          >
            Pakistan Official Job Portals
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
