import {
  DEFAULT_CATEGORIES,
  SELECTED_PROJECTS,
  type CategoryItem,
  type ProjectItem,
} from '../data/portfolioData';
import { isSupabaseConfigured, supabase } from './supabase';

export interface ProjectRow {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  category: string;
  tech_tags: string[] | null;
  thumbnail_url: string | null;
  github_url: string | null;
  live_url: string | null;
  is_featured: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  created_at?: string;
}

export interface ProjectInput {
  title: string;
  description: string;
  category: string;
  techTags: string[];
  thumbnailUrl: string;
  githubUrl?: string;
  liveUrl?: string;
  isFeatured: boolean;
  displayOrder: number;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // 5MB

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeOptionalHttpUrl(rawUrl?: string | null): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  if (!isValidHttpUrl(trimmed)) {
    throw new Error(`Invalid URL "${trimmed}". URLs must start with http:// or https://.`);
  }
  return trimmed;
}

export function sanitizeThumbnailUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  if (isValidHttpUrl(trimmed)) {
    return trimmed;
  }
  throw new Error('Thumbnail URL must be a valid http(s) URL or local asset path.');
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value?: string | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

function formatProjectNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

function mapRowToProject(row: ProjectRow, index: number): ProjectItem {
  // Preserve optional rich modal details if slug matches a starter project
  const legacyMatch = SELECTED_PROJECTS.find(
    (p) => p.slug === row.slug || p.title.toLowerCase() === row.title.toLowerCase()
  );

  return {
    id: String(row.id).trim(),
    slug: row.slug ?? slugify(row.title),
    number: formatProjectNumber(index),
    title: row.title,
    category: row.category || 'Other',
    description: row.description,
    thumbnailUrl: row.thumbnail_url || '',
    thumbnailAlt: `${row.title} project preview`,
    techTags: Array.isArray(row.tech_tags) ? row.tech_tags : [],
    githubUrl: row.github_url || undefined,
    liveUrl: row.live_url || undefined,
    isFeatured: Boolean(row.is_featured),
    displayOrder: typeof row.display_order === 'number' ? row.display_order : index + 1,
    methodology: legacyMatch?.methodology,
    scopeNote: legacyMatch?.scopeNote,
    trendMetric: legacyMatch?.trendMetric,
  };
}

export function buildDefaultCategoryItems(): CategoryItem[] {
  return DEFAULT_CATEGORIES.map((name, index) => ({
    id: `default-${slugify(name)}`,
    name,
    slug: slugify(name),
    displayOrder: index + 1,
    isDefault: true,
  }));
}

export async function fetchProjectsAndCategories(): Promise<{
  projects: ProjectItem[];
  categories: CategoryItem[];
  source: 'supabase' | 'fallback';
  dbEmpty: boolean;
}> {
  const defaultCategories = buildDefaultCategoryItems();

  if (!isSupabaseConfigured || !supabase) {
    return {
      projects: SELECTED_PROJECTS,
      categories: defaultCategories,
      source: 'fallback',
      dbEmpty: false,
    };
  }

  const [projectsRes, categoriesRes] = await Promise.all([
    supabase
      .from('projects')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  if (projectsRes.error) {
    throw new Error(projectsRes.error.message || 'Failed to load projects from Supabase.');
  }

  const projectRows = (projectsRes.data ?? []) as ProjectRow[];
  const categoryRows = (!categoriesRes.error ? (categoriesRes.data ?? []) : []) as CategoryRow[];

  // Merge DB categories with default categories if DB categories are not seeded yet
  const categoryMap = new Map<string, CategoryItem>();
  if (categoryRows.length > 0) {
    categoryRows.forEach((row) => {
      categoryMap.set(row.name.toLowerCase(), {
        id: row.id,
        name: row.name,
        slug: row.slug,
        displayOrder: row.display_order,
        isDefault: DEFAULT_CATEGORIES.includes(row.name),
      });
    });
  } else {
    defaultCategories.forEach((item) => {
      categoryMap.set(item.name.toLowerCase(), item);
    });
  }

  // Ensure any category present on an existing project is represented
  projectRows.forEach((p, idx) => {
    const key = (p.category || 'Other').toLowerCase();
    if (!categoryMap.has(key)) {
      categoryMap.set(key, {
        id: `proj-cat-${slugify(p.category)}`,
        name: p.category,
        slug: slugify(p.category),
        displayOrder: 100 + idx,
      });
    }
  });

  const mergedCategories = Array.from(categoryMap.values()).sort(
    (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
  );

  // Sort featured/display_order cleanly: respect display_order first
  const sortedProjects = projectRows
    .slice()
    .sort((a, b) => a.display_order - b.display_order)
    .map((row, idx) => mapRowToProject(row, idx));

  return {
    projects: sortedProjects,
    categories: mergedCategories,
    source: 'supabase',
    dbEmpty: sortedProjects.length === 0,
  };
}

export interface AdminCheckResult {
  isAdmin: boolean;
  checkedEmail: string | null;
  error: string | null;
  errorCode: string | null;
  rowCount: number;
}

function escapeLikePattern(value: string): string {
  return value.replace(/([%_\\])/g, '\\$1');
}

function formatAdminQueryError(error: { code?: string; message?: string; details?: string; hint?: string }): string {
  const code = error.code ?? '';
  const msg = error.message || 'Unknown Supabase error while verifying admin access.';

  if (code === '42501' || msg.toLowerCase().includes('permission denied')) {
    return `Permission denied reading public.admin_users (${msg}). Ensure "GRANT SELECT ON TABLE public.admin_users TO authenticated;" and an RLS SELECT policy for authenticated users are applied in Supabase.`;
  }
  if (code === '42P01') {
    return `Table public.admin_users does not exist in this Supabase project (${msg}).`;
  }
  if (code === '42703') {
    return `Column mismatch on public.admin_users (${msg}). Expected column "email" (text).`;
  }
  return code ? `${msg} (code: ${code})` : msg;
}

export async function checkPortfolioAdminAccess(
  fallbackEmail?: string | null
): Promise<AdminCheckResult> {
  if (!supabase) {
    return {
      isAdmin: false,
      checkedEmail: null,
      error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      errorCode: 'CONFIG_MISSING',
      rowCount: 0,
    };
  }

  // Verify the live authenticated user with Supabase Auth rather than trusting a stale cached session alone
  let verifiedEmail = fallbackEmail?.trim() || null;
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError) {
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError || !refreshData.user?.email) {
      return {
        isAdmin: false,
        checkedEmail: verifiedEmail,
        error: `Session verification failed (${refreshError?.message || userError.message}). Please sign out and sign in again.`,
        errorCode: 'STALE_SESSION',
        rowCount: 0,
      };
    }
    verifiedEmail = refreshData.user.email.trim();
  } else if (userData.user?.email) {
    verifiedEmail = userData.user.email.trim();
  }

  if (!verifiedEmail) {
    return {
      isAdmin: false,
      checkedEmail: null,
      error: 'Authenticated session does not contain an email address.',
      errorCode: 'MISSING_EMAIL',
      rowCount: 0,
    };
  }

  const normalizedEmail = verifiedEmail.toLowerCase();

  // Case-insensitive lookup without .maybeSingle() so multiple case variants never trigger PGRST116
  const { data, error } = await supabase
    .from('admin_users')
    .select('email')
    .ilike('email', escapeLikePattern(normalizedEmail))
    .limit(5);

  if (error) {
    return {
      isAdmin: false,
      checkedEmail: verifiedEmail,
      error: formatAdminQueryError(error),
      errorCode: error.code ?? 'QUERY_ERROR',
      rowCount: 0,
    };
  }

  const rows = Array.isArray(data) ? data : [];
  const exactMatch = rows.some(
    (row) => typeof row.email === 'string' && row.email.trim().toLowerCase() === normalizedEmail
  );

  if (exactMatch) {
    return {
      isAdmin: true,
      checkedEmail: verifiedEmail,
      error: null,
      errorCode: null,
      rowCount: rows.length,
    };
  }

  // Fallback check in case the stored DB value has leading/trailing whitespace (still gated by RLS)
  if (rows.length === 0) {
    const { data: rlsRows, error: rlsFallbackError } = await supabase
      .from('admin_users')
      .select('email')
      .limit(10);

    if (rlsFallbackError) {
      return {
        isAdmin: false,
        checkedEmail: verifiedEmail,
        error: formatAdminQueryError(rlsFallbackError),
        errorCode: rlsFallbackError.code ?? 'QUERY_ERROR',
        rowCount: 0,
      };
    }

    const fallbackRows = Array.isArray(rlsRows) ? rlsRows : [];
    const trimmedMatch = fallbackRows.some(
      (row) => typeof row.email === 'string' && row.email.trim().toLowerCase() === normalizedEmail
    );

    if (trimmedMatch) {
      return {
        isAdmin: true,
        checkedEmail: verifiedEmail,
        error: null,
        errorCode: null,
        rowCount: fallbackRows.length,
      };
    }
  }

  return {
    isAdmin: false,
    checkedEmail: verifiedEmail,
    error: null,
    errorCode: null,
    rowCount: rows.length,
  };
}

export async function checkIsPortfolioAdmin(email?: string | null): Promise<boolean> {
  const result = await checkPortfolioAdminAccess(email);
  return result.isAdmin;
}

export async function createProjectInDb(input: ProjectInput): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim() || 'Other';

  if (!title) throw new Error('Project title is required.');
  if (!description) throw new Error('Project description is required.');

  const githubUrl = normalizeOptionalHttpUrl(input.githubUrl);
  const liveUrl = normalizeOptionalHttpUrl(input.liveUrl);
  const thumbnailUrl = sanitizeThumbnailUrl(input.thumbnailUrl);

  const uniqueSlug = `${slugify(title)}-${Date.now().toString(36).slice(-4)}`;

  const { error } = await supabase.from('projects').insert({
    slug: uniqueSlug,
    title,
    description,
    category,
    tech_tags: input.techTags.map((t) => t.trim()).filter(Boolean),
    thumbnail_url: thumbnailUrl,
    github_url: githubUrl,
    live_url: liveUrl,
    is_featured: Boolean(input.isFeatured),
    display_order: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
  });

  if (error) {
    throw new Error(error.message || 'Unable to create project. Verify your admin permissions.');
  }
}

export async function updateProjectInDb(id: string, input: ProjectInput): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanId = id?.trim();
  if (!isUuid(cleanId)) {
    throw new Error(
      'Cannot update this project because it does not have a valid database UUID. Refresh projects from Supabase first.'
    );
  }

  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim() || 'Other';

  if (!title) throw new Error('Project title is required.');
  if (!description) throw new Error('Project description is required.');

  const githubUrl = normalizeOptionalHttpUrl(input.githubUrl);
  const liveUrl = normalizeOptionalHttpUrl(input.liveUrl);
  const thumbnailUrl = sanitizeThumbnailUrl(input.thumbnailUrl);

  const { data, error } = await supabase
    .from('projects')
    .update({
      title,
      description,
      category,
      tech_tags: input.techTags.map((t) => t.trim()).filter(Boolean),
      thumbnail_url: thumbnailUrl,
      github_url: githubUrl,
      live_url: liveUrl,
      is_featured: Boolean(input.isFeatured),
      display_order: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
    })
    .eq('id', cleanId)
    .select('id');

  if (error) {
    throw new Error(error.message || 'Unable to update project.');
  }
  if (!data || data.length === 0) {
    throw new Error(
      'Project update did not affect any rows. Verify the record exists and your admin RLS permissions are active.'
    );
  }
}

export async function deleteProjectInDb(id: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanId = id?.trim();
  if (!isUuid(cleanId)) {
    throw new Error(
      'Cannot delete this project because it does not have a valid database UUID. Refresh projects from Supabase first.'
    );
  }

  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', cleanId)
    .select('id');

  if (error) {
    throw new Error(error.message || 'Unable to delete project.');
  }
  if (!data || data.length === 0) {
    throw new Error(
      'Project was not deleted. It may have already been removed or blocked by Row Level Security.'
    );
  }
}

export async function toggleProjectFeaturedInDb(
  id: string,
  isFeatured: boolean
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanId = id?.trim();
  if (!isUuid(cleanId)) {
    throw new Error(
      'Cannot update featured status because this project does not have a valid database UUID. Refresh projects from Supabase first.'
    );
  }

  const { data, error } = await supabase
    .from('projects')
    .update({ is_featured: isFeatured })
    .eq('id', cleanId)
    .select('id');

  if (error) {
    throw new Error(error.message || 'Unable to update featured status.');
  }
  if (!data || data.length === 0) {
    throw new Error('Featured update did not affect any rows. Verify your admin permissions.');
  }
}

export async function swapProjectOrderInDb(
  first: { id: string; displayOrder: number },
  second: { id: string; displayOrder: number }
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const firstId = first.id?.trim();
  const secondId = second.id?.trim();
  if (!isUuid(firstId) || !isUuid(secondId)) {
    throw new Error(
      'Cannot reorder projects because one or more items do not have a valid database UUID. Refresh projects from Supabase first.'
    );
  }

  const [resA, resB] = await Promise.all([
    supabase
      .from('projects')
      .update({ display_order: second.displayOrder })
      .eq('id', firstId)
      .select('id'),
    supabase
      .from('projects')
      .update({ display_order: first.displayOrder })
      .eq('id', secondId)
      .select('id'),
  ]);

  if (resA.error || resB.error) {
    throw new Error(
      resA.error?.message || resB.error?.message || 'Unable to reorder projects.'
    );
  }
  if (!resA.data?.length || !resB.data?.length) {
    throw new Error('Project reorder did not affect both rows. Verify your admin permissions.');
  }
}

export async function createCategoryInDb(name: string, displayOrder = 50): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Category name cannot be empty.');
  }
  if (cleanName.length > 48) {
    throw new Error('Category name must be 48 characters or fewer.');
  }

  const { error } = await supabase.from('categories').insert({
    name: cleanName,
    slug: slugify(cleanName),
    display_order: displayOrder,
  });

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Category "${cleanName}" already exists.`);
    }
    throw new Error(error.message || 'Unable to create category.');
  }
}

export async function deleteCategoryInDb(id: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanId = id?.trim();
  if (!isUuid(cleanId)) {
    throw new Error('Cannot delete a default or unsynced category without a database UUID.');
  }

  const { data, error } = await supabase
    .from('categories')
    .delete()
    .eq('id', cleanId)
    .select('id');

  if (error) {
    throw new Error(error.message || 'Unable to delete category.');
  }
  if (!data || data.length === 0) {
    throw new Error('Category was not deleted. Verify it exists and your admin permissions are active.');
  }
}

export const THUMBNAIL_STORAGE_BUCKET = 'project-thumbnails';

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

function resolveImageMimeType(file: File): string {
  const rawType = file.type.trim().toLowerCase();
  if (rawType === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_IMAGE_MIME_TYPES.has(rawType)) return rawType;

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_TO_MIME[ext] ?? rawType;
}

export async function uploadThumbnailToStorage(file: File): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    throw new Error('You must be signed in as an authorized admin to upload project thumbnails.');
  }

  const mimeType = resolveImageMimeType(file);
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  }

  if (file.size > MAX_THUMBNAIL_BYTES) {
    throw new Error('Image size must be 5 MB or less.');
  }

  const ext =
    file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    (mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : mimeType === 'image/gif' ? 'gif' : 'jpg');
  const filePath = `thumbnails/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(THUMBNAIL_STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: mimeType,
    });

  if (uploadError) {
    const msg = uploadError.message || 'Image upload failed.';
    if (msg.toLowerCase().includes('bucket') || msg.toLowerCase().includes('not found')) {
      throw new Error(
        `Storage bucket "${THUMBNAIL_STORAGE_BUCKET}" was not found. Run the Supabase Storage migration to create it.`
      );
    }
    if (msg.toLowerCase().includes('row-level security') || msg.toLowerCase().includes('policy')) {
      throw new Error(
        `Upload blocked by Storage RLS policy on "${THUMBNAIL_STORAGE_BUCKET}". Verify your admin Storage policies are applied in Supabase.`
      );
    }
    throw new Error(msg);
  }

  const { data } = supabase.storage.from(THUMBNAIL_STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function migrateStarterDataToSupabase(): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  // 1. Ensure default categories exist
  const categoryPayloads = DEFAULT_CATEGORIES.map((name, idx) => ({
    name,
    slug: slugify(name),
    display_order: idx + 1,
  }));

  const { error: catError } = await supabase
    .from('categories')
    .upsert(categoryPayloads, { onConflict: 'name', ignoreDuplicates: true });

  if (catError) {
    throw new Error(catError.message || 'Failed to seed default categories.');
  }

  // 2. Migrate starter projects
  const projectPayloads = SELECTED_PROJECTS.map((p) => ({
    slug: p.slug ?? p.id,
    title: p.title,
    description: p.description,
    category: p.category,
    tech_tags: p.techTags,
    thumbnail_url: p.thumbnailUrl,
    github_url: p.githubUrl ?? null,
    live_url: p.liveUrl ?? null,
    is_featured: p.isFeatured,
    display_order: p.displayOrder,
  }));

  const { error: projError } = await supabase
    .from('projects')
    .upsert(projectPayloads, { onConflict: 'slug', ignoreDuplicates: true });

  if (projError) {
    throw new Error(projError.message || 'Failed to migrate starter projects.');
  }
}
