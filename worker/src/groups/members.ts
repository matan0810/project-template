import { ID, newId } from '../../../shared/groups/ids';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { readJoin, readNickname, readRole } from '../../../shared/groups/requests';
import { mayManage, type Role } from '../../../shared/groups/roles';
import type { Env } from '../env';
import { done } from '../http';
import { userOf } from '../session';
import { first, int, text, type Statement } from '../sql';
import { answer, change, memberOf, nameTaken, roleOf, writer, type Who } from './change';
import { invited } from './invites';
import { readBody, refuse } from './refuse';

// The people of a group: joining, the nicknames, the roles, going and coming back.

const named = (env: Env, groupId: string, nickname: string) =>
  first(
    env.DB.prepare(
      'SELECT id, user, removed_at FROM members WHERE group_id = ?1 AND nickname = ?2',
    ).bind(groupId, nickname),
  );

/** Refuses one more than the group can hold. `back`: someone who was in it already. */
async function roomFor(env: Env, groupId: string, back = false): Promise<void> {
  const count = await first(
    env.DB.prepare(
      'SELECT COUNT(*) AS ever, COUNT(*) - COUNT(removed_at) AS here FROM members WHERE group_id = ?1',
    ).bind(groupId),
  );
  if (!count || int(count, 'here') >= GROUP_LIMITS.members) throw refuse('group-full');
  if (!back && int(count, 'ever') >= GROUP_LIMITS.membersEver) throw refuse('group-full');
}

/**
 * POST /groups/:id/members {nickname, claim}, with the invitation: a new nickname, or one that
 * waits for its person. One that someone holds is theirs, and so is one of somebody who is out:
 * an admin brings it back (`addMember`), and then it waits.
 */
export async function join(request: Request, env: Env, groupId: string): Promise<Response> {
  const user = await userOf(request, env);
  const invite = await invited(request, env, groupId);
  const { nickname, claim } = await readBody(request, readJoin);
  const mine = await first(
    env.DB.prepare('SELECT id FROM members WHERE group_id = ?1 AND user = ?2').bind(groupId, user),
  );
  // In already: joining again is reading the group.
  if (mine) return answer(env, await memberOf(env, user, groupId));

  const held = await named(env, groupId, nickname);
  if (held && (!claim || held.user !== null || held.removed_at !== null))
    throw refuse('name-taken');
  if (!held) await roomFor(env, groupId);
  const id = held ? text(held, 'id') : newId();
  const now = Date.now();
  // Each holds only while the invitation is still the group's and nobody has the nickname.
  const taking = held
    ? env.DB.prepare(
        `UPDATE members SET user = ?1 WHERE id = ?2 AND user IS NULL AND removed_at IS NULL
            AND EXISTS (SELECT 1 FROM groups WHERE id = ?3 AND invite_hash = ?4)`,
      ).bind(user, id, groupId, invite)
    : env.DB.prepare(
        `INSERT INTO members (id, group_id, user, nickname, role, joined_at)
           SELECT ?1, id, ?2, ?3, 'member', ?4 FROM groups WHERE id = ?5 AND invite_hash = ?6`,
      ).bind(id, user, nickname, now, groupId, invite);
  await env.DB.batch([
    taking,
    env.DB.prepare(
      `INSERT INTO audit (group_id, at, action, actor)
         SELECT group_id, ?1, ?2, id FROM members WHERE id = ?3 AND user = ?4`,
    ).bind(now, held ? 'member.claim' : 'member.join', id, user),
    env.DB.prepare(
      `UPDATE groups SET version = version + 1
        WHERE id = (SELECT group_id FROM members WHERE id = ?1 AND user = ?2)`,
    ).bind(id, user),
  ]).catch(nameTaken);
  // What was written decides, not what was read before it.
  const who = await memberOf(env, user, groupId).catch(() => {
    throw refuse(held ? 'name-taken' : 'invite-wrong');
  });
  return answer(env, who, 201);
}

/**
 * POST /groups/:id/names {nickname}: a place for someone who has not signed in, by a nickname and
 * nothing else; or back, for one who is out. Either way it waits for its person.
 */
export async function addMember(request: Request, env: Env, groupId: string): Promise<Response> {
  const who = await writer(request, env, groupId, 'member.add');
  const { nickname } = await readBody(request, readNickname);
  const held = await named(env, groupId, nickname);
  if (held && held.removed_at === null) throw refuse('name-taken');
  await roomFor(env, groupId, held !== undefined);
  const id = held ? text(held, 'id') : newId();
  await change(env, who, { log: [held ? 'member.back' : 'member.add', id] }, [
    held
      ? env.DB.prepare('UPDATE members SET removed_at = NULL WHERE id = ?1').bind(id)
      : env.DB.prepare(
          `INSERT INTO members (id, group_id, nickname, role, joined_at)
             VALUES (?1, ?2, ?3, 'member', ?4)`,
        ).bind(id, groupId, nickname, Date.now()),
  ]);
  return answer(env, who, 201);
}

/** Another member, whose place is `who`'s to change. Nobody changes the owner. */
async function target(env: Env, who: Who, memberId: string) {
  const row = ID.test(memberId)
    ? await first(
        env.DB.prepare(
          'SELECT role, user FROM members WHERE id = ?1 AND group_id = ?2 AND removed_at IS NULL',
        ).bind(memberId, who.group.id),
      )
    : undefined;
  if (!row) throw refuse('not-found');
  const role: Role = roleOf(row);
  if (role === 'owner') throw refuse('owner-stays');
  if (!mayManage(who.role, role)) throw refuse('forbidden');
  return { id: memberId, waiting: row.user === null };
}

/** The nickname parts from its account, and from a role it had: claiming it brings neither back. */
const freed = (env: Env, id: string): Statement =>
  env.DB.prepare(
    "UPDATE members SET user = NULL, role = 'member' WHERE id = ?1 AND role <> 'owner'",
  ).bind(id);

/** The same, and out of the group: hidden from now, and deleted once its time is up (cleanup.ts). */
const out = (env: Env, id: string): Statement =>
  env.DB.prepare(
    `UPDATE members SET user = NULL, role = 'member', removed_at = ?2
      WHERE id = ?1 AND role <> 'owner'`,
  ).bind(id, Date.now());

/** DELETE /groups/:id/members/:id */
export async function removeMember(
  request: Request,
  env: Env,
  groupId: string,
  memberId: string,
): Promise<Response> {
  const who = await writer(request, env, groupId, 'member.remove');
  const { id } = await target(env, who, memberId);
  await change(env, who, { log: ['member.remove', id] }, [out(env, id)]);
  return answer(env, who);
}

/** DELETE /groups/:id/members/me: the same, by oneself. */
export async function leave(request: Request, env: Env, groupId: string): Promise<Response> {
  const who = await writer(request, env, groupId, 'group.read');
  if (who.role === 'owner') throw refuse('owner-stays');
  await change(env, who, { log: ['member.leave'] }, [out(env, who.id)]);
  return done();
}

/** POST /groups/:id/members/:id/release: a nickname someone else took, or its person lost. */
export async function releaseName(
  request: Request,
  env: Env,
  groupId: string,
  memberId: string,
): Promise<Response> {
  const who = await writer(request, env, groupId, 'member.release');
  const { id } = await target(env, who, memberId);
  await change(env, who, { log: ['member.release', id] }, [freed(env, id)]);
  return answer(env, who);
}

/** POST /groups/:id/members/:id/role {admin} */
export async function setRole(
  request: Request,
  env: Env,
  groupId: string,
  memberId: string,
): Promise<Response> {
  const who = await writer(request, env, groupId, 'admin.manage');
  const { admin } = await readBody(request, readRole);
  const { id, waiting } = await target(env, who, memberId);
  // A role is a person's, not a nickname's: whoever has yet to join could be anyone.
  if (admin && waiting) throw refuse('not-found');
  await change(env, who, { log: [admin ? 'role.admin' : 'role.member', id] }, [
    env.DB.prepare(
      "UPDATE members SET role = ?1 WHERE id = ?2 AND role <> 'owner' AND user IS NOT NULL",
    ).bind(admin ? 'admin' : 'member', id),
  ]);
  return answer(env, who);
}
