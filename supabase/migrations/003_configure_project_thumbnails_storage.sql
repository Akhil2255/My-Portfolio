-- ============================================================================
-- Configure Supabase Storage Bucket ('project-thumbnails') & Secure RLS
-- Non-destructive & idempotent: safe to run in Supabase Project -> SQL Editor.
-- ============================================================================

-- 1. Create or update the public bucket with 5 MB limit and image MIME restrictions
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-thumbnails',
  'project-thumbnails',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- 2. Public read access so portfolio visitors can load project thumbnails
drop policy if exists "Public can view project thumbnails" on storage.objects;
create policy "Public can view project thumbnails"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-thumbnails');

-- 3. Restrict uploads, updates, and deletions strictly to authorized admins
drop policy if exists "Only admins can upload project thumbnails" on storage.objects;
create policy "Only admins can upload project thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'project-thumbnails'
    and public.is_portfolio_admin()
  );

drop policy if exists "Only admins can update project thumbnails" on storage.objects;
create policy "Only admins can update project thumbnails"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'project-thumbnails'
    and public.is_portfolio_admin()
  )
  with check (
    bucket_id = 'project-thumbnails'
    and public.is_portfolio_admin()
  );

drop policy if exists "Only admins can delete project thumbnails" on storage.objects;
create policy "Only admins can delete project thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'project-thumbnails'
    and public.is_portfolio_admin()
  );
