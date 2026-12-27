import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// groups:start
import { groupFiles, GROUPS_ONLY } from './no-groups';
// groups:end
import { markedFiles, SERVER_ONLY, without } from './no-server';

const withoutServer = (text: string) => without('server', text);

describe('taking the server out', () => {
  it('cuts the marked pieces, marks and all', () => {
    const text = ['a', '  // server:start', 'b', '  // server:end', 'c'].join('\n');
    expect(withoutServer(text)).toBe('a\nc');
    expect(withoutServer('{/* server:start */}\nb\n{/* server:end */}\nc')).toBe('c');
    expect(withoutServer('# server:start\nb\n# server:end')).toBe('');
  });

  it('refuses a mark without its pair', () => {
    for (const bad of ['// server:start', '// server:end', '// server:start\n// server:start'])
      expect(() => withoutServer(bad)).toThrow('no pair');
  });

  it('knows real files, and leaves no trace of the server in the ones that stay', () => {
    for (const path of SERVER_ONLY) expect(existsSync(path), path).toBe(true);
    const files = markedFiles();
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const kept = withoutServer(readFileSync(file, 'utf8'));
      expect(kept, file).not.toMatch(/shared\/|worker\/|\/server['/]|API_ORIGIN|HAS_SERVER/);
    }
  });
});

// groups:start
it('takes the groups alone out, and leaves no trace of them in the files that stay', () => {
  for (const path of GROUPS_ONLY) expect(existsSync(path), path).toBe(true);
  const files = groupFiles();
  expect(files.length).toBeGreaterThan(50);
  for (const file of files) {
    const kept = without('groups', readFileSync(file, 'utf8'));
    if (file !== 'scripts/no-server.ts') expect(kept, file).not.toMatch(/groups\/|INVITE_LIMITER/);
  }
});
// groups:end
