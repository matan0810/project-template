import { ACCOUNT_CODE, SIGN_IN_BACK } from '../../shared/account';
import { isRecord } from '../../shared/check';
import { sha256 } from '../../shared/hash';
import { readSaved, writeSaved } from '../hooks/storage';
import { SAVED } from '../saved';
import { API_ORIGIN, callApi } from './api';
import { forgetDrafts } from './draft';
import { parseAccount, readAccount, saveAccount } from './session';

// Signing in and out (SERVER.md, part 2, "Sign-in"): the site's half of the flow.

/** A place on the site to come back to, or the first screen for anything else. */
export const safeBack = (back: unknown): string =>
  typeof back === 'string' && SIGN_IN_BACK.test(back) ? back : '/';

/** The link of a sign-in button: the site's own step on the way to Google (SignIn.tsx). */
export const signInHref = (back: string): string => `#/sign-in?back=${encodeURIComponent(back)}`;

/** The form for telling of a problem, which goes with the name of the screen it was met on. */
export const reportHref = (screen: string): string =>
  `#/report?from=${encodeURIComponent(screen || 'home')}`;

/**
 * The address that signs in with Google and comes back to `back`. It carries the hash of a
 * secret kept in this browser, which `finishSignIn` must show: a link with someone else's code
 * opens nothing here.
 */
export async function startSignIn(back: string): Promise<string> {
  const secret = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  writeSaved(SAVED.signIn, secret);
  const query = new URLSearchParams({ back: safeBack(back), device: await sha256(secret) });
  return `${API_ORIGIN}/auth/google?${query}`;
}

/**
 * Trades the one-time code Google's sign-in came back with for the session. Gives the place to
 * go back to, or undefined when the code did not work (used, late, or of another browser).
 */
async function trade(code: string): Promise<string | undefined> {
  const secret = readSaved(SAVED.signIn);
  if (!secret) return undefined;
  const answer = await callApi('POST', '/auth/session', { body: { code, secret } });
  const body: unknown = answer?.ok ? await answer.json().catch(() => null) : null;
  const account = parseAccount(body);
  if (!account || !isRecord(body)) return undefined;
  writeSaved(SAVED.signIn, null);
  saveAccount({ token: account.token, name: account.name });
  await refreshAccount();
  return safeBack(body.back);
}

let trading: { code: string; back: Promise<string | undefined> } | undefined;
/** `trade`, once for a code however many times the screen is drawn: a code works once. */
export function finishSignIn(code: string): Promise<string | undefined> {
  if (trading?.code !== code) trading = { code, back: trade(code) };
  return trading.back;
}

/** A call as the account signed in. A session that ended elsewhere signs this device out. */
export async function callAsAccount(
  method: string,
  path: string,
  body?: unknown,
  invite?: string,
): Promise<Response | undefined> {
  const account = readAccount();
  if (!account) return undefined;
  const answer = await callApi(method, path, {
    body,
    token: account.token,
    ...(invite ? { invite } : {}),
  });
  if (answer?.status === 401 && readAccount()?.token === account.token) saveAccount(undefined);
  return answer;
}

/** The account's code and whether it is an admin, as the server says; kept with the session. */
export async function refreshAccount(): Promise<void> {
  const answer = await callAsAccount('GET', '/me');
  const body: unknown = answer?.ok ? await answer.json().catch(() => null) : null;
  const account = readAccount();
  if (!account || !isRecord(body) || typeof body.code !== 'string' || !ACCOUNT_CODE.test(body.code))
    return;
  const { token, name } = account;
  const admin = body.admin === true;
  if (account.code === body.code && Boolean(account.admin) === admin) return;
  saveAccount({ token, name, code: body.code, ...(admin ? { admin } : {}) });
}

/** Signs this device out. The account stays, and so do its other devices. */
export async function signOut(): Promise<void> {
  await callAsAccount('DELETE', '/auth/session');
  saveAccount(undefined);
  forgetDrafts();
}

/**
 * How deleting ended: `failed` deleted nothing, `signed-out` had no session to delete by, and
 * `owner-stays` owns a group others are in.
 */
export type Deleted = 'done' | 'failed' | 'signed-out' | 'owner-stays';

/** Deletes the account with everything it has, and signs every device out. */
export async function deleteAccount(): Promise<Deleted> {
  const answer = await callAsAccount('DELETE', '/me');
  if (answer?.status === 401) return 'signed-out';
  if (answer?.status === 409) return 'owner-stays';
  if (answer?.status !== 204) return 'failed';
  saveAccount(undefined);
  forgetDrafts();
  return 'done';
}
