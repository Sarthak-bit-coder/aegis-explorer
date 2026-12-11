// Browser run of the fleet readiness page and its link to the approval page. The date is fixed with ?today= so results do not drift.
// (tests/police.spec.js covers the approval page; tests/fleet.test.js covers the rules without a browser.)
import { test, expect } from '@playwright/test';

const FLEET = 'Module/Police%20app%20software/fleet.html?today=2026-12-08';
const APPROVE = 'Module/Police%20app%20software/';

test('fleet page: loads with no console errors and shows every module on both drones', async ({ page }) => {
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await page.goto(FLEET);
  await expect(page.locator('#grid tbody tr')).toHaveCount(10);
  await expect(page.locator('#grid thead')).toContainText('Skydio X10');
  await expect(page.locator('#grid thead')).toContainText('DJI Matrice 4TD');
  await expect(page.locator('#today')).toContainText('2026-12-08');
  expect(errs).toEqual([]);
});

test('fleet page: verdicts are words as well as colours, with the reason', async ({ page }) => {
  await page.goto(FLEET);
  const row = (id) => page.locator('#grid tbody tr', { has: page.locator(`th:has-text("${id}")`) });
  await expect(row('NAL-02')).toContainText('GO');
  await expect(row('NAL-01')).toContainText('BLOCKED');
  await expect(row('NAL-01')).toContainText('expiry');
  await expect(row('COM-01')).toContainText('charge');
  await expect(row('FLT-01').locator('td').nth(3)).toContainText('mass'); // columns: expiry, charge, X10, 4TD
  await expect(row('FLT-01').locator('td').nth(3)).toContainText('BLOCKED'); // over the 4TD limit
  await expect(row('FLT-01').locator('td').nth(2)).toContainText('BLOCKED'); // 277 g is over the X10's 233 g too
});

test('fleet page: alerts list the expired and the low-charge module', async ({ page }) => {
  await page.goto(FLEET);
  await expect(page.locator('#alerts')).toContainText('NAL-01 expired');
  await expect(page.locator('#alerts')).toContainText('COM-01 is at 41 %');
});

test('fleet page: an agency can turn expiry into a warning, and it survives a reload', async ({ page }) => {
  await page.goto(FLEET);
  await page.selectOption('#pol-expiry', 'warn');
  await page.click('#pol-save');
  await expect(page.locator('#pol-out')).toContainText('Saved');
  const row = page.locator('#grid tbody tr', { has: page.locator('th:has-text("NAL-01")') });
  await expect(row).toContainText('WARN');
  await page.reload();
  await expect(page.locator('#pol-expiry')).toHaveValue('warn');
  await expect(page.locator('#grid tbody tr', { has: page.locator('th:has-text("NAL-01")') })).toContainText('WARN');
});

test('fleet page: nonsense rules are refused and not saved', async ({ page }) => {
  await page.goto(FLEET);
  await page.fill('#pol-min', '0');
  await page.click('#pol-save');
  await expect(page.locator('#pol-out')).toContainText('minCharge');
  await page.fill('#pol-min', '50'); await page.fill('#pol-warn', '80');
  await page.click('#pol-save');
  await expect(page.locator('#pol-out')).toContainText('warnCharge');
});

test('fleet page: the recommender names the drone and module, says why, and explains refusals', async ({ page }) => {
  await page.goto(FLEET);
  await page.selectOption('#pair-type', 'FLT');
  await page.click('#pair-go');
  await expect(page.locator('#pair-out')).toContainText('No drone and module of this type can launch'); // flotation is too heavy for both
  await page.selectOption('#pair-type', 'NAL');
  await page.fill('#pair-lat', '37.5440'); await page.fill('#pair-lon', '-121.9885'); // at the 4TD's dock
  await page.click('#pair-go');
  await expect(page.locator('#pair-out p').first()).toContainText('Matrice 4TD'); // closer, and the Lite module is light enough for it
  await expect(page.locator('#pair-out')).toContainText('opens the strap by hand');
  await expect(page.locator('#pair-out')).toContainText('Refused'); // NAL-01 is expired
  await page.fill('#pair-lat', '37.5503'); await page.fill('#pair-lon', '-121.9700'); // at the X10's dock
  await page.click('#pair-go');
  await expect(page.locator('#pair-out p').first()).toContainText('Skydio X10');
  await page.fill('#pair-lat', '38.9'); // about 150 km away
  await page.click('#pair-go');
  await expect(page.locator('#pair-out')).toContainText('No drone and module of this type can launch');
  await expect(page.locator('#pair-out')).toContainText('too far to fly there');
});

test('fleet page: drones and kits are compared in tables, with sources', async ({ page }) => {
  await page.goto(FLEET);
  await expect(page.locator('#drones')).toContainText('233 g');
  await expect(page.locator('#drones')).toContainText('85 g');
  await expect(page.locator('#drones a')).toHaveCount(2);
  await expect(page.locator('#kits tbody tr')).toHaveCount(8);
  await expect(page.locator('#kits')).toContainText('no tourniquet');
});

test('approval log: an approval and a rejection on the officer page show up here, with who, and the chain checks out', async ({ page }) => {
  await page.goto(APPROVE);
  await page.uncheck('#use-web');
  await page.fill('#officer', 'badge-4471');
  await page.locator('#samples [data-i="0"]').click();
  await page.click('#analyse');
  await page.click('#sim-ok');
  await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('armed its latch');
  await page.locator('#samples [data-i="0"]').click();
  await page.click('#analyse');
  await page.click('#reject');
  await expect(page.locator('#tok')).toContainText('Rejected');
  await page.getByRole('link', { name: 'Fleet readiness' }).click();
  const rows = page.locator('#audit tbody tr');
  await expect(rows).toHaveCount(3); // the approval is written twice: asked for, then the dock's answer
  await expect(rows.first()).toContainText('REJECTED'); // newest first
  await expect(rows.first()).toContainText('badge-4471');
  await expect(rows.nth(1)).toContainText('APPROVED');
  await expect(rows.nth(1)).toContainText('NAL-02');
  await expect(rows.nth(2)).toContainText('REQUESTED');
  await page.click('#audit-verify');
  await expect(page.locator('#audit-out')).toContainText('Unchanged');
});

test('approval log: editing a stored entry is caught', async ({ page }) => {
  await page.goto(APPROVE);
  await page.uncheck('#use-web');
  await page.fill('#officer', 'badge-1');
  await page.locator('#samples [data-i="0"]').click();
  await page.click('#analyse');
  await page.click('#reject');
  await page.goto(FLEET);
  await page.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem('aegis.audit.v1'));
    rows[0].result = 'approved';
    localStorage.setItem('aegis.audit.v1', JSON.stringify(rows));
  });
  await page.reload();
  await page.click('#audit-verify');
  await expect(page.locator('#audit-out')).toContainText('Changed');
});

test('approval log: a damaged log is reported, and nothing can be approved on top of it', async ({ page }) => {
  await page.goto(APPROVE);
  await page.evaluate(() => localStorage.setItem('aegis.audit.v1', '{broken'));
  await page.uncheck('#use-web');
  await page.fill('#officer', 'badge-1');
  await page.click('#analyse'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('Not confirmed');
  await expect(page.locator('#tok')).not.toContainText('armed its latch');
  await page.goto(FLEET);
  await expect(page.locator('#audit-out')).toContainText('cannot be read');
});

test('security headers: the pages run under the live site\'s content policy with nothing blocked', async ({ page }) => {
  const blocked = []; page.on('console', (m) => /Content Security Policy/i.test(m.text()) && blocked.push(m.text()));
  const res = await page.goto('./explore.html');
  expect(res.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  for (const tab of ['cartridge', 'drone', 'dock', 'parts', 'practice', 'print']) { await page.goto(`./explore.html#${tab}`); await page.waitForTimeout(1500); }
  for (const p of [APPROVE, FLEET, ...['build', 'signin', 'signup', 'report'].map((n) => `${APPROVE}${n}.html`)]) { await page.goto(p); await page.waitForTimeout(400); }
  expect(blocked).toEqual([]);
});
