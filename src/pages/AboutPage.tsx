import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail } from 'lucide-react';
import { HZLogo } from '../components/HZLogo';
import { SeoHead } from '../components/SeoHead';

export function AboutPage() {
  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About MauqaHub',
      description:
        'MauqaHub is an independent worldwide opportunities platform connecting students and professionals with verified jobs, internships, and scholarships.',
      mainEntity: {
        '@type': 'Organization',
        name: 'MauqaHub',
        email: 'MauqaHub@proton.me',
      },
    }),
    []
  );

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title="About MauqaHub – Worldwide Opportunities & Contact | MauqaHub"
        description="Learn about MauqaHub, an independent platform helping candidates find verified jobs, internships, and scholarships worldwide, and view official contact details."
        canonicalPath="/about"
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
        <span className="text-[var(--mh-muted)]">About</span>
      </nav>

      {/* About Header */}
      <header className="mt-5 flex flex-col gap-4 border-b border-[var(--mh-border)] pb-6 sm:flex-row sm:items-center">
        <HZLogo size="lg" className="shrink-0" />
        <div>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]"
            style={{ textWrap: 'balance' }}
          >
            About MauqaHub
          </h1>
          <p className="mt-1.5 max-w-[66ch] text-base text-[var(--mh-muted)]">
            Verified jobs, internships, and scholarships from every career field and country, each paired with its official source.
          </p>
        </div>
      </header>

      {/* About Content & Contact Information */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-label="About MauqaHub mission"
          className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6 lg:col-span-7"
        >
          <h2 className="font-display text-xl font-bold text-[var(--mh-text)]">
            What MauqaHub Does
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--mh-muted)]">
            MauqaHub organizes careers, internships, and international scholarships across 12 dedicated career fields so students, graduates, and experienced professionals can discover opportunities without sifting through unverified listings.
          </p>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--mh-muted)]">
            Every opportunity on MauqaHub links directly to its official employer, university, or government recruitment portal. We also maintain an independent Pakistan Official Job Portals directory and MauqaHub AI to help visitors explore relevant paths faster.
          </p>
          <p className="mt-4 border-t border-[var(--mh-border)] pt-4 text-xs leading-relaxed text-[var(--mh-muted)]">
            MauqaHub is an independent opportunities information platform and is not affiliated with any government ministry, public service commission, or external employer. Always verify deadlines and eligibility directly on the official source.
          </p>
        </section>

        <section
          aria-label="Contact Information"
          className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6 lg:col-span-5"
        >
          <h2 className="font-display text-xl font-bold text-[var(--mh-text)]">
            Contact Information
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--mh-muted)]">
            For general inquiries, corrections to listed opportunities, or partnership questions, reach MauqaHub at our official email address:
          </p>

          <div className="mt-5 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] p-4">
            <p className="text-xs font-semibold text-[var(--mh-muted)]">
              Official Contact Email
            </p>
            <a
              href="mailto:MauqaHub@proton.me"
              className="mt-1.5 inline-flex items-center gap-2 text-base font-bold text-[var(--mh-primary)] hover:underline underline-offset-4 break-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
            >
              <Mail className="h-4 w-4 shrink-0 text-[var(--mh-orange)]" aria-hidden="true" />
              <span>MauqaHub@proton.me</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap gap-4 border-t border-[var(--mh-border)] pt-4 text-sm font-semibold">
            <Link
              to="/fields"
              className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
            >
              Explore Fields
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/ai-assistant"
              className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
            >
              Ask MauqaHub AI
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
