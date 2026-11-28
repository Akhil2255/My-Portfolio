export interface ProjectTrendPoint {
  stage: string;
  value: number;
}

export interface ProjectTrendMetric {
  label: string;
  subtitle: string;
  delta: string;
  unit: string;
  points: ProjectTrendPoint[];
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
  isDefault?: boolean;
}

export const DEFAULT_CATEGORIES: string[] = [
  'AI / Machine Learning',
  'Cybersecurity',
  'Web Development',
  'Data Science',
  'App Development',
  'Other',
];

export interface ProjectItem {
  id: string;
  slug?: string;
  number: string;
  title: string;
  category: string;
  description: string;
  thumbnailUrl: string;
  thumbnailAlt: string;
  techTags: string[];
  githubUrl?: string;
  liveUrl?: string;
  isFeatured: boolean;
  displayOrder: number;
  methodology?: string[];
  scopeNote?: string;
  trendMetric?: ProjectTrendMetric;
}

export interface SocialLinkItem {
  label: string;
  url: string;
}

export interface ProfileData {
  id?: string;
  brandName: string;
  greeting: string;
  fullName: string;
  professionalTitle: string;
  tagline: string;
  shortIntro: string;
  heroDescription: string;
  aboutHeading: string;
  fullBiography: string;
  yearsOfExperience: string;
  availability: string;
  areasOfInterest: string[];
  personalHighlights: string[];
  profileImageUrl: string | null;
  profileImagePosition: string;
  profileImageZoom: number;
}

export interface ContactData {
  id?: string;
  email: string;
  city: string;
  country: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  websiteUrl: string;
  otherLinks: SocialLinkItem[];
}

export interface EducationItem {
  id: string;
  slug?: string;
  level: string;
  degree: string;
  institution: string;
  courseSpecialization?: string;
  startYear: string;
  endYear?: string;
  isCurrent: boolean;
  year: string;
  gradeCgpa?: string;
  details: string;
  location?: string;
  institutionLogoUrl?: string;
  displayOrder: number;
  isEnabled: boolean;
}

export interface CertificationTrack {
  id: string;
  slug?: string;
  name: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  certificateFileUrl?: string;
  status: string;
  description: string;
  displayOrder: number;
  isEnabled: boolean;
}

export interface SkillCategoryItem {
  id: string;
  name: string;
  slug: string;
  displayOrder: number;
}

export interface SkillItem {
  id: string;
  slug?: string;
  name: string;
  categoryId?: string | null;
  category: string;
  proficiencyLevel?: string;
  iconUrl?: string;
  context: string;
  displayOrder: number;
  isEnabled: boolean;
}

export interface ProcessStage {
  number: string;
  title: string;
  iconName: 'Compass' | 'Radar' | 'ShieldAlert' | 'FileText' | 'CheckCircle2';
  description: string;
}

export const FALLBACK_CYBER_ILLUSTRATION =
  '/src/assets/images/hero_cyber_shield_1795325041033.jpg';

export const DEFAULT_PORTRAIT_IMAGE =
  '/src/assets/images/akhil_hero_portrait_1795335951148.jpg';

export const PROFILE = {
  brandName: 'AKHIL FRANCIS',
  greeting: "Hello, I'm",
  fullName: 'AKHIL FRANCIS',
  role: 'PENETRATION TESTER & SECURITY ENTHUSIAST',
  intro:
    "I explore systems from an attacker's perspective to uncover weaknesses and help make digital experiences safer. Curious by nature, ethical by practice, and always learning.",
  availability: 'Open to internships, entry-level security roles & lab collaborations',
  location: 'Kerala, India',
  email: 'akhilfrancis2255@gmail.com',
  github: 'https://github.com/Akhil2255',
  linkedin: 'https://www.linkedin.com/in/akhilfrancis2255/',
  heroStats: [
    { value: '05', label: 'Certifications & Tracks' },
    { value: '05', label: 'Methodology Stages' },
    { value: '11', label: 'Technical Proficiencies' },
  ],
};

export const DEFAULT_CMS_PROFILE: ProfileData = {
  brandName: PROFILE.brandName,
  greeting: PROFILE.greeting,
  fullName: PROFILE.fullName,
  professionalTitle: PROFILE.role,
  tagline: 'Curious by nature, ethical by practice, and always learning.',
  shortIntro: PROFILE.intro,
  heroDescription:
    'Focused on offensive web security, vulnerability research, and practical AI/ML engineering.',
  aboutHeading: 'About Me',
  fullBiography:
    'I am an MCA student and aspiring penetration tester focused on understanding how modern web applications, networks, and AI-driven workflows behave under adversarial conditions. My approach pairs hands-on offensive assessment with structured engineering remediation.',
  yearsOfExperience: '2+ Years Labs & Projects',
  availability: PROFILE.availability,
  areasOfInterest: [
    'Web Application Security',
    'Penetration Testing',
    'OWASP Top 10',
    'Applied Machine Learning',
  ],
  personalHighlights: [
    'Certified Junior Ethical Penetration Tester (CJEPT)',
    'OWASP Secure Web Development',
    'Hands-on Burp Suite & Nmap Assessments',
  ],
  profileImageUrl: DEFAULT_PORTRAIT_IMAGE,
  profileImagePosition: '50% 18%',
  profileImageZoom: 1,
};

export const DEFAULT_CMS_CONTACT: ContactData = {
  email: PROFILE.email,
  city: 'Kerala',
  country: 'India',
  phone: '',
  linkedinUrl: PROFILE.linkedin,
  githubUrl: PROFILE.github,
  websiteUrl: '',
  otherLinks: [],
};

export const SELECTED_PROJECTS: ProjectItem[] = [
  {
    id: 'liver-disease-prediction',
    slug: 'liver-disease-prediction',
    number: '01',
    title: 'Liver Disease Prediction',
    category: 'AI / Machine Learning',
    description:
      'Machine learning diagnostic system predicting liver disease risk from clinical biomarkers with balanced preprocessing and high-recall classification.',
    thumbnailUrl: '/src/assets/images/project_liver_ai_ml_1795330218721.jpg',
    thumbnailAlt: 'Dark obsidian and crimson neural diagnostic visualization for Liver Disease Prediction',
    techTags: ['Python', 'Pandas', 'NumPy', 'Scikit-Learn'],
    githubUrl: 'https://github.com/Akhil2255',
    isFeatured: true,
    displayOrder: 1,
    methodology: [
      'Cleaned patient clinical records by handling missing laboratory values and standardizing biochemical marker distributions.',
      'Analyzed feature correlations across bilirubin, liver enzymes, albumin, and protein ratios to surface key predictive indicators.',
      'Applied stratified train-test splitting and balanced sampling strategies to prevent model bias.',
    ],
    scopeNote: 'Core diagnostic classification workflow built on clinical liver function biomarkers.',
    trendMetric: {
      label: 'Projected Risk Reduction',
      subtitle: 'Potential Data & Bias Risk',
      delta: '-62%',
      unit: 'Risk Index',
      points: [
        { stage: 'Raw', value: 92 },
        { stage: 'Impute', value: 74 },
        { stage: 'Scale', value: 56 },
        { stage: 'Split', value: 41 },
        { stage: 'Ready', value: 35 },
      ],
    },
  },
  {
    id: 'supervised-ml-classification-comparison',
    slug: 'supervised-ml-classification-comparison',
    number: '02',
    title: 'Supervised ML Classification & Model Comparison',
    category: 'Data Science',
    description:
      'Comparative benchmarking across Random Forest, Gradient Boosting, SVM, and Logistic Regression evaluated via ROC-AUC and F1-score.',
    thumbnailUrl: '/src/assets/images/project_network_security_1795325041751.jpg',
    thumbnailAlt: 'Geometric dark node network with crimson signal connections representing ML classification',
    techTags: ['Python', 'Scikit-Learn', 'Cross-Validation', 'ROC-AUC'],
    githubUrl: 'https://github.com/Akhil2255',
    isFeatured: false,
    displayOrder: 2,
    methodology: [
      'Trained and benchmarked classification algorithms including Random Forest, Gradient Boosting, SVM, and Logistic Regression.',
      'Evaluated diagnostic performance using confusion matrices, precision-recall balance, F1-score, and ROC-AUC metrics.',
      'Prioritized minimizing false negatives so high-risk liver disease cases are reliably flagged for clinical review.',
    ],
    scopeNote: 'Model selection and performance benchmarking across clinical classification baselines.',
    trendMetric: {
      label: 'Vulnerability Trend',
      subtitle: 'Potential False-Negative Risk',
      delta: '-58%',
      unit: 'Error Index',
      points: [
        { stage: 'Base', value: 86 },
        { stage: 'RF', value: 63 },
        { stage: 'SVM', value: 55 },
        { stage: 'GB', value: 44 },
        { stage: 'Tuned', value: 36 },
      ],
    },
  },
  {
    id: 'ai-diagnostic-prediction-pipeline',
    slug: 'ai-diagnostic-prediction-pipeline',
    number: '03',
    title: 'AI Diagnostic Prediction Pipeline & Evaluation',
    category: 'AI / Machine Learning',
    description:
      'Reproducible inference workflow pairing serialized clinical scalers with strict input boundary validation and structured confidence reporting.',
    thumbnailUrl: '/src/assets/images/project_vuln_research_1795325041346.jpg',
    thumbnailAlt: 'Obsidian geometric prism revealing crimson analytical core for diagnostic evaluation',
    techTags: ['Python', 'Model Serialization', 'Input Validation', 'Reporting'],
    githubUrl: 'https://github.com/Akhil2255',
    isFeatured: false,
    displayOrder: 3,
    methodology: [
      'Packaged the preprocessing scaler and best-performing classifier into a reproducible inference pipeline.',
      'Enforced strict input boundary checks on clinical measurements before passing payloads to the prediction engine.',
      'Generated structured prediction confidence summaries to support transparent evaluation and future deployment.',
    ],
    scopeNote: 'Reproducible inference and validation workflow built with secure application principles.',
    trendMetric: {
      label: 'Risk Reduction',
      subtitle: 'Potential Input Exposure Trend',
      delta: '-74%',
      unit: 'Exposure',
      points: [
        { stage: 'Open', value: 88 },
        { stage: 'Type', value: 66 },
        { stage: 'Bound', value: 48 },
        { stage: 'Sanit', value: 31 },
        { stage: 'Audit', value: 23 },
      ],
    },
  },
];

export const EDUCATION_DATA: EducationItem[] = [
  {
    id: 'default-edu-mca',
    slug: 'mca-lead-college',
    level: 'Postgraduate',
    degree: 'Master of Computer Applications (MCA)',
    institution: 'LEAD College (Autonomous)',
    courseSpecialization: 'Enterprise Software, Cloud & Cybersecurity',
    startYear: '2026',
    endYear: '2028',
    isCurrent: true,
    year: '2026 – Present',
    details:
      'Advancing expertise in enterprise software systems, applied machine learning, cloud infrastructure, and cybersecurity engineering.',
    location: 'Kerala, India',
    displayOrder: 1,
    isEnabled: true,
  },
  {
    id: 'default-edu-bca',
    slug: 'bca-naipunnya',
    level: 'Undergraduate',
    degree: 'Bachelor of Computer Applications (BCA)',
    institution: 'Naipunnya Institute of Management and Technology',
    courseSpecialization: 'Computer Applications & Web Security',
    startYear: '2023',
    endYear: '2026',
    isCurrent: false,
    year: '2023 – 2026',
    details:
      'Built a strong academic foundation in computer networks, operating systems, database management, programming, and web security.',
    location: 'Kerala, India',
    displayOrder: 2,
    isEnabled: true,
  },
];

export const CERTIFICATION_TRACKS: CertificationTrack[] = [
  {
    id: 'default-cert-jpt',
    slug: 'junior-penetration-tester',
    name: 'Junior Penetration Tester',
    issuer: 'Self-Paced Track',
    issueDate: '2026',
    status: 'Learning Phase',
    description:
      'Active hands-on training in reconnaissance, service enumeration, web exploitation, and structured vulnerability reporting.',
    displayOrder: 1,
    isEnabled: true,
  },
  {
    id: 'default-cert-cjept',
    slug: 'cjept-offenso',
    name: 'CJEPT (Certified Junior Ethical Penetration Tester)',
    issuer: 'Offenso Academy',
    issueDate: '2025',
    status: 'Certified',
    description:
      'Practical ethical hacking credential covering network scanning, web vulnerability testing, and post-exploitation fundamentals.',
    displayOrder: 2,
    isEnabled: true,
  },
  {
    id: 'default-cert-snowflake',
    slug: 'snowflake-sql',
    name: 'Snowflake SQL',
    issuer: 'ICT Academy',
    issueDate: '2025',
    status: 'Completed',
    description:
      'Cloud data warehousing, relational querying, schema design, and structured SQL analytics on the Snowflake platform.',
    displayOrder: 3,
    isEnabled: true,
  },
  {
    id: 'default-cert-devops',
    slug: 'devops-fundamentals',
    name: 'DevOps Fundamentals',
    issuer: 'NeST Digital',
    issueDate: '2025',
    status: 'Completed',
    description:
      'Foundational CI/CD pipelines, version control workflows, container basics, and collaborative delivery practices.',
    displayOrder: 4,
    isEnabled: true,
  },
  {
    id: 'default-cert-owasp',
    slug: 'secure-web-owasp',
    name: 'Secure Web Application Development: An OWASP Approach',
    issuer: 'NeST Digital',
    issueDate: '2025',
    status: 'Completed',
    description:
      'Defensive coding standards and remediation techniques mapped directly to OWASP Top 10 web application risks.',
    displayOrder: 5,
    isEnabled: true,
  },
];

export const DEFAULT_SKILL_CATEGORIES: SkillCategoryItem[] = [
  { id: 'default-sc-pentest', name: 'Penetration Testing', slug: 'penetration-testing', displayOrder: 1 },
  { id: 'default-sc-network', name: 'Networking', slug: 'networking', displayOrder: 2 },
  { id: 'default-sc-prog', name: 'Programming Languages', slug: 'programming-languages', displayOrder: 3 },
  { id: 'default-sc-cyber', name: 'Cybersecurity', slug: 'cybersecurity', displayOrder: 4 },
  { id: 'default-sc-aiml', name: 'AI & Machine Learning', slug: 'ai-machine-learning', displayOrder: 5 },
  { id: 'default-sc-tools', name: 'Frameworks & Tools', slug: 'frameworks-tools', displayOrder: 6 },
  { id: 'default-sc-db', name: 'Databases', slug: 'databases', displayOrder: 7 },
  { id: 'default-sc-cloud', name: 'Cloud & DevOps', slug: 'cloud-devops', displayOrder: 8 },
  { id: 'default-sc-other', name: 'Other', slug: 'other', displayOrder: 9 },
];

export const SKILLS_DATA: SkillItem[] = [
  {
    id: 'default-skill-webapp',
    slug: 'web-app-pentesting',
    name: 'Web Application Penetration Testing',
    category: 'Penetration Testing',
    proficiencyLevel: 'Intermediate',
    context: 'Manual assessment of web apps, REST endpoints, authentication flows, and business logic.',
    displayOrder: 1,
    isEnabled: true,
  },
  {
    id: 'default-skill-owasp',
    slug: 'owasp-top-10',
    name: 'OWASP Top 10',
    category: 'Cybersecurity',
    proficiencyLevel: 'Intermediate',
    context: 'Systematic testing against broken access control, injection, cryptographic failures, and SSRF.',
    displayOrder: 2,
    isEnabled: true,
  },
  {
    id: 'default-skill-burp',
    slug: 'burp-suite',
    name: 'Burp Suite',
    category: 'Frameworks & Tools',
    proficiencyLevel: 'Intermediate',
    context: 'HTTP/S interception, request tampering with Repeater, Intruder payloads, and session analysis.',
    displayOrder: 3,
    isEnabled: true,
  },
  {
    id: 'default-skill-nmap',
    slug: 'nmap',
    name: 'Nmap',
    category: 'Networking',
    proficiencyLevel: 'Intermediate',
    context: 'Host discovery, SYN/service version scanning, and NSE script enumeration.',
    displayOrder: 4,
    isEnabled: true,
  },
  {
    id: 'default-skill-linux',
    slug: 'linux',
    name: 'Linux',
    category: 'Frameworks & Tools',
    proficiencyLevel: 'Intermediate',
    context: 'Command-line administration, permissions auditing, bash scripting, and hardened lab setups.',
    displayOrder: 5,
    isEnabled: true,
  },
  {
    id: 'default-skill-python',
    slug: 'python',
    name: 'Python',
    category: 'Programming Languages',
    proficiencyLevel: 'Intermediate',
    context: 'Building machine learning workflows, custom enumeration helpers, and security automation scripts.',
    displayOrder: 6,
    isEnabled: true,
  },
  {
    id: 'default-skill-netsec',
    slug: 'network-security',
    name: 'Network Security',
    category: 'Networking',
    proficiencyLevel: 'Intermediate',
    context: 'Understanding TCP/IP fundamentals, firewall boundaries, segmentation, and service exposure.',
    displayOrder: 7,
    isEnabled: true,
  },
  {
    id: 'default-skill-vuln',
    slug: 'vulnerability-assessment',
    name: 'Vulnerability Assessment',
    category: 'Penetration Testing',
    proficiencyLevel: 'Intermediate',
    context: 'Identifying, validating, and risk-rating misconfigurations without false-positive noise.',
    displayOrder: 8,
    isEnabled: true,
  },
  {
    id: 'default-skill-wireshark',
    slug: 'wireshark',
    name: 'Wireshark',
    category: 'Networking',
    proficiencyLevel: 'Intermediate',
    context: 'Deep packet inspection, protocol troubleshooting, and credential/traffic hygiene review.',
    displayOrder: 9,
    isEnabled: true,
  },
  {
    id: 'default-skill-metasploit',
    slug: 'metasploit',
    name: 'Metasploit',
    category: 'Penetration Testing',
    proficiencyLevel: 'Foundational',
    context: 'Controlled module verification, post-exploitation understanding, and lab validation.',
    displayOrder: 10,
    isEnabled: true,
  },
  {
    id: 'default-skill-reporting',
    slug: 'security-reporting',
    name: 'Security Reporting',
    category: 'Cybersecurity',
    proficiencyLevel: 'Intermediate',
    context: 'Translating technical findings into clear executive summaries, reproduction steps, and fixes.',
    displayOrder: 11,
    isEnabled: true,
  },
];

export const WORK_PROCESS: ProcessStage[] = [
  {
    number: '01',
    title: 'DISCOVER',
    iconName: 'Compass',
    description:
      'Define target boundaries, map exposed digital assets, and understand business logic before touching a single payload.',
  },
  {
    number: '02',
    title: 'ENUMERATE',
    iconName: 'Radar',
    description:
      'Identify open ports, active services, application endpoints, technology stacks, and subtle attack surface entry points.',
  },
  {
    number: '03',
    title: 'ASSESS',
    iconName: 'ShieldAlert',
    description:
      'Test authentication, authorization, input handling, and configuration weaknesses manually with precision and ethical restraint.',
  },
  {
    number: '04',
    title: 'REPORT',
    iconName: 'FileText',
    description:
      'Document every verified issue with clear severity context, reproducible evidence, and actionable remediation steps.',
  },
  {
    number: '05',
    title: 'DELIVER',
    iconName: 'CheckCircle2',
    description:
      'Walk stakeholders or developers through findings clearly and support re-testing to confirm resilient fixes.',
  },
];

export const QUOTE_DATA = {
  quote: 'Good security is not just how it looks, but how it works.',
  signature: 'Akhil',
};
