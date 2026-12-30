import { useState, type SubmitEvent } from 'react';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import type { FoundPerson } from '../../../shared/groups/view';
import { Ask } from '../Ask';
import ui from '../ui.module.css';
import { peopleApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

/**
 * On the site admin's page: one person out of a group for good, for a request that came by email.
 * Found by the group's name and the nickname, both in full: nothing here lists groups or people.
 */
export function DeletePerson() {
  const { g, language } = useGroupI18n();
  const { busy, error, act } = useAct();
  const [group, setGroup] = useState('');
  const [nickname, setNickname] = useState('');
  const [found, setFound] = useState<FoundPerson[]>();
  const [asking, setAsking] = useState<string>();
  const [done, setDone] = useState(false);
  const words = g.person;
  const day = new Intl.DateTimeFormat(language, { dateStyle: 'medium' });
  const who = cleanName(nickname);

  const type = (put: (text: string) => void) => (text: string) => {
    put(text);
    setFound(undefined);
    setDone(false);
  };
  const find = (event: SubmitEvent) => {
    event.preventDefault();
    void act(() => peopleApi.find(cleanName(group), who), setFound);
  };
  const remove = (id: string) =>
    act(
      () => peopleApi.remove(id, who),
      () => {
        setFound(undefined);
        setGroup('');
        setNickname('');
        setDone(true);
      },
    );

  return (
    <details className={styles.danger}>
      <summary>{words.title}</summary>
      <p>{words.hint}</p>
      <form className={ui.stack} onSubmit={find}>
        <Text label={g.name} value={group} onChange={type(setGroup)} />
        <Text label={g.nickname} value={nickname} onChange={type(setNickname)} />
        <button type="submit" className="button" disabled={busy || !cleanName(group) || !who}>
          {words.find}
        </button>
      </form>
      <Problem error={error} />
      {done && <p role="status">{words.done}</p>}
      {found?.length === 0 && <p role="status">{words.none}</p>}
      {found && found.length > 0 && (
        <ul className={styles.list}>
          {found.map((person) => (
            <li key={person.id}>
              <span>
                {words.openedOn(day.format(person.openedAt))} · {g.count(person.members)}
              </span>
              {person.owner ? (
                <small>{words.owner}</small>
              ) : (
                <button type="button" className={ui.red} onClick={() => setAsking(person.id)}>
                  {words.delete}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {asking && (
        <Ask
          title={words.delete}
          text={words.sure(who)}
          yes={words.delete}
          busy={busy}
          onYes={() => void remove(asking).then(() => setAsking(undefined))}
          onClose={() => setAsking(undefined)}
        />
      )}
    </details>
  );
}

interface TextProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
}
const Text = ({ label, value, onChange }: TextProps) => (
  <label className={ui.field}>
    {label}
    <input
      value={value}
      maxLength={GROUP_LIMITS.name}
      autoComplete="off"
      onChange={(e) => onChange(e.target.value)}
    />
  </label>
);
