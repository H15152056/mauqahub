import { CAREER_FIELDS } from '../data/careerFields';

export type OpportunityType = 'Job' | 'Internship' | 'Scholarship';
export type VerificationStatus = 'verified' | 'pending' | 'flagged' | 'rejected';
export type JobListingStatus = 'active' | 'expired' | 'closed';

export interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  company: string;
  country: string;
  city: string;
  province?: string;
  category: string;
  additional_categories?: string[];
  subcategory: string;
  job_type: string;
  experience_level: string;
  education?: string;
  salary: string;
  eligibility: string;
  posted_date?: string | null;
  deadline: string | null; // YYYY-MM-DD or null when not specified
  apply_url: string;
  source_job_id?: string;
  source_name?: string;
  source_url?: string;
  company_website?: string;
  recruitment_email?: string;
  email_verified?: boolean;
  thumbnail_url: string;
  organization_logo_url: string;
  description: string;
  is_remote: boolean;
  verified: boolean;
  verification_status?: VerificationStatus;
  verification_notes?: string;
  manually_verified?: boolean;
  status?: JobListingStatus;
  published: boolean;
  last_checked_at?: string | null;
  created_at: string;
}

export interface OpportunityInput {
  type: OpportunityType;
  title: string;
  company: string;
  country: string;
  city: string;
  province?: string;
  category: string;
  additional_categories?: string[];
  subcategory?: string;
  job_type: string;
  experience_level?: string;
  education?: string;
  salary: string;
  eligibility: string;
  posted_date?: string | null;
  deadline: string | null;
  apply_url: string;
  source_job_id?: string;
  source_name?: string;
  source_url?: string;
  company_website?: string;
  recruitment_email?: string;
  email_verified?: boolean;
  thumbnail_url: string;
  organization_logo_url: string;
  description: string;
  is_remote?: boolean;
  verified?: boolean;
  verification_status?: VerificationStatus;
  verification_notes?: string;
  manually_verified?: boolean;
  status?: JobListingStatus;
  published?: boolean;
  last_checked_at?: string | null;
}

export interface SyncLogEntry {
  id: string;
  started_at: string;
  completed_at: string | null;
  trigger_type: 'manual' | 'scheduled';
  sources_checked: string[];
  fetched_count: number;
  upserted_count: number;
  auto_published_count: number;
  flagged_count: number;
  expired_marked_count: number;
  errors: Array<{ source: string; message: string }>;
}

export interface SyncIntegrationStatus {
  name: string;
  kind: 'built_in_public_api' | 'optional_external_api' | 'manual_url_verifier';
  configured: boolean;
  description: string;
  envVars?: string[];
}

export const OPPORTUNITY_TYPES: OpportunityType[] = ['Job', 'Internship', 'Scholarship'];

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
] as const;

export const JOB_SOURCE_NAMES = [
  'Company Careers',
  'Official Source',
  'Greenhouse ATS',
  'Ashby ATS',
  'Remotive',
  'LinkedIn',
  'Indeed',
  'Rozee.pk',
  'Mustakbil.com',
  'BrightSpyre',
  'Jooble',
  'Adzuna',
] as const;

export const COUNTRIES = [
  'Pakistan',
  'Saudi Arabia',
  'UAE',
  'Qatar',
  'Germany',
  'United Kingdom',
  'United States',
  'Canada',
  'Australia',
  'Malaysia',
  'Japan',
  'South Korea',
  'Norway',
  'Sweden',
  'Finland',
  'Remote',
  'Global / Multi-Country',
] as const;

export const ADMIN_COUNTRY_OPTIONS = [
  ...COUNTRIES,
  'Switzerland',
  'Turkey',
  'Netherlands',
  'Other',
] as const;

export const CATEGORIES = CAREER_FIELDS.map((f) => f.name);

export const EXPERIENCE_LEVELS = [
  'Student / Graduate',
  'Entry Level',
  'Mid Level',
  'Senior Level',
  'All Levels',
] as const;

export const JOB_TYPES = [
  'Full-time',
  'Part-time',
  'Remote',
  'Contract',
  'Government',
  'Private Sector',
  'Paid Internship',
  'Research Internship',
  'Summer Internship',
  'International Internship',
  'University Internship',
  'Remote Internship',
  'Fully Funded',
  'Partially Funded',
  "Master's Scholarship",
  'PhD Scholarship',
  'Undergraduate Scholarship',
  'Research Scholarship',
] as const;

export const HERO_IMAGE_PATH = '/src/assets/images/hero_career_laptop_clean_1795799268048.jpg';

const COUNTRY_FLAGS: Record<string, string> = {
  Pakistan: '🇵🇰',
  'Saudi Arabia': '🇸🇦',
  UAE: '🇦🇪',
  Qatar: '🇶🇦',
  Germany: '🇩🇪',
  'United Kingdom': '🇬🇧',
  UK: '🇬🇧',
  'United States': '🇺🇸',
  USA: '🇺🇸',
  Canada: '🇨🇦',
  Australia: '🇦🇺',
  Malaysia: '🇲🇾',
  Japan: '🇯🇵',
  'South Korea': '🇰🇷',
  Norway: '🇳🇴',
  Sweden: '🇸🇪',
  Finland: '🇫🇮',
  Switzerland: '🇨🇭',
  Turkey: '🇹🇷',
  Netherlands: '🇳🇱',
  Remote: '🌐',
  'Global / Multi-Country': '🌍',
};

export function getCountryFlag(country: string): string {
  return COUNTRY_FLAGS[country] || '🌍';
}

export function formatDeadline(dateStr: string | null | undefined): string {
  if (!dateStr || !dateStr.trim()) {
    return 'Deadline not specified';
  }
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateStr;
  }
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDeadlineActive(deadline: string | null | undefined, referenceDate?: string): boolean {
  if (!deadline || !deadline.trim()) {
    return true;
  }
  const today = referenceDate ?? getTodayIsoDate();
  return deadline >= today;
}

export function compareDeadlines(a: string | null | undefined, b: string | null | undefined): number {
  if (a && b) return a.localeCompare(b);
  if (a && !b) return -1;
  if (!a && b) return 1;
  return 0;
}

export function normalizeApplyUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return trimmed;
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalUrl(raw: string): boolean {
  const normalized = normalizeApplyUrl(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}
