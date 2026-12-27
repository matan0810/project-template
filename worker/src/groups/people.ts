import { ID } from '../../../shared/groups/ids';
import { readFind, readNickname } from '../../../shared/groups/requests';
import { FOUND_MAX, type FoundPerson } from '../../../shared/groups/view';
import { logged } from '../adminLog';
import { adminOf } from '../admins';
import type { Env } from '../env';
import { done, json } from '../http';
import { limited } from '../rate';
import { first, int, rows, text } from '../sql';
import { forgetMembers } from './forget';
import { readBody, refuse } from './refuse';

// Deleting one person for good, for a request that came by email (SERVER.md, "Roles"). The site's
// admin has to know the group's name and the nickname: nothing here lists groups or people.

/** An admin of the site, checked first and counted against the limit of writes. */
async function admin(request: Request, env: Env): Promise<void> {
  await limited(env, 'WRITE_LIMITER', await adminOf(request, env));
}

/**
 * POST /admin/people {group, nickname}: whoever has exactly this nickname in a group of exactly
 * this name, in it or out, with an account or without. In the body, so that no log has the names.
 */
export async function findPeople(request: Request, env: Env): Promise<Response> {
  await admin(request, env);
  const { group, nickname } = await readBody(request, readFind);
  const found = await rows(
    env.DB.prepare(
      `SELECT m.id, m.role = 'owner' AS owner, g.created_at,
              (SELECT COUNT(*) FROM members o WHERE o.group_id = g.id AND o.removed_at IS NULL) AS n
         FROM groups g JOIN members m ON m.group_id = g.id
        WHERE g.name = ?1 COLLATE NOCASE AND m.nickname = ?2
        ORDER BY g.created_at DESC, g.id LIMIT ?3`,
    ).bind(group, nickname, FOUND_MAX),
  );
  return json(
    found.map((row): FoundPerson => ({
      id: text(row, 'id'),
      openedAt: int(row, 'created_at'),
      members: int(row, 'n'),
      owner: int(row, 'owner') === 1,
    })),
  );
}

/** DELETE /admin/people/:id {nickname}: at once. Never the owner, without whom a group has nobody. */
export async function deletePerson(request: Request, env: Env, id: string): Promise<Response> {
  await admin(request, env);
  const { nickname } = await readBody(request, readNickname);
  const read = () =>
    first(
      env.DB.prepare(
        `SELECT group_id, nickname = ?2 AS same, role = 'owner' AS owner FROM members WHERE id = ?1`,
      ).bind(id, nickname),
    );
  const person = ID.test(id) ? await read() : undefined;
  if (!person) throw refuse('not-found');
  if (int(person, 'owner')) throw refuse('owner-stays');
  if (!int(person, 'same')) throw refuse('confirm-wrong');
  await env.DB.batch([
    ...forgetMembers(env.DB, "id = ?1 AND role <> 'owner'", id),
    env.DB.prepare('UPDATE groups SET version = version + 1 WHERE id = ?1').bind(
      text(person, 'group_id'),
    ),
    logged(env, 'person'),
  ]);
  // They became the owner at that very moment.
  if (await read()) throw refuse('owner-stays');
  return done();
}
