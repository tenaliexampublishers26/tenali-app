-- ==============================================================================
-- TENALI POST: User Suggestions Table
-- 20261202_008_suggestions.sql
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT,
  user_name TEXT NOT NULL DEFAULT 'Aspirant',
  user_email TEXT NOT NULL DEFAULT '',
  user_phone TEXT NOT NULL DEFAULT '',
  user_location TEXT NOT NULL DEFAULT '',
  user_role TEXT NOT NULL DEFAULT 'student',
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_suggestions_created_at
  ON public.suggestions (created_at DESC);

ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone authenticated can insert suggestions" ON public.suggestions;
CREATE POLICY "Anyone authenticated can insert suggestions"
  ON public.suggestions
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can read and delete suggestions" ON public.suggestions;
CREATE POLICY "Admins can read and delete suggestions"
  ON public.suggestions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
