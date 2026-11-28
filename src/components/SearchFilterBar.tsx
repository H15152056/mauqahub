import { FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES, COUNTRIES, OPPORTUNITY_TYPES, PAKISTAN_PROVINCES } from '../types/opportunity';

export interface SearchFilters {
  q: string;
  type: string;
  country: string;
  province: string;
  category: string;
  scope: string;
}

interface SearchFilterBarProps {
  draft: SearchFilters;
  hasActiveFilters: boolean;
  onDraftChange: (next: SearchFilters) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function SearchFilterBar({
  draft,
  hasActiveFilters,
  onDraftChange,
  onSubmit,
  onClear,
}: SearchFilterBarProps) {
  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  const inputBaseClass =
    'w-full min-h-[44px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-3.5 py-2.5 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--mh-primary)]/20';

  const isPakistanSelected =
    draft.country.toLowerCase() === 'pakistan' || draft.scope === 'pakistan';

  const scopeLabel =
    draft.scope === 'pakistan'
      ? 'Scope: Opportunities in Pakistan'
      : draft.scope === 'international'
      ? 'Scope: International Opportunities'
      : draft.scope === 'remote'
      ? 'Scope: Remote Opportunities'
      : '';

  return (
    <section aria-label="Search and filter opportunities">
      <form
        onSubmit={handleFormSubmit}
        className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="search-keyword" className="sr-only">
              Search by title, company or keyword
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mh-muted)]"
                aria-hidden="true"
              />
              <input
                id="search-keyword"
                type="search"
                value={draft.q}
                onChange={(e) => onDraftChange({ ...draft, q: e.target.value })}
                placeholder="Search by title, company or keyword"
                className={`${inputBaseClass} pl-10`}
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-type" className="sr-only">
              Opportunity type
            </label>
            <select
              id="filter-type"
              value={draft.type}
              onChange={(e) => onDraftChange({ ...draft, type: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All types</option>
              {OPPORTUNITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-country" className="sr-only">
              Country
            </label>
            <select
              id="filter-country"
              value={draft.country}
              onChange={(e) =>
                onDraftChange({
                  ...draft,
                  country: e.target.value,
                  province: e.target.value.toLowerCase() === 'pakistan' ? draft.province : '',
                  scope: '',
                })
              }
              className={inputBaseClass}
            >
              <option value="">All countries</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-category" className="sr-only">
              Category
            </label>
            <select
              id="filter-category"
              value={draft.category}
              onChange={(e) => onDraftChange({ ...draft, category: e.target.value })}
              className={inputBaseClass}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] w-full whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>

        {(isPakistanSelected || hasActiveFilters || scopeLabel) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {isPakistanSelected && (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="filter-province"
                    className="text-xs font-semibold text-[var(--mh-muted)] whitespace-nowrap"
                  >
                    Province:
                  </label>
                  <select
                    id="filter-province"
                    value={draft.province}
                    onChange={(e) => onDraftChange({ ...draft, province: e.target.value })}
                    className="min-h-[36px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--mh-text)] focus:border-[var(--mh-primary)] focus:outline-none"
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
              {scopeLabel && (
                <p className="text-xs font-semibold text-[var(--mh-primary)]">{scopeLabel}</p>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--mh-muted)] hover:text-[var(--mh-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] cursor-pointer ml-auto"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
