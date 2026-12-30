import { useState, type SubmitEvent } from 'react';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import type { InviteView } from '../../../shared/groups/view';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

interface Props {
  id: string;
  invite: string;
  members: InviteView['members'];
  typed: string;
  onType: (text: string) => void;
  onJoined: () => void;
}

/** Joining: one of the nicknames that wait for their person, or a new one. */
export function ChooseNickname({ id, invite, members, typed, onType, onJoined }: Props) {
  const { g } = useGroupI18n();
  const { busy, error, act } = useAct();
  // The nickname claimed; none is a new one.
  const [mine, setMine] = useState<string>();
  const free = members.filter((member) => member.free);
  const nickname = mine ?? cleanName(typed);

  const join = (event: SubmitEvent) => {
    event.preventDefault();
    void act(
      () => groupsApi.join(id, invite, nickname, mine !== undefined),
      () => {
        onJoined();
        window.location.replace(`#/group/${id}`);
      },
    );
  };

  return (
    <form className={ui.stack} onSubmit={join}>
      {free.length > 0 && (
        <fieldset className={styles.choices}>
          <legend>{g.whoAreYou}</legend>
          {free.map((member) => (
            <label key={member.nickname}>
              <input
                type="radio"
                name="who"
                checked={mine === member.nickname}
                onChange={() => setMine(member.nickname)}
              />
              <bdi>{member.nickname}</bdi>
            </label>
          ))}
          <label>
            <input
              type="radio"
              name="who"
              checked={mine === undefined}
              onChange={() => setMine(undefined)}
            />
            {g.newNickname}
          </label>
        </fieldset>
      )}
      {mine === undefined && (
        <label className={ui.field}>
          {g.nickname}
          <input
            value={typed}
            maxLength={GROUP_LIMITS.name}
            autoComplete="off"
            onChange={(e) => onType(e.target.value)}
          />
        </label>
      )}
      <p className={ui.muted}>{g.nicknameHint}</p>
      <Problem error={error} />
      <button type="submit" className="button" disabled={busy || !nickname}>
        {g.joinButton}
      </button>
    </form>
  );
}
