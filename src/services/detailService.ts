import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';
import type {
  DbEpisode,
  DbEpisodeSource,
  DbMovieSource,
  DbSeason,
} from '../types/database';
import type { Episode, MediaDetail, MediaType, PlaybackSource, Season } from '../types/domain';
import { getCachedValue, setCachedValue } from '../utils/cache';
import { resolvePlaybackType } from '../utils/playback';
import {
  mapMovieToMediaItem,
  mapSeriesToMediaItem,
  type MovieWithGenres,
  type SeriesWithGenres,
} from './mappers';

const DETAIL_MOVIE_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, duration, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  movie_genres ( genres ( id, name, slug ) ),
  movie_sources ( id, movie_id, playback_url, quality, source_name, source_type, language, priority, is_active, created_at, updated_at )
`;

const DETAIL_SERIES_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  series_genres ( genres ( id, name, slug ) )
`;

interface MovieDetailRow extends MovieWithGenres {
  movie_sources?: DbMovieSource[];
}

interface SeasonWithEpisodes extends DbSeason {
  episodes?: Array<DbEpisode & { episode_sources?: DbEpisodeSource[] }>;
}

function mapMovieSources(sources: DbMovieSource[] | undefined): PlaybackSource[] {
  return (sources ?? [])
    .filter((s) => s.is_active && Boolean(s.playback_url))
    .sort((a, b) => a.priority - b.priority)
    .map((s) => ({
      id: s.id,
      url: s.playback_url,
      quality: s.quality || 'HD',
      sourceName: s.source_name || 'Principal',
      sourceType: resolvePlaybackType(s.playback_url, s.source_type),
      language: s.language || 'ES',
      priority: s.priority,
    }));
}

function mapEpisodeSources(episode: DbEpisode & { episode_sources?: DbEpisodeSource[] }): PlaybackSource[] {
  const mirrorSources: PlaybackSource[] = (episode.episode_sources ?? [])
    .filter((s) => s.is_active && Boolean(s.playback_url))
    .sort((a, b) => a.priority - b.priority)
    .map((s) => ({
      id: s.id,
      url: s.playback_url,
      quality: s.quality || episode.quality || 'HD',
      sourceName: s.source_name || 'Servidor',
      sourceType: resolvePlaybackType(s.playback_url, s.source_type),
      language: s.language || 'ES',
      priority: s.priority,
    }));

  if (episode.playback_url && !mirrorSources.some((s) => s.url === episode.playback_url)) {
    mirrorSources.unshift({
      id: `${episode.id}-primary`,
      url: episode.playback_url,
      quality: episode.quality || 'HD',
      sourceName: 'Principal',
      sourceType: resolvePlaybackType(episode.playback_url, episode.source_type),
      language: 'ES',
      priority: -1,
    });
  }

  return mirrorSources;
}

export async function fetchMediaDetail(
  mediaType: MediaType,
  slug: string,
  options?: { forceRefresh?: boolean }
): Promise<MediaDetail | null> {
  const cacheKey = `detail:${mediaType}:${slug}`;
  if (!options?.forceRefresh) {
    const cached = getCachedValue<MediaDetail>(cacheKey);
    if (cached) return cached;
  }

  const supabase = getSupabaseClient();
  if (!supabase) return null;

  if (mediaType === 'movie') {
    const { data, error } = await supabase
      .from('movies')
      .select(DETAIL_MOVIE_SELECT)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (error) throw new Error(`Error cargando la película: ${error.message}`);
    if (!data) return null;

    const row = data as unknown as MovieDetailRow;
    const base = mapMovieToMediaItem(row);
    const detail: MediaDetail = {
      ...base,
      trailerUrl: row.trailer_url,
      movieSources: mapMovieSources(row.movie_sources),
      seasons: [],
    };

    setCachedValue(cacheKey, detail, env.catalogCacheTtlMs);
    return detail;
  }

  // Series detail with seasons, episodes, and optional mirror sources
  const { data: seriesData, error: seriesError } = await supabase
    .from('series')
    .select(DETAIL_SERIES_SELECT)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (seriesError) throw new Error(`Error cargando la serie: ${seriesError.message}`);
  if (!seriesData) return null;

  const seriesRow = seriesData as unknown as SeriesWithGenres;

  const { data: seasonsData, error: seasonsError } = await supabase
    .from('seasons')
    .select(`
      id, series_id, season_number, title, description, poster_url, release_year, status, created_at, updated_at,
      episodes (
        id, season_id, episode_number, title, description, duration, playback_url,
        source_type, quality, thumbnail_url, status, created_at, updated_at,
        episode_sources ( id, episode_id, playback_url, quality, source_name, source_type, language, priority, is_active, created_at, updated_at )
      )
    `)
    .eq('series_id', seriesRow.id)
    .eq('status', 'published')
    .order('season_number', { ascending: true });

  if (seasonsError) throw new Error(`Error cargando temporadas: ${seasonsError.message}`);

  const seasons: Season[] = ((seasonsData ?? []) as unknown as SeasonWithEpisodes[]).map((se) => {
    const episodes: Episode[] = (se.episodes ?? [])
      .filter((ep) => ep.status === 'published')
      .sort((a, b) => a.episode_number - b.episode_number)
      .map((ep) => ({
        id: ep.id,
        seasonId: ep.season_id,
        episodeNumber: ep.episode_number,
        title: ep.title,
        description: ep.description ?? '',
        duration: ep.duration,
        thumbnailUrl: ep.thumbnail_url,
        quality: ep.quality || 'HD',
        sources: mapEpisodeSources(ep),
      }));

    return {
      id: se.id,
      seriesId: se.series_id,
      seasonNumber: se.season_number,
      title: se.title,
      description: se.description ?? '',
      posterUrl: se.poster_url,
      releaseYear: se.release_year,
      episodes,
    };
  });

  const detail: MediaDetail = {
    ...mapSeriesToMediaItem(seriesRow),
    trailerUrl: seriesRow.trailer_url,
    movieSources: [],
    seasons,
  };

  setCachedValue(cacheKey, detail, env.catalogCacheTtlMs);
  return detail;
}
