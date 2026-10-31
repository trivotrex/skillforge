-- ====================================================================
-- SkillForge Database Migration & QA Audit Fixes
-- 1. Cleanup QA test records & disposable guerrilla mail accounts
-- 2. Audit student bios for authentic collegiate experience
-- 3. Database Triggers:
--    a) Cascading project closure -> sets all child roles to 'Closed'
--    b) Application guard -> blocks inserts if project or role is closed
--    c) Role autofill -> marks role as 'Filled' when application is Accepted
-- ====================================================================

-- 1. DELETE QA TEST APPLICATION, ROLE & PROJECT
DELETE FROM public.applications 
WHERE id = 'faaa6466-4fbd-41b8-881e-a4599a6277f0' 
   OR message ILIKE '%TEST%';

DELETE FROM public.roles_needed 
WHERE id = '7c4adbcf-de33-4642-93f0-266f8c71ac03' 
   OR role_title ILIKE '%TEST%';

DELETE FROM public.organizations_or_projects 
WHERE id = '8d0164d2-ef10-40ef-846b-e30d4b75eace' 
   OR title ILIKE '%TEST%';

-- 2. DELETE DISPOSABLE GUERRILLA MAIL DOMAIN USERS
DELETE FROM public.profiles
WHERE college_email ILIKE '%@sharklasers.com'
   OR college_email ILIKE '%@guerrillamail.com'
   OR college_email ILIKE '%@guerrillamailblock.com'
   OR college_email ILIKE '%@grr.la'
   OR college_email ILIKE '%@guerrillamail.biz'
   OR college_email ILIKE '%@guerrillamail.org'
   OR college_email ILIKE '%@guerrillamail.de'
   OR college_email ILIKE '%@spam4.me';

-- 3. FIX UNREALISTIC TALENT BIO (REPLACE 10+ YEARS EXPERIENCE FOR 2026 STUDENT)
UPDATE public.profiles
SET 
  bio = 'Informatics undergraduate & full-stack developer passionate about building campus-scale web platforms, student developer tools, and intuitive UI/UX design. Finalist in regional campus hackathons.',
  cohort_year = 2026,
  skill_tags = ARRAY['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design', 'Python']
WHERE college_email ILIKE '%nbonafena%';

-- 4. TRIGGER: CASCADING PROJECT CLOSURE TO CHILD ROLES
-- When an organizations_or_projects status is updated to 'Closed', automatically close/fill all its child roles.
CREATE OR REPLACE FUNCTION public.handle_project_closure_cascade()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Closed' AND (OLD.status IS DISTINCT FROM 'Closed') THEN
    UPDATE public.roles_needed
    SET status = 'Filled'
    WHERE project_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_cascade_project_closure ON public.organizations_or_projects;
CREATE TRIGGER trg_cascade_project_closure
AFTER UPDATE OF status ON public.organizations_or_projects
FOR EACH ROW
EXECUTE FUNCTION public.handle_project_closure_cascade();

-- 5. TRIGGER: BLOCK APPLICATIONS FOR CLOSED ROLES OR CLOSED PROJECTS
-- Prevents race conditions or direct API inserts from applying to closed roles/projects.
CREATE OR REPLACE FUNCTION public.guard_application_submission()
RETURNS TRIGGER AS $$
DECLARE
  v_role_status TEXT;
  v_project_status TEXT;
BEGIN
  SELECT r.status, p.status INTO v_role_status, v_project_status
  FROM public.roles_needed r
  JOIN public.organizations_or_projects p ON p.id = r.project_id
  WHERE r.id = NEW.role_id;

  IF v_role_status IS NULL OR v_project_status IS NULL THEN
    RAISE EXCEPTION 'Associated role or project does not exist.';
  END IF;

  IF v_project_status <> 'Open' THEN
    RAISE EXCEPTION 'Cannot apply: The parent project is closed and no longer accepting applications.';
  END IF;

  IF v_role_status <> 'Open' THEN
    RAISE EXCEPTION 'Cannot apply: This position is closed or already filled.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_guard_application_submission ON public.applications;
CREATE TRIGGER trg_guard_application_submission
BEFORE INSERT ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.guard_application_submission();

-- 6. TRIGGER: AUTO-CLOSE / FILL ROLE WHEN APPLICANT IS ACCEPTED
-- When a project creator marks an application as 'Accepted', update the role to 'Filled'.
CREATE OR REPLACE FUNCTION public.handle_application_accepted_fill_role()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted') THEN
    UPDATE public.roles_needed
    SET status = 'Filled'
    WHERE id = NEW.role_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_handle_application_accepted ON public.applications;
CREATE TRIGGER trg_handle_application_accepted
AFTER UPDATE OF status ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.handle_application_accepted_fill_role();
