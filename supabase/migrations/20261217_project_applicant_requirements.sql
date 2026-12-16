-- Optional project-level applicant document/link requirements (e.g. cv, portfolio, github, linkedin)
-- Phone / WhatsApp number is always required when applying to a role.
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS required_applicant_fields text[] DEFAULT '{}';
