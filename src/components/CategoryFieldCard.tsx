import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase } from 'lucide-react';
import { CareerField } from '../data/careerFields';

interface CategoryFieldCardProps {
  field: CareerField;
  count: number;
}

export function CategoryFieldCard({ field, count }: CategoryFieldCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      to={`/jobs/${field.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] transition-colors duration-150 hover:border-[var(--mh-primary)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]"
    >
      <div className="aspect-video w-full overflow-hidden bg-[var(--mh-soft-green)]">
        {!imgFailed ? (
          <img
            src={field.image}
            alt={field.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[var(--mh-soft-green)]">
            <Briefcase className="h-8 w-8 text-[var(--mh-primary)]" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-bold text-[var(--mh-text)] transition-colors duration-150 group-hover:text-[var(--mh-primary)]">
          {field.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-[var(--mh-muted)]">{field.shortDescription}</p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-xs font-semibold text-[var(--mh-muted)] tabular-nums">
            {count} {count === 1 ? 'opportunity' : 'opportunities'}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--mh-primary)] group-hover:underline underline-offset-2">
            View Jobs
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
