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
  const { PAGES: GROUPS } = await import('../src/data/pages.js'), tabs = GROUPS.flatMap(([, l]) => l.map(([id]) => id));
  for (const l of links) {
    const u = new URL(l), body = await (await request.get(u.href.split('#')[0])).text();
    if (u.pathname.endsWith('explore.html')) { expect(body).toContain('data-pages="aegis"'); expect(tabs).toContain(u.hash.slice(1)); }
    else if (!u.hash) expect(body).toMatch(/Apex Aerodynamics|Aegis/);
  }
  expect(errors).toEqual([]);
});

test('company: an old link to an explorer tab still opens that tab', async ({ page }) => {
  await page.goto('./#parts');
  await expect(page).toHaveURL(/explore\.html#parts$/);
  await expect(page.locator('#view-parts')).toBeVisible();
});

test('aegis: menu opens by click, closes with Escape, and works on a phone', async ({ page }) => {
  await page.goto('./aegis.html');
  const b = page.getByRole('button', { name: 'Explore', exact: true }), dock = page.locator('.drop').getByRole('link', { name: /^Dock/ });
  await expect(dock).toBeHidden();
  await b.click(); await expect(dock).toBeVisible();
  await page.keyboard.press('Escape'); await expect(dock).toBeHidden(); await expect(b).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click(); await b.click(); await expect(dock).toBeVisible();
});

test('company: reduced motion shows everything at once, with final numbers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const r = await page.evaluate(() => ({ hidden: [...document.querySelectorAll('[data-rise]')].filter((e) => getComputedStyle(e).opacity !== '1').length, n: [...document.querySelectorAll('[data-count]')].every((e) => e.textContent === e.dataset.count) }));
  expect(r).toEqual({ hidden: 0, n: true });
});

test('aegis: the match follows the same weights as the rest of the site', async ({ page }) => {
  await page.goto('./aegis.html');
  const out = page.locator('.fit article'); await page.getByRole('button', { name: 'Overdose response' }).click();
  await expect(out.nth(0)).toContainText('Standard kit fits'); await expect(out.nth(1)).toContainText('Light kit fits'); // lighter module: the 4TD fits the one-spray kit
  await page.getByRole('button', { name: 'Flotation' }).click();
  await expect(out.nth(0)).toContainText('Light kit fits'); await expect(out.nth(1)).toContainText('Refused');
});

/** Scrolls so that chapter n of the 3D stage is in the middle of the screen. */
const chapter = (page, n) => page.evaluate((i) => { const r = document.querySelectorAll('.ch')[i].getBoundingClientRect(); scrollTo({ top: scrollY + (r.top + r.bottom) / 2 - innerHeight / 2, behavior: 'instant' }); }, n);

test('home 3D: the model loads, turns as you scroll, and stops drawing off screen', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./');
  await expect(page.locator('.show-stage')).toHaveClass(/live/);
  const c = page.locator('.show-stage canvas'), frames = () => c.evaluate((e) => +e.dataset.frames);
  await expect(c).toHaveAttribute('data-active', '0'); // settles when nothing moves
  const a = await frames(); await chapter(page, 2);
  await expect.poll(frames).toBeGreaterThan(a);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(c).toHaveAttribute('data-active', '0');
  const b = await frames(); await page.waitForTimeout(600); expect(await frames()).toBe(b);
});

test('home 3D: all five drones can be chosen, and the text matches the fleet data', async ({ page }) => {
  test.setTimeout(120000);
  const { LINEUP } = await import('../src/data/lineup.js');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./');
  await expect(page.locator('.show-stage')).toHaveClass(/live/); await chapter(page, 3);
  expect(LINEUP.length).toBe(5);
  for (const d of LINEUP) {
    const b = page.getByRole('button', { name: d.name, exact: true }); await b.click();
    await expect(b).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('[data-about]')).toContainText(d.verdict);
    await expect(page.locator('.show-stage canvas')).toHaveAttribute('data-drone', d.id);
  }
});

test('home 3D: without WebGL the picture stays and the drone facts still work', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await page.goto('./'); await page.waitForTimeout(1500);
  await expect(page.locator('.show-stage canvas')).toHaveCount(0); await expect(page.locator('.show-stage img')).toBeVisible(); await expect(page.locator('.turns')).toBeHidden();
  await page.getByRole('button', { name: 'Parrot ANAFI USA' }).click(); await expect(page.locator('[data-about]')).toContainText('Our module is too heavy for it');
});

test('home: the officer section has exactly two buttons and both open', async ({ page, request }) => {
  await page.goto('./');
  const links = page.locator('#officers a.btn'); await expect(links).toHaveCount(2);
  for (const a of await links.all()) expect((await request.get(await a.evaluate((e) => e.href.split('#')[0]))).ok()).toBe(true);
});

test('aegis 3D: the module draws while you scroll, rests when you stop, and follows the chosen emergency', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./aegis.html');
  await expect(page.locator('.show-stage')).toHaveClass(/live/);
  const c = page.locator('.show-stage canvas'), frames = () => c.evaluate((e) => +e.dataset.frames);
  await expect(c).toHaveAttribute('data-active', '0');
  const a = await frames(); await chapter(page, 1); await expect.poll(frames).toBeGreaterThan(a); await expect(c).toHaveAttribute('data-active', '0');
  await chapter(page, 3); await expect(c).toHaveAttribute('data-active', '0');
  const b = await frames(); await page.getByRole('button', { name: 'Flotation' }).click(); await expect.poll(frames).toBeGreaterThan(b);
});

test('officer app: the option shows a message, and no page of this site opens the app', async ({ page }) => {
  await page.goto('./explore.html#app'); // the homepage menu changed; the message lives on this page
  const note = page.locator('#view-app [data-officer]');
  await expect(note).toContainText('It does not open from this website'); await expect(note).toContainText('aegis-field-approval.vercel.app'); await expect(note.getByRole('link')).toHaveCount(0);
  for (const u of ['./', './aegis.html', './explore.html#app', './explore.html#open', './explore.html#practice']) {
    await page.goto(u); await page.waitForTimeout(800);
    expect(await page.locator('a[href*="Police"]').count(), u).toBe(0);
  }
});
