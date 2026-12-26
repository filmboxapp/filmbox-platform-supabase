import { useCallback, useEffect, useState } from 'react';
import {
  isInWatchlist,
  loadHistory,
  loadWatchlist,
  saveHistory,
  saveWatchlist,
  upsertHistoryEntry,
} from '../services/preferencesService';
import type { HistoryEntry, MediaItem, MediaType, WatchlistEntry } from '../types/domain';

export function usePreferences() {
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() => loadWatchlist());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  useEffect(() => {
    saveWatchlist(watchlist);
  }, [watchlist]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const checkInWatchlist = useCallback(
    (mediaType: MediaType, id: string) => isInWatchlist(watchlist, mediaType, id),
    [watchlist]
  );

  const toggleWatchlist = useCallback((item: MediaItem) => {
    setWatchlist((prev) => {
      if (isInWatchlist(prev, item.mediaType, item.id)) {
        return prev.filter((e) => !(e.mediaType === item.mediaType && e.id === item.id));
      }
      const entry: WatchlistEntry = {
        id: item.id,
        mediaType: item.mediaType,
        title: item.title,
        slug: item.slug,
        posterUrl: item.posterUrl,
        quality: item.quality,
        availabilityLabel: item.availabilityLabel,
        releaseYear: item.releaseYear,
        addedAt: new Date().toISOString(),
      };
      return [entry, ...prev];
    });
  }, []);

  const removeFromWatchlist = useCallback((mediaType: MediaType, id: string) => {
    setWatchlist((prev) => prev.filter((e) => !(e.mediaType === mediaType && e.id === id)));
  }, []);

  const recordHistory = useCallback((entry: Omit<HistoryEntry, 'watchedAt'>) => {
    setHistory((prev) =>
      upsertHistoryEntry(prev, {
        ...entry,
        watchedAt: new Date().toISOString(),
      })
    );
  }, []);

  const removeHistoryItem = useCallback((mediaType: MediaType, id: string) => {
    setHistory((prev) => prev.filter((e) => !(e.mediaType === mediaType && e.id === id)));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return {
    watchlist,
    history,
    isInWatchlist: checkInWatchlist,
    toggleWatchlist,
    removeFromWatchlist,
    recordHistory,
    removeHistoryItem,
    clearHistory,
  };
}
