import { expect } from 'vitest';
import { isRecord, type Read } from '../../../shared/check';
import {
  readGroupView,
  readOpened,
  type GroupView,
  type Member,
} from '../../../shared/groups/view';
import { account, call, env } from '../client';

/** A group for the tests, made through the API as its people would make it. */
export const NAME = 'הטיול לצפון';
const NICKNAMES = ['דנה', 'Noa', 'אורי', 'עדי'] as const;

export interface Person {
  token: string;
  user: string;
  id: string;
  nickname: string;
}
export interface Family {
  id: string;
  invite: string;
  owner: Person;
  admin: Person;
  /** Two who are no more than members. */
  one: Person;
  two: Person;
}

/** What an answer holds, as the site would read it. */
export async function read<T>(answer: Response, as: Read<T>, status = 200): Promise<T> {
  expect(answer.status, await answer.clone().text()).toBe(status);
  return as(await answer.json(), '');
}
/** What a refusal says: its status and its word. */
export async function refusal(answer: Response): Promise<unknown[]> {
  const body: unknown = await answer.json();
  return [answer.status, isRecord(body) ? body.error : undefined];
}

export const as = (person: { token: string }, method: string, path: string, body?: unknown) =>
  call(method, path, { token: person.token, body });

export const joinAs = (
  person: { token: string },
  { id, invite }: { id: string; invite: string },
  nickname: string,
  claim = false,
) =>
  call('POST', `/groups/${id}/members`, {
    token: person.token,
    invite,
    body: { nickname, claim },
  });

export async function family(): Promise<Family> {
  const opener = await account('dana');
  const body = { name: NAME, nickname: NICKNAMES[0] };
  const made = await read(await as(opener, 'POST', '/groups', body), readOpened, 201);
  const group = { id: made.group.id, invite: made.invite };
  const person = async (sub: string, nickname: string): Promise<Person> => {
    const who = await account(sub);
    const { me } = await read(await joinAs(who, group, nickname), readGroupView, 201);
    return { ...who, id: me, nickname };
  };
  const owner = { ...opener, id: made.group.me, nickname: NICKNAMES[0] };
  const admin = await person('noa', NICKNAMES[1]);
  const one = await person('uri', NICKNAMES[2]);
  const two = await person('adi', NICKNAMES[3]);
  await read(
    await as(owner, 'POST', memberPath(group, admin, '/role'), { admin: true }),
    readGroupView,
  );
  return { ...group, owner, admin, one, two };
}

export const memberPath = ({ id }: { id: string }, who: { id: string }, act = '') =>
  `/groups/${id}/members/${who.id}${act}`;
export const view = async (f: Family, who: Person = f.owner): Promise<GroupView> =>
  read(await as(who, 'GET', `/groups/${f.id}`), readGroupView);
export const memberIn = (group: GroupView, id: string): Member | undefined =>
  group.members.find((m) => m.id === id);

export const rows = (query: string, ...values: (string | number)[]) =>
  env.DB.raw
    .prepare(query)
    .all(...values)
    .map((row) => ({ ...row }));
export const count = (table: string): number => rows(`SELECT id FROM ${table}`).length;

/** Something else happens between a request's first look and its write: just before `query` is made. */
export function meanwhile(query: string, act: () => void): void {
  const { prepare } = env.DB;
  let done = false;
  env.DB.prepare = (text) => {
    if (!done && text.includes(query)) {
      done = true;
      act();
    }
    return prepare(text);
  };
}
