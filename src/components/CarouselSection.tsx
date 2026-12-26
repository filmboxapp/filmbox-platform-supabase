import { useCallback, useEffect, useRef, useState } from 'react';
import type { HomeSectionData, MediaItem } from '../types/domain';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { MediaCard } from './MediaCard';

interface CarouselSectionProps {
  section: HomeSectionData;
  onSelectItem: (item: MediaItem) => void;
  showEmptyRow?: boolean;
}

export function CarouselSection({ section, onSelectItem, showEmptyRow = false }: CarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener('scroll', syncScrollState, { passive: true });
    window.addEventListener('resize', syncScrollState);
    return () => {
      el.removeEventListener('scroll', syncScrollState);
      window.removeEventListener('resize', syncScrollState);
    };
  }, [section.items.length, syncScrollState]);

  const scrollByDirection = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({ left: distance * direction, behavior: 'smooth' });
  };

  if (section.items.length === 0 && !showEmptyRow) {
    return null;
  }

  return (
    <section
      id={`section-${section.slug}`}
      className="carousel-section"
      aria-labelledby={`heading-${section.slug}`}
    >
      <div className="carousel-section__header">
        <div className="carousel-section__title-group">
          <h2 id={`heading-${section.slug}`} className="carousel-section__title">
            {section.title}
          </h2>
          {section.items.length > 0 && (
            <span className="carousel-section__count">{section.items.length}</span>
          )}
        </div>

        {section.items.length > 0 && (
          <div className="carousel-section__controls">
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => scrollByDirection(-1)}
              disabled={!canPrev}
              aria-label={`Desplazar ${section.title} hacia la izquierda`}
            >
              <ChevronLeftIcon width={17} height={17} />
            </button>
            <button
              type="button"
              className="carousel-arrow"
              onClick={() => scrollByDirection(1)}
              disabled={!canNext}
              aria-label={`Desplazar ${section.title} hacia la derecha`}
            >
              <ChevronRightIcon width={17} height={17} />
            </button>
          </div>
        )}
      </div>

      {section.items.length > 0 ? (
        <div ref={trackRef} className="carousel-track" role="list">
          {section.items.map((item) => (
            <div key={`${item.mediaType}-${item.id}`} role="listitem">
              <MediaCard item={item} onSelect={() => onSelectItem(item)} />
            </div>
          ))}
        </div>
      ) : (
        <div className="carousel-empty-row">
          <span>Sin títulos publicados aún en esta sección.</span>
        </div>
      )}
    </section>
  );
}
