import { ID } from '../../../shared/groups/ids';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import type { Refusal } from '../../../shared/groups/refusals';
import { can, ROLES, type Action, type Role } from '../../../shared/groups/roles';
import type { AuditAction, GroupView } from '../../../shared/groups/view';
import type { Env } from '../env';
import { json } from '../http';
import { limited } from '../rate';
import { userOf } from '../session';
import { first, rows, text, type Row, type Sql, type Statement, type Value } from '../sql';
import { refuse } from './refuse';

// Who asks, whether they may, and the one way a group is changed. A handler is: `reader` or
// `writer`, `readBody`, `change` with its statements and the log's line, then `answer`.

/** A member making a request: the account, their place in the group, and the group. */
export interface Who {
  user: string;
  id: string;
  role: Role;
  group: { id: string; name: string };
}

export function roleOf(row: Row): Role {
  const found = ROLES.find((role) => role === row.role);
  if (!found) throw new Error('Bad stored role');
  return found;
}

/** The member an account is in a group. A group they are not in is not there at all: 404. */
export async function memberOf(env: Env, user: string, groupId: string): Promise<Who> {
  const row = ID.test(groupId)
    ? await first(
        env.DB.prepare(
          `SELECT m.id, m.role, g.name FROM members m JOIN groups g ON g.id = m.group_id
            WHERE m.group_id = ?1 AND m.user = ?2`,
        ).bind(groupId, user),
      )
    : undefined;
  if (!row) throw refuse('not-found');
  return {
    user,
    id: text(row, 'id'),
    role: roleOf(row),
    group: { id: groupId, name: text(row, 'name') },
  };
}

/** A member who may do `action`, for a request that only reads. */
export async function reader(
  request: Request,
  env: Env,
  groupId: string,
  action: Action,
): Promise<Who> {
  const who = await memberOf(env, await userOf(request, env), groupId);
  if (!can(who.role, action)) throw refuse('forbidden');
  return who;
}

/** A member who may do `action`, for a request that writes: counted against the limit. */
export async function writer(
  request: Request,
  env: Env,
  groupId: string,
  action: Action,
): Promise<Who> {
  const who = await reader(request, env, groupId, action);
  await limited(env, 'WRITE_LIMITER', who.user);
  return who;
}

/** A line in the group's log. `actor` and `subject` are members' ids, never nicknames. */
export const audit = (
  sql: Sql,
  groupId: string,
  action: AuditAction,
  actor: string,
  subject: string | null = null,
): Statement[] => [
  sql
    .prepare('INSERT INTO audit (group_id, at, action, actor, subject) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(groupId, Date.now(), action, actor, subject),
  sql
    .prepare(
      `DELETE FROM audit WHERE group_id = ?1 AND id <=
         (SELECT id FROM audit WHERE group_id = ?1 ORDER BY id DESC LIMIT 1 OFFSET ?2)`,
    )
    .bind(groupId, GROUP_LIMITS.logLines),
];

interface Change {
  log?: [action: AuditAction, subject?: string];
  /**
   * What must still be true when it is written, checked in the same transaction: a condition on
   * `groups` (its values from ?2 on), and the refusal when it is not.
   */
  given?: { condition: string; values: readonly Value[]; otherwise: Refusal };
}

/** Of two people taking one nickname at the same moment, the second is told it is taken. */
export function nameTaken(error: unknown): never {
  const why = error instanceof Error ? error.message : '';
  if (why.includes('UNIQUE constraint failed: members.')) throw refuse('name-taken');
  throw error;
}

/**
 * Changes a group: all of it with the log's line, or nothing. A `given` that no longer holds makes
 * the version NULL, which the column refuses, and the whole transaction with it.
 */
export async function change(
  env: Env,
  who: Who,
  { log, given }: Change,
  statements: Statement[],
): Promise<void> {
  const { id } = who.group;
  try {
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE groups SET version = CASE WHEN ${given?.condition ?? '1'} THEN version + 1 END
          WHERE id = ?1`,
      ).bind(id, ...(given?.values ?? [])),
      ...statements,
      ...(log ? audit(env.DB, id, log[0], who.id, log[1]) : []),
    ]);
  } catch (error) {
    if (
      given &&
      error instanceof Error &&
      error.message.includes('NOT NULL constraint failed: groups.version')
    )
      throw refuse(given.otherwise);
    nameTaken(error);
  }
}

/**
 * The group as a member may see it. Everything a person is told of a group is made here: what they
 * may not know is not sent at all.
 */
export async function viewOf(sql: Sql, who: Who): Promise<GroupView> {
  const found = await rows(
    sql
      .prepare(
        `SELECT id, nickname, role, user FROM members
          WHERE group_id = ?1 AND removed_at IS NULL ORDER BY joined_at, id`,
      )
      .bind(who.group.id),
  );
  return {
    id: who.group.id,
    name: who.group.name,
    me: who.id,
    members: found.map((row) => ({
      id: text(row, 'id'),
      nickname: text(row, 'nickname'),
      role: roleOf(row),
      waiting: row.user === null,
    })),
  };
}

/** The group as the person sees it now: what every change answers. */
export const answer = async (env: Env, { user, group }: Who, status = 200): Promise<Response> =>
  json(await viewOf(env.DB, await memberOf(env, user, group.id)), status);
