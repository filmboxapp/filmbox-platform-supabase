interface SkeletonRowProps {
  title?: string;
  count?: number;
}

export function SkeletonRow({ title, count = 6 }: SkeletonRowProps) {
  return (
    <section className="carousel-section" aria-busy="true" aria-label={title ?? 'Cargando sección'}>
      <div className="carousel-section__header">
        {title ? (
          <h2 className="carousel-section__title">{title}</h2>
        ) : (
          <div className="skeleton" style={{ width: 180, height: 22 }} />
        )}
      </div>
      <div className="carousel-track">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="skeleton-card" aria-hidden="true">
            <div className="skeleton skeleton-card__poster" />
            <div className="skeleton-card__body">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line skeleton-line--short" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SkeletonGrid({ count = 10 }: { count?: number }) {
  return (
    <div className="media-grid" aria-busy="true" aria-label="Cargando resultados">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-card" style={{ width: '100%' }} aria-hidden="true">
          <div className="skeleton skeleton-card__poster" />
          <div className="skeleton-card__body">
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line skeleton-line--short" />
          </div>
        </div>
      ))}
    </div>
  );
}
