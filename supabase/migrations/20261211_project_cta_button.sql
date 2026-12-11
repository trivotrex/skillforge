-- Optional custom external action button (label + URL) for projects & poster announcements
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS cta_label text,
  ADD COLUMN IF NOT EXISTS cta_url text;
