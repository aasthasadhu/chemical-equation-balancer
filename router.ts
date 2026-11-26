import { useEffect, useState } from 'react';

export type Route = 'dashboard' | 'balancer' | 'matrix' | 'history' | 'about';

export function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h === 'balancer' || h === 'matrix' || h === 'history' || h === 'about') return h;
  return 'dashboard';
}

export function navigate(route: Route): void {
  window.location.hash = `/${route}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash());
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
