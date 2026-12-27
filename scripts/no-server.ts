/**
 * Takes the server out of a project that has none, once, in its first session:
 *
 *   npm run no-server
 *
 * Deletes everything that exists only for a server, and the pieces between `server:start` and
 * `server:end` marks in the files that stay. Afterwards `npm install`, `npm run format` and the
 * checks; the documents are Claude's to trim (README.md, "Starting a project").
 */
import { globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** What only a server needs. */
export const SERVER_ONLY = [
  'worker',
  'shared',
  'src/server',
  'src/i18n/privacy.ts',
  'src/i18n/privacy.test.ts',
  'tests/e2e/server.mjs',
  'tests/e2e/people.mjs',
  'tests/e2e/steps/account.mjs',
  'tests/e2e/steps/admin.mjs',
  'tests/e2e/steps/dropped.mjs',
  'tests/e2e/steps/shipped.mjs',
  'scripts/ensure-d1.ts',
  'scripts/watch.ts',
  'scripts/usage.ts',
  'scripts/failures.ts',
  'scripts/daily.test.ts',
  'scripts/no-server.ts',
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

/** A file's text without its marked pieces; throws when a mark has no pair. */
export function withoutServer(text: string): string {
  let inside = false;
  const kept = text.split('\n').filter((line) => {
    const mark = /^\s*(?:\/\/|#|\{\/\*) server:(start|end)(?: \*\/\})?$/.exec(line)?.[1];
    if (!mark) return !inside;
    if (inside === (mark === 'start')) throw new Error(`server:${mark} has no pair`);
    inside = mark === 'start';
    return false;
  });
  if (inside) throw new Error('server:start has no pair');
  return kept.join('\n');
}

function main() {
  for (const file of markedFiles()) {
    const text = readFileSync(file, 'utf8');
    const kept = withoutServer(text);
    if (kept !== text) writeFileSync(file, kept);
  }
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  delete pkg.api;
  delete pkg.scripts['worker:build'];
  delete pkg.scripts['no-server'];
  delete pkg.devDependencies.wrangler;
  writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
  for (const path of SERVER_ONLY) rmSync(path, { recursive: true });
  console.log('The server is out. Now: npm install, npm run format, npm run check.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
