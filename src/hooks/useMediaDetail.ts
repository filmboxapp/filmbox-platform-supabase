import { useCallback, useEffect, useState } from 'react';
import { env } from '../config/env';
import { fetchMediaDetail } from '../services/detailService';
import type { CatalogLoadStatus, MediaDetail, MediaType } from '../types/domain';

export function useMediaDetail(mediaType: MediaType | null, slug: string | null) {
  const [media, setMedia] = useState<MediaDetail | null>(null);
  const [status, setStatus] = useState<CatalogLoadStatus>(
    env.isSupabaseConfigured ? 'loading' : 'unconfigured'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(
    async (forceRefresh = false) => {
      if (!mediaType || !slug) {
        setMedia(null);
        setStatus('idle');
        return;
      }

      if (!env.isSupabaseConfigured) {
        setMedia(null);
        setStatus('unconfigured');
        return;
      }

      setStatus('loading');
      setErrorMessage(null);

      try {
        const result = await fetchMediaDetail(mediaType, slug, { forceRefresh });
        setMedia(result);
        setStatus('ready');
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'No se pudo cargar la información del título.'
        );
        setStatus('error');
      }
    },
    [mediaType, slug]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const reload = useCallback(() => {
    void load(true);
  }, [load]);

  return {
    media,
    status,
    errorMessage,
    reload,
  };
}
