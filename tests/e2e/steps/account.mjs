import assert from 'node:assert/strict';
import { accessible, noOverflow } from '../lib.mjs';
import { device, signIn } from '../people.mjs';

// Signing in, out and away, on two devices, through the real flow.
export async function run(site) {
  const { url, step, worker } = site;
  const dana = await worker.userOf('dana');
  const accounts = () => worker.count(`SELECT COUNT(*) AS n FROM users WHERE id = '${dana}'`);

  // The phone asks once more after its account is deleted elsewhere, and is refused.
  const phone = await device(site, 'account, phone', 'dana', { expected: /status of 401/ });
  await signIn(phone);
  assert.equal(new URL(phone.page.url()).hash, '#/settings', 'back where it began');
  await phone.page.getByText(/^קוד החשבון:/).waitFor();
  await phone.page.getByText('חשבון שלא היה בשימוש 8 שנים נמחק אוטומטית.').waitFor();
  await noOverflow(phone.page, 'account');
  await accessible(phone.page, 'account');
  await phone.page.reload();
  await phone.page.getByText('התחברת בתור דנה').waitFor();
  step('signed in with Google, back at the settings, and still signed in after a reload');

  const desk = await device(site, 'account, desktop', 'dana', {
    viewport: { width: 1280, height: 800 },
    expected: /ERR_FAILED/,
  });
  await signIn(desk);
  assert.equal(accounts(), 1, 'the same account on both devices');
  await phone.button('התנתקות').click();
  await phone.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  await desk.page.reload();
  await desk.page.getByText('התחברת בתור דנה').waitFor();
  step('signed out on one device only');

  await signIn(phone);
  const asking = (device) => {
    const window = device.page.getByRole('dialog', { name: 'מחיקת החשבון' });
    return {
      window,
      cancel: window.getByRole('button', { name: 'ביטול' }),
      word: window.getByLabel('כדי למחוק, כתבו: מחיקה'),
      yes: window.getByRole('button', { name: 'מחיקת החשבון' }),
    };
  };
  const { window, cancel, word, yes } = asking(desk);
  await desk.button('מחיקת החשבון').click();
  await cancel.and(desk.page.locator(':focus')).waitFor();
  assert.ok(await yes.isDisabled(), 'nothing typed');
  await accessible(desk.page, 'deleting');
  await word.fill('מחיק');
  assert.ok(await yes.isDisabled(), 'part of the word');
  await cancel.click();
  await window.waitFor({ state: 'detached' });
  await desk.button('מחיקת החשבון').and(desk.page.locator(':focus')).waitFor();
  assert.equal(accounts(), 1, 'cancelling deletes nothing');

  // The server does not answer: nothing is deleted, the window says so, and trying again works.
  let down = true;
  await desk.context.route(/\/me$/, (route) =>
    down && route.request().method() === 'DELETE' ? route.abort() : route.fallback(),
  );
  await desk.button('מחיקת החשבון').click();
  await word.fill(' מחיקה ');
  await yes.click();
  await window.getByRole('alert').getByText('שום דבר לא נמחק').waitFor();
  assert.equal(accounts(), 1);
  // Open on the phone too, whose session ends with the account.
  const other = asking(phone);
  await phone.button('מחיקת החשבון').click();
  await other.word.fill('מחיקה');
  await noOverflow(phone.page, 'deleting on a phone');
  down = false;
  await yes.click();
  const gone = desk.page.getByRole('dialog', { name: 'החשבון נמחק' });
  await gone.waitFor();
  assert.equal(accounts(), 0);
  await accessible(desk.page, 'deleted');
  await gone.getByRole('button', { name: 'סגירה' }).click();
  await desk.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  await other.yes.click();
  await phone.page.getByText('ההתחברות כבר הסתיימה, ושום דבר לא נמחק.').waitFor();
  await phone.button('סגירה').click();
  await phone.page.getByRole('link', { name: 'התחברות עם Google' }).waitFor();
  step('an account is deleted by typing the word, is gone, and signed out on every device');

  // A link with a code of someone else's sign-in opens nothing here.
  await phone.page.goto(`${url}#/signed-in/${'c'.repeat(43)}.${'n'.repeat(30)}`);
  await phone.page.getByRole('heading', { name: 'ההתחברות לא הושלמה' }).waitFor();
  await Promise.all([phone.context.close(), desk.context.close()]);
  const cancels = await device(site, 'account, cancelled', 'cancels');
  const back = cancels.page.waitForURL(/signed-in|sign-in/);
  await cancels.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await back;
  await cancels.page.waitForURL(/#\/settings$/);
  await cancels.context.close();
  step("someone else's code opens nothing, and a cancelled sign-in goes back");
}
