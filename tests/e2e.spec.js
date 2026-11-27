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

test('print: grams and bed flags', async ({ page }) => {
  await page.goto('./#print');
  await expect(page.locator('.stats')).toContainText('1,303 g');
  await expect(page.locator('.stats')).toContainText('2,045 g');
  await expect(page.locator('.pill.bad')).toHaveCount(0);
});
