import { useCallback, useEffect, useState } from 'react';
import { env } from '../config/env';
import { fetchGenres } from '../services/catalogService';
import { addRecentSearch, clearRecentSearches, loadRecentSearches } from '../services/preferencesService';
import { searchCatalog } from '../services/searchService';
import type { CatalogLoadStatus, Genre, MediaItem, SearchFilters } from '../types/domain';

export function useSearch() {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    mediaType: 'all',
    genreSlug: null,
  });
  const [results, setResults] = useState<MediaItem[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [status, setStatus] = useState<CatalogLoadStatus>(
    env.isSupabaseConfigured ? 'idle' : 'unconfigured'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!env.isSupabaseConfigured) return;
    fetchGenres()
      .then(setGenres)
      .catch(() => {
        // Non-blocking: search still works without genre chip list
      });
  }, []);

  useEffect(() => {
    if (!env.isSupabaseConfigured) {
      setStatus('unconfigured');
      return;
    }

    const timer = window.setTimeout(async () => {
      setStatus('loading');
      setErrorMessage(null);
      try {
        const items = await searchCatalog(filters, 48);
        setResults(items);
        setStatus('ready');
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Error al consultar la base de datos.'
        );
        setStatus('error');
      }
    }, filters.query.trim() ? 260 : 0);

    return () => window.clearTimeout(timer);
  }, [filters]);

  const setQuery = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, query }));
  }, []);

  const commitQuery = useCallback((query: string) => {
    const clean = query.trim();
    if (clean.length >= 2) {
      setRecentSearches(addRecentSearch(clean));
    }
    setFilters((prev) => ({ ...prev, query }));
  }, []);

  const setMediaType = useCallback((mediaType: SearchFilters['mediaType']) => {
    setFilters((prev) => ({ ...prev, mediaType }));
  }, []);

  const setGenreSlug = useCallback((genreSlug: string | null) => {
    setFilters((prev) => ({ ...prev, genreSlug }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ query: '', mediaType: 'all', genreSlug: null });
  }, []);

  const clearHistory = useCallback(() => {
    clearRecentSearches();
    setRecentSearches([]);
  }, []);

  return {
    filters,
    results,
    genres,
    recentSearches,
    status,
    errorMessage,
    setQuery,
    commitQuery,
    setMediaType,
    setGenreSlug,
    clearFilters,
    clearRecentSearches: clearHistory,
  };
}
