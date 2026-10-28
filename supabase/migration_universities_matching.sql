-- ====================================================================
-- SKILLFORGE: Supabase PostgreSQL Migration Script
-- University Domain Matching, Multi-Tenancy Scoping & Workmates Engine
-- Project: tcahgsqthimjpqwiyjan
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

-- Seed Universities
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
  ('univ-telkom', 'Telkom University', 'Tel-U', ARRAY['telkomuniversity.ac.id', 'student.telkomuniversity.ac.id'], 'Bandung, Jawa Barat', 'bg-red-600 text-white border-red-700'),
  ('univ-campus', 'National Campus Network (Demo & Sandbox)', 'Campus', ARRAY['campus.ac.id', 'skillforge.edu'], 'Indonesia', 'bg-emerald-600 text-white border-emerald-700')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    short_name = EXCLUDED.short_name,
    domains = EXCLUDED.domains,
    city = EXCLUDED.city,
    badge_color = EXCLUDED.badge_color;

-- 3. ENHANCE PROFILES TABLE
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS college_email TEXT,
  ADD COLUMN IF NOT EXISTS university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS faculty TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT,
  ADD COLUMN IF NOT EXISTS telegram_handle TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS is_available_for_workmates BOOLEAN DEFAULT TRUE;

-- 4. ENHANCE PROJECTS TABLE
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_cross_campus BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS application_deadline TIMESTAMPTZ;

-- 5. ENHANCE APPLICATIONS TABLE
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 6. INVITATIONS TABLE (Talent Directory Workmate Invitations)
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.organizations_or_projects(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles_needed(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  custom_message TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_invitation UNIQUE (role_id, candidate_id)
);

-- 7. INDEXES
CREATE INDEX IF NOT EXISTS idx_profiles_university_id ON public.profiles(university_id);
CREATE INDEX IF NOT EXISTS idx_projects_university_id ON public.organizations_or_projects(university_id);
CREATE INDEX IF NOT EXISTS idx_projects_cross_campus ON public.organizations_or_projects(is_cross_campus);
CREATE INDEX IF NOT EXISTS idx_invitations_candidate ON public.invitations(candidate_id);
CREATE INDEX IF NOT EXISTS idx_invitations_inviter ON public.invitations(inviter_id);

-- 8. ROW LEVEL SECURITY (RLS) FOR NEW TABLES
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'universities' AND policyname = 'Universities are viewable by all users'
  ) THEN
    CREATE POLICY "Universities are viewable by all users" ON public.universities FOR SELECT USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'invitations' AND policyname = 'Candidates and inviters can view invitations'
  ) THEN
    CREATE POLICY "Candidates and inviters can view invitations" ON public.invitations FOR SELECT
    USING (auth.uid() = candidate_id OR auth.uid() = inviter_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'invitations' AND policyname = 'Project leads can insert invitations'
  ) THEN
    CREATE POLICY "Project leads can insert invitations" ON public.invitations FOR INSERT
    WITH CHECK (auth.uid() = inviter_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'invitations' AND policyname = 'Candidates can update invitation status'
  ) THEN
    CREATE POLICY "Candidates can update invitation status" ON public.invitations FOR UPDATE
    USING (auth.uid() = candidate_id)
    WITH CHECK (auth.uid() = candidate_id);
  END IF;
END $$;

-- 9. AUTOMATIC DOMAIN MATCH TRIGGER ON AUTH SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user_with_domain()
RETURNS trigger AS $$
DECLARE
  email_domain TEXT;
  matched_univ_id TEXT;
BEGIN
  -- Extract domain from email (e.g. 'adrian@student.ub.ac.id' -> 'student.ub.ac.id')
  email_domain := lower(split_part(NEW.email, '@', 2));

  -- Match against registered universities using unnest
  SELECT u.id INTO matched_univ_id
  FROM public.universities u, unnest(u.domains) AS d
  WHERE email_domain = d OR email_domain LIKE ('%.' || d)
  LIMIT 1;

  -- Insert profile with auto-matched university
  INSERT INTO public.profiles (
    id,
    full_name,
    college_email,
    university_id,
    major,
    cohort_year,
    skill_tags,
    bio,
    portfolio_url,
    is_available_for_workmates
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    matched_univ_id,
    COALESCE(NEW.raw_user_meta_data->>'major', ''),
    COALESCE((NEW.raw_user_meta_data->>'cohort_year')::integer, 2024),
    ARRAY[]::TEXT[],
    '',
    '',
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET college_email = EXCLUDED.college_email,
      university_id = COALESCE(EXCLUDED.university_id, public.profiles.university_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Rebind trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_with_domain();
