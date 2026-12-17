import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false; // a slow older response must not overwrite a newer one
    async function load() {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const data = await api.get(path);
        if (!ignore) setState({ data, error: null, loading: false });
      } catch (err) {
        if (!ignore)
          setState({ data: null, error: err.message, status: err.status, loading: false });
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [path, reloadCount]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);
  return { ...state, reload };
}
