import { describe, expect, it } from 'vitest';
import { PER_MINUTE } from '../../shared/limits';
import { parseAdminOverview } from '../../shared/admin';
import { admin, call, env } from './client';

const kept = () =>
  env.DB.raw
    .prepare('SELECT path, kind, count FROM server_errors')
    .all()
    .map((row) => ({ ...row }));

describe("a failure of the server's own", () => {
  it('is counted by the address the code has and the kind of error, and nothing sent', async () => {
    const token = await admin();
    env.DB.raw.exec('ALTER TABLE errors RENAME TO gone');
    for (const path of ['/admin/errors/12345', '/admin/errors/12345?who=dana@example.com'])
      expect((await call('DELETE', path, { token })).status).toBe(500);
    expect(kept()).toEqual([{ path: 'DELETE /admin/errors/:id', kind: 'Error', count: 2 }]);
    const all = JSON.stringify(env.DB.raw.prepare('SELECT * FROM server_errors').all());
    expect(all).not.toMatch(/12345|dana|who/);
  });

  it('is not what a caller did wrong', async () => {
    await call('GET', '/me');
    await call('GET', '/no-such-address');
    await call('POST', '/errors', { body: '{' });
    expect(kept()).toEqual([]);
  });

  it("is read on the admin's page", async () => {
    const token = await admin();
    env.DB.raw.exec("INSERT INTO server_errors VALUES ('GET /me', 'TypeError', 3, 5, 9)");
    const answer = await call('GET', '/admin', { token });
    expect(parseAdminOverview(await answer.json())?.failures).toEqual([
      { path: 'GET /me', kind: 'TypeError', count: 3, lastAt: 9 },
    ]);
  });
});

it('a request refused for passing a limit is counted, by the day alone', async () => {
  const token = 'x'.repeat(43);
  for (let i = 0; i < PER_MINUTE.SIGN_IN_LIMITER + 2; i++)
    await call('POST', '/auth/session', { body: {}, token });
  const rows = env.DB.raw.prepare('SELECT * FROM refusals').all();
  expect(rows.map((row) => ({ ...row }))).toEqual([
    { day: new Date().toISOString().slice(0, 10), count: 2 },
  ]);
});
