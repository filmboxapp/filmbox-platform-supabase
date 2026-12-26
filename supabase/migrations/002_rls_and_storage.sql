-- =============================================================================
-- FILMBOX — Migration 002: Row Level Security (RLS), RPCs & Storage Buckets
-- Security Principles:
--   1. Public (anon) can ONLY read published catalog data and active sections.
--   2. Zero anonymous writes anywhere in database or Storage.
--   3. Future FILMBOX ADMIN authenticates via Supabase Auth + admin_profiles.
--   4. No service_role key is ever exposed to the browser.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Admin Role Helper Functions (SECURITY DEFINER to avoid recursive RLS)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_filmbox_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.user_id = auth.uid()
      AND ap.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.has_admin_role(allowed_roles public.admin_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles ap
    WHERE ap.user_id = auth.uid()
      AND ap.is_active = TRUE
      AND ap.role = ANY(allowed_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.is_filmbox_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_filmbox_admin() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.has_admin_role(public.admin_role[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_admin_role(public.admin_role[]) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- Enable RLS on ALL tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movie_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movie_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episode_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_section_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- genres policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "genres_public_read" ON public.genres;
CREATE POLICY "genres_public_read" ON public.genres
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "genres_admin_write" ON public.genres;
CREATE POLICY "genres_admin_write" ON public.genres
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- movies policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "movies_public_read_published" ON public.movies;
CREATE POLICY "movies_public_read_published" ON public.movies
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_filmbox_admin());

DROP POLICY IF EXISTS "movies_admin_insert" ON public.movies;
CREATE POLICY "movies_admin_insert" ON public.movies
  FOR INSERT TO authenticated
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

DROP POLICY IF EXISTS "movies_admin_update" ON public.movies;
CREATE POLICY "movies_admin_update" ON public.movies
  FOR UPDATE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

DROP POLICY IF EXISTS "movies_admin_delete" ON public.movies;
CREATE POLICY "movies_admin_delete" ON public.movies
  FOR DELETE TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- series policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "series_public_read_published" ON public.series;
CREATE POLICY "series_public_read_published" ON public.series
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_filmbox_admin());

DROP POLICY IF EXISTS "series_admin_write" ON public.series;
CREATE POLICY "series_admin_write" ON public.series
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- movie_genres & series_genres policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "movie_genres_public_read" ON public.movie_genres;
CREATE POLICY "movie_genres_public_read" ON public.movie_genres
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.movies m WHERE m.id = movie_id AND m.status = 'published')
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "movie_genres_admin_write" ON public.movie_genres;
CREATE POLICY "movie_genres_admin_write" ON public.movie_genres
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

DROP POLICY IF EXISTS "series_genres_public_read" ON public.series_genres;
CREATE POLICY "series_genres_public_read" ON public.series_genres
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.series s WHERE s.id = series_id AND s.status = 'published')
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "series_genres_admin_write" ON public.series_genres;
CREATE POLICY "series_genres_admin_write" ON public.series_genres
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- movie_sources policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "movie_sources_public_read_active" ON public.movie_sources;
CREATE POLICY "movie_sources_public_read_active" ON public.movie_sources
  FOR SELECT TO anon, authenticated
  USING (
    (is_active = TRUE AND EXISTS (
      SELECT 1 FROM public.movies m WHERE m.id = movie_id AND m.status = 'published'
    ))
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "movie_sources_admin_write" ON public.movie_sources;
CREATE POLICY "movie_sources_admin_write" ON public.movie_sources
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- seasons policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "seasons_public_read_published" ON public.seasons;
CREATE POLICY "seasons_public_read_published" ON public.seasons
  FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND EXISTS (
      SELECT 1 FROM public.series s WHERE s.id = series_id AND s.status = 'published'
    ))
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "seasons_admin_write" ON public.seasons;
CREATE POLICY "seasons_admin_write" ON public.seasons
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- episodes & episode_sources policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "episodes_public_read_published" ON public.episodes;
CREATE POLICY "episodes_public_read_published" ON public.episodes
  FOR SELECT TO anon, authenticated
  USING (
    (status = 'published' AND EXISTS (
      SELECT 1
      FROM public.seasons se
      JOIN public.series s ON s.id = se.series_id
      WHERE se.id = season_id
        AND se.status = 'published'
        AND s.status = 'published'
    ))
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "episodes_admin_write" ON public.episodes;
CREATE POLICY "episodes_admin_write" ON public.episodes
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

DROP POLICY IF EXISTS "episode_sources_public_read_active" ON public.episode_sources;
CREATE POLICY "episode_sources_public_read_active" ON public.episode_sources
  FOR SELECT TO anon, authenticated
  USING (
    (is_active = TRUE AND EXISTS (
      SELECT 1
      FROM public.episodes e
      JOIN public.seasons se ON se.id = e.season_id
      JOIN public.series s ON s.id = se.series_id
      WHERE e.id = episode_id
        AND e.status = 'published'
        AND se.status = 'published'
        AND s.status = 'published'
    ))
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "episode_sources_admin_write" ON public.episode_sources;
CREATE POLICY "episode_sources_admin_write" ON public.episode_sources
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- home_sections & home_section_items policies
-- Curators + editors + super_admins can organize the home screen.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "home_sections_public_read_active" ON public.home_sections;
CREATE POLICY "home_sections_public_read_active" ON public.home_sections
  FOR SELECT TO anon, authenticated
  USING (is_active = TRUE OR public.is_filmbox_admin());

DROP POLICY IF EXISTS "home_sections_admin_write" ON public.home_sections;
CREATE POLICY "home_sections_admin_write" ON public.home_sections
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor', 'curator']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor', 'curator']::public.admin_role[]));

DROP POLICY IF EXISTS "home_section_items_public_read" ON public.home_section_items;
CREATE POLICY "home_section_items_public_read" ON public.home_section_items
  FOR SELECT TO anon, authenticated
  USING (
    (
      EXISTS (SELECT 1 FROM public.home_sections hs WHERE hs.id = section_id AND hs.is_active = TRUE)
      AND (
        (movie_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.movies m WHERE m.id = movie_id AND m.status = 'published'))
        OR
        (series_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.series s WHERE s.id = series_id AND s.status = 'published'))
      )
    )
    OR public.is_filmbox_admin()
  );

DROP POLICY IF EXISTS "home_section_items_admin_write" ON public.home_section_items;
CREATE POLICY "home_section_items_admin_write" ON public.home_section_items
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin', 'editor', 'curator']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin', 'editor', 'curator']::public.admin_role[]));

-- -----------------------------------------------------------------------------
-- admin_profiles & admin_audit_logs policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "admin_profiles_read_own_or_super" ON public.admin_profiles;
CREATE POLICY "admin_profiles_read_own_or_super" ON public.admin_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin']::public.admin_role[])
  );

DROP POLICY IF EXISTS "admin_profiles_super_write" ON public.admin_profiles;
CREATE POLICY "admin_profiles_super_write" ON public.admin_profiles
  FOR ALL TO authenticated
  USING (public.has_admin_role(ARRAY['super_admin']::public.admin_role[]))
  WITH CHECK (public.has_admin_role(ARRAY['super_admin']::public.admin_role[]));

DROP POLICY IF EXISTS "admin_audit_logs_read_admin" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_read_admin" ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_filmbox_admin());

DROP POLICY IF EXISTS "admin_audit_logs_insert_admin" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_insert_admin" ON public.admin_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_filmbox_admin());

-- -----------------------------------------------------------------------------
-- Unified Search RPC (Movies + Series, Published Only)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.search_published_catalog(
  search_query TEXT DEFAULT '',
  media_filter TEXT DEFAULT 'all',
  genre_slug TEXT DEFAULT NULL,
  result_limit INTEGER DEFAULT 30,
  result_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  media_type TEXT,
  title TEXT,
  slug TEXT,
  description TEXT,
  poster_url TEXT,
  backdrop_url TEXT,
  release_year INTEGER,
  rating NUMERIC(3,1),
  quality TEXT,
  duration INTEGER,
  availability_label TEXT,
  created_at TIMESTAMPTZ,
  rank_score REAL
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH normalized AS (
    SELECT trim(COALESCE(search_query, '')) AS q,
           lower(trim(COALESCE(media_filter, 'all'))) AS mf,
           NULLIF(trim(COALESCE(genre_slug, '')), '') AS gs
  ),
  combined AS (
    SELECT
      m.id,
      'movie'::TEXT AS media_type,
      m.title,
      m.slug,
      m.description,
      m.poster_url,
      m.backdrop_url,
      m.release_year,
      m.rating,
      m.quality,
      m.duration,
      m.availability_label,
      m.created_at,
      CASE
        WHEN n.q = '' THEN 1.0::REAL
        ELSE GREATEST(
          similarity(m.title, n.q),
          CASE WHEN m.title ILIKE '%' || n.q || '%' THEN 0.85 ELSE 0.0 END,
          CASE WHEN m.description ILIKE '%' || n.q || '%' THEN 0.35 ELSE 0.0 END
        )::REAL
      END AS rank_score
    FROM public.movies m, normalized n
    WHERE m.status = 'published'
      AND (n.mf IN ('all', 'movie', 'movies'))
      AND (
        n.q = ''
        OR m.title ILIKE '%' || n.q || '%'
        OR m.description ILIKE '%' || n.q || '%'
        OR m.title % n.q
      )
      AND (
        n.gs IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.movie_genres mg
          JOIN public.genres g ON g.id = mg.genre_id
          WHERE mg.movie_id = m.id AND g.slug = n.gs
        )
      )

    UNION ALL

    SELECT
      s.id,
      'series'::TEXT AS media_type,
      s.title,
      s.slug,
      s.description,
      s.poster_url,
      s.backdrop_url,
      s.release_year,
      s.rating,
      s.quality,
      NULL::INTEGER AS duration,
      s.availability_label,
      s.created_at,
      CASE
        WHEN n.q = '' THEN 1.0::REAL
        ELSE GREATEST(
          similarity(s.title, n.q),
          CASE WHEN s.title ILIKE '%' || n.q || '%' THEN 0.85 ELSE 0.0 END,
          CASE WHEN s.description ILIKE '%' || n.q || '%' THEN 0.35 ELSE 0.0 END
        )::REAL
      END AS rank_score
    FROM public.series s, normalized n
    WHERE s.status = 'published'
      AND (n.mf IN ('all', 'series'))
      AND (
        n.q = ''
        OR s.title ILIKE '%' || n.q || '%'
        OR s.description ILIKE '%' || n.q || '%'
        OR s.title % n.q
      )
      AND (
        n.gs IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.series_genres sg
          JOIN public.genres g ON g.id = sg.genre_id
          WHERE sg.series_id = s.id AND g.slug = n.gs
        )
      )
  )
  SELECT *
  FROM combined
  ORDER BY rank_score DESC, rating DESC NULLS LAST, created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(result_limit, 30), 1), 100)
  OFFSET GREATEST(COALESCE(result_offset, 0), 0);
$$;

GRANT EXECUTE ON FUNCTION public.search_published_catalog(TEXT, TEXT, TEXT, INTEGER, INTEGER) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- Supabase Storage Buckets (Public Read, Admin-Only Write)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('posters', 'posters', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('backdrops', 'backdrops', TRUE, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('thumbnails', 'thumbnails', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "filmbox_storage_public_read" ON storage.objects;
CREATE POLICY "filmbox_storage_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('posters', 'backdrops', 'thumbnails'));

DROP POLICY IF EXISTS "filmbox_storage_admin_insert" ON storage.objects;
CREATE POLICY "filmbox_storage_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('posters', 'backdrops', 'thumbnails')
    AND public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[])
  );

DROP POLICY IF EXISTS "filmbox_storage_admin_update" ON storage.objects;
CREATE POLICY "filmbox_storage_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('posters', 'backdrops', 'thumbnails')
    AND public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[])
  )
  WITH CHECK (
    bucket_id IN ('posters', 'backdrops', 'thumbnails')
    AND public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[])
  );

DROP POLICY IF EXISTS "filmbox_storage_admin_delete" ON storage.objects;
CREATE POLICY "filmbox_storage_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('posters', 'backdrops', 'thumbnails')
    AND public.has_admin_role(ARRAY['super_admin', 'editor']::public.admin_role[])
  );
