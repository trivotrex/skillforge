-- ============================================================================
-- SkillForge Chat Security, Trust & Safety, and UX Upgrade Migration
-- ============================================================================
-- Defense-in-depth architecture:
--   * TLS in transit + PostgreSQL/Supabase encryption at rest (NO client E2EE)
--   * Strict participant-only RLS on conversations, conversation_participants,
--     and messages
--   * Private storage bucket (chat-attachments) with 10 MB limit & MIME allowlist
--   * Trust & safety tables: chat_reports, blocked_users, admin_audit_logs
--   * Preserves all existing rows from public.application_messages via idempotent
--     backfill into conversations / conversation_participants / messages
-- ============================================================================

-- 1. Widen public.applications.status to support 'Interviewing' alongside existing states
ALTER TABLE public.applications
  DROP CONSTRAINT IF EXISTS applications_status_check;

ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN (
    'Pending',
    'Shortlisted',
    'Interviewing',
    'Accepted',
    'Declined',
    'Rejected',
    'Withdrawn'
  ));

-- 2. Core normalized chat tables
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.organizations_or_projects(id) ON DELETE SET NULL,
  role_id UUID REFERENCES public.roles_needed(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ,
  last_message_preview TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'applicant', 'member')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_read_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'attachment')),
  content TEXT NOT NULL DEFAULT '',
  attachment_path TEXT,
  attachment_name TEXT,
  attachment_mime TEXT,
  attachment_size INTEGER CHECK (attachment_size IS NULL OR (attachment_size > 0 AND attachment_size <= 10485760)),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Update comment on legacy table (no longer E2EE for new messages)
COMMENT ON COLUMN public.application_messages.content IS
  'Legacy application message table. New messages are stored in public.messages over TLS + encryption at rest with strict RLS.';

-- 3. Trust, Safety & Moderation tables
CREATE TABLE IF NOT EXISTS public.blocked_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT blocked_users_no_self_block CHECK (blocker_id <> blocked_id),
  CONSTRAINT blocked_users_unique_pair UNIQUE (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS public.chat_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (reason IN (
    'scam_phishing',
    'harassment',
    'spam',
    'unpaid_misleading_scope'
  )),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  report_id UUID REFERENCES public.chat_reports(id) ON DELETE SET NULL,
  action TEXT NOT NULL DEFAULT 'view_reported_thread',
  accessed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created_desc
  ON public.messages(conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_application_created_desc
  ON public.messages(application_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_user_active
  ON public.conversation_participants(user_id, is_active, conversation_id);

CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at
  ON public.conversations(last_message_at DESC NULLS LAST);

CREATE INDEX IF NOT EXISTS idx_conversations_project_id
  ON public.conversations(project_id);

CREATE INDEX IF NOT EXISTS idx_blocked_users_blocker
  ON public.blocked_users(blocker_id, blocked_id);

CREATE INDEX IF NOT EXISTS idx_blocked_users_blocked
  ON public.blocked_users(blocked_id, blocker_id);

CREATE INDEX IF NOT EXISTS idx_chat_reports_conversation
  ON public.chat_reports(conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_chat_reports_status
  ON public.chat_reports(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_conversation
  ON public.admin_audit_logs(conversation_id, accessed_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin
  ON public.admin_audit_logs(admin_id, accessed_at DESC);

-- Also index legacy table for backward compatibility
CREATE INDEX IF NOT EXISTS idx_application_messages_app_created_desc
  ON public.application_messages(application_id, created_at DESC);

-- 5. Backfill existing conversations & messages from applications + application_messages
--    (Idempotent: safe to re-run without duplicating or losing messages)
INSERT INTO public.conversations (application_id, project_id, role_id, created_by, created_at, updated_at)
SELECT
  a.id,
  r.project_id,
  a.role_id,
  p.creator_id,
  a.created_at,
  COALESCE(a.updated_at, a.created_at)
FROM public.applications a
JOIN public.roles_needed r ON r.id = a.role_id
JOIN public.organizations_or_projects p ON p.id = r.project_id
WHERE a.status IN ('Shortlisted', 'Interviewing', 'Accepted')
   OR EXISTS (SELECT 1 FROM public.application_messages am WHERE am.application_id = a.id)
ON CONFLICT (application_id) DO NOTHING;

INSERT INTO public.conversation_participants (conversation_id, user_id, role, is_active, joined_at)
SELECT c.id, p.creator_id, 'owner', true, c.created_at
FROM public.conversations c
JOIN public.applications a ON a.id = c.application_id
JOIN public.roles_needed r ON r.id = a.role_id
JOIN public.organizations_or_projects p ON p.id = r.project_id
ON CONFLICT (conversation_id, user_id) DO NOTHING;

INSERT INTO public.conversation_participants (conversation_id, user_id, role, is_active, joined_at)
SELECT c.id, a.applicant_id, 'applicant', true, c.created_at
FROM public.conversations c
JOIN public.applications a ON a.id = c.application_id
ON CONFLICT (conversation_id, user_id) DO NOTHING;

INSERT INTO public.messages (id, conversation_id, application_id, sender_id, message_type, content, created_at)
SELECT
  am.id,
  c.id,
  am.application_id,
  am.sender_id,
  'text',
  am.content,
  COALESCE(am.created_at, timezone('utc'::text, now()))
FROM public.application_messages am
JOIN public.conversations c ON c.application_id = am.application_id
ON CONFLICT (id) DO NOTHING;

UPDATE public.conversations c
SET
  last_message_at = sub.last_at,
  last_message_preview = CASE
    WHEN sub.last_content LIKE 'sf-e2ee:v1:%' THEN '[Legacy encrypted message]'
    ELSE LEFT(sub.last_content, 160)
  END,
  updated_at = COALESCE(sub.last_at, c.updated_at)
FROM (
  SELECT DISTINCT ON (conversation_id)
    conversation_id,
    created_at AS last_at,
    content AS last_content
  FROM public.messages
  ORDER BY conversation_id, created_at DESC
) sub
WHERE c.id = sub.conversation_id
  AND (c.last_message_at IS NULL OR c.last_message_at < sub.last_at);

-- 6. Trigger to keep conversations.last_message_at & preview updated on insert
CREATE OR REPLACE FUNCTION public.touch_conversation_on_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.conversations
  SET
    last_message_at = NEW.created_at,
    last_message_preview = CASE
      WHEN NEW.message_type = 'attachment' AND COALESCE(NULLIF(trim(NEW.content), ''), '') = ''
        THEN COALESCE('Attachment: ' || NEW.attachment_name, 'Attachment')
      ELSE LEFT(NEW.content, 160)
    END,
    updated_at = timezone('utc'::text, now())
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_conversation_on_message ON public.messages;
CREATE TRIGGER trg_touch_conversation_on_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_conversation_on_message();

-- 7. Security Helper Functions (SECURITY DEFINER to avoid recursive RLS)
CREATE OR REPLACE FUNCTION public.is_active_conversation_participant(conv_id UUID, uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants cp
    WHERE cp.conversation_id = conv_id
      AND cp.user_id = uid
      AND cp.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_blocked_between(user_a UUID, user_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.blocked_users b
    WHERE (b.blocker_id = user_a AND b.blocked_id = user_b)
       OR (b.blocker_id = user_b AND b.blocked_id = user_a)
  );
$$;

CREATE OR REPLACE FUNCTION public.conversation_has_block(conv_id UUID, uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants other_cp
    JOIN public.blocked_users b
      ON (b.blocker_id = uid AND b.blocked_id = other_cp.user_id)
      OR (b.blocker_id = other_cp.user_id AND b.blocked_id = uid)
    WHERE other_cp.conversation_id = conv_id
      AND other_cp.user_id <> uid
      AND other_cp.is_active = true
  );
$$;

-- 8. Enable Row Level Security on all chat & safety tables
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- RLS: conversations
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants can view their conversations" ON public.conversations;
CREATE POLICY "Participants can view their conversations"
  ON public.conversations FOR SELECT
  USING (public.is_active_conversation_participant(id, auth.uid()));

DROP POLICY IF EXISTS "Participants can insert conversations for their applications" ON public.conversations;
CREATE POLICY "Participants can insert conversations for their applications"
  ON public.conversations FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND application_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.applications a
      JOIN public.roles_needed r ON r.id = a.role_id
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE a.id = conversations.application_id
        AND a.status IN ('Shortlisted', 'Interviewing', 'Accepted')
        AND (auth.uid() = a.applicant_id OR auth.uid() = p.creator_id)
        AND NOT public.is_blocked_between(a.applicant_id, p.creator_id)
    )
  );

DROP POLICY IF EXISTS "Participants can update their conversations" ON public.conversations;
CREATE POLICY "Participants can update their conversations"
  ON public.conversations FOR UPDATE
  USING (public.is_active_conversation_participant(id, auth.uid()))
  WITH CHECK (public.is_active_conversation_participant(id, auth.uid()));

-- ---------------------------------------------------------------------------
-- RLS: conversation_participants
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants can view co-participants" ON public.conversation_participants;
CREATE POLICY "Participants can view co-participants"
  ON public.conversation_participants FOR SELECT
  USING (public.is_active_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "Participants can update own read receipt" ON public.conversation_participants;
CREATE POLICY "Participants can update own read receipt"
  ON public.conversation_participants FOR UPDATE
  USING (user_id = auth.uid() AND is_active = true)
  WITH CHECK (user_id = auth.uid() AND is_active = true);

-- ---------------------------------------------------------------------------
-- RLS: messages
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants can view thread messages" ON public.messages;
CREATE POLICY "Participants can view thread messages"
  ON public.messages FOR SELECT
  USING (public.is_active_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "Active unblocked participants can insert messages" ON public.messages;
CREATE POLICY "Active unblocked participants can insert messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND message_type IN ('text', 'attachment')
    AND public.is_active_conversation_participant(conversation_id, auth.uid())
    AND NOT public.conversation_has_block(conversation_id, auth.uid())
  );

-- Note: No UPDATE or DELETE policies on public.messages to preserve dispute audit integrity.

-- ---------------------------------------------------------------------------
-- RLS: blocked_users
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view blocks involving them" ON public.blocked_users;
CREATE POLICY "Users can view blocks involving them"
  ON public.blocked_users FOR SELECT
  USING (auth.uid() = blocker_id OR auth.uid() = blocked_id);

DROP POLICY IF EXISTS "Users can block others" ON public.blocked_users;
CREATE POLICY "Users can block others"
  ON public.blocked_users FOR INSERT
  WITH CHECK (auth.uid() = blocker_id AND blocker_id <> blocked_id);

DROP POLICY IF EXISTS "Users can unblock others" ON public.blocked_users;
CREATE POLICY "Users can unblock others"
  ON public.blocked_users FOR DELETE
  USING (auth.uid() = blocker_id);

-- ---------------------------------------------------------------------------
-- RLS: chat_reports
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants can submit chat reports" ON public.chat_reports;
CREATE POLICY "Participants can submit chat reports"
  ON public.chat_reports FOR INSERT
  WITH CHECK (
    auth.uid() = reporter_id
    AND public.is_active_conversation_participant(conversation_id, auth.uid())
  );

DROP POLICY IF EXISTS "Reporters can view their own reports" ON public.chat_reports;
CREATE POLICY "Reporters can view their own reports"
  ON public.chat_reports FOR SELECT
  USING (
    auth.uid() = reporter_id
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com'
  );

-- ---------------------------------------------------------------------------
-- RLS: admin_audit_logs
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Only super admin can view audit logs" ON public.admin_audit_logs;
CREATE POLICY "Only super admin can view audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

DROP POLICY IF EXISTS "Only super admin can insert audit logs" ON public.admin_audit_logs;
CREATE POLICY "Only super admin can insert audit logs"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

-- Also tighten legacy application_messages RLS to support Interviewing + enforce blocks
DROP POLICY IF EXISTS "Allow creator and applicant to view messages" ON public.application_messages;
CREATE POLICY "Allow creator and applicant to view messages"
  ON public.application_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      JOIN public.roles_needed r ON r.id = a.role_id
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE a.id = application_messages.application_id
        AND a.status IN ('Shortlisted', 'Interviewing', 'Accepted')
        AND (auth.uid() = a.applicant_id OR auth.uid() = p.creator_id)
    )
  );

DROP POLICY IF EXISTS "Allow creator and applicant to insert messages" ON public.application_messages;
CREATE POLICY "Allow creator and applicant to insert messages"
  ON public.application_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.applications a
      JOIN public.roles_needed r ON r.id = a.role_id
      JOIN public.organizations_or_projects p ON p.id = r.project_id
      WHERE a.id = application_messages.application_id
        AND a.status IN ('Shortlisted', 'Interviewing', 'Accepted')
        AND (auth.uid() = a.applicant_id OR auth.uid() = p.creator_id)
        AND NOT public.is_blocked_between(a.applicant_id, p.creator_id)
    )
  );

-- 9. Private Storage Bucket for Chat Attachments (NEVER public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-attachments',
  'chat-attachments',
  false,
  10485760,
  ARRAY[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: Only active conversation participants can access objects under `<conversation_id>/*`.
-- Signed URLs are minted server-side after membership verification.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Chat participants can read their conversation attachments'
  ) THEN
    CREATE POLICY "Chat participants can read their conversation attachments"
      ON storage.objects FOR SELECT
      USING (
        bucket_id = 'chat-attachments'
        AND auth.uid() IS NOT NULL
        AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_active_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid())
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Chat participants can upload their conversation attachments'
  ) THEN
    CREATE POLICY "Chat participants can upload their conversation attachments"
      ON storage.objects FOR INSERT
      WITH CHECK (
        bucket_id = 'chat-attachments'
        AND auth.uid() IS NOT NULL
        AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_active_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid())
        AND NOT public.conversation_has_block(((storage.foldername(name))[1])::uuid, auth.uid())
      );
  END IF;
END $$;

-- 10. Enable Supabase Realtime on messages and conversation_participants
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'conversation_participants'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_participants;
  END IF;
EXCEPTION
  WHEN undefined_object THEN
    -- supabase_realtime publication may not exist in local/vanilla Postgres
    NULL;
END $$;
