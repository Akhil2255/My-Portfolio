import {
  CERTIFICATION_TRACKS,
  DEFAULT_CMS_CONTACT,
  DEFAULT_CMS_PROFILE,
  DEFAULT_SKILL_CATEGORIES,
  EDUCATION_DATA,
  SKILLS_DATA,
  type CertificationTrack,
  type ContactData,
  type EducationItem,
  type ProfileData,
  type SkillCategoryItem,
  type SkillItem,
  type SocialLinkItem,
} from '../data/portfolioData';
import {
  isUuid,
  isValidHttpUrl,
  normalizeOptionalHttpUrl,
  sanitizeThumbnailUrl,
  slugify,
} from './portfolioService';
import { isSupabaseConfigured, supabase } from './supabase';

export const PROFILE_IMAGES_BUCKET = 'profile-images';
export const CERTIFICATES_BUCKET = 'certificates';

const PROFILE_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const CERTIFICATE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_CERT_BYTES = 10 * 1024 * 1024; // 10 MB

export interface CmsTableStatus {
  profile: boolean;
  education: boolean;
  skillCategories: boolean;
  skills: boolean;
  certifications: boolean;
  contact: boolean;
}

export interface CmsBundle {
  profile: ProfileData;
  education: EducationItem[];
  skillCategories: SkillCategoryItem[];
  skills: SkillItem[];
  certifications: CertificationTrack[];
  contact: ContactData;
  tableStatus: CmsTableStatus;
}

// --- Database Row Shapes ---

interface ProfileRow {
  id: string;
  singleton_key: string;
  brand_name: string;
  greeting: string;
  full_name: string;
  professional_title: string;
  tagline: string;
  short_intro: string;
  hero_description: string;
  about_heading: string;
  full_biography: string;
  years_of_experience: string | null;
  availability: string;
  areas_of_interest: string[] | null;
  personal_highlights: string[] | null;
  profile_image_url: string | null;
  profile_image_position: string | null;
  profile_image_zoom: number | null;
}

interface EducationRow {
  id: string;
  slug: string | null;
  level: string;
  institution_name: string;
  degree: string;
  course_specialization: string | null;
  start_year: string;
  end_year: string | null;
  is_current: boolean;
  grade_cgpa: string | null;
  description: string;
  location: string | null;
  institution_logo_url: string | null;
  display_order: number;
  is_enabled: boolean;
}

interface SkillCategoryRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
}

interface SkillRow {
  id: string;
  slug: string | null;
  name: string;
  category_id: string | null;
  category_name: string;
  proficiency_level: string | null;
  icon_url: string | null;
  description: string;
  display_order: number;
  is_enabled: boolean;
}

interface CertificationRow {
  id: string;
  slug: string | null;
  name: string;
  issuing_organization: string;
  issue_date: string;
  expiration_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
  certificate_file_url: string | null;
  status_badge: string;
  description: string;
  display_order: number;
  is_enabled: boolean;
}

interface ContactRow {
  id: string;
  singleton_key: string;
  email: string;
  city: string;
  country: string;
  phone: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  other_links: SocialLinkItem[] | null;
}

// --- Input Models ---

export interface EducationInput {
  level: string;
  institutionName: string;
  degree: string;
  courseSpecialization?: string;
  startYear: string;
  endYear?: string;
  isCurrent: boolean;
  gradeCgpa?: string;
  description: string;
  location?: string;
  institutionLogoUrl?: string;
  displayOrder: number;
  isEnabled: boolean;
}

export interface SkillInput {
  name: string;
  categoryId?: string | null;
  categoryName: string;
  proficiencyLevel?: string;
  iconUrl?: string;
  description: string;
  displayOrder: number;
  isEnabled: boolean;
}

export interface CertificationInput {
  name: string;
  issuingOrganization: string;
  issueDate: string;
  expirationDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  certificateFileUrl?: string;
  statusBadge: string;
  description: string;
  displayOrder: number;
  isEnabled: boolean;
}

// --- Validators & Mappers ---

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

function formatYearRange(startYear: string, endYear: string | null, isCurrent: boolean): string {
  const start = startYear.trim();
  if (isCurrent) return start ? `${start} – Present` : 'Present';
  const end = (endYear ?? '').trim();
  if (start && end) return `${start} – ${end}`;
  return start || end || '';
}

function resolveMimeType(file: File, allowed: Set<string>): string {
  const raw = file.type.trim().toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (allowed.has(raw)) return raw;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    pdf: 'application/pdf',
  };
  return map[ext] ?? raw;
}

function mapProfileRow(row: ProfileRow): ProfileData {
  return {
    id: row.id,
    brandName: row.brand_name || DEFAULT_CMS_PROFILE.brandName,
    greeting: row.greeting || DEFAULT_CMS_PROFILE.greeting,
    fullName: row.full_name || DEFAULT_CMS_PROFILE.fullName,
    professionalTitle: row.professional_title || DEFAULT_CMS_PROFILE.professionalTitle,
    tagline: row.tagline ?? '',
    shortIntro: row.short_intro ?? '',
    heroDescription: row.hero_description ?? '',
    aboutHeading: row.about_heading || 'About Me',
    fullBiography: row.full_biography ?? '',
    yearsOfExperience: row.years_of_experience ?? '',
    availability: row.availability ?? '',
    areasOfInterest: Array.isArray(row.areas_of_interest) ? row.areas_of_interest : [],
    personalHighlights: Array.isArray(row.personal_highlights) ? row.personal_highlights : [],
    profileImageUrl: row.profile_image_url ?? null,
    profileImagePosition: row.profile_image_position || '50% 18%',
    profileImageZoom:
      typeof row.profile_image_zoom === 'number' && Number.isFinite(row.profile_image_zoom)
        ? Number(row.profile_image_zoom)
        : 1,
  };
}

function mapEducationRow(row: EducationRow): EducationItem {
  return {
    id: String(row.id).trim(),
    slug: row.slug ?? undefined,
    level: row.level || 'Degree',
    institution: row.institution_name,
    degree: row.degree,
    courseSpecialization: row.course_specialization ?? undefined,
    startYear: row.start_year,
    endYear: row.end_year ?? undefined,
    isCurrent: Boolean(row.is_current),
    year: formatYearRange(row.start_year, row.end_year, row.is_current),
    gradeCgpa: row.grade_cgpa ?? undefined,
    details: row.description ?? '',
    location: row.location ?? undefined,
    institutionLogoUrl: row.institution_logo_url ?? undefined,
    displayOrder: row.display_order ?? 0,
    isEnabled: Boolean(row.is_enabled),
  };
}

function mapSkillCategoryRow(row: SkillCategoryRow): SkillCategoryItem {
  return {
    id: String(row.id).trim(),
    name: row.name,
    slug: row.slug,
    displayOrder: row.display_order ?? 0,
  };
}

function mapSkillRow(row: SkillRow): SkillItem {
  return {
    id: String(row.id).trim(),
    slug: row.slug ?? undefined,
    name: row.name,
    categoryId: row.category_id,
    category: row.category_name || 'Other',
    proficiencyLevel: row.proficiency_level ?? undefined,
    iconUrl: row.icon_url ?? undefined,
    context: row.description ?? '',
    displayOrder: row.display_order ?? 0,
    isEnabled: Boolean(row.is_enabled),
  };
}

function mapCertificationRow(row: CertificationRow): CertificationTrack {
  return {
    id: String(row.id).trim(),
    slug: row.slug ?? undefined,
    name: row.name,
    issuer: row.issuing_organization,
    issueDate: row.issue_date ?? '',
    expirationDate: row.expiration_date ?? undefined,
    credentialId: row.credential_id ?? undefined,
    credentialUrl: row.credential_url ?? undefined,
    certificateFileUrl: row.certificate_file_url ?? undefined,
    status: row.status_badge || 'Certified',
    description: row.description ?? '',
    displayOrder: row.display_order ?? 0,
    isEnabled: Boolean(row.is_enabled),
  };
}

function mapContactRow(row: ContactRow): ContactData {
  const rawLinks = Array.isArray(row.other_links) ? row.other_links : [];
  const safeLinks = rawLinks.filter(
    (item): item is SocialLinkItem =>
      Boolean(item && typeof item.label === 'string' && typeof item.url === 'string' && item.label.trim() && item.url.trim())
  );

  return {
    id: String(row.id).trim(),
    email: row.email || DEFAULT_CMS_CONTACT.email,
    city: row.city ?? '',
    country: row.country ?? '',
    phone: row.phone ?? '',
    linkedinUrl: row.linkedin_url ?? '',
    githubUrl: row.github_url ?? '',
    websiteUrl: row.website_url ?? '',
    otherLinks: safeLinks,
  };
}

// --- Fetch All CMS Data (resilient per-table fallback) ---

export async function fetchAllCmsData(): Promise<CmsBundle> {
  const fallback: CmsBundle = {
    profile: DEFAULT_CMS_PROFILE,
    education: EDUCATION_DATA,
    skillCategories: DEFAULT_SKILL_CATEGORIES,
    skills: SKILLS_DATA,
    certifications: CERTIFICATION_TRACKS,
    contact: DEFAULT_CMS_CONTACT,
    tableStatus: {
      profile: false,
      education: false,
      skillCategories: false,
      skills: false,
      certifications: false,
      contact: false,
    },
  };

  if (!isSupabaseConfigured || !supabase) {
    return fallback;
  }

  const [profileRes, eduRes, skillCatsRes, skillsRes, certsRes, contactRes] =
    await Promise.all([
      supabase
        .from('portfolio_profile')
        .select('*')
        .eq('singleton_key', 'primary')
        .limit(1),
      supabase
        .from('education')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('skill_categories')
        .select('*')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true }),
      supabase
        .from('skills')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('certifications')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('portfolio_contact')
        .select('*')
        .eq('singleton_key', 'primary')
        .limit(1),
    ]);

  const profileOk = !profileRes.error;
  const eduOk = !eduRes.error;
  const skillCatsOk = !skillCatsRes.error;
  const skillsOk = !skillsRes.error;
  const certsOk = !certsRes.error;
  const contactOk = !contactRes.error;

  const profileRow = profileOk
    ? ((profileRes.data ?? [])[0] as ProfileRow | undefined)
    : undefined;
  const contactRow = contactOk
    ? ((contactRes.data ?? [])[0] as ContactRow | undefined)
    : undefined;

  const eduRows = eduOk ? ((eduRes.data ?? []) as EducationRow[]) : [];
  const skillCatRows = skillCatsOk ? ((skillCatsRes.data ?? []) as SkillCategoryRow[]) : [];
  const skillRows = skillsOk ? ((skillsRes.data ?? []) as SkillRow[]) : [];
  const certRows = certsOk ? ((certsRes.data ?? []) as CertificationRow[]) : [];

  return {
    profile: profileRow ? mapProfileRow(profileRow) : DEFAULT_CMS_PROFILE,
    education: eduOk && eduRows.length > 0 ? eduRows.map(mapEducationRow) : eduOk ? [] : EDUCATION_DATA,
    skillCategories:
      skillCatsOk && skillCatRows.length > 0
        ? skillCatRows.map(mapSkillCategoryRow)
        : skillCatsOk
          ? []
          : DEFAULT_SKILL_CATEGORIES,
    skills: skillsOk && skillRows.length > 0 ? skillRows.map(mapSkillRow) : skillsOk ? [] : SKILLS_DATA,
    certifications:
      certsOk && certRows.length > 0
        ? certRows.map(mapCertificationRow)
        : certsOk
          ? []
          : CERTIFICATION_TRACKS,
    contact: contactRow ? mapContactRow(contactRow) : DEFAULT_CMS_CONTACT,
    tableStatus: {
      profile: profileOk,
      education: eduOk,
      skillCategories: skillCatsOk,
      skills: skillsOk,
      certifications: certsOk,
      contact: contactOk,
    },
  };
}

// --- Profile & Profile Image CRUD ---

export async function saveProfileToDb(input: ProfileData): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const fullName = input.fullName.trim();
  const professionalTitle = input.professionalTitle.trim();
  if (!fullName) throw new Error('Full name is required.');
  if (!professionalTitle) throw new Error('Professional title is required.');

  const safeImageUrl = input.profileImageUrl
    ? sanitizeThumbnailUrl(input.profileImageUrl)
    : null;

  const zoom = Number.isFinite(input.profileImageZoom)
    ? Math.min(2.5, Math.max(1, Number(input.profileImageZoom)))
    : 1;

  const { error } = await supabase.from('portfolio_profile').upsert(
    {
      singleton_key: 'primary',
      brand_name: input.brandName.trim() || fullName,
      greeting: input.greeting.trim() || "Hello, I'm",
      full_name: fullName,
      professional_title: professionalTitle,
      tagline: input.tagline.trim(),
      short_intro: input.shortIntro.trim(),
      hero_description: input.heroDescription.trim(),
      about_heading: input.aboutHeading.trim() || 'About Me',
      full_biography: input.fullBiography.trim(),
      years_of_experience: input.yearsOfExperience.trim() || null,
      availability: input.availability.trim(),
      areas_of_interest: input.areasOfInterest.map((v) => v.trim()).filter(Boolean),
      personal_highlights: input.personalHighlights.map((v) => v.trim()).filter(Boolean),
      profile_image_url: safeImageUrl,
      profile_image_position: input.profileImagePosition.trim() || '50% 18%',
      profile_image_zoom: zoom,
    },
    { onConflict: 'singleton_key' }
  );

  if (error) {
    throw new Error(error.message || 'Unable to save profile settings.');
  }
}

export async function uploadProfileImageToStorage(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    throw new Error('You must be signed in as an authorized admin to upload profile images.');
  }

  const mimeType = resolveMimeType(file, PROFILE_IMAGE_MIMES);
  if (!PROFILE_IMAGE_MIMES.has(mimeType)) {
    throw new Error('Profile image must be JPG, JPEG, PNG, or WebP.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Profile image size must be 5 MB or less.');
  }

  const ext =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    (mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg');
  const filePath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PROFILE_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: mimeType,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        `Failed to upload image to "${PROFILE_IMAGES_BUCKET}". Verify the bucket and RLS policies exist.`
    );
  }

  const { data } = supabase.storage.from(PROFILE_IMAGES_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

// --- Education CRUD ---

export async function upsertEducationInDb(
  input: EducationInput,
  existingId?: string
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const institution = input.institutionName.trim();
  const degree = input.degree.trim();
  const startYear = input.startYear.trim();
  if (!institution) throw new Error('Institution name is required.');
  if (!degree) throw new Error('Degree / qualification is required.');
  if (!startYear) throw new Error('Start year is required.');

  const logoUrl = input.institutionLogoUrl?.trim()
    ? sanitizeThumbnailUrl(input.institutionLogoUrl)
    : null;

  const payload = {
    level: input.level.trim() || 'Degree',
    institution_name: institution,
    degree,
    course_specialization: input.courseSpecialization?.trim() || null,
    start_year: startYear,
    end_year: input.isCurrent ? null : input.endYear?.trim() || null,
    is_current: Boolean(input.isCurrent),
    grade_cgpa: input.gradeCgpa?.trim() || null,
    description: input.description.trim(),
    location: input.location?.trim() || null,
    institution_logo_url: logoUrl,
    display_order: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
    is_enabled: Boolean(input.isEnabled),
  };

  if (existingId) {
    if (!isUuid(existingId)) {
      throw new Error('Cannot update a local fallback education entry. Sync CMS data first.');
    }
    const { data, error } = await supabase
      .from('education')
      .update(payload)
      .eq('id', existingId.trim())
      .select('id');
    if (error) throw new Error(error.message || 'Unable to update education entry.');
    if (!data?.length) throw new Error('Education entry was not updated.');
  } else {
    const slug = `${slugify(`${degree}-${institution}`).slice(0, 48)}-${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from('education').insert({ ...payload, slug });
    if (error) throw new Error(error.message || 'Unable to add education entry.');
  }
}

export async function deleteEducationInDb(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) {
    throw new Error('Cannot delete a local fallback education entry. Sync CMS data first.');
  }
  const { data, error } = await supabase
    .from('education')
    .delete()
    .eq('id', id.trim())
    .select('id');
  if (error) throw new Error(error.message || 'Unable to delete education entry.');
  if (!data?.length) throw new Error('Education entry was not deleted.');
}

export async function toggleEducationEnabledInDb(id: string, isEnabled: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) {
    throw new Error('Sync CMS data from Supabase before toggling fallback entries.');
  }
  const { error } = await supabase
    .from('education')
    .update({ is_enabled: isEnabled })
    .eq('id', id.trim());
  if (error) throw new Error(error.message || 'Unable to update education visibility.');
}

export async function swapEducationOrderInDb(
  first: { id: string; displayOrder: number },
  second: { id: string; displayOrder: number }
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(first.id) || !isUuid(second.id)) {
    throw new Error('Sync CMS data from Supabase before reordering entries.');
  }
  const [resA, resB] = await Promise.all([
    supabase.from('education').update({ display_order: second.displayOrder }).eq('id', first.id),
    supabase.from('education').update({ display_order: first.displayOrder }).eq('id', second.id),
  ]);
  if (resA.error || resB.error) {
    throw new Error(resA.error?.message || resB.error?.message || 'Unable to reorder education entries.');
  }
}

// --- Skill Categories & Skills CRUD ---

export async function createSkillCategoryInDb(name: string, displayOrder = 20): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Category name is required.');

  const { error } = await supabase.from('skill_categories').insert({
    name: cleanName,
    slug: slugify(cleanName),
    display_order: displayOrder,
  });
  if (error) {
    if (error.code === '23505') {
      throw new Error(`Skill category "${cleanName}" already exists.`);
    }
    throw new Error(error.message || 'Unable to create skill category.');
  }
}

export async function renameSkillCategoryInDb(
  id: string,
  oldName: string,
  newName: string
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before renaming categories.');
  const cleanNew = newName.trim();
  if (!cleanNew) throw new Error('Category name cannot be empty.');

  const { error } = await supabase
    .from('skill_categories')
    .update({ name: cleanNew, slug: slugify(cleanNew) })
    .eq('id', id.trim());
  if (error) {
    if (error.code === '23505') {
      throw new Error(`Skill category "${cleanNew}" already exists.`);
    }
    throw new Error(error.message || 'Unable to rename skill category.');
  }

  // Keep denormalized category_name on linked skills synchronized
  await supabase
    .from('skills')
    .update({ category_name: cleanNew })
    .or(`category_id.eq.${id.trim()},category_name.eq.${oldName}`);
}

export async function deleteSkillCategoryInDb(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before deleting categories.');
  const { data, error } = await supabase
    .from('skill_categories')
    .delete()
    .eq('id', id.trim())
    .select('id');
  if (error) throw new Error(error.message || 'Unable to delete skill category.');
  if (!data?.length) throw new Error('Skill category was not deleted.');
}

export async function swapSkillCategoryOrderInDb(
  first: { id: string; displayOrder: number },
  second: { id: string; displayOrder: number }
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(first.id) || !isUuid(second.id)) {
    throw new Error('Sync CMS data from Supabase before reordering skill categories.');
  }
  const [resA, resB] = await Promise.all([
    supabase.from('skill_categories').update({ display_order: second.displayOrder }).eq('id', first.id),
    supabase.from('skill_categories').update({ display_order: first.displayOrder }).eq('id', second.id),
  ]);
  if (resA.error || resB.error) {
    throw new Error(resA.error?.message || resB.error?.message || 'Unable to reorder categories.');
  }
}

export async function upsertSkillInDb(
  input: SkillInput,
  existingId?: string
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const name = input.name.trim();
  const categoryName = input.categoryName.trim() || 'Other';
  if (!name) throw new Error('Skill name is required.');

  const iconUrl = input.iconUrl?.trim() ? sanitizeThumbnailUrl(input.iconUrl) : null;

  const payload = {
    name,
    category_id: input.categoryId && isUuid(input.categoryId) ? input.categoryId : null,
    category_name: categoryName,
    proficiency_level: input.proficiencyLevel?.trim() || null,
    icon_url: iconUrl,
    description: input.description.trim(),
    display_order: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
    is_enabled: Boolean(input.isEnabled),
  };

  if (existingId) {
    if (!isUuid(existingId)) {
      throw new Error('Sync CMS data from Supabase before editing fallback skills.');
    }
    const { data, error } = await supabase
      .from('skills')
      .update(payload)
      .eq('id', existingId.trim())
      .select('id');
    if (error) throw new Error(error.message || 'Unable to update skill.');
    if (!data?.length) throw new Error('Skill was not updated.');
  } else {
    const slug = `${slugify(name).slice(0, 48)}-${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from('skills').insert({ ...payload, slug });
    if (error) throw new Error(error.message || 'Unable to add skill.');
  }
}

export async function deleteSkillInDb(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before deleting skills.');
  const { data, error } = await supabase
    .from('skills')
    .delete()
    .eq('id', id.trim())
    .select('id');
  if (error) throw new Error(error.message || 'Unable to delete skill.');
  if (!data?.length) throw new Error('Skill was not deleted.');
}

export async function toggleSkillEnabledInDb(id: string, isEnabled: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before toggling skills.');
  const { error } = await supabase
    .from('skills')
    .update({ is_enabled: isEnabled })
    .eq('id', id.trim());
  if (error) throw new Error(error.message || 'Unable to update skill visibility.');
}

export async function swapSkillOrderInDb(
  first: { id: string; displayOrder: number },
  second: { id: string; displayOrder: number }
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(first.id) || !isUuid(second.id)) {
    throw new Error('Sync CMS data from Supabase before reordering skills.');
  }
  const [resA, resB] = await Promise.all([
    supabase.from('skills').update({ display_order: second.displayOrder }).eq('id', first.id),
    supabase.from('skills').update({ display_order: first.displayOrder }).eq('id', second.id),
  ]);
  if (resA.error || resB.error) {
    throw new Error(resA.error?.message || resB.error?.message || 'Unable to reorder skills.');
  }
}

// --- Certifications CRUD & File Upload ---

export async function uploadCertificateFileToStorage(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    throw new Error('You must be signed in as an authorized admin to upload certificates.');
  }

  const mimeType = resolveMimeType(file, CERTIFICATE_MIMES);
  if (!CERTIFICATE_MIMES.has(mimeType)) {
    throw new Error('Certificate must be a JPG, PNG, WebP image, or PDF file.');
  }
  if (file.size > MAX_CERT_BYTES) {
    throw new Error('Certificate file size must be 10 MB or less.');
  }

  const ext =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    (mimeType === 'application/pdf' ? 'pdf' : 'png');
  const filePath = `docs/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(CERTIFICATES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: mimeType,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        `Failed to upload file to "${CERTIFICATES_BUCKET}". Verify the bucket and RLS policies exist.`
    );
  }

  const { data } = supabase.storage.from(CERTIFICATES_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function upsertCertificationInDb(
  input: CertificationInput,
  existingId?: string
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const name = input.name.trim();
  const org = input.issuingOrganization.trim();
  if (!name) throw new Error('Certification name is required.');
  if (!org) throw new Error('Issuing organization is required.');

  const credentialUrl = normalizeOptionalHttpUrl(input.credentialUrl);
  const certificateFileUrl = input.certificateFileUrl?.trim()
    ? sanitizeThumbnailUrl(input.certificateFileUrl)
    : null;

  const payload = {
    name,
    issuing_organization: org,
    issue_date: input.issueDate.trim(),
    expiration_date: input.expirationDate?.trim() || null,
    credential_id: input.credentialId?.trim() || null,
    credential_url: credentialUrl,
    certificate_file_url: certificateFileUrl,
    status_badge: input.statusBadge.trim() || 'Certified',
    description: input.description.trim(),
    display_order: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
    is_enabled: Boolean(input.isEnabled),
  };

  if (existingId) {
    if (!isUuid(existingId)) {
      throw new Error('Sync CMS data from Supabase before editing fallback certifications.');
    }
    const { data, error } = await supabase
      .from('certifications')
      .update(payload)
      .eq('id', existingId.trim())
      .select('id');
    if (error) throw new Error(error.message || 'Unable to update certification.');
    if (!data?.length) throw new Error('Certification was not updated.');
  } else {
    const slug = `${slugify(name).slice(0, 48)}-${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from('certifications').insert({ ...payload, slug });
    if (error) throw new Error(error.message || 'Unable to add certification.');
  }
}

export async function deleteCertificationInDb(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before deleting certifications.');
  const { data, error } = await supabase
    .from('certifications')
    .delete()
    .eq('id', id.trim())
    .select('id');
  if (error) throw new Error(error.message || 'Unable to delete certification.');
  if (!data?.length) throw new Error('Certification was not deleted.');
}

export async function toggleCertificationEnabledInDb(
  id: string,
  isEnabled: boolean
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(id)) throw new Error('Sync CMS data from Supabase before toggling certifications.');
  const { error } = await supabase
    .from('certifications')
    .update({ is_enabled: isEnabled })
    .eq('id', id.trim());
  if (error) throw new Error(error.message || 'Unable to update certification visibility.');
}

export async function swapCertificationOrderInDb(
  first: { id: string; displayOrder: number },
  second: { id: string; displayOrder: number }
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(first.id) || !isUuid(second.id)) {
    throw new Error('Sync CMS data from Supabase before reordering certifications.');
  }
  const [resA, resB] = await Promise.all([
    supabase.from('certifications').update({ display_order: second.displayOrder }).eq('id', first.id),
    supabase.from('certifications').update({ display_order: first.displayOrder }).eq('id', second.id),
  ]);
  if (resA.error || resB.error) {
    throw new Error(
      resA.error?.message || resB.error?.message || 'Unable to reorder certifications.'
    );
  }
}

// --- Contact Information CRUD ---

export async function saveContactToDb(input: ContactData): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const email = input.email.trim();
  if (!email) throw new Error('Contact email is required.');
  if (!isValidEmail(email)) throw new Error('Enter a valid contact email address.');

  const linkedinUrl = normalizeOptionalHttpUrl(input.linkedinUrl);
  const githubUrl = normalizeOptionalHttpUrl(input.githubUrl);
  const websiteUrl = normalizeOptionalHttpUrl(input.websiteUrl);

  const sanitizedOtherLinks: SocialLinkItem[] = [];
  for (const item of input.otherLinks) {
    const label = item.label.trim();
    const url = item.url.trim();
    if (!label && !url) continue;
    if (!label || !url) {
      throw new Error('Each additional social link must include both a label and a URL.');
    }
    if (!isValidHttpUrl(url)) {
      throw new Error(`Invalid URL "${url}" for "${label}". URLs must start with http:// or https://.`);
    }
    sanitizedOtherLinks.push({ label, url });
  }

  const { error } = await supabase.from('portfolio_contact').upsert(
    {
      singleton_key: 'primary',
      email,
      city: input.city.trim(),
      country: input.country.trim(),
      phone: input.phone.trim() || null,
      linkedin_url: linkedinUrl,
      github_url: githubUrl,
      website_url: websiteUrl,
      other_links: sanitizedOtherLinks,
    },
    { onConflict: 'singleton_key' }
  );

  if (error) {
    throw new Error(error.message || 'Unable to save contact information.');
  }
}

// --- One-Click Non-Destructive CMS Seed ---

export async function seedCmsDefaultsToSupabase(): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  await supabase.from('portfolio_profile').upsert(
    {
      singleton_key: 'primary',
      brand_name: DEFAULT_CMS_PROFILE.brandName,
      greeting: DEFAULT_CMS_PROFILE.greeting,
      full_name: DEFAULT_CMS_PROFILE.fullName,
      professional_title: DEFAULT_CMS_PROFILE.professionalTitle,
      tagline: DEFAULT_CMS_PROFILE.tagline,
      short_intro: DEFAULT_CMS_PROFILE.shortIntro,
      hero_description: DEFAULT_CMS_PROFILE.heroDescription,
      about_heading: DEFAULT_CMS_PROFILE.aboutHeading,
      full_biography: DEFAULT_CMS_PROFILE.fullBiography,
      years_of_experience: DEFAULT_CMS_PROFILE.yearsOfExperience || null,
      availability: DEFAULT_CMS_PROFILE.availability,
      areas_of_interest: DEFAULT_CMS_PROFILE.areasOfInterest,
      personal_highlights: DEFAULT_CMS_PROFILE.personalHighlights,
      profile_image_url: DEFAULT_CMS_PROFILE.profileImageUrl,
      profile_image_position: DEFAULT_CMS_PROFILE.profileImagePosition,
      profile_image_zoom: DEFAULT_CMS_PROFILE.profileImageZoom,
    },
    { onConflict: 'singleton_key', ignoreDuplicates: true }
  );

  await supabase.from('portfolio_contact').upsert(
    {
      singleton_key: 'primary',
      email: DEFAULT_CMS_CONTACT.email,
      city: DEFAULT_CMS_CONTACT.city,
      country: DEFAULT_CMS_CONTACT.country,
      phone: DEFAULT_CMS_CONTACT.phone || null,
      linkedin_url: DEFAULT_CMS_CONTACT.linkedinUrl || null,
      github_url: DEFAULT_CMS_CONTACT.githubUrl || null,
      website_url: DEFAULT_CMS_CONTACT.websiteUrl || null,
      other_links: DEFAULT_CMS_CONTACT.otherLinks,
    },
    { onConflict: 'singleton_key', ignoreDuplicates: true }
  );

  await supabase.from('education').upsert(
    EDUCATION_DATA.map((edu) => ({
      slug: edu.slug || slugify(edu.degree),
      level: edu.level,
      institution_name: edu.institution,
      degree: edu.degree,
      course_specialization: edu.courseSpecialization || null,
      start_year: edu.startYear,
      end_year: edu.isCurrent ? null : edu.endYear || null,
      is_current: edu.isCurrent,
      grade_cgpa: edu.gradeCgpa || null,
      description: edu.details,
      location: edu.location || null,
      display_order: edu.displayOrder,
      is_enabled: edu.isEnabled,
    })),
    { onConflict: 'slug', ignoreDuplicates: true }
  );

  await supabase.from('skill_categories').upsert(
    DEFAULT_SKILL_CATEGORIES.map((sc) => ({
      name: sc.name,
      slug: sc.slug,
      display_order: sc.displayOrder,
    })),
    { onConflict: 'name', ignoreDuplicates: true }
  );

  const { data: catRows } = await supabase.from('skill_categories').select('id, name');
  const catIdByName = new Map<string, string>();
  (catRows ?? []).forEach((r: { id: string; name: string }) => {
    catIdByName.set(r.name.toLowerCase(), r.id);
  });

  await supabase.from('skills').upsert(
    SKILLS_DATA.map((sk) => ({
      slug: sk.slug || slugify(sk.name),
      name: sk.name,
      category_id: catIdByName.get(sk.category.toLowerCase()) ?? null,
      category_name: sk.category,
      proficiency_level: sk.proficiencyLevel || null,
      description: sk.context,
      display_order: sk.displayOrder,
      is_enabled: sk.isEnabled,
    })),
    { onConflict: 'slug', ignoreDuplicates: true }
  );

  await supabase.from('certifications').upsert(
    CERTIFICATION_TRACKS.map((cert) => ({
      slug: cert.slug || slugify(cert.name),
      name: cert.name,
      issuing_organization: cert.issuer,
      issue_date: cert.issueDate,
      status_badge: cert.status,
      description: cert.description,
      display_order: cert.displayOrder,
      is_enabled: cert.isEnabled,
    })),
    { onConflict: 'slug', ignoreDuplicates: true }
  );
}
