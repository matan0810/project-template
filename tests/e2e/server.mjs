// The real Worker (worker/src) on this machine, with its database in memory, and a stand-in
// for Google that signs in whoever the test names. Every sign-in goes through the real flow.

import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview, runnerImport } from 'vite';

const load = async (path) => (await runnerImport(path)).module;

export async function startServer() {
  const { handle } = await load('./worker/src/app.ts');
  const { localEnv, googleIdToken } = await load('./worker/test/local.ts');
  const { accountCode } = await load('./shared/account.ts');
  const { hmac } = await load('./shared/hash.ts');
  const env = localEnv();
  env.ADMIN_USERS = accountCode(await hmac(env.ACCOUNT_PEPPER, 'google:owner'));

  // Google's token address: the code says who signs in and the nonce to repeat.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url) !== 'https://oauth2.googleapis.com/token') return realFetch(url, init);
    const { sub, nonce } = JSON.parse(new URLSearchParams(String(init.body)).get('code'));
    return Response.json({ id_token: googleIdToken(env.GOOGLE_CLIENT_ID, { sub, nonce }) });
  };
  // One line per request is for Cloudflare's log, not for the test's.
  const log = console.log;
  const quiet = async (run) => {
    console.log = (...args) =>
      /^(GET|POST|DELETE|OPTIONS)$/.test(args[0]) ? undefined : log(...args);
    return run();
  };

  const http = createServer((request, response) => {
    void (async () => {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const answer = await quiet(() =>
        handle(
          new Request(`http://${request.headers.host}${request.url}`, {
            method: request.method,
            headers: Object.entries(request.headers).map(([k, v]) => [k, String(v)]),
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          }),
          env,
        ),
      );
      const headers = Object.fromEntries(answer.headers);
      // Google's own page is skipped: whoever the browser's `x-person` names agrees at once.
      if (headers.location?.startsWith('https://accounts.google.com/')) {
        const asked = new URL(headers.location).searchParams;
        const person = request.headers['x-person'] ?? 'person';
        const back = new URL(asked.get('redirect_uri'));
        back.searchParams.set('state', asked.get('state'));
        if (person === 'cancels') back.searchParams.set('error', 'access_denied');
        else
          back.searchParams.set('code', JSON.stringify({ sub: person, nonce: asked.get('nonce') }));
        headers.location = String(back);
      }
      response.writeHead(answer.status, headers);
      response.end(Buffer.from(await answer.arrayBuffer()));
    })();
  });
  await new Promise((resolve) => http.listen(0, 'localhost', resolve));

  const siteAt = async (privacy) => {
    const outDir = await mkdtemp(join(tmpdir(), 'e2e-site-'));
    process.env.API_URL = `http://localhost:${http.address().port}`;
    if (privacy) process.env.PRIVACY = privacy;
    await build({ build: { outDir, emptyOutDir: true }, logLevel: 'error' });
    delete process.env.API_URL;
    delete process.env.PRIVACY;
    return outDir;
  };
  const outDir = await siteAt();

  return {
    outDir,
    /** The address the built site is served at, which the Worker sends people back to. */
    serves(url) {
      env.SITE_URL = url;
      env.ALLOWED_ORIGINS = new URL(url).origin;
    },
    /** The site served once more, leading to the privacy page named: 'shared' or 'own'. */
    async siteWith(privacy) {
      const outDir = await siteAt(privacy);
      const server = await preview({
        preview: { port: 0 },
        build: { outDir },
        logLevel: 'silent',
      });
      const url = server.resolvedUrls.local[0];
      env.ALLOWED_ORIGINS += `,${new URL(url).origin}`;
      return {
        url,
        async close() {
          await new Promise((resolve) => server.httpServer.close(resolve));
          await rm(outDir, { recursive: true });
        },
      };
    },
    /** The id the server keeps for whoever Google names so. */
    userOf: (person) => hmac(env.ACCOUNT_PEPPER, `google:${person}`),
    count: (query) => Number(env.DB.raw.prepare(query).get().n),
    run: (query) => env.DB.raw.exec(query),
    /** Waits until a count in the database is `n`: the site tells the server in its own time. */
    async until(query, n) {
      const end = Date.now() + 10_000;
      while (this.count(query) !== n) {
        if (Date.now() > end) throw new Error(`${query}: ${this.count(query)}, not ${n}`);
        await new Promise((done) => setTimeout(done, 50));
      }
    },
    async close() {
      globalThis.fetch = realFetch;
      console.log = log;
      await new Promise((resolve) => http.close(resolve));
      await rm(outDir, { recursive: true });
    },
  };
}
