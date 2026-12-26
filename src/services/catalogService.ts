import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';
import type { DbGenre, DbHomeSection, DbHomeSectionItem } from '../types/database';
import type { Genre, HomeSectionData, MediaItem } from '../types/domain';
import { getCachedValue, setCachedValue } from '../utils/cache';
import {
  mapGenreRow,
  mapMovieToMediaItem,
  mapSeriesToMediaItem,
  type MovieWithGenres,
  type SeriesWithGenres,
} from './mappers';

const HOME_CATALOG_CACHE_KEY = 'catalog:home';
const GENRES_CACHE_KEY = 'catalog:genres';

const MOVIE_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, duration, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  movie_genres ( genres ( id, name, slug ) )
`;

const SERIES_SELECT = `
  id, title, slug, description, poster_url, backdrop_url, release_year,
  rating, quality, availability_label, is_trending, trailer_url,
  status, published_at, created_at, updated_at,
  series_genres ( genres ( id, name, slug ) )
`;

export interface HomeCatalogResult {
  sections: HomeSectionData[];
  featuredItem: MediaItem | null;
  totalPublishedCount: number;
  genres: Genre[];
}

function buildSectionItems(
  section: DbHomeSection,
  allItems: MediaItem[],
  manualItemsBySection: Map<string, DbHomeSectionItem[]>,
  movieMap: Map<string, MediaItem>,
  seriesMap: Map<string, MediaItem>,
  genreSlugById: Map<string, string>
): MediaItem[] {
  const limit = section.max_items > 0 ? section.max_items : 20;

  if (section.section_type === 'manual') {
    const manualRows = manualItemsBySection.get(section.id) ?? [];
    return manualRows
      .sort((a, b) => a.display_order - b.display_order)
      .map((row) => {
        if (row.movie_id) return movieMap.get(row.movie_id) ?? null;
        if (row.series_id) return seriesMap.get(row.series_id) ?? null;
        return null;
      })
      .filter((item): item is MediaItem => item !== null)
      .slice(0, limit);
  }

  if (section.section_type === 'recent') {
    return [...allItems]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  if (section.section_type === 'trending') {
    const trending = allItems.filter((item) => item.isTrending);
    const pool = trending.length > 0 ? trending : allItems;
    return [...pool]
      .sort((a, b) => {
        if (a.isTrending !== b.isTrending) return a.isTrending ? -1 : 1;
        return (b.rating ?? 0) - (a.rating ?? 0);
      })
      .slice(0, limit);
  }

  if (section.section_type === 'movies') {
    return allItems
      .filter((item) => item.mediaType === 'movie')
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  if (section.section_type === 'series') {
    return allItems
      .filter((item) => item.mediaType === 'series')
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  if (section.section_type === 'genre') {
    const targetSlug = section.genre_id ? genreSlugById.get(section.genre_id) : undefined;
    const matchSlug = targetSlug ?? section.slug;
    return allItems
      .filter((item) => item.genres.some((g) => g.slug === matchSlug))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  return [];
}

/**
 * Fetches dynamic home catalog from Supabase PostgreSQL.
 * Completely independent from any static JSON file.
 */
export async function fetchHomeCatalog(options?: { forceRefresh?: boolean }): Promise<HomeCatalogResult> {
  if (!options?.forceRefresh) {
    const cached = getCachedValue<HomeCatalogResult>(HOME_CATALOG_CACHE_KEY);
    if (cached) return cached;
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      sections: [],
      featuredItem: null,
      totalPublishedCount: 0,
      genres: [],
    };
  }

  const [sectionsRes, sectionItemsRes, moviesRes, seriesRes, genresRes] = await Promise.all([
    supabase
      .from('home_sections')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true }),
    supabase
      .from('home_section_items')
      .select('*')
      .order('display_order', { ascending: true }),
    supabase
      .from('movies')
      .select(MOVIE_SELECT)
      .eq('status', 'published')
      .order('created_at', { ascending: false }),
    supabase
      .from('series')
      .select(SERIES_SELECT)
      .eq('status', 'published')
      .order('created_at', { ascending: false }),
    supabase
      .from('genres')
      .select('id, name, slug, display_order, created_at, updated_at')
      .order('display_order', { ascending: true }),
  ]);

  if (sectionsRes.error) throw new Error(`Error cargando secciones: ${sectionsRes.error.message}`);
  if (sectionItemsRes.error) throw new Error(`Error cargando items de sección: ${sectionItemsRes.error.message}`);
  if (moviesRes.error) throw new Error(`Error cargando películas: ${moviesRes.error.message}`);
  if (seriesRes.error) throw new Error(`Error cargando series: ${seriesRes.error.message}`);
  if (genresRes.error) throw new Error(`Error cargando géneros: ${genresRes.error.message}`);

  const dbSections = (sectionsRes.data ?? []) as DbHomeSection[];
  const dbSectionItems = (sectionItemsRes.data ?? []) as DbHomeSectionItem[];
  const dbGenres = (genresRes.data ?? []) as DbGenre[];

  const movies = ((moviesRes.data ?? []) as unknown as MovieWithGenres[]).map(mapMovieToMediaItem);
  const series = ((seriesRes.data ?? []) as unknown as SeriesWithGenres[]).map(mapSeriesToMediaItem);

  const movieMap = new Map<string, MediaItem>(movies.map((m) => [m.id, m]));
  const seriesMap = new Map<string, MediaItem>(series.map((s) => [s.id, s]));
  const allItems = [...movies, ...series];

  const genreSlugById = new Map<string, string>(dbGenres.map((g) => [g.id, g.slug]));
  const genres = dbGenres.map(mapGenreRow);

  const manualItemsBySection = new Map<string, DbHomeSectionItem[]>();
  for (const row of dbSectionItems) {
    const existing = manualItemsBySection.get(row.section_id) ?? [];
    existing.push(row);
    manualItemsBySection.set(row.section_id, existing);
  }

  const sections: HomeSectionData[] = dbSections.map((section) => ({
    id: section.id,
    title: section.title,
    slug: section.slug,
    sectionType: section.section_type,
    displayOrder: section.display_order,
    items: buildSectionItems(
      section,
      allItems,
      manualItemsBySection,
      movieMap,
      seriesMap,
      genreSlugById
    ),
  }));

  // Pick featured hero item: prefer trending with backdrop, else newest with backdrop, else newest
  const featuredItem =
    allItems.find((i) => i.isTrending && i.backdropUrl) ??
    allItems.find((i) => Boolean(i.backdropUrl)) ??
    allItems.find((i) => i.isTrending) ??
    allItems[0] ??
    null;

  const result: HomeCatalogResult = {
    sections,
    featuredItem,
    totalPublishedCount: allItems.length,
    genres,
  };

  setCachedValue(HOME_CATALOG_CACHE_KEY, result, env.catalogCacheTtlMs);
  setCachedValue(GENRES_CACHE_KEY, genres, env.catalogCacheTtlMs);
  return result;
}

export async function fetchGenres(): Promise<Genre[]> {
  const cached = getCachedValue<Genre[]>(GENRES_CACHE_KEY);
  if (cached) return cached;

  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('genres')
    .select('id, name, slug')
    .order('display_order', { ascending: true });

  if (error) throw new Error(`Error cargando géneros: ${error.message}`);
  const genres = (data ?? []).map(mapGenreRow);
  setCachedValue(GENRES_CACHE_KEY, genres, env.catalogCacheTtlMs);
  return genres;
}
