import { useState } from 'react';
import { can, type Role } from '../../../shared/groups/roles';
import type { GroupView, Member } from '../../../shared/groups/view';
import { Ask } from '../Ask';
import { Dialog } from '../Dialog';
import ui from '../ui.module.css';
import { groupsApi, type Answer } from './api';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

interface Props {
  groupId: string;
  member: Member;
  role: Role;
  onChange: (group: GroupView) => void;
  onClose: () => void;
}

/** What may be done to one member, each with what it means. */
export function MemberActions({ groupId, member, role, onChange, onClose }: Props) {
  const { t, g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [sure, setSure] = useState<'release' | 'remove'>();
  const { id, nickname, waiting } = member;
  const admin = member.role === 'admin';
  const run = (request: () => Promise<Answer<GroupView>>) =>
    void act(request, (next) => {
      onChange(next);
      onClose();
    }).then(() => setSure(undefined));

  if (sure)
    return (
      <Ask
        title={g[sure].title}
        text={g[sure].text(nickname)}
        yes={g[sure].title}
        busy={busy}
        onYes={() =>
          run(() =>
            sure === 'release'
              ? groupsApi.release(groupId, id)
              : groupsApi.removeMember(groupId, id),
          )
        }
        onClose={() => setSure(undefined)}
      />
    );
  return (
    <Dialog title={nickname} onClose={onClose}>
      <Problem error={error} />
      {can(role, 'admin.manage') && !waiting && (
        <>
          <p>{g.adminHint}</p>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => run(() => groupsApi.setAdmin(groupId, id, !admin))}
          >
            {admin ? g.removeAdmin : g.makeAdmin}
          </button>
        </>
      )}
      {!waiting && (
        <>
          <p>{g.release.hint}</p>
          <button type="button" className="button" onClick={() => setSure('release')}>
            {g.release.title}
          </button>
        </>
      )}
      <p>{g.remove.hint}</p>
      <button type="button" className={ui.red} onClick={() => setSure('remove')}>
        {g.remove.title}
      </button>
      <button type="button" className="button" data-first onClick={onClose}>
        {t.close}
      </button>
    </Dialog>
  );
}
