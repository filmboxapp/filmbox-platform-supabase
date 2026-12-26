import type { DbGenre, DbMovie, DbSearchResultRow, DbSeries } from '../types/database';
import type { Genre, MediaItem } from '../types/domain';

export function mapGenreRow(row: Pick<DbGenre, 'id' | 'name' | 'slug'>): Genre {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

export interface MovieWithGenres extends DbMovie {
  movie_genres?: Array<{ genres: Pick<DbGenre, 'id' | 'name' | 'slug'> | null }>;
}

export interface SeriesWithGenres extends DbSeries {
  series_genres?: Array<{ genres: Pick<DbGenre, 'id' | 'name' | 'slug'> | null }>;
}

export function mapMovieToMediaItem(row: MovieWithGenres): MediaItem {
  const genres: Genre[] = (row.movie_genres ?? [])
    .map((entry) => entry.genres)
    .filter((g): g is Pick<DbGenre, 'id' | 'name' | 'slug'> => Boolean(g))
    .map(mapGenreRow);

  return {
    id: row.id,
    mediaType: 'movie',
    title: row.title,
    slug: row.slug,
    description: row.description ?? '',
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    releaseYear: row.release_year,
    rating: row.rating !== null ? Number(row.rating) : null,
    quality: row.quality || 'HD',
    duration: row.duration,
    availabilityLabel: row.availability_label || 'Disponible',
    isTrending: Boolean(row.is_trending),
    createdAt: row.created_at,
    genres,
  };
}

export function mapSeriesToMediaItem(row: SeriesWithGenres): MediaItem {
  const genres: Genre[] = (row.series_genres ?? [])
    .map((entry) => entry.genres)
    .filter((g): g is Pick<DbGenre, 'id' | 'name' | 'slug'> => Boolean(g))
    .map(mapGenreRow);

  return {
    id: row.id,
    mediaType: 'series',
    title: row.title,
    slug: row.slug,
    description: row.description ?? '',
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    releaseYear: row.release_year,
    rating: row.rating !== null ? Number(row.rating) : null,
    quality: row.quality || 'HD',
    duration: null,
    availabilityLabel: row.availability_label || 'Disponible',
    isTrending: Boolean(row.is_trending),
    createdAt: row.created_at,
    genres,
  };
}

export function mapSearchRowToMediaItem(row: DbSearchResultRow): MediaItem {
  return {
    id: row.id,
    mediaType: row.media_type,
    title: row.title,
    slug: row.slug,
    description: row.description ?? '',
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    releaseYear: row.release_year,
    rating: row.rating !== null ? Number(row.rating) : null,
    quality: row.quality || 'HD',
    duration: row.duration,
    availabilityLabel: row.availability_label || 'Disponible',
    isTrending: false,
    createdAt: row.created_at,
    genres: [],
  };
}
