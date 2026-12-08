import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads a paginated list from the backend. Search text is debounced; any filter change
 * goes back to page 1. Returns { items, pagination, summary, loading, error, reload, ... }.
 */
export function useServerList(fetcher, { filters = {}, limit = 20 } = {}) {
  // A ?search= in the address (e.g. from the topbar search) pre-fills the box.
  const initial = typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('search') || '') : '';
  const [search, setSearch] = useState(initial);
  const [debounced, setDebounced] = useState(initial.trim());
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ items: [], pagination: null, summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reqId = useRef(0);
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => { setPage(1); }, [debounced, filterKey]);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const r = await fetcher({ ...JSON.parse(filterKey), search: debounced, page, limit });
      if (id === reqId.current) setState(r.data);
    } catch (e) {
      if (id === reqId.current) setError(e.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [fetcher, filterKey, debounced, page, limit]);

  useEffect(() => { reload(); }, [reload]);

  return { ...state, loading, error, reload, search, setSearch, page, setPage };
}
