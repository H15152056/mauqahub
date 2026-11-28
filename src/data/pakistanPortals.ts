export type PortalCategory =
  | 'Federal Government'
  | 'Provincial Job Portals'
  | 'Public Service Commissions'
  | 'Testing Services'
  | 'Government Recruitment'
  | 'Regional Job Portals';

export const PORTAL_CATEGORIES: PortalCategory[] = [
  'Federal Government',
  'Provincial Job Portals',
  'Public Service Commissions',
  'Testing Services',
  'Government Recruitment',
  'Regional Job Portals',
];

export interface PakistanPortal {
  id: string;
  name: string;
  initials: string;
  organization: string;
  category: PortalCategory;
  tags: PortalCategory[];
  description: string;
  domain: string;
  url: string;
  featuredOnHome?: boolean;
}

export const PAKISTAN_PORTALS_DISCLAIMER =
  'MauqaHub is an independent opportunities information platform and is not affiliated with any government ministry, public service commission, or testing agency. Always verify notices directly on the official portal.';

export const PAKISTAN_OFFICIAL_PORTALS: PakistanPortal[] = [
  // National & Federal Portals
  {
    id: 'njp',
    name: 'National Jobs Portal (NJP)',
    initials: 'NJP',
    organization: 'Government of Pakistan',
    category: 'Federal Government',
    tags: ['Federal Government', 'Government Recruitment'],
    description:
      'Central federal government recruitment platform where candidates create a unified profile and apply directly to ministries, divisions, and federal departments.',
    domain: 'njp.gov.pk',
    url: 'https://www.njp.gov.pk/',
    featuredOnHome: true,
  },
  {
    id: 'fpsc',
    name: 'Federal Public Service Commission (FPSC)',
    initials: 'FPSC',
    organization: 'Government of Pakistan',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Federal Government', 'Government Recruitment'],
    description:
      'Constitutional body conducting CSS competitive examinations and BPS-16 and above federal civil service recruitment across Pakistan.',
    domain: 'fpsc.gov.pk',
    url: 'https://www.fpsc.gov.pk/',
    featuredOnHome: true,
  },
  {
    id: 'pakistan-gov',
    name: 'Pakistan Government Official Portal',
    initials: 'GOP',
    organization: 'Government of Pakistan',
    category: 'Federal Government',
    tags: ['Federal Government'],
    description:
      'Official federal gateway linking to all ministries, public divisions, statutory bodies, and verified government information resources.',
    domain: 'pakistan.gov.pk',
    url: 'https://www.pakistan.gov.pk/',
  },

  // Provincial Job Portals
  {
    id: 'punjab-jobs',
    name: 'Punjab Job Portal',
    initials: 'PJP',
    organization: 'Government of the Punjab (PITB)',
    category: 'Provincial Job Portals',
    tags: ['Provincial Job Portals', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official digital recruitment portal of the Government of Punjab enabling candidates to browse provincial department vacancies and apply online.',
    domain: 'jobs.punjab.gov.pk',
    url: 'https://jobs.punjab.gov.pk/',
    featuredOnHome: true,
  },
  {
    id: 'sindh-job-portal',
    name: 'Sindh Job Portal',
    initials: 'SJP',
    organization: 'Government of Sindh',
    category: 'Provincial Job Portals',
    tags: ['Provincial Job Portals', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official Sindh Government employment portal connecting applicants with provincial public sector openings and departmental recruitment.',
    domain: 'sjp.gos.pk',
    url: 'https://sjp.gos.pk/',
  },
  {
    id: 'iwork4sindh',
    name: 'I Work for Sindh',
    initials: 'IWS',
    organization: 'Government of Sindh Youth & Employment Initiative',
    category: 'Regional Job Portals',
    tags: ['Regional Job Portals', 'Provincial Job Portals'],
    description:
      'Sindh regional employment and skills platform highlighting public and private sector vacancies alongside career training opportunities.',
    domain: 'iwork4sindh.com',
    url: 'https://www.iwork4sindh.com/',
  },
  {
    id: 'kp-jobs',
    name: 'Khyber Pakhtunkhwa Job Portal',
    initials: 'KPJ',
    organization: 'Khyber Pakhtunkhwa IT Board (KPITB)',
    category: 'Provincial Job Portals',
    tags: ['Provincial Job Portals', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official provincial employment portal of Khyber Pakhtunkhwa where citizens apply to provincial departments through a single digital profile.',
    domain: 'jobs.kp.gov.pk',
    url: 'https://jobs.kp.gov.pk/',
  },

  // Public Service Commissions
  {
    id: 'ppsc',
    name: 'Punjab Public Service Commission (PPSC)',
    initials: 'PPSC',
    organization: 'Government of the Punjab',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Provincial public service commission managing PMS competitive exams, written tests, and merit-based selection for Punjab government departments.',
    domain: 'ppsc.gop.pk',
    url: 'https://www.ppsc.gop.pk/',
    featuredOnHome: true,
  },
  {
    id: 'spsc',
    name: 'Sindh Public Service Commission (SPSC)',
    initials: 'SPSC',
    organization: 'Government of Sindh',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official commission overseeing Combined Competitive Examinations (CCE) and gazetted recruitment across Sindh provincial ministries.',
    domain: 'spsc.gov.pk',
    url: 'https://www.spsc.gov.pk/',
  },
  {
    id: 'kppsc',
    name: 'Khyber Pakhtunkhwa Public Service Commission (KPPSC)',
    initials: 'KPPSC',
    organization: 'Government of Khyber Pakhtunkhwa',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Provincial commission conducting PMS exams, lecturer recruitment, medical officer selections, and civil service appointments in KP.',
    domain: 'kppsc.gov.pk',
    url: 'https://www.kppsc.gov.pk/',
  },
  {
    id: 'bpsc',
    name: 'Balochistan Public Service Commission (BPSC)',
    initials: 'BPSC',
    organization: 'Government of Balochistan',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official public service commission managing provincial competitive examinations and civil service recruitment in Balochistan.',
    domain: 'bpsc.gob.pk',
    url: 'https://www.bpsc.gob.pk/',
  },
  {
    id: 'ajkpsc',
    name: 'Azad Jammu & Kashmir Public Service Commission (AJKPSC)',
    initials: 'AJKPSC',
    organization: 'Government of Azad Jammu & Kashmir',
    category: 'Public Service Commissions',
    tags: ['Public Service Commissions', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official commission publishing job advertisements, syllabi, roll number slips, and merit results for AJK government services.',
    domain: 'ajkpsc.gok.pk',
    url: 'https://www.ajkpsc.gok.pk/',
  },

  // Testing & Recruitment Services
  {
    id: 'sts-apply',
    name: 'SIBA Testing Services (STS) Portal',
    initials: 'STS',
    organization: 'Sukkur IBA University',
    category: 'Testing Services',
    tags: ['Testing Services', 'Government Recruitment'],
    description:
      'Official online application and candidate portal for SIBA Testing Services (STS) conducting transparent screening and recruitment tests.',
    domain: 'apply.sts.net.pk',
    url: 'https://apply.sts.net.pk/',
    featuredOnHome: true,
  },
  {
    id: 'sts-announcements',
    name: 'STS Official Announcements',
    initials: 'IBA',
    organization: 'Sukkur IBA University',
    category: 'Testing Services',
    tags: ['Testing Services'],
    description:
      'Official Sukkur IBA University STS page publishing verified test schedules, public recruitment notices, answer keys, and announcements.',
    domain: 'iba-suk.edu.pk',
    url: 'https://www.iba-suk.edu.pk/sts/announcements',
  },
  {
    id: 'nts',
    name: 'National Testing Service (NTS)',
    initials: 'NTS',
    organization: 'National Testing Service Pakistan',
    category: 'Testing Services',
    tags: ['Testing Services', 'Government Recruitment'],
    description:
      'National assessment organization administering NAT, GAT, and recruitment screening tests for public departments and universities across Pakistan.',
    domain: 'nts.org.pk',
    url: 'https://www.nts.org.pk/',
    featuredOnHome: true,
  },
  {
    id: 'etea',
    name: 'Educational Testing and Evaluation Agency (ETEA)',
    initials: 'ETEA',
    organization: 'Government of Khyber Pakhtunkhwa',
    category: 'Testing Services',
    tags: ['Testing Services', 'Government Recruitment', 'Regional Job Portals'],
    description:
      'Official KP testing agency conducting merit-based entry and provincial government recruitment examinations.',
    domain: 'etea.edu.pk',
    url: 'https://www.etea.edu.pk/',
  },
  {
    id: 'pts',
    name: 'Pakistan Testing Service (PTS)',
    initials: 'PTS',
    organization: 'Pakistan Testing Service',
    category: 'Testing Services',
    tags: ['Testing Services'],
    description:
      'Recruitment testing organization facilitating transparent screening tests, roll number slips, and merit lists for partner institutions.',
    domain: 'pts.org.pk',
    url: 'https://www.pts.org.pk/',
  },
  {
    id: 'ots',
    name: 'Open Testing Service (OTS)',
    initials: 'OTS',
    organization: 'Open Testing Service Pakistan',
    category: 'Testing Services',
    tags: ['Testing Services'],
    description:
      'Pakistani recruitment and assessment service managing project applications, test slips, and published merit results.',
    domain: 'ots.org.pk',
    url: 'https://www.ots.org.pk/',
  },
];
