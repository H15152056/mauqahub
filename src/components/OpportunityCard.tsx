import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  formatDeadline,
  getCountryFlag,
  Opportunity,
  OpportunityType,
} from '../types/opportunity';

interface OpportunityCardProps {
  opportunity: Opportunity;
}

function getBorderAccentClass(type: OpportunityType): string {
  switch (type) {
    case 'Scholarship':
      return 'border-l-[#F0A22E]';
    case 'Internship':
      return 'border-l-[#1D6FA5]';
    case 'Job':
    default:
      return 'border-l-[#0B6B55]';
  }
}

function getTypeBadgeClass(type: OpportunityType): string {
  switch (type) {
    case 'Scholarship':
      return 'bg-[#F0A22E]/15 text-[#9C5C00] dark:bg-[#F3B04F]/20 dark:text-[#F3B04F]';
    case 'Internship':
      return 'bg-[#1D6FA5]/12 text-[#165783] dark:bg-[#4DA3E0]/20 dark:text-[#4DA3E0]';
    case 'Job':
    default:
      return 'bg-[var(--mh-soft-green)] text-[var(--mh-primary)]';
  }
}

export function OpportunityCard({ opportunity }: OpportunityCardProps) {
  return (
    <Link
      to={`/jobs/${opportunity.id}`}
      className={`group flex h-full flex-col rounded-lg border border-[var(--mh-border)] border-l-4 ${getBorderAccentClass(
        opportunity.type
      )} bg-[var(--mh-card)] p-4 transition-colors duration-150 hover:border-[var(--mh-primary)]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className={`rounded px-2 py-0.5 ${getTypeBadgeClass(opportunity.type)}`}>
          {opportunity.type}
        </span>
        <span className="rounded border border-[var(--mh-border)] px-2 py-0.5 text-[var(--mh-muted)]">
          {opportunity.category}
        </span>
      </div>

      <h3 className="mt-2.5 font-display text-[17px] font-bold leading-snug text-[var(--mh-text)] transition-colors duration-150 group-hover:text-[var(--mh-primary)]">
        {opportunity.title}
      </h3>

      <p className="mt-1 text-sm font-semibold text-[var(--mh-text)]">{opportunity.company}</p>

      <p className="mt-1 text-sm text-[var(--mh-muted)]">
        <span aria-hidden="true" className="mr-1.5">
          {getCountryFlag(opportunity.country)}
        </span>
        {opportunity.country} · {opportunity.city}
        {opportunity.province ? `, ${opportunity.province}` : ''}
      </p>

      <p className="mt-2 text-xs font-semibold text-[var(--mh-primary)]">
        {opportunity.salary ? `${opportunity.job_type} · ${opportunity.salary}` : opportunity.job_type}
      </p>

      <p className="mt-2 text-xs text-[var(--mh-muted)]">
        Source: {opportunity.source_name || 'Official Source'}
      </p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[var(--mh-border)]/70">
        <span className="text-xs font-semibold text-[var(--mh-muted)] tabular-nums">
          {opportunity.deadline
            ? `Apply by ${formatDeadline(opportunity.deadline)}`
            : 'Deadline not specified'}
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--mh-primary)] group-hover:underline underline-offset-2">
          View Details
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
