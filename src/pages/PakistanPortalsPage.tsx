import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { PakistanPortalCard } from '../components/PakistanPortalCard';
import { SeoHead } from '../components/SeoHead';
import {
  PAKISTAN_OFFICIAL_PORTALS,
  PAKISTAN_PORTALS_DISCLAIMER,
  PORTAL_CATEGORIES,
  PortalCategory,
} from '../data/pakistanPortals';

export function PakistanPortalsPage() {
  const [selectedCategory, setSelectedCategory] = useState<PortalCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredPortals = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return PAKISTAN_OFFICIAL_PORTALS.filter((portal) => {
      const matchesCategory =
        selectedCategory === 'All' || portal.tags.includes(selectedCategory);
      if (!matchesCategory) return false;
      if (!term) return true;
      return (
        portal.name.toLowerCase().includes(term) ||
        portal.organization.toLowerCase().includes(term) ||
        portal.description.toLowerCase().includes(term) ||
        portal.domain.toLowerCase().includes(term) ||
        portal.category.toLowerCase().includes(term)
      );
    });
  }, [selectedCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { All: PAKISTAN_OFFICIAL_PORTALS.length };
    for (const cat of PORTAL_CATEGORIES) {
      map[cat] = PAKISTAN_OFFICIAL_PORTALS.filter((p) => p.tags.includes(cat)).length;
    }
    return map;
  }, []);

  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Pakistan Official Job Portals – NJP, STS, PPSC, SPSC & More',
      description:
        "Find Pakistan's official government job portals, provincial recruitment websites, public service commissions, and testing services in one place.",
    }),
    []
  );

  return (
    <main className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
      <SeoHead
        title="Pakistan Official Job Portals – NJP, STS, PPSC, SPSC & More | MauqaHub"
        description="Find Pakistan's official government job portals, provincial recruitment websites, public service commissions, and testing services in one place."
        canonicalPath="/pakistan-job-portals"
        structuredData={structuredData}
      />

      {/* Breadcrumb Navigation */}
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
        <span className="text-[var(--mh-muted)]">Pakistan Official Job Portals</span>
      </nav>

      {/* Page Heading & Independent Platform Notice */}
      <header className="mt-4 border-b border-[var(--mh-border)] pb-6">
        <h1
          className="font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]"
          style={{ textWrap: 'balance' }}
        >
          Pakistan Official Job Portals
        </h1>
        <p className="mt-2 max-w-[68ch] text-base text-[var(--mh-muted)]">
          Explore trusted government job portals, public service commissions, and recruitment platforms across Pakistan.
        </p>

        <div className="mt-4 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] p-4 text-sm text-[var(--mh-muted)]">
          {PAKISTAN_PORTALS_DISCLAIMER}
        </div>
      </header>

      {/* Search & Category Filters */}
      <section aria-label="Filter official Pakistan portals" className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mh-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search NJP, PPSC, STS, NTS, Sindh..."
              aria-label="Search Pakistani official job portals"
              className="w-full min-h-[44px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] pl-10 pr-4 py-2 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--mh-primary)]/20"
            />
          </div>

          <p className="text-sm font-semibold text-[var(--mh-muted)] tabular-nums">
            Showing {filteredPortals.length} verified{' '}
            {filteredPortals.length === 1 ? 'portal' : 'portals'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Portal categories">
          <button
            type="button"
            aria-pressed={selectedCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                : 'border border-[var(--mh-border)] bg-[var(--mh-card)] text-[var(--mh-text)] hover:border-[var(--mh-primary)]'
            }`}
          >
            All Portals ({categoryCounts.All})
          </button>

          {PORTAL_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                selectedCategory === category
                  ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                  : 'border border-[var(--mh-border)] bg-[var(--mh-card)] text-[var(--mh-text)] hover:border-[var(--mh-primary)]'
              }`}
            >
              {category} ({categoryCounts[category] || 0})
            </button>
          ))}
        </div>
      </section>

      {/* Portal Grid */}
      <section aria-label="Official Pakistan portal directory" className="mt-6">
        {filteredPortals.length === 0 ? (
          <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8 text-center">
            <p className="text-base font-semibold text-[var(--mh-text)]">
              No portals matched your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-4 py-2 text-sm font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Show all portals
            </button>
          </div>
        ) : (
          <div className="mh-stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPortals.map((portal) => (
              <PakistanPortalCard key={portal.id} portal={portal} />
            ))}
          </div>
        )}
      </section>

      {/* Internal Links to MauqaHub Listings */}
      <section
        aria-label="Explore more opportunities on MauqaHub"
        className="mt-12 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-6"
      >
        <h2 className="font-display text-lg font-bold text-[var(--mh-text)]">
          Looking for scholarships, internships, or private sector jobs in Pakistan?
        </h2>
        <p className="mt-1 text-sm text-[var(--mh-muted)]">
          Explore MauqaHub’s curated listings organized by career field and location.
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
          <Link
            to="/?country=Pakistan"
            className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
          >
            Opportunities in Pakistan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/jobs/government"
            className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
          >
            Government Jobs Field
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/fields"
            className="inline-flex items-center gap-1.5 text-[var(--mh-primary)] hover:underline underline-offset-4"
          >
            All Career Fields
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
