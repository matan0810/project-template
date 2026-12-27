import type { Env } from './env';
import { corsHeaders, guard, HttpError } from './http';
import { createError, deleteError } from './errors';
import { recordFailure } from './failures';
import { createReport, deleteReport } from './reports';
import { countUses } from './uses';
import { finishSignIn, startSignIn } from './auth';
import { signOut, startSession } from './session';
import { deleteAccount, readMe } from './me';
import { readAdmin } from './admin';
import { health } from './health';
import { clearMessage, readSite, setMessage, setPause } from './site';

type Handler = (request: Request, env: Env, param: string) => Promise<Response>;

/**
 * Every address the API answers; anything else is a 404: deny by default. A path ending in
 * `/:id` takes one more segment, handed to the handler as it is (each checks its own).
 */
const ROUTES: [method: string, path: string, run: Handler][] = [
  ['GET', '/health', health],
  ['GET', '/site', readSite],
  ['POST', '/errors', createError],
  ['POST', '/uses', countUses],
  ['POST', '/reports', createReport],
  ['GET', '/auth/google', startSignIn],
  ['GET', '/auth/google/callback', finishSignIn],
  ['POST', '/auth/session', startSession],
  ['DELETE', '/auth/session', signOut],
  ['GET', '/me', readMe],
  ['DELETE', '/me', deleteAccount],
  ['GET', '/admin', readAdmin],
  ['POST', '/admin/message', setMessage],
  ['DELETE', '/admin/message', clearMessage],
  ['POST', '/admin/pause', setPause],
  ['DELETE', '/admin/errors/:id', deleteError],
  ['DELETE', '/admin/reports/:id', deleteReport],
];

/** The route a path is for, and its last segment when the route takes one. */
function match(pathname: string, path: string): string | undefined {
  if (!path.endsWith('/:id')) return path === pathname ? '' : undefined;
  const base = path.slice(0, -':id'.length);
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : '';
  return rest && !rest.includes('/') ? rest : undefined;
}

async function route(request: Request, env: Env, pathname: string): Promise<Response> {
  const here = ROUTES.flatMap(([method, path, run]) => {
    const param = match(pathname, path);
    return param === undefined ? [] : [{ method, run, param }];
  });
  const hit = here.find(({ method }) => method === request.method);
  if (hit) return hit.run(request, env, hit.param);
  throw here.length ? new HttpError(405, 'Method not allowed') : new HttpError(404, 'Not found');
}

/**
 * Every request: preflight, the router inside `guard`, CORS for the site's own origin, and
 * one log line (method, path and status: no address, no header, no body).
 */
export async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const cors = corsHeaders(request, env);
  const known = ROUTES.find(([, path]) => match(pathname, path) !== undefined)?.[1] ?? '(other)';
  const answer =
    request.method === 'OPTIONS'
      ? new Response(null, { status: 204, headers: cors })
      : await guard(
          () => route(request, env, pathname),
          (kind) => recordFailure(env.DB, `${request.method} ${known}`, kind),
        );
  for (const [name, value] of Object.entries(cors)) answer.headers.set(name, value);
  console.log(request.method, known, answer.status);
  return answer;
}
