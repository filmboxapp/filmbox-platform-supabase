import type { HomeSectionType, PlaybackSourceType } from './database';

export type MediaType = 'movie' | 'series';

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

/**
 * Unified card model used across carousels, search, watchlist, and history.
 */
export interface MediaItem {
  id: string;
  mediaType: MediaType;
  title: string;
  slug: string;
  description: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  rating: number | null;
  quality: string;
  duration: number | null; // minutes (movies)
  availabilityLabel: string;
  isTrending: boolean;
  createdAt: string;
  genres: Genre[];
}

export interface PlaybackSource {
  id: string;
  url: string;
  quality: string;
  sourceName: string;
  sourceType: PlaybackSourceType;
  language: string;
  priority: number;
}

export interface Episode {
  id: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  description: string;
  duration: number | null;
  thumbnailUrl: string | null;
  quality: string;
  sources: PlaybackSource[];
}

export interface Season {
  id: string;
  seriesId: string;
  seasonNumber: number;
  title: string;
  description: string;
  posterUrl: string | null;
  releaseYear: number | null;
  episodes: Episode[];
}

export interface MediaDetail extends MediaItem {
  trailerUrl: string | null;
  movieSources: PlaybackSource[]; // populated for movies
  seasons: Season[]; // populated for series
}

export interface HomeSectionData {
  id: string;
  title: string;
  slug: string;
  sectionType: HomeSectionType;
  displayOrder: number;
  items: MediaItem[];
}

export interface WatchlistEntry {
  id: string;
  mediaType: MediaType;
  title: string;
  slug: string;
  posterUrl: string | null;
  quality: string;
  availabilityLabel: string;
  releaseYear: number | null;
  addedAt: string;
}

export interface HistoryEntry {
  id: string;
  mediaType: MediaType;
  title: string;
  slug: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  quality: string;
  availabilityLabel: string;
  releaseYear: number | null;
  episodeId?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  progressSeconds?: number;
  durationSeconds?: number;
  watchedAt: string;
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'search' }
  | { view: 'watchlist' }
  | { view: 'history' }
  | { view: 'detail'; mediaType: MediaType; slug: string }
  | {
      view: 'player';
      mediaType: MediaType;
      slug: string;
      seasonNumber?: number;
      episodeNumber?: number;
    };

export type CatalogLoadStatus = 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error';

export interface ActivePlaybackSelection {
  media: MediaDetail;
  source: PlaybackSource | null;
  season: Season | null;
  episode: Episode | null;
}

export interface SearchFilters {
  query: string;
  mediaType: 'all' | MediaType;
  genreSlug: string | null;
}
