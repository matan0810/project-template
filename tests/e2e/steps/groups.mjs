import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { accessible, noOverflow } from '../lib.mjs';
import { device, signIn } from '../people.mjs';

// A group from its opening to its end, on two devices: a desktop of whoever opened it, and the
// phone of someone invited.
export async function run(site) {
  const { url, step } = site;
  const NAME = 'הטיול הגדול לצפון';
  const said = (device, text) => device.page.getByText(text).first().waitFor();
  const dialog = (device, name) => device.page.getByRole('dialog', { name });
  const inDialog = (device, name, button) =>
    dialog(device, name).getByRole('button', { name: button });

  const desk = await device(site, 'groups, opened', 'opener', {
    viewport: { width: 1280, height: 800 },
    expected: /409/,
  });
  await signIn(desk);
  await desk.page.goto(`${url}#/groups`);
  await said(desk, 'עוד אין לך קבוצה');
  await accessible(desk.page, 'no groups');
  await desk.page.getByLabel('שם הקבוצה').fill(NAME);
  await desk.page.getByLabel('הכינוי שלך').fill('דני');
  await desk.button('פתיחת הקבוצה').click();
  await desk.page.getByRole('heading', { name: NAME }).waitFor();
  const link = await desk.page.getByText('#/join/').innerText();
  await desk.page.getByLabel('הוספה לפי כינוי').fill('סבתא');
  await desk.button('הוספה', { exact: true }).click();
  await said(desk, 'עוד לא התחברו');
  step('a group is opened, and someone is added to it by a nickname');

  const phone = await device(site, 'groups, invited', 'invited', { expected: /403|404|409/ });
  const asked = [];
  phone.page.on('request', (request) => asked.push(request.url()));
  await phone.page.goto(link);
  await phone.page.getByRole('heading', { name: `הצטרפות לקבוצה: ${NAME}` }).waitFor();
  const [, , secret] = new URL(link).hash.split('/').slice(1);
  assert.ok(secret);
  assert.ok(!phone.page.url().includes(secret), 'the secret left the address');
  await noOverflow(phone.page, 'an invitation');
  await accessible(phone.page, 'an invitation');
  await phone.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await phone.page.getByLabel('סבתא').check();
  await accessible(phone.page, 'choosing a nickname');
  await phone.button('הצטרפות').click();
  await phone.page.getByRole('heading', { name: NAME }).waitFor();
  await said(phone, 'זה אני');
  assert.equal(await phone.page.getByText('#/join/').count(), 0, 'a member sees no link');
  assert.ok(!asked.some((address) => address.includes(secret)), 'nor any address asked for');
  await noOverflow(phone.page, 'a group on a phone');
  await phone.page.goBack();
  assert.ok(!phone.page.url().includes(secret), 'nor the history');
  await phone.page.goto(`${url}#/groups`);
  await said(phone, 'הכינוי שלך: סבתא');
  step('an invitation waits through the sign-in, and its secret stays out of every address');

  // The nickname's person is made an admin, and both change the name at once.
  await desk.page.reload();
  await desk.button('פעולות: סבתא').click();
  await accessible(desk.page, 'actions');
  await inDialog(desk, 'סבתא', 'הוספה לניהול').click();
  await said(desk, 'ניהול');
  await phone.page.getByRole('link', { name: NAME }).click();
  for (const one of [desk, phone]) await one.button('שינוי השם').click();
  const rename = async (one, name, button = 'שמירה') => {
    await dialog(one, 'שינוי השם').getByLabel('שם הקבוצה').fill(name);
    await inDialog(one, 'שינוי השם', button).click();
  };
  await rename(phone, 'טיול א');
  await phone.page.getByRole('heading', { name: 'טיול א' }).waitFor();
  await rename(desk, 'טיול ב');
  await dialog(desk, 'שינוי השם').getByText('בינתיים השם השתנה ל„טיול א”').waitFor();
  assert.equal(await dialog(desk, 'שינוי השם').getByLabel('שם הקבוצה').inputValue(), 'טיול ב');
  await accessible(desk.page, 'a name changed meanwhile');
  await inDialog(desk, 'שינוי השם', 'לשמור במקומו').click();
  await desk.page.getByRole('heading', { name: 'טיול ב' }).waitFor();
  step('of two who change the name, the second is told, and saves over it knowingly');

  // Its opener's account waits for the group's end.
  await desk.page.goto(`${url}#/settings`);
  await desk.button('מחיקת החשבון').click();
  await dialog(desk, 'מחיקת החשבון').getByLabel('כדי למחוק, כתבו: מחיקה').fill('מחיקה');
  await inDialog(desk, 'מחיקת החשבון', 'מחיקת החשבון').click();
  await said(desk, 'קודם מוחקים את הקבוצה');
  await desk.page.goBack();

  await desk.button('פעולות: סבתא').click();
  await inDialog(desk, 'סבתא', 'הסרה מהקבוצה').click();
  await inDialog(desk, 'הסרה מהקבוצה', 'הסרה מהקבוצה').click();
  await desk.button('פעולות: סבתא').waitFor({ state: 'detached' });
  await desk.button('הצגת היומן').click();
  await said(desk, 'הסרה מהקבוצה: מי שכבר לא בקבוצה');
  await phone.page.reload();
  await said(phone, 'אין כאן קבוצה שהחשבון הזה נמצא בה');
  await phone.page.goto(link);
  await phone.page.getByLabel('הכינוי שלך').fill('סבתא');
  await phone.button('הצטרפות').click();
  await said(phone, 'הכינוי הזה כבר תפוס');
  step('someone taken out is shut out, and does not come back by the link alone');

  await desk.button('קישור חדש').click();
  await inDialog(desk, 'קישור חדש', 'קישור חדש').click();
  await dialog(desk, 'קישור חדש').waitFor({ state: 'detached' });
  assert.ok(!(await desk.page.getByText('#/join/').innerText()).includes(secret));
  await phone.page.goto('about:blank');
  await phone.page.goto(link);
  await said(phone, 'הקישור לא עובד');

  // The group's page as it is on each kind of screen.
  for (const [width, colorScheme] of [
    [320, 'light'],
    [390, 'dark'],
    [1280, 'light'],
  ]) {
    await desk.page.setViewportSize({ width, height: 800 });
    await desk.page.emulateMedia({ colorScheme });
    // The page follows the device a moment later: colours are measured once it has.
    await desk.page.waitForFunction(
      (dark) => document.documentElement.hasAttribute('data-dark') === dark,
      colorScheme === 'dark',
    );
    await noOverflow(desk.page, `a group at ${width}px`);
    await accessible(desk.page, `a group, ${colorScheme}`);
  }

  // The data goes home as it is seen: by nicknames, with the log for whoever may read it.
  const taken = async (name) => {
    const [file] = await Promise.all([
      desk.page.waitForEvent('download'),
      desk.button(name).click(),
    ]);
    return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
  };
  const json = await taken('JSON, לגיבוי');
  assert.match(json.name, /^טיול_ב_\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(json.bytes);
  assert.equal(data.name, 'טיול ב');
  assert.deepEqual(data.members, [{ nickname: 'דני', role: 'owner', waiting: false }]);
  assert.ok(data.log.some(({ what, who }) => what === 'member.remove' && who === 'דני'));
  const sheet = await taken('גיליון (Excel)');
  assert.match(sheet.name, /\.xlsx$/);
  assert.equal(sheet.bytes.subarray(0, 2).toString(), 'PK');
  step("the group's data is downloaded, as a spreadsheet and as JSON");

  await desk.page.getByText('פעולות מסוכנות').click();
  await desk.button('מחיקת הקבוצה').click();
  const end = inDialog(desk, 'מחיקת הקבוצה', 'מחיקת הקבוצה');
  assert.ok(await end.isDisabled(), 'nothing typed');
  await accessible(desk.page, 'deleting a group');
  await dialog(desk, 'מחיקת הקבוצה').getByLabel('כדי למחוק, כתבו: טיול ב').fill('טיול ב');
  await end.click();
  await said(desk, 'עוד אין לך קבוצה');
  step('a link that was renewed is dead, and a group is deleted once its name is typed');
}
