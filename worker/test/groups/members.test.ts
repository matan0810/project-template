import { describe, expect, it } from 'vitest';
import { newSecret, SECRET } from '../../../shared/groups/ids';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { readGroupView, readInvite, readInviteView } from '../../../shared/groups/view';
import { PER_MINUTE } from '../../../shared/limits';
import { account, call, env } from '../client';
import {
  as,
  family,
  joinAs,
  meanwhile,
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

const invited = (f: { id: string }, invite: string) =>
  call('GET', `/groups/${f.id}/invite`, { invite });
const rotate = async (f: Family) =>
  (await read(await as(f.owner, 'POST', `/groups/${f.id}/invite`), readInvite)).invite;
const add = (f: Family, nickname: string, who = f.owner) =>
  as(who, 'POST', `/groups/${f.id}/names`, { nickname });
const act = (f: Family, by: Person, method: string, who: Person, what = '', body?: unknown) =>
  as(by, method, memberPath(f, who, what), body);

describe('the invitation', () => {
  it('shows a guest the name and the nicknames, and nothing else', async () => {
    const f = await family();
    await read(await add(f, 'סבתא'), readGroupView, 201);
    await act(f, f.owner, 'DELETE', f.two);
    expect(await read(await invited(f, f.invite), readInviteView)).toEqual({
      name: NAME,
      members: [
        { nickname: f.owner.nickname, free: false },
        { nickname: f.admin.nickname, free: false },
        { nickname: f.one.nickname, free: false },
        { nickname: 'סבתא', free: true },
      ],
    });
  });

  it('opens nothing when wrong, and only so many tries are answered', async () => {
    const f = await family();
    const joins = 3;
    for (let k = joins; k < PER_MINUTE.INVITE_LIMITER; k++)
      expect(await refusal(await invited(f, newSecret()))).toEqual([403, 'invite-wrong']);
    expect((await invited(f, f.invite)).status).toBe(429);
    expect((await joinAs(await account('new'), f, 'חדש')).status).toBe(429);
  });

  it('is there for every admin at any time, and dead once the owner makes a new one', async () => {
    const f = await family();
    const link = async (who: Person) =>
      (await read(await as(who, 'GET', `/groups/${f.id}/link`), readInvite)).invite;
    expect([await link(f.owner), await link(f.admin)]).toEqual([f.invite, f.invite]);
    const next = await rotate(f);
    expect(next).toMatch(SECRET);
    expect(await link(f.admin)).toBe(next);
    expect((await invited(f, f.invite)).status).toBe(403);
    expect((await invited(f, next)).status).toBe(200);
    // Whoever is in stays in.
    expect((await view(f, f.one)).members).toHaveLength(4);
  });

  it('is sealed for its group alone, differently each time', async () => {
    const f = await family();
    const sealed = () => rows('SELECT invite_sealed AS s FROM groups WHERE id = ?', f.id)[0]?.s;
    const before = sealed();
    await rotate(f);
    expect(String(sealed()).slice(0, 16)).not.toBe(String(before).slice(0, 16));
    await as(f.one, 'POST', '/groups', { name: 'אחרת', nickname: 'אורי' });
    env.DB.raw.exec(
      `UPDATE groups SET invite_sealed = (SELECT invite_sealed FROM groups WHERE id = '${f.id}')`,
    );
    const other = rows('SELECT id FROM groups WHERE id <> ?', f.id)[0]?.id;
    expect((await as(f.one, 'GET', `/groups/${String(other)}/link`)).status).toBe(500);
  });
});

describe('joining', () => {
  it('never gives a nickname someone holds, however it is written', async () => {
    const f = await family();
    const stranger = await account('stranger');
    for (const nickname of ['Noa', 'NOA', ' noa '])
      for (const claim of [false, true])
        expect(await refusal(await joinAs(stranger, f, nickname, claim))).toEqual([
          409,
          'name-taken',
        ]);
  });

  it('gives a nickname that waits only to who says it is theirs', async () => {
    const f = await family();
    await read(await add(f, 'סבתא', f.admin), readGroupView, 201);
    const person = await account('grandma');
    expect(await refusal(await joinAs(person, f, 'סבתא'))).toEqual([409, 'name-taken']);
    const group = await read(await joinAs(person, f, 'סבתא', true), readGroupView, 201);
    expect(memberIn(group, group.me)).toEqual({
      id: group.me,
      nickname: 'סבתא',
      role: 'member',
      waiting: false,
    });
  });

  it('twice is once: the same person keeps the nickname they have', async () => {
    const f = await family();
    const again = await read(await joinAs(f.one, f, 'אחר'), readGroupView);
    expect(again.me).toBe(f.one.id);
    expect(again.members).toHaveLength(4);
  });

  it('of two who take one nickname at the same moment, gives it to the first', async () => {
    const f = await family();
    await add(f, 'סבתא');
    const [first, second] = [await account('first'), await account('second')];
    const taken = (query: string, sql: string) =>
      meanwhile(query, () => env.DB.raw.prepare(sql).run(first.user));
    taken('UPDATE members SET user = ?1', "UPDATE members SET user = ? WHERE nickname = 'סבתא'");
    expect(await refusal(await joinAs(second, f, 'סבתא', true))).toEqual([409, 'name-taken']);
    env.DB.raw.exec("UPDATE members SET user = NULL WHERE nickname = 'סבתא'");
    taken(
      'INSERT INTO members',
      `INSERT INTO members VALUES ('m', '${f.id}', ?, 'חדש', 'member', 1, NULL)`,
    );
    expect(await refusal(await joinAs(second, f, 'חדש'))).toEqual([409, 'name-taken']);
    expect(rows('SELECT id FROM members WHERE user = ?', second.user)).toEqual([]);
    expect(rows("SELECT id FROM audit WHERE action = 'member.claim'")).toEqual([]);
  });

  it('is refused when the invitation is renewed at that very moment', async () => {
    const f = await family();
    meanwhile('INSERT INTO members', () => env.DB.raw.exec("UPDATE groups SET invite_hash = 'x'"));
    const person = await account('new');
    expect(await refusal(await joinAs(person, f, 'חדש'))).toEqual([403, 'invite-wrong']);
    expect((await view(f)).members).toHaveLength(4);
  });

  it('stops when the group is full', async () => {
    const f = await family();
    const put = env.DB.raw.prepare(
      "INSERT INTO members (id, group_id, nickname, role, joined_at) VALUES (?1, ?2, ?1, 'member', 1)",
    );
    for (let k = 4; k < GROUP_LIMITS.members; k++) put.run(`n${k}`.padEnd(22, '_'), f.id);
    expect(await refusal(await joinAs(await account('late'), f, 'מאחר'))).toEqual([
      409,
      'group-full',
    ]);
    expect(await refusal(await add(f, 'מאחר'))).toEqual([409, 'group-full']);
    // One who waits can still come in.
    await read(
      await joinAs(await account('waited'), f, 'n5'.padEnd(22, '_'), true),
      readGroupView,
      201,
    );
  });
});

describe('the people', () => {
  it('are added by a nickname and nothing else', async () => {
    const f = await family();
    for (const body of [
      { nickname: 'סבתא', email: 'a@example.test' },
      { nickname: ' ' },
      { nickname: 7 },
    ])
      expect((await as(f.owner, 'POST', `/groups/${f.id}/names`, body)).status).toBe(400);
    expect(await refusal(await add(f, f.one.nickname))).toEqual([409, 'name-taken']);
  });

  it('a freed nickname stays, loses its role, and shuts its person out', async () => {
    const f = await family();
    const group = await read(await act(f, f.owner, 'POST', f.admin, '/release'), readGroupView);
    expect(memberIn(group, f.admin.id)).toMatchObject({ waiting: true, role: 'member' });
    expect((await as(f.admin, 'GET', `/groups/${f.id}`)).status).toBe(404);
    const back = await read(
      await joinAs(await account('new-phone'), f, f.admin.nickname, true),
      readGroupView,
      201,
    );
    expect(back.me).toBe(f.admin.id);
  });

  it('an admin frees and takes out a member, never an admin nor the owner', async () => {
    const f = await family();
    await act(f, f.owner, 'POST', f.two, '/role', { admin: true });
    for (const [method, what] of [
      ['POST', '/release'],
      ['DELETE', ''],
    ] as const) {
      expect(await refusal(await act(f, f.admin, method, f.two, what))).toEqual([403, 'forbidden']);
      expect(await refusal(await act(f, f.admin, method, f.owner, what))).toEqual([
        409,
        'owner-stays',
      ]);
      expect((await act(f, f.admin, method, f.one, what)).status).toBe(200);
    }
    expect((await act(f, f.owner, 'DELETE', f.two)).status).toBe(200);
  });

  it('a role is a person’s: a nickname that waits gets none', async () => {
    const f = await family();
    await act(f, f.owner, 'POST', f.one, '/release');
    const asked = await act(f, f.owner, 'POST', f.one, '/role', { admin: true });
    expect(await refusal(asked)).toEqual([404, 'not-found']);
  });

  it('one taken out is gone from sight, and comes back to the same place', async () => {
    const f = await family();
    const group = await read(await act(f, f.owner, 'DELETE', f.one), readGroupView);
    expect(memberIn(group, f.one.id)).toBeUndefined();
    expect((await as(f.one, 'GET', `/groups/${f.id}`)).status).toBe(404);
    // Not by the invitation alone, whether the nickname is claimed or new.
    for (const claim of [true, false])
      expect(await refusal(await joinAs(f.one, f, f.one.nickname, claim))).toEqual([
        409,
        'name-taken',
      ]);
    const back = await read(await add(f, f.one.nickname), readGroupView, 201);
    expect(memberIn(back, f.one.id)).toMatchObject({ waiting: true });
    const inside = await joinAs(f.one, f, f.one.nickname, true);
    expect((await read(inside, readGroupView, 201)).me).toBe(f.one.id);
  });

  it('a member leaves, and the owner cannot', async () => {
    const f = await family();
    const leave = (who: Person) => as(who, 'DELETE', `/groups/${f.id}/members/me`);
    expect(await refusal(await leave(f.owner))).toEqual([409, 'owner-stays']);
    expect((await leave(f.admin)).status).toBe(204);
    expect((await view(f)).members).toHaveLength(3);
  });
});
