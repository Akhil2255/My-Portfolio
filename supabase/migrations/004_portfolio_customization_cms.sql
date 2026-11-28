-- ============================================================================
-- Portfolio Customization CMS Migration (Non-Destructive & Idempotent)
-- Adds: portfolio_profile, education, skill_categories, skills,
--       certifications, portfolio_contact, and Storage buckets
--       ('profile-images', 'certificates').
-- Preserves existing public.admin_users, public.projects, and public.categories.
-- ============================================================================

create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

-- Ensure helper exists without modifying public.admin_users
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

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Portfolio Profile & Bio Table
-- ============================================================================
create table if not exists public.portfolio_profile (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'primary',
  brand_name text not null default 'AKHIL FRANCIS',
  greeting text not null default 'Hello, I''m',
  full_name text not null default 'AKHIL FRANCIS',
  professional_title text not null default 'PENETRATION TESTER & SECURITY ENTHUSIAST',
  tagline text not null default '',
  short_intro text not null default '',
  hero_description text not null default '',
  about_heading text not null default 'About Me',
  full_biography text not null default '',
  years_of_experience text,
  availability text not null default '',
  areas_of_interest text[] not null default '{}',
  personal_highlights text[] not null default '{}',
  profile_image_url text,
  profile_image_position text not null default '50% 18%',
  profile_image_zoom numeric(3,2) not null default 1.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_portfolio_profile_updated_at on public.portfolio_profile;
create trigger trg_portfolio_profile_updated_at
  before update on public.portfolio_profile
  for each row
  execute function public.set_updated_at();

grant select on table public.portfolio_profile to anon, authenticated;
grant insert, update, delete on table public.portfolio_profile to authenticated;

alter table public.portfolio_profile enable row level security;

drop policy if exists "Public can read portfolio profile" on public.portfolio_profile;
create policy "Public can read portfolio profile"
  on public.portfolio_profile
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert portfolio profile" on public.portfolio_profile;
create policy "Only admins can insert portfolio profile"
  on public.portfolio_profile
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update portfolio profile" on public.portfolio_profile;
create policy "Only admins can update portfolio profile"
  on public.portfolio_profile
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete portfolio profile" on public.portfolio_profile;
create policy "Only admins can delete portfolio profile"
  on public.portfolio_profile
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 2. Education Table
-- ============================================================================
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  level text not null default 'Degree',
  institution_name text not null,
  degree text not null,
  course_specialization text,
  start_year text not null,
  end_year text,
  is_current boolean not null default false,
  grade_cgpa text,
  description text not null default '',
  location text,
  institution_logo_url text,
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_education_display_order
  on public.education (display_order asc, created_at asc);

drop trigger if exists trg_education_updated_at on public.education;
create trigger trg_education_updated_at
  before update on public.education
  for each row
  execute function public.set_updated_at();

grant select on table public.education to anon, authenticated;
grant insert, update, delete on table public.education to authenticated;

alter table public.education enable row level security;

drop policy if exists "Public can read enabled education" on public.education;
create policy "Public can read enabled education"
  on public.education
  for select
  to anon, authenticated
  using (is_enabled = true or public.is_portfolio_admin());

drop policy if exists "Only admins can insert education" on public.education;
create policy "Only admins can insert education"
  on public.education
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update education" on public.education;
create policy "Only admins can update education"
  on public.education
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete education" on public.education;
create policy "Only admins can delete education"
  on public.education
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 3. Skill Categories Table
-- ============================================================================
create table if not exists public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_skill_categories_display_order
  on public.skill_categories (display_order asc, name asc);

grant select on table public.skill_categories to anon, authenticated;
grant insert, update, delete on table public.skill_categories to authenticated;

alter table public.skill_categories enable row level security;

drop policy if exists "Public can read skill categories" on public.skill_categories;
create policy "Public can read skill categories"
  on public.skill_categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert skill categories" on public.skill_categories;
create policy "Only admins can insert skill categories"
  on public.skill_categories
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update skill categories" on public.skill_categories;
create policy "Only admins can update skill categories"
  on public.skill_categories
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete skill categories" on public.skill_categories;
create policy "Only admins can delete skill categories"
  on public.skill_categories
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 4. Skills Table
-- ============================================================================
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name text not null,
  category_id uuid references public.skill_categories(id) on delete set null,
  category_name text not null default 'Other',
  proficiency_level text,
  icon_url text,
  description text not null default '',
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_skills_display_order
  on public.skills (display_order asc, created_at asc);

create index if not exists idx_skills_category_name
  on public.skills (category_name);

drop trigger if exists trg_skills_updated_at on public.skills;
create trigger trg_skills_updated_at
  before update on public.skills
  for each row
  execute function public.set_updated_at();

grant select on table public.skills to anon, authenticated;
grant insert, update, delete on table public.skills to authenticated;

alter table public.skills enable row level security;

drop policy if exists "Public can read enabled skills" on public.skills;
create policy "Public can read enabled skills"
  on public.skills
  for select
  to anon, authenticated
  using (is_enabled = true or public.is_portfolio_admin());

drop policy if exists "Only admins can insert skills" on public.skills;
create policy "Only admins can insert skills"
  on public.skills
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update skills" on public.skills;
create policy "Only admins can update skills"
  on public.skills
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete skills" on public.skills;
create policy "Only admins can delete skills"
  on public.skills
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 5. Certifications Table
-- ============================================================================
create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name text not null,
  issuing_organization text not null,
  issue_date text not null default '',
  expiration_date text,
  credential_id text,
  credential_url text,
  certificate_file_url text,
  status_badge text not null default 'Certified',
  description text not null default '',
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_certifications_display_order
  on public.certifications (display_order asc, created_at asc);

drop trigger if exists trg_certifications_updated_at on public.certifications;
create trigger trg_certifications_updated_at
  before update on public.certifications
  for each row
  execute function public.set_updated_at();

grant select on table public.certifications to anon, authenticated;
grant insert, update, delete on table public.certifications to authenticated;

alter table public.certifications enable row level security;

drop policy if exists "Public can read enabled certifications" on public.certifications;
create policy "Public can read enabled certifications"
  on public.certifications
  for select
  to anon, authenticated
  using (is_enabled = true or public.is_portfolio_admin());

drop policy if exists "Only admins can insert certifications" on public.certifications;
create policy "Only admins can insert certifications"
  on public.certifications
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update certifications" on public.certifications;
create policy "Only admins can update certifications"
  on public.certifications
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete certifications" on public.certifications;
create policy "Only admins can delete certifications"
  on public.certifications
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 6. Portfolio Contact & Location Table
-- ============================================================================
create table if not exists public.portfolio_contact (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'primary',
  email text not null default '',
  city text not null default '',
  country text not null default '',
  phone text,
  linkedin_url text,
  github_url text,
  website_url text,
  other_links jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_portfolio_contact_updated_at on public.portfolio_contact;
create trigger trg_portfolio_contact_updated_at
  before update on public.portfolio_contact
  for each row
  execute function public.set_updated_at();

grant select on table public.portfolio_contact to anon, authenticated;
grant insert, update, delete on table public.portfolio_contact to authenticated;

alter table public.portfolio_contact enable row level security;

drop policy if exists "Public can read portfolio contact" on public.portfolio_contact;
create policy "Public can read portfolio contact"
  on public.portfolio_contact
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Only admins can insert portfolio contact" on public.portfolio_contact;
create policy "Only admins can insert portfolio contact"
  on public.portfolio_contact
  for insert
  to authenticated
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can update portfolio contact" on public.portfolio_contact;
create policy "Only admins can update portfolio contact"
  on public.portfolio_contact
  for update
  to authenticated
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Only admins can delete portfolio contact" on public.portfolio_contact;
create policy "Only admins can delete portfolio contact"
  on public.portfolio_contact
  for delete
  to authenticated
  using (public.is_portfolio_admin());

-- ============================================================================
-- 7. Storage Buckets for Profile Images & Certificates
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-images',
  'profile-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view profile images" on storage.objects;
create policy "Public can view profile images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'profile-images');

drop policy if exists "Only admins can upload profile images" on storage.objects;
create policy "Only admins can upload profile images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'profile-images' and public.is_portfolio_admin());

drop policy if exists "Only admins can update profile images" on storage.objects;
create policy "Only admins can update profile images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'profile-images' and public.is_portfolio_admin())
  with check (bucket_id = 'profile-images' and public.is_portfolio_admin());

drop policy if exists "Only admins can delete profile images" on storage.objects;
create policy "Only admins can delete profile images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'profile-images' and public.is_portfolio_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'certificates',
  'certificates',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "Public can view certificates" on storage.objects;
create policy "Public can view certificates"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'certificates');

drop policy if exists "Only admins can upload certificates" on storage.objects;
create policy "Only admins can upload certificates"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'certificates' and public.is_portfolio_admin());

drop policy if exists "Only admins can update certificates" on storage.objects;
create policy "Only admins can update certificates"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'certificates' and public.is_portfolio_admin())
  with check (bucket_id = 'certificates' and public.is_portfolio_admin());

drop policy if exists "Only admins can delete certificates" on storage.objects;
create policy "Only admins can delete certificates"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'certificates' and public.is_portfolio_admin());

-- ============================================================================
-- 8. Seed Initial CMS Data (Preserves existing portfolio content, idempotent)
-- ============================================================================
insert into public.portfolio_profile (
  singleton_key,
  brand_name,
  greeting,
  full_name,
  professional_title,
  tagline,
  short_intro,
  hero_description,
  about_heading,
  full_biography,
  years_of_experience,
  availability,
  areas_of_interest,
  personal_highlights,
  profile_image_url,
  profile_image_position,
  profile_image_zoom
)
values (
  'primary',
  'AKHIL FRANCIS',
  'Hello, I''m',
  'AKHIL FRANCIS',
  'PENETRATION TESTER & SECURITY ENTHUSIAST',
  'Curious by nature, ethical by practice, and always learning.',
  'I explore systems from an attacker''s perspective to uncover weaknesses and help make digital experiences safer. Curious by nature, ethical by practice, and always learning.',
  'Focused on offensive web security, vulnerability research, and practical AI/ML engineering.',
  'About Me',
  'I am an MCA student and aspiring penetration tester focused on understanding how modern web applications, networks, and AI-driven workflows behave under adversarial conditions. My approach pairs hands-on offensive assessment with structured engineering remediation.',
  '2+ Years Labs & Projects',
  'Open to internships, entry-level security roles & lab collaborations',
  array['Web Application Security', 'Penetration Testing', 'OWASP Top 10', 'Applied Machine Learning'],
  array['Certified Junior Ethical Penetration Tester (CJEPT)', 'OWASP Secure Web Development', 'Hands-on Burp Suite & Nmap Assessments'],
  '/src/assets/images/akhil_hero_portrait_1795335951148.jpg',
  '50% 18%',
  1.00
)
on conflict (singleton_key) do nothing;

insert into public.portfolio_contact (
  singleton_key,
  email,
  city,
  country,
  phone,
  linkedin_url,
  github_url,
  website_url,
  other_links
)
values (
  'primary',
  'akhilfrancis2255@gmail.com',
  'Kerala',
  'India',
  null,
  'https://www.linkedin.com/in/akhilfrancis2255/',
  'https://github.com/Akhil2255',
  null,
  '[]'::jsonb
)
on conflict (singleton_key) do nothing;

insert into public.education (
  slug,
  level,
  institution_name,
  degree,
  course_specialization,
  start_year,
  end_year,
  is_current,
  grade_cgpa,
  description,
  location,
  display_order,
  is_enabled
)
values
  (
    'mca-lead-college',
    'Postgraduate',
    'LEAD College (Autonomous)',
    'Master of Computer Applications (MCA)',
    'Enterprise Software, Cloud & Cybersecurity',
    '2026',
    '2028',
    true,
    null,
    'Advancing expertise in enterprise software systems, applied machine learning, cloud infrastructure, and cybersecurity engineering.',
    'Kerala, India',
    1,
    true
  ),
  (
    'bca-naipunnya',
    'Undergraduate',
    'Naipunnya Institute of Management and Technology',
    'Bachelor of Computer Applications (BCA)',
    'Computer Applications & Web Security',
    '2023',
    '2026',
    false,
    null,
    'Built a strong academic foundation in computer networks, operating systems, database management, programming, and web security.',
    'Kerala, India',
    2,
    true
  )
on conflict (slug) do nothing;

insert into public.skill_categories (name, slug, display_order)
values
  ('Penetration Testing', 'penetration-testing', 1),
  ('Networking', 'networking', 2),
  ('Programming Languages', 'programming-languages', 3),
  ('Cybersecurity', 'cybersecurity', 4),
  ('AI & Machine Learning', 'ai-machine-learning', 5),
  ('Frameworks & Tools', 'frameworks-tools', 6),
  ('Databases', 'databases', 7),
  ('Cloud & DevOps', 'cloud-devops', 8),
  ('Other', 'other', 9)
on conflict (name) do nothing;

insert into public.skills (
  slug,
  name,
  category_id,
  category_name,
  proficiency_level,
  description,
  display_order,
  is_enabled
)
select
  v.slug,
  v.name,
  sc.id,
  v.category_name,
  v.proficiency_level,
  v.description,
  v.display_order,
  true
from (
  values
    ('web-app-pentesting', 'Web Application Penetration Testing', 'Penetration Testing', 'Intermediate', 'Manual assessment of web apps, REST endpoints, authentication flows, and business logic.', 1),
    ('owasp-top-10', 'OWASP Top 10', 'Cybersecurity', 'Intermediate', 'Systematic testing against broken access control, injection, cryptographic failures, and SSRF.', 2),
    ('burp-suite', 'Burp Suite', 'Frameworks & Tools', 'Intermediate', 'HTTP/S interception, request tampering with Repeater, Intruder payloads, and session analysis.', 3),
    ('nmap', 'Nmap', 'Networking', 'Intermediate', 'Host discovery, SYN/service version scanning, and NSE script enumeration.', 4),
    ('linux', 'Linux', 'Frameworks & Tools', 'Intermediate', 'Command-line administration, permissions auditing, bash scripting, and hardened lab setups.', 5),
    ('python', 'Python', 'Programming Languages', 'Intermediate', 'Building machine learning workflows, custom enumeration helpers, and security automation scripts.', 6),
    ('network-security', 'Network Security', 'Networking', 'Intermediate', 'Understanding TCP/IP fundamentals, firewall boundaries, segmentation, and service exposure.', 7),
    ('vulnerability-assessment', 'Vulnerability Assessment', 'Penetration Testing', 'Intermediate', 'Identifying, validating, and risk-rating misconfigurations without false-positive noise.', 8),
    ('wireshark', 'Wireshark', 'Networking', 'Intermediate', 'Deep packet inspection, protocol troubleshooting, and credential/traffic hygiene review.', 9),
    ('metasploit', 'Metasploit', 'Penetration Testing', 'Foundational', 'Controlled module verification, post-exploitation understanding, and lab validation.', 10),
    ('security-reporting', 'Security Reporting', 'Cybersecurity', 'Intermediate', 'Translating technical findings into clear executive summaries, reproduction steps, and fixes.', 11)
) as v(slug, name, category_name, proficiency_level, description, display_order)
left join public.skill_categories sc on lower(sc.name) = lower(v.category_name)
on conflict (slug) do nothing;

insert into public.certifications (
  slug,
  name,
  issuing_organization,
  issue_date,
  status_badge,
  description,
  display_order,
  is_enabled
)
values
  (
    'junior-penetration-tester',
    'Junior Penetration Tester',
    'Self-Paced Track',
    '2026',
    'Learning Phase',
    'Active hands-on training in reconnaissance, service enumeration, web exploitation, and structured vulnerability reporting.',
    1,
    true
  ),
  (
    'cjept-offenso',
    'CJEPT (Certified Junior Ethical Penetration Tester)',
    'Offenso Academy',
    '2025',
    'Certified',
    'Practical ethical hacking credential covering network scanning, web vulnerability testing, and post-exploitation fundamentals.',
    2,
    true
  ),
  (
    'snowflake-sql',
    'Snowflake SQL',
    'ICT Academy',
    '2025',
    'Completed',
    'Cloud data warehousing, relational querying, schema design, and structured SQL analytics on the Snowflake platform.',
    3,
    true
  ),
  (
    'devops-fundamentals',
    'DevOps Fundamentals',
    'NeST Digital',
    '2025',
    'Completed',
    'Foundational CI/CD pipelines, version control workflows, container basics, and collaborative delivery practices.',
    4,
    true
  ),
  (
    'secure-web-owasp',
    'Secure Web Application Development: An OWASP Approach',
    'NeST Digital',
    '2025',
    'Completed',
    'Defensive coding standards and remediation techniques mapped directly to OWASP Top 10 web application risks.',
    5,
    true
  )
on conflict (slug) do nothing;

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';
