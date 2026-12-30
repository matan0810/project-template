import { useState, type SubmitEvent } from 'react';
import type { GroupView } from '../../../shared/groups/view';
import { Dialog } from '../Dialog';
import { isTyped } from '../typedWord';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

/** The end of a group, by its owner alone, once its name is typed. Folded away. */
export function DeleteGroup({ group }: { group: GroupView }) {
  const { t, g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState('');
  const sure = isTyped(typed, group.name);
  const close = () => {
    setAsking(false);
    setTyped('');
  };
  const remove = (event: SubmitEvent) => {
    event.preventDefault();
    if (sure)
      void act(
        () => groupsApi.remove(group.id, group.name),
        () => window.location.replace('#/groups'),
      );
  };
  return (
    <details className={styles.danger}>
      <summary>{t.admin.danger}</summary>
      <p>{g.deleteText}</p>
      <button type="button" className={ui.red} onClick={() => setAsking(true)}>
        {g.delete}
      </button>
      {asking && (
        <Dialog title={g.delete} onClose={close}>
          <form onSubmit={remove}>
            <p>{g.deleteText}</p>
            <label className={ui.field}>
              {t.deleting.typeWord(group.name)}
              <input
                value={typed}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
            <Problem error={error} />
            <div className={ui.row}>
              <button type="button" className="button" data-first onClick={close}>
                {t.cancel}
              </button>
              <button type="submit" className={ui.red} disabled={busy || !sure}>
                {g.delete}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </details>
  );
}
