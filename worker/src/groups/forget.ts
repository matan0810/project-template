import { DAY_MS } from '../../../shared/time';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { first, type Sql, type Statement, type Value } from '../sql';

// What becomes of groups and nicknames when a person goes for good.

/**
 * The statements that delete for good the members a condition on `members` picks. What a project
 * keeps of a member goes with them by its own tables' references, or gets a line here. Their lines
 * in the group's log stay, with nobody in them.
 */
export const forgetMembers = (sql: Sql, where: string, ...values: Value[]): Statement[] => [
  sql.prepare(`DELETE FROM members WHERE ${where}`).bind(...values),
];

/**
 * The statements that take the users a condition on `users` picks out of every group. A group with
 * nobody else signed in goes with them. One they owned passes by itself: to the first admin who
 * joined, or else to another member with an account, at random (SERVER.md, "Roles").
 */
export function forgetInGroups(sql: Sql, where: string, ...values: Value[]): Statement[] {
  const picked = `SELECT id FROM users WHERE ${where}`;
  const run = (query: string) => sql.prepare(query).bind(...values);
  const others = 'm.user IS NOT NULL AND m.user NOT IN';
  return [
    run(
      `DELETE FROM groups WHERE id IN (SELECT group_id FROM members WHERE user IN (${picked}))
         AND NOT EXISTS (SELECT 1 FROM members m WHERE m.group_id = groups.id
                            AND ${others} (${picked}))`,
    ),
    // For a moment an admin among the picked is whoever was an owner: the log is told by it.
    run(
      `UPDATE members SET role = CASE role WHEN 'owner' THEN 'admin' ELSE 'member' END
        WHERE user IN (${picked})`,
    ),
    run(
      `UPDATE members SET role = 'owner' WHERE id IN (
         SELECT (SELECT m.id FROM members m WHERE m.group_id = g.id AND ${others} (${picked})
                  ORDER BY m.role <> 'admin',
                    CASE m.role WHEN 'admin' THEN m.joined_at END, RANDOM() LIMIT 1)
           FROM groups g WHERE g.id IN (SELECT group_id FROM members WHERE user IN (${picked}))
            AND NOT EXISTS (SELECT 1 FROM members o WHERE o.group_id = g.id AND o.role = 'owner'))`,
    ),
    sql
      .prepare(
        `INSERT INTO audit (group_id, at, action, subject)
           SELECT heir.group_id, ?${values.length + 1}, 'owner.change', heir.id
             FROM members was JOIN members heir ON heir.group_id = was.group_id
            WHERE was.role = 'admin' AND was.user IN (${picked}) AND heir.role = 'owner'`,
      )
      .bind(...values, Date.now()),
    ...forgetMembers(sql, `user IN (${picked})`, ...values),
  ];
}

/** Whether they own a group that someone else signed in is in. */
export const ownsWithOthers = async (sql: Sql, user: string): Promise<boolean> =>
  (await first(
    sql
      .prepare(
        `SELECT o.id FROM members m JOIN members o ON o.group_id = m.group_id
          WHERE m.user = ?1 AND m.role = 'owner' AND o.user <> ?1 LIMIT 1`,
      )
      .bind(user),
  )) !== undefined;

/** What the clean-up deletes of groups: whoever has been out for long enough, and old log lines. */
export const cleanGroups = (sql: Sql, now: number): Statement[] => [
  ...forgetMembers(sql, 'removed_at < ?1', now - GROUP_LIMITS.removedDays * DAY_MS),
  sql.prepare('DELETE FROM audit WHERE at < ?1').bind(now - GROUP_LIMITS.logDays * DAY_MS),
];
