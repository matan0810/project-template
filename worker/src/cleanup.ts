import { DAY_MS } from '../../shared/time';
import { IDLE_YEARS } from '../../shared/account';
import {
  FAILURE_KEEP_DAYS,
  LOG_KEEP_DAYS,
  LOG_KEEP_LINES,
  REFUSAL_KEEP_DAYS,
} from '../../shared/admin';
import { ERROR_KEEP_DAYS } from '../../shared/errorReport';
import { REPORT_KEEP_DAYS } from '../../shared/reports';
import { USE_KEEP_DAYS, dayOfUse } from '../../shared/usage';
import { adminCodes } from './admins';
import { SIGN_IN_MS } from './auth';
// groups:start
import { cleanGroups } from './groups/forget';
// groups:end
import { forgetUsers } from './me';
import { CODE_MS } from './session';
import type { Env } from './env';

/** An account nobody used for this long is deleted, with all it holds; leap years are never cut short. */
export const IDLE_ACCOUNT_MS = IDLE_YEARS * 365.25 * DAY_MS;

/**
 * Deletes everything whose time is up, on the Worker's schedule (`wrangler.jsonc`, every ten
 * minutes), so nothing waits on a request to go and nobody has to remember it: errors, reports, the
 * server's failures, a day's use and refusals, a message to everyone, the admins' log, the sums behind the daily limits once their window ends,
 * expired sessions, unfinished sign-ins, unused sign-in codes, whoever has long been out of a group, old lines of the groups' logs and idle
 * accounts, except an admin's.
 */
export async function cleanUp(env: Env, now: number = Date.now()): Promise<void> {
  const sql = env.DB;
  await sql.batch([
    sql.prepare('DELETE FROM errors WHERE first_at < ?1').bind(now - ERROR_KEEP_DAYS * DAY_MS),
    sql.prepare('DELETE FROM uses WHERE day < ?1').bind(dayOfUse(now - USE_KEEP_DAYS * DAY_MS)),
    sql
      .prepare('DELETE FROM server_errors WHERE last_at < ?1')
      .bind(now - FAILURE_KEEP_DAYS * DAY_MS),
    sql
      .prepare('DELETE FROM refusals WHERE day < ?1')
      .bind(dayOfUse(now - REFUSAL_KEEP_DAYS * DAY_MS)),
    // The day it is from is one of them, so none is kept longer.
    sql
      .prepare('DELETE FROM reports WHERE day <= ?1')
      .bind(dayOfUse(now - REPORT_KEEP_DAYS * DAY_MS)),
    sql.prepare('DELETE FROM site_state WHERE until < ?1').bind(now),
    sql
      .prepare(
        'DELETE FROM admin_log WHERE at < ?1 OR id <= (SELECT coalesce(max(id), 0) FROM admin_log) - ?2',
      )
      .bind(now - LOG_KEEP_DAYS * DAY_MS, LOG_KEEP_LINES),
    sql.prepare('DELETE FROM counters WHERE until < ?1').bind(now),
    sql.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    sql.prepare('DELETE FROM sign_ins WHERE created_at < ?1').bind(now - SIGN_IN_MS),
    sql.prepare('DELETE FROM sign_in_codes WHERE created_at < ?1').bind(now - CODE_MS),
    // groups:start
    ...cleanGroups(sql, now),
    // groups:end
    // A user's id begins with their code (`accountCode`), without its dashes.
    ...forgetUsers(
      sql,
      'last_seen_at < ?1 AND substr(id, 1, 12) NOT IN (SELECT value FROM json_each(?2))',
      now - IDLE_ACCOUNT_MS,
      JSON.stringify(adminCodes(env).map((code) => code.replaceAll('-', ''))),
    ),
  ]);
}
