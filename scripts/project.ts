/** The project's own files, for its scripts, its build and their tests: read and checked, never cast. */
import { readFileSync } from 'node:fs';

export type Json = Record<string, unknown>;

export function objectIn(value: unknown, where: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error(`${where}: expected an object`);
  return { ...value };
}

export function textIn(object: Json, key: string, where: string): string {
  const value = object[key];
  if (typeof value !== 'string' || !value) throw new Error(`${where}: expected "${key}"`);
  return value;
}

/** A file by its path from the top of the repository. */
export const readText = (path: string): string =>
  readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

export const readJson = (path: string): Json => objectIn(JSON.parse(readText(path)), path);

/** Where a site is served from, by its address: Cloudflare's own, or else GitHub Pages. */
export const hostingOf = (homepage: string): 'cloudflare' | 'pages' =>
  new URL(homepage).hostname.endsWith('.workers.dev') ? 'cloudflare' : 'pages';

// server:start
/** Whose privacy page the site leads to: the owner's shared one, or a large site's own. */
export function privacyOf(value: unknown): 'shared' | 'own' {
  if (value === 'shared' || value === 'own') return value;
  throw new Error('package.json: privacy must be "shared" or "own"');
}
// server:end

/** What `package.json` says of the project. `api` is empty until a server is first deployed. */
export function project() {
  const where = 'package.json';
  const pkg = readJson(where);
  return {
    name: textIn(pkg, 'name', where),
    version: textIn(pkg, 'version', where),
    homepage: textIn(pkg, 'homepage', where),
    api: pkg.api === undefined || pkg.api === '' ? '' : textIn(pkg, 'api', where),
    // server:start
    privacy: privacyOf(pkg.privacy),
    // server:end
  };
}

/** The releases from before the Deploy workflow made them, the oldest first. */
export function pastReleases(): { version: string; commit: string }[] {
  const where = 'scripts/release-history.json';
  const history: unknown = JSON.parse(readText(where));
  if (!Array.isArray(history)) throw new Error(`${where}: expected a list`);
  return history.map((item) => {
    const release = objectIn(item, where);
    return {
      version: textIn(release, 'version', where),
      commit: textIn(release, 'commit', where),
    };
  });
}
