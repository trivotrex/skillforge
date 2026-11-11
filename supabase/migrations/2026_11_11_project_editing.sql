-- Project editing: role slots, project metadata, and ownership transfer.

ALTER TABLE public.roles_needed
  ADD COLUMN IF NOT EXISTS open_slots INTEGER NOT NULL DEFAULT 1;

ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS application_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS time_commitment TEXT,
  ADD COLUMN IF NOT EXISTS team_size INTEGER;

-- Ownership transfer needs SECURITY DEFINER because the UPDATE policy keeps
-- creator_id pinned to auth.uid(). This function verifies the caller owns the
-- project, then hands it to the selected teammate and syncs their tier.
CREATE OR REPLACE FUNCTION public.transfer_project_ownership(
  p_project_id UUID,
  p_new_owner_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_tier TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.organizations_or_projects
    WHERE id = p_project_id AND creator_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Only the project owner can transfer ownership.';
  END IF;

  SELECT COALESCE(subscription_tier, 'free')
    INTO next_tier
    FROM public.profiles
    WHERE id = p_new_owner_id;

  UPDATE public.organizations_or_projects
    SET creator_id = p_new_owner_id,
        owner_tier = COALESCE(next_tier, 'free'),
        is_pro_highlighted = COALESCE(next_tier, 'free') = 'pro'
    WHERE id = p_project_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.transfer_project_ownership(UUID, UUID) TO authenticated;
