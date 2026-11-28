import { ExternalLink } from 'lucide-react';
import { PakistanPortal } from '../data/pakistanPortals';
import { isSafeHttpUrl } from '../types/opportunity';

interface PakistanPortalCardProps {
  portal: PakistanPortal;
}

export function PakistanPortalCard({ portal }: PakistanPortalCardProps) {
  const safeHref = isSafeHttpUrl(portal.url) ? portal.url : '#';

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-5 transition-colors duration-150 hover:border-[var(--mh-primary)]/70">
      <div className="flex items-start justify-between gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--mh-primary)]/20 bg-[var(--mh-soft-green)] px-2 font-display text-xs font-bold tracking-tight text-[var(--mh-primary)]"
        >
          {portal.initials}
        </div>

        <span className="rounded border border-[var(--mh-border)] px-2.5 py-0.5 text-xs font-semibold text-[var(--mh-muted)]">
          {portal.category}
        </span>
      </div>

      <h3 className="mt-3.5 font-display text-lg font-bold leading-snug text-[var(--mh-text)] transition-colors duration-150 group-hover:text-[var(--mh-primary)]">
        {portal.name}
      </h3>

      <p className="mt-1 text-sm font-semibold text-[var(--mh-text)]">{portal.organization}</p>

      <p className="mt-2 text-sm leading-relaxed text-[var(--mh-muted)]">{portal.description}</p>

      <div className="mt-auto pt-4">
        <p className="mb-3 text-xs font-semibold text-[var(--mh-muted)]">
          Official domain: <span className="text-[var(--mh-text)]">{portal.domain}</span>
        </p>

        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] after:absolute after:inset-0 after:content-['']"
        >
          Visit Official Website
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
