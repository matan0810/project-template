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

  const desk = await device('desktop', 'dana', {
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
  const cancels = await device('cancelled', 'cancels');
  const back = cancels.page.waitForURL(/signed-in|sign-in/);
  await cancels.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await back;
  await cancels.page.waitForURL(/#\/settings$/);
  await cancels.context.close();
  step("someone else's code opens nothing, and a cancelled sign-in goes back");

  await worker.until("SELECT SUM(devices) AS n FROM uses WHERE event = 'account'", 2);
  const owner = await device('admin', 'owner');
  const { page } = owner;
  const fits = async (where) => {
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await noOverflow(page, `${where}, ${width}px`);
    }
    await accessible(page, where);
  };
  await signIn(owner);
  await page.getByRole('link', { name: 'מסך אדמין' }).click();
  await page.getByRole('heading', { level: 1, name: 'מסך אדמין' }).waitFor();
  await page.getByRole('term').filter({ hasText: 'ביקורים' }).waitFor();
  // The error the crash step made, once it is there (crash.mjs).
  await worker.until('SELECT COUNT(*) AS n FROM errors', 1);
  worker.run("INSERT INTO server_errors VALUES ('GET /admin/errors/:id', 'TypeError', 3, 5, 9)");
  await page.reload();
  await page.getByText('TypeError: e2e crash').waitFor();
  await page.getByText('GET /admin/errors/:id · TypeError').waitFor();
  await fits("the admin's page");
  await owner.button('טופל').click();
  await page.getByText('TypeError: e2e crash').waitFor({ state: 'detached' });
  step("the admin's page shows the use, the health and the errors, and clears one");

  const everyone = page.getByRole('complementary', { name: 'הודעה לכולם' });
  await page.getByLabel('בעברית').fill('  האתר יעודכן   הערב ');
  await owner.button('3 ימים').click();
  await owner.button('פרסום ההודעה').click();
  await everyone.getByText('האתר יעודכן הערב').waitFor();
  await fits('a message to everyone');
  const guest = await device('guest', 'guest');
  await guest.page.getByRole('complementary').getByText('האתר יעודכן הערב').waitFor();
  await owner.button('הורדת ההודעה').click();
  await everyone.waitFor({ state: 'detached' });
  step('a message to everyone is seen by a guest, and is taken down');

  await page.getByText('פעולות מסוכנות').click();
  await owner.button('עצירת הכניסה לאתר').click();
  const ask = page.getByRole('dialog', { name: 'עצירת הכניסה לאתר' });
  const keep = ask.getByRole('button', { name: 'ביטול' });
  await keep.and(page.locator(':focus')).waitFor();
  await fits('the question before stopping');
  await keep.click();
  await ask.waitFor({ state: 'detached' });
  await owner.button('עצירת הכניסה לאתר').click();
  await ask.getByRole('button', { name: 'עצירת הכניסה לאתר' }).click();
  await page.getByText('הכניסה לאתר עצורה. רק האדמין יכול להיכנס.').waitFor();
  await guest.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await guest.page.getByText('הכניסה לאתר עצורה כרגע. נסו שוב מאוחר יותר.').waitFor();
  await owner.button('להחזיר את הכניסה').click();
  await owner.button('הצגת היומן').click();
  const log = page.getByRole('list', { name: 'יומן הפעולות' }).getByRole('listitem');
  await log.getByText('הכניסה לאתר חזרה לפעול').waitFor();
  assert.equal(await log.count(), 5);
  await fits('the log');
  step('signing in is stopped and allowed again, and the log says so');
  await Promise.all([owner.context.close(), guest.context.close()]);
}
