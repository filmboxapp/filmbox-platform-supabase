import { useRef } from 'react';
import { CloseIcon, SearchIcon, TrashIcon } from '../components/Icons';
import { MediaCard } from '../components/MediaCard';
import { SkeletonGrid } from '../components/SkeletonRow';
import { EmptyState, ErrorPanel, SupabaseSetupPanel } from '../components/StatePanel';
import { useSearch } from '../hooks/useSearch';
import type { MediaItem } from '../types/domain';

interface SearchViewProps {
  onOpenDetail: (item: MediaItem) => void;
}

export function SearchView({ onOpenDetail }: SearchViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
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
    clearRecentSearches,
  } = useSearch();

  const hasActiveFilters =
    Boolean(filters.query.trim()) || filters.mediaType !== 'all' || Boolean(filters.genreSlug);

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Buscar</h1>
          <p className="page-header__subtitle">
            Encuentra películas y series publicadas directamente en PostgreSQL.
          </p>
        </div>
        {hasActiveFilters && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Search Form */}
      <form
        className="search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          commitQuery(filters.query);
          inputRef.current?.blur();
        }}
        role="search"
      >
        <SearchIcon className="search-bar__icon" />
        <input
          ref={inputRef}
          id="catalog-search-input"
          type="search"
          className="search-bar__input"
          placeholder="Buscar por título o sinopsis..."
          value={filters.query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {filters.query && (
          <button
            type="button"
            className="search-bar__clear"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Limpiar búsqueda"
          >
            <CloseIcon width={16} height={16} />
          </button>
        )}
      </form>

      {/* Media Type & Genre Filters */}
      <div className="filter-toolbar">
        <div className="segmented-control" role="tablist" aria-label="Filtrar por tipo">
          {(
            [
              { value: 'all', label: 'Todo' },
              { value: 'movie', label: 'Películas' },
              { value: 'series', label: 'Series' },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={filters.mediaType === option.value}
              className={`segmented-control__btn ${
                filters.mediaType === option.value ? 'segmented-control__btn--active' : ''
              }`}
              onClick={() => setMediaType(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {genres.length > 0 && (
          <div className="genre-chips-row" aria-label="Filtrar por género">
            <button
              type="button"
              className={`category-pill ${filters.genreSlug === null ? 'category-pill--active' : ''}`}
              onClick={() => setGenreSlug(null)}
            >
              Todos los géneros
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                type="button"
                className={`category-pill ${
                  filters.genreSlug === genre.slug ? 'category-pill--active' : ''
                }`}
                onClick={() =>
                  setGenreSlug(filters.genreSlug === genre.slug ? null : genre.slug)
                }
              >
                {genre.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Searches */}
      {recentSearches.length > 0 && !filters.query.trim() && (
        <div className="recent-searches">
          <span>Búsquedas recientes:</span>
          {recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              className="category-pill"
              onClick={() => commitQuery(term)}
            >
              {term}
            </button>
          ))}
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={clearRecentSearches}
            aria-label="Borrar historial de búsqueda"
          >
            <TrashIcon width={14} height={14} />
          </button>
        </div>
      )}

      {/* Results Area */}
      {status === 'unconfigured' && <SupabaseSetupPanel />}
      {status === 'loading' && <SkeletonGrid count={10} />}
      {status === 'error' && (
        <ErrorPanel
          message={errorMessage ?? 'No se pudo completar la búsqueda.'}
          onRetry={() => setQuery(filters.query)}
        />
      )}

      {status === 'ready' && results.length === 0 && (
        <EmptyState
          title="Sin resultados"
          description={
            filters.query.trim()
              ? `No encontramos títulos publicados que coincidan con "${filters.query.trim()}".`
              : 'No hay películas ni series publicadas que coincidan con los filtros seleccionados.'
          }
          actionLabel={hasActiveFilters ? 'Mostrar todo' : undefined}
          onAction={hasActiveFilters ? clearFilters : undefined}
        />
      )}

      {status === 'ready' && results.length > 0 && (
        <>
          <p
            style={{
              margin: '0 0 14px',
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
            }}
          >
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </p>
          <div className="media-grid">
            {results.map((item) => (
              <MediaCard
                key={`${item.mediaType}-${item.id}`}
                item={item}
                onSelect={() => {
                  if (filters.query.trim().length >= 2) {
                    commitQuery(filters.query);
                  }
                  onOpenDetail(item);
                }}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
