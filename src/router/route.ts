import { useMemo, useSyncExternalStore } from 'react';

/** Where the visitor is: the hash address split into its path and its query. */
export interface Route {
  /** The path's parts: `#/a/b?c=1` is ['a', 'b'], and the first screen is []. */
  parts: string[];
  params: URLSearchParams;
}

export function readRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s);
  return { parts: path.split('/').filter(Boolean), params: new URLSearchParams(query) };
}

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

/**
 * The current address. Addresses are in the hash, because GitHub Pages serves one page. A
 * site that grows nested screens or data loading moves to React Router.
 */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return useMemo(() => readRoute(hash), [hash]);
}
