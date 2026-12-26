/**
 * Database row types matching supabase/migrations/001_initial_schema.sql.
 * Shared contract with the future standalone FILMBOX ADMIN project.
 */

export type ContentStatus = 'draft' | 'published' | 'archived';

export type HomeSectionType =
  | 'manual'
  | 'recent'
  | 'trending'
  | 'movies'
  | 'series'
  | 'genre';

export type PlaybackSourceType = 'mp4' | 'hls' | 'embed';

export type AdminRole = 'super_admin' | 'editor' | 'curator';

export interface DbGenre {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface DbMovie {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number | null;
  rating: number | null;
  quality: string;
  duration: number | null;
  availability_label: string;
  is_trending: boolean;
  trailer_url: string | null;
  status: ContentStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbSeries {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number | null;
  rating: number | null;
  quality: string;
  availability_label: string;
  is_trending: boolean;
  trailer_url: string | null;
  status: ContentStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbMovieSource {
  id: string;
  movie_id: string;
  playback_url: string;
  quality: string;
  source_name: string;
  source_type: PlaybackSourceType;
  language: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbSeason {
  id: string;
  series_id: string;
  season_number: number;
  title: string;
  description: string;
  poster_url: string | null;
  release_year: number | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface DbEpisode {
  id: string;
  season_id: string;
  episode_number: number;
  title: string;
  description: string;
  duration: number | null;
  playback_url: string | null;
  source_type: PlaybackSourceType;
  quality: string;
  thumbnail_url: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface DbEpisodeSource {
  id: string;
  episode_id: string;
  playback_url: string;
  quality: string;
  source_name: string;
  source_type: PlaybackSourceType;
  language: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbHomeSection {
  id: string;
  title: string;
  slug: string;
  section_type: HomeSectionType;
  genre_id: string | null;
  display_order: number;
  max_items: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbHomeSectionItem {
  id: string;
  section_id: string;
  movie_id: string | null;
  series_id: string | null;
  display_order: number;
  created_at: string;
}

export interface DbSearchResultRow {
  id: string;
  media_type: 'movie' | 'series';
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number | null;
  rating: number | null;
  quality: string;
  duration: number | null;
  availability_label: string;
  created_at: string;
  rank_score: number;
}
