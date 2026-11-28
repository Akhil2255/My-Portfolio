-- ============================================================================
-- Non-Destructive Migration: Projects, Categories, Storage & RLS Policies
-- Preserves existing public.admin_users table and data.
-- Safe to run once in Supabase Project -> SQL Editor.
-- ============================================================================

-- 1. Required extension & schema usage grants
create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

-- 2. Ensure admin check helper exists & is executable by authenticated users
--    (References existing public.admin_users without modifying or dropping it.)
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where lower(btrim(au.email)) = lower(btrim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

grant execute on function public.is_portfolio_admin() to authenticated;

-- 3. Create public.categories table (matches CategoryRow in src/lib/portfolioService.ts)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

grant select on table public.categories to anon, authenticated;
grant insert, update, delete on table public.categories to authenticated;

alter table public.categories enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert categories" on public.categories;
create policy "Only admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update categories" on public.categories;
create policy "Only admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete categories" on public.categories;
create policy "Only admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- 4. Create public.projects table (matches ProjectRow in src/lib/portfolioService.ts)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text not null,
  category text not null default 'Other',
  tech_tags text[] not null default '{}',
  thumbnail_url text not null default '',
  github_url text,
  live_url text,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_display_order
  on public.projects (display_order asc, created_at asc);

create index if not exists idx_projects_category
  on public.projects (category);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

grant select on table public.projects to anon, authenticated;
grant insert, update, delete on table public.projects to authenticated;

alter table public.projects enable row level security;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert projects" on public.projects;
create policy "Only admins can insert projects"
  on public.projects
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update projects" on public.projects;
create policy "Only admins can update projects"
  on public.projects
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete projects" on public.projects;
create policy "Only admins can delete projects"
  on public.projects
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- 5. Storage bucket & RLS policies for project thumbnail uploads
insert into storage.buckets (id, name, public)
values ('project-thumbnails', 'project-thumbnails', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view project thumbnails" on storage.objects;
create policy "Public can view project thumbnails"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-thumbnails');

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

-- 6. Seed default categories (skips if already present)
insert into public.categories (name, slug, display_order)
values
  ('AI / Machine Learning', 'ai-machine-learning', 1),
  ('Cybersecurity', 'cybersecurity', 2),
  ('Web Development', 'web-development', 3),
  ('Data Science', 'data-science', 4),
  ('App Development', 'app-development', 5),
  ('Other', 'other', 6)
on conflict (name) do nothing;

-- 7. Seed starter portfolio projects (skips if already present)
insert into public.projects (
  slug,
  title,
  description,
  category,
  tech_tags,
  thumbnail_url,
  github_url,
  live_url,
  is_featured,
  display_order
)
values
  (
    'liver-disease-prediction',
    'Liver Disease Prediction',
    'Machine learning diagnostic system predicting liver disease risk from clinical biomarkers with balanced preprocessing and high-recall classification.',
    'AI / Machine Learning',
    array['Python', 'Pandas', 'NumPy', 'Scikit-Learn'],
    '/src/assets/images/project_liver_ai_ml_1795330218721.jpg',
    'https://github.com/Akhil2255',
    null,
    true,
    1
  ),
  (
    'supervised-ml-classification-comparison',
    'Supervised ML Classification & Model Comparison',
    'Comparative benchmarking across Random Forest, Gradient Boosting, SVM, and Logistic Regression evaluated via ROC-AUC and F1-score.',
    'Data Science',
    array['Python', 'Scikit-Learn', 'Cross-Validation', 'ROC-AUC'],
    '/src/assets/images/project_network_security_1795325041751.jpg',
    'https://github.com/Akhil2255',
    null,
    false,
    2
  ),
  (
    'ai-diagnostic-prediction-pipeline',
    'AI Diagnostic Prediction Pipeline & Evaluation',
    'Reproducible inference workflow pairing serialized clinical scalers with strict input boundary validation and structured confidence reporting.',
    'AI / Machine Learning',
    array['Python', 'Model Serialization', 'Input Validation', 'Reporting'],
    '/src/assets/images/project_vuln_research_1795325041346.jpg',
    'https://github.com/Akhil2255',
    null,
    false,
    3
  )
on conflict (slug) do nothing;

-- 8. Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
