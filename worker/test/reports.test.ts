import { describe, expect, it, vi } from 'vitest';
import { parseAdminOverview } from '../../shared/admin';
import { REPORT_KEEP_DAYS, REPORT_MAX, REPORTS_PER_DAY } from '../../shared/reports';
import { cleanUp } from '../src/cleanup';
import { account, admin, call, env } from './client';

const REPORT = { words: 'הכפתור לא עובד', screen: 'settings', version: '1.2.3' };
const send = (token?: string, body: unknown = REPORT) => call('POST', '/reports', { token, body });
const kept = () =>
  env.DB.raw
    .prepare('SELECT * FROM reports')
    .all()
    .map((row) => ({ ...row }));

describe('a report of a problem', () => {
  it('is kept with nothing of whose it is, and the day alone', async () => {
    const { token } = await account();
    expect((await send(token)).status).toBe(201);
    const today = new Date().toISOString().slice(0, 10);
    expect(kept()).toEqual([{ id: 1, day: today, ...REPORT }]);
  });

  it('cannot be matched to an account by the count of its day', async () => {
    const { user, token } = await account();
    await send(token);
    const [mine] = env.DB.raw.prepare("SELECT * FROM counters WHERE key LIKE 'report:%'").all();
    expect(mine?.key).not.toContain(user);
    // The day's end, the same for everyone: not a day after this report.
    expect(Number(mine?.until) % (24 * 60 * 60 * 1000)).toBe(0);
  });

  it('is only for someone signed in, and holds no more than it should', async () => {
    expect((await send()).status).toBe(401);
    const { token } = await account();
    for (const bad of [
      { ...REPORT, words: '' },
      { ...REPORT, words: 'x'.repeat(REPORT_MAX + 1) },
      { ...REPORT, words: ' a  b ' },
      { ...REPORT, screen: 'group/abc?x' },
      { ...REPORT, version: 'one' },
      { ...REPORT, name: 'דנה' },
      null,
    ])
      expect((await send(token, bad)).status).toBe(400);
    expect(kept()).toEqual([]);
  });

  it(`is sent up to ${REPORTS_PER_DAY} times a day by one account, and again the next day`, async () => {
    const { token } = await account();
    for (let i = 0; i < REPORTS_PER_DAY; i++) expect((await send(token)).status).toBe(201);
    expect((await send(token)).status).toBe(429);
    expect((await send((await account('another')).token)).status).toBe(201);
    env.DB.raw.exec('UPDATE counters SET until = 1');
    expect((await send(token)).status).toBe(201);
  });

  it('stays when its account is deleted, and nothing tells that the account sent one', async () => {
    const { token } = await account();
    await send(token);
    expect((await call('DELETE', '/me', { token })).status).toBe(204);
    expect(kept()).toHaveLength(1);
    const counters = env.DB.raw.prepare('SELECT key FROM counters').all();
    expect(counters.map(({ key }) => key)).toEqual(['reports']);
  });

  it(`is deleted within ${REPORT_KEEP_DAYS} days`, async () => {
    const sent = Date.UTC(2026, 11, 1, 0, 0, 1);
    vi.useFakeTimers({ now: sent, toFake: ['Date'] });
    await send((await account()).token);
    vi.useRealTimers();
    const later = (days: number) => sent + days * 24 * 60 * 60 * 1000;
    await cleanUp(env, later(REPORT_KEEP_DAYS - 1));
    expect(kept()).toHaveLength(1);
    await cleanUp(env, later(REPORT_KEEP_DAYS));
    expect(kept()).toEqual([]);
  });

  it('is read by the admin, and gone once handled, with a line in the log', async () => {
    await send((await account()).token);
    const token = await admin();
    const page = async (method = 'GET', path = '/admin') =>
      parseAdminOverview(await (await call(method, path, { token })).json());
    expect((await page())?.reports).toMatchObject([REPORT]);
    const after = await page('DELETE', '/admin/reports/1');
    expect(after?.reports).toEqual([]);
    expect(after?.log).toMatchObject([{ act: 'report-done' }]);
    expect((await page('DELETE', '/admin/reports/1'))?.log).toHaveLength(1);
  });
});
