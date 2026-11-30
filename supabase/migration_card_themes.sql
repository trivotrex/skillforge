-- Add custom paid Card Themes & stackable Visual FX Add-Ons to organizations_or_projects
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS card_theme TEXT NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS card_effects TEXT[] NOT NULL DEFAULT '{}';

COMMENT ON COLUMN public.organizations_or_projects.card_theme IS
  'Card visual theme ID (default, ember-forge, aurora-veil, gilded-royal, cyber-neon, hologram-prism, sakura-silk, midnight-cosmos). Paid for users, free for admins.';

COMMENT ON COLUMN public.organizations_or_projects.card_effects IS
  'Stackable animation/FX add-on IDs (glisten, neon-glow, animated-border, shimmer-foil, floating-sparks, starfield-twinkle, aurora-wave, tilt-3d).';
