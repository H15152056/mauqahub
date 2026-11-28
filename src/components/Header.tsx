import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { HZLogo } from './HZLogo';

export function Header() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const activeType = location.pathname === '/' ? searchParams.get('type') || '' : '';
  const isFieldsRoute =
    location.pathname === '/fields' ||
    (location.pathname.startsWith('/jobs/') && location.pathname.split('/')[2]?.includes('-'));

  const navItems = [
    { label: 'Jobs', active: activeType.toLowerCase() === 'job', to: '/?type=Job' },
    {
      label: 'Internships',
      active: activeType.toLowerCase() === 'internship',
      to: '/?type=Internship',
    },
    {
      label: 'Scholarships',
      active: activeType.toLowerCase() === 'scholarship',
      to: '/?type=Scholarship',
    },
    { label: 'Explore Fields', active: isFieldsRoute, to: '/fields' },
    {
      label: 'Pakistan Jobs',
      active: location.pathname === '/pakistan-job-portals',
      to: '/pakistan-job-portals',
    },
  ];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--mh-border)] bg-[var(--mh-card)]">
      <div className="mx-auto flex h-full max-w-[1080px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)]"
          aria-label="MauqaHub home"
        >
          <HZLogo size="sm" className="sm:hidden" />
          <HZLogo size="md" className="hidden sm:block" />
          <span className="font-display text-xl font-bold tracking-tight text-[var(--mh-text)]">
            MauqaHub
          </span>
        </Link>

        <nav
          aria-label="Primary opportunity navigation"
          className="flex items-center gap-3 sm:gap-5 overflow-x-auto"
        >
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`whitespace-nowrap shrink-0 py-1.5 text-xs sm:text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mh-primary)] ${
                item.active
                  ? 'border-b-2 border-[var(--mh-primary)] text-[var(--mh-primary)]'
                  : 'text-[var(--mh-muted)] hover:text-[var(--mh-text)]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
