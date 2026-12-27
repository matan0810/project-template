import { ID, newSecret, SECRET } from '../../../shared/groups/ids';
import type { InviteView } from '../../../shared/groups/view';
import type { Env } from '../env';
import { HttpError, json } from '../http';
import { keyed } from '../pepper';
import { address, limited } from '../rate';
import { seal, unseal } from '../seal';
import { first, int, rows, text } from '../sql';
import { change, reader, writer } from './change';
import { refuse } from './refuse';

// A group's invitation: a secret in a link (SERVER.md, "Invites"). Kept as a keyed hash, to check
// one presented, and encrypted, for the group's admins to share again.

const hashOf = (env: Env, secret: string) => keyed(env, `invite:${secret}`);
/** A key of its own for each group. */
const purpose = (groupId: string) => `invite:${groupId}`;

/** A new secret, and the two forms it is stored in. */
export async function newInvite(env: Env, groupId: string) {
  const invite = newSecret();
  const [hash, sealed] = await Promise.all([
    hashOf(env, invite),
    seal(env, purpose(groupId), invite),
  ]);
  return { invite, hash, sealed };
}

/**
 * The hash of the invitation a request shows (`X-Invite`), when it is this group's. Tries are
 * limited by address, and a refusal does not say what was wrong.
 */
export async function invited(request: Request, env: Env, groupId: string): Promise<string> {
  await limited(env, 'INVITE_LIMITER', address(request));
  const secret = request.headers.get('X-Invite') ?? '';
  if (!ID.test(groupId) || !SECRET.test(secret)) throw refuse('invite-wrong');
  const hash = await hashOf(env, secret);
  const row = await first(
    env.DB.prepare('SELECT id FROM groups WHERE id = ?1 AND invite_hash = ?2').bind(groupId, hash),
  );
  if (!row) throw refuse('invite-wrong');
  return hash;
}

/** GET /groups/:id/invite: what an invited person sees before joining, signed in or not. */
export async function readInvite(request: Request, env: Env, groupId: string): Promise<Response> {
  await invited(request, env, groupId);
  const found = await rows(
    env.DB.prepare(
      `SELECT g.name, m.nickname, m.user IS NULL AS free
         FROM groups g JOIN members m ON m.group_id = g.id
        WHERE g.id = ?1 AND m.removed_at IS NULL ORDER BY m.joined_at, m.id`,
    ).bind(groupId),
  );
  const [group] = found;
  if (!group) throw refuse('invite-wrong');
  return json({
    name: text(group, 'name'),
    members: found.map((row) => ({
      nickname: text(row, 'nickname'),
      free: int(row, 'free') === 1,
    })),
  } satisfies InviteView);
}

/** GET /groups/:id/link: the invitation in use, for any admin, whenever they want to send it. */
export async function readLink(request: Request, env: Env, groupId: string): Promise<Response> {
  await reader(request, env, groupId, 'invite.read');
  const row = await first(
    env.DB.prepare('SELECT invite_sealed AS sealed FROM groups WHERE id = ?1').bind(groupId),
  );
  const invite = row && (await unseal(env, purpose(groupId), text(row, 'sealed')));
  if (!invite) throw new HttpError(500, 'Bad stored data');
  return json({ invite });
}

/** POST /groups/:id/invite: a new link; the old one opens nothing any more. Whoever is in stays in. */
export async function rotateInvite(request: Request, env: Env, groupId: string): Promise<Response> {
  const who = await writer(request, env, groupId, 'invite.rotate');
  const { invite, hash, sealed } = await newInvite(env, groupId);
  await change(env, who, { log: ['invite.rotate'] }, [
    env.DB.prepare('UPDATE groups SET invite_hash = ?1, invite_sealed = ?2 WHERE id = ?3').bind(
      hash,
      sealed,
      groupId,
    ),
  ]);
  return json({ invite });
}
