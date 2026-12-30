/**
 * Takes the groups out of a project that has a server and no groups, once, in its first session:
 *
 *   npm run no-groups
 *
 * Deletes what exists only for groups, and the pieces between `groups:start` and `groups:end`
 * marks in the files that stay. Afterwards `npm run format` and the checks.
 */
import { globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { without } from './no-server.ts';
import { objectIn, readJson } from './project.ts';

export const GROUPS_ONLY = [
  'shared/groups',
  'worker/src/groups',
  'worker/test/groups',
  'worker/migrations/0005_groups.sql',
  'src/server/groups',
  'src/i18n/groups.ts',
  'tests/e2e/steps/groups.mjs',
  'tests/worker',
  'scripts/no-groups.ts',
];

/** The files that may hold marked pieces. */
export const groupFiles = (): string[] =>
  globSync([
    '{src,scripts,tests,shared,worker}/**/*.{ts,tsx,mjs,jsonc}',
    '.github/workflows/*.yml',
  ]).filter(
    (file) =>
      !file.includes('node_modules') &&
      !GROUPS_ONLY.some((path) => file === path || file.startsWith(`${path}/`)),
  );

function main() {
  for (const file of groupFiles()) {
    const text = readFileSync(file, 'utf8');
    const kept = without('groups', text);
    if (kept !== text) writeFileSync(file, kept);
  }
  const pkg = readJson('package.json');
  const scripts = objectIn(pkg.scripts, 'package.json, scripts');
  delete scripts['no-groups'];
  delete scripts['worker:test'];
  writeFileSync('package.json', `${JSON.stringify({ ...pkg, scripts }, null, 2)}\n`);
  for (const path of GROUPS_ONLY) rmSync(path, { recursive: true });
  console.log('The groups are out. Now: npm run format, npm run check.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
