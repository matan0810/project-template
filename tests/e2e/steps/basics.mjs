import assert from 'node:assert/strict';
import { brand, homepage, siteName, version } from '../lib.mjs';

// What every site has: the policy, the version, the brand, the languages and the themes.
export async function run({ url, open, step }) {
  const { context, page } = await open('basics', {
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
  });
  const isDark = () => page.evaluate(() => document.documentElement.hasAttribute('data-dark'));

  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
  await page.getByText(`v${version}`, { exact: true }).waitFor();
  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  assert.match(policy ?? '', /default-src 'none'/, 'the page carries its CSP');
  step('Hebrew, right to left, with the version and the CSP');

  assert.equal(await page.title(), brand.name, 'the tab is titled with the brand');
  const card = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(card, `${homepage.replace(/\/$/, '')}/brand/card.jpg`, 'the link card is absolute');
  for (const file of ['brand/card.jpg', 'apple-touch-icon.png', 'manifest.webmanifest'])
    assert.equal((await page.request.get(`${url}${file}`)).status(), 200, `${file} is served`);
  step('the title, the icons and the link card a chat shows for the address');

  await page.getByRole('contentinfo').getByRole('link', { name: 'אודות' }).click();
  await page.getByRole('heading', { level: 1, name: 'אודות' }).waitFor();
  await page.getByRole('main').getByText(version).waitFor();
  const link = (name) => page.getByRole('main').getByRole('link', { name }).getAttribute('href');
  assert.equal(await link('מה חדש'), `https://github.com/matan0810/${siteName}/releases`);
  assert.match((await link('יצירת קשר')) ?? '', /^mailto:/);
  step('about: the version, what is new, and how to write');

  await page.getByRole('button', { name: 'English' }).click();
  await page.waitForFunction(() => document.documentElement.dir === 'ltr');
  await page.reload();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
  const frame = await page.locator('main').evaluate((main) => getComputedStyle(main).outlineStyle);
  assert.equal(frame, 'none', 'a new screen has the focus, with no frame around it');
  assert.equal(await page.title(), `Settings · ${brand.name}`);
  step('English, left to right, remembered after a reload');

  assert.equal(await isDark(), false);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-dark'));
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-dark'));
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  assert.equal(await isDark(), false, 'the choice wins over the device');
  await page.getByRole('button', { name: 'Same as device' }).click();
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-dark'));
  step('the theme follows the device until chosen, and the choice stays');

  const names = await page.evaluate(() => Object.keys(localStorage));
  assert.ok(names.length > 0, 'something was saved');
  for (const name of names) assert.ok(name.startsWith(`${siteName}:`), `saved under ${name}`);
  step("everything saved is under the site's own name");
  await context.close();

  // The site's own script never runs here: the theme is there before it.
  const dark = await open('theme', { colorScheme: 'dark' });
  await dark.context.route('**/assets/*.js', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: '' }),
  );
  await dark.page.goto(url);
  assert.ok(await dark.page.evaluate(() => document.documentElement.hasAttribute('data-dark')));
  await dark.context.close();
  step('a dark page is dark from its first paint');
}
