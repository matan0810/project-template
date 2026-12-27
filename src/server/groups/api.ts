import { isRecord, type Read } from '../../../shared/check';
import { isRefusal, type Refusal } from '../../../shared/groups/refusals';
import {
  readAudit,
  readFound,
  readGroupView,
  readInvite,
  readInviteView,
  readOpened,
  readSummaries,
} from '../../../shared/groups/view';
import { callAsAccount } from '../account';
import { callApi } from '../api';

// Every call about groups. An answer is checked before it is used, and a refusal is one of a
// closed list, which `t.groups.failures` has words for.

export type Failure = Refusal | 'offline' | 'signed-out' | 'many' | 'unknown';
export type Answer<T> = { ok: true; value: T } | { ok: false; error: Failure };

async function read<T>(answer: Response | undefined, as: Read<T>): Promise<Answer<T>> {
  if (!answer) return { ok: false, error: 'offline' };
  const body: unknown = await answer.json().catch(() => undefined);
  if (answer.ok)
    try {
      return { ok: true, value: as(body, '') };
    } catch {
      return { ok: false, error: 'unknown' };
    }
  if (answer.status === 401) return { ok: false, error: 'signed-out' };
  if (answer.status === 429) return { ok: false, error: 'many' };
  const why = isRecord(body) ? body.error : undefined;
  return { ok: false, error: isRefusal(why) ? why : 'unknown' };
}
const nothing: Read<undefined> = () => undefined;

async function ask<T>(
  as: Read<T>,
  method: string,
  path: string,
  body?: unknown,
  invite?: string,
): Promise<Answer<T>> {
  return read(await callAsAccount(method, `/groups${path}`, body, invite), as);
}

const at = (...parts: string[]) => parts.map((part) => `/${encodeURIComponent(part)}`).join('');

export const groupsApi = {
  mine: () => ask(readSummaries, 'GET', ''),
  open: (name: string, nickname: string) => ask(readOpened, 'POST', '', { name, nickname }),
  group: (id: string) => ask(readGroupView, 'GET', at(id)),
  rename: (id: string, name: string, from: string) =>
    ask(readGroupView, 'POST', at(id, 'name'), { name, from }),
  remove: (id: string, confirm: string) => ask(nothing, 'DELETE', at(id), { confirm }),
  audit: (id: string) => ask(readAudit, 'GET', at(id, 'audit')),
  link: (id: string) => ask(readInvite, 'GET', at(id, 'link')),
  renewLink: (id: string) => ask(readInvite, 'POST', at(id, 'invite')),
  /** What an invitation is to, for anyone who holds it, signed in or not. */
  invited: async (id: string, invite: string) =>
    read(await callApi('GET', `/groups${at(id, 'invite')}`, { invite }), readInviteView),
  join: (id: string, invite: string, nickname: string, claim: boolean) =>
    ask(readGroupView, 'POST', at(id, 'members'), { nickname, claim }, invite),
  addMember: (id: string, nickname: string) =>
    ask(readGroupView, 'POST', at(id, 'names'), { nickname }),
  leave: (id: string) => ask(nothing, 'DELETE', at(id, 'members', 'me')),
  removeMember: (id: string, member: string) =>
    ask(readGroupView, 'DELETE', at(id, 'members', member)),
  release: (id: string, member: string) =>
    ask(readGroupView, 'POST', at(id, 'members', member, 'release')),
  setAdmin: (id: string, member: string, admin: boolean) =>
    ask(readGroupView, 'POST', at(id, 'members', member, 'role'), { admin }),
};

/** The site admin's, over one person of any group. */
export const peopleApi = {
  find: async (group: string, nickname: string) =>
    read(await callAsAccount('POST', '/admin/people', { group, nickname }), readFound),
  remove: async (id: string, nickname: string) =>
    read(await callAsAccount('DELETE', `/admin/people${at(id)}`, { nickname }), nothing),
};
