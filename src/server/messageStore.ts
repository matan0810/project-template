import { useSyncExternalStore } from 'react';
import { parseSite, type SiteMessage } from '../../shared/admin';
import { callApi } from './api';

// What an admin tells everyone (GET /site). Kept in memory alone: gone from the server, it is
// gone from the next visit. A server that does not answer tells nothing, and nothing is missed.

let message: SiteMessage | null = null;
const listeners = new Set<() => void>();

/** Shown at once, also on the admin's own page after a change. */
export function showMessage(next: SiteMessage | null): void {
  message = next;
  for (const listener of listeners) listener();
}

export async function askMessage(): Promise<void> {
  const answer = await callApi('GET', '/site');
  const site = answer?.ok ? parseSite(await answer.json().catch(() => null)) : undefined;
  if (site) showMessage(site.message);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useSiteMessage = (): SiteMessage | null =>
  useSyncExternalStore(subscribe, () => message);
