-- =============================================================================
-- FILMBOX — Migration 001: Initial Relational Schema
-- Database: PostgreSQL (Supabase)
-- Purpose: Core catalog tables, series hierarchy, playback sources, dynamic
--          home sections, and admin RBAC scaffolding for future FILMBOX ADMIN.
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'content_status') THEN
    CREATE TYPE public.content_status AS ENUM ('draft', 'published', 'archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'home_section_type') THEN
    CREATE TYPE public.home_section_type AS ENUM (
      'manual',
      'recent',
      'trending',
      'movies',
      'series',
      'genre'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'playback_source_type') THEN
    CREATE TYPE public.playback_source_type AS ENUM ('mp4', 'hls', 'embed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_role') THEN
    CREATE TYPE public.admin_role AS ENUM ('super_admin', 'editor', 'curator');
  END IF;
END$$;

-- -----------------------------------------------------------------------------
-- Trigger helper: keep updated_at synchronized
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Trigger helper: stamp published_at when status transitions to 'published'
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_published_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN
    NEW.published_at = COALESCE(NEW.published_at, NOW());
  END IF;
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- Table: genres
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.genres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(trim(name)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: movies
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  poster_url TEXT,
  backdrop_url TEXT,
  release_year INTEGER CHECK (release_year IS NULL OR (release_year >= 1888 AND release_year <= 2100)),
  rating NUMERIC(3,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
  quality TEXT NOT NULL DEFAULT 'HD' CHECK (char_length(trim(quality)) > 0),
  duration INTEGER CHECK (duration IS NULL OR duration > 0), -- duration in minutes
  availability_label TEXT NOT NULL DEFAULT 'Disponible',
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  trailer_url TEXT,
  status public.content_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: series
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT NOT NULL DEFAULT '',
  poster_url TEXT,
  backdrop_url TEXT,
  release_year INTEGER CHECK (release_year IS NULL OR (release_year >= 1888 AND release_year <= 2100)),
  rating NUMERIC(3,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
  quality TEXT NOT NULL DEFAULT 'HD' CHECK (char_length(trim(quality)) > 0),
  availability_label TEXT NOT NULL DEFAULT 'Disponible',
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  trailer_url TEXT,
  status public.content_status NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Join tables: movie_genres & series_genres
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movie_genres (
  movie_id UUID NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  genre_id UUID NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (movie_id, genre_id)
);

CREATE TABLE IF NOT EXISTS public.series_genres (
  series_id UUID NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  genre_id UUID NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (series_id, genre_id)
);

-- -----------------------------------------------------------------------------
-- Table: movie_sources
-- Multi-source / multi-quality playback links for movies
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movie_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id UUID NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  playback_url TEXT NOT NULL CHECK (char_length(trim(playback_url)) > 0),
  quality TEXT NOT NULL DEFAULT 'HD' CHECK (char_length(trim(quality)) > 0),
  source_name TEXT NOT NULL DEFAULT 'Principal',
  source_type public.playback_source_type NOT NULL DEFAULT 'mp4',
  language TEXT NOT NULL DEFAULT 'ES',
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: seasons
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id UUID NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL CHECK (season_number > 0),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  poster_url TEXT,
  release_year INTEGER CHECK (release_year IS NULL OR (release_year >= 1888 AND release_year <= 2100)),
  status public.content_status NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (series_id, season_number)
);

-- -----------------------------------------------------------------------------
-- Table: episodes
-- Primary playback_url kept directly on episodes as requested, with optional
-- episode_sources table below for multi-mirror / multi-quality admin support.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  episode_number INTEGER NOT NULL CHECK (episode_number > 0),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  duration INTEGER CHECK (duration IS NULL OR duration > 0), -- minutes
  playback_url TEXT,
  source_type public.playback_source_type NOT NULL DEFAULT 'mp4',
  quality TEXT NOT NULL DEFAULT 'HD',
  thumbnail_url TEXT,
  status public.content_status NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (season_id, episode_number)
);

-- -----------------------------------------------------------------------------
-- Table: episode_sources (optional mirror sources per episode)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.episode_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id UUID NOT NULL REFERENCES public.episodes(id) ON DELETE CASCADE,
  playback_url TEXT NOT NULL CHECK (char_length(trim(playback_url)) > 0),
  quality TEXT NOT NULL DEFAULT 'HD',
  source_name TEXT NOT NULL DEFAULT 'Principal',
  source_type public.playback_source_type NOT NULL DEFAULT 'mp4',
  language TEXT NOT NULL DEFAULT 'ES',
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: home_sections
-- Dynamically drives the horizontal carousels on FILMBOX Home screen.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.home_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  section_type public.home_section_type NOT NULL DEFAULT 'manual',
  genre_id UUID REFERENCES public.genres(id) ON DELETE SET NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  max_items INTEGER NOT NULL DEFAULT 20 CHECK (max_items > 0 AND max_items <= 100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT home_sections_genre_consistency CHECK (
    (section_type = 'genre' AND genre_id IS NOT NULL) OR
    (section_type <> 'genre')
  )
);

-- -----------------------------------------------------------------------------
-- Table: home_section_items
-- Ordered manual curation rows referencing EITHER a movie OR a series.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.home_section_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES public.home_sections(id) ON DELETE CASCADE,
  movie_id UUID REFERENCES public.movies(id) ON DELETE CASCADE,
  series_id UUID REFERENCES public.series(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT home_section_items_exactly_one_target CHECK (
    ((movie_id IS NOT NULL)::int + (series_id IS NOT NULL)::int) = 1
  )
);

-- Prevent duplicate entries inside the same section
CREATE UNIQUE INDEX IF NOT EXISTS uq_home_section_items_movie
  ON public.home_section_items (section_id, movie_id)
  WHERE movie_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_home_section_items_series
  ON public.home_section_items (section_id, series_id)
  WHERE series_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Table: admin_profiles (Scaffolding for future FILMBOX ADMIN project)
-- Viewers NEVER create accounts; this table exclusively gates admin users.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  role public.admin_role NOT NULL DEFAULT 'editor',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: admin_audit_logs (Ready for future FILMBOX ADMIN actions)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete', 'publish', 'unpublish', 'reorder')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Performance & Search Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_movies_status_created ON public.movies (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movies_status_trending ON public.movies (status, is_trending, rating DESC);
CREATE INDEX IF NOT EXISTS idx_movies_title_trgm ON public.movies USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_series_status_created ON public.series (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_series_status_trending ON public.series (status, is_trending, rating DESC);
CREATE INDEX IF NOT EXISTS idx_series_title_trgm ON public.series USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_movie_genres_genre ON public.movie_genres (genre_id, movie_id);
CREATE INDEX IF NOT EXISTS idx_series_genres_genre ON public.series_genres (genre_id, series_id);

CREATE INDEX IF NOT EXISTS idx_movie_sources_movie_active ON public.movie_sources (movie_id, is_active, priority);
CREATE INDEX IF NOT EXISTS idx_seasons_series_num ON public.seasons (series_id, season_number);
CREATE INDEX IF NOT EXISTS idx_episodes_season_num ON public.episodes (season_id, episode_number);
CREATE INDEX IF NOT EXISTS idx_episode_sources_ep_active ON public.episode_sources (episode_id, is_active, priority);

CREATE INDEX IF NOT EXISTS idx_home_sections_active_order ON public.home_sections (is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_home_section_items_sec_order ON public.home_section_items (section_id, display_order);

-- -----------------------------------------------------------------------------
-- Attach Triggers
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_genres_updated_at ON public.genres;
CREATE TRIGGER trg_genres_updated_at BEFORE UPDATE ON public.genres
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_movies_updated_at ON public.movies;
CREATE TRIGGER trg_movies_updated_at BEFORE UPDATE ON public.movies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_movies_published_at ON public.movies;
CREATE TRIGGER trg_movies_published_at BEFORE INSERT OR UPDATE ON public.movies
  FOR EACH ROW EXECUTE FUNCTION public.sync_published_at();

DROP TRIGGER IF EXISTS trg_series_updated_at ON public.series;
CREATE TRIGGER trg_series_updated_at BEFORE UPDATE ON public.series
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_series_published_at ON public.series;
CREATE TRIGGER trg_series_published_at BEFORE INSERT OR UPDATE ON public.series
  FOR EACH ROW EXECUTE FUNCTION public.sync_published_at();

DROP TRIGGER IF EXISTS trg_movie_sources_updated_at ON public.movie_sources;
CREATE TRIGGER trg_movie_sources_updated_at BEFORE UPDATE ON public.movie_sources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_seasons_updated_at ON public.seasons;
CREATE TRIGGER trg_seasons_updated_at BEFORE UPDATE ON public.seasons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_episodes_updated_at ON public.episodes;
CREATE TRIGGER trg_episodes_updated_at BEFORE UPDATE ON public.episodes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_episode_sources_updated_at ON public.episode_sources;
CREATE TRIGGER trg_episode_sources_updated_at BEFORE UPDATE ON public.episode_sources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_home_sections_updated_at ON public.home_sections;
CREATE TRIGGER trg_home_sections_updated_at BEFORE UPDATE ON public.home_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_admin_profiles_updated_at ON public.admin_profiles;
CREATE TRIGGER trg_admin_profiles_updated_at BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
