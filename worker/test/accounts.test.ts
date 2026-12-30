import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIMITER_SECONDS, PER_MINUTE } from '../../shared/limits';
import { accountCode, SIGN_IN_CODE } from '../../shared/account';
import { hmac, sha256 } from '../../shared/hash';
import { CODE_MS } from '../src/session';
import { account, call, env } from './client';
import { googleIdToken } from './local';

const count = (table: string): number =>
  Number(env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()?.n);

/** Google's token address, answering with an ID token of these claims. */
function google(claims: Record<string, unknown> = {}, status = 200) {
  const send = vi.fn<typeof fetch>(
    async () =>
      new Response(JSON.stringify({ id_token: googleIdToken(env.GOOGLE_CLIENT_ID, claims) }), {
        status,
      }),
  );
  vi.stubGlobal('fetch', send);
  return send;
}
afterEach(() => vi.unstubAllGlobals());

const siteParams = (answer: Response) => {
  const to = answer.headers.get('Location') ?? '';
  expect(to.startsWith(`${env.SITE_URL}#/signed-in`)).toBe(true);
  return new URLSearchParams(to.split('?')[1] ?? '');
};

/** What the browser that signs in keeps, and the hash it starts with. */
const SECRET = 'a1'.repeat(32);
const start = async (back = '/') =>
  call('GET', `/auth/google?${new URLSearchParams({ back, device: await sha256(SECRET) })}`);

/** A whole sign-in, as the browser makes it: to Google and back. Returns the site's params. */
async function signIn(claims: Record<string, unknown> = {}, back = '/settings') {
  const started = await start(back);
  expect(started.status).toBe(302);
  const to = new URL(started.headers.get('Location') ?? '');
  const send = google({ nonce: to.searchParams.get('nonce'), ...claims });
  const state = to.searchParams.get('state') ?? '';
  const answer = await call('GET', `/auth/google/callback?code=abc&state=${state}`);
  expect(answer.status).toBe(302);
  return { params: siteParams(answer), code: codeOf(answer), to, send };
}

/** The one-time code in the address a sign-in lands on, if it gave one. */
const codeOf = (answer: Response): string =>
  /#\/signed-in\/([^?]+)$/.exec(answer.headers.get('Location') ?? '')?.[1] ?? '';

const trade = (code: unknown, secret: unknown = SECRET) =>
  call('POST', '/auth/session', { body: { code, secret } });

/** A whole sign-in and the session it opens. */
async function session(claims: Record<string, unknown> = {}, back?: string) {
  const { code } = await signIn(claims, back);
  const answer = await trade(code);
  expect(answer.status).toBe(200);
  return (await answer.json()) as { token: string; name: string; back: string };
}

describe('signing in with Google', () => {
  it('sends the person to Google with PKCE, asking only for a name', async () => {
    const { to } = await signIn();
    expect(to.origin + to.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(to.searchParams.get('scope')).toBe('openid profile');
    expect(to.searchParams.get('code_challenge_method')).toBe('S256');
    expect(to.searchParams.get('redirect_uri')).toBe('https://api.test/auth/google/callback');
  });

  it('comes back with a code alone, which opens the session, and keeps no name or email', async () => {
    const { params, code, send } = await signIn();
    expect(code).toMatch(SIGN_IN_CODE);
    expect([...params.keys()]).toEqual([]);
    const kept = JSON.stringify(env.DB.raw.prepare('SELECT * FROM sign_in_codes').all());
    expect(kept).not.toMatch(/דנה|dana|1234567890/);
    expect(kept).not.toContain(code.split('.')[0]);
    const opened = (await (await trade(code)).json()) as { token: string };
    expect(opened).toEqual({
      token: expect.stringMatching(/^[\w-]{40,}$/),
      name: 'דנה',
      back: '/settings',
    });
    const sent = String(send.mock.calls[0]?.[1]?.body);
    expect(sent).toContain('code_verifier=');
    expect(sent).toContain('client_secret=secret');
    const stored = JSON.stringify([
      env.DB.raw.prepare('SELECT * FROM users').all(),
      env.DB.raw.prepare('SELECT * FROM sessions').all(),
    ]);
    expect(stored).not.toMatch(/דנה|dana|1234567890/);
    expect(stored).not.toContain(opened.token);
  });

  it('takes a code once, within two minutes, and never one it did not give', async () => {
    const { code } = await signIn();
    expect((await trade(code)).status).toBe(200);
    expect((await trade(code)).status).toBe(401);
    const { code: late } = await signIn();
    env.DB.raw.prepare('UPDATE sign_in_codes SET created_at = ?').run(Date.now() - CODE_MS - 1);
    expect((await trade(late)).status).toBe(401);
    expect((await trade(`${'x'.repeat(43)}.${'y'.repeat(30)}`)).status).toBe(401);
    for (const bad of [undefined, 7, '', 'short', `${late}!`])
      expect((await trade(bad)).status).toBe(400);
    expect(count('sessions')).toBe(1);
  });

  it('opens a session only in the browser that began the sign-in', async () => {
    const { code } = await signIn();
    expect((await trade(code, 'b2'.repeat(32))).status).toBe(401);
    expect((await trade(code, undefined)).status).toBe(200);
    for (const bad of [null, '', 'short']) expect((await trade(code, bad)).status).toBe(400);
    const started = await call('GET', '/auth/google?back=/');
    expect(siteParams(started).get('error')).toBe('expired');
    expect(count('sign_ins')).toBe(0);
  });

  it('shows no name when the name sealed in the code was changed', async () => {
    const [mine] = (await signIn()).code.split('.');
    const [, other] = (await signIn({ given_name: 'נועם' })).code.split('.');
    expect(await (await trade(`${mine}.${other}`)).json()).toMatchObject({ name: '' });
  });

  it('leads back to the site when Google does not answer', async () => {
    const started = await start('/settings');
    const state = new URL(started.headers.get('Location') ?? '').searchParams.get('state') ?? '';
    google().mockRejectedValue(new TypeError('no network'));
    const answer = await call('GET', `/auth/google/callback?code=abc&state=${state}`);
    expect(answer.status).toBe(302);
    expect(siteParams(answer).get('error')).toBe('failed');
  });

  it('refuses a request with anything more in it', async () => {
    const { code } = await signIn();
    const body = { code, secret: SECRET, admin: true };
    expect((await call('POST', '/auth/session', { body })).status).toBe(400);
    expect((await trade(code)).status).toBe(200);
  });

  it('refuses too many tries from one address', async () => {
    const code = `${'x'.repeat(43)}.${'y'.repeat(30)}`;
    for (let i = 0; i < PER_MINUTE.SIGN_IN_LIMITER; i++) await trade(code);
    const refused = await trade(code);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe(String(LIMITER_SECONDS));
    // Starting a sign-in is counted apart, and another address has a count of its own.
    expect((await call('GET', '/auth/google?back=/')).status).toBe(302);
    const body = { code, secret: SECRET };
    expect((await call('POST', '/auth/session', { body, from: '10.0.0.9' })).status).toBe(401);
  });

  it('gives the same account to the same Google id, and another to another', async () => {
    await signIn();
    await signIn();
    await signIn({ sub: '999' });
    expect(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 2 });
  });

  it('refuses a state it did not give, or one used already', async () => {
    const started = await start();
    const asked = new URL(started.headers.get('Location') ?? '').searchParams;
    const state = asked.get('state');
    google({ nonce: asked.get('nonce') });
    expect(
      siteParams(await call('GET', '/auth/google/callback?code=a&state=forged')).get('error'),
    ).toBe('expired');
    expect(codeOf(await call('GET', `/auth/google/callback?code=a&state=${state}`))).toMatch(
      SIGN_IN_CODE,
    );
    expect(
      siteParams(await call('GET', `/auth/google/callback?code=a&state=${state}`)).get('error'),
    ).toBe('expired');
  });

  it.each([
    ['another audience', { aud: 'someone-else' }],
    ['another issuer', { iss: 'https://evil.example' }],
    ['an expired token', { exp: 1 }],
    ['a token of another sign-in', { nonce: 'other' }],
    ['no id', { sub: '' }],
  ])('refuses %s', async (_name, claims) => {
    const { params, code } = await signIn(claims);
    expect(params.get('error')).toBe('failed');
    expect(code).toBe('');
  });

  it('goes back to the site when the person cancels at Google', async () => {
    const started = await start('/settings');
    const state = new URL(started.headers.get('Location') ?? '').searchParams.get('state');
    const params = siteParams(
      await call('GET', `/auth/google/callback?error=access_denied&state=${state}`),
    );
    expect(params.get('error')).toBe('cancelled');
    expect(params.get('back')).toBe('/settings');
  });

  it('lands only on a path of the site', async () => {
    expect((await session({}, '//evil.example')).back).toBe('/');
  });

  it('can be stopped, for all but the admins, and whoever is in stays in', async () => {
    const { user, token } = await account('google-admin');
    env.ADMIN_USERS = accountCode(user);
    const inside = await session();
    const pause = (paused: unknown) =>
      call('POST', '/admin/pause', { token, body: { what: 'sign-in', paused } });
    expect((await pause('yes')).status).toBe(400);
    await pause(true);
    await pause(true);
    const { params, code } = await signIn({ sub: 'another' });
    expect(params.get('error')).toBe('paused');
    expect(code).toBe('');
    expect(count('users'), 'no account was made').toBe(2);
    expect((await call('GET', '/me', { token: inside.token })).status).toBe(200);
    expect((await signIn({ sub: 'google-admin' })).code).toMatch(SIGN_IN_CODE);
    await pause(false);
    expect((await signIn({ sub: 'another' })).code).toMatch(SIGN_IN_CODE);
    const { log } = await (await call('GET', '/admin', { token })).json();
    expect(log.map((line: { act: string }) => line.act)).toEqual(['resume', 'stop']);
  });

  it('is off, and says so, without the secret key', async () => {
    const pepper = env.ACCOUNT_PEPPER;
    env.ACCOUNT_PEPPER = 'too-short';
    try {
      expect(siteParams(await start()).get('error')).toBe('unavailable');
      expect(count('sign_ins')).toBe(0);
    } finally {
      env.ACCOUNT_PEPPER = pepper;
    }
  });

  it('is off, and says so, until the Google client is set', async () => {
    const secret = env.GOOGLE_CLIENT_SECRET;
    env.GOOGLE_CLIENT_SECRET = '';
    try {
      expect(siteParams(await start()).get('error')).toBe('unavailable');
    } finally {
      env.GOOGLE_CLIENT_SECRET = secret;
    }
  });
});

describe('an account', () => {
  it('refuses every call without a valid session', async () => {
    for (const method of ['GET', 'DELETE']) {
      expect((await call(method, '/me')).status).toBe(401);
      expect((await call(method, '/me', { token: 'x'.repeat(43) })).status).toBe(401);
    }
    const { token } = await account();
    env.DB.raw.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1);
    expect((await call('GET', '/me', { token })).status).toBe(401);
  });

  it('signs out: the session reads nothing, and the account stays', async () => {
    const { token } = await session();
    expect((await call('DELETE', '/auth/session', { token })).status).toBe(204);
    expect((await call('GET', '/me', { token })).status).toBe(401);
    expect(count('users')).toBe(1);
  });

  it('is deleted with every session of it, and only it', async () => {
    const { token } = await session();
    const onPhone = await session();
    const other = await session({ sub: '999' });
    await signIn();
    expect((await call('DELETE', '/me', { token })).status).toBe(204);
    expect((await call('GET', '/me', { token: onPhone.token })).status).toBe(401);
    expect((await call('GET', '/me', { token: other.token })).status).toBe(200);
    expect([count('users'), count('sessions'), count('sign_in_codes')]).toEqual([1, 1, 0]);
  });

  it('leaves nothing behind: no table that refers to accounts has a row of theirs', async () => {
    const { user, token } = await account();
    const tables = env.DB.raw
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND sql LIKE '%REFERENCES users%'",
      )
      .all()
      .map((row) => String(row.name));
    // A row of theirs in each. A new table that refers to accounts gets one here.
    const rows: Record<string, () => unknown> = {
      sessions: () => undefined,
      sign_in_codes: () =>
        env.DB.raw
          .prepare('INSERT INTO sign_in_codes VALUES (?,?,?,?,?)')
          .run('c', user, '/', 'd', 1),
      // groups:start
      members: () => call('POST', '/groups', { token, body: { name: 'הטיול', nickname: 'דנה' } }),
      // groups:end
    };
    expect(Object.keys(rows).sort()).toEqual(tables.sort());
    for (const add of Object.values(rows)) await add();
    for (const table of tables) expect(count(table), table).toBe(1);
    expect((await call('DELETE', '/me', { token })).status).toBe(204);
    for (const table of tables) expect(count(table), table).toBe(0);
  });

  it('is marked as seen on every signed-in call', async () => {
    const { token } = await session();
    env.DB.raw.prepare('UPDATE users SET last_seen_at = 5').run();
    await call('GET', '/me', { token });
    const seen = env.DB.raw.prepare('SELECT last_seen_at AS at FROM users').get();
    expect(Number(seen?.at)).toBeGreaterThan(Date.now() - 60_000);
  });

  it('keeps the Google id and the token only as HMACs under the secret key', async () => {
    const { token } = await session();
    const pepper = env.ACCOUNT_PEPPER ?? '';
    const user = env.DB.raw.prepare('SELECT id FROM users').get();
    const row = env.DB.raw.prepare('SELECT token_hash AS hash FROM sessions').get();
    expect(user?.id).toBe(await hmac(pepper, 'google:1234567890'));
    expect(user?.id).not.toBe(await sha256('google:1234567890'));
    expect(row?.hash).toBe(await hmac(pepper, token));
  });
});
