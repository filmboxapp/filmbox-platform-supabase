import { getSupabaseClient } from '../config/supabase';
import type { DbSearchResultRow } from '../types/database';
import type { MediaItem, SearchFilters } from '../types/domain';
import {
  mapMovieToMediaItem,
  mapSearchRowToMediaItem,
  mapSeriesToMediaItem,
  type MovieWithGenres,
  type SeriesWithGenres,
} from './mappers';

const MOVIE_SEARCH_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, duration, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  movie_genres ( genres ( id, name, slug ) )
`;

const SERIES_SEARCH_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  series_genres ( genres ( id, name, slug ) )
`;

/**
 * Searches published movies and series stored in Supabase PostgreSQL.
 * Uses the trigram-indexed `search_published_catalog` RPC when available,
 * with a clean fallback to parameterized table queries.
 */
export async function searchCatalog(
  filters: SearchFilters,
  limit = 40
): Promise<MediaItem[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const trimmed = filters.query.trim();

  const { data: rpcData, error: rpcError } = await supabase.rpc('search_published_catalog', {
    search_query: trimmed,
    media_filter: filters.mediaType,
    genre_slug: filters.genreSlug,
    result_limit: limit,
    result_offset: 0,
  });

  if (!rpcError && Array.isArray(rpcData)) {
    return (rpcData as DbSearchResultRow[]).map(mapSearchRowToMediaItem);
  }

  // Fallback query path if RPC migration hasn't been executed yet
  const safePattern = trimmed ? `%${trimmed.replace(/[%_,]/g, '')}%` : null;
  const results: MediaItem[] = [];

  if (filters.mediaType === 'all' || filters.mediaType === 'movie') {
    let query = supabase
      .from('movies')
      .select(MOVIE_SEARCH_SELECT)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (safePattern) {
      query = query.or(`title.ilike.${safePattern},description.ilike.${safePattern}`);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Error buscando películas: ${error.message}`);

    const mapped = ((data ?? []) as unknown as MovieWithGenres[]).map(mapMovieToMediaItem);
    results.push(
      ...(filters.genreSlug
        ? mapped.filter((m) => m.genres.some((g) => g.slug === filters.genreSlug))
        : mapped)
    );
  }

  if (filters.mediaType === 'all' || filters.mediaType === 'series') {
    let query = supabase
      .from('series')
      .select(SERIES_SEARCH_SELECT)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (safePattern) {
      query = query.or(`title.ilike.${safePattern},description.ilike.${safePattern}`);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Error buscando series: ${error.message}`);

    const mapped = ((data ?? []) as unknown as SeriesWithGenres[]).map(mapSeriesToMediaItem);
    results.push(
      ...(filters.genreSlug
        ? mapped.filter((s) => s.genres.some((g) => g.slug === filters.genreSlug))
        : mapped)
    );
  }

  return results
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, limit);
}
