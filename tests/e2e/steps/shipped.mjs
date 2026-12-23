import assert from 'node:assert/strict';
import { api } from '../lib.mjs';

// The build as it ships (`npm run build`): it opens, and may talk to package.json's server
// alone. Before there is one, nothing on the site mentions an account.
export async function run({ shipped, open, step }) {
  const { context, page } = await open('shipped');
  if (api)
    // Nothing this test does reaches the real server.
    await context.route(`${api}/**`, (route) =>
      route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*' } }),
    );
  await page.goto(`${shipped}#/settings`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  const hosts = /connect-src ([^;]*)/.exec(policy ?? '')?.[1];
  assert.equal(hosts, api ? `'self' ${new URL(api).origin}` : "'self'");
  const signIn = page.getByRole('link', { name: 'התחברות עם Google' });
  assert.equal(await signIn.count(), api ? 1 : 0);
  await context.close();
  step('the build as it ships opens, and may talk to its own server alone');
}
