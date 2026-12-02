-- ==============================================================================
-- TENALI POST: Home Hero Carousel Banners & Public Storage Bucket
-- 20261202_006_home_banners.sql
-- ==============================================================================

-- 1. Create home_banners table
CREATE TABLE IF NOT EXISTS public.home_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'announcement'
    CHECK (category IN ('topper', 'festival', 'announcement')),
  image_url TEXT NOT NULL,
  storage_path TEXT,
  action_type TEXT NOT NULL DEFAULT 'none'
    CHECK (action_type IN ('none', 'url', 'screen')),
  action_target TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_home_banners_active_order
  ON public.home_banners (is_active, display_order ASC, created_at DESC);

ALTER TABLE public.home_banners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active home banners" ON public.home_banners;
CREATE POLICY "Public can read active home banners"
  ON public.home_banners
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage home banners" ON public.home_banners;
CREATE POLICY "Admins can manage home banners"
  ON public.home_banners
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. Create public Storage bucket "home-banners"
INSERT INTO storage.buckets (id, name, public)
VALUES ('home-banners', 'home-banners', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public can view home-banners images" ON storage.objects;
CREATE POLICY "Public can view home-banners images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'home-banners');

DROP POLICY IF EXISTS "Admins can upload home-banners images" ON storage.objects;
CREATE POLICY "Admins can upload home-banners images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'home-banners' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update home-banners images" ON storage.objects;
CREATE POLICY "Admins can update home-banners images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'home-banners' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete home-banners images" ON storage.objects;
CREATE POLICY "Admins can delete home-banners images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'home-banners' AND public.is_admin());
