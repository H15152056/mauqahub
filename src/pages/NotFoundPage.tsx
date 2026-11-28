import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

interface NotFoundPageProps {
  title?: string;
  message?: string;
}

export function NotFoundPage({
  title = 'Opportunity not found',
  message = 'This listing may have been removed or the link may be incorrect.',
}: NotFoundPageProps) {
  return (
    <main className="mx-auto max-w-[1080px] px-4 py-16 sm:px-6">
      <SeoHead
        title={`${title} – MauqaHub`}
        description="The requested page or opportunity could not be found on MauqaHub."
        noIndex={true}
      />

      <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-8 sm:p-12">
        <p className="text-sm font-semibold text-[var(--mh-muted)] tabular-nums">404</p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--mh-text)]">
          {title}
        </h1>
        <p className="mt-3 max-w-lg text-base text-[var(--mh-muted)]">{message}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--mh-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to opportunities
          </Link>
        </div>
      </div>
    </main>
  );
}
