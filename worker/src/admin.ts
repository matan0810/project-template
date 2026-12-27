import type { AdminOverview } from '../../shared/admin';
import { listLog } from './adminLog';
import { adminOf } from './admins';
import type { Env } from './env';
import { listErrors } from './errors';
import { listFailures } from './failures';
import { json } from './http';
import { isPaused, messageNow } from './site';
import { asRow, int } from './sql';
import { listReports } from './reports';
import { listUses } from './uses';

/** How many accounts there are, and the size of the database, which D1 tells with any answer. */
async function totals(env: Env) {
  const { results, meta } = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').all();
  const bytes = asRow(meta)?.size_after;
  return {
    accounts: int(asRow(results[0]) ?? {}, 'n'),
    bytes: typeof bytes === 'number' ? bytes : null,
  };
}

/** GET /admin: what the admin's page shows, and what every act on it answers. */
export async function readAdmin(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const [message, paused, counted, uses, errors, reports, failures, log] = await Promise.all([
    messageNow(env),
    isPaused(env),
    totals(env),
    listUses(env),
    listErrors(env),
    listReports(env),
    listFailures(env),
    listLog(env),
  ]);
  return json({
    message,
    paused,
    ...counted,
    uses,
    version: env.VERSION ?? null,
    deployedAt: Number(env.DEPLOYED_AT) || null,
    errors,
    reports,
    failures,
    log,
  } satisfies AdminOverview);
}
