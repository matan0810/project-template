import type { AdminOverview } from '../../shared/admin';
import { adminOf } from './admins';
import type { Env } from './env';
import { listErrors } from './errors';
import { listFailures } from './failures';
import { json } from './http';
import { listUses } from './uses';

/** GET /admin: what the admin's page shows. */
export async function readAdmin(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const [errors, failures, uses] = await Promise.all([
    listErrors(env),
    listFailures(env),
    listUses(env),
  ]);
  return json({ errors, failures, uses } satisfies AdminOverview);
}
