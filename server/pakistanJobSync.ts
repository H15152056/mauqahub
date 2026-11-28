import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { CAREER_FIELDS, resolveFieldForCategory } from '../src/data/careerFields';
import {
  getTodayIsoDate,
  JobListingStatus,
  Opportunity,
  SyncIntegrationStatus,
  SyncLogEntry,
  VerificationStatus,
} from '../src/types/opportunity';

interface AtsFeedSource {
  id: string;
  sourceName: string;
  kind: 'greenhouse' | 'ashby';
  url: string;
  companyName: string;
  companyWebsite: string;
  trustedOfficialAts: boolean;
}

const PUBLIC_PAKISTAN_ATS_SOURCES: AtsFeedSource[] = [
  {
    id: 'careem',
    sourceName: 'Greenhouse ATS',
    kind: 'greenhouse',
    url: 'https://boards-api.greenhouse.io/v1/boards/careem/jobs?content=true',
    companyName: 'Careem',
    companyWebsite: 'https://www.careem.com',
    trustedOfficialAts: true,
  },
  {
    id: 'knowledgecity',
    sourceName: 'Greenhouse ATS',
    kind: 'greenhouse',
    url: 'https://boards-api.greenhouse.io/v1/boards/knowledgecity/jobs?content=true',
    companyName: 'KnowledgeCity',
    companyWebsite: 'https://www.knowledgecity.com',
    trustedOfficialAts: true,
  },
  {
    id: 'joblogic',
    sourceName: 'Greenhouse ATS',
    kind: 'greenhouse',
    url: 'https://boards-api.greenhouse.io/v1/boards/joblogic/jobs?content=true',
    companyName: 'Joblogic',
    companyWebsite: 'https://www.joblogic.com',
    trustedOfficialAts: true,
  },
  {
    id: 'gomotive',
    sourceName: 'Greenhouse ATS',
    kind: 'greenhouse',
    url: 'https://boards-api.greenhouse.io/v1/boards/gomotive/jobs?content=true',
    companyName: 'Motive',
    companyWebsite: 'https://gomotive.com',
    trustedOfficialAts: true,
  },
  {
    id: 'kodifly',
    sourceName: 'Ashby ATS',
    kind: 'ashby',
    url: 'https://api.ashbyhq.com/posting-api/job-board/kodifly',
    companyName: 'Kodifly',
    companyWebsite: 'https://www.kodifly.com',
    trustedOfficialAts: true,
  },
  {
    id: 'imagineart',
    sourceName: 'Ashby ATS',
    kind: 'ashby',
    url: 'https://api.ashbyhq.com/posting-api/job-board/imagineart',
    companyName: 'ImagineArt',
    companyWebsite: 'https://www.imagineart.ai',
    trustedOfficialAts: true,
  },
  {
    id: 'adalfi',
    sourceName: 'Ashby ATS',
    kind: 'ashby',
    url: 'https://api.ashbyhq.com/posting-api/job-board/adalfi',
    companyName: 'AdalFi',
    companyWebsite: 'https://www.adalfi.com',
    trustedOfficialAts: true,
  },
];

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'aol.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'yandex.com',
]);

const URL_SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'ow.ly',
  'is.gd',
  'cutt.ly',
  'shorturl.at',
]);

const PORTAL_ONLY_HOSTS = [
  'linkedin.com',
  'indeed.com',
  'pk.indeed.com',
  'rozee.pk',
  'mustakbil.com',
  'brightspyre.com',
  'jooble.org',
  'remotive.com',
];

const PAKISTAN_CITY_TO_PROVINCE: Array<{ city: string; province: string }> = [
  { city: 'Islamabad', province: 'Islamabad Capital Territory' },
  { city: 'Karachi', province: 'Sindh' },
  { city: 'Hyderabad', province: 'Sindh' },
  { city: 'Sukkur', province: 'Sindh' },
  { city: 'Larkana', province: 'Sindh' },
  { city: 'Mirpurkhas', province: 'Sindh' },
  { city: 'Nawabshah', province: 'Sindh' },
  { city: 'Lahore', province: 'Punjab' },
  { city: 'Rawalpindi', province: 'Punjab' },
  { city: 'Faisalabad', province: 'Punjab' },
  { city: 'Multan', province: 'Punjab' },
  { city: 'Gujranwala', province: 'Punjab' },
  { city: 'Sialkot', province: 'Punjab' },
  { city: 'Bahawalpur', province: 'Punjab' },
  { city: 'Sargodha', province: 'Punjab' },
  { city: 'Gujrat', province: 'Punjab' },
  { city: 'Sahiwal', province: 'Punjab' },
  { city: 'Sheikhupura', province: 'Punjab' },
  { city: 'Peshawar', province: 'Khyber Pakhtunkhwa' },
  { city: 'Abbottabad', province: 'Khyber Pakhtunkhwa' },
  { city: 'Mardan', province: 'Khyber Pakhtunkhwa' },
  { city: 'Swat', province: 'Khyber Pakhtunkhwa' },
  { city: 'Kohat', province: 'Khyber Pakhtunkhwa' },
  { city: 'Quetta', province: 'Balochistan' },
  { city: 'Gwadar', province: 'Balochistan' },
  { city: 'Turbat', province: 'Balochistan' },
  { city: 'Khuzdar', province: 'Balochistan' },
  { city: 'Gilgit', province: 'Gilgit-Baltistan' },
  { city: 'Skardu', province: 'Gilgit-Baltistan' },
  { city: 'Hunza', province: 'Gilgit-Baltistan' },
  { city: 'Muzaffarabad', province: 'Azad Jammu & Kashmir' },
  { city: 'Mirpur', province: 'Azad Jammu & Kashmir' },
  { city: 'Rawalakot', province: 'Azad Jammu & Kashmir' },
];

const PROVINCE_NAMES = [
  'Punjab',
  'Sindh',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

function isPrivateIpAddress(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::') return true;
  if (lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower.startsWith('::ffff:')) {
    return isPrivateIpAddress(lower.slice('::ffff:'.length));
  }
  return false;
}

export async function assertSafePublicHttpUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// and https:// URLs are permitted.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Private or internal hostnames are not permitted.');
  }
  if (net.isIP(host)) {
    if (isPrivateIpAddress(host)) {
      throw new Error('Private or loopback IP addresses are not permitted.');
    }
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (resolved.length === 0 || resolved.some((entry) => isPrivateIpAddress(entry.address))) {
    throw new Error('URL resolves to a restricted network address.');
  }
  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code) || 32));
}

export function stripHtmlToSummary(htmlOrText: string, maxLen = 1400): string {
  const decoded = decodeHtmlEntities(htmlOrText);
  const plain = decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 3).trim()}...`;
}

export function inferPakistanLocation(rawLocation: string, description = ''): {
  isPakistanOrPakistanRemote: boolean;
  city: string;
  province: string;
  isRemote: boolean;
} {
  const combined = `${rawLocation} ${description.slice(0, 500)}`.toLowerCase();
  const locLower = rawLocation.toLowerCase();
  const isRemote =
    locLower.includes('remote') ||
    locLower.includes('work from home') ||
    locLower.includes('anywhere');

  for (const entry of PAKISTAN_CITY_TO_PROVINCE) {
    const cityPattern = new RegExp(`\\b${entry.city.toLowerCase()}\\b`, 'i');
    if (cityPattern.test(locLower)) {
      return {
        isPakistanOrPakistanRemote: true,
        city: isRemote ? `${entry.city} (Remote)` : entry.city,
        province: entry.province,
        isRemote,
      };
    }
  }

  for (const prov of PROVINCE_NAMES) {
    if (locLower.includes(prov.toLowerCase())) {
      return {
        isPakistanOrPakistanRemote: true,
        city: isRemote ? `Remote (${prov})` : prov,
        province: prov,
        isRemote,
      };
    }
  }
  if (/\bkpk\b|\bkhyber\b/i.test(locLower)) {
    return {
      isPakistanOrPakistanRemote: true,
      city: isRemote ? 'Remote (Khyber Pakhtunkhwa)' : 'Khyber Pakhtunkhwa',
      province: 'Khyber Pakhtunkhwa',
      isRemote,
    };
  }
  if (/\bajk\b|\bazad kashmir\b/i.test(locLower)) {
    return {
      isPakistanOrPakistanRemote: true,
      city: isRemote ? 'Remote (AJK)' : 'Azad Jammu & Kashmir',
      province: 'Azad Jammu & Kashmir',
      isRemote,
    };
  }

  if (locLower.includes('pakistan')) {
    return {
      isPakistanOrPakistanRemote: true,
      city: isRemote ? 'Remote (Pakistan)' : rawLocation.trim() || 'Nationwide (Pakistan)',
      province: '',
      isRemote,
    };
  }

  if (
    isRemote &&
    (locLower.includes('worldwide') ||
      locLower.includes('anywhere') ||
      locLower.includes('global') ||
      combined.includes('open to pakistan') ||
      combined.includes('candidates in pakistan'))
  ) {
    return {
      isPakistanOrPakistanRemote: true,
      city: 'Remote (Open to Pakistan)',
      province: '',
      isRemote: true,
    };
  }

  return {
    isPakistanOrPakistanRemote: false,
    city: rawLocation.trim() || 'Pakistan',
    province: '',
    isRemote,
  };
}

export function classifyOpportunityCategories(params: {
  title: string;
  department?: string;
  description?: string;
}): {
  category: string;
  subcategory: string;
  additional_categories: string[];
} {
  const text = `${params.title} ${params.department || ''} ${(params.description || '').slice(0, 700)}`.toLowerCase();

  const rules: Array<{
    category: string;
    subcategory: string;
    patterns: RegExp[];
  }> = [
    {
      category: 'Medical & Healthcare',
      subcategory: 'Medical Officer',
      patterns: [
        /\b(doctor|physician|mbbs|nurse|nursing|pharmacist|pharmacy|hospital|clinical|radiology|physiotherapist|medical officer|public health|healthcare|laboratory technician)\b/,
      ],
    },
    {
      category: 'Solar & Electrical',
      subcategory: 'Solar Engineer',
      patterns: [
        /\b(solar|photovoltaic|pv|renewable energy|inverter|electrician|electrical technician|solar installation)\b/,
      ],
    },
    {
      category: 'Information Technology',
      subcategory: 'Software Development',
      patterns: [
        /\b(software|developer|frontend|backend|full[\s-]?stack|devops|cloud|cybersecurity|data analyst|data engineer|machine learning|\bai\b|react|node\.js|python|java|\.net|qa engineer|product engineer|it support|network engineer|database)\b/,
      ],
    },
    {
      category: 'Engineering',
      subcategory: 'Civil',
      patterns: [
        /\b(mechanical engineer|civil engineer|electrical engineer|chemical engineer|petroleum|industrial engineer|electronics engineer|qa\/qc engineer|site engineer|engineering)\b/,
      ],
    },
    {
      category: 'Science & Research',
      subcategory: 'Marine Science',
      patterns: [
        /\b(marine|oceanography|aquaculture|environmental science|biology|chemistry|physics|biotechnology|gis|remote sensing|research scientist|research associate|laboratory)\b/,
      ],
    },
    {
      category: 'Education & Teaching',
      subcategory: 'Teachers',
      patterns: [
        /\b(teacher|lecturer|professor|faculty|academic|curriculum|instructional|school principal|tutor|education)\b/,
      ],
    },
    {
      category: 'Business & Finance',
      subcategory: 'Finance',
      patterns: [
        /\b(accountant|accounting|finance|financial|banking|audit|chartered accountant|acca|hr|human resources|talent acquisition|recruiter|marketing|sales|business development|customer support|customer service|erp)\b/,
      ],
    },
    {
      category: 'Construction & Architecture',
      subcategory: 'Architecture',
      patterns: [
        /\b(architect|architecture|quantity surveyor|construction|autocad|structural|urban planning|building design)\b/,
      ],
    },
    {
      category: 'Media & Creative',
      subcategory: 'Graphic Design',
      patterns: [
        /\b(graphic design|ui\/ux|product designer|video editor|photographer|content writer|copywriter|journalist|social media|multimedia)\b/,
      ],
    },
    {
      category: 'Administration & Office',
      subcategory: 'Administrative Assistant',
      patterns: [
        /\b(office assistant|administrative|admin officer|receptionist|data entry|documentation|coordinator|executive assistant|office manager)\b/,
      ],
    },
    {
      category: 'Hospitality & Tourism',
      subcategory: 'Hotel Management',
      patterns: [
        /\b(hotel|hospitality|chef|culinary|tourism|travel consultant|front desk|restaurant)\b/,
      ],
    },
    {
      category: 'Government Jobs',
      subcategory: 'Public Sector Organizations',
      patterns: [/\b(federal government|provincial government|public sector|civil service|bps-)\b/],
    },
  ];

  const matchedCategories: Array<{ category: string; subcategory: string }> = [];
  for (const rule of rules) {
    if (rule.patterns.some((re) => re.test(text))) {
      matchedCategories.push({ category: rule.category, subcategory: rule.subcategory });
    }
  }

  if (matchedCategories.length === 0) {
    return {
      category: 'Business & Finance',
      subcategory: 'Business Administration',
      additional_categories: [],
    };
  }

  const primary = matchedCategories[0];
  const canonical = resolveFieldForCategory(primary.category);
  const extras = Array.from(
    new Set(
      matchedCategories
        .slice(1)
        .map((m) => resolveFieldForCategory(m.category)?.name || m.category)
        .filter((name) => name !== (canonical?.name || primary.category))
    )
  ).slice(0, 2);

  return {
    category: canonical ? canonical.name : primary.category,
    subcategory: primary.subcategory,
    additional_categories: extras,
  };
}

export function extractDomain(urlOrEmail: string): string {
  const value = urlOrEmail.trim().toLowerCase();
  if (!value) return '';
  if (value.includes('@') && !value.startsWith('http')) {
    return value.split('@')[1] || '';
  }
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function domainsShareRoot(domainA: string, domainB: string): boolean {
  if (!domainA || !domainB) return false;
  return (
    domainA === domainB ||
    domainA.endsWith(`.${domainB}`) ||
    domainB.endsWith(`.${domainA}`)
  );
}

export function detectSuspiciousSignals(params: {
  title: string;
  description: string;
  applyUrl: string;
  recruitmentEmail: string;
  companyWebsite: string;
}): string[] {
  const flags: string[] = [];
  const text = `${params.title} ${params.description}`.toLowerCase();

  if (
    /\b(registration fee|processing fee|security deposit|pay to apply|interview fee|send money|jazzcash|easypaisa|bank transfer before)\b/i.test(
      text
    )
  ) {
    flags.push('Contains potential upfront payment or fee request.');
  }

  if (/\bwhatsapp\s+only\b/i.test(text) && !params.companyWebsite) {
    flags.push('Requests WhatsApp-only contact without an official employer portal.');
  }

  const applyDomain = extractDomain(params.applyUrl);
  if (applyDomain && URL_SHORTENER_HOSTS.has(applyDomain)) {
    flags.push('Uses a shortened redirect URL instead of a direct official application link.');
  }

  if (params.recruitmentEmail) {
    const emailDomain = extractDomain(params.recruitmentEmail);
    if (FREE_EMAIL_DOMAINS.has(emailDomain)) {
      flags.push(
        `Recruitment email uses consumer webmail (${emailDomain}) rather than a verified corporate domain.`
      );
    } else if (params.companyWebsite) {
      const siteDomain = extractDomain(params.companyWebsite);
      if (siteDomain && !domainsShareRoot(emailDomain, siteDomain)) {
        flags.push(
          `Recruitment email domain (${emailDomain}) does not match employer website (${siteDomain}).`
        );
      }
    }
  }

  return flags;
}

export function verifyJobRecord(params: {
  title: string;
  company: string;
  description: string;
  applyUrl: string;
  sourceName: string;
  sourceUrl: string;
  companyWebsite: string;
  recruitmentEmail: string;
  trustedOfficialSource: boolean;
  linkReachable?: boolean;
}): {
  email_verified: boolean;
  verification_status: VerificationStatus;
  verified: boolean;
  published: boolean;
  verification_notes: string;
} {
  const suspicious = detectSuspiciousSignals({
    title: params.title,
    description: params.description,
    applyUrl: params.applyUrl,
    recruitmentEmail: params.recruitmentEmail,
    companyWebsite: params.companyWebsite,
  });

  const emailDomain = extractDomain(params.recruitmentEmail);
  const siteDomain = extractDomain(params.companyWebsite || params.applyUrl);
  const emailVerified =
    Boolean(emailDomain) &&
    !FREE_EMAIL_DOMAINS.has(emailDomain) &&
    Boolean(siteDomain) &&
    domainsShareRoot(emailDomain, siteDomain);

  if (suspicious.length > 0) {
    return {
      email_verified: emailVerified,
      verification_status: 'flagged',
      verified: false,
      published: false,
      verification_notes: `Flagged for manual review: ${suspicious.join(' ')}`,
    };
  }

  const applyDomain = extractDomain(params.applyUrl);
  const isPortalOnlyUrl = PORTAL_ONLY_HOSTS.some((h) => domainsShareRoot(applyDomain, h));

  // Do not mark a job as verified merely because it appears on LinkedIn, Indeed, or a job portal
  if (isPortalOnlyUrl || !params.trustedOfficialSource) {
    return {
      email_verified: emailVerified,
      verification_status: 'pending',
      verified: false,
      published: false,
      verification_notes: isPortalOnlyUrl
        ? `Listed via ${params.sourceName}; awaiting employer career page confirmation before publishing.`
        : `Imported from ${params.sourceName}; awaiting manual verification.`,
    };
  }

  if (params.linkReachable === false) {
    return {
      email_verified: emailVerified,
      verification_status: 'pending',
      verified: false,
      published: false,
      verification_notes: 'Application link could not be confirmed live during automated check.',
    };
  }

  return {
    email_verified: emailVerified,
    verification_status: 'verified',
    verified: true,
    published: true,
    verification_notes: `Verified via official employer ATS (${params.sourceName}).`,
  };
}

export function buildSourceDuplicateKey(company: string, title: string, city: string): string {
  const normalized = `${company.trim().toLowerCase()}|${title.trim().toLowerCase()}|${city
    .trim()
    .toLowerCase()}`;
  return crypto.createHash('sha1').update(normalized).digest('hex').slice(0, 16);
}

function inferEmploymentType(rawTitle: string, rawType = ''): {
  type: 'Job' | 'Internship';
  job_type: string;
} {
  const combined = `${rawTitle} ${rawType}`.toLowerCase();
  if (combined.includes('intern')) {
    return {
      type: 'Internship',
      job_type: combined.includes('remote') ? 'Remote Internship' : 'Paid Internship',
    };
  }
  if (combined.includes('contract')) {
    return { type: 'Job', job_type: 'Contract' };
  }
  if (combined.includes('part-time') || combined.includes('part time')) {
    return { type: 'Job', job_type: 'Part-time' };
  }
  if (combined.includes('remote')) {
    return { type: 'Job', job_type: 'Remote' };
  }
  return { type: 'Job', job_type: 'Full-time' };
}

function inferEducationAndExperience(text: string): {
  education: string;
  experience_level: string;
} {
  const lower = text.toLowerCase();
  let education = '';
  if (/\b(phd|doctorate)\b/.test(lower)) education = 'PhD / Doctorate';
  else if (/\b(master|ms|m\.sc|mba|mphil)\b/.test(lower)) education = "Master's / Bachelor's degree";
  else if (/\b(bachelor|bs|b\.sc|be|b\.e|undergraduate degree|university degree)\b/.test(lower)) {
    education = "Bachelor's degree";
  } else if (/\b(diploma|dae|associate)\b/.test(lower)) {
    education = 'Diploma / Technical certification';
  }

  let experience_level = 'All Levels';
  if (/\b(intern|fresh graduate|graduate program|trainee|0-1 year)\b/.test(lower)) {
    experience_level = 'Student / Graduate';
  } else if (/\b(senior|lead|principal|staff|head of|director|8\+|10\+)\b/.test(lower)) {
    experience_level = 'Senior Level';
  } else if (/\b(entry|junior|1-2 years|1\+ year)\b/.test(lower)) {
    experience_level = 'Entry Level';
  } else if (/\b(mid|2\+|3\+|4\+|5\+|experience)\b/.test(lower)) {
    experience_level = 'Mid Level';
  }

  return { education, experience_level };
}

function extractPublishedEmail(text: string): string {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  if (!matches || matches.length === 0) return '';
  return matches[0];
}

function extractExplicitSalary(text: string): string {
  const match = text.match(
    /(?:salary|compensation|stipend)\s*[:\-]\s*([^\n.;]{4,80})/i
  );
  if (match?.[1]) {
    return match[1].trim();
  }
  const pkrMatch = text.match(/\b(?:PKR|Rs\.?)\s*[\d,]{4,}(?:\s*-\s*[\d,]{4,})?(?:\s*\/?\s*(?:month|mo|annum|year))?/i);
  if (pkrMatch?.[0]) return pkrMatch[0].trim();
  return '';
}

async function fetchJsonWithGuard(url: string, init?: RequestInit): Promise<unknown> {
  await assertSafePublicHttpUrl(url);
  const res = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: 'application/json, text/html, application/xml;q=0.9',
      'User-Agent': 'MauqaHub-JobVerifier/1.0 (+https://mauqahub.org)',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function checkPublicUrlAlive(url: string): Promise<{
  alive: boolean;
  httpStatus: number | null;
  reason?: string;
}> {
  try {
    await assertSafePublicHttpUrl(url);
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'MauqaHub-LinkChecker/1.0' },
    });
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'MauqaHub-LinkChecker/1.0', Range: 'bytes=0-2048' },
      });
    }
    if (res.status === 404 || res.status === 410) {
      return { alive: false, httpStatus: res.status, reason: `HTTP ${res.status} (listing closed)` };
    }
    if (res.ok || res.status === 403 || res.status === 429) {
      // 403/429 can be WAF/bot protection on valid employer portals
      return { alive: true, httpStatus: res.status };
    }
    return { alive: false, httpStatus: res.status, reason: `HTTP ${res.status}` };
  } catch (err) {
    return {
      alive: false,
      httpStatus: null,
      reason: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export function getSyncIntegrationStatuses(): SyncIntegrationStatus[] {
  const hasJooble = Boolean((process.env.JOOBLE_API_KEY || '').trim());
  const hasAdzuna = Boolean(
    (process.env.ADZUNA_APP_ID || '').trim() && (process.env.ADZUNA_APP_KEY || '').trim()
  );
  const hasCustomFeeds = Boolean((process.env.CUSTOM_JOB_FEEDS_JSON || '').trim());

  return [
    {
      name: 'Official Company ATS Feeds (Greenhouse & Ashby)',
      kind: 'built_in_public_api',
      configured: true,
      description:
        'Publicly accessible employer career feeds for Careem, Motive, KnowledgeCity, Joblogic, Kodifly, ImagineArt, and AdalFi (Pakistan roles).',
    },
    {
      name: 'Remotive Worldwide/Pakistan Remote Feed',
      kind: 'built_in_public_api',
      configured: true,
      description:
        'Official Remotive JSON API filtered strictly for remote roles open to candidates residing in Pakistan.',
    },
    {
      name: 'Direct URL & JobPosting Schema Verifier',
      kind: 'manual_url_verifier',
      configured: true,
      description:
        'SSRF-safe verifier for employer career pages and source links (LinkedIn, Indeed, Rozee.pk, Mustakbil.com, BrightSpyre) without violating platform terms.',
    },
    {
      name: 'Jooble Pakistan Official Job API',
      kind: 'optional_external_api',
      configured: hasJooble,
      description:
        'Optional authorized aggregator feed for Pakistan vacancies across private portals (requires Jooble API key).',
      envVars: ['JOOBLE_API_KEY'],
    },
    {
      name: 'Adzuna Jobs API',
      kind: 'optional_external_api',
      configured: hasAdzuna,
      description: 'Optional external job search API integration.',
      envVars: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'],
    },
    {
      name: 'Custom Employer JSON/ATS Feeds',
      kind: 'optional_external_api',
      configured: hasCustomFeeds,
      description: 'Optional JSON list of additional employer Greenhouse/Ashby feeds.',
      envVars: ['CUSTOM_JOB_FEEDS_JSON'],
    },
  ];
}

export async function inspectAndBuildJobFromUrl(params: {
  url: string;
  sourceName: string;
  overrideCompany?: string;
  overrideCategory?: string;
  overrideProvince?: string;
}): Promise<{
  draft: Omit<Opportunity, 'id' | 'created_at'>;
  linkStatus: { alive: boolean; httpStatus: number | null; reason?: string };
  detectedJsonLd: boolean;
}> {
  const safeUrl = (await assertSafePublicHttpUrl(params.url)).toString();
  const nowIso = new Date().toISOString();

  let html = '';
  let alive = true;
  let httpStatus: number | null = null;
  let reason: string | undefined;

  try {
    const res = await fetch(safeUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9',
        'User-Agent': 'MauqaHub-JobVerifier/1.0',
      },
    });
    httpStatus = res.status;
    if (res.status === 404 || res.status === 410) {
      alive = false;
      reason = `HTTP ${res.status}`;
    }
    const text = await res.text();
    html = text.slice(0, 350_000);
  } catch (err) {
    alive = false;
    reason = err instanceof Error ? err.message : 'Unable to reach URL';
  }

  let title = '';
  let company = (params.overrideCompany || '').trim();
  let rawLocation = 'Pakistan';
  let description = '';
  let salary = '';
  let deadline: string | null = null;
  let postedDate: string | null = null;
  let detectedJsonLd = false;

  // Parse JSON-LD JobPosting if publicly exposed on the page
  const ldMatches = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of ldMatches) {
    try {
      const parsed = JSON.parse(match[1].trim()) as unknown;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (
          item &&
          typeof item === 'object' &&
          String((item as Record<string, unknown>)['@type'] || '').includes('JobPosting')
        ) {
          const jp = item as Record<string, unknown>;
          detectedJsonLd = true;
          title = String(jp.title || title).trim();
          const org = jp.hiringOrganization as Record<string, unknown> | undefined;
          if (!company && org?.name) company = String(org.name).trim();
          if (jp.description) description = stripHtmlToSummary(String(jp.description), 1800);
          if (jp.datePosted) postedDate = String(jp.datePosted).slice(0, 10);
          if (jp.validThrough) deadline = String(jp.validThrough).slice(0, 10);
          const loc = jp.jobLocation as Record<string, unknown> | undefined;
          const addr = loc?.address as Record<string, unknown> | undefined;
          if (addr?.addressLocality) {
            rawLocation = `${String(addr.addressLocality)}, ${String(addr.addressCountry || 'Pakistan')}`;
          }
          break;
        }
      }
      if (detectedJsonLd) break;
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  if (!title) {
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    title = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';
  }
  if (!description) {
    const metaDescMatch =
      html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    description = metaDescMatch ? decodeHtmlEntities(metaDescMatch[1]).trim() : '';
  }

  const emailFound = extractPublishedEmail(html);
  if (!salary && description) {
    salary = extractExplicitSalary(description);
  }

  const locInfo = inferPakistanLocation(rawLocation, description);
  const classified = classifyOpportunityCategories({
    title: title || 'Private Sector Opportunity',
    description,
  });
  const canonicalCategory = params.overrideCategory
    ? resolveFieldForCategory(params.overrideCategory)?.name || classified.category
    : classified.category;

  const domain = extractDomain(safeUrl);
  const isPortalHost = PORTAL_ONLY_HOSTS.some((h) => domainsShareRoot(domain, h));
  const companyWebsite = !isPortalHost && domain ? `https://${domain}` : '';

  const verification = verifyJobRecord({
    title: title || 'Imported Opportunity',
    company: company || 'Employer (Verify Name)',
    description: description || `Imported from ${params.sourceName}. Review details on the original source link.`,
    applyUrl: safeUrl,
    sourceName: params.sourceName,
    sourceUrl: safeUrl,
    companyWebsite,
    recruitmentEmail: emailFound,
    trustedOfficialSource: params.sourceName === 'Company Careers' && !isPortalHost,
    linkReachable: alive,
  });

  const emp = inferEmploymentType(title);
  const edExp = inferEducationAndExperience(`${title} ${description}`);

  const draft: Omit<Opportunity, 'id' | 'created_at'> = {
    type: emp.type,
    title: title || 'Untitled Vacancy (Edit Before Publishing)',
    company: company || (domain ? domain : 'Employer Name Required'),
    country: 'Pakistan',
    city: locInfo.city || 'Pakistan',
    province: params.overrideProvince || locInfo.province,
    category: canonicalCategory,
    additional_categories: classified.additional_categories,
    subcategory: classified.subcategory,
    job_type: emp.job_type,
    experience_level: edExp.experience_level,
    education: edExp.education,
    salary,
    eligibility: edExp.education || '',
    posted_date: postedDate && /^\d{4}-\d{2}-\d{2}$/.test(postedDate) ? postedDate : null,
    deadline: deadline && /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : null,
    apply_url: safeUrl,
    source_job_id: `url:${buildSourceDuplicateKey(company || domain, title || safeUrl, locInfo.city)}`,
    source_name: params.sourceName || 'Official Source',
    source_url: safeUrl,
    company_website: companyWebsite,
    recruitment_email: emailFound,
    email_verified: verification.email_verified,
    thumbnail_url: '',
    organization_logo_url: '',
    description:
      description ||
      `Vacancy referenced from ${params.sourceName}. Open the official source link to review full responsibilities and application instructions.`,
    is_remote: locInfo.isRemote,
    verified: verification.verified,
    verification_status: verification.verification_status,
    verification_notes: verification.verification_notes,
    manually_verified: false,
    status: alive ? 'active' : 'expired',
    published: verification.published,
    last_checked_at: nowIso,
  };

  return {
    draft,
    linkStatus: { alive, httpStatus, reason },
    detectedJsonLd,
  };
}

export async function fetchAuthorizedPakistanJobs(): Promise<{
  candidates: Array<Omit<Opportunity, 'id' | 'created_at'>>;
  sourcesChecked: string[];
  errors: Array<{ source: string; message: string }>;
}> {
  const candidates: Array<Omit<Opportunity, 'id' | 'created_at'>> = [];
  const sourcesChecked: string[] = [];
  const errors: Array<{ source: string; message: string }> = [];
  const nowIso = new Date().toISOString();

  // Merge built-in ATS feeds with optional CUSTOM_JOB_FEEDS_JSON
  const feeds: AtsFeedSource[] = [...PUBLIC_PAKISTAN_ATS_SOURCES];
  const customJson = (process.env.CUSTOM_JOB_FEEDS_JSON || '').trim();
  if (customJson) {
    try {
      const parsed = JSON.parse(customJson) as Array<Partial<AtsFeedSource>>;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item.url && item.companyName && (item.kind === 'greenhouse' || item.kind === 'ashby')) {
            feeds.push({
              id: String(item.id || item.companyName).toLowerCase().replace(/[^a-z0-9]/g, ''),
              sourceName: item.kind === 'greenhouse' ? 'Greenhouse ATS' : 'Ashby ATS',
              kind: item.kind,
              url: String(item.url),
              companyName: String(item.companyName),
              companyWebsite: String(item.companyWebsite || ''),
              trustedOfficialAts: true,
            });
          }
        }
      }
    } catch {
      errors.push({ source: 'CUSTOM_JOB_FEEDS_JSON', message: 'Invalid JSON configuration.' });
    }
  }

  for (const feed of feeds) {
    const label = `${feed.companyName} (${feed.sourceName})`;
    sourcesChecked.push(label);
    try {
      const payload = (await fetchJsonWithGuard(feed.url)) as { jobs?: unknown[] };
      const rawJobs = Array.isArray(payload.jobs) ? payload.jobs : [];

      for (const rawItem of rawJobs) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const jobObj = rawItem as Record<string, unknown>;

        if (feed.kind === 'greenhouse') {
          const locObj = jobObj.location as { name?: string } | undefined;
          const rawLoc = String(locObj?.name || '');
          const title = String(jobObj.title || '').trim();
          const applyUrl = String(jobObj.absolute_url || '').trim();
          const htmlContent = String(jobObj.content || '');
          const summary = stripHtmlToSummary(htmlContent, 1400);
          const locInfo = inferPakistanLocation(rawLoc, summary);

          if (!locInfo.isPakistanOrPakistanRemote || !title || !applyUrl) continue;

          const depts = Array.isArray(jobObj.departments)
            ? (jobObj.departments as Array<{ name?: string }>).map((d) => d.name || '').join(' ')
            : '';
          const classified = classifyOpportunityCategories({ title, department: depts, description: summary });
          const emp = inferEmploymentType(title);
          const edExp = inferEducationAndExperience(`${title} ${summary}`);
          const email = extractPublishedEmail(summary);
          const salary = extractExplicitSalary(summary);
          const updatedAt = jobObj.updated_at ? String(jobObj.updated_at).slice(0, 10) : null;

          const verification = verifyJobRecord({
            title,
            company: feed.companyName,
            description: summary || `${title} at ${feed.companyName} (${locInfo.city}).`,
            applyUrl,
            sourceName: feed.sourceName,
            sourceUrl: applyUrl,
            companyWebsite: feed.companyWebsite,
            recruitmentEmail: email,
            trustedOfficialSource: feed.trustedOfficialAts,
            linkReachable: true,
          });

          candidates.push({
            type: emp.type,
            title,
            company: feed.companyName,
            country: 'Pakistan',
            city: locInfo.city,
            province: locInfo.province,
            category: classified.category,
            additional_categories: classified.additional_categories,
            subcategory: classified.subcategory,
            job_type: emp.job_type,
            experience_level: edExp.experience_level,
            education: edExp.education,
            salary,
            eligibility: edExp.education,
            posted_date: updatedAt && /^\d{4}-\d{2}-\d{2}$/.test(updatedAt) ? updatedAt : null,
            deadline: null,
            apply_url: applyUrl,
            source_job_id: `greenhouse:${feed.id}:${String(jobObj.id || '')}`,
            source_name: feed.sourceName,
            source_url: applyUrl,
            company_website: feed.companyWebsite,
            recruitment_email: email,
            email_verified: verification.email_verified,
            thumbnail_url: '',
            organization_logo_url: '',
            description:
              summary ||
              `${title} opening at ${feed.companyName} in ${locInfo.city}, Pakistan. Apply directly through the official ${feed.companyName} careers portal.`,
            is_remote: locInfo.isRemote,
            verified: verification.verified,
            verification_status: verification.verification_status,
            verification_notes: verification.verification_notes,
            manually_verified: false,
            status: 'active',
            published: verification.published,
            last_checked_at: nowIso,
          });
        } else {
          // Ashby public posting-api format
          if (jobObj.isListed === false) continue;
          const title = String(jobObj.title || '').trim();
          const rawLoc = String(jobObj.location || '');
          const secondary = Array.isArray(jobObj.secondaryLocations)
            ? (jobObj.secondaryLocations as Array<{ location?: string }>)
                .map((s) => s.location || '')
                .join(', ')
            : '';
          const applyUrl = String(jobObj.jobUrl || jobObj.applyUrl || '').trim();
          const summary = stripHtmlToSummary(String(jobObj.descriptionPlain || jobObj.descriptionHtml || ''), 1400);
          const locInfo = inferPakistanLocation(`${rawLoc} ${secondary}`, summary);
          if (!locInfo.isPakistanOrPakistanRemote || !title || !applyUrl) continue;

          const dept = `${String(jobObj.department || '')} ${String(jobObj.team || '')}`;
          const classified = classifyOpportunityCategories({ title, department: dept, description: summary });
          const emp = inferEmploymentType(title, String(jobObj.employmentType || ''));
          const edExp = inferEducationAndExperience(`${title} ${summary}`);
          const email = extractPublishedEmail(summary);
          const salary = extractExplicitSalary(summary);
          const publishedAt = jobObj.publishedAt ? String(jobObj.publishedAt).slice(0, 10) : null;

          const verification = verifyJobRecord({
            title,
            company: feed.companyName,
            description: summary || `${title} at ${feed.companyName}.`,
            applyUrl,
            sourceName: feed.sourceName,
            sourceUrl: applyUrl,
            companyWebsite: feed.companyWebsite,
            recruitmentEmail: email,
            trustedOfficialSource: feed.trustedOfficialAts,
            linkReachable: true,
          });

          candidates.push({
            type: emp.type,
            title,
            company: feed.companyName,
            country: 'Pakistan',
            city: locInfo.city,
            province: locInfo.province,
            category: classified.category,
            additional_categories: classified.additional_categories,
            subcategory: classified.subcategory,
            job_type: jobObj.isRemote ? 'Remote' : emp.job_type,
            experience_level: edExp.experience_level,
            education: edExp.education,
            salary,
            eligibility: edExp.education,
            posted_date: publishedAt && /^\d{4}-\d{2}-\d{2}$/.test(publishedAt) ? publishedAt : null,
            deadline: null,
            apply_url: applyUrl,
            source_job_id: `ashby:${feed.id}:${String(jobObj.id || '')}`,
            source_name: feed.sourceName,
            source_url: applyUrl,
            company_website: feed.companyWebsite,
            recruitment_email: email,
            email_verified: verification.email_verified,
            thumbnail_url: '',
            organization_logo_url: '',
            description:
              summary ||
              `${title} at ${feed.companyName} (${locInfo.city}). Apply via the official ${feed.companyName} careers portal.`,
            is_remote: Boolean(jobObj.isRemote) || locInfo.isRemote,
            verified: verification.verified,
            verification_status: verification.verification_status,
            verification_notes: verification.verification_notes,
            manually_verified: false,
            status: 'active',
            published: verification.published,
            last_checked_at: nowIso,
          });
        }
      }
    } catch (err) {
      errors.push({
        source: label,
        message: err instanceof Error ? err.message : 'Feed request failed',
      });
    }
  }

  // Remotive Public Remote API (strictly Pakistan / Worldwide remote eligible)
  sourcesChecked.push('Remotive Remote API');
  try {
    const remotive = (await fetchJsonWithGuard(
      'https://remotive.com/api/remote-jobs?limit=35'
    )) as { jobs?: Array<Record<string, unknown>> };
    const items = Array.isArray(remotive.jobs) ? remotive.jobs : [];
    for (const item of items.slice(0, 20)) {
      const region = String(item.candidate_required_location || '');
      const regionLower = region.toLowerCase();
      const openToPakistan =
        regionLower.includes('pakistan') ||
        regionLower === 'worldwide' ||
        regionLower === 'anywhere';
      if (!openToPakistan) continue;

      const title = String(item.title || '').trim();
      const company = String(item.company_name || '').trim();
      const applyUrl = String(item.url || '').trim();
      const summary = stripHtmlToSummary(String(item.description || ''), 1200);
      if (!title || !company || !applyUrl) continue;

      const classified = classifyOpportunityCategories({
        title,
        department: String(item.category || ''),
        description: summary,
      });
      const emp = inferEmploymentType(title, String(item.job_type || 'Remote'));
      const edExp = inferEducationAndExperience(`${title} ${summary}`);
      const pubDate = item.publication_date ? String(item.publication_date).slice(0, 10) : null;
      const salary = String(item.salary || '').trim();

      // Remotive is a third-party job board, so jobs enter as Pending Review until verified by admin
      const verification = verifyJobRecord({
        title,
        company,
        description: summary,
        applyUrl,
        sourceName: 'Remotive',
        sourceUrl: applyUrl,
        companyWebsite: '',
        recruitmentEmail: '',
        trustedOfficialSource: false,
        linkReachable: true,
      });

      candidates.push({
        type: emp.type,
        title,
        company,
        country: 'Pakistan',
        city: 'Remote (Open to Pakistan)',
        province: '',
        category: classified.category,
        additional_categories: classified.additional_categories,
        subcategory: classified.subcategory,
        job_type: 'Remote',
        experience_level: edExp.experience_level,
        education: edExp.education,
        salary,
        eligibility: `Remote role (${region}).`,
        posted_date: pubDate && /^\d{4}-\d{2}-\d{2}$/.test(pubDate) ? pubDate : null,
        deadline: null,
        apply_url: applyUrl,
        source_job_id: `remotive:${String(item.id || '')}`,
        source_name: 'Remotive',
        source_url: applyUrl,
        company_website: '',
        recruitment_email: '',
        email_verified: false,
        thumbnail_url: '',
        organization_logo_url: '',
        description: summary,
        is_remote: true,
        verified: verification.verified,
        verification_status: verification.verification_status,
        verification_notes: verification.verification_notes,
        manually_verified: false,
        status: 'active',
        published: verification.published,
        last_checked_at: nowIso,
      });
    }
  } catch (err) {
    errors.push({
      source: 'Remotive Remote API',
      message: err instanceof Error ? err.message : 'Feed request failed',
    });
  }

  // Optional Jooble Pakistan Official API
  const joobleKey = (process.env.JOOBLE_API_KEY || '').trim();
  if (joobleKey) {
    sourcesChecked.push('Jooble Pakistan API');
    try {
      const joobleUrl = `https://jooble.org/api/${encodeURIComponent(joobleKey)}`;
      const res = (await fetchJsonWithGuard(joobleUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: '', location: 'Pakistan', page: 1 }),
      })) as { jobs?: Array<Record<string, unknown>> };

      for (const item of (res.jobs || []).slice(0, 25)) {
        const title = String(item.title || '').trim();
        const company = String(item.company || '').trim();
        const applyUrl = String(item.link || '').trim();
        const locInfo = inferPakistanLocation(String(item.location || 'Pakistan'));
        const summary = stripHtmlToSummary(String(item.snippet || ''), 1000);
        if (!title || !company || !applyUrl) continue;

        const classified = classifyOpportunityCategories({ title, description: summary });
        const emp = inferEmploymentType(title, String(item.type || ''));
        const edExp = inferEducationAndExperience(`${title} ${summary}`);
        const verification = verifyJobRecord({
          title,
          company,
          description: summary,
          applyUrl,
          sourceName: 'Jooble',
          sourceUrl: applyUrl,
          companyWebsite: '',
          recruitmentEmail: '',
          trustedOfficialSource: false,
          linkReachable: true,
        });

        candidates.push({
          type: emp.type,
          title,
          company,
          country: 'Pakistan',
          city: locInfo.city,
          province: locInfo.province,
          category: classified.category,
          additional_categories: classified.additional_categories,
          subcategory: classified.subcategory,
          job_type: emp.job_type,
          experience_level: edExp.experience_level,
          education: edExp.education,
          salary: String(item.salary || '').trim(),
          eligibility: '',
          posted_date: item.updated ? String(item.updated).slice(0, 10) : null,
          deadline: null,
          apply_url: applyUrl,
          source_job_id: `jooble:${String(item.id || buildSourceDuplicateKey(company, title, locInfo.city))}`,
          source_name: 'Jooble',
          source_url: applyUrl,
          company_website: '',
          recruitment_email: '',
          email_verified: false,
          thumbnail_url: '',
          organization_logo_url: '',
          description: summary || `${title} at ${company} (${locInfo.city}).`,
          is_remote: locInfo.isRemote,
          verified: verification.verified,
          verification_status: verification.verification_status,
          verification_notes: verification.verification_notes,
          manually_verified: false,
          status: 'active',
          published: verification.published,
          last_checked_at: nowIso,
        });
      }
    } catch (err) {
      errors.push({
        source: 'Jooble Pakistan API',
        message: err instanceof Error ? err.message : 'Jooble sync failed',
      });
    }
  }

  return { candidates, sourcesChecked, errors };
}

export function mergeSyncCandidatesIntoJobs(params: {
  existingJobs: Opportunity[];
  candidates: Array<Omit<Opportunity, 'id' | 'created_at'>>;
  sourcesChecked: string[];
  errors: Array<{ source: string; message: string }>;
  triggerType: 'manual' | 'scheduled';
  startedAt: string;
}): {
  updatedJobs: Opportunity[];
  syncLog: SyncLogEntry;
  upsertedItems: Opportunity[];
  expiredItems: Opportunity[];
} {
  const today = getTodayIsoDate();
  const nextJobs = [...params.existingJobs];
  const bySourceId = new Map<string, number>();
  const byDedupeKey = new Map<string, number>();

  nextJobs.forEach((job, idx) => {
    if (job.source_job_id) {
      bySourceId.set(job.source_job_id, idx);
    }
    byDedupeKey.set(buildSourceDuplicateKey(job.company, job.title, job.city), idx);
  });

  let upsertedCount = 0;
  let autoPublishedCount = 0;
  let flaggedCount = 0;
  const upsertedItems: Opportunity[] = [];

  for (const candidate of params.candidates) {
    const dedupeKey = buildSourceDuplicateKey(candidate.company, candidate.title, candidate.city);
    const existingIndex =
      (candidate.source_job_id ? bySourceId.get(candidate.source_job_id) : undefined) ??
      byDedupeKey.get(dedupeKey);

    if (existingIndex !== undefined) {
      const existing = nextJobs[existingIndex];
      // Do NOT overwrite manually verified information with unverified automated data
      if (existing.manually_verified) {
        continue;
      }
      const merged: Opportunity = {
        ...existing,
        ...candidate,
        id: existing.id,
        created_at: existing.created_at,
        // Preserve manual publish/verification approvals if already verified
        verified: existing.verified || candidate.verified,
        published: existing.published || candidate.published,
        verification_status:
          existing.verification_status === 'verified' || existing.verification_status === 'rejected'
            ? existing.verification_status
            : candidate.verification_status,
      };
      nextJobs[existingIndex] = merged;
      upsertedCount += 1;
      upsertedItems.push(merged);
    } else {
      const created: Opportunity = {
        ...candidate,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      nextJobs.push(created);
      const idx = nextJobs.length - 1;
      if (created.source_job_id) bySourceId.set(created.source_job_id, idx);
      byDedupeKey.set(dedupeKey, idx);
      upsertedCount += 1;
      if (created.published && created.verified) autoPublishedCount += 1;
      if (created.verification_status === 'flagged') flaggedCount += 1;
      upsertedItems.push(created);
    }
  }

  // Mark deadline-expired active listings as expired
  let expiredMarkedCount = 0;
  const expiredItems: Opportunity[] = [];
  for (let i = 0; i < nextJobs.length; i += 1) {
    const job = nextJobs[i];
    if (job.deadline && job.deadline < today && job.status !== 'expired') {
      const updated: Opportunity = {
        ...job,
        status: 'expired',
        published: false,
        last_checked_at: new Date().toISOString(),
      };
      nextJobs[i] = updated;
      expiredMarkedCount += 1;
      expiredItems.push(updated);
    }
  }

  const syncLog: SyncLogEntry = {
    id: crypto.randomUUID(),
    started_at: params.startedAt,
    completed_at: new Date().toISOString(),
    trigger_type: params.triggerType,
    sources_checked: params.sourcesChecked,
    fetched_count: params.candidates.length,
    upserted_count: upsertedCount,
    auto_published_count: autoPublishedCount,
    flagged_count: flaggedCount,
    expired_marked_count: expiredMarkedCount,
    errors: params.errors,
  };

  return {
    updatedJobs: nextJobs,
    syncLog,
    upsertedItems,
    expiredItems,
  };
}

export async function runActiveLinkVerification(jobs: Opportunity[]): Promise<{
  updatedJobs: Opportunity[];
  checkedCount: number;
  expiredCount: number;
  changedItems: Opportunity[];
}> {
  const today = getTodayIsoDate();
  const nowIso = new Date().toISOString();
  const nextJobs = [...jobs];
  const changedItems: Opportunity[] = [];
  let checkedCount = 0;
  let expiredCount = 0;

  // Check active/published jobs (cap batch to 25 per run to stay responsive)
  const targets = nextJobs
    .map((job, idx) => ({ job, idx }))
    .filter(({ job }) => (job.status || 'active') === 'active')
    .slice(0, 25);

  for (const { job, idx } of targets) {
    checkedCount += 1;
    if (job.deadline && job.deadline < today) {
      const expired: Opportunity = {
        ...job,
        status: 'expired',
        published: false,
        last_checked_at: nowIso,
      };
      nextJobs[idx] = expired;
      changedItems.push(expired);
      expiredCount += 1;
      continue;
    }

    if (!job.apply_url.startsWith('http')) {
      const touched: Opportunity = { ...job, last_checked_at: nowIso };
      nextJobs[idx] = touched;
      changedItems.push(touched);
      continue;
    }

    const linkResult = await checkPublicUrlAlive(job.apply_url);
    let nextStatus: JobListingStatus = (job.status as JobListingStatus) || 'active';
    let nextPublished = job.published;
    let nextNotes = job.verification_notes || '';

    if (!linkResult.alive && (linkResult.httpStatus === 404 || linkResult.httpStatus === 410)) {
      nextStatus = 'expired';
      nextPublished = false;
      expiredCount += 1;
      nextNotes = `Marked expired: official link returned ${linkResult.reason}.`;
    }

    const updated: Opportunity = {
      ...job,
      status: nextStatus,
      published: nextPublished,
      verification_notes: nextNotes,
      last_checked_at: nowIso,
    };
    nextJobs[idx] = updated;
    changedItems.push(updated);
  }

  return { updatedJobs: nextJobs, checkedCount, expiredCount, changedItems };
}

export function deduplicateJobsList(jobs: Opportunity[]): {
  deduplicated: Opportunity[];
  removedIds: string[];
} {
  const seenSourceIds = new Set<string>();
  const seenKeys = new Set<string>();
  const deduplicated: Opportunity[] = [];
  const removedIds: string[] = [];

  // Prefer manually verified, verified, published, newest listings first
  const sorted = [...jobs].sort((a, b) => {
    const scoreA =
      (a.manually_verified ? 8 : 0) + (a.verified ? 4 : 0) + (a.published ? 2 : 0);
    const scoreB =
      (b.manually_verified ? 8 : 0) + (b.verified ? 4 : 0) + (b.published ? 2 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return (b.created_at || '').localeCompare(a.created_at || '');
  });

  for (const job of sorted) {
    const sid = (job.source_job_id || '').trim();
    const key = buildSourceDuplicateKey(job.company, job.title, job.city);

    if ((sid && seenSourceIds.has(sid)) || seenKeys.has(key)) {
      removedIds.push(job.id);
      continue;
    }
    if (sid) seenSourceIds.add(sid);
    seenKeys.add(key);
    deduplicated.push(job);
  }

  return { deduplicated, removedIds };
}

export { CAREER_FIELDS };
