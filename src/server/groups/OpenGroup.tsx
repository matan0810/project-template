import type { SubmitEvent } from 'react';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import { useDraft } from '../draft';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

const EMPTY = { name: '', nickname: '' };

/** A new group: its name, and the nickname of whoever opens it. */
export function OpenGroup() {
  const { g } = useGroupI18n();
  const [draft, set, clear] = useDraft('open-group', EMPTY);
  const { busy, error, act } = useAct();
  const [name, nickname] = [cleanName(draft.name), cleanName(draft.nickname)];

  const open = (event: SubmitEvent) => {
    event.preventDefault();
    void act(
      () => groupsApi.open(name, nickname),
      ({ group }) => {
        clear();
        window.location.hash = `#/group/${group.id}`;
      },
    );
  };

  return (
    <section aria-labelledby="open">
      <h2 id="open">{g.open}</h2>
      <form className={ui.stack} onSubmit={open}>
        <label className={ui.field}>
          {g.name}
          <input
            value={draft.name}
            maxLength={GROUP_LIMITS.name}
            autoComplete="off"
            onChange={(e) => set('name', e.target.value)}
          />
        </label>
        <label className={ui.field}>
          {g.nickname}
          <input
            value={draft.nickname}
            maxLength={GROUP_LIMITS.name}
            autoComplete="off"
            onChange={(e) => set('nickname', e.target.value)}
          />
        </label>
        <Problem error={error} />
        <button type="submit" className="button" disabled={busy || !name || !nickname}>
          {g.openButton}
        </button>
      </form>
    </section>
  );
}
