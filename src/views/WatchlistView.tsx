import { CloseIcon } from '../components/Icons';
import { MediaCard } from '../components/MediaCard';
import { EmptyState } from '../components/StatePanel';
import type { MediaType, WatchlistEntry } from '../types/domain';

interface WatchlistViewProps {
  items: WatchlistEntry[];
  onSelect: (mediaType: MediaType, slug: string) => void;
  onRemove: (mediaType: MediaType, id: string) => void;
  onExplore: () => void;
}

export function WatchlistView({ items, onSelect, onRemove, onExplore }: WatchlistViewProps) {
  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Mi lista</h1>
          <p className="page-header__subtitle">
            Tus películas y series guardadas localmente en este dispositivo, sin necesidad de
            crear cuenta.
          </p>
        </div>
        {items.length > 0 && (
          <span className="badge badge--type">
            {items.length} {items.length === 1 ? 'título' : 'títulos'}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Tu lista está vacía"
          description="Guarda tus películas y series favoritas desde la pantalla de inicio o detalles para tenerlas siempre a mano."
          actionLabel="Explorar catálogo"
          onAction={onExplore}
        />
      ) : (
        <div className="media-grid">
          {items.map((entry) => (
            <div key={`${entry.mediaType}-${entry.id}`} className="collection-card-wrap">
              <MediaCard
                item={entry}
                onSelect={() => onSelect(entry.mediaType, entry.slug)}
              />
              <button
                type="button"
                className="collection-remove-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(entry.mediaType, entry.id);
                }}
                aria-label={`Quitar ${entry.title} de Mi lista`}
                title="Quitar de Mi lista"
              >
                <CloseIcon width={14} height={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
