import { accountCode } from '../../shared/account';
import { isAdmin } from './admins';
import type { Env } from './env';
import { json } from './http';
import { userOf } from './session';
import type { Sql, Statement, Value } from './sql';

/** GET /me: the account's code, which names it to the owner, and whether it is an admin. */
export async function readMe(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  return json({ code: accountCode(user), admin: isAdmin(env, user) });
}

/** DELETE /me: the account and everything it has, on every device, in one batch. */
export async function deleteAccount(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await env.DB.batch(forgetUsers(env.DB, 'id = ?1', user));
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * The statements that delete the users a condition on `users` picks, and all they own. A new
 * table with something of a person's gets a line here, before the users themselves; a test
 * fails for a table that refers to `users` and is not here.
 */
export function forgetUsers(sql: Sql, where: string, ...values: Value[]): Statement[] {
  const picked = `SELECT id FROM users WHERE ${where}`;
  return [
    // The log stays, without the code of whoever is gone (`accountCode`: a stored id's beginning).
    sql
      .prepare(
        `UPDATE admin_log SET by_code = NULL WHERE by_code IS NOT NULL AND replace(by_code, '-', '') IN
           (SELECT substr(id, 1, 12) FROM users WHERE ${where})`,
      )
      .bind(...values),
    sql.prepare(`DELETE FROM sign_in_codes WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM sessions WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM users WHERE ${where}`).bind(...values),
  ];
}
