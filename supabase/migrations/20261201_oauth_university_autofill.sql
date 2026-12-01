-- ============================================================================
-- SkillForge: Google OAuth University-Only Guard & Onboarding Autofill Support
-- ============================================================================
-- Note: In Supabase Dashboard -> Authentication -> Providers -> Google,
-- enable the Google provider and add /auth/callback to Redirect URLs.

CREATE OR REPLACE FUNCTION public.handle_new_user_with_domain()
RETURNS trigger AS $$
DECLARE
  email_domain TEXT;
  matched_univ_id TEXT;
  auth_provider TEXT;
  is_academic_tld BOOLEAN;
  is_commercial BOOLEAN;
  is_admin BOOLEAN;
BEGIN
  IF NEW.email IS NULL OR POSITION('@' IN NEW.email) = 0 THEN
    RETURN NEW;
  END IF;

  email_domain := lower(split_part(NEW.email, '@', 2));
  auth_provider := lower(COALESCE(NEW.raw_app_meta_data->>'provider', 'email'));
  is_admin := lower(NEW.email) IN ('na.bonafena@gmail.com');

  SELECT u.id INTO matched_univ_id
  FROM public.universities u, unnest(u.domains) AS d
  WHERE email_domain = d OR email_domain LIKE ('%.' || d)
  LIMIT 1;

  is_academic_tld := (
    email_domain LIKE '%.ac.id' OR
    email_domain LIKE '%.edu' OR
    email_domain LIKE '%.ac.uk' OR
    email_domain LIKE '%.edu.sg' OR
    email_domain LIKE '%.edu.my' OR
    email_domain LIKE '%.edu.au' OR
    email_domain LIKE '%.edu.ph' OR
    email_domain LIKE '%.edu.cn' OR
    email_domain LIKE '%.ac.jp' OR
    email_domain LIKE '%.ac.kr' OR
    email_domain LIKE '%.edu.tw' OR
    email_domain LIKE '%.edu.hk' OR
    email_domain LIKE '%.edu.vn' OR
    email_domain LIKE '%.ac.nz' OR
    email_domain LIKE '%.edu.pk' OR
    email_domain LIKE '%.edu.in'
  );

  is_commercial := email_domain IN (
    'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.id',
    'hotmail.com', 'outlook.com', 'live.com', 'icloud.com',
    'proton.me', 'protonmail.com', 'aol.com'
  );

  -- Do not provision a campus profile for personal commercial accounts (unless admin).
  IF NOT is_admin AND (is_commercial OR (matched_univ_id IS NULL AND NOT is_academic_tld)) THEN
    RETURN NEW;
  END IF;

  -- For Google OAuth sign-ups, leave full_name empty until the student accepts
  -- or declines the recommended autofill during /onboarding.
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
    CASE
      WHEN auth_provider = 'google' THEN ''
      ELSE COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), '')
    END,
    NEW.email,
    matched_univ_id,
    COALESCE(NEW.raw_user_meta_data->>'major', ''),
    COALESCE((NEW.raw_user_meta_data->>'cohort_year')::integer, EXTRACT(YEAR FROM CURRENT_DATE)::integer),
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_with_domain();

DROP TRIGGER IF EXISTS on_auth_user_created_university ON auth.users;
