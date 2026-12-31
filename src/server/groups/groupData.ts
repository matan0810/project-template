import type { Role } from '../../../shared/groups/roles';
import type { AuditAction, AuditLine, GroupView } from '../../../shared/groups/view';
import type { GroupStrings } from '../../i18n/groups';
import type { Sheet } from '../download/xlsx';

const ABOUT_SOMEONE: readonly AuditAction[] = [
  'member.add',
  'member.back',
  'member.remove',
  'member.release',
  'role.admin',
  'role.member',
  'owner.change',
];

/** A line of the log by the nicknames of today: null for whoever is no longer in the group. */
export function namedLine(line: AuditLine, group: GroupView) {
  const named = (id: string | null) =>
    group.members.find((member) => member.id === id)?.nickname ?? null;
  return {
    /** Nobody did it when the owner's account was unused and the group passed on. */
    byNobody: line.action === 'owner.change',
    who: named(line.actor),
    aboutSomeone: ABOUT_SOMEONE.includes(line.action),
    whom: named(line.subject),
  };
}

/** What was done in a line, in words, with whom it was done to. */
export function actText(line: AuditLine, group: GroupView, g: GroupStrings): string {
  const { aboutSomeone, whom } = namedLine(line, group);
  return aboutSomeone ? `${g.acts[line.action]}: ${whom ?? g.gone}` : g.acts[line.action];
}

/** What a member may take home of a group: only what is open to them now, by nicknames, no ids. */
export interface GroupData {
  /** Of this shape. */
  version: 1;
  downloadedAt: string;
  name: string;
  members: { nickname: string; role: Role; waiting: boolean }[];
  /** For those who may read it. */
  log?: { at: string; who: string | null; what: AuditAction; whom: string | null }[];
}

export function groupData(group: GroupView, now: Date, log?: readonly AuditLine[]): GroupData {
  return {
    version: 1,
    downloadedAt: now.toISOString(),
    name: group.name,
    members: group.members.map(({ nickname, role, waiting }) => ({ nickname, role, waiting })),
    ...(log && {
      log: log.map((line) => {
        const { who, whom } = namedLine(line, group);
        return { at: new Date(line.at).toISOString(), who, what: line.action, whom };
      }),
    }),
  };
}

/** The same as tables, one a sheet. */
export function groupSheets(
  group: GroupView,
  g: GroupStrings,
  log?: readonly AuditLine[],
): Sheet[] {
  const c = g.download.columns;
  const members: Sheet = {
    name: g.members,
    head: [c.nickname, c.role, c.state],
    rows: group.members.map(({ nickname, role, waiting }) => [
      nickname,
      g.roles[role],
      waiting ? c.waiting : c.joined,
    ]),
  };
  if (!log?.length) return [members];
  return [
    members,
    {
      name: g.log,
      head: [c.when, c.who, c.what],
      rows: log.map((line) => {
        const { byNobody, who } = namedLine(line, group);
        return [new Date(line.at), byNobody ? null : (who ?? g.gone), actText(line, group, g)];
      }),
    },
  ];
}
