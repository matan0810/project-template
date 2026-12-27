/**
 * Who may do what in a group (SERVER.md, "Roles"): one table of action by role. The Worker checks
 * it before every action, the site reads it to hide buttons, and a test walks every cell. Anything
 * not stated is refused. A project adds its own actions.
 */
export const ROLES = ['owner', 'admin', 'member'] as const;
export type Role = (typeof ROLES)[number];

/** The lowest role that may do each action; a higher one always may too. */
export const CAPABILITIES = {
  'group.read': 'member',
  'group.name': 'admin',
  'audit.read': 'admin',
  'invite.read': 'admin',
  'member.add': 'admin',
  // To an admin, only the owner does either (`mayManage`).
  'member.release': 'admin',
  'member.remove': 'admin',
  'admin.manage': 'owner',
  'invite.rotate': 'owner',
  'group.delete': 'owner',
} as const satisfies Record<string, Role>;
export type Action = keyof typeof CAPABILITIES;

const RANK: Readonly<Record<Role, number>> = { member: 0, admin: 1, owner: 2 };

export const can = (role: Role, action: Action): boolean =>
  RANK[role] >= RANK[CAPABILITIES[action]];

/** Whether one person's place in the group is another's to change: always of a lower role. */
export const mayManage = (mine: Role, theirs: Role): boolean => RANK[mine] > RANK[theirs];
