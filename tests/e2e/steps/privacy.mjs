import assert from 'node:assert/strict';
import { accessible, homepage, noOverflow } from '../lib.mjs';

const PAGE = 'https://matan0810.github.io/privacy.html';
const SHARES_ORIGIN = new URL(homepage).origin === new URL(PAGE).origin;
// Built as the shared page is, with words of its own.
const WORDS = `<!doctype html><title>x</title><main><p><a href="#en">English</a></p><h1>פרטיות</h1>
  <p>מילים בעברית <a href="#one">לחלק</a></p><h2 id="one">חלק</h2><script>window.ran = 1</script>
  <ul><li onclick="x()">פריט</li></ul>
  <div class="language" id="en" lang="en" dir="ltr"><h1>Privacy</h1><h2>Part</h2><p>English words</p></div></main>`;

/** The shared page: a real link, and over the screen where the site can read it. */
async function shared({ open, worker }) {
  const site = await worker.siteWith('shared');
  for (const width of [1280, 320]) {
    const { context, page } = await open(`shared privacy, ${width}`, {
      viewport: { width, height: 700 },
      expected: /404/,
    });
    let there = true;
    await context.route(/\/privacy\.html$/, (route) =>
      there
        ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: WORDS })
        : route.fulfill({ status: 404, contentType: 'text/html', body: '<h1>404</h1>' }),
    );
    await page.goto(site.url);
    const link = page.getByRole('link', { name: 'מדיניות פרטיות' });
    assert.equal(await link.getAttribute('href'), PAGE);
    if (SHARES_ORIGIN) {
      await link.click();
      const window_ = page.getByRole('dialog', { name: 'מדיניות פרטיות' });
      await window_.getByText('מילים בעברית').waitFor();
      assert.equal(await window_.getByText('English words').count(), 0);
      const box = await window_.boundingBox();
      assert.ok(box && box.width <= Math.min(680, width), `the window is ${box?.width}px wide`);
      assert.equal(await page.evaluate(() => window.ran), undefined);
      assert.equal(await window_.locator('[onclick]').count(), 0);
      await noOverflow(page, `the privacy window, ${width}`);
      await accessible(page, 'the privacy window');
      await window_.getByRole('button', { name: 'סגירה' }).click();
      await window_.waitFor({ state: 'detached' });
      there = false;
      await link.click();
      const way = window_.getByRole('link', { name: 'לקריאה בעמוד נפרד' });
      assert.equal(await way.getAttribute('href'), PAGE);
    }
    await context.close();
  }
  await site.close();
}

/** A large site's own page, a screen like any other. */
async function own({ open, worker }) {
  const site = await worker.siteWith('own');
  for (const [width, colorScheme] of [
    [1280, 'light'],
    [390, 'dark'],
    [320, 'light'],
  ]) {
    const { context, page } = await open(`own privacy, ${width}`, {
      viewport: { width, height: 800 },
      colorScheme,
    });
    await page.goto(site.url);
    await page.getByRole('link', { name: 'מדיניות פרטיות' }).click();
    await page.getByRole('heading', { level: 1, name: 'מדיניות פרטיות' }).waitFor();
    await noOverflow(page, `the privacy page, ${width}`);
    await accessible(page, `the privacy page, ${width}`);
    await context.close();
  }
  await site.close();
}

export async function run(site) {
  await shared(site);
  await own(site);
  site.step('the shared privacy page opens over the screen, and a large site has its own');
}
