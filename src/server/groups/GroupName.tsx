import { useState, type SubmitEvent } from 'react';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import { can, type Role } from '../../../shared/groups/roles';
import type { GroupView } from '../../../shared/groups/view';
import { Dialog } from '../Dialog';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

interface Props {
  group: GroupView;
  role: Role;
  onChange: (group: GroupView) => void;
}

/** The group's name, and for an admin, changing it. */
export function GroupName({ group, role, onChange }: Props) {
  const { g } = useGroupI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.title}>
      <h1 dir="auto">{group.name}</h1>
      {can(role, 'group.name') && (
        <button type="button" className="button" onClick={() => setOpen(true)}>
          {g.rename}
        </button>
      )}
      {open && <Rename group={group} onChange={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}

/**
 * A save says what name it was made on. When someone else changed it meanwhile it is refused: the
 * window shows the name there is now, keeps what was typed, and lets it be saved over knowingly
 * (SERVER.md, "Requests"; the example for any form several people may have open).
 */
function Rename({ group, onChange, onClose }: Omit<Props, 'role'> & { onClose: () => void }) {
  const { t, g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [typed, setTyped] = useState(group.name);
  const [from, setFrom] = useState(group.name);
  const [moved, setMoved] = useState(false);
  const name = cleanName(typed);

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    setMoved(false);
    await act(
      async () => {
        const answer = await groupsApi.rename(group.id, name, from);
        if (answer.ok || answer.error !== 'changed') return answer;
        const now = await groupsApi.group(group.id);
        if (now.ok) {
          setFrom(now.value.name);
          setMoved(true);
          onChange(now.value);
        }
        return answer;
      },
      (next) => {
        onChange(next);
        onClose();
      },
    );
  };

  return (
    <Dialog title={g.rename} onClose={onClose}>
      <form onSubmit={(e) => void save(e)}>
        <label className={ui.field}>
          {g.name}
          <input
            data-first
            value={typed}
            maxLength={GROUP_LIMITS.name}
            autoComplete="off"
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        {moved ? <p role="alert">{g.renamed(from)}</p> : <Problem error={error} />}
        <div className={ui.row}>
          <button type="submit" className="button" disabled={busy || !name || name === from}>
            {moved ? g.saveAnyway : g.save}
          </button>
          <button type="button" className="button" onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
