import { ADMIN_FAILURES_MAX, type AdminFailure } from '../../shared/admin';
import type { Env } from './env';
import { int, rows, text, type Sql } from './sql';

/**
 * Counts a failure of the server's own: the address as `ROUTES` writes it, so with no id and no
 * query, and the kind of error, with nothing of who met it. Best effort: the database may be
 * what failed.
 */
export async function recordFailure(sql: Sql, path: string, kind: string): Promise<void> {
  try {
    await sql
      .prepare(
        `INSERT INTO server_errors (path, kind, count, first_at, last_at) VALUES (?1, ?2, 1, ?3, ?3)
         ON CONFLICT (path, kind) DO UPDATE SET count = count + 1, last_at = excluded.last_at`,
      )
      .bind(path, kind, Date.now())
      .run();
  } catch {
    // The request still gets its answer, and the log line is already out.
  }
}

/** The failures for `GET /admin`, the last met first. */
export const listFailures = async (env: Env): Promise<AdminFailure[]> =>
  (
    await rows(
      env.DB.prepare(
        'SELECT path, kind, count, last_at FROM server_errors ORDER BY last_at DESC LIMIT ?1',
      ).bind(ADMIN_FAILURES_MAX),
    )
  ).map((row) => ({
    path: text(row, 'path'),
    kind: text(row, 'kind'),
    count: int(row, 'count'),
    lastAt: int(row, 'last_at'),
  }));
