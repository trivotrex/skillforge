-- ====================================================================
-- SkillForge Database Migration: In-App Application Messages Thread
-- Allows project creators and applicants to message each other in-app
-- once an application has been Shortlisted or Accepted.
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.application_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.application_messages ENABLE ROW LEVEL SECURITY;

-- 1. SELECT Policy:
-- Only the applicant OR the project creator can view messages for a Shortlisted or Accepted application.
DROP POLICY IF EXISTS "Allow creator and applicant to view messages" ON public.application_messages;
CREATE POLICY "Allow creator and applicant to view messages"
ON public.application_messages FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.roles_needed r ON r.id = a.role_id
    JOIN public.organizations_or_projects p ON p.id = r.project_id
    WHERE a.id = application_messages.application_id
      AND a.status IN ('Shortlisted', 'Accepted')
      AND (auth.uid() = a.applicant_id OR auth.uid() = p.creator_id)
  )
);

-- 2. INSERT Policy:
-- Must be authenticated, matching sender_id, and belonging to the Shortlisted/Accepted application.
DROP POLICY IF EXISTS "Allow creator and applicant to insert messages" ON public.application_messages;
CREATE POLICY "Allow creator and applicant to insert messages"
ON public.application_messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.roles_needed r ON r.id = a.role_id
    JOIN public.organizations_or_projects p ON p.id = r.project_id
    WHERE a.id = application_messages.application_id
      AND a.status IN ('Shortlisted', 'Accepted')
      AND (auth.uid() = a.applicant_id OR auth.uid() = p.creator_id)
  )
);
