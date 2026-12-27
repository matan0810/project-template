import { bool, DataError, shape, str, type Read } from '../check.ts';
import { GROUP_LIMITS } from './limits.ts';

/** What the requests about groups may hold: nothing else gets through. */

/**
 * A nickname or a group's name as a person typed it: single spaces, no control or direction marks,
 * never empty. Joiners stay, because some emojis are made with them.
 */
export function cleanName(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/(?!\u200d)[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu, '')
    .trim();
}
const name: Read<string> = (value, path) => {
  const text = cleanName(str({ max: GROUP_LIMITS.name * 4 })(value, path));
  if (!text || text.length > GROUP_LIMITS.name || !/[^\u200d\s]/.test(text))
    throw new DataError(path, 'not a name');
  return text;
};

/** The group's name, and the nickname of whoever opens it. */
export const readOpen = shape<{ name: string; nickname: string }>({ name, nickname: name }, {});
/** `claim`: the nickname is in the group already, held by nobody, and the joiner says it is theirs. */
export const readJoin = shape<{ nickname: string; claim: boolean }>(
  { nickname: name, claim: bool },
  {},
);
export const readNickname = shape<{ nickname: string }>({ nickname: name }, {});
/** `from`: the name it had on the screen of whoever changes it. */
export const readRename = shape<{ name: string; from: string }>({ name, from: name }, {});
export const readRole = shape<{ admin: boolean }>({ admin: bool }, {});
/** The group's name, typed: deleting one is never a single press. */
export const readConfirm = shape<{ confirm: string }>({ confirm: name }, {});
/** Whom the site's admin looks for: the group's name and the nickname, both in full. */
export const readFind = shape<{ group: string; nickname: string }>(
  { group: name, nickname: name },
  {},
);
