import { describe, expect, it } from 'vitest';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { readAudit, readFound, readGroupView } from '../../../shared/groups/view';
import { cleanUp, IDLE_ACCOUNT_MS } from '../../src/cleanup';
import { account, admin, env } from '../client';
import {
  as,
  count,
  family,
  memberIn,
  memberPath,
  NAME,
  read,
  refusal,
  rows,
  view,
  type Family,
  type Person,
} from './family';

// People who go for good: hidden until their time is up, with their account, or by the site's admin.

const DAY = 24 * 60 * 60 * 1000;
const KEPT = GROUP_LIMITS.removedDays * DAY;
const everything = () =>
  JSON.stringify(['members', 'audit', 'admin_log'].map((table) => rows(`SELECT * FROM ${table}`)));
const remove = (f: Family, who: Person) => as(f.owner, 'DELETE', memberPath(f, who));
const leave = (f: Family, who: Person) => as(who, 'DELETE', `/groups/${f.id}/members/me`);

describe('someone out of the group', () => {
  it.each([
    ['taken out', remove],
    ['who left', leave],
  ])(`%s is deleted after ${GROUP_LIMITS.removedDays} days, and not before`, async (_, go) => {
    const f = await family();
    await go(f, f.one);
    const now = Date.now();
    await cleanUp(env, now + KEPT - DAY);
    expect(count('members')).toBe(4);
    await cleanUp(env, now + KEPT + DAY);
    expect(count('members')).toBe(3);
    expect(everything()).not.toContain(f.one.nickname);
    expect(everything()).not.toContain(f.one.id);
  });

  it('stays once brought back', async () => {
    const f = await family();
    await remove(f, f.one);
    await as(f.owner, 'POST', `/groups/${f.id}/names`, { nickname: f.one.nickname });
    await cleanUp(env, Date.now() + KEPT + DAY);
    expect(count('members')).toBe(4);
  });
});

describe('deleting an account', () => {
  const erase = (who: { token: string }) => as(who, 'DELETE', '/me');

  it('takes its nickname at once, and leaves its lines in the log with nobody in them', async () => {
    const f = await family();
    const lines = count('audit');
    expect((await erase(f.one)).status).toBe(204);
    expect(memberIn(await view(f), f.one.id)).toBeUndefined();
    expect(everything()).not.toContain(f.one.nickname);
    expect(everything()).not.toContain(f.one.id);
    expect(count('audit')).toBe(lines);
  });

  it('waits while its owner has others in the group, and takes a group of one', async () => {
    const f = await family();
    expect(await refusal(await erase(f.owner))).toEqual([409, 'owner-stays']);
    expect(count('users')).toBe(4);
    for (const who of [f.admin, f.one, f.two]) expect((await erase(who)).status).toBe(204);
    // Someone who only waits by a nickname is nobody's to keep.
    await as(f.owner, 'POST', `/groups/${f.id}/names`, { nickname: 'סבתא' });
    expect((await erase(f.owner)).status).toBe(204);
    expect(['groups', 'members', 'audit', 'users'].map(count)).toEqual([0, 0, 0, 0]);
  });
});

describe('an account idle for too long', () => {
  const idle = async (...people: Person[]) => {
    const now = Date.now();
    for (const { user } of people)
      env.DB.raw
        .prepare('UPDATE users SET last_seen_at = ? WHERE id = ?')
        .run(now - IDLE_ACCOUNT_MS - 1, user);
    await cleanUp(env, now);
  };

  it('passes its group to an admin before a member, and the log says so', async () => {
    const f = await family();
    await as(f.owner, 'POST', memberPath(f, f.admin, '/role'), { admin: false });
    await as(f.owner, 'POST', memberPath(f, f.two, '/role'), { admin: true });
    await idle(f.owner);
    const group = await view(f, f.two);
    expect(group.members.map((m) => [m.id, m.role])).toEqual([
      [f.admin.id, 'member'],
      [f.one.id, 'member'],
      [f.two.id, 'owner'],
    ]);
    const log = await read(await as(f.two, 'GET', `/groups/${f.id}/audit`), readAudit);
    expect(log[0]).toMatchObject({ action: 'owner.change', actor: null, subject: f.two.id });
  });

  it('passes it to a member with an account when there is no admin, all of them idle at once', async () => {
    const f = await family();
    await as(f.owner, 'POST', `/groups/${f.id}/names`, { nickname: 'סבתא' });
    await idle(f.owner, f.admin, f.one);
    const group = await view(f, f.two);
    expect(memberIn(group, f.two.id)?.role).toBe('owner');
    expect(group.members).toHaveLength(2);
  });

  it('of a member changes no owner, and of everyone takes the group', async () => {
    const f = await family();
    await idle(f.one);
    expect(memberIn(await view(f), f.owner.id)?.role).toBe('owner');
    expect(rows("SELECT id FROM audit WHERE action = 'owner.change'")).toEqual([]);
    await idle(f.owner, f.admin, f.two);
    expect(['groups', 'members', 'audit', 'users'].map(count)).toEqual([0, 0, 0, 0]);
  });
});

describe('the site admin’s deletion of one person', () => {
  const find = async (token: string, nickname: string, group = NAME) =>
    read(await as({ token }, 'POST', '/admin/people', { group, nickname }), readFound);
  const drop = (token: string, id: string, nickname: string) =>
    as({ token }, 'DELETE', `/admin/people/${id}`, { nickname });

  it('is for them alone, and not for the group’s owner', async () => {
    const f = await family();
    const body = { group: NAME, nickname: f.one.nickname };
    for (const who of [f.owner, f.admin, await account('stranger')]) {
      expect((await as(who, 'POST', '/admin/people', body)).status).toBe(403);
      expect((await drop(who.token, f.one.id, f.one.nickname)).status).toBe(403);
    }
    expect(count('members')).toBe(4);
  });

  it('finds by both names in full, and says no more than tells namesakes apart', async () => {
    const f = await family();
    const token = await admin();
    expect(await find(token, f.one.nickname)).toEqual([
      { id: f.one.id, openedAt: expect.any(Number), members: 4, owner: false },
    ]);
    expect(await find(token, f.one.nickname.slice(1))).toEqual([]);
    expect(await find(token, f.one.nickname, NAME.slice(1))).toEqual([]);
    expect(await find(token, '%', '%')).toEqual([]);
  });

  it.each([
    ['who is in with an account', async () => undefined],
    ['who was taken out', async (f: Family) => remove(f, f.one)],
    [
      'who never signed in',
      async (f: Family) => as(f.owner, 'POST', memberPath(f, f.one, '/release')),
    ],
  ])('takes one %s, at once, and no log names them', async (_, before) => {
    const f = await family();
    await before(f);
    const token = await admin();
    const [found] = await find(token, f.one.nickname);
    expect((await drop(token, found?.id ?? '', f.one.nickname)).status).toBe(204);
    expect(everything()).not.toContain(f.one.nickname);
    expect(everything()).not.toContain(f.one.id);
    expect(rows('SELECT act FROM admin_log')).toEqual([{ act: 'person' }]);
    expect((await as(f.one, 'GET', '/me')).status).toBe(200);
    expect((await as(f.one, 'GET', `/groups/${f.id}`)).status).toBe(404);
  });

  it('never takes the owner, and nobody on a wrong nickname', async () => {
    const f = await family();
    const token = await admin();
    expect((await find(token, f.owner.nickname))[0]?.owner).toBe(true);
    const owner = await drop(token, f.owner.id, f.owner.nickname);
    expect(await refusal(owner)).toEqual([409, 'owner-stays']);
    const wrong = await drop(token, f.one.id, f.two.nickname);
    expect(await refusal(wrong)).toEqual([400, 'confirm-wrong']);
    expect((await drop(token, 'x', f.one.nickname)).status).toBe(404);
    const all = await read(await as(f.owner, 'GET', `/groups/${f.id}`), readGroupView);
    expect(all.members).toHaveLength(4);
  });
});
