import type { Use } from '../../shared/usage';
import { readSaved, writeSaved } from '../hooks/storage';
import { SAVED } from '../saved';
import { callApi } from './api';
import { asksNotToCount, readCounted } from './counted';
import { readAccount } from './session';

/**
 * Tells the server what this device did today for the first time: never who, and with no
 * session. The admin's own visits are left out, and so is a device that cannot save, which
 * would count again on every visit.
 */
export async function reportUses(uses: readonly Use[]): Promise<void> {
  if (!navigator.onLine || asksNotToCount(navigator) || readAccount()?.admin) return;
  const counted = readCounted(readSaved(SAVED.counted), Date.now());
  const fresh = uses.filter((use) => !counted.uses.includes(use));
  if (!fresh.length) return;
  const text = JSON.stringify({ day: counted.day, uses: [...counted.uses, ...fresh] });
  writeSaved(SAVED.counted, text);
  if (readSaved(SAVED.counted) !== text) return;
  await callApi('POST', '/uses', { body: { uses: fresh }, keepalive: true });
}
