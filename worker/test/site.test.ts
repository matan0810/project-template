import { describe, expect, it } from 'vitest';
import { cleanLine, LOG_KEEP_DAYS, LOG_KEEP_LINES, parseAdminOverview } from '../../shared/admin';
import { PER_MINUTE } from '../../shared/limits';
import { cleanUp } from '../src/cleanup';
import entry from '../src/index';
import { account, admin, call, env } from './client';

const DAY = 24 * 60 * 60 * 1000;
const HELLO = { he: 'האתר יעודכן הערב', en: 'The site is updated tonight' };

const seen = async () => (await call('GET', '/site')).json();
const overview = async (token: string) =>
  parseAdminOverview(await (await call('GET', '/admin', { token })).json());
const count = (table: string) =>
  Number(env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n);

describe('the message to everyone', () => {
  it('is there for anyone, until its time or until it is taken down', async () => {
    const token = await admin();
    expect(await seen()).toEqual({ message: null });
    const said = await call('POST', '/admin/message', { token, body: { ...HELLO, days: 3 } });
    const until = parseAdminOverview(await said.json())?.message?.until ?? 0;
    expect(Math.abs(until - Date.now() - 3 * DAY)).toBeLessThan(5000);
    expect(await seen()).toEqual({ message: HELLO });

    env.DB.raw.prepare('UPDATE site_state SET until = ?').run(Date.now() - 1);
    expect(await seen()).toEqual({ message: null });
    await cleanUp(env);
    expect(count('site_state')).toBe(0);

    await call('POST', '/admin/message', { token, body: { he: 'שלום', en: null, days: 1 } });
    expect(await seen()).toEqual({ message: { he: 'שלום', en: null } });
    await call('DELETE', '/admin/message', { token });
    await call('DELETE', '/admin/message', { token });
    expect(await seen()).toEqual({ message: null });
    const acts = (await overview(token))?.log.map(({ act }) => act);
    expect(acts).toEqual(['message-down', 'message', 'message']);
  });

  it.each<[string, unknown]>([
    ['nothing', { ...HELLO, he: '', days: 1 }],
    ['spaces around it', { ...HELLO, he: ' x', days: 1 }],
    ['too long a line', { ...HELLO, en: 'x'.repeat(121), days: 1 }],
    ['a mark that turns text around', { ...HELLO, he: 'abc\u202edef', days: 1 }],
    ['a time not of the list', { ...HELLO, days: 365 }],
    ['an unknown field', { ...HELLO, days: 1, url: 'https://evil.test' }],
  ])('is refused with %s', async (_, body) => {
    expect((await call('POST', '/admin/message', { token: await admin(), body })).status).toBe(400);
    expect(count('site_state') + count('admin_log')).toBe(0);
  });

  it('is cleaned on the device the way the server wants it', () => {
    expect(cleanLine('  a \n b\u202e ')).toBe('a b');
  });

  it(`is asked for ${PER_MINUTE.READ_LIMITER} times a minute and no more`, async () => {
    for (let i = 0; i < PER_MINUTE.READ_LIMITER; i++)
      expect((await call('GET', '/site')).status).toBe(200);
    expect((await call('GET', '/site')).status).toBe(429);
    expect((await call('GET', '/site', { from: '10.0.0.2' })).status).toBe(200);
    expect(count('counters')).toBe(0);
  });
});

describe('the numbers and the health', () => {
  it('are totals, and what runs', async () => {
    const token = await admin();
    await account('another');
    expect(await overview(token)).toEqual({
      message: null,
      stopped: [],
      accounts: 2,
      // groups:start
      groups: 0,
      // groups:end
      uses: [],
      version: null,
      deployedAt: null,
      bytes: null,
      errors: [],
      reports: [],
      failures: [],
      log: [],
    });
    env.VERSION = '1.2.3';
    env.DEPLOYED_AT = '1800000000000';
    expect(await overview(token)).toMatchObject({
      version: '1.2.3',
      deployedAt: 1_800_000_000_000,
    });
  });

  it('count a clean-up that failed too', async () => {
    env.DB.raw.exec('ALTER TABLE uses RENAME TO gone');
    await expect(entry.scheduled(null, env)).rejects.toThrow();
    const kept = env.DB.raw.prepare('SELECT path, count FROM server_errors').get();
    expect({ ...kept }).toEqual({ path: 'schedule', count: 1 });
  });
});

describe("the admins' log", () => {
  it('says what and when: never the words, nor whose account did it', async () => {
    const token = await admin();
    await call('POST', '/admin/message', { token, body: { ...HELLO, days: 1 } });
    const line = { id: 1, at: expect.any(Number), act: 'message' };
    expect((await overview(token))?.log).toEqual([line]);
    const kept = env.DB.raw.prepare('SELECT * FROM admin_log').all();
    expect(kept.map((row) => ({ ...row }))).toEqual([line]);
  });

  it('is kept for a year, and a thousand lines of it', async () => {
    const add = env.DB.raw.prepare('INSERT INTO admin_log (at, act) VALUES (?, ?)');
    const now = Date.now();
    add.run(now - LOG_KEEP_DAYS * DAY - 1, 'stop');
    add.run(now - LOG_KEEP_DAYS * DAY + 60_000, 'resume');
    await cleanUp(env, now);
    expect(count('admin_log')).toBe(1);
    for (let i = 0; i < LOG_KEEP_LINES + 5; i++) add.run(now, 'message');
    await cleanUp(env, now);
    expect(count('admin_log')).toBe(LOG_KEEP_LINES);
  });
});
