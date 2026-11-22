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

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  category: string;
  summary: string;
  thumbnail: string;
  thumbnailAlt: string;
  focusAreas: string[];
  methodology: string[];
  tools: string[];
  scopeNote: string;
  trendMetric: ProjectTrendMetric;
}

export interface EducationItem {
  level: string;
  degree: string;
  institution: string;
  year: string;
  details: string;
}

export interface CertificationTrack {
  name: string;
  issuer: string;
  status: string;
  description: string;
}

export interface SkillItem {
  name: string;
  category: 'Offensive' | 'Network' | 'Foundations';
  context: string;
}

export interface ProcessStage {
  number: string;
  title: string;
  iconName: 'Compass' | 'Radar' | 'ShieldAlert' | 'FileText' | 'CheckCircle2';
  description: string;
}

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

export const SELECTED_PROJECTS: ProjectItem[] = [
  {
    id: 'liver-ai-data',
    number: '01',
    title: 'Clinical Biomarker Preprocessing & Feature Engineering',
    category: 'Liver Disease Identification through AI and ML',
    summary:
      'Data cleaning, missing-value imputation, outlier handling, and clinical feature scaling across liver function biomarkers to prepare reliable diagnostic training datasets.',
    thumbnail: '/src/assets/images/project_liver_ai_ml_1795330218721.jpg',
    thumbnailAlt: 'Dark obsidian and crimson neural diagnostic visualization for liver disease identification',
    focusAreas: ['Clinical Biomarker Analysis', 'Data Normalization', 'Class Imbalance Handling'],
    methodology: [
      'Cleaned patient clinical records by handling missing laboratory values and standardizing biochemical marker distributions.',
      'Analyzed feature correlations across bilirubin, liver enzymes, albumin, and protein ratios to surface key predictive indicators.',
      'Applied stratified train-test splitting and balanced sampling strategies to prevent model bias.',
    ],
    tools: ['Python', 'Pandas', 'NumPy', 'Scikit-Learn'],
    scopeNote: 'Module 01 of Liver Disease Identification through AI and ML — data foundation and clinical feature pipeline.',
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
    id: 'liver-ai-models',
    number: '02',
    title: 'Supervised ML Classification & Model Comparison',
    category: 'Liver Disease Identification through AI and ML',
    summary:
      'Comparative training and hyperparameter tuning across supervised machine learning classifiers to identify liver disease patterns with strong recall and diagnostic precision.',
    thumbnail: '/src/assets/images/project_network_security_1795325041751.jpg',
    thumbnailAlt: 'Geometric dark node network with crimson signal connections representing ML classification',
    focusAreas: ['Model Training & Tuning', 'Cross-Validation', 'Sensitivity & ROC-AUC'],
    methodology: [
      'Trained and benchmarked classification algorithms including Random Forest, Gradient Boosting, SVM, and Logistic Regression.',
      'Evaluated diagnostic performance using confusion matrices, precision-recall balance, F1-score, and ROC-AUC metrics.',
      'Prioritized minimizing false negatives so high-risk liver disease cases are reliably flagged for clinical review.',
    ],
    tools: ['Python', 'Scikit-Learn', 'Cross-Validation', 'Feature Importance'],
    scopeNote: 'Module 02 of Liver Disease Identification through AI and ML — model selection and performance validation.',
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
    id: 'liver-ai-inference',
    number: '03',
    title: 'AI Diagnostic Prediction Pipeline & Evaluation',
    category: 'Liver Disease Identification through AI and ML',
    summary:
      'End-to-end prediction workflow combining trained model inference, input validation, and clear diagnostic risk output designed with secure application principles.',
    thumbnail: '/src/assets/images/project_vuln_research_1795325041346.jpg',
    thumbnailAlt: 'Obsidian geometric prism revealing crimson analytical core for diagnostic evaluation',
    focusAreas: ['Inference Pipeline', 'Input Validation', 'Interpretable Output'],
    methodology: [
      'Packaged the preprocessing scaler and best-performing classifier into a reproducible inference pipeline.',
      'Enforced strict input boundary checks on clinical measurements before passing payloads to the prediction engine.',
      'Generated structured prediction confidence summaries to support transparent evaluation and future deployment.',
    ],
    tools: ['Python', 'Model Serialization', 'Secure Input Handling', 'Evaluation Reporting'],
    scopeNote: 'Module 03 of Liver Disease Identification through AI and ML — reproducible inference and validation workflow.',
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
    level: 'Postgraduate',
    degree: 'Master of Computer Applications (MCA)',
    institution: 'LEAD College (Autonomous)',
    year: '2026 – 2028',
    details:
      'Advancing expertise in enterprise software systems, applied machine learning, cloud infrastructure, and cybersecurity engineering.',
  },
  {
    level: 'Undergraduate',
    degree: 'Bachelor of Computer Applications (BCA)',
    institution: 'Naipunnya Institute of Management and Technology',
    year: '2023 – 2026',
    details:
      'Built a strong academic foundation in computer networks, operating systems, database management, programming, and web security.',
  },
];

export const CERTIFICATION_TRACKS: CertificationTrack[] = [
  {
    name: 'Junior Penetration Tester',
    issuer: 'Self-Paced Track',
    status: 'Learning Phase',
    description:
      'Active hands-on training in reconnaissance, service enumeration, web exploitation, and structured vulnerability reporting.',
  },
  {
    name: 'CJEPT (Certified Junior Ethical Penetration Tester)',
    issuer: 'Offenso Academy',
    status: 'Certified',
    description:
      'Practical ethical hacking credential covering network scanning, web vulnerability testing, and post-exploitation fundamentals.',
  },
  {
    name: 'Snowflake SQL',
    issuer: 'ICT Academy',
    status: 'Completed',
    description:
      'Cloud data warehousing, relational querying, schema design, and structured SQL analytics on the Snowflake platform.',
  },
  {
    name: 'DevOps Fundamentals',
    issuer: 'NeST Digital',
    status: 'Completed',
    description:
      'Foundational CI/CD pipelines, version control workflows, container basics, and collaborative delivery practices.',
  },
  {
    name: 'Secure Web Application Development: An OWASP Approach',
    issuer: 'NeST Digital',
    status: 'Completed',
    description:
      'Defensive coding standards and remediation techniques mapped directly to OWASP Top 10 web application risks.',
  },
];

export const SKILLS_DATA: SkillItem[] = [
  {
    name: 'Web Application Penetration Testing',
    category: 'Offensive',
    context: 'Manual assessment of web apps, REST endpoints, authentication flows, and business logic.',
  },
  {
    name: 'OWASP Top 10',
    category: 'Offensive',
    context: 'Systematic testing against broken access control, injection, cryptographic failures, and SSRF.',
  },
  {
    name: 'Burp Suite',
    category: 'Offensive',
    context: 'HTTP/S interception, request tampering with Repeater, Intruder payloads, and session analysis.',
  },
  {
    name: 'Nmap',
    category: 'Network',
    context: 'Host discovery, SYN/service version scanning, and NSE script enumeration.',
  },
  {
    name: 'Linux',
    category: 'Foundations',
    context: 'Command-line administration, permissions auditing, bash scripting, and hardened lab setups.',
  },
  {
    name: 'Python',
    category: 'Foundations',
    context: 'Building machine learning workflows, custom enumeration helpers, and security automation scripts.',
  },
  {
    name: 'Network Security',
    category: 'Network',
    context: 'Understanding TCP/IP fundamentals, firewall boundaries, segmentation, and service exposure.',
  },
  {
    name: 'Vulnerability Assessment',
    category: 'Offensive',
    context: 'Identifying, validating, and risk-rating misconfigurations without false-positive noise.',
  },
  {
    name: 'Wireshark',
    category: 'Network',
    context: 'Deep packet inspection, protocol troubleshooting, and credential/traffic hygiene review.',
  },
  {
    name: 'Metasploit',
    category: 'Offensive',
    context: 'Controlled module verification, post-exploitation understanding, and lab validation.',
  },
  {
    name: 'Security Reporting',
    category: 'Foundations',
    context: 'Translating technical findings into clear executive summaries, reproduction steps, and fixes.',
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
