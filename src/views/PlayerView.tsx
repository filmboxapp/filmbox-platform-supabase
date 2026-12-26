import { useEffect, useMemo, useState } from 'react';
import { EpisodeSelector } from '../components/EpisodeSelector';
import { ArrowLeftIcon, ChevronRightIcon, ExternalLinkIcon } from '../components/Icons';
import { EmptyState, ErrorPanel, SupabaseSetupPanel } from '../components/StatePanel';
import { VideoPlayer } from '../components/VideoPlayer';
import { useMediaDetail } from '../hooks/useMediaDetail';
import type { Episode, HistoryEntry, MediaType, Season } from '../types/domain';
import { normalizeQualityClass } from '../utils/formatters';
import { isSafeHttpUrl } from '../utils/playback';

interface PlayerViewProps {
  mediaType: MediaType;
  slug: string;
  seasonNumber?: number;
  episodeNumber?: number;
  history: HistoryEntry[];
  onRecordHistory: (entry: Omit<HistoryEntry, 'watchedAt'>) => void;
  onSelectEpisode: (slug: string, seasonNumber: number, episodeNumber: number) => void;
  onBackToDetail: (mediaType: MediaType, slug: string) => void;
  onBackHome: () => void;
}

export function PlayerView({
  mediaType,
  slug,
  seasonNumber,
  episodeNumber,
  history,
  onRecordHistory,
  onSelectEpisode,
  onBackToDetail,
  onBackHome,
}: PlayerViewProps) {
  const { media, status, errorMessage, reload } = useMediaDetail(mediaType, slug);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [browseSeasonNumber, setBrowseSeasonNumber] = useState<number>(seasonNumber ?? 1);

  const activeSelection = useMemo<{
    season: Season | null;
    episode: Episode | null;
    nextTarget: { seasonNumber: number; episodeNumber: number; title: string } | null;
  }>(() => {
    if (!media || media.mediaType === 'movie') {
      return { season: null, episode: null, nextTarget: null };
    }

    const season =
      media.seasons.find((s) => s.seasonNumber === seasonNumber) ?? media.seasons[0] ?? null;
    if (!season) return { season: null, episode: null, nextTarget: null };

    const episode =
      season.episodes.find((e) => e.episodeNumber === episodeNumber) ??
      season.episodes[0] ??
      null;

    let nextTarget: { seasonNumber: number; episodeNumber: number; title: string } | null = null;
    if (episode) {
      const idx = season.episodes.findIndex((e) => e.id === episode.id);
      if (idx >= 0 && idx + 1 < season.episodes.length) {
        const nextEp = season.episodes[idx + 1];
        nextTarget = {
          seasonNumber: season.seasonNumber,
          episodeNumber: nextEp.episodeNumber,
          title: nextEp.title,
        };
      } else {
        const seasonIdx = media.seasons.findIndex((s) => s.id === season.id);
        const nextSeason = media.seasons[seasonIdx + 1];
        const nextEp = nextSeason?.episodes[0];
        if (nextSeason && nextEp) {
          nextTarget = {
            seasonNumber: nextSeason.seasonNumber,
            episodeNumber: nextEp.episodeNumber,
            title: nextEp.title,
          };
        }
      }
    }

    return { season, episode, nextTarget };
  }, [media, seasonNumber, episodeNumber]);

  const sources = useMemo(() => {
    if (!media) return [];
    if (media.mediaType === 'movie') return media.movieSources;
    return activeSelection.episode?.sources ?? [];
  }, [media, activeSelection.episode]);

  const activeSource = useMemo(() => {
    if (sources.length === 0) return null;
    return sources.find((s) => s.id === selectedSourceId) ?? sources[0];
  }, [sources, selectedSourceId]);

  useEffect(() => {
    if (activeSelection.season) {
      setBrowseSeasonNumber(activeSelection.season.seasonNumber);
    }
  }, [activeSelection.season]);

  useEffect(() => {
    setSelectedSourceId(null);
  }, [media?.id, activeSelection.episode?.id]);

  // Saved resume timestamp for matching movie or episode
  const initialTimeSeconds = useMemo(() => {
    if (!media) return 0;
    const match = history.find((h) => h.id === media.id && h.mediaType === media.mediaType);
    if (!match || !match.progressSeconds) return 0;
    if (media.mediaType === 'series' && match.episodeId !== activeSelection.episode?.id) {
      return 0;
    }
    return match.progressSeconds;
  }, [history, media, activeSelection.episode?.id]);

  // Record initial visit in local history
  useEffect(() => {
    if (!media) return;
    onRecordHistory({
      id: media.id,
      mediaType: media.mediaType,
      title: media.title,
      slug: media.slug,
      posterUrl: media.posterUrl,
      backdropUrl: media.backdropUrl,
      quality: activeSource?.quality ?? media.quality,
      availabilityLabel: media.availabilityLabel,
      releaseYear: media.releaseYear,
      episodeId: activeSelection.episode?.id,
      seasonNumber: activeSelection.season?.seasonNumber,
      episodeNumber: activeSelection.episode?.episodeNumber,
      episodeTitle: activeSelection.episode?.title,
      progressSeconds: initialTimeSeconds > 0 ? initialTimeSeconds : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, activeSelection.episode?.id]);

  if (status === 'loading') {
    return (
      <div className="player-view">
        <div className="player-stage">
          <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: 0 }} />
        </div>
      </div>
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
          message={errorMessage ?? 'No se pudo cargar el reproductor.'}
          onRetry={reload}
        />
      </main>
    );
  }

  if (!media) {
    return (
      <main className="page-container">
        <EmptyState
          title="Contenido no disponible"
          description="El título solicitado no está publicado en la base de datos."
          actionLabel="Ir al inicio"
          onAction={onBackHome}
        />
      </main>
    );
  }

  const subtitle =
    media.mediaType === 'series' && activeSelection.season && activeSelection.episode
      ? `Temporada ${activeSelection.season.seasonNumber} · Episodio ${activeSelection.episode.episodeNumber} — ${activeSelection.episode.title}`
      : media.releaseYear
        ? String(media.releaseYear)
        : media.quality;

  return (
    <div className="player-view">
      <div className="player-topbar">
        <div className="player-topbar__left">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onBackToDetail(media.mediaType, media.slug)}
          >
            <ArrowLeftIcon width={16} height={16} />
            <span>Detalles</span>
          </button>

          <div style={{ minWidth: 0 }}>
            <h1 className="player-topbar__title">{media.title}</h1>
            <div className="player-topbar__sub">{subtitle}</div>
          </div>
        </div>

        {activeSelection.nextTarget && (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() =>
              onSelectEpisode(
                media.slug,
                activeSelection.nextTarget!.seasonNumber,
                activeSelection.nextTarget!.episodeNumber
              )
            }
          >
            <span>
              Siguiente: T{activeSelection.nextTarget.seasonNumber} E
              {activeSelection.nextTarget.episodeNumber}
            </span>
            <ChevronRightIcon width={15} height={15} />
          </button>
        )}
      </div>

      <VideoPlayer
        source={activeSource}
        title={`${media.title} — ${subtitle}`}
        posterUrl={activeSelection.episode?.thumbnailUrl ?? media.backdropUrl ?? media.posterUrl}
        initialTimeSeconds={initialTimeSeconds}
        onProgress={(currentSeconds, durationSeconds) => {
          onRecordHistory({
            id: media.id,
            mediaType: media.mediaType,
            title: media.title,
            slug: media.slug,
            posterUrl: media.posterUrl,
            backdropUrl: media.backdropUrl,
            quality: activeSource?.quality ?? media.quality,
            availabilityLabel: media.availabilityLabel,
            releaseYear: media.releaseYear,
            episodeId: activeSelection.episode?.id,
            seasonNumber: activeSelection.season?.seasonNumber,
            episodeNumber: activeSelection.episode?.episodeNumber,
            episodeTitle: activeSelection.episode?.title,
            progressSeconds: Math.floor(currentSeconds),
            durationSeconds: Math.floor(durationSeconds),
          });
        }}
        onEnded={() => {
          if (activeSelection.nextTarget) {
            onSelectEpisode(
              media.slug,
              activeSelection.nextTarget.seasonNumber,
              activeSelection.nextTarget.episodeNumber
            );
          }
        }}
      />

      <div className="player-controls-bar">
        {sources.length > 0 && (
          <div className="player-sources-row">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Servidores y calidad:
              </span>
              <div className="player-sources-list">
                {sources.map((src) => {
                  const isActive = activeSource?.id === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      className={`source-chip ${isActive ? 'source-chip--active' : ''}`}
                      onClick={() => setSelectedSourceId(src.id)}
                      aria-pressed={isActive}
                    >
                      <span>{src.sourceName}</span>
                      <span className={`badge badge--${normalizeQualityClass(src.quality)}`}>
                        {src.quality}
                      </span>
                      <span style={{ opacity: 0.75 }}>{src.language}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeSource && activeSource.sourceType === 'embed' && isSafeHttpUrl(activeSource.url) && (
              <a
                href={activeSource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--secondary btn--sm"
              >
                <ExternalLinkIcon width={14} height={14} />
                <span>Abrir en otra pestaña</span>
              </a>
            )}
          </div>
        )}

        {media.mediaType === 'series' && (
          <EpisodeSelector
            seasons={media.seasons}
            selectedSeasonNumber={browseSeasonNumber}
            activeEpisodeId={activeSelection.episode?.id ?? null}
            onSelectSeason={setBrowseSeasonNumber}
            onSelectEpisode={(season, episode) =>
              onSelectEpisode(media.slug, season.seasonNumber, episode.episodeNumber)
            }
          />
        )}
      </div>
    </div>
  );
}
