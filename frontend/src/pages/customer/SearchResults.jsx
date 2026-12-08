import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus } from 'lucide-react';
import SearchFilters from '../../components/customer/SearchFilters';
import { usePageTitle } from '../../hooks/useSiteData';

/** Bus list + seat booking arrive in the next part; for now the search can be refined here. */
export default function SearchResults() {
  const [params] = useSearchParams();
  const initial = { from: params.get('from') || '', to: params.get('to') || '', date: params.get('date') || '' };
  usePageTitle(initial.from && initial.to ? `${initial.from} to ${initial.to}` : 'Search buses');
  return (
    <>
      <div className="page-hero" style={{ paddingBottom: 100 }}>
        <div className="site-container">
          <h1>{initial.from && initial.to ? `${initial.from} → ${initial.to}` : 'Search buses'}</h1>
        </div>
      </div>
      <div className="site-container">
        <SearchFilters key={params.toString()} initial={initial} />
        <div className="site-card notice" style={{ marginTop: 24 }}>
          <Bus size={36} color="var(--primary)" />
          <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>Online booking is opening soon</h2>
          <p style={{ marginTop: 6 }}>Bus timings and seat selection for this route will be available here shortly.</p>
        </div>
      </div>
    </>
  );
}
