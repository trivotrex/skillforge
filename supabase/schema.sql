-- ====================================================================
-- SKILLFORGE: Supabase PostgreSQL Database Migration Script
-- Internal Campus Skill-Matching & Project Recruitment Platform
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CREATE TABLES

-- Table 1: Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  major TEXT NOT NULL DEFAULT '',
  cohort_year INTEGER NOT NULL DEFAULT 2024,
  skill_tags TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  banner_url TEXT DEFAULT '',
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'plus', 'pro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 2: Organizations or Projects
CREATE TABLE IF NOT EXISTS public.organizations_or_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Student Project', 'Club/UKM', 'Campus Event')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
  owner_tier TEXT NOT NULL DEFAULT 'free' CHECK (owner_tier IN ('free', 'plus', 'pro')),
  is_pro_highlighted BOOLEAN NOT NULL DEFAULT false,
  application_deadline TIMESTAMPTZ,
  time_commitment TEXT,
  team_size INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 3: Roles Needed (Sub-positions under projects/orgs)
CREATE TABLE IF NOT EXISTS public.roles_needed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organizations_or_projects(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Filled')),
  open_slots INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Table 4: Applications
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.roles_needed(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Shortlisted', 'Accepted', 'Declined', 'Rejected', 'Withdrawn')),
  applicant_tier TEXT NOT NULL DEFAULT 'free' CHECK (applicant_tier IN ('free', 'plus', 'pro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_applicant_per_role UNIQUE (role_id, applicant_id)
);

-- 3. INDEXES FOR HIGH QUERY PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_profiles_major ON public.profiles(major);
CREATE INDEX IF NOT EXISTS idx_projects_creator ON public.organizations_or_projects(creator_id);
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.organizations_or_projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.organizations_or_projects(status);
CREATE INDEX IF NOT EXISTS idx_roles_project_id ON public.roles_needed(project_id);
CREATE INDEX IF NOT EXISTS idx_roles_status ON public.roles_needed(status);
CREATE INDEX IF NOT EXISTS idx_applications_role_id ON public.applications(role_id);
CREATE INDEX IF NOT EXISTS idx_applications_applicant_id ON public.applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications(status);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations_or_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles_needed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- Profiles Policies
-- -------------------------------------------------------------
-- Anyone authenticated can view student profiles
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

-- Users can insert their own profile upon signing up
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Users can update only their own profile
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- -------------------------------------------------------------
-- Organizations / Projects Policies
-- -------------------------------------------------------------
-- Anyone can view projects
CREATE POLICY "Projects are viewable by everyone"
  ON public.organizations_or_projects FOR SELECT
  USING (true);

-- Authenticated users can create projects where they are creator
CREATE POLICY "Authenticated users can create projects"
  ON public.organizations_or_projects FOR INSERT
  WITH CHECK (auth.uid() = creator_id);

-- Project creators can update their own projects
CREATE POLICY "Project creators can update their projects"
  ON public.organizations_or_projects FOR UPDATE
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

-- Project creators can delete their own projects
CREATE POLICY "Project creators can delete their projects"
  ON public.organizations_or_projects FOR DELETE
  USING (auth.uid() = creator_id);

-- -------------------------------------------------------------
-- Roles Needed Policies
-- -------------------------------------------------------------
-- Anyone can view roles needed
CREATE POLICY "Roles are viewable by everyone"
  ON public.roles_needed FOR SELECT
  USING (true);

-- Project creators can insert roles for their own projects
CREATE POLICY "Project creators can insert roles"
  ON public.roles_needed FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organizations_or_projects
      WHERE id = roles_needed.project_id
        AND creator_id = auth.uid()
    )
  );

-- Project creators can update roles for their own projects
CREATE POLICY "Project creators can update roles"
  ON public.roles_needed FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.organizations_or_projects
      WHERE id = roles_needed.project_id
        AND creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.organizations_or_projects
      WHERE id = roles_needed.project_id
        AND creator_id = auth.uid()
    )
  );

-- Project creators can delete roles for their own projects
CREATE POLICY "Project creators can delete roles"
  ON public.roles_needed FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.organizations_or_projects
      WHERE id = roles_needed.project_id
        AND creator_id = auth.uid()
    )
  );

-- -------------------------------------------------------------
-- Applications Policies
-- -------------------------------------------------------------
-- Applicants can view their own applications
CREATE POLICY "Applicants can view their own applications"
  ON public.applications FOR SELECT
  USING (auth.uid() = applicant_id);

-- Project creators can view applications for roles in their projects
CREATE POLICY "Project creators can view applications for their projects"
  ON public.applications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.roles_needed r
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE r.id = applications.role_id
        AND p.creator_id = auth.uid()
    )
  );

-- Authenticated users can insert applications with themselves as applicant
CREATE POLICY "Authenticated users can submit applications"
  ON public.applications FOR INSERT
  WITH CHECK (auth.uid() = applicant_id);

-- Project creators can update application status (e.g., Accept or Reject)
CREATE POLICY "Project creators can update application status"
  ON public.applications FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.roles_needed r
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE r.id = applications.role_id
        AND p.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.roles_needed r
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE r.id = applications.role_id
        AND p.creator_id = auth.uid()
    )
  );

-- 5. AUTOMATIC PROFILE INITIALIZATION TRIGGER
-- When a user signs up via Supabase Auth, a profile row is created automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, major, cohort_year, skill_tags, bio, portfolio_url)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'major', ''),
    COALESCE((new.raw_user_meta_data->>'cohort_year')::integer, EXTRACT(YEAR FROM CURRENT_DATE)::integer),
    ARRAY[]::TEXT[],
    '',
    ''
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger definition
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- OPTIONAL SAMPLE SEED DATA
-- (Run this if you want realistic test data pre-loaded into Supabase)
-- Note: Replace dummy user UUIDs if linking with actual auth.users
-- ====================================================================
/*
-- Example sample projects:
INSERT INTO public.organizations_or_projects (id, creator_id, title, description, category, status)
VALUES
  ('11111111-1111-1111-1111-111111111111', auth.uid(), 'Campus Autonomous Drone System', 'Building an obstacle-avoiding quadcopter for the National Robotics Competition (KRI). Seeking students passionate about embedded systems and computer vision.', 'Student Project', 'Open'),
  ('22222222-2222-2222-2222-222222222222', auth.uid(), 'Dies Natalis 2026 Music & Arts Festival', 'Annual university cultural festival expecting 5,000+ attendees. Looking for creative designers, web engineers for ticket booking, and sponsorship managers.', 'Campus Event', 'Open'),
  ('33333333-3333-3333-3333-333333333333', auth.uid(), 'Google Developer Student Club (GDSC) - Campus Solution', 'Developing an open-source campus food rescue app connecting university dining halls with local communities.', 'Club/UKM', 'Open');
*/
