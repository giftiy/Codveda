import { useCallback, useEffect, useRef, useState } from 'react';
import { graphql } from './api.js';

/** Runs a query on mount. `reload` keeps the current data on screen until the new data arrives. */
export function useGraphql(query, variables) {
  const [state, setState] = useState({ data: null, error: null });
  const latest = useRef(0);
  const key = JSON.stringify(variables);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    let next;
    try {
      next = { data: await graphql(query, key && JSON.parse(key)), error: null };
    } catch (error) {
      next = { data: null, error };
    }
    if (request === latest.current) setState(next); // ignore an answer that is no longer the newest
  }, [query, key]);

  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
