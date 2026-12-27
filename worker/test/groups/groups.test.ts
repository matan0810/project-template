import { describe, expect, it } from 'vitest';
import { newId } from '../../../shared/groups/ids';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { cleanName } from '../../../shared/groups/requests';
import { readAudit, readGroupView, readOpened, readSummaries } from '../../../shared/groups/view';
import { PER_MINUTE } from '../../../shared/limits';
import { cleanUp } from '../../src/cleanup';
import { account, admin, call, env } from '../client';
import {
  as,
  count,
  family,
  joinAs,
  memberPath,
  NAME,
  read,
  refusal,
  rows,
  view,
  type Family,
} from './family';

const DAY = 24 * 60 * 60 * 1000;
const open = (who: { token: string }, body: unknown = { name: NAME, nickname: 'דנה' }) =>
  as(who, 'POST', '/groups', body);
const rename = (f: Family, name: string, from: string, who = f.owner) =>
  as(who, 'POST', `/groups/${f.id}/name`, { name, from });

describe('opening a group', () => {
  it('makes whoever opens it its one owner, and never tells the invitation with it', async () => {
    const f = await family();
    const group = await view(f);
    expect(group).toMatchObject({ name: NAME, me: f.owner.id });
    expect(group.members.map((m) => m.role)).toEqual(['owner', 'admin', 'member', 'member']);
    expect(JSON.stringify(group)).not.toContain(f.invite);
    expect(JSON.stringify(rows('SELECT * FROM groups'))).not.toContain(f.invite);
  });

  it('refuses a bad name, and a field it does not know', async () => {
    const who = await account();
    for (const body of [
      {},
      { name: ' ', nickname: 'x' },
      { name: 'x', nickname: 'x'.repeat(GROUP_LIMITS.name + 1) },
      { name: 'x', nickname: 'x', role: 'owner' },
    ])
      expect(await refusal(await open(who, body))).toEqual([400, 'bad-request']);
    expect((await open(who, { name: 'x'.repeat(GROUP_LIMITS.body) })).status).toBe(413);
  });

  it('cleans a name as it was typed: spaces and direction marks', () => {
    expect(cleanName('  דנה \n כהן\u202e ')).toBe('דנה כהן');
    expect(cleanName('👨\u200d👩\u200d👧')).toBe('👨\u200d👩\u200d👧');
  });

  it('stops at so many of one account, and so many in all', async () => {
    const who = await account();
    for (let k = 0; k < GROUP_LIMITS.ownedByAccount; k++)
      await read(await open(who), readOpened, 201);
    expect(await refusal(await open(who))).toEqual([409, 'too-many']);
    const add = env.DB.raw.prepare("INSERT INTO groups VALUES (?, 'x', 'x', 'x', 1, 1)");
    for (let k = count('groups'); k < GROUP_LIMITS.total; k++) add.run(newId());
    expect(await refusal(await open(await account('another')))).toEqual([503, 'service-full']);
  });

  it('stops when the site’s admin says so, and those there are go on', async () => {
    const f = await family();
    const token = await admin();
    const pause = (paused: boolean) =>
      call('POST', '/admin/pause', { token, body: { what: 'groups', paused } });
    await pause(true);
    expect(await refusal(await open(f.one))).toEqual([409, 'stopped']);
    await read(await rename(f, 'x', NAME), readGroupView);
    await pause(false);
    await read(await open(f.one), readOpened, 201);
    expect(rows('SELECT act FROM admin_log')).toEqual([
      { act: 'stop-groups' },
      { act: 'resume-groups' },
    ]);
  });
});

it('the groups of an account are those it is in, each with its nickname there', async () => {
  const f = await family();
  const mine = async (who: { token: string }) =>
    read(await as(who, 'GET', '/groups'), readSummaries);
  expect(await mine(f.one)).toEqual([
    { id: f.id, name: NAME, nickname: f.one.nickname, members: 4 },
  ]);
  expect((await as(f.one, 'DELETE', `/groups/${f.id}/members/me`)).status).toBe(204);
  expect(await mine(f.one)).toEqual([]);
  expect((await mine(f.owner))[0]?.members).toBe(3);
  expect((await call('GET', '/groups')).status).toBe(401);
});

describe('the group’s name', () => {
  it('is changed by an admin, once: the second, who saw the old one, is told', async () => {
    const f = await family();
    expect((await read(await rename(f, 'ראשון', NAME, f.admin), readGroupView)).name).toBe('ראשון');
    expect(await refusal(await rename(f, 'שני', NAME))).toEqual([409, 'changed']);
    expect((await view(f)).name).toBe('ראשון');
    expect((await read(await rename(f, 'שני', 'ראשון'), readGroupView)).name).toBe('שני');
    expect(rows("SELECT id FROM audit WHERE action = 'group.name'")).toHaveLength(2);
  });
});

describe('the group’s end and its log', () => {
  it('goes whole once its name is typed, and not otherwise', async () => {
    const f = await family();
    const end = (confirm: string) => as(f.owner, 'DELETE', `/groups/${f.id}`, { confirm });
    expect(await refusal(await end('אחר'))).toEqual([400, 'confirm-wrong']);
    expect((await end(` ${NAME} `)).status).toBe(204);
    expect(['groups', 'members', 'audit'].map(count)).toEqual([0, 0, 0]);
    expect(count('users')).toBe(4);
  });

  it('says who did what by ids, and never a nickname or a secret', async () => {
    const f = await family();
    await as(f.admin, 'DELETE', memberPath(f, f.one));
    const log = await read(await as(f.admin, 'GET', `/groups/${f.id}/audit`), readAudit);
    expect(log[0]).toMatchObject({
      action: 'member.remove',
      actor: f.admin.id,
      subject: f.one.id,
    });
    expect(log.map((line) => line.action).sort()).toEqual([
      'group.create',
      'member.join',
      'member.join',
      'member.join',
      'member.remove',
      'role.admin',
    ]);
    const kept = JSON.stringify(rows('SELECT * FROM audit'));
    for (const word of [f.invite, NAME, f.one.nickname, f.one.user])
      expect(kept).not.toContain(word);
  });

  it(`keeps the last ${GROUP_LIMITS.logLines} lines, for ${GROUP_LIMITS.logDays} days`, async () => {
    const f = await family();
    const add = env.DB.raw.prepare(
      "INSERT INTO audit (group_id, at, action) VALUES (?, ?, 'group.name')",
    );
    for (let k = 0; k < GROUP_LIMITS.logLines; k++) add.run(f.id, Date.now());
    await read(await rename(f, 'x', NAME), readGroupView);
    expect(count('audit')).toBe(GROUP_LIMITS.logLines);
    await cleanUp(env, Date.now() + (GROUP_LIMITS.logDays + 1) * DAY);
    expect(count('audit')).toBe(0);
  });
});

it('writes are limited by account', async () => {
  const f = await family();
  const before = 1; // The role given in `family`, on top of the opening.
  for (let k = before + 1; k < PER_MINUTE.WRITE_LIMITER; k++)
    expect((await rename(f, '', NAME)).status).toBe(400);
  expect((await rename(f, '', NAME)).status).toBe(429);
  expect((await rename(f, '', NAME, f.admin)).status).toBe(400);
  // Reading goes on.
  expect((await view(f)).name).toBe(NAME);
  expect((await joinAs(f.owner, f, 'x')).status).toBe(200);
});
