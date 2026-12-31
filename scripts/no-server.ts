/**
 * Takes the server out of a project that has none, once, in its first session:
 *
 *   npm run no-server
 *
 * Deletes everything that exists only for a server, and the pieces between `server:start` and
 * `server:end` marks in the files that stay. A site with a server and no groups runs
 * `npm run no-groups` instead (no-groups.ts). Afterwards `npm install`, `npm run format` and the
 * checks; the documents are Claude's to trim (README.md, "Starting a project").
 */
import { globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { hostingOf, objectIn, project, readJson } from './project.ts';

/** What only a server needs. */
export const SERVER_ONLY = [
  'worker',
  'shared',
  'src/server',
  // groups:start
  'src/i18n/groups.ts',
  // groups:end
  'src/i18n/privacy.ts',
  'src/i18n/privacy.test.ts',
  'tests/e2e/server.mjs',
  'tests/e2e/people.mjs',
  'tests/e2e/steps/account.mjs',
  'tests/e2e/steps/admin.mjs',
  'tests/e2e/steps/dropped.mjs',
  'tests/e2e/steps/privacy.mjs',
  // groups:start
  'tests/e2e/steps/groups.mjs',
  'tests/worker',
  // groups:end
  'tests/e2e/steps/shipped.mjs',
  'scripts/ensure-d1.ts',
  'scripts/watch.ts',
  'scripts/usage.ts',
  'scripts/failures.ts',
  'scripts/daily.test.ts',
  'scripts/no-server.ts',
  // groups:start
  'scripts/no-groups.ts',
  // groups:end
  'scripts/no-server.test.ts',
  '.github/workflows/deploy-worker.yml',
  '.github/workflows/daily.yml',
  'SERVER.md',
];

/** The files that may hold marked pieces. */
export const markedFiles = (): string[] =>
  globSync(['*.ts', '{src,scripts,tests}/**/*.{ts,tsx,mjs}', '.github/workflows/*.yml']).filter(
    (file) => !SERVER_ONLY.some((path) => file === path || file.startsWith(`${path}/`)),
  );

/** A file's text without its pieces marked `part`; throws when a mark has no pair. */
export function without(part: 'server' | 'groups', text: string): string {
  const marks = new RegExp(`^\\s*(?://|#|\\{/\\*) ${part}:(start|end)(?: \\*/\\})?$`);
  let inside = false;
  const kept: string[] = [];
  for (const line of text.split('\n')) {
    const mark = marks.exec(line)?.[1];
    if (mark) {
      if (inside === (mark === 'start')) throw new Error(`${part}:${mark} has no pair`);
      inside = mark === 'start';
    } else if (!inside) kept.push(line);
  }
  if (inside) throw new Error(`${part}:start has no pair`);
  return kept.join('\n');
}

function main() {
  for (const file of markedFiles()) {
    const text = readFileSync(file, 'utf8');
    const kept = without('server', text);
    if (kept !== text) writeFileSync(file, kept);
  }
  const pkg = readJson('package.json');
  const scripts = objectIn(pkg.scripts, 'package.json, scripts');
  const devDependencies = objectIn(pkg.devDependencies, 'package.json, devDependencies');
  delete pkg.api;
  delete pkg.privacy;
  delete scripts['worker:build'];
  delete scripts['worker:test'];
  delete scripts['no-server'];
  delete scripts['no-groups'];
  // A site that Cloudflare serves is still deployed with it.
  if (hostingOf(project().homepage) === 'pages') {
    delete devDependencies.wrangler;
    delete pkg.overrides;
  }
  const next = { ...pkg, scripts, devDependencies };
  writeFileSync('package.json', `${JSON.stringify(next, null, 2)}\n`);
  for (const path of SERVER_ONLY) rmSync(path, { recursive: true });
  console.log('The server is out. Now: npm install, npm run format, npm run check.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
