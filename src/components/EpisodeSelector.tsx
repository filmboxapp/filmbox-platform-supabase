import type { Episode, Season } from '../types/domain';
import { formatDuration } from '../utils/formatters';
import { FilmIcon, PlayIcon } from './Icons';

interface EpisodeSelectorProps {
  seasons: Season[];
  selectedSeasonNumber: number;
  activeEpisodeId?: string | null;
  onSelectSeason: (seasonNumber: number) => void;
  onSelectEpisode: (season: Season, episode: Episode) => void;
}

export function EpisodeSelector({
  seasons,
  selectedSeasonNumber,
  activeEpisodeId,
  onSelectSeason,
  onSelectEpisode,
}: EpisodeSelectorProps) {
  if (seasons.length === 0) {
    return (
      <div className="carousel-empty-row" style={{ margin: 0 }}>
        <span>Esta serie todavía no tiene temporadas publicadas en la base de datos.</span>
      </div>
    );
  }

  const currentSeason =
    seasons.find((s) => s.seasonNumber === selectedSeasonNumber) ?? seasons[0];

  return (
    <div>
      <div className="season-header">
        <h2 className="carousel-section__title" style={{ margin: 0 }}>
          Temporadas y episodios
        </h2>

        <div className="season-tabs" role="tablist" aria-label="Seleccionar temporada">
          {seasons.map((season) => {
            const active = season.seasonNumber === currentSeason.seasonNumber;
            return (
              <button
                key={season.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`category-pill ${active ? 'category-pill--active' : ''}`}
                onClick={() => onSelectSeason(season.seasonNumber)}
              >
                T{season.seasonNumber} · {season.title}
              </button>
            );
          })}
        </div>
      </div>

      {currentSeason.episodes.length === 0 ? (
        <div className="carousel-empty-row" style={{ margin: 0 }}>
          <span>No hay episodios publicados en esta temporada.</span>
        </div>
      ) : (
        <div className="episodes-list">
          {currentSeason.episodes.map((episode) => {
            const isActive = episode.id === activeEpisodeId;
            const durationText = formatDuration(episode.duration);
            const hasSource = episode.sources.length > 0;

            return (
              <button
                key={episode.id}
                type="button"
                className={`episode-card ${isActive ? 'episode-card--active' : ''}`}
                onClick={() => onSelectEpisode(currentSeason, episode)}
              >
                <div className="episode-card__thumb">
                  {episode.thumbnailUrl ? (
                    <img
                      src={episode.thumbnailUrl}
                      alt={`Miniatura de ${episode.title}`}
                      loading="lazy"
                    />
                  ) : (
                    <FilmIcon width={26} height={26} />
                  )}
                </div>

                <div className="episode-card__info">
                  <div className="episode-card__eyebrow">
                    Episodio {episode.episodeNumber}
                    {durationText ? ` · ${durationText}` : ''}
                    {` · ${episode.quality}`}
                  </div>
                  <h3 className="episode-card__title">{episode.title}</h3>
                  {episode.description && (
                    <p className="episode-card__desc">{episode.description}</p>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {hasSource ? (
                    <span className="btn btn--primary btn--sm" aria-hidden="true">
                      <PlayIcon width={14} height={14} />
                      <span>{isActive ? 'Viendo' : 'Reproducir'}</span>
                    </span>
                  ) : (
                    <span className="badge badge--type">Sin fuente</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
