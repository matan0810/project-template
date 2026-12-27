import { bool, DataError, list, num, shape, str, type Read } from '../check.ts';
import { ID, SECRET } from './ids.ts';
import { GROUP_LIMITS } from './limits.ts';
import { ROLES, type Role } from './roles.ts';

/** What the server tells of a group, and the readers the site checks it with. */

export interface Member {
  id: string;
  nickname: string;
  role: Role;
  /** Nobody holds the nickname yet. */
  waiting: boolean;
}

/** A group as one member may see it (`GET /groups/:id`). */
export interface GroupView {
  id: string;
  name: string;
  /** The id of the member who asks. */
  me: string;
  members: Member[];
}

/** One of the groups an account is in (`GET /groups`). */
export interface GroupSummary {
  id: string;
  name: string;
  /** Their nickname in it. */
  nickname: string;
  members: number;
}

/** What an invitation shows before joining (`GET /groups/:id/invite`). */
export interface InviteView {
  name: string;
  members: { nickname: string; free: boolean }[];
}

/** Everything the group's log records. Never a secret or a nickname. */
export const AUDIT = [
  'group.create',
  'group.name',
  'invite.rotate',
  'member.join',
  'member.claim',
  'member.add',
  'member.back',
  'member.remove',
  'member.leave',
  'member.release',
  'role.admin',
  'role.member',
  // By nobody: the owner's account was unused, and the group passed on.
  'owner.change',
] as const;
export type AuditAction = (typeof AUDIT)[number];
export interface AuditLine {
  id: number;
  at: number;
  action: AuditAction;
  /** Members' ids; null once the member is deleted. */
  actor: string | null;
  subject: string | null;
}

/** Someone the site's admin looked for (`POST /admin/people`): only what tells namesakes apart. */
export interface FoundPerson {
  id: string;
  /** When their group was opened, and how many are in it. */
  openedAt: number;
  members: number;
  /** The group's owner, who is not deleted this way. */
  owner: boolean;
}
export const FOUND_MAX = 20;

const whole = num({ min: 0, max: Number.MAX_SAFE_INTEGER, int: true });
const id = str({ pattern: ID });
const text = str({ max: GROUP_LIMITS.name });
const oneOf =
  <T extends string>(allowed: readonly T[]): Read<T> =>
  (value, path) => {
    const found = allowed.find((one) => one === value);
    if (found === undefined) throw new DataError(path, 'not one of the list');
    return found;
  };
const idOrNull: Read<string | null> = (value, path) => (value === null ? null : id(value, path));

export const readGroupView = shape<GroupView>(
  {
    id,
    name: text,
    me: id,
    members: list(
      shape<Member>({ id, nickname: text, role: oneOf(ROLES), waiting: bool }, {}),
      // Two who join at the same moment may both find the last place free.
      { max: GROUP_LIMITS.membersEver },
    ),
  },
  {},
);
export const readSummaries = list(
  shape<GroupSummary>({ id, name: text, nickname: text, members: whole }, {}),
);
export const readInviteView = shape<InviteView>(
  { name: text, members: list(shape({ nickname: text, free: bool }, {})) },
  {},
);
const invite = str({ pattern: SECRET });
export const readInvite = shape<{ invite: string }>({ invite }, {});
export const readOpened = shape<{ invite: string; group: GroupView }>(
  { invite, group: readGroupView },
  {},
);
export const readAudit = list(
  shape<AuditLine>(
    { id: whole, at: whole, action: oneOf(AUDIT), actor: idOrNull, subject: idOrNull },
    {},
  ),
  { max: GROUP_LIMITS.logShown },
);
export const readFound = list(
  shape<FoundPerson>({ id, openedAt: whole, members: whole, owner: bool }, {}),
  { max: FOUND_MAX },
);
