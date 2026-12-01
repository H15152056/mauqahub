import { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { CareerField } from '../data/careerFields';

/** Curated role buttons per field (no duplicates, real job titles people search for). */
const ROLES: Record<string, string[]> = {
  'medical-healthcare': ['Doctor', 'Nurse', 'Pharmacist', 'Lab Technician', 'Radiology Technician', 'Physiotherapist', 'Medical Officer', 'Hospital Administrator'],
  engineering: ['Civil Engineer', 'Electrical Engineer', 'Mechanical Engineer', 'Production Supervisor', 'Quality Control', 'Factory Technician', 'Labour', 'Electronics Engineer'],
  'information-technology': ['Software Engineer', 'Web Developer', 'IT Support', 'Network Engineer', 'Cybersecurity', 'Data Analyst', 'Computer Operator', 'Database Administrator'],
  education: ['Teacher', 'Lecturer', 'Professor', 'Research Assistant', 'School Principal', 'Online Tutor', 'Education Manager'],
  'business-finance': ['Accountant', 'Bank Officer', 'HR Officer', 'Sales Executive', 'Marketing Executive', 'Business Development', 'Customer Service', 'Finance Manager'],
  government: ['Clerk', 'Police', 'Assistant', 'Inspector', 'Government Jobs', 'Data Entry Operator'],
  'science-research': ['Research Associate', 'Marine Biologist', 'Lab Scientist', 'Environmental Officer', 'GIS Analyst', 'Biotechnologist', 'Aquaculture'],
  'solar-electrical': ['Solar Technician', 'Solar Engineer', 'Electrician', 'Electrical Technician', 'Solar Installer', 'Electrical Supervisor', 'Renewable Energy'],
  'construction-architecture': ['Civil Engineer', 'Architect', 'Quantity Surveyor', 'Site Engineer', 'Project Manager', 'Draftsman', 'Site Supervisor'],
  'media-creative': ['Graphic Designer', 'Video Editor', 'Photographer', 'Content Writer', 'Digital Marketing', 'Social Media Manager', 'SEO Executive'],
  'administration-office': ['Data Entry Operator', 'Office Assistant', 'Receptionist', 'Admin Officer', 'Customer Support', 'Call Center Agent', 'Office Manager', 'HR Assistant'],
  'hospitality-tourism': ['Hotel Manager', 'Chef', 'Waiter', 'Front Desk', 'Restaurant Manager', 'Tour Guide', 'Housekeeping'],
};

const LEVELS: { label: string; suffix: string }[] = [
  { label: 'All levels', suffix: '' },
  { label: 'Freshers', suffix: 'fresher' },
  { label: 'Internships', suffix: 'internship' },
  { label: 'Experienced', suffix: 'experienced' },
];

interface PortalLink {
  name: string;
  note?: string;
  href: (term: string) => string;
}

const enc = encodeURIComponent;

const PORTALS: PortalLink[] = [
  { name: 'Rozee.pk', href: (t) => `https://www.rozee.pk/job/jsearch/q/${enc(t)}` },
  { name: 'Indeed', href: (t) => `https://pk.indeed.com/jobs?q=${enc(t)}&l=Pakistan` },
  {
    name: 'LinkedIn',
    href: (t) => `https://www.linkedin.com/jobs/search/?keywords=${enc(t)}&location=Pakistan`,
  },
  {
    name: 'Mustakbil',
    note: 'via Google',
    href: (t) => `https://www.google.com/search?q=${enc(`site:mustakbil.com ${t} jobs Pakistan`)}`,
  },
  {
    name: 'BrightSpyre',
    note: 'via Google',
    href: (t) => `https://www.google.com/search?q=${enc(`site:brightspyre.com ${t} jobs Pakistan`)}`,
  },
];

export function LiveJobSearch({ field }: { field: CareerField }) {
  const keywords = ROLES[field.slug] ?? field.subcategories;
  const [keyword, setKeyword] = useState<string>(keywords[0]);
  const [level, setLevel] = useState<string>('');

  useEffect(() => {
    setKeyword(keywords[0]);
    setLevel('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field.slug]);

  const term = `${keyword} ${level}`.trim();

  return (
    <section
      aria-label="Search more jobs on other portals"
      className="mt-6 rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Search className="h-5 w-5 text-[var(--mh-primary)]" aria-hidden="true" />
        <h2 className="font-display text-lg font-bold text-[var(--mh-text)]">
          Live {field.name} jobs on other portals
        </h2>
      </div>
      <p className="mt-1.5 text-sm text-[var(--mh-muted)]">
        Pick a role and level, then open fresh listings on the biggest job sites. Always check the
        employer and last date before applying, and never pay money for a job.
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Role">
        {keywords.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKeyword(k)}
            aria-pressed={keyword === k}
            className={`mh-btn min-h-[36px] rounded-full border px-3 text-sm font-semibold ${
              keyword === k
                ? 'border-[var(--mh-primary)] bg-[var(--mh-primary)] text-white'
                : 'border-[var(--mh-border)] bg-transparent text-[var(--mh-text)]'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Level">
        {LEVELS.map((l) => (
          <button
            key={l.label}
            type="button"
            onClick={() => setLevel(l.suffix)}
            aria-pressed={level === l.suffix}
            className={`mh-btn min-h-[36px] rounded-lg border px-3 text-sm font-semibold ${
              level === l.suffix
                ? 'border-[var(--mh-orange)] text-[var(--mh-orange)]'
                : 'border-[var(--mh-border)] text-[var(--mh-muted)]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="mh-stagger mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {PORTALS.map((p) => (
          <a
            key={p.name}
            href={p.href(term)}
            target="_blank"
            rel="noopener noreferrer"
            className="mh-btn flex min-h-[48px] items-center justify-between gap-2 rounded-lg border border-[var(--mh-border)] px-3 text-sm font-semibold text-[var(--mh-text)] hover:border-[var(--mh-primary)]"
          >
            <span>
              {p.name}
              {p.note && <span className="block text-xs font-normal text-[var(--mh-muted)]">{p.note}</span>}
            </span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        ))}
      </div>
      <p className="mt-3 text-xs text-[var(--mh-muted)]">Searching for: “{term}” in Pakistan</p>
    </section>
  );
}
