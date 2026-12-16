-- Enforce maximum length limits for project titles and descriptions.
-- Uses NOT VALID so new inserts and updates are enforced immediately without
-- failing on any legacy rows that might already exceed the cap.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'projects_title_length_check'
  ) THEN
    ALTER TABLE public.organizations_or_projects
      ADD CONSTRAINT projects_title_length_check
      CHECK (char_length(btrim(title)) BETWEEN 1 AND 120) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'projects_description_length_check'
  ) THEN
    ALTER TABLE public.organizations_or_projects
      ADD CONSTRAINT projects_description_length_check
      CHECK (char_length(btrim(description)) BETWEEN 1 AND 3000) NOT VALID;
  END IF;
END $$;
