import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

/** Loads a GET endpoint and tracks its loading and error states. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, error: null, loading: true }));
    api(path, { signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ data: null, error, loading: false });
      });
    // Cancelling stops a slow old response from replacing a newer one.
    return () => controller.abort();
  }, [path, version]);

  return { ...state, reload };
}
