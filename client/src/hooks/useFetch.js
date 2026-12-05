import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/client';

/**
 * Declarative data loader with loading/error/retry semantics.
 * Captures BOTH `data` and `meta` from the standard response envelope.
 * useFetch('/foods?featured=true', { enabled: true })
 */
export function useFetch(url, { enabled = true, initial = null, transform } = {}) {
  const [data, setData] = useState(initial);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && url));
  const [error, setError] = useState(null);
  const alive = useRef(true);
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const load = useCallback(async () => {
    if (!url || !enabled) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url);
      if (!alive.current) return undefined;
      const json = res.data || {};
      const payload = json?.data ?? json;
      const result = transformRef.current ? transformRef.current(payload, json?.meta) : payload;
      setData(result);
      setMeta(json?.meta ?? null);
      return result;
    } catch (err) {
      if (!alive.current) return undefined;
      setError({ message: err?.response?.data?.message || err.message || 'Something went wrong.', ...err });
      return undefined;
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [url, enabled]);

  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  return { data, meta, loading, error, reload: load, setData };
}

export default useFetch;
