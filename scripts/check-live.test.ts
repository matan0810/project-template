import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { trouble } from './check-live';

const PAGE = '<title>new</title>';
const BUILT = createHash('sha256').update(PAGE).digest('hex');
const PAGES = 'https://someone.github.io/site';
const CLOUDFLARE = 'https://site.someone.workers.dev';

/** The site serves `page`, and the server answers whoever `allows` names. */
function serve(page: string, headers: Record<string, string> = {}, allows = '') {
  vi.stubGlobal('fetch', async (url: string) =>
    url.endsWith('/health')
      ? new Response('{}', { headers: { 'Access-Control-Allow-Origin': allows } })
      : new Response(page, { headers }),
  );
}
afterEach(() => vi.unstubAllGlobals());

it('waits until the page that was built is the one served', async () => {
  const site = { homepage: PAGES, api: '' };
  serve('<title>old</title>');
  expect(await trouble(site, BUILT)).toContain('does not serve this build');
  serve(PAGE);
  expect(await trouble(site, BUILT)).toBeUndefined();
});

it('on Cloudflare, waits for the headers too', async () => {
  const site = { homepage: CLOUDFLARE, api: '' };
  serve(PAGE);
  expect(await trouble(site, BUILT)).toContain('does not send its headers');
  serve(PAGE, { 'Content-Security-Policy': "frame-ancestors 'none'" });
  expect(await trouble(site, BUILT)).toBeUndefined();
});

// server:start
it('waits until the server lets the site in', async () => {
  const site = { homepage: PAGES, api: 'https://api.example' };
  serve(PAGE, {}, 'https://other.example');
  expect(await trouble(site, BUILT)).toContain('does not answer');
  serve(PAGE, {}, 'https://someone.github.io');
  expect(await trouble(site, BUILT)).toBeUndefined();
});
// server:end
