import { accountCode } from '../../shared/account';
import { isAdmin } from './admins';
import type { Env } from './env';
import { json } from './http';
import { forgetReporter } from './reports';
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
  await env.DB.batch([await forgetReporter(env, user), ...forgetUsers(env.DB, 'id = ?1', user)]);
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
    sql.prepare(`DELETE FROM sign_in_codes WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM sessions WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM users WHERE ${where}`).bind(...values),
  ];
}
