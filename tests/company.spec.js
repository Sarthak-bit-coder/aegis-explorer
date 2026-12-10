// The company page (index.html) and the Aegis product page (aegis.html).
import { test, expect } from '@playwright/test';

const PAGES = ['./', './aegis.html'];
for (const url of PAGES) test(`company ${url}: no errors, every picture loads, every local link lands, no sideways scroll on a phone`, async ({ page, request }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  for (const im of await page.locator('img').all()) { await im.scrollIntoViewIfNeeded(); await expect.poll(() => im.evaluate((e) => e.naturalWidth)).toBeGreaterThan(0); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const links = await page.locator('a[href]').evaluateAll((as) => [...new Set(as.map((a) => a.href).filter((h) => h.startsWith(location.origin)))]);
  const tabs = ['dock', 'cartridge', 'modules', 'app', 'open', 'engineering', 'safety', 'parts', 'why', 'prior', 'practice', 'money', 'limits', ''];
  for (const l of links) {
    const u = new URL(l), body = await (await request.get(u.href.split('#')[0])).text();
    if (u.pathname.endsWith('explore.html')) { expect(body).toContain('id="tabs"'); expect(tabs).toContain(u.hash.slice(1)); }
    else if (!u.hash) expect(body).toMatch(/Apex Aerodynamics|Aegis Field Approval/);
  }
  expect(errors).toEqual([]);
});

test('company: an old link to an explorer tab still opens that tab', async ({ page }) => {
  await page.goto('./#parts');
  await expect(page).toHaveURL(/explore\.html#parts$/);
  await expect(page.locator('#view-parts')).toBeVisible();
});

test('company: product menu opens by click, closes with Escape, and works on a phone', async ({ page }) => {
  await page.goto('./');
  const b = page.getByRole('button', { name: 'Products' }), dock = page.locator('.drop').getByRole('link', { name: /Aegis Dock/ });
  await expect(dock).toBeHidden();
  await b.click(); await expect(dock).toBeVisible();
  await page.keyboard.press('Escape'); await expect(dock).toBeHidden(); await expect(b).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click(); await expect(dock).toBeVisible();
});

test('company: reduced motion shows everything at once, with final numbers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const r = await page.evaluate(() => ({ hidden: [...document.querySelectorAll('[data-rise]')].filter((e) => getComputedStyle(e).opacity !== '1').length, n: [...document.querySelectorAll('[data-count]')].every((e) => e.textContent === e.dataset.count) }));
  expect(r).toEqual({ hidden: 0, n: true });
});

test('aegis: the match follows the same weights as the rest of the site', async ({ page }) => {
  await page.goto('./aegis.html');
  const out = page.locator('.match article');
  await expect(out.nth(0)).toContainText('Standard module fits'); await expect(out.nth(1)).toContainText('Light module fits');
  await page.getByRole('button', { name: 'Flotation' }).click();
  await expect(out.nth(0)).toContainText('Light module fits'); await expect(out.nth(1)).toContainText('Refused');
});
