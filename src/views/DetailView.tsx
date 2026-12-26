import { useEffect, useState } from 'react';
import { EpisodeSelector } from '../components/EpisodeSelector';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  FilmIcon,
  PlayIcon,
  StarIcon,
} from '../components/Icons';
import { EmptyState, ErrorPanel, SupabaseSetupPanel } from '../components/StatePanel';
import { useMediaDetail } from '../hooks/useMediaDetail';
import type { Episode, MediaItem, MediaType, Season } from '../types/domain';
import { formatDuration, formatRating, normalizeQualityClass } from '../utils/formatters';

interface DetailViewProps {
  mediaType: MediaType;
  slug: string;
  isInWatchlist: (mediaType: MediaType, id: string) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onPlayMovie: (slug: string) => void;
  onPlayEpisode: (slug: string, seasonNumber: number, episodeNumber: number) => void;
  onBack: () => void;
}

export function DetailView({
  mediaType,
  slug,
  isInWatchlist,
  onToggleWatchlist,
  onPlayMovie,
  onPlayEpisode,
  onBack,
}: DetailViewProps) {
  const { media, status, errorMessage, reload } = useMediaDetail(mediaType, slug);
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState(1);

  useEffect(() => {
    if (media && media.seasons.length > 0) {
      setSelectedSeasonNumber(media.seasons[0].seasonNumber);
    }
  }, [media]);

  if (status === 'loading') {
    return (
      <main className="page-container">
        <div className="detail-hero-grid">
          <div className="skeleton" style={{ aspectRatio: '2 / 3', width: '100%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="skeleton" style={{ width: '58%', height: 42 }} />
            <div className="skeleton" style={{ width: '35%', height: 22 }} />
            <div className="skeleton" style={{ width: '90%', height: 96 }} />
            <div className="skeleton" style={{ width: '40%', height: 44 }} />
          </div>
        </div>
      </main>
    );
  }

  if (status === 'unconfigured') {
    return (
      <main className="page-container">
        <SupabaseSetupPanel onRetry={reload} />
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="page-container">
        <ErrorPanel
          message={errorMessage ?? 'No se pudo cargar este título.'}
          onRetry={reload}
        />
      </main>
    );
  }

  if (!media) {
    return (
      <main className="page-container">
        <EmptyState
          title="Título no encontrado"
          description="Es posible que esta película o serie haya sido despublicada o eliminada de la base de datos."
          actionLabel="Volver"
          onAction={onBack}
        />
      </main>
    );
  }

  const saved = isInWatchlist(media.mediaType, media.id);
  const durationLabel = formatDuration(media.duration);
  const firstSeason = media.seasons[0];
  const firstEpisode = firstSeason?.episodes[0];

  const handlePrimaryPlay = () => {
    if (media.mediaType === 'movie') {
      onPlayMovie(media.slug);
    } else if (firstSeason && firstEpisode) {
      onPlayEpisode(media.slug, firstSeason.seasonNumber, firstEpisode.episodeNumber);
    }
  };

  const handleSelectEpisode = (season: Season, episode: Episode) => {
    onPlayEpisode(media.slug, season.seasonNumber, episode.episodeNumber);
  };

  const canPlayPrimary =
    media.mediaType === 'movie'
      ? media.movieSources.length > 0
      : Boolean(firstSeason && firstEpisode && firstEpisode.sources.length > 0);

  return (
    <main className="detail-view">
      <div className="detail-backdrop-wrap">
        {media.backdropUrl && (
          <img
            src={media.backdropUrl}
            alt=""
            className="detail-backdrop-wrap__img"
            decoding="async"
          />
        )}
        <div className="detail-backdrop-wrap__overlay" aria-hidden="true" />

        <div className="detail-inner">
          <button
            type="button"
            className="btn btn--ghost btn--sm detail-back-btn"
            onClick={onBack}
          >
            <ArrowLeftIcon width={16} height={16} />
            <span>Volver</span>
          </button>

          <div className="detail-hero-grid">
            <div className="detail-poster-card">
              {media.posterUrl ? (
                <img src={media.posterUrl} alt={`Póster de ${media.title}`} />
              ) : (
                <div className="media-card__poster-fallback">
                  <FilmIcon />
                  <span>Sin póster</span>
                </div>
              )}
            </div>

            <div>
              <span className="badge badge--type">
                {media.mediaType === 'series' ? 'Serie' : 'Película'}
              </span>

              <h1 className="detail-title">{media.title}</h1>

              <div className="detail-meta-row">
                <span className={`badge badge--${normalizeQualityClass(media.quality)}`}>
                  {media.quality}
                </span>
                {media.releaseYear && <span>{media.releaseYear}</span>}
                {media.rating !== null && (
                  <span className="detail-rating">
                    <StarIcon width={15} height={15} />
                    <span>{formatRating(media.rating)} / 10</span>
                  </span>
                )}
                {durationLabel && <span>{durationLabel}</span>}
                {media.mediaType === 'series' && media.seasons.length > 0 && (
                  <span>
                    {media.seasons.length}{' '}
                    {media.seasons.length === 1 ? 'temporada' : 'temporadas'}
                  </span>
                )}
                <span className="media-card__availability">
                  <span className="media-card__avail-dot" aria-hidden="true" />
                  <span>{media.availabilityLabel}</span>
                </span>
              </div>

              {media.genres.length > 0 && (
                <div className="detail-genres">
                  {media.genres.map((genre) => (
                    <span key={genre.id} className="detail-genre-tag">
                      {genre.name}
                    </span>
                  ))}
                </div>
              )}

              <p className="detail-synopsis">
                {media.description || 'Este título aún no tiene una sinopsis registrada.'}
              </p>

              <div className="detail-actions">
                <button
                  id="detail-play-btn"
                  type="button"
                  className="btn btn--primary"
                  onClick={handlePrimaryPlay}
                  disabled={!canPlayPrimary && media.mediaType === 'series' && !firstEpisode}
                >
                  <PlayIcon />
                  <span>
                    {media.mediaType === 'series' && firstSeason && firstEpisode
                      ? `Reproducir T${firstSeason.seasonNumber} E${firstEpisode.episodeNumber}`
                      : 'Reproducir'}
                  </span>
                </button>

                <button
                  id="detail-watchlist-btn"
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => onToggleWatchlist(media)}
                  aria-pressed={saved}
                >
                  <BookmarkIcon filled={saved} />
                  <span>{saved ? 'En mi lista' : 'Agregar a Mi lista'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Series Seasons & Episodes */}
      {media.mediaType === 'series' && (
        <section className="detail-body-section">
          <EpisodeSelector
            seasons={media.seasons}
            selectedSeasonNumber={selectedSeasonNumber}
            onSelectSeason={setSelectedSeasonNumber}
            onSelectEpisode={handleSelectEpisode}
          />
        </section>
      )}

      {/* Movie Sources Overview */}
      {media.mediaType === 'movie' && media.movieSources.length > 0 && (
        <section className="detail-body-section">
          <h2 className="carousel-section__title" style={{ marginBottom: 14 }}>
            Fuentes de reproducción disponibles
          </h2>
          <div className="player-sources-list">
            {media.movieSources.map((src) => (
              <button
                key={src.id}
                type="button"
                className="source-chip"
                onClick={() => onPlayMovie(media.slug)}
              >
                <span>{src.sourceName}</span>
                <span className={`badge badge--${normalizeQualityClass(src.quality)}`}>
                  {src.quality}
                </span>
                <span style={{ opacity: 0.7 }}>{src.language}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
