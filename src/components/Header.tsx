import { useEffect, useState } from 'react';
import type { CatalogLoadStatus } from '../types/domain';
import { PlayIcon, RefreshIcon } from './Icons';

interface HeaderProps {
  dbStatus: CatalogLoadStatus;
  onGoHome: () => void;
  onRefresh?: () => void;
}

export function Header({ dbStatus, onGoHome, onRefresh }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const dotClass =
    dbStatus === 'error'
      ? 'header-status-dot header-status-dot--error'
      : dbStatus === 'unconfigured'
        ? 'header-status-dot header-status-dot--warn'
        : 'header-status-dot';

  const statusLabel =
    dbStatus === 'error'
      ? 'Error DB'
      : dbStatus === 'unconfigured'
        ? 'Sin conexión DB'
        : dbStatus === 'loading'
          ? 'Sincronizando...'
          : 'PostgreSQL activo';

  return (
    <header className={`top-header ${scrolled ? 'top-header--scrolled' : ''}`}>
      <button
        id="brand-home-btn"
        type="button"
        className="brand-mark"
        onClick={onGoHome}
        aria-label="Ir al inicio de FILMBOX"
      >
        <span className="brand-mark__emblem">
          <PlayIcon width={14} height={14} />
        </span>
        <span className="brand-mark__word">
          FILM<span>BOX</span>
        </span>
      </button>

      <div className="header-actions">
        <span className="header-chip" title="Estado de conexión con Supabase PostgreSQL">
          <span className={dotClass} aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>
        {onRefresh && (
          <button
            id="catalog-refresh-btn"
            type="button"
            className="header-chip"
            onClick={onRefresh}
            aria-label="Actualizar catálogo desde la base de datos"
            title="Actualizar catálogo"
          >
            <RefreshIcon width={14} height={14} />
          </button>
        )}
      </div>
    </header>
  );
}
