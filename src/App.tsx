import { lazy, Suspense } from 'react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { useHomeCatalog } from './hooks/useHomeCatalog';
import { usePreferences } from './hooks/usePreferences';
import { useRouter } from './hooks/useRouter';
import type { HistoryEntry, MediaItem, MediaType } from './types/domain';
import { DetailView } from './views/DetailView';
import { HistoryView } from './views/HistoryView';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { WatchlistView } from './views/WatchlistView';

const PlayerView = lazy(() =>
  import('./views/PlayerView').then((mod) => ({ default: mod.PlayerView }))
);

export default function App() {
  const { route, navigate, goBack } = useRouter();
  const catalog = useHomeCatalog();
  const preferences = usePreferences();

  const handleOpenDetail = (item: Pick<MediaItem, 'mediaType' | 'slug'>) => {
    navigate({ view: 'detail', mediaType: item.mediaType, slug: item.slug });
  };

  const handleOpenDetailByRef = (mediaType: MediaType, slug: string) => {
    navigate({ view: 'detail', mediaType, slug });
  };

  const handlePlayItem = (item: MediaItem) => {
    navigate({ view: 'player', mediaType: item.mediaType, slug: item.slug });
  };

  const handleResumeHistory = (entry: HistoryEntry) => {
    navigate({
      view: 'player',
      mediaType: entry.mediaType,
      slug: entry.slug,
      seasonNumber: entry.seasonNumber,
      episodeNumber: entry.episodeNumber,
    });
  };

  const isPlayerView = route.view === 'player';

  return (
    <div className={`app-shell ${isPlayerView ? 'app-shell--player' : ''}`}>
      {!isPlayerView && (
        <Header
          dbStatus={catalog.status}
          onGoHome={() => navigate({ view: 'home' })}
          onRefresh={route.view === 'home' ? catalog.reload : undefined}
        />
      )}

      {route.view === 'home' && (
        <HomeView
          sections={catalog.sections}
          featuredItem={catalog.featuredItem}
          totalPublishedCount={catalog.totalPublishedCount}
          status={catalog.status}
          errorMessage={catalog.errorMessage}
          isInWatchlist={preferences.isInWatchlist}
          onToggleWatchlist={preferences.toggleWatchlist}
          onOpenDetail={handleOpenDetail}
          onPlayItem={handlePlayItem}
          onReload={catalog.reload}
        />
      )}

      {route.view === 'search' && <SearchView onOpenDetail={handleOpenDetail} />}

      {route.view === 'watchlist' && (
        <WatchlistView
          items={preferences.watchlist}
          onSelect={handleOpenDetailByRef}
          onRemove={preferences.removeFromWatchlist}
          onExplore={() => navigate({ view: 'home' })}
        />
      )}

      {route.view === 'history' && (
        <HistoryView
          items={preferences.history}
          onResume={handleResumeHistory}
          onOpenDetail={handleOpenDetailByRef}
          onRemove={preferences.removeHistoryItem}
          onClearAll={preferences.clearHistory}
          onExplore={() => navigate({ view: 'home' })}
        />
      )}

      {route.view === 'detail' && (
        <DetailView
          mediaType={route.mediaType}
          slug={route.slug}
          isInWatchlist={preferences.isInWatchlist}
          onToggleWatchlist={preferences.toggleWatchlist}
          onPlayMovie={(slug) => navigate({ view: 'player', mediaType: 'movie', slug })}
          onPlayEpisode={(slug, seasonNumber, episodeNumber) =>
            navigate({
              view: 'player',
              mediaType: 'series',
              slug,
              seasonNumber,
              episodeNumber,
            })
          }
          onBack={goBack}
        />
      )}

      {route.view === 'player' && (
        <Suspense
          fallback={
            <div className="player-view">
              <div className="player-stage">
                <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: 0 }} />
              </div>
            </div>
          }
        >
          <PlayerView
            mediaType={route.mediaType}
            slug={route.slug}
            seasonNumber={route.seasonNumber}
            episodeNumber={route.episodeNumber}
            history={preferences.history}
            onRecordHistory={preferences.recordHistory}
            onSelectEpisode={(slug, seasonNumber, episodeNumber) =>
              navigate(
                {
                  view: 'player',
                  mediaType: 'series',
                  slug,
                  seasonNumber,
                  episodeNumber,
                },
                { replace: true }
              )
            }
            onBackToDetail={handleOpenDetailByRef}
            onBackHome={() => navigate({ view: 'home' })}
          />
        </Suspense>
      )}

      {!isPlayerView && (
        <BottomNav
          activeView={route.view}
          onNavigate={navigate}
          watchlistCount={preferences.watchlist.length}
        />
      )}
    </div>
  );
}
