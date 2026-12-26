import { AlertIcon, DatabaseIcon, RefreshIcon } from './Icons';

interface SupabaseSetupPanelProps {
  onRetry?: () => void;
}

export function SupabaseSetupPanel({ onRetry }: SupabaseSetupPanelProps) {
  return (
    <div className="state-panel state-panel--wide" role="status">
      <div className="state-panel__icon" style={{ marginLeft: 0 }}>
        <DatabaseIcon />
      </div>
      <h2 className="state-panel__title">Conecta tu base de datos Supabase PostgreSQL</h2>
      <p className="state-panel__desc">
        Esta versión de FILMBOX no utiliza <code className="inline-code">Peliculas.json</code> ni
        contenido ficticio estático. Todo el catálogo se carga en tiempo real desde PostgreSQL
        mediante Supabase y queda preparado para el futuro proyecto independiente{' '}
        <strong>FILMBOX ADMIN</strong>.
      </p>

      <ol className="setup-steps">
        <li>
          Ejecuta en orden las migraciones SQL de{' '}
          <code className="inline-code">supabase/migrations/</code> (esquema relacional, políticas
          RLS, Storage y las 13 secciones de inicio).
        </li>
        <li>
          Crea un archivo <code className="inline-code">.env</code> en la raíz del proyecto a partir
          de <code className="inline-code">.env.example</code>:
          <pre className="code-block">{`VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_publica_anon`}</pre>
        </li>
        <li>
          Publica películas y series reales usando SQL o conectando{' '}
          <strong>FILMBOX ADMIN</strong> a la misma base de datos. Nunca expongas la clave{' '}
          <code className="inline-code">service_role</code> en el navegador.
        </li>
      </ol>

      {onRetry && (
        <div style={{ marginTop: 22 }}>
          <button type="button" className="btn btn--primary btn--sm" onClick={onRetry}>
            <RefreshIcon width={15} height={15} />
            <span>Reintentar conexión</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface ErrorPanelProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorPanel({ message, onRetry }: ErrorPanelProps) {
  return (
    <div className="state-panel" role="alert">
      <div className="state-panel__icon">
        <AlertIcon />
      </div>
      <h2 className="state-panel__title">No pudimos cargar el contenido</h2>
      <p className="state-panel__desc">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn--primary btn--sm" onClick={onRetry}>
          <RefreshIcon width={15} height={15} />
          <span>Reintentar</span>
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="state-panel">
      <div className="state-panel__icon">
        <DatabaseIcon />
      </div>
      <h2 className="state-panel__title">{title}</h2>
      <p className="state-panel__desc">{description}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn--secondary btn--sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
