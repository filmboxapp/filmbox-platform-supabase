import type { AppRoute } from '../types/domain';
import { BookmarkIcon, HistoryIcon, HomeIcon, SearchIcon } from './Icons';

interface BottomNavProps {
  activeView: AppRoute['view'];
  onNavigate: (route: AppRoute) => void;
  watchlistCount: number;
}

export function BottomNav({ activeView, onNavigate, watchlistCount }: BottomNavProps) {
  const effectiveActive = activeView === 'detail' ? 'home' : activeView;

  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Navegación principal">
        <button
          id="nav-home"
          type="button"
          className={`bottom-nav__item ${effectiveActive === 'home' ? 'bottom-nav__item--active' : ''}`}
          aria-current={effectiveActive === 'home' ? 'page' : undefined}
          onClick={() => onNavigate({ view: 'home' })}
        >
          <HomeIcon />
          <span>Inicio</span>
        </button>

        <button
          id="nav-search"
          type="button"
          className={`bottom-nav__item ${effectiveActive === 'search' ? 'bottom-nav__item--active' : ''}`}
          aria-current={effectiveActive === 'search' ? 'page' : undefined}
          onClick={() => onNavigate({ view: 'search' })}
        >
          <SearchIcon />
          <span>Buscar</span>
        </button>

        <button
          id="nav-watchlist"
          type="button"
          className={`bottom-nav__item ${effectiveActive === 'watchlist' ? 'bottom-nav__item--active' : ''}`}
          aria-current={effectiveActive === 'watchlist' ? 'page' : undefined}
          onClick={() => onNavigate({ view: 'watchlist' })}
        >
          <BookmarkIcon filled={effectiveActive === 'watchlist'} />
          <span>{watchlistCount > 0 ? `Mi lista (${watchlistCount})` : 'Mi lista'}</span>
        </button>

        <button
          id="nav-history"
          type="button"
          className={`bottom-nav__item ${effectiveActive === 'history' ? 'bottom-nav__item--active' : ''}`}
          aria-current={effectiveActive === 'history' ? 'page' : undefined}
          onClick={() => onNavigate({ view: 'history' })}
        >
          <HistoryIcon />
          <span>Historial</span>
        </button>
      </nav>
    </div>
  );
}
