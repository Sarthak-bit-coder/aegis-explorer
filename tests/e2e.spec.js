import { test, expect } from '@playwright/test';

const TABS = ['overview', 'dock', 'cartridge', 'swap', 'parts', 'print', 'practice', 'why'];

for (const tab of TABS) {
  test(`${tab}: renders with no console errors`, async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`./#${tab}`);
    await expect(page.locator(`#view-${tab}`)).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `shots/${tab}.png`, fullPage: false });
    expect(errors).toEqual([]);
  });
}

test('parts: totals, filter, ordered tick persists', async ({ page }) => {
  await page.goto('./#parts');
  await expect(page.locator('.stat').first()).toContainText('$497');
  await page.getByLabel('Search parts').fill('servo');
  await expect(page.locator('#p-body tr')).toHaveCount(4);
  await page.getByLabel('Ordered: Micro servo MG90S').check();
  await page.reload();
  await expect(page.getByLabel('Ordered: Micro servo MG90S')).toBeChecked();
});

test('cartridge: list select, explode, see-through, Esc', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#cartridge');
  await page.getByRole('button', { name: /ESP32-C3 microcontroller/ }).click();
  await expect(page.locator('[data-detail]')).toContainText('Electronics tray');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'shots/cartridge-selected.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-detail]')).toContainText('Select a part');
  await page.getByRole('button', { name: 'See-through' }).click();
  await page.getByLabel('Explode amount').fill('100');
  await page.getByRole('button', { name: 'Labels' }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/cartridge-exploded.png' });
  expect(errors).toEqual([]);
});

test('dock: deep link selects a part; explode; measurements', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#dock/lift-carriage');
  await expect(page.locator('[data-detail]')).toContainText('Lift carriage platform');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/dock-selected.png' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Measure' }).click();
  await page.getByRole('button', { name: 'Labels' }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/dock-measure.png' });
  await page.getByRole('button', { name: 'Measure' }).click();
  await page.getByLabel('Explode amount').fill('100');
  await page.getByLabel('Explode amount').dispatchEvent('change');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: 'shots/dock-exploded.png' });
  expect(errors).toEqual([]);
});

test('print: grams and bed flags', async ({ page }) => {
  await page.goto('./#print');
  await expect(page.locator('.stats')).toContainText('1,303 g');
  await expect(page.locator('.stats')).toContainText('2,045 g');
  await expect(page.locator('.pill.bad')).toHaveCount(0);
});

test('swap: steps advance, NFC card shows, reset', async ({ page }) => {
  test.setTimeout(150000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#swap');
  await expect(page.locator('[data-cap]')).toContainText('landed');
  for (let n = 0; n < 5; n++) await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.locator('[data-count]')).toHaveText('Step 6 of 8');
  await expect(page.locator('[data-card]')).toContainText('Pass');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: 'shots/swap-nfc.png' });
  await page.getByRole('button', { name: 'Next step' }).click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: 'shots/swap-seat.png' });
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('[data-count]')).toHaveText('Step 1 of 8');
  expect(errors).toEqual([]);
});
test('practice: full overdose call, forged token rejected, release only after launch', async ({ page }) => {
  await page.goto('./#practice');
  const log = page.locator('[data-log]');
  await page.getByRole('button', { name: 'Release', exact: true }).click();
  await expect(log).toContainText('Release ignored');
  await page.getByRole('button', { name: 'Run AI' }).click();
  await expect(page.locator('[data-ai]')).toContainText('Overdose response');
  await page.getByRole('button', { name: 'Check and load' }).click();
  await expect(log).toContainText('NAL-01: blocked');
  await expect(log).toContainText('NAL-02 loaded');
  await page.getByRole('button', { name: 'Approve launch' }).click();
  await page.getByRole('button', { name: 'Try a forged token' }).click();
  await expect(log).toContainText('Forged token rejected');
  await page.getByRole('button', { name: 'Send token to cartridge' }).click();
  await expect(log).toContainText('armed its latch');
  await page.getByRole('button', { name: 'Launch', exact: true }).click();
  await page.getByRole('button', { name: 'Release', exact: true }).click();
  await expect(log).toContainText('pouch released');
  await page.screenshot({ path: 'shots/practice-done.png', fullPage: true });
  await page.getByRole('button', { name: /Unclear call/ }).click();
  await page.getByRole('button', { name: 'Run AI' }).click();
  await expect(page.locator('[data-ai]')).toContainText('No recommendation');
});
test('keyboard: tab to a nav link, open Cartridge, arrow through the part list', async ({ page }) => {
  await page.goto('./#overview');
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab'); // brand
  await page.keyboard.press('Tab'); // Overview
  await page.keyboard.press('Tab'); // Dock
  await page.keyboard.press('Tab'); // Cartridge
  await expect(page.locator(':focus')).toHaveText('Cartridge');
  await page.keyboard.press('Enter');
  await expect(page.locator('#view-cartridge')).toBeVisible();
  await page.locator('[data-list] button').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(':focus')).toContainText('Label sticker');
  await expect(page.locator('#view-cartridge [data-detail]')).toContainText('Label sticker');
  await page.keyboard.press('Escape');
  await expect(page.locator('#view-cartridge [data-detail]')).toContainText('Select a part');
});

test('mobile: dock bottom sheet and tabs fit', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#dock');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/mobile-dock.png' });
  await expect(page.locator('#view-dock [data-side]')).toHaveClass(/collapsed/);
  await page.getByRole('button', { name: 'Parts', exact: true }).click();
  await expect(page.locator('#view-dock [data-side]')).not.toHaveClass(/collapsed/);
});

test('no WebGL: message shows and tables still work', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : orig.call(this, type, ...a); };
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#dock');
  await expect(page.locator('#view-dock .nogl')).toBeVisible();
  await page.getByRole('button', { name: /Lift carriage platform/ }).click();
  await expect(page.locator('#view-dock [data-detail]')).toContainText('140 x 80');
  await page.goto('./#parts');
  await expect(page.locator('#p-body tr').first()).toBeVisible();
  expect(errors).toEqual([]);
});