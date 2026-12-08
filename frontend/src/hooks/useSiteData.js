import { useEffect, useState } from 'react';
import { publicApi } from '../api/public.api';

// Settings + CMS content are fetched once per page load and shared by every customer page.
let cached = null;
let pending = null;

function load() {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = Promise.all([publicApi.settings(), publicApi.content()])
      .then(([s, c]) => {
        cached = { settings: s.data?.settings || s.data || {}, ...c.data };
        return cached;
      })
      .finally(() => { pending = null; });
  }
  return pending;
}

export function useSiteData() {
  const [data, setData] = useState(cached);
  const [error, setError] = useState('');
  useEffect(() => {
    if (cached) return undefined;
    let alive = true;
    load().then((d) => alive && setData(d)).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, []);
  return {
    loading: !data && !error,
    error,
    settings: data?.settings || {},
    banners: data?.banners || [],
    faqs: data?.faqs || [],
    pages: data?.pages || [],
  };
}

/** Today's date in India as YYYY-MM-DD (trips are dated in IST). */
export function todayIST(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | LazyBus` : 'LazyBus – Book bus tickets online';
  }, [title]);
}
