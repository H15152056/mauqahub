import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { HZLogo } from './HZLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--mh-border)] bg-[var(--mh-bg)]">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3.5">
          <Link to="/" aria-label="MauqaHub home" className="shrink-0">
            <HZLogo size="lg" />
          </Link>
          <div>
            <p className="font-display text-lg font-bold text-[var(--mh-text)]">MauqaHub</p>
            <p className="text-sm text-[var(--mh-muted)]">
              Verified jobs, internships, and scholarships worldwide.
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--mh-muted)]">
              <span>Contact:</span>
              <a
                href="mailto:MauqaHub@proton.me"
                className="inline-flex items-center gap-1 font-semibold text-[var(--mh-primary)] hover:underline underline-offset-4 break-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--mh-orange)]" aria-hidden="true" />
                <span>MauqaHub@proton.me</span>
              </a>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
            <Link to="/about" className="text-[var(--mh-primary)] hover:underline underline-offset-4">
              About
            </Link>
            <Link to="/fields" className="text-[var(--mh-primary)] hover:underline underline-offset-4">
              Explore Fields
            </Link>
            <Link
              to="/pakistan-job-portals"
              className="text-[var(--mh-primary)] hover:underline underline-offset-4"
            >
              Pakistan Jobs
            </Link>
            <Link
              to="/ai-assistant"
              className="text-[var(--mh-primary)] hover:underline underline-offset-4"
            >
              MauqaHub AI
            </Link>
          </nav>
          <p className="text-sm text-[var(--mh-muted)] sm:max-w-md sm:text-right">
            © 2026 MauqaHub. Always verify every opportunity with the official organisation before applying.
          </p>
        </div>
      </div>
    </footer>
  );
}
