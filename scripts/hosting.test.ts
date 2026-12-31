import { expect, it } from 'vitest';
import { basePath, securityHeadersFile } from '../vite.config';
import { hostingOf, project, readText } from './project';
// server:start
import { privacyOf } from './project';

it('leads to one of two privacy pages, by a word that cannot be mistyped', () => {
  expect(privacyOf('own')).toBe('own');
  for (const bad of ['Own', '', undefined]) expect(() => privacyOf(bad)).toThrow('privacy');
});
// server:end

it('is chosen by the address alone', () => {
  expect(hostingOf('https://matan0810.github.io/x')).toBe('pages');
  expect(hostingOf('https://x.mey-apps.workers.dev')).toBe('cloudflare');
  expect(hostingOf('https://workers.dev.evil.example')).toBe('pages');
  expect(basePath('https://matan0810.github.io/x')).toBe('/x/');
  expect(basePath('https://x.mey-apps.workers.dev')).toBe('/');
});

it('on Cloudflare, deploys to the address of package.json', () => {
  const { name, homepage } = project();
  const site =
    hostingOf(homepage) === 'cloudflare' ? new URL(homepage).hostname.split('.')[0] : name;
  expect(readText('hosting/wrangler.jsonc')).toContain(`"name": "${site}"`);
});

it('on Cloudflare, sends the headers a page cannot set for itself', () => {
  const headers = securityHeadersFile();
  expect(headers).toMatch(/^\/\*\n/);
  expect(headers).toContain("frame-ancestors 'none'");
  expect(headers).toContain('X-Content-Type-Options: nosniff');
  // Cloudflare ignores a longer line, and with it the policy.
  for (const line of headers.split('\n')) expect(line.length).toBeLessThan(2000);
});
