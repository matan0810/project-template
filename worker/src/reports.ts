import {
  ADMIN_REPORTS_MAX,
  parseReport,
  REPORT_BODY_MAX,
  REPORTS_PER_DAY,
  REPORTS_PER_DAY_IN_ALL,
  type AdminReport,
} from '../../shared/reports';
import { dayOfUse } from '../../shared/usage';
import { readAdmin } from './admin';
import { logged } from './adminLog';
import { adminOf } from './admins';
import type { Env } from './env';
import { HttpError, json, readJson } from './http';
import { keyed } from './pepper';
import { capped, limited } from './rate';
import { userOf } from './session';
import { first, int, rowId, rows, text, type Statement } from './sql';

// Problems people tell of. Only someone signed in may, so that a flood has a cost; the account is
// used to count their day and is not written beside the words.

/** The name an account's reports are counted under until the day ends: no other hash is like it. */
const counterOf = async (env: Env, user: string) => `report:${await keyed(env, `report:${user}`)}`;

/** POST /reports {words, screen, version} */
export async function createReport(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await limited(env, 'WRITE_LIMITER', user);
  const report = parseReport(await readJson(request, REPORT_BODY_MAX));
  if (!report) throw new HttpError(400, 'Not a report');
  const now = Date.now();
  await capped(env, await counterOf(env, user), REPORTS_PER_DAY, now);
  await capped(env, 'reports', REPORTS_PER_DAY_IN_ALL, now);
  await env.DB.prepare('INSERT INTO reports (day, words, screen, version) VALUES (?1, ?2, ?3, ?4)')
    .bind(dayOfUse(now), report.words, report.screen, report.version)
    .run();
  return json({ ok: true }, 201);
}

/** Forgets that an account sent any today, when it is deleted. The reports are nobody's. */
export const forgetReporter = async (env: Env, user: string): Promise<Statement> =>
  env.DB.prepare('DELETE FROM counters WHERE key = ?1').bind(await counterOf(env, user));

/** The reports for `GET /admin`, the newest first. */
export const listReports = async (env: Env): Promise<AdminReport[]> =>
  (
    await rows(
      env.DB.prepare('SELECT * FROM reports ORDER BY id DESC LIMIT ?1').bind(ADMIN_REPORTS_MAX),
    )
  ).map((row) => ({
    id: int(row, 'id'),
    day: text(row, 'day'),
    words: text(row, 'words'),
    screen: text(row, 'screen'),
    version: text(row, 'version'),
  }));

/** DELETE /admin/reports/<id>: a report that was handled. */
export async function deleteReport(request: Request, env: Env, id: string): Promise<Response> {
  await adminOf(request, env);
  const found = rowId(id);
  if (await first(env.DB.prepare('SELECT id FROM reports WHERE id = ?1').bind(found)))
    await env.DB.batch([
      env.DB.prepare('DELETE FROM reports WHERE id = ?1').bind(found),
      logged(env, 'report-done'),
    ]);
  return readAdmin(request, env);
}
