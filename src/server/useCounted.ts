import { useEffect } from 'react';
import type { Use } from '../../shared/usage';
import { HAS_SERVER } from './api';

/**
 * Counts a use when `on`, once a day for this device (reportUses.ts). The code that counts
 * comes after the screen, so it never slows it; quiet however it goes. Only the built site:
 * work on it is not use.
 */
export function useCounted(use: Use, on = true): void {
  useEffect(() => {
    if (!on || !import.meta.env.PROD || !HAS_SERVER) return;
    import('./reportUses').then((m) => m.reportUses([use])).catch(() => undefined);
  }, [use, on]);
}
