import { useEffect, useState } from 'react';

export type Route = '/' | '/meals' | '/quick' | '/sponsor' | '/wallet' | '/group' | '/costlens' | '/cart' | '/orders';
const ROUTES: Route[] = ['/', '/meals', '/quick', '/sponsor', '/wallet', '/group', '/costlens', '/cart', '/orders'];

function read(): Route {
  const h = window.location.hash.replace(/^#/, '') || '/';
  return (ROUTES as string[]).includes(h) ? (h as Route) : '/';
}

export function navigate(to: Route) {
  window.location.hash = to;
  window.scrollTo({ top: 0 });
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(read());
  useEffect(() => {
    const f = () => setR(read());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}
