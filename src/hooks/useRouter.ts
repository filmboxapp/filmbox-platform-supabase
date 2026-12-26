import { useCallback, useEffect, useState } from 'react';
import type { AppRoute, MediaType } from '../types/domain';

function parseHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '');
  if (!cleaned) return { view: 'home' };

  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(queryPart ?? '');

  if (segments[0] === 'search') return { view: 'search' };
  if (segments[0] === 'watchlist') return { view: 'watchlist' };
  if (segments[0] === 'history') return { view: 'history' };

  if (segments[0] === 'detail' && (segments[1] === 'movie' || segments[1] === 'series') && segments[2]) {
    return {
      view: 'detail',
      mediaType: segments[1] as MediaType,
      slug: segments[2],
    };
  }

  if (segments[0] === 'player' && (segments[1] === 'movie' || segments[1] === 'series') && segments[2]) {
    const sParam = Number(params.get('s'));
    const eParam = Number(params.get('e'));
    return {
      view: 'player',
      mediaType: segments[1] as MediaType,
      slug: segments[2],
      seasonNumber: Number.isFinite(sParam) && sParam > 0 ? sParam : undefined,
      episodeNumber: Number.isFinite(eParam) && eParam > 0 ? eParam : undefined,
    };
  }

  return { view: 'home' };
}

function serializeRoute(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'search':
      return '#/search';
    case 'watchlist':
      return '#/watchlist';
    case 'history':
      return '#/history';
    case 'detail':
      return `#/detail/${route.mediaType}/${encodeURIComponent(route.slug)}`;
    case 'player': {
      const params = new URLSearchParams();
      if (route.seasonNumber) params.set('s', String(route.seasonNumber));
      if (route.episodeNumber) params.set('e', String(route.episodeNumber));
      const qs = params.toString();
      return `#/player/${route.mediaType}/${encodeURIComponent(route.slug)}${qs ? `?${qs}` : ''}`;
    }
  }
}

export function useRouter() {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute, options?: { replace?: boolean }) => {
    const hash = serializeRoute(next);
    if (options?.replace) {
      window.history.replaceState(null, '', hash);
      setRoute(next);
    } else if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate({ view: 'home' }, { replace: true });
    }
  }, [navigate]);

  return { route, navigate, goBack };
}
