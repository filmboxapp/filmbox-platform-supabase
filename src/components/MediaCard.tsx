import { useState } from 'react';
import type { MediaItem } from '../types/domain';
import { normalizeQualityClass } from '../utils/formatters';
import { FilmIcon, PlayIcon } from './Icons';

interface MediaCardProps {
  item: Pick<
    MediaItem,
    'id' | 'mediaType' | 'title' | 'slug' | 'posterUrl' | 'quality' | 'availabilityLabel' | 'releaseYear'
  >;
  onSelect: () => void;
}

export function MediaCard({ item, onSelect }: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const qualityClass = normalizeQualityClass(item.quality);

  return (
    <button
      type="button"
      className="media-card"
      onClick={onSelect}
      aria-label={`Ver detalles de ${item.title} (${item.mediaType === 'series' ? 'Serie' : 'Película'})`}
    >
      <div className="media-card__poster-box">
        {item.posterUrl && !imgFailed ? (
          <img
            src={item.posterUrl}
            alt={`Póster de ${item.title}`}
            className="media-card__poster"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="media-card__poster-fallback">
            <FilmIcon />
            <span>Sin póster</span>
          </div>
        )}

        <div className="media-card__top-badges">
          <span className={`badge badge--${qualityClass}`}>{item.quality}</span>
          <span className="badge badge--availability">
            {item.mediaType === 'series' ? 'Serie' : 'Película'}
          </span>
        </div>

        <div className="media-card__hover-play" aria-hidden="true">
          <span className="media-card__play-circle">
            <PlayIcon width={18} height={18} />
          </span>
        </div>
      </div>

      <div className="media-card__body">
        <h3 className="media-card__title">{item.title}</h3>
        <div className="media-card__meta">
          <span className="media-card__availability">
            <span className="media-card__avail-dot" aria-hidden="true" />
            <span>{item.availabilityLabel || 'Disponible'}</span>
          </span>
          {item.releaseYear && <span>{item.releaseYear}</span>}
        </div>
      </div>
    </button>
  );
}
