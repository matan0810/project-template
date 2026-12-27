import { useState } from 'react';
import type { GroupView } from '../../../shared/groups/view';
import { Ask } from '../Ask';
import { groupsApi } from './api';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

export function LeaveGroup({ group }: { group: GroupView }) {
  const { g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [asking, setAsking] = useState(false);
  const leave = () =>
    act(
      () => groupsApi.leave(group.id),
      () => window.location.replace('#/groups'),
    );
  return (
    <div>
      <Problem error={error} />
      <button type="button" className="button" onClick={() => setAsking(true)}>
        {g.leave}
      </button>
      {asking && (
        <Ask
          title={g.leave}
          text={g.leaveText}
          yes={g.leave}
          busy={busy}
          onYes={() => void leave().then(() => setAsking(false))}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}
