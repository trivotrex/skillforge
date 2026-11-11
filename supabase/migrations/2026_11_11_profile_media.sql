-- Profile media: avatar and wide profile banner.
-- Storage is optional; the app falls back to compressed data URLs.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT '';

-- Optional public bucket for uploaded profile images.
INSERT INTO storage.buckets (id, name, public)
VALUES ('profiles', 'profiles', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Profile images are publicly readable'
  ) THEN
    CREATE POLICY "Profile images are publicly readable"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'profiles');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Students can upload their own profile images'
  ) THEN
    CREATE POLICY "Students can upload their own profile images"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'profiles' AND auth.uid() IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Students can replace their own profile images'
  ) THEN
    CREATE POLICY "Students can replace their own profile images"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'profiles' AND auth.uid() IS NOT NULL);
  END IF;
END $$;
