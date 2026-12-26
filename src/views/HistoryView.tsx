import { FilmIcon, PlayIcon, TrashIcon } from '../components/Icons';
import { EmptyState } from '../components/StatePanel';
import type { HistoryEntry, MediaType } from '../types/domain';
import { formatProgressTime, formatRelativeDate } from '../utils/formatters';

interface HistoryViewProps {
  items: HistoryEntry[];
  onResume: (entry: HistoryEntry) => void;
  onOpenDetail: (mediaType: MediaType, slug: string) => void;
  onRemove: (mediaType: MediaType, id: string) => void;
  onClearAll: () => void;
  onExplore: () => void;
}

export function HistoryView({
  items,
  onResume,
  onOpenDetail,
  onRemove,
  onClearAll,
  onExplore,
}: HistoryViewProps) {
  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Historial</h1>
          <p className="page-header__subtitle">
            Retoma películas y episodios vistos recientemente en este dispositivo.
          </p>
        </div>

        {items.length > 0 && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClearAll}>
            <TrashIcon width={15} height={15} />
            <span>Limpiar historial</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Aún no tienes historial"
          description="Cuando reproduzcas una película o episodio en FILMBOX, aparecerá aquí para que puedas continuar cuando quieras."
          actionLabel="Explorar catálogo"
          onAction={onExplore}
        />
      ) : (
        <div className="history-list">
          {items.map((entry) => {
            const pct =
              entry.progressSeconds && entry.durationSeconds && entry.durationSeconds > 0
                ? Math.min(100, Math.round((entry.progressSeconds / entry.durationSeconds) * 100))
                : 0;

            return (
              <article key={`${entry.mediaType}-${entry.id}`} className="history-row">
                <button
                  type="button"
                  className="history-row__poster"
                  onClick={() => onOpenDetail(entry.mediaType, entry.slug)}
                  aria-label={`Ver detalles de ${entry.title}`}
                >
                  {entry.posterUrl ? (
                    <img src={entry.posterUrl} alt={`Póster de ${entry.title}`} loading="lazy" />
                  ) : (
                    <FilmIcon width={22} height={22} />
                  )}
                </button>

                <div className="history-row__info">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(entry.mediaType, entry.slug)}
                    style={{ textAlign: 'left' }}
                  >
                    <h2 className="history-row__title">{entry.title}</h2>
                  </button>

                  <div className="history-row__meta">
                    <span>{entry.mediaType === 'series' ? 'Serie' : 'Película'}</span>
                    {entry.seasonNumber && entry.episodeNumber && (
                      <span>
                        {' '}
                        · T{entry.seasonNumber} E{entry.episodeNumber}
                        {entry.episodeTitle ? ` — ${entry.episodeTitle}` : ''}
                      </span>
                    )}
                    <span> · {formatRelativeDate(entry.watchedAt)}</span>
                  </div>

                  {pct > 0 && (
                    <div>
                      <div className="history-progress-bar" aria-label={`Progreso ${pct}%`}>
                        <div className="history-progress-bar__fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {formatProgressTime(entry.progressSeconds)} /{' '}
                        {formatProgressTime(entry.durationSeconds)} ({pct}%)
                      </span>
                    </div>
                  )}
                </div>

                <div className="history-row__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => onResume(entry)}
                  >
                    <PlayIcon width={14} height={14} />
                    <span>Continuar</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm btn--icon"
                    onClick={() => onRemove(entry.mediaType, entry.id)}
                    aria-label={`Eliminar ${entry.title} del historial`}
                    title="Eliminar del historial"
                  >
                    <TrashIcon width={15} height={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
