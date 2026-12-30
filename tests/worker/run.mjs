// The Worker on Cloudflare's own engine (workerd), with a local D1: a group from its opening to
// its clean-up. The unit tests check the rules on Node's SQLite; this checks what only the real
// engine can: the migrations and the queries as D1 runs them, the words of its errors, which
// worker/src/groups/change.ts reads, and the rate limiters. Nothing here reaches Cloudflare.
//
//   npm run worker:test

import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const PEPPER = 'local-pepper-0123456789abcdef0123456789';
const PEOPLE = ['opener', 'second', 'third'];
const NINE_YEARS = 9 * 365 * 24 * 60 * 60 * 1000;

const dir = await mkdtemp(join(tmpdir(), 'worker-'));
const wrangler = (...args) =>
  spawn(
    'node_modules/.bin/wrangler',
    [...args, '--config', 'worker/wrangler.jsonc', '--persist-to', dir],
    {
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true,
    },
  );
const output = (child) => {
  let text = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (part) => (text += part));
  return () => text;
};
async function finish(...args) {
  const child = wrangler(...args);
  const said = output(child);
  const code = await new Promise((done) => child.on('close', done));
  if (code !== 0) throw new Error(`wrangler ${args.join(' ')}\n${said()}`);
}
const freePort = () =>
  new Promise((done) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

const keyed = (text) => createHmac('sha256', PEPPER).update(text).digest('hex');
const tokenOf = (name) => `token-of-${name}`.padEnd(24, '-');

/** The accounts, signed in, as finished sign-ins leave them. */
async function seed() {
  const now = Date.now();
  const file = join(dir, 'seed.sql');
  const rows = PEOPLE.map((name) => {
    const user = keyed(`google:${name}`);
    return `INSERT INTO users VALUES ('${user}', ${now}, ${now});
INSERT INTO sessions VALUES ('${keyed(tokenOf(name))}', '${user}', ${now}, ${now + 3_600_000});`;
  });
  await writeFile(file, rows.join('\n'));
  await finish('d1', 'execute', 'DB', '--local', '--file', file);
}

let base = '';
async function call(name, method, path, body, invite) {
  const answer = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenOf(name)}`,
      ...(invite ? { 'X-Invite': invite } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const text = await answer.text();
  return { status: answer.status, body: text && JSON.parse(text) };
}
let passed = 0;
function check(what, answer, status, error) {
  if (answer.status !== status || (error && answer.body.error !== error))
    throw new Error(`${what}: ${answer.status} ${JSON.stringify(answer.body)}`);
  passed++;
  console.log(`  ok  ${what}`);
  return answer.body;
}

async function group() {
  const [opener, second, third] = PEOPLE;
  const names = { name: 'A trip', nickname: 'Opener' };
  const { invite, group } = check('opened', await call(opener, 'POST', '/groups', names), 201);
  const at = `/groups/${group.id}`;
  const join = (who, nickname) =>
    call(who, 'POST', `${at}/members`, { nickname, claim: false }, invite);
  const { me } = check('joined', await join(second, 'Second'), 201);
  check('a nickname is given once', await join(third, 'second'), 409, 'name-taken');
  check('joined by another nickname', await join(third, 'Third'), 201);
  const role = { admin: true };
  check('an admin', await call(opener, 'POST', `${at}/members/${me}/role`, role), 200);

  const link = check('the invitation opens again', await call(second, 'GET', `${at}/link`), 200);
  if (link.invite !== invite) throw new Error('Another invitation');
  const rename = (name) => call(second, 'POST', `${at}/name`, { name, from: 'A trip' });
  check('renamed', await rename('Trip 2'), 200);
  check('renamed on an old name', await rename('Trip 3'), 409, 'changed');
  check('its owner stays', await call(opener, 'DELETE', '/me'), 409, 'owner-stays');
  check('left', await call(third, 'DELETE', `${at}/members/me`), 204);
  return { at, second, me };
}

/** The schedule, as Cloudflare would run it, once the opener's account was idle for too long. */
async function cleanUp({ at, second, me }) {
  const users = keyed(`google:${PEOPLE[0]}`);
  const past = Date.now() - NINE_YEARS;
  await finish(
    'd1',
    'execute',
    'DB',
    '--local',
    '--command',
    `UPDATE users SET last_seen_at = ${past} WHERE id = '${users}'; UPDATE members SET removed_at = ${past} WHERE removed_at IS NOT NULL`,
  );
  const run = await fetch(`${base}/cdn-cgi/handler/scheduled`);
  if (!run.ok) throw new Error(`The schedule failed: ${run.status}`);
  const { members } = check('the group passed on', await call(second, 'GET', at), 200);
  if (members.length !== 1 || members[0].id !== me || members[0].role !== 'owner')
    throw new Error(`Passed on wrong: ${JSON.stringify(members)}`);
  const log = check('its log says so', await call(second, 'GET', `${at}/audit`), 200);
  if (log[0].action !== 'owner.change') throw new Error(JSON.stringify(log[0]));
}

async function limits() {
  for (let k = 0; k < 40; k++) {
    const { status } = await call(PEOPLE[1], 'GET', '/groups/x/invite');
    if (status === 429) return check('a flood is refused', { status }, 429);
  }
  throw new Error('No limit on invitations');
}

let server;
let said = () => '';
let failed = false;
try {
  await finish('d1', 'migrations', 'apply', 'DB', '--local');
  await seed();
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  server = wrangler('dev', '--local', '--port', `${port}`, '--var', `ACCOUNT_PEPPER:${PEPPER}`);
  said = output(server);
  const end = Date.now() + 60_000;
  const answers = () =>
    fetch(`${base}/health`).then(
      (r) => r.ok,
      () => false,
    );
  while (!(await answers())) {
    if (Date.now() > end) throw new Error('The Worker did not start');
    await sleep(200);
  }
  await cleanUp(await group());
  await limits();
  console.log(`${passed} passed`);
} catch (error) {
  failed = true;
  console.error(`FAIL ${error.message}\n${said().slice(-3000)}`);
} finally {
  // wrangler runs the engine as a child: the whole group goes.
  if (server?.pid) process.kill(-server.pid, 'SIGTERM');
  await sleep(300);
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(failed ? 1 : 0);
