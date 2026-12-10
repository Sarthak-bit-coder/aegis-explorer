// Browser run of the officer app's newer parts: roles, reports, the chain, the map, the AI call reader and the registry. All web sources are mocked.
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
  await page.fill('#text', 'A swimmer is drowning near the dock'); await page.getByRole('button', { name: 'Add to the call list' }).click();
  await expect(page.locator('#report-out')).toContainText('RPT-0001');
  await page.goto(APP);
  await page.locator('#samples button', { hasText: 'swimmer is drowning' }).click(); await suggest(page);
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

test('the AI call reader only offers a choice, backed by the caller\'s words', async ({ page }) => {
  let fields = { type: 'BLD', quote: 'made up words', people: 0, hazards: [], place: '' };
  await page.route('**/api/read-call', (r) => r.fulfill({ json: { fields } }));
  await page.goto(APP); await page.locator('#samples [data-i="2"]').click(); await page.click('#analyse');
  await page.click('#read'); await expect(page.locator('#second-out')).toContainText('nothing in the words'); await expect(page.locator('#second-out button')).toHaveCount(0);
  const words = (await page.inputValue('#call-text')).split(' ').slice(0, 3).join(' '); fields = { ...fields, quote: words };
  await page.click('#read'); await expect(page.locator('#second-out mark')).toHaveText(words); await expect(page.locator('#sim-ok')).toBeDisabled();
  await page.locator('#second-out button').click(); await expect(page.locator('#ai')).toContainText('your choice'); await expect(page.locator('#approve')).toBeDisabled();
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
