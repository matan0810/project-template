import { expect, it, vi } from 'vitest';
import { call, env } from './client';

const site = () => call('GET', '/site', { from: '203.0.113.7' });

it('hands Cloudflare a keyed hash, never an address', async () => {
  const limit = vi.fn(async () => ({ success: true }));
  env.READ_LIMITER = { limit };
  await site();
  expect(limit.mock.calls).toEqual([[{ key: expect.stringMatching(/^[0-9a-f]{64}$/) }]]);
});

it('counts a refusal, by the day alone, and keeps nothing else', async () => {
  env.READ_LIMITER = { limit: async () => ({ success: false }) };
  expect((await site()).status).toBe(429);
  expect({ ...env.DB.raw.prepare('SELECT count FROM refusals').get() }).toEqual({ count: 1 });
  expect(env.DB.raw.prepare('SELECT * FROM counters').all()).toEqual([]);
});

it('lets the request through when a limiter fails or does not answer', async () => {
  env.READ_LIMITER = { limit: () => Promise.reject(new Error('down')) };
  expect((await site()).status).toBe(200);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  env.READ_LIMITER = { limit: () => new Promise(() => undefined) };
  const waiting = site();
  await vi.waitFor(async () => {
    expect(vi.getTimerCount()).toBe(1);
  });
  await vi.runAllTimersAsync();
  expect((await waiting).status).toBe(200);
  vi.useRealTimers();
});
