import { useState, type SubmitEvent } from 'react';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import type { GroupView } from '../../../shared/groups/view';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

/** Adding someone who has not signed in, or bringing back who was in: a nickname, and nothing else. */
export function AddMember({ id, onChange }: { id: string; onChange: (group: GroupView) => void }) {
  const { g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [typed, setTyped] = useState('');
  const nickname = cleanName(typed);
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    void act(
      () => groupsApi.addMember(id, nickname),
      (group) => {
        onChange(group);
        setTyped('');
      },
    );
  };
  return (
    <form className={ui.stack} onSubmit={add}>
      <label className={ui.field}>
        {g.add}
        <input
          value={typed}
          maxLength={GROUP_LIMITS.name}
          autoComplete="off"
          aria-describedby="add-hint"
          onChange={(e) => setTyped(e.target.value)}
        />
      </label>
      <p id="add-hint" className={ui.muted}>
        {g.addHint}
      </p>
      <Problem error={error} />
      <button type="submit" className="button" disabled={busy || !nickname}>
        {g.addButton}
      </button>
    </form>
  );
}
