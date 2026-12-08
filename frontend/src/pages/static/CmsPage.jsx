import React, { useEffect, useState } from 'react';
import { publicApi } from '../../api/public.api';
import { usePageTitle } from '../../hooks/useSiteData';

const cache = new Map();

/**
 * Renders admin-written page text. The text is plain (never HTML): blank lines split paragraphs,
 * "# " / "## " lines become headings and "- " lines become bullet lists.
 */
export function PlainText({ body }) {
  const blocks = body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block, i) => {
    const lines = block.split('\n');
    if (/^#{1,3}\s/.test(lines[0]) && lines.length === 1) return <h2 key={i}>{lines[0].replace(/^#+\s*/, '')}</h2>;
    if (lines.every((l) => /^[-*•]\s/.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.replace(/^[-*•]\s*/, '')}</li>)}</ul>;
    if (/^#{1,3}\s/.test(lines[0])) {
      return <React.Fragment key={i}><h2>{lines[0].replace(/^#+\s*/, '')}</h2><p>{lines.slice(1).join('\n')}</p></React.Fragment>;
    }
    return <p key={i}>{block}</p>;
  });
}

export function useCmsPage(slug) {
  const [state, setState] = useState(() => (cache.has(slug) ? { page: cache.get(slug) } : { loading: true }));
  useEffect(() => {
    if (cache.has(slug)) { setState({ page: cache.get(slug) }); return undefined; }
    let alive = true;
    setState({ loading: true });
    publicApi.page(slug)
      .then((r) => { cache.set(slug, r.data.page || r.data); if (alive) setState({ page: cache.get(slug) }); })
      .catch((e) => alive && setState({ error: e.status === 404 ? 'missing' : e.message }));
    return () => { alive = false; };
  }, [slug]);
  return state;
}

const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export default function CmsPage({ slug, title, children, emptyText }) {
  const { page, loading, error } = useCmsPage(slug);
  usePageTitle(page?.title || title);
  return (
    <>
      <div className="page-hero">
        <div className="site-container">
          <h1>{page?.title || title}</h1>
          {page?.updatedAt && <p>Last updated {fmt(page.updatedAt)}</p>}
        </div>
      </div>
      <div className="site-container">
        {children}
        <div className="site-card prose" style={children ? { marginTop: 20 } : undefined}>
          {loading && <><div className="skeleton" style={{ height: 18, marginBottom: 12 }} /><div className="skeleton" style={{ height: 18, width: '80%' }} /></>}
          {page && <PlainText body={page.body} />}
          {error === 'missing' && <p>{emptyText || 'This page is being written. Please check back soon.'}</p>}
          {error && error !== 'missing' && <p style={{ color: 'var(--danger)' }}>{error}</p>}
        </div>
      </div>
    </>
  );
}
