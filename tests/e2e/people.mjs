// What the steps with people share: a device of someone's, and signing in on it.

/** A phone, unless `options` say otherwise, at the settings. Google would sign `person` in. */
export async function device({ open, url }, tag, person, options = {}) {
  const { context, page } = await open(tag, {
    extraHTTPHeaders: { 'x-person': person },
    viewport: { width: 390, height: 800 },
    reducedMotion: 'reduce',
    ...options,
  });
  await page.goto(`${url}#/settings`);
  return {
    context,
    page,
    button: (name, options) => page.getByRole('button', { name, ...options }),
  };
}

export async function signIn({ page }) {
  await page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await page.getByRole('main').getByText('התחברת בתור דנה').waitFor();
}

export async function signOut({ button }) {
  await button('החשבון של דנה').click();
  await button('התנתקות').click();
}
