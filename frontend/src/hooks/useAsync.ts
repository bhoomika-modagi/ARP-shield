import { useCallback, useEffect, useRef, useState } from 'react';
import { toErrorMessage } from '../services/apiClient';

export interface AsyncState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Runs an async loader and exposes loading / error / data. Stale responses (from a previous
 * dependency set or after unmount) are ignored, so a slow request can never overwrite a newer one.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    loader()
      .then((d) => {
        if (latest.current === id) {
          setData(d);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (latest.current === id) {
          setError(toErrorMessage(e));
          setLoading(false);
        }
      });
    return () => {
      latest.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}
