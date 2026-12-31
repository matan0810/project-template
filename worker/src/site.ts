import { DAY_MS } from '../../shared/time';
import {
  parseMessage,
  parseNewMessage,
  parsePause,
  type AdminAct,
  type SiteMessage,
  type Stop,
} from '../../shared/admin';
import { readAdmin } from './admin';
import { logged } from './adminLog';
import { adminOf } from './admins';
import type { Env } from './env';
import { HttpError, json, readJson } from './http';
import { address, limited } from './rate';
import { first, int, text } from './sql';

// What an admin sets for the whole site (SERVER.md, "The admin's page"): a message to everyone,
// and what is stopped.

const BODY_MAX = 2048;
type Key = 'message' | 'pause' | 'pause-groups';

/** The message on the site now, and when it goes by itself. */
export async function messageNow(env: Env): Promise<(SiteMessage & { until: number }) | null> {
  const row = await first(
    env.DB.prepare("SELECT body, until FROM site_state WHERE key = 'message' AND until > ?1").bind(
      Date.now(),
    ),
  );
  const message = row && parseMessage(JSON.parse(text(row, 'body')));
  return message ? { ...message, until: int(row, 'until') } : null;
}

/** What each is kept under, and what the log calls stopping it and allowing it again. */
const PAUSES: Record<Stop, { key: Key; acts: [AdminAct, AdminAct] }> = {
  'sign-in': { key: 'pause', acts: ['stop', 'resume'] },
  // groups:start
  groups: { key: 'pause-groups', acts: ['stop-groups', 'resume-groups'] },
  // groups:end
};

/** Whether an admin stopped it. */
export const isStopped = async (env: Env, what: Stop): Promise<boolean> =>
  (await first(
    env.DB.prepare('SELECT key FROM site_state WHERE key = ?1').bind(PAUSES[what].key),
  )) !== undefined;

/**
 * GET /site: what everyone is told, signed in or not. Asked at every visit, so it is limited by
 * Cloudflare's own counter, which writes nothing in the database.
 */
export async function readSite(request: Request, env: Env): Promise<Response> {
  await limited(env, 'READ_LIMITER', address(request));
  const now = await messageNow(env);
  return json({ message: now && { he: now.he, en: now.en } });
}

const put = (env: Env, key: Key, body: unknown, until: number | null) =>
  env.DB.prepare(
    `INSERT INTO site_state (key, body, until) VALUES (?1, ?2, ?3)
     ON CONFLICT (key) DO UPDATE SET body = excluded.body, until = excluded.until`,
  ).bind(key, JSON.stringify(body), until);
const clear = (env: Env, key: Key) =>
  env.DB.prepare('DELETE FROM site_state WHERE key = ?1').bind(key);

/** POST /admin/message {he, en, days}: one line at the top of the site, for that long. */
export async function setMessage(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const message = parseNewMessage(await readJson(request, BODY_MAX));
  if (!message) throw new HttpError(400, 'Not a message');
  const { he, en, days } = message;
  await env.DB.batch([
    put(env, 'message', { he, en }, Date.now() + days * DAY_MS),
    logged(env, 'message'),
  ]);
  return readAdmin(request, env);
}

/** DELETE /admin/message */
export async function clearMessage(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  if (await messageNow(env))
    await env.DB.batch([clear(env, 'message'), logged(env, 'message-down')]);
  return readAdmin(request, env);
}

/** POST /admin/pause {what, paused}: stops one thing for all but the admins, or allows it again. */
export async function setPause(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const asked = parsePause(await readJson(request, BODY_MAX));
  if (!asked) throw new HttpError(400, 'Not a choice');
  const { what, paused } = asked;
  const { key, acts } = PAUSES[what];
  if (paused !== (await isStopped(env, what)))
    await env.DB.batch([
      paused ? put(env, key, true, null) : clear(env, key),
      logged(env, acts[paused ? 0 : 1]),
    ]);
  return readAdmin(request, env);
}
