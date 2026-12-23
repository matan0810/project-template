import { useMemo, useSyncExternalStore } from 'react';
import { ACCOUNT_CODE, displayName } from '../../shared/account';
import { isRecord } from '../../shared/check';
import { readSaved, readStored, writeStored } from '../hooks/storage';
import { SAVED } from '../saved';

/**
 * The account signed in on this device: its session token, the first name it shows, and, once
 * the server has said, its code and whether it is an admin.
 */
export interface Account {
  token: string;
  name: string;
  code?: string;
  admin?: true;
}

const TOKEN = /^[\w-]{20,100}$/;

export function parseAccount(value: unknown): Account | undefined {
  if (!isRecord(value) || typeof value.token !== 'string' || !TOKEN.test(value.token))
    return undefined;
  const { token, name, code, admin } = value;
  return {
    token,
    name: displayName(name),
    ...(typeof code === 'string' && ACCOUNT_CODE.test(code) ? { code } : {}),
    ...(admin === true ? { admin } : {}),
  };
}

export const readAccount = (): Account | undefined =>
  readStored(readSaved(SAVED.account), undefined, parseAccount);

const CHANGED = `${SAVED.account}:changed`;

export function saveAccount(account: Account | undefined): void {
  writeStored(SAVED.account, account);
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  // This tab's own changes, and the other tabs'.
  window.addEventListener(CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}

/** The account signed in here, followed as it changes. */
export function useAccount(): Account | undefined {
  const saved = useSyncExternalStore(subscribe, () => readSaved(SAVED.account));
  return useMemo(() => readStored(saved, undefined, parseAccount), [saved]);
}
