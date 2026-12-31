import { useCallback } from 'react';
import { can } from '../../../shared/groups/roles';
import type { GroupView } from '../../../shared/groups/view';
import { useRoute } from '../../router/route';
import { useAccount } from '../session';
import { groupsApi } from './api';
import { AuditLog } from './AuditLog';
import { DeleteGroup } from './DeleteGroup';
import { DownloadGroup } from './DownloadGroup';
import { GroupName } from './GroupName';
import styles from './Groups.module.css';
import { InviteBox } from './InviteBox';
import { LeaveGroup } from './LeaveGroup';
import { MemberList } from './MemberList';
import { Problem } from './Problem';
import { SignedOut } from './SignedOut';
import { useLoaded } from './useLoaded';
import { useGroupI18n } from './useGroupI18n';

/** `#/group/<id>`: a group, and for its owner and admins, everything there is to manage. */
export default function GroupScreen() {
  const { parts } = useRoute();
  const account = useAccount();
  const id = parts[1] ?? '';
  return (
    <div className={styles.page}>
      {account ? <Loading key={id} id={id} /> : <Closed back={`/group/${id}`} />}
    </div>
  );
}

function Closed({ back }: { back: string }) {
  const { t } = useGroupI18n();
  return (
    <>
      <h1>{t.groups}</h1>
      <SignedOut back={back} />
    </>
  );
}

function Loading({ id }: { id: string }) {
  const { t, g } = useGroupI18n();
  const {
    value: group,
    error,
    show,
    retry,
  } = useLoaded(useCallback(() => groupsApi.group(id), [id]));
  return (
    <>
      <a href="#/groups">{g.back}</a>
      {group ? <Group group={group} onChange={show} /> : <h1>{t.groups}</h1>}
      <Problem error={error} {...(error === 'not-found' ? {} : { onRetry: retry })} />
    </>
  );
}

function Group({ group, onChange }: { group: GroupView; onChange: (group: GroupView) => void }) {
  const role = group.members.find((member) => member.id === group.me)?.role ?? 'member';
  return (
    <>
      <GroupName group={group} role={role} onChange={onChange} />
      {can(role, 'invite.read') && <InviteBox group={group} role={role} />}
      <MemberList group={group} role={role} onChange={onChange} />
      {can(role, 'audit.read') && <AuditLog group={group} />}
      <DownloadGroup group={group} withLog={can(role, 'audit.read')} />
      {role === 'owner' ? <DeleteGroup group={group} /> : <LeaveGroup group={group} />}
    </>
  );
}
