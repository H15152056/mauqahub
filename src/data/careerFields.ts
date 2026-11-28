export interface CareerField {
  slug: string;
  name: string;
  shortDescription: string;
  image: string;
  subcategories: string[];
  aliases: string[];
  seoTitle: string;
  seoDescription: string;
}

export const CAREER_FIELDS: CareerField[] = [
  {
    slug: 'medical-healthcare',
    name: 'Medical & Healthcare',
    shortDescription:
      'Doctors, nurses, pharmacists, laboratory & radiology technicians, physiotherapists, hospital admin, and public health.',
    image: '/src/assets/images/thumb_healthcare_medical_1795795254635.jpg',
    subcategories: [
      'Doctor',
      'Nursing',
      'Medical Officer',
      'Pharmacy',
      'Laboratory',
      'Radiology',
      'Physiotherapy',
      'Healthcare Assistant',
      'Hospital Administration',
      'Public Health',
    ],
    aliases: ['Medical & Healthcare', 'Healthcare', 'Medical', 'Public Health'],
    seoTitle: 'Medical & Healthcare Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Explore verified medical and healthcare jobs, clinical internships, and public health scholarships for doctors, nurses, pharmacists, and allied health professionals.',
  },
  {
    slug: 'engineering',
    name: 'Engineering',
    shortDescription:
      'Civil, electrical, mechanical, software, chemical, petroleum, environmental, electronics, and industrial engineering.',
    image: '/src/assets/images/field_engineering_civil_1795795723247.jpg',
    subcategories: [
      'Civil',
      'Electrical',
      'Mechanical',
      'Software',
      'Chemical',
      'Petroleum',
      'Environmental',
      'Electronics',
      'Industrial',
    ],
    aliases: ['Engineering'],
    seoTitle: 'Engineering Jobs, Internships & Scholarships Worldwide – MauqaHub',
    seoDescription:
      'Find civil, mechanical, electrical, chemical, petroleum, and industrial engineering jobs, internships, and fully funded scholarships worldwide.',
  },
  {
    slug: 'information-technology',
    name: 'Information Technology',
    shortDescription:
      'Software & web development, IT support, networking, cybersecurity, data analysis, AI, cloud computing, and databases.',
    image: '/src/assets/images/thumb_software_remote_1795795251234.jpg',
    subcategories: [
      'Software Development',
      'Web Development',
      'IT Support',
      'Networking',
      'Cybersecurity',
      'Data Analysis',
      'Artificial Intelligence',
      'Cloud Computing',
      'Database Administration',
    ],
    aliases: ['Information Technology', 'IT & Software', 'IT', 'Software'],
    seoTitle: 'Information Technology & Software Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Browse verified software developer, cybersecurity, cloud, AI, data analyst, and IT support jobs, internships, and tech scholarships globally.',
  },
  {
    slug: 'education',
    name: 'Education & Teaching',
    shortDescription:
      'Teachers, lecturers, professors, research assistants, school administration, education management, and online teaching.',
    image: '/src/assets/images/thumb_scholarship_campus_1795795253358.jpg',
    subcategories: [
      'Teachers',
      'Lecturers',
      'Professors',
      'Research Assistants',
      'School Administration',
      'Education Management',
      'Online Teaching',
    ],
    aliases: ['Education & Teaching', 'Education', 'Teaching'],
    seoTitle: 'Education & Teaching Jobs, Fellowships & Scholarships – MauqaHub',
    seoDescription:
      'Discover teaching jobs, university lecturer roles, academic fellowships, and international education scholarships from verified institutions.',
  },
  {
    slug: 'business-finance',
    name: 'Business & Finance',
    shortDescription:
      'Accounting, finance, banking, human resources, marketing, sales, business administration, management, and customer service.',
    image: '/src/assets/images/thumb_business_education_1795795255238.jpg',
    subcategories: [
      'Accounting',
      'Finance',
      'Banking',
      'Human Resources',
      'Marketing',
      'Sales',
      'Business Administration',
      'Management',
      'Customer Service',
    ],
    aliases: ['Business & Finance', 'Customer Support', 'Finance', 'Business'],
    seoTitle: 'Business & Finance Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Explore accounting, finance, banking, HR, marketing, management, and customer support opportunities worldwide on MauqaHub.',
  },
  {
    slug: 'government',
    name: 'Government Jobs',
    shortDescription:
      'Federal and provincial government jobs, public sector organizations, public safety, civil administration, and state research.',
    image: '/src/assets/images/field_government_public_1795795723728.jpg',
    subcategories: [
      'Federal Government',
      'Provincial Government',
      'Public Sector Organizations',
      'Police & Public Safety',
      'Government Administration',
      'Public Research Organizations',
    ],
    aliases: ['Government Jobs', 'Government', 'Public Sector'],
    seoTitle: 'Government & Public Sector Jobs Worldwide – MauqaHub',
    seoDescription:
      'Find official federal, provincial, civil service, and public-sector research job portals and verified openings.',
  },
  {
    slug: 'science-research',
    name: 'Science & Research',
    shortDescription:
      'Marine science, environmental science, biology, chemistry, physics, biotech, oceanography, aquaculture, GIS, and research.',
    image: '/src/assets/images/thumb_marine_science_1795795254319.jpg',
    subcategories: [
      'Marine Science',
      'Environmental Science',
      'Biology',
      'Chemistry',
      'Physics',
      'Biotechnology',
      'Oceanography',
      'Aquaculture',
      'GIS & Remote Sensing',
      'Research Scientist',
    ],
    aliases: [
      'Science & Research',
      'Marine Science',
      'Environmental Science',
      'Aquaculture',
      'Research',
    ],
    seoTitle: 'Science, Marine & Research Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Explore marine science, oceanography, aquaculture, environmental science, biology, physics, and funded research opportunities globally.',
  },
  {
    slug: 'solar-electrical',
    name: 'Solar & Electrical',
    shortDescription:
      'Solar technicians, solar engineers, electricians, electrical technicians, solar installation, renewable energy, and maintenance.',
    image: '/src/assets/images/thumb_engineering_solar_1795795253555.jpg',
    subcategories: [
      'Solar Technician',
      'Solar Engineer',
      'Electrician',
      'Electrical Technician',
      'Solar Installation',
      'Renewable Energy',
      'Electrical Maintenance',
    ],
    aliases: ['Solar & Electrical', 'Renewable Energy', 'Solar'],
    seoTitle: 'Solar, Electrical & Renewable Energy Opportunities – MauqaHub',
    seoDescription:
      'Find solar engineering, electrical technician, clean energy installation, and renewable energy jobs and scholarships worldwide.',
  },
  {
    slug: 'construction-architecture',
    name: 'Construction & Architecture',
    shortDescription:
      'Civil construction, architecture, quantity surveying, site engineering, project management, and building design.',
    image: '/src/assets/images/field_construction_arch_1795795723658.jpg',
    subcategories: [
      'Civil Construction',
      'Architecture',
      'Quantity Surveying',
      'Site Engineering',
      'Project Management',
      'Building Design',
    ],
    aliases: ['Construction & Architecture', 'Architecture', 'Construction'],
    seoTitle: 'Construction & Architecture Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Discover architecture, civil construction, quantity surveying, site engineering, and urban project management opportunities.',
  },
  {
    slug: 'media-creative',
    name: 'Media & Creative',
    shortDescription:
      'Graphic design, video editing, photography, content writing, digital marketing, and social media management.',
    image: '/src/assets/images/field_media_creative_1795795724804.jpg',
    subcategories: [
      'Graphic Design',
      'Video Editing',
      'Photography',
      'Content Writing',
      'Digital Marketing',
      'Social Media Management',
    ],
    aliases: ['Media & Creative', 'Media', 'Creative'],
    seoTitle: 'Media, Design & Creative Opportunities Worldwide – MauqaHub',
    seoDescription:
      'Explore verified graphic design, journalism, photography, video editing, content writing, and digital media careers globally.',
  },
  {
    slug: 'administration-office',
    name: 'Administration & Office',
    shortDescription:
      'Office assistants, data entry, receptionists, administrative assistants, documentation, and office management.',
    image: '/src/assets/images/field_admin_office_1795795724547.jpg',
    subcategories: [
      'Office Assistant',
      'Data Entry',
      'Receptionist',
      'Administrative Assistant',
      'Documentation',
      'Office Management',
    ],
    aliases: ['Administration & Office', 'Administration', 'Data Entry & Admin'],
    seoTitle: 'Administration & Office Support Jobs & Internships – MauqaHub',
    seoDescription:
      'Browse administrative assistant, office management, data entry, and organizational operations opportunities worldwide.',
  },
  {
    slug: 'hospitality-tourism',
    name: 'Hospitality & Tourism',
    shortDescription:
      'Hotel management, tourism operations, restaurant management, culinary arts & chef roles, and guest hospitality.',
    image: '/src/assets/images/field_hospitality_tourism_1795795724581.jpg',
    subcategories: [
      'Hotel Management',
      'Tourism',
      'Restaurant Management',
      'Chef',
      'Customer Hospitality',
    ],
    aliases: ['Hospitality & Tourism', 'Hospitality', 'Tourism'],
    seoTitle: 'Hospitality & Tourism Jobs, Internships & Scholarships – MauqaHub',
    seoDescription:
      'Find international hotel management, culinary, tourism, and guest hospitality jobs and training programmes.',
  },
];

export function getFieldBySlug(slug: string | undefined): CareerField | undefined {
  if (!slug) return undefined;
  const normalized = slug.trim().toLowerCase();
  return CAREER_FIELDS.find((field) => field.slug === normalized);
}

export function resolveFieldForCategory(category: string | undefined): CareerField | undefined {
  if (!category) return undefined;
  const normalized = category.trim().toLowerCase();
  return CAREER_FIELDS.find(
    (field) =>
      field.name.toLowerCase() === normalized ||
      field.slug === normalized ||
      field.aliases.some((alias) => alias.toLowerCase() === normalized)
  );
}
