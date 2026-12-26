import { useCallback, useEffect, useState } from 'react';
import { env } from '../config/env';
import { fetchHomeCatalog, type HomeCatalogResult } from '../services/catalogService';
import type { CatalogLoadStatus } from '../types/domain';

const EMPTY_CATALOG: HomeCatalogResult = {
  sections: [],
  featuredItem: null,
  totalPublishedCount: 0,
  genres: [],
};

export function useHomeCatalog() {
  const [data, setData] = useState<HomeCatalogResult>(EMPTY_CATALOG);
  const [status, setStatus] = useState<CatalogLoadStatus>(
    env.isSupabaseConfigured ? 'loading' : 'unconfigured'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async (forceRefresh = false) => {
    if (!env.isSupabaseConfigured) {
      setStatus('unconfigured');
      setErrorMessage(null);
      return;
    }

    setStatus('loading');
    setErrorMessage(null);

    try {
      const result = await fetchHomeCatalog({ forceRefresh });
      setData(result);
      setStatus('ready');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No fue posible conectar con la base de datos.'
      );
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const reload = useCallback(() => {
    void load(true);
  }, [load]);

  return {
    ...data,
    status,
    errorMessage,
    reload,
  };
}
