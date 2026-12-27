import { STOPS, type AdminOverview } from '../../shared/admin';
import { listLog } from './adminLog';
import { adminOf } from './admins';
import type { Env } from './env';
import { listErrors } from './errors';
import { listFailures } from './failures';
import { json } from './http';
import { isStopped, messageNow } from './site';
import { asRow, int } from './sql';
import { listReports } from './reports';
import { listUses } from './uses';

/** How many there are, and the size of the database, which D1 tells with any answer. */
async function totals(env: Env) {
  const count = (table: string) => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).all();
  const n = async (answer: ReturnType<typeof count>) =>
    int(asRow((await answer).results[0]) ?? {}, 'n');
  const accounts = count('users');
  const bytes = asRow((await accounts).meta)?.size_after;
  return {
    accounts: await n(accounts),
    // groups:start
    groups: await n(count('groups')),
    // groups:end
    bytes: typeof bytes === 'number' ? bytes : null,
  };
}

/** GET /admin: what the admin's page shows, and what every act on it answers. */
export async function readAdmin(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const [message, stops, counted, uses, errors, reports, failures, log] = await Promise.all([
    messageNow(env),
    Promise.all(STOPS.map((what) => isStopped(env, what))),
    totals(env),
    listUses(env),
    listErrors(env),
    listReports(env),
    listFailures(env),
    listLog(env),
  ]);
  return json({
    message,
    stopped: STOPS.filter((_, i) => stops[i]),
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
