import assert from 'node:assert/strict';
import { accessible, noOverflow } from '../lib.mjs';

// Signing in, out and away, on two devices, through the real flow; and the admin's page.
export async function run({ url, open, step, worker }) {
  const device = async (tag, person, options = {}) => {
    const { context, page } = await open(`account, ${tag}`, {
      extraHTTPHeaders: { 'x-person': person },
      viewport: { width: 390, height: 800 },
      reducedMotion: 'reduce',
      ...options,
    });
    await page.goto(`${url}#/settings`);
    return { context, page, button: (name) => page.getByRole('button', { name }) };
  };
  const signIn = async ({ page }) => {
    await page.getByRole('link', { name: 'התחברות עם Google' }).click();
    await page.getByText('התחברת בתור דנה').waitFor();
  };
  const accounts = () => worker.count('SELECT COUNT(*) AS n FROM users');

  // The phone asks once more after its account is deleted elsewhere, and is refused.
  const phone = await device('phone', 'dana', { expected: /status of 401/ });
  await signIn(phone);
  assert.equal(new URL(phone.page.url()).hash, '#/settings', 'back where it began');
  await phone.page.getByText(/^קוד החשבון:/).waitFor();
  await phone.page.getByText('חשבון שלא היה בשימוש 8 שנים נמחק אוטומטית.').waitFor();
  await noOverflow(phone.page, 'account');
  await accessible(phone.page, 'account');
  await phone.page.reload();
  await phone.page.getByText('התחברת בתור דנה').waitFor();
  step('signed in with Google, back at the settings, and still signed in after a reload');

  const desk = await device('desktop', 'dana', { viewport: { width: 1280, height: 800 } });
  await signIn(desk);
  assert.equal(accounts(), 1, 'the same account on both devices');
  await phone.button('התנתקות').click();
  await phone.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  await desk.page.reload();
  await desk.page.getByText('התחברת בתור דנה').waitFor();
  step('signed out on one device only');

  await signIn(phone);
  await desk.button('מחיקת החשבון').click();
  await accessible(desk.page, 'deleting');
  await desk.button('ביטול').click();
  await desk.button('מחיקת החשבון').click();
  await desk.button('כן, למחוק').click();
  await desk.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  assert.equal(accounts(), 0);
  await phone.page.reload();
  await phone.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  step('a deleted account is gone, and signed out on every device');

  // A link with a code of someone else's sign-in opens nothing here.
  await phone.page.goto(`${url}#/signed-in/${'c'.repeat(43)}.${'n'.repeat(30)}`);
  await phone.page.getByRole('heading', { name: 'ההתחברות לא הושלמה' }).waitFor();
  await Promise.all([phone.context.close(), desk.context.close()]);
  const cancels = await device('cancelled', 'cancels');
  const back = cancels.page.waitForURL(/signed-in|sign-in/);
  await cancels.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await back;
  await cancels.page.waitForURL(/#\/settings$/);
  await cancels.context.close();
  step("someone else's code opens nothing, and a cancelled sign-in goes back");

  await worker.until("SELECT SUM(devices) AS n FROM uses WHERE event = 'account'", 2);
  const owner = await device('admin', 'owner');
  await signIn(owner);
  await owner.page.getByRole('link', { name: 'דוח האתר' }).click();
  await owner.page.getByRole('rowheader', { name: 'כניסות', exact: true }).waitFor();
  // The error the crash step made, once it is there (crash.mjs).
  await worker.until('SELECT COUNT(*) AS n FROM errors', 1);
  await owner.page.getByText('אין תקלות בשרת.').waitFor();
  worker.run("INSERT INTO server_errors VALUES ('GET /admin/errors/:id', 'TypeError', 3, 5, 9)");
  await owner.page.reload();
  await owner.page.getByText('TypeError: e2e crash').waitFor();
  await owner.page.getByText('GET /admin/errors/:id · TypeError').waitFor();
  await noOverflow(owner.page, 'report');
  await accessible(owner.page, 'report');
  await owner.button('טופל').click();
  await owner.page.getByText('אין תקלות.', { exact: true }).waitFor();
  await owner.context.close();
  step("the admin's page shows the use and the errors, and clears one");
}
