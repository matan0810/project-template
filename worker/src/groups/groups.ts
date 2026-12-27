import { newId } from '../../../shared/groups/ids';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { readConfirm, readOpen, readRename } from '../../../shared/groups/requests';
import { AUDIT, type AuditLine, type GroupSummary } from '../../../shared/groups/view';
import type { Env } from '../env';
import { done, json } from '../http';
import { capped, limited } from '../rate';
import { userOf } from '../session';
import { isStopped } from '../site';
import { first, int, rows, text, type Row } from '../sql';
import { answer, audit, change, memberOf, reader, viewOf, writer } from './change';
import { newInvite } from './invites';
import { readBody, refuse } from './refuse';

// A group as a whole: opening it, its name, its log, its end.

/** POST /groups {name, nickname}: whoever opens a group owns it. */
export async function openGroup(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await limited(env, 'WRITE_LIMITER', user);
  const { name, nickname } = await readBody(request, readOpen);
  if (await isStopped(env, 'groups')) throw refuse('stopped');
  const counts = await first(
    env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM groups) AS total,
              (SELECT COUNT(*) FROM members WHERE user = ?1 AND role = 'owner') AS mine`,
    ).bind(user),
  );
  if (!counts || int(counts, 'total') >= GROUP_LIMITS.total) throw refuse('service-full');
  if (int(counts, 'mine') >= GROUP_LIMITS.ownedByAccount) throw refuse('too-many');
  const now = Date.now();
  await capped(env, 'groups', GROUP_LIMITS.openedInDay, now);
  const [groupId, memberId] = [newId(), newId()];
  const { invite, hash, sealed } = await newInvite(env, groupId);
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO groups (id, name, invite_hash, invite_sealed, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)`,
    ).bind(groupId, name, hash, sealed, now),
    env.DB.prepare(
      `INSERT INTO members (id, group_id, user, nickname, role, joined_at)
         VALUES (?1, ?2, ?3, ?4, 'owner', ?5)`,
    ).bind(memberId, groupId, user, nickname, now),
    ...audit(env.DB, groupId, 'group.create', memberId),
  ]);
  return json({ invite, group: await viewOf(env.DB, await memberOf(env, user, groupId)) }, 201);
}

/** GET /groups: the groups an account is in, the last joined first. */
export async function readGroups(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  const found = await rows(
    env.DB.prepare(
      `SELECT g.id, g.name, m.nickname,
              (SELECT COUNT(*) FROM members o WHERE o.group_id = g.id AND o.removed_at IS NULL) AS n
         FROM members m JOIN groups g ON g.id = m.group_id
        WHERE m.user = ?1 ORDER BY m.joined_at DESC, g.id`,
    ).bind(user),
  );
  return json(
    found.map((row): GroupSummary => ({
      id: text(row, 'id'),
      name: text(row, 'name'),
      nickname: text(row, 'nickname'),
      members: int(row, 'n'),
    })),
  );
}

export async function readGroup(request: Request, env: Env, groupId: string): Promise<Response> {
  return json(await viewOf(env.DB, await reader(request, env, groupId, 'group.read')));
}

/** POST /groups/:id/name {name, from}: refused when another changed it since `from` was read. */
export async function renameGroup(request: Request, env: Env, groupId: string): Promise<Response> {
  const who = await writer(request, env, groupId, 'group.name');
  const { name, from } = await readBody(request, readRename);
  const given = { condition: 'name = ?2', values: [from], otherwise: 'changed' } as const;
  await change(env, who, { log: ['group.name'], given }, [
    env.DB.prepare('UPDATE groups SET name = ?1 WHERE id = ?2').bind(name, groupId),
  ]);
  return answer(env, who);
}

/** DELETE /groups/:id {confirm}: everything goes at once, the invitation and the log with it. */
export async function deleteGroup(request: Request, env: Env, groupId: string): Promise<Response> {
  const who = await writer(request, env, groupId, 'group.delete');
  const { confirm } = await readBody(request, readConfirm);
  if (confirm.toLocaleLowerCase() !== who.group.name.toLocaleLowerCase())
    throw refuse('confirm-wrong');
  await env.DB.prepare('DELETE FROM groups WHERE id = ?1').bind(groupId).run();
  return done();
}

const idOf = (row: Row, key: string) => (row[key] === null ? null : text(row, key));

/** GET /groups/:id/audit: the newest first. An action no longer known stays in the table, unshown. */
export async function readLog(request: Request, env: Env, groupId: string): Promise<Response> {
  await reader(request, env, groupId, 'audit.read');
  const found = await rows(
    env.DB.prepare('SELECT * FROM audit WHERE group_id = ?1 ORDER BY id DESC LIMIT ?2').bind(
      groupId,
      GROUP_LIMITS.logShown,
    ),
  );
  return json(
    found.flatMap((row): AuditLine[] => {
      const action = AUDIT.find((one) => one === row.action);
      return action
        ? [
            {
              id: int(row, 'id'),
              at: int(row, 'at'),
              action,
              actor: idOf(row, 'actor'),
              subject: idOf(row, 'subject'),
            },
          ]
        : [];
    }),
  );
}
