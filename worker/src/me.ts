import { accountCode } from '../../shared/account';
import { isAdmin } from './admins';
import type { Env } from './env';
import { done, json } from './http';
// groups:start
import { forgetInGroups, ownsWithOthers } from './groups/forget';
import { refuse } from './groups/refuse';
// groups:end
import { forgetReporter } from './reports';
import { userOf } from './session';
import type { Sql, Statement, Value } from './sql';

/** GET /me: the account's code, which names it to the owner, and whether it is an admin. */
export async function readMe(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  return json({ code: accountCode(user), admin: isAdmin(env, user) });
}

/**
 * DELETE /me: the account and everything it has, on every device, in one batch. Not while it owns
 * a group others are in: that is deleted first, by the person's own choice.
 */
export async function deleteAccount(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  // groups:start
  if (await ownsWithOthers(env.DB, user)) throw refuse('owner-stays');
  // groups:end
  await env.DB.batch([await forgetReporter(env, user), ...forgetUsers(env.DB, 'id = ?1', user)]);
  return done();
}

/**
 * The statements that delete the users a condition on `users` picks, and all they own. A new
 * table with something of a person's gets a line here, before the users themselves; a test
 * fails for a table that refers to `users` and still has a row of someone deleted.
 */
export function forgetUsers(sql: Sql, where: string, ...values: Value[]): Statement[] {
  const picked = `SELECT id FROM users WHERE ${where}`;
  return [
    // groups:start
    ...forgetInGroups(sql, where, ...values),
    // groups:end
    sql.prepare(`DELETE FROM sign_in_codes WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM sessions WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM users WHERE ${where}`).bind(...values),
  ];
}
