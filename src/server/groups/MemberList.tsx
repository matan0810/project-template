import { useState } from 'react';
import { can, mayManage, type Role } from '../../../shared/groups/roles';
import type { GroupView } from '../../../shared/groups/view';
import { AddMember } from './AddMember';
import styles from './Groups.module.css';
import { MemberActions } from './MemberActions';
import { useGroupI18n } from './useGroupI18n';

interface Props {
  group: GroupView;
  role: Role;
  onChange: (group: GroupView) => void;
}

/** Who is in the group: their role, who has yet to come in, and what may be done to each. */
export function MemberList({ group, role, onChange }: Props) {
  const { g } = useGroupI18n();
  const [open, setOpen] = useState<string>();
  const member = group.members.find(({ id }) => id === open);
  return (
    <section aria-labelledby="members">
      <h2 id="members">{g.members}</h2>
      <ul className={styles.list} aria-labelledby="members">
        {group.members.map(({ id, nickname, role: theirs, waiting }) => (
          <li key={id} className={styles.member}>
            <span className={styles.who}>
              <span className={styles.name} dir="auto">
                {nickname}
              </span>
              <small>
                {[id === group.me && g.me, waiting ? g.waiting : g.roles[theirs]]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </span>
            {can(role, 'member.remove') && mayManage(role, theirs) && (
              <button
                type="button"
                className="button"
                aria-label={g.actions(nickname)}
                onClick={() => setOpen(id)}
              >
                ⋯
              </button>
            )}
          </li>
        ))}
      </ul>
      {can(role, 'member.add') && <AddMember id={group.id} onChange={onChange} />}
      {member && (
        <MemberActions
          key={member.id}
          groupId={group.id}
          member={member}
          role={role}
          onChange={onChange}
          onClose={() => setOpen(undefined)}
        />
      )}
    </section>
  );
}
