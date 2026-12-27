import assert from 'node:assert/strict';
import { accessible, noOverflow } from '../lib.mjs';

// Every screen, by its address: add each new one here.
const SCREENS = ['', '#/about', '#/settings'];
// server:start
SCREENS.push('#/privacy', '#/report', '#/signed-in?error=failed');
// groups:start
SCREENS.push('#/groups', '#/group/none', '#/join/none');
// groups:end
// server:end

// Nothing in the bar is cut by its edge, and nothing covers anything else.
async function barFits(page, where) {
  const wrong = await page.evaluate(() => {
    const parts = [...document.querySelectorAll('header a, header button')]
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0);
    const name = ({ el }) => el.textContent.trim();
    const cut = parts.filter(
      ({ el, box }) =>
        box.left < 0 || box.right > innerWidth || el.scrollWidth > el.clientWidth + 1,
    );
    const over = parts.filter((a, i) =>
      parts
        .slice(i + 1)
        .some(
          (b) =>
            a.box.left < b.box.right - 1 &&
            b.box.left < a.box.right - 1 &&
            a.box.top < b.box.bottom - 1 &&
            b.box.top < a.box.bottom - 1,
        ),
    );
    return [...cut.map((p) => `cut: ${name(p)}`), ...over.map((p) => `covered: ${name(p)}`)];
  });
  assert.deepEqual(wrong, [], `${where}: the bar`);
}

// On a desktop and a phone, in both themes and both languages: it fits the width and passes
// axe-core.
export async function run({ url, open, step }) {
  const check = async (width, colorScheme, locale) => {
    const tag = `${width}px ${colorScheme} ${locale}`;
    const { context, page } = await open(tag, {
      viewport: { width, height: 800 },
      colorScheme,
      locale,
      // Contrast is measured on the final colours, not halfway through a fade.
      reducedMotion: 'reduce',
    });
    for (const screen of SCREENS) {
      await page.goto(url + screen);
      await page.locator('main h1').waitFor();
      await barFits(page, `${tag} ${screen}`);
      await noOverflow(page, `${tag} ${screen}`);
      await accessible(page, `${tag} ${screen}`);
    }
    await context.close();
  };
  await Promise.all([
    check(1280, 'light', 'he-IL'),
    check(1280, 'dark', 'en-US'),
    check(390, 'dark', 'he-IL'),
    check(390, 'light', 'en-US'),
    check(360, 'light', 'he-IL'),
    check(320, 'dark', 'en-US'),
    check(320, 'light', 'he-IL'),
  ]);
  step(
    'every screen fits and is accessible: desktop, phone and the smallest phones, light and dark, both languages',
  );
}
