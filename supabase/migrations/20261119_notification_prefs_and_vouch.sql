-- SkillForge migration: notification preferences on profiles + peer project_vouches table

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb NOT NULL DEFAULT '{
    "email_shortlist": true,
    "email_messages": true,
    "email_invites": true,
    "email_weekly_digest": false
  }'::jsonb;

CREATE TABLE IF NOT EXISTS public.project_vouches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.organizations_or_projects(id) ON DELETE CASCADE,
  role_id uuid REFERENCES public.roles_needed(id) ON DELETE SET NULL,
  voucher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vouchee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vouched_skills text[] NOT NULL DEFAULT '{}'::text[],
  reliability_rating integer NOT NULL CHECK (reliability_rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_vouches_no_self_vouch CHECK (voucher_id <> vouchee_id),
  CONSTRAINT project_vouches_unique_pair UNIQUE (project_id, voucher_id, vouchee_id)
);

CREATE INDEX IF NOT EXISTS idx_project_vouches_vouchee_id
  ON public.project_vouches(vouchee_id);

CREATE INDEX IF NOT EXISTS idx_project_vouches_project_id
  ON public.project_vouches(project_id);

ALTER TABLE public.project_vouches ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_vouches' AND policyname = 'Anyone can read project vouches'
  ) THEN
    CREATE POLICY "Anyone can read project vouches"
      ON public.project_vouches
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_vouches' AND policyname = 'Authenticated users can insert own vouches'
  ) THEN
    CREATE POLICY "Authenticated users can insert own vouches"
      ON public.project_vouches
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = voucher_id AND voucher_id <> vouchee_id);
  END IF;
END $$;
