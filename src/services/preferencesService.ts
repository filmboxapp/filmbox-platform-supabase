import type { HistoryEntry, MediaType, WatchlistEntry } from '../types/domain';

/**
 * Local viewer preferences stored strictly in browser localStorage.
 * FILMBOX does NOT create viewer accounts or logins.
 */
const WATCHLIST_KEY = 'filmbox:v2:watchlist';
const HISTORY_KEY = 'filmbox:v2:history';
const RECENT_SEARCHES_KEY = 'filmbox:v2:recent_searches';

const MAX_HISTORY_ITEMS = 50;
const MAX_RECENT_SEARCHES = 8;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadWatchlist(): WatchlistEntry[] {
  const list = readJson<WatchlistEntry[]>(WATCHLIST_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveWatchlist(entries: WatchlistEntry[]): void {
  writeJson(WATCHLIST_KEY, entries);
}

export function isInWatchlist(entries: WatchlistEntry[], mediaType: MediaType, id: string): boolean {
  return entries.some((entry) => entry.mediaType === mediaType && entry.id === id);
}

export function loadHistory(): HistoryEntry[] {
  const list = readJson<HistoryEntry[]>(HISTORY_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveHistory(entries: HistoryEntry[]): void {
  writeJson(HISTORY_KEY, entries.slice(0, MAX_HISTORY_ITEMS));
}

export function upsertHistoryEntry(entries: HistoryEntry[], next: HistoryEntry): HistoryEntry[] {
  const filtered = entries.filter(
    (item) => !(item.id === next.id && item.mediaType === next.mediaType)
  );
  return [next, ...filtered].slice(0, MAX_HISTORY_ITEMS);
}

export function loadRecentSearches(): string[] {
  const list = readJson<string[]>(RECENT_SEARCHES_KEY, []);
  return Array.isArray(list) ? list.filter((s) => typeof s === 'string' && s.trim().length > 0) : [];
}

export function addRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (!clean) return loadRecentSearches();
  const current = loadRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase());
  const next = [clean, ...current].slice(0, MAX_RECENT_SEARCHES);
  writeJson(RECENT_SEARCHES_KEY, next);
  return next;
}

export function clearRecentSearches(): void {
  writeJson(RECENT_SEARCHES_KEY, []);
}
