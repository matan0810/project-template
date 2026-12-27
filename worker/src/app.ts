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
// groups:start
import {
  deleteGroup,
  openGroup,
  readGroup,
  readGroups,
  readLog,
  renameGroup,
} from './groups/groups';
import { readInvite, readLink, rotateInvite } from './groups/invites';
import { addMember, join, leave, releaseName, removeMember, setRole } from './groups/members';
import { deletePerson, findPeople } from './groups/people';
// groups:end
import { clearMessage, readSite, setMessage, setPause } from './site';

type Handler = (request: Request, env: Env, ...ids: string[]) => Promise<Response>;

/**
 * Every address the API answers; anything else is a 404: deny by default. Each `:id` in a path is
 * handed to the handler as it is (each checks its own), and the first that fits is taken.
 */
export const ROUTES: [method: string, path: string, run: Handler][] = [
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
  // groups:start
  ['POST', '/admin/people', findPeople],
  ['DELETE', '/admin/people/:id', deletePerson],
  ['GET', '/groups', readGroups],
  ['POST', '/groups', openGroup],
  ['GET', '/groups/:id', readGroup],
  ['DELETE', '/groups/:id', deleteGroup],
  ['POST', '/groups/:id/name', renameGroup],
  ['GET', '/groups/:id/audit', readLog],
  ['GET', '/groups/:id/link', readLink],
  ['GET', '/groups/:id/invite', readInvite],
  ['POST', '/groups/:id/invite', rotateInvite],
  ['POST', '/groups/:id/names', addMember],
  ['POST', '/groups/:id/members', join],
  ['DELETE', '/groups/:id/members/me', leave],
  ['DELETE', '/groups/:id/members/:id', removeMember],
  ['POST', '/groups/:id/members/:id/release', releaseName],
  ['POST', '/groups/:id/members/:id/role', setRole],
  // groups:end
];

/** What stands in a path where a route has `:id`, or undefined when the path is not the route's. */
function match(pathname: string, path: string): string[] | undefined {
  const [here, there] = [pathname.split('/'), path.split('/')];
  if (here.length !== there.length) return undefined;
  if (there.some((part, i) => (part === ':id' ? !here[i] : part !== here[i]))) return undefined;
  return here.filter((_, i) => there[i] === ':id');
}

async function route(request: Request, env: Env, pathname: string): Promise<Response> {
  const here = ROUTES.flatMap(([method, path, run]) => {
    const ids = match(pathname, path);
    return ids ? [{ method, run, ids }] : [];
  });
  const hit = here.find(({ method }) => method === request.method);
  if (hit) return hit.run(request, env, ...hit.ids);
  throw here.length ? new HttpError(405, 'Method not allowed') : new HttpError(404, 'Not found');
}

/**
 * Every request: preflight, the router inside `guard`, CORS for the site's own origin, and
 * one log line (method, path and status: no address, no header, no body).
 */
export async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const cors = corsHeaders(request, env);
  const known = ROUTES.find(([, path]) => match(pathname, path))?.[1] ?? '(other)';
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
