import { accessible, noOverflow } from '../lib.mjs';

// Every screen, by its address: add each new one here.
const SCREENS = ['', '#/about', '#/settings'];
// server:start
SCREENS.push('#/privacy', '#/signed-in?error=failed');
// server:end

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
  ]);
  step('every screen fits and is accessible: desktop and phone, light and dark, both languages');
}
