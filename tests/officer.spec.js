// Browser run of the officer app's newer parts: roles, reports, the chain, the map, the call AI and the registry. All web sources are mocked.
import { test, expect } from '@playwright/test';

const APP = 'Module/Police%20app%20software/';
const calm = { current: { interval: 900, time: '2026-12-07T10:00', temperature_2m: 12, wind_speed_10m: 3, wind_gusts_10m: 5, precipitation: 0 } };
const PAGES = ['index', 'fleet', 'build', 'signin', 'signup', 'report'];
test.beforeEach(async ({ page }) => {
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ json: r.request().url().includes('marine') ? { current: { wave_height: 0.4 } } : calm }));
  await page.route(/overpass-api|wikipedia\.org|raw\.githubusercontent/, (r) => r.fulfill({ json: { elements: [] } }));
});
const demo = async (page, role) => { await page.goto(`${APP}signin.html`); await page.locator('#demo button', { hasText: role }).click(); };
const suggest = async (page) => { await page.click('#analyse'); await expect(page.locator('#mod .lead')).toBeVisible(); };

test('an officer signs in, sees the call tied to a module and a drone, scans and approves under that ID', async ({ page }) => {
  await demo(page, 'Police officer');
  await expect(page.locator('#officer')).toHaveValue('demo-4471'); await expect(page.locator('#officer')).toBeDisabled();
  await suggest(page);
  const links = page.locator('#chain li');
  await expect(links.nth(0)).toContainText('INC-4100'); await expect(links.nth(2)).toContainText('NAL-02'); await expect(links.nth(3)).toContainText('Skydio X10');
  await expect(page.locator('#approve')).toBeDisabled(); await expect(page.locator('#need')).toContainText('scan the tag');
  await page.click('#sim-ok'); await page.click('#approve');
  await expect(links.nth(4)).toContainText('Approved'); await expect(links.nth(4)).toContainText('demo-4471');
});

test('reporters can report but cannot scan, approve or reject', async ({ page }) => {
  await demo(page, 'Reporter');
  await expect(page).toHaveURL(/report\.html/);
  await page.fill('#text', 'An overdose near the dock, he is not breathing'); await page.getByRole('button', { name: 'Add to the call list' }).click();
  await expect(page.locator('#report-out')).toContainText('RPT-0001');
  await page.goto(APP);
  await page.locator('#samples button', { hasText: 'overdose near the dock' }).click(); await suggest(page);
  for (const id of ['#sim-ok', '#scan', '#approve', '#reject']) await expect(page.locator(id)).toBeDisabled();
  await expect(page.locator('#need')).toContainText('role cannot approve');
});

test('a person can sign up, sign out and sign back in', async ({ page }) => {
  await page.goto(`${APP}signup.html`);
  await page.fill('#name', 'Ana'); await page.fill('#id', 'demo-4471'); await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.locator('#signup-out')).toContainText('taken');
  await page.fill('#id', 'badge-77'); await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.locator('#hint')).toContainText('Ana');
  await page.click('#sign-out'); await page.fill('#id', 'badge-77'); await page.locator('#signin button').click();
  await expect(page.locator('#officer')).toHaveValue('badge-77');
});

test('the map marks the call with a triangle, and moving the call clears the old suggestion', async ({ page }) => {
  await page.goto(APP);
  await expect(page.locator('#map path.call')).toBeVisible(); expect(await page.locator('#map path.road').count()).toBeGreaterThan(20);
  await suggest(page); await expect(page.locator('#map path.fly')).toBeVisible();
  await page.fill('#lat', '37.5600');
  await expect(page.locator('#map path.fly')).toHaveCount(0); await expect(page.locator('#sim-ok')).toBeDisabled();
  await page.fill('#lat', 'x'); await expect(page.locator('#map')).toContainText('Enter a latitude');
});

test('when the keywords are not clear the call AI offers a module, and only a person can take it', async ({ page }) => {
  await page.goto(APP);
  await page.locator('#samples [data-i="3"]').click(); await page.click('#analyse');
  await expect(page.locator('#call-ai')).toContainText('AI suggests'); await expect(page.locator('#chain li').nth(1)).toContainText('You choose');
  for (const id of ['#sim-ok', '#approve']) await expect(page.locator(id)).toBeDisabled();
  await page.locator('#ai .primary').click();
  await expect(page.locator('#ai')).toContainText('your choice'); await expect(page.locator('#call-ai')).toContainText('AI agrees');
  await page.fill('#officer', 'badge-1'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#chain li').nth(4)).toContainText('Approved');
});

test('the AI marks an unclear call as not sure, and the app still works when the AI cannot load', async ({ page }) => {
  await page.goto(APP); await page.locator('#samples [data-i="2"]').click(); await page.click('#analyse');
  await expect(page.locator('#call-ai')).toContainText('AI unsure'); await expect(page.locator('#ai .primary')).toHaveCount(0);
  await page.route('**/assets/weights*', (r) => r.abort()); await page.goto(APP);
  await suggest(page); await expect(page.locator('#call-ai')).toContainText('AI off'); await expect(page.locator('#sim-ok')).toBeEnabled();
});

test('the registry falls back to its saved copy and filters by drone', async ({ page }) => {
  await page.goto(`${APP}build.html`);
  await expect(page.locator('#open-src')).toContainText('saved copy'); await expect(page.locator('#open li')).toHaveCount(8);
  await page.getByRole('button', { name: 'Fits the DJI Matrice 4TD' }).click(); await expect(page.locator('#open li')).toHaveCount(1);
});

test('a shared link opens its call, and an unknown one opens the first', async ({ page }) => {
  for (const [q, id] of [['INC-4101', 'INC-4101'], ['<b>x', 'INC-4100']]) { await page.goto(`${APP}index.html?call=${encodeURIComponent(q)}`); await expect(page.locator('#chain li').first()).toContainText(id); }
});

for (const width of [1366, 360]) test(`every page fits a ${width} px screen in both themes with no errors`, async ({ page }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await page.setViewportSize({ width, height: 800 });
  for (const p of PAGES) {
    await page.goto(`${APP}${p}.html`); await page.click('.theme');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p).toBeLessThanOrEqual(0);
    await expect(page.locator('.side .btn')).toBeVisible();
  }
  expect(errs).toEqual([]);
});

test('a practice phone call becomes a summary, and the same checks and approval follow', async ({ page }) => {
  await page.goto(APP); await page.click('#ring');
  await expect(page.locator('#summary')).toContainText('Call summary', { timeout: 15000 });
  await expect(page.locator('#summary')).toContainText('1420 Oak Street'); await expect(page.locator('#summary')).toContainText('Overdose response');
  await expect(page.locator('#said li')).toHaveCount(4); await expect(page.locator('#chain li').first()).toContainText('TEL-5001');
  await expect(page.locator('#mod')).toContainText('NAL-02', { timeout: 15000 }); await expect(page.locator('#approve')).toBeDisabled(); await expect(page.locator('#fly')).toBeHidden();
  await page.locator('#samples [data-i="1"]').click(); await expect(page.locator('#phone-out')).toBeHidden();
});

test('another call picked while the phone call plays is not overwritten', async ({ page }) => {
  await page.goto(APP); await page.click('#ring'); await expect(page.locator('#said li')).toHaveCount(2);
  await page.locator('#samples [data-i="2"]').click(); const text = await page.inputValue('#call-text');
  await page.waitForTimeout(3000); expect(await page.inputValue('#call-text')).toBe(text); await expect(page.locator('#ring')).toBeEnabled();
});

test('an officer adds a drone, and it is recommended, approved, armed, sent and released with a record', async ({ page }) => {
  await page.goto(`${APP}fleet.html`);
  await page.fill('#own-name', 'matrice 350'); await page.click('#own-find'); await expect(page.locator('#own-found')).toContainText('Our list');
  await page.locator('#own button[type=submit]').click(); await expect(page.locator('#own-out')).toContainText('tick the box');
  await page.check('#own-ok'); await page.locator('#own button[type=submit]').click(); await expect(page.locator('#own-out')).toContainText('834 g of room');
  await expect(page.locator('#drones')).toContainText('DJI Matrice 350 RTK');
  await page.goto(APP); await page.locator('#samples [data-i="1"]').click(); await page.click('#analyse');
  await expect(page.locator('#mod .lead')).toContainText('DJI Matrice 350 RTK'); await expect(page.locator('#mod .lead')).toContainText('FLT-01');
  await page.fill('#officer', 'badge-1'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#fly')).toContainText('nothing is sent'); await expect(page.locator('[data-fly=release]')).toBeDisabled();
  await page.click('[data-fly=arm]'); await page.click('[data-fly=send]'); await expect(page.locator('#fly')).toContainText("Fly to 37.");
  await page.click('[data-fly=release]'); await expect(page.locator('#fly')).toContainText('tick the box');
  await page.check('#clear'); await page.click('[data-fly=release]'); await expect(page.locator('#fly')).toContainText('Released.');
  await page.goto(`${APP}fleet.html`); for (const w of ['ARMED', 'SENT', 'RELEASED']) await expect(page.locator('#audit')).toContainText(w);
  await page.click('#audit-verify'); await expect(page.locator('#audit-out')).toContainText('Unchanged');
  await page.locator('[data-drop]').click(); await expect(page.locator('#drones')).not.toContainText('350');
});

test('the carousel waits until a person approves, then turns to the chosen module', async ({ page }) => {
  await page.goto(APP); await page.click('#analyse');
  await expect(page.locator('#turn-say')).toContainText('only after a person approves'); await expect(page.locator('.cup.on')).toContainText('NAL-02');
  const turn = () => page.locator('.carousel').evaluate((e) => e.style.getPropertyValue('--turn')); expect(await turn()).toBe('0deg');
  const slot = Number((await page.locator('.cup.on .n').textContent()).slice(5));
  await page.fill('#officer', 'badge-1'); await page.click('#sim-ok'); expect(await turn()).toBe('0deg'); await page.click('#approve');
  await expect(page.locator('#turn-say')).toContainText(`turned to slot ${slot}`); await expect(page.locator('#turn-say')).toContainText('simulated'); expect(await turn()).toBe(`${-slot * 72}deg`);
  await page.locator('#samples [data-i="2"]').click(); await expect(page.locator('#turn')).toBeHidden();
});

test('a Lite module on the closer drone: nothing is armed, and a person opens it after landing', async ({ page }) => {
  await page.goto(APP); await page.fill('#lat', '37.5440'); await page.fill('#lon', '-121.9885'); await page.click('#analyse');
  await expect(page.locator('#mod .lead')).toContainText('Matrice 4TD'); await expect(page.locator('#mod')).toContainText('opened by hand after landing');
  await page.fill('#officer', 'badge-1'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#tok .armed')).toContainText('nothing is armed'); await expect(page.locator('#tok')).not.toContainText('armed its latch'); await expect(page.locator('#dock')).toContainText('nothing to arm');
  await page.click('[data-fly=arm]'); await page.click('[data-fly=send]'); await page.click('[data-fly=release]'); await expect(page.locator('#fly')).toContainText('has landed');
  await page.check('#clear'); await page.click('[data-fly=release]'); await expect(page.locator('#fly')).toContainText('cannot drop anything in the air');
});
