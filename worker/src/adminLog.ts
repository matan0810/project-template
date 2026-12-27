import { accountCode } from '../../shared/account';
import { ADMIN_ACTS, ADMIN_LOG_MAX, type AdminAct, type AdminLogLine } from '../../shared/admin';
import type { Env } from './env';
import { int, rows, text, type Statement } from './sql';

/**
 * A line in the admins' log: what was done, when and by whom. It goes in the same batch as the
 * act, so neither is there without the other.
 */
export const logged = (env: Env, user: string, act: AdminAct): Statement =>
  env.DB.prepare('INSERT INTO admin_log (at, by_code, act) VALUES (?1, ?2, ?3)').bind(
    Date.now(),
    accountCode(user),
    act,
  );

/** The log for `GET /admin`, the newest first. An act no longer known stays in the table, unshown. */
export async function listLog(env: Env): Promise<AdminLogLine[]> {
  const found = await rows(
    env.DB.prepare('SELECT id, at, by_code, act FROM admin_log ORDER BY id DESC LIMIT ?1').bind(
      ADMIN_LOG_MAX,
    ),
  );
  return found.flatMap((row) => {
    const act = ADMIN_ACTS.find((one) => one === row.act);
    const by = row.by_code === null ? null : text(row, 'by_code');
    return act ? [{ id: int(row, 'id'), at: int(row, 'at'), act, by }] : [];
  });
}
