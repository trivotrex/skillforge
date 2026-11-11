-- ====================================================================
-- SKILLFORGE: Complete Master Database Setup
-- Project Ref: tcahgsqthimjpqwiyjan
-- Run this in Supabase Dashboard -> SQL Editor -> Click 'Run'
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. UNIVERSITIES TABLE
CREATE TABLE IF NOT EXISTS public.universities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  domains TEXT[] NOT NULL,
  city TEXT NOT NULL,
  logo_url TEXT,
  badge_color TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- Pre-seed Indonesian Universities
INSERT INTO public.universities (id, name, short_name, domains, city, badge_color)
VALUES
  ('univ-ui', 'Universitas Indonesia', 'UI', ARRAY['ui.ac.id', 'mhs.ui.ac.id', 'alumni.ui.ac.id'], 'Depok, Jawa Barat', 'bg-yellow-500 text-yellow-950 border-yellow-600'),
  ('univ-itb', 'Institut Teknologi Bandung', 'ITB', ARRAY['itb.ac.id', 'mahasiswa.itb.ac.id'], 'Bandung, Jawa Barat', 'bg-sky-600 text-white border-sky-700'),
  ('univ-ugm', 'Universitas Gadjah Mada', 'UGM', ARRAY['ugm.ac.id', 'mail.ugm.ac.id'], 'Yogyakarta, D.I. Yogyakarta', 'bg-amber-700 text-white border-amber-800'),
  ('univ-binus', 'Bina Nusantara University', 'BINUS', ARRAY['binus.ac.id', 'binus.edu'], 'Jakarta Barat, DKI Jakarta', 'bg-orange-500 text-white border-orange-600'),
  ('univ-ub', 'Universitas Brawijaya', 'UB', ARRAY['ub.ac.id', 'student.ub.ac.id'], 'Malang, Jawa Timur', 'bg-indigo-700 text-white border-indigo-800'),
  ('univ-its', 'Institut Teknologi Sepuluh Nopember', 'ITS', ARRAY['its.ac.id', 'student.its.ac.id'], 'Surabaya, Jawa Timur', 'bg-blue-600 text-white border-blue-700'),
  ('univ-unpad', 'Universitas Padjadjaran', 'UNPAD', ARRAY['unpad.ac.id', 'mail.unpad.ac.id'], 'Sumedang, Jawa Barat', 'bg-yellow-600 text-white border-yellow-700'),
  ('univ-unair', 'Universitas Airlangga', 'UNAIR', ARRAY['unair.ac.id', 'alumni.unair.ac.id'], 'Surabaya, Jawa Timur', 'bg-amber-600 text-white border-amber-700'),
  ('univ-telkom', 'Telkom University', 'Tel-U', ARRAY['telkomuniversity.ac.id', 'student.telkomuniversity.ac.id'], 'Bandung, Jawa Barat', 'bg-red-600 text-white border-red-700')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    short_name = EXCLUDED.short_name,
    domains = EXCLUDED.domains,
    city = EXCLUDED.city,
    badge_color = EXCLUDED.badge_color;

-- 3. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  college_email TEXT,
  university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  major TEXT NOT NULL DEFAULT '',
  faculty TEXT,
  whatsapp_number TEXT,
  telegram_handle TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  cohort_year INTEGER NOT NULL DEFAULT 2024,
  skill_tags TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  banner_url TEXT DEFAULT '',
  is_available_for_workmates BOOLEAN DEFAULT true,
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'plus', 'pro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ensure all columns exist if table was already present
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS college_email TEXT,
  ADD COLUMN IF NOT EXISTS university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS faculty TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
  ADD COLUMN IF NOT EXISTS telegram_handle TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS is_available_for_workmates BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS subscription_tier TEXT NOT NULL DEFAULT 'free';

-- 4. ORGANIZATIONS OR PROJECTS TABLE
CREATE TABLE IF NOT EXISTS public.organizations_or_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  is_cross_campus BOOLEAN DEFAULT false,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Student Project',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
  owner_tier TEXT NOT NULL DEFAULT 'free' CHECK (owner_tier IN ('free', 'plus', 'pro')),
  is_pro_highlighted BOOLEAN NOT NULL DEFAULT false,
  application_deadline TIMESTAMPTZ,
  time_commitment TEXT,
  team_size INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_cross_campus BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS owner_tier TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS is_pro_highlighted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS application_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS time_commitment TEXT,
  ADD COLUMN IF NOT EXISTS team_size INTEGER;

-- 5. ROLES NEEDED TABLE
CREATE TABLE IF NOT EXISTS public.roles_needed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organizations_or_projects(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Filled')),
  open_slots INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. APPLICATIONS TABLE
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

-- 7. WORKMATE INVITATIONS TABLE
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organizations_or_projects(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles_needed(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  custom_message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. INDEXES FOR HIGH SPEED MATCHMAKING
CREATE INDEX IF NOT EXISTS idx_universities_domains ON public.universities USING GIN (domains);
CREATE INDEX IF NOT EXISTS idx_profiles_university ON public.profiles(university_id);
CREATE INDEX IF NOT EXISTS idx_profiles_workmate ON public.profiles(is_available_for_workmates);
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON public.profiles USING GIN (skill_tags);
CREATE INDEX IF NOT EXISTS idx_projects_univ ON public.organizations_or_projects(university_id);
CREATE INDEX IF NOT EXISTS idx_projects_cross ON public.organizations_or_projects(is_cross_campus);
CREATE INDEX IF NOT EXISTS idx_invitations_candidate ON public.invitations(candidate_id);
CREATE INDEX IF NOT EXISTS idx_invitations_inviter ON public.invitations(inviter_id);

-- 9. AUTOMATIC DOMAIN MATCHING TRIGGER ON USER SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user_university()
RETURNS TRIGGER AS $$
DECLARE
  email_domain TEXT;
  matched_univ_id TEXT;
BEGIN
  IF NEW.email IS NOT NULL AND POSITION('@' IN NEW.email) > 0 THEN
    email_domain := LOWER(SPLIT_PART(NEW.email, '@', 2));
    
    SELECT u.id INTO matched_univ_id
    FROM public.universities u, unnest(u.domains) AS d
    WHERE email_domain = d OR email_domain LIKE ('%.' || d)
    LIMIT 1;

    INSERT INTO public.profiles (id, college_email, full_name, university_id)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)),
      matched_univ_id
    )
    ON CONFLICT (id) DO UPDATE
    SET college_email = EXCLUDED.college_email,
        university_id = COALESCE(EXCLUDED.university_id, public.profiles.university_id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created_university ON auth.users;
CREATE TRIGGER on_auth_user_created_university
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_university();

-- 10. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations_or_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles_needed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Universities read policy
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Universities are viewable by everyone') THEN
    CREATE POLICY "Universities are viewable by everyone" ON public.universities FOR SELECT USING (true);
  END IF;
END $$;

-- Profiles read/write policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public profiles viewable by everyone') THEN
    CREATE POLICY "Public profiles viewable by everyone" ON public.profiles FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert their own profile') THEN
    CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update their own profile') THEN
    CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- Projects read/write policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Projects are viewable by everyone') THEN
    CREATE POLICY "Projects are viewable by everyone" ON public.organizations_or_projects FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated users can create projects') THEN
    CREATE POLICY "Authenticated users can create projects" ON public.organizations_or_projects FOR INSERT WITH CHECK (auth.uid() = creator_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Creators can update their own projects') THEN
    CREATE POLICY "Creators can update their own projects" ON public.organizations_or_projects FOR UPDATE USING (auth.uid() = creator_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Creators can delete their own projects') THEN
    CREATE POLICY "Creators can delete their own projects" ON public.organizations_or_projects FOR DELETE USING (auth.uid() = creator_id);
  END IF;
END $$;

-- Roles read/write policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Roles viewable by everyone') THEN
    CREATE POLICY "Roles viewable by everyone" ON public.roles_needed FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Project creators can manage roles') THEN
    CREATE POLICY "Project creators can manage roles" ON public.roles_needed FOR ALL USING (
      EXISTS (SELECT 1 FROM public.organizations_or_projects WHERE id = project_id AND creator_id = auth.uid())
    );
  END IF;
END $$;

-- Applications policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Applicants can view and insert own applications') THEN
    CREATE POLICY "Applicants can view and insert own applications" ON public.applications FOR ALL USING (auth.uid() = applicant_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Project leaders can view and update applications') THEN
    CREATE POLICY "Project leaders can view and update applications" ON public.applications FOR ALL USING (
      EXISTS (
        SELECT 1 FROM public.roles_needed r
        JOIN public.organizations_or_projects p ON p.id = r.project_id
        WHERE r.id = role_id AND p.creator_id = auth.uid()
      )
    );
  END IF;
END $$;

-- Invitations policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Candidates and inviters can view invitations') THEN
    CREATE POLICY "Candidates and inviters can view invitations" ON public.invitations FOR ALL USING (
      auth.uid() = candidate_id OR auth.uid() = inviter_id
    );
  END IF;
END $$;
