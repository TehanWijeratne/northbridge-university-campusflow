import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError, type ApiError } from '@/api/client';

/**
 * Loads data from the API and tracks loading / error / refreshing state.
 * Re-fetches whenever the screen regains focus so lists stay fresh after edits on other screens.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const fetcherRef = useRef(fetcher);
  const first = useRef(true);

  // Always call the latest fetcher (it closes over current filters). Declared before the
  // load effect below so it runs first.
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    try {
      setData(await fetcherRef.current());
      setError(null);
    } catch (e) {
      setError(toApiError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload when dependencies (e.g. filters) change
  useEffect(() => {
    void load(first.current ? 'initial' : 'silent');
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // Silent refresh when navigating back to the screen
  const mounted = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (mounted.current) void load('silent');
      mounted.current = true;
    }, [load]),
  );

  return {
    data,
    setData,
    loading,
    refreshing,
    error,
    reload: () => load('initial'),
    refresh: () => load('refresh'),
  };
}

/** Debounces a fast-changing value (search boxes). */
export function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
