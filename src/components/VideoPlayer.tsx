import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';
import type { PlaybackSource } from '../types/domain';
import { isSafeHttpUrl, toEmbedUrl } from '../utils/playback';
import { AlertIcon, RefreshIcon } from './Icons';

interface VideoPlayerProps {
  source: PlaybackSource | null;
  title: string;
  posterUrl?: string | null;
  initialTimeSeconds?: number;
  onProgress?: (currentSeconds: number, durationSeconds: number) => void;
  onEnded?: () => void;
}

export function VideoPlayer({
  source,
  title,
  posterUrl,
  initialTimeSeconds = 0,
  onProgress,
  onEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastReportRef = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setError(null);
  }, [source?.url, reloadNonce]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !source) return;
    if (source.sourceType === 'embed') return;

    if (!isSafeHttpUrl(source.url)) {
      setError('La URL de reproducción configurada no es válida o utiliza un protocolo no permitido.');
      return;
    }

    let hls: Hls | null = null;

    const applyInitialSeek = () => {
      if (initialTimeSeconds > 5 && videoEl.duration && initialTimeSeconds < videoEl.duration - 10) {
        try {
          videoEl.currentTime = initialTimeSeconds;
        } catch {
          // Ignore seek errors before readyState allows
        }
      }
    };

    if (source.sourceType === 'hls') {
      if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        videoEl.src = source.url;
        videoEl.addEventListener('loadedmetadata', applyInitialSeek, { once: true });
      } else if (Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
        });
        hls.loadSource(source.url);
        hls.attachMedia(videoEl);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          applyInitialSeek();
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setError(
              'No fue posible cargar la transmisión HLS. Verifica la disponibilidad de la fuente o intenta con otro servidor.'
            );
          }
        });
      } else {
        setError('Este navegador no soporta reproducción HLS (.m3u8).');
      }
    } else {
      videoEl.src = source.url;
      videoEl.addEventListener('loadedmetadata', applyInitialSeek, { once: true });
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [source, initialTimeSeconds, reloadNonce]);

  if (!source) {
    return (
      <div className="player-stage">
        <div className="player-stage__empty">
          <div className="state-panel__icon">
            <AlertIcon />
          </div>
          <h2 className="state-panel__title">Sin fuente de reproducción disponible</h2>
          <p className="state-panel__desc">
            Este título aún no tiene un enlace activo en{' '}
            <code className="inline-code">movie_sources</code> o{' '}
            <code className="inline-code">episodes</code>. Cuando sea agregado desde{' '}
            <strong>FILMBOX ADMIN</strong>, estará disponible automáticamente.
          </p>
        </div>
      </div>
    );
  }

  if (source.sourceType === 'embed') {
    const embedUrl = toEmbedUrl(source.url);
    if (!embedUrl) {
      return (
        <div className="player-stage">
          <div className="player-stage__empty">
            <h2 className="state-panel__title">Enlace de reproducción inválido</h2>
            <p className="state-panel__desc">
              No se pudo preparar la fuente integrada para este título.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="player-stage">
        <iframe
          key={`${embedUrl}-${reloadNonce}`}
          src={embedUrl}
          title={title}
          className="player-stage__iframe"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <div className="player-stage">
      <video
        key={`${source.id}-${reloadNonce}`}
        ref={videoRef}
        className="player-stage__video"
        controls
        playsInline
        preload="metadata"
        poster={posterUrl ?? undefined}
        onError={() =>
          setError(
            'Error al reproducir el video. El enlace podría haber expirado o bloquear el acceso desde el navegador.'
          )
        }
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (!onProgress || !Number.isFinite(el.duration) || el.duration <= 0) return;
          const now = Date.now();
          if (now - lastReportRef.current >= 5000) {
            lastReportRef.current = now;
            onProgress(el.currentTime, el.duration);
          }
        }}
        onEnded={onEnded}
      >
        Tu navegador no soporta la etiqueta de video HTML5.
      </video>

      {error && (
        <div className="player-error-overlay" role="alert">
          <div className="state-panel__icon" style={{ marginBottom: 4 }}>
            <AlertIcon />
          </div>
          <h3 className="state-panel__title" style={{ margin: 0, fontSize: '1.1rem' }}>
            Error de reproducción
          </h3>
          <p className="state-panel__desc" style={{ margin: '0 auto 8px' }}>
            {error}
          </p>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            <RefreshIcon width={15} height={15} />
            <span>Reintentar</span>
          </button>
        </div>
      )}
    </div>
  );
}
