import { CarouselSection } from '../components/CarouselSection';
import { BookmarkIcon, InfoIcon, PlayIcon } from '../components/Icons';
import { SkeletonRow } from '../components/SkeletonRow';
import { ErrorPanel, SupabaseSetupPanel } from '../components/StatePanel';
import type { CatalogLoadStatus, HomeSectionData, MediaItem } from '../types/domain';
import { formatDuration, formatRating, normalizeQualityClass } from '../utils/formatters';

const DEFAULT_CATEGORY_LABELS = [
  'Recién agregadas',
  'En tendencia',
  'Películas',
  'Series',
  'Acción',
  'Terror',
  'Comedia',
  'Drama',
  'Ciencia ficción',
  'Suspenso',
  'Animación',
  'Romance',
  'Documentales',
];

interface HomeViewProps {
  sections: HomeSectionData[];
  featuredItem: MediaItem | null;
  totalPublishedCount: number;
  status: CatalogLoadStatus;
  errorMessage: string | null;
  isInWatchlist: (mediaType: MediaItem['mediaType'], id: string) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onOpenDetail: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onReload: () => void;
}

export function HomeView({
  sections,
  featuredItem,
  totalPublishedCount,
  status,
  errorMessage,
  isInWatchlist,
  onToggleWatchlist,
  onOpenDetail,
  onPlayItem,
  onReload,
}: HomeViewProps) {
  const scrollToSection = (slug: string) => {
    const el = document.getElementById(`section-${slug}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const featuredSaved = featuredItem
    ? isInWatchlist(featuredItem.mediaType, featuredItem.id)
    : false;

  const hasPopulatedSections = sections.some((s) => s.items.length > 0);

  return (
    <main>
      {/* Hero Billboard */}
      {featuredItem ? (
        <section className="hero-billboard" aria-label="Título destacado">
          {featuredItem.backdropUrl && (
            <img
              src={featuredItem.backdropUrl}
              alt=""
              className="hero-billboard__backdrop"
              decoding="async"
            />
          )}
          <div className="hero-billboard__vignette" aria-hidden="true" />

          <div className="hero-billboard__content">
            <div className="hero-billboard__eyebrow">
              <span>{featuredItem.isTrending ? 'En tendencia' : 'Recién agregada'}</span>
              <span aria-hidden="true">·</span>
              <span>{featuredItem.mediaType === 'series' ? 'Serie' : 'Película'}</span>
            </div>

            <h1 className="hero-billboard__title">{featuredItem.title}</h1>

            <div className="hero-billboard__meta">
              <span className={`badge badge--${normalizeQualityClass(featuredItem.quality)}`}>
                {featuredItem.quality}
              </span>
              {featuredItem.releaseYear && <span>{featuredItem.releaseYear}</span>}
              {featuredItem.rating !== null && (
                <span>★ {formatRating(featuredItem.rating)}</span>
              )}
              {featuredItem.duration && <span>{formatDuration(featuredItem.duration)}</span>}
              <span>{featuredItem.availabilityLabel}</span>
            </div>

            {featuredItem.description && (
              <p className="hero-billboard__desc">{featuredItem.description}</p>
            )}

            <div className="hero-billboard__actions">
              <button
                id="hero-play-btn"
                type="button"
                className="btn btn--primary"
                onClick={() => onPlayItem(featuredItem)}
              >
                <PlayIcon />
                <span>Reproducir</span>
              </button>

              <button
                id="hero-detail-btn"
                type="button"
                className="btn btn--secondary"
                onClick={() => onOpenDetail(featuredItem)}
              >
                <InfoIcon />
                <span>Más información</span>
              </button>

              <button
                id="hero-watchlist-btn"
                type="button"
                className="btn btn--ghost"
                onClick={() => onToggleWatchlist(featuredItem)}
                aria-pressed={featuredSaved}
              >
                <BookmarkIcon filled={featuredSaved} />
                <span>{featuredSaved ? 'En mi lista' : 'Mi lista'}</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="hero-billboard hero-billboard--compact" aria-label="FILMBOX Streaming">
          <div className="hero-billboard__vignette" aria-hidden="true" />
          <div className="hero-billboard__content">
            <div className="hero-billboard__eyebrow">
              <span>Películas y Series · Streaming</span>
            </div>
            <h1 className="hero-billboard__title">
              Tu catálogo cinematográfico en tiempo real
            </h1>
            <p className="hero-billboard__desc">
              Explora películas y series organizadas en 13 secciones dinámicas alimentadas por
              Supabase PostgreSQL, sin archivos JSON estáticos y listas para conectarse con
              FILMBOX ADMIN.
            </p>
          </div>
        </section>
      )}

      {/* Quick Category Jump Strip */}
      {sections.length > 0 && hasPopulatedSections && (
        <div className="category-nav-strip" role="navigation" aria-label="Ir a categoría">
          {sections
            .filter((s) => s.items.length > 0)
            .map((section) => (
              <button
                key={section.id}
                type="button"
                className="category-pill"
                onClick={() => scrollToSection(section.slug)}
              >
                {section.title}
              </button>
            ))}
        </div>
      )}

      {/* Status-driven Catalog Body */}
      {status === 'loading' && (
        <>
          <SkeletonRow title="Recién agregadas" count={6} />
          <SkeletonRow title="En tendencia" count={6} />
          <SkeletonRow title="Películas" count={6} />
          <SkeletonRow title="Series" count={6} />
        </>
      )}

      {status === 'unconfigured' && (
        <div style={{ padding: '0 var(--page-pad-x)' }}>
          <SupabaseSetupPanel onRetry={onReload} />
          <div style={{ marginTop: 32 }}>
            <div className="carousel-section__header" style={{ paddingLeft: 0, paddingRight: 0 }}>
              <h2 className="carousel-section__title" style={{ color: 'var(--text-secondary)' }}>
                Estructura de las 13 categorías configuradas en PostgreSQL
              </h2>
            </div>
            <div className="category-nav-strip" style={{ paddingLeft: 0, paddingRight: 0, flexWrap: 'wrap' }}>
              {DEFAULT_CATEGORY_LABELS.map((label) => (
                <span key={label} className="category-pill" style={{ cursor: 'default' }}>
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div style={{ padding: '0 var(--page-pad-x)' }}>
          <ErrorPanel
            message={errorMessage ?? 'Error al comunicarse con Supabase PostgreSQL.'}
            onRetry={onReload}
          />
        </div>
      )}

      {status === 'ready' && (
        <>
          {totalPublishedCount === 0 && (
            <div style={{ padding: '0 var(--page-pad-x) 28px' }}>
              <div className="state-panel state-panel--wide" style={{ margin: '0 auto' }}>
                <h2 className="state-panel__title">Base de datos conectada y lista</h2>
                <p className="state-panel__desc" style={{ marginBottom: 0 }}>
                  Aún no hay películas ni series con estado{' '}
                  <code className="inline-code">published</code> en tu base de datos Supabase.
                  En cuanto publiques contenido mediante SQL o el futuro{' '}
                  <strong>FILMBOX ADMIN</strong>, aparecerá automáticamente en estas secciones
                  horizontales.
                </p>
              </div>
            </div>
          )}

          {sections.map((section) => (
            <CarouselSection
              key={section.id}
              section={section}
              onSelectItem={onOpenDetail}
              showEmptyRow={totalPublishedCount === 0}
            />
          ))}
        </>
      )}
    </main>
  );
}
