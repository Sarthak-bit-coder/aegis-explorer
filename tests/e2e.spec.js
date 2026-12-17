import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** View toggles (X-ray, Edges, Labels, Measure, Section) and group chips sit behind disclosures. */
async function openView(page, view) {
  const b = page.locator(`#view-${view} [data-viewbtn]`);
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
}
async function openGroups(page, view) {
  const d = page.locator(`#view-${view} details.groups-d`);
  if (!(await d.getAttribute('open') !== null)) await d.locator('summary').click();
}

const TABS = ['overview', 'dock', 'drone', 'cartridge', 'modules', 'swap', 'parts', 'print', 'wiring', 'engineering', 'app', 'practice', 'safety', 'why', 'prior', 'open', 'canvas', 'money', 'limits'];

for (const tab of TABS) {
  test(`${tab}: renders with no console errors`, async ({ page }) => {
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`./explore.html#${tab}`);
    await expect(page.locator(`#view-${tab}`)).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `shots/${tab}.png`, fullPage: false });
    expect(errors).toEqual([]);
  });
}

test('parts: totals, filter, ordered tick persists', async ({ page }) => {
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts .ledger')).toContainText('$439.94');
  await page.getByLabel('Search parts').fill('servo');
  await expect(page.locator('#p-body tr')).toHaveCount(8);
  await page.getByLabel('Ordered: MG90S micro servo').check();
  await page.reload();
  await expect(page.getByLabel('Ordered: MG90S micro servo')).toBeChecked();
});

test('cartridge: list select, explode, see-through, Esc', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#cartridge');
  await page.getByRole('button', { name: /ESP32-C3 microcontroller/ }).click();
  await expect(page.locator('[data-detail]')).toContainText('Foam tape on the tub floor');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'shots/cartridge-selected.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-detail]')).toContainText('Select a part');
  await page.getByRole('button', { name: 'See-through' }).click();
  await page.getByLabel('Explode amount').fill('100');
  await openView(page, 'cartridge');
  await page.getByRole('button', { name: 'Labels' }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/cartridge-exploded.png' });
  expect(errors).toEqual([]);
});

test('dock: deep link selects a part; explode; measurements', async ({ page }) => {
  test.setTimeout(300000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock/lift-carriage');
  await expect(page.locator('[data-detail]')).toContainText('Lift carriage');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/dock-selected.png' });
  await page.keyboard.press('Escape');
  await openView(page, 'dock');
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

test('real CAD: the model draws, and the STEP files and the order list are linked', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#cad');
  await expect(page.locator('#view-cad .view-head h1')).toHaveText('Real CAD');
  await expect(page.locator('#cad-stage canvas')).toBeVisible();
  await expect(page.locator('#cad-note')).toHaveCount(0, { timeout: 30000 }); // gone once the GLB has loaded
  for (const f of ['aegis-full-assembly.step.zip', 'aegis-module.step']) expect((await page.request.get(`./cad/${f}`)).ok(), f).toBe(true);
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts a[href^="https://claude.ai/artifact/"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('print: grams of each plastic', async ({ page }) => {
  await page.goto('./explore.html#print');
  await expect(page.locator('#view-print .ledger')).toContainText('726 g');
  await expect(page.locator('#view-print .ledger')).toContainText('820 g');
  await expect(page.locator('.pill.bad')).toHaveCount(0);
});
test('print: page header like every page, and every print offers its STL', async ({ page }) => {
  await page.goto('./explore.html#print');
  await expect(page.locator('#view-print .view-head h1')).toHaveText('Print');
  const links = page.locator('#view-print a[href$=".stl"]');
  await expect(links).toHaveCount(39); // 37 parts and the two test pieces
  for (const h of await links.evaluateAll((as) => as.map((a) => a.href))) expect((await page.request.get(h)).ok(), h).toBe(true);
});
test('parts: totals read as one ledger line, ticks still add up', async ({ page }) => {
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts .ledger')).toContainText('$99 optional');
  await expect(page.locator('#view-parts .stat')).toHaveCount(0);
  await expect(page.locator('#p-ordered')).toHaveText('$0');
});

test('swap: steps advance, NFC card shows, reset', async ({ page }) => {
  test.setTimeout(150000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#swap');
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
  await page.goto('./explore.html#practice');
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
test('keyboard: open the Explore menu, go to Cartridge, arrow through the part list', async ({ page }) => {
  await page.goto('./explore.html#overview');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab'); // skip link, logo, Explore
  await expect(page.locator(':focus')).toContainText('Explore');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab'); // Dock, Drone, Cartridge
  await expect(page.locator(':focus')).toContainText('Cartridge');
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

test('mobile: dock bottom sheet fits', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./explore.html#dock');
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
  await page.goto('./explore.html#dock');
  await expect(page.locator('#view-dock .nogl')).toBeVisible();
  await page.getByRole('button', { name: /Lift carriage/ }).click();
  await expect(page.locator('#view-dock [data-detail]')).toContainText('209 mm');
  await page.goto('./explore.html#parts');
  await expect(page.locator('#p-body tr').first()).toBeVisible();
  expect(errors).toEqual([]);
});
test('cartridge canvas: click picks a part, a drag turns the model, and Pull parts out lets a drag detach one', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#cartridge');
  const canvas = page.locator('#view-cartridge canvas');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(1500);
  const box = await canvas.boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height * 0.42;
  await page.mouse.click(cx, cy);
  await expect(page.locator('#view-cartridge [data-detail] .d-name')).toBeVisible();
  const picked = await page.locator('#view-cartridge [data-detail] .d-name').innerText();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  // A drag on a part turns the model; with Pull parts out on, it pulls the part and the part floats with a leader line
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 160, cy, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(600);
  expect(await page.locator('#view-cartridge [data-picked]').isHidden()).toBe(true);
  await page.locator('#view-cartridge [data-pull]').click();
  await expect(page.locator('#view-cartridge [data-hint]')).toContainText('Drag a part to pull it out');
  await page.locator('#view-cartridge [data-preset="3D"]').click(); await page.waitForTimeout(1200);
  await page.mouse.move(cx, cy); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(cx + i * 4, cy - i * 22);
  await page.mouse.up();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/cartridge-dragged.png' });
  // Short drag on the same spot: snaps back
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 3, cy - 8, { steps: 3 }); await page.mouse.up();
  // Empty-space drag orbits the camera
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await page.mouse.move(box.x + 220, box.y + 60, { steps: 8 }); await page.mouse.up();
  await openView(page, 'cartridge');
  for (const n of ['X-ray', 'Edges']) await page.getByRole('button', { name: n, exact: true }).click();
  await openGroups(page, 'cartridge');
  await page.locator('#view-cartridge [data-g="housing"]').click();
  for (const n of ['Front', 'Side', 'Top', '3D']) await page.locator(`#view-cartridge [data-preset="${n}"]`).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/cartridge-toggles.png' });
  await page.getByRole('button', { name: 'Reset all' }).click();
  expect(picked.length).toBeGreaterThan(3);
  expect(errors).toEqual([]);
});

test('parts: CSV export has a header and every row', async ({ page }) => {
  await page.goto('./explore.html#parts');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV' }).click()]);
  expect(dl.suggestedFilename()).toBe('aegis-parts.csv');
  const text = readFileSync(await dl.path(), 'utf8');
  const lines = text.trim().split(/\r?\n/);
  expect(lines[0]).toContain('"Item"');
  const rows = await page.locator('#view-parts table.parts-table tbody tr').count();
  expect(lines.length).toBe(1 + rows); // header + one line per table row
});
test('dark by default, and a saved light pick still works', async ({ page }) => {
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto('./explore.html#overview');
  await expect.poll(bg).toBe('rgb(8, 11, 18)');
  await page.locator('#theme').click();
  await expect.poll(bg).toBe('rgb(255, 255, 255)');
  await page.reload();
  await expect.poll(bg).toBe('rgb(255, 255, 255)');
});
test('dark theme: dock and parts render', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('aegis-theme', 'dark'));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'shots/dark-dock.png' });
  await page.goto('./explore.html#parts');
  await page.screenshot({ path: 'shots/dark-parts.png' });
  expect(errors).toEqual([]);
});
test('dock: mechanisms, optional parts, section cut and build mode', async ({ page }) => {
  test.setTimeout(300000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock');
  await expect(page.locator('#view-dock .mech')).toBeVisible();
  await openGroups(page, 'dock');
  await page.locator('#view-dock [data-g="optional"]').click();
  await page.getByLabel('Lift height in millimetres').fill('180');
  await page.getByRole('button', { name: 'Turn carousel forward one slot' }).click();
  await expect(page.locator('[data-slot-out]')).toHaveText('Slot 1 under lift');
  await page.waitForTimeout(2000);
  await page.locator('#view-dock canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/dock-mechanisms.png' });
  await openView(page, 'dock');
  await page.getByRole('button', { name: 'Section' }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'shots/dock-section.png' });
  await page.getByRole('button', { name: 'Section' }).click();
  await page.getByRole('button', { name: 'Build it' }).click();
  await expect(page.locator('[data-bcap]')).toContainText('Step 1 of');
  for (let i = 0; i < 14; i++) await page.getByRole('button', { name: 'Next build step' }).click();
  await expect(page.locator('[data-bcap]')).toContainText('Step 15 of');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/dock-build.png' });
  await page.getByRole('button', { name: 'Reset all' }).click();
  expect(errors).toEqual([]);
});

test('cartridge: payload picker swaps the contents', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#cartridge');
  await page.locator('#view-cartridge [data-pick="3"]').click(); // the picker appears once the parts have loaded
  await expect(page.locator('#view-cartridge [data-pick="3"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Explode amount').fill('100');
  await page.getByLabel('Explode amount').dispatchEvent('change');
  await page.waitForTimeout(2000);
  await page.locator('#view-cartridge canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/cartridge-flotation.png' });
  expect(errors).toEqual([]);
});
test('wiring: diagram and harness in 3D', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./explore.html#wiring');
  await expect(page.locator('.wiring-svg').first()).toBeVisible();
  await page.screenshot({ path: 'shots/wiring-full.png', fullPage: true });
  await page.goto('./explore.html#dock/wiring');
  await expect(page.locator('#view-dock [data-detail]')).toContainText('harness');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: 'shots/dock-wiring.png' });
});
test('detail close-ups: dock electronics and cartridge interior', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./explore.html#dock/controller');
  await page.waitForTimeout(2500);
  await page.locator('#view-dock canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/detail-pi.png' });
  await page.goto('./explore.html#cartridge');
  await page.getByRole('button', { name: 'See-through', exact: true }).click();
  await page.waitForTimeout(2000);
  await page.locator('#view-cartridge canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/detail-cartridge.png' });
});
test('dock: the drone mount can be selected under the X10', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock');
  await page.goto('./explore.html#dock/adapter-plate');
  await expect(page.locator('#view-dock [data-detail]')).toContainText('latch');
  await page.waitForTimeout(2200);
  await page.locator('#view-dock canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/x10-bracket.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'shots/x10-dock.png' });
  expect(errors).toEqual([]);
});test('drone: bracket options, module latch and weight check', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#drone');
  const view = page.locator('#view-drone');
  await expect(view.locator('[data-weight]')).toContainText('213 g');
  await page.waitForTimeout(1500);
  await view.locator('canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/drone.png' });
  await view.getByRole('button', { name: 'Flotation' }).click();
  await view.getByRole('button', { name: 'Release module' }).click();
  await expect(view.locator('[data-weight]')).toContainText('0 g');
  await view.getByRole('button', { name: 'Fold arms' }).click();
  await page.waitForTimeout(2000);
  await view.locator('canvas').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'shots/drone-folded.png' });
  await page.goto('./explore.html#drone/x10-saddle');
  await expect(view.locator('[data-detail]')).toContainText('guess until we measure');
  expect(errors).toEqual([]);
});
test('ui: overview build links carry live facts, Ctrl+K search jumps to a part', async ({ page }) => {
  test.setTimeout(180000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#overview');
  const build = page.locator('[data-build]');
  await expect(build.getByRole('link', { name: /Parts/ })).toContainText('$440');
  await expect(build.getByRole('link', { name: /Print/ })).toContainText('1,546 g');
  await expect(build.getByRole('link', { name: /Wiring/ })).toContainText('21');
  await build.getByRole('link', { name: /Parts/ }).click();
  await expect(page.locator('#view-parts')).toBeVisible();
  await page.goto('./explore.html#overview');
  await page.keyboard.press('Control+k');
  await expect(page.locator('dialog.palette')).toBeVisible();
  await page.keyboard.type('lift carriage');
  await expect(page.locator('.palette [aria-selected=true]')).toContainText('Lift carriage');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#dock\/lift-carriage$/);
  await expect(page.locator('#view-dock [data-detail]')).toContainText('Lift carriage');
  expect(errors).toEqual([]);
});
test('motion: titles are static text, rise once and then stay still', async ({ page }) => {
  await page.goto('./explore.html#overview');
  await expect(page.locator('#view-overview h1')).toBeVisible();
  expect(await page.locator('main h1 .w').count()).toBe(0);
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts h1')).toBeVisible();
  await page.goto('./explore.html#overview');
  await expect(page.locator('#view-overview h1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.getAnimations() // scroll-linked ones are never 'finished', so only count those on the clock
    .filter((a) => a.timeline === document.timeline && a.playState === 'running' && a.effect?.target?.matches?.('#view-overview h1, #view-overview h1 *')).length)).toBe(0);
});
test('motion: reduced motion stops every animation, pseudo-elements included', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL });
  const page = await ctx.newPage();
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts h1')).toBeVisible();
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName || a.transitionProperty));
  expect(running).toEqual([]);
  await ctx.close();
});
test('chrome: one airflow background canvas, no stage corners, cursor glow or glass blur', async ({ page }) => {
  await page.goto('./explore.html#dock');
  await expect(page.locator('#view-dock canvas')).toBeVisible();
  expect(await page.locator('canvas.bg-field').count()).toBe(1);
  await expect(page.locator('canvas.bg-field')).toHaveAttribute('aria-hidden', 'true');
  const found = await page.evaluate(() => {
    const stage = document.querySelector('#view-dock .stage');
    const s = getComputedStyle(stage), before = getComputedStyle(stage, '::before');
    const blurred = [...document.querySelectorAll('*')].filter((el) => {
      const c = getComputedStyle(el); return (c.backdropFilter && c.backdropFilter !== 'none');
    }).map((el) => el.className);
    return { image: s.backgroundImage, corners: before.content, blurred };
  });
  expect(found.image).toBe('none');
  expect(found.corners === 'none' || found.corners === 'normal').toBe(true);
  expect(found.blurred).toEqual([]);
});
test('icons: controls use drawn icons, not glyph text; no focus ring around main after a search jump', async ({ page }) => {
  test.setTimeout(180000);
  const glyphs = /[◀▶←→☀☾▲▼]/;
  for (const v of ['dock', 'swap']) {
    await page.goto(`./explore.html#${v}`);
    await expect(page.locator(`#view-${v} h1`)).toBeVisible();
    const texts = await page.locator('button').allTextContents();
    expect(texts.filter((t) => glyphs.test(t))).toEqual([]);
  }
  await expect(page.locator('#theme svg')).toBeVisible();
  const sortArrow = await page.evaluate(() => { const b = document.createElement('th'); b.setAttribute('aria-sort', 'ascending'); b.innerHTML = '<button>x</button>'; document.body.append(b); return getComputedStyle(b.querySelector('button'), '::after').content; });
  expect(glyphs.test(sortArrow)).toBe(false);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('lift carriage');
  await expect(page.locator('.palette [aria-selected=true]')).toContainText('Lift carriage');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#dock\/lift-carriage$/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')).outlineStyle)).toBe('none');
});
test('parts: only the sorted column shows a sort mark', async ({ page }) => {
  await page.goto('./explore.html#parts');
  await expect(page.locator('#view-parts table.parts-table')).toBeVisible();
  const marks = await page.evaluate(() => [...document.querySelectorAll('#view-parts th[aria-sort] button')]
    .map((b) => [b.closest('th').getAttribute('aria-sort'), getComputedStyle(b, '::after').content]));
  const unsortedWithMark = marks.filter(([s, c]) => s === 'none' && c !== 'none' && c !== 'normal');
  expect(unsortedWithMark).toEqual([]);
  expect(marks.some(([s, c]) => s !== 'none' && c !== 'none')).toBe(true);
});

test('links: a mangled link still opens a tab instead of a blank page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock/%E0');
  await expect(page.locator('#view-dock h1')).toBeVisible();
  await page.goto('./explore.html#dock/a%22b');
  await expect(page.locator('#view-dock [data-detail]')).toBeVisible();
  expect(errors).toEqual([]);
});
test('scroll: claim cards slide in and build numbers count up to their real values', async ({ page }) => {
  await page.goto('./explore.html#overview');
  const facts = page.locator('[data-build] b[data-count]');
  await expect(facts.first()).toBeVisible();
  const card = page.locator('#view-overview .feature').last();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/(^| )in( |$)/);
  await expect(card).toHaveCSS('opacity', '1');
  for (const b of await facts.all()) {
    const real = await b.locator('.sr-only').textContent();
    await expect(b.locator('[aria-hidden]')).toHaveText(real);
  }
});
test('scroll: reduced motion shows every card at once, nothing hidden', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL });
  const page = await ctx.newPage();
  await page.goto('./explore.html#overview');
  await expect(page.locator('#view-overview h1')).toBeVisible();
  expect(await page.locator('[data-reveal]').count()).toBe(0);
  await ctx.close();
});

test('top bar: pointing opens a menu, a page opens from it, Escape closes it', async ({ page }) => {
  await page.goto('./explore.html#overview');
  const build = page.locator('.bar .menu').nth(1), button = build.getByRole('button');
  await expect(page.locator('.bar .menu > button')).toHaveText([/Explore/, /Build/, /Use/, /The case/]);
  await expect(build.locator('.drop')).toBeHidden();
  await button.hover();
  await expect(build.locator('.drop a')).toHaveCount(5);
  await expect(build.locator('.drop')).toBeVisible();
  await button.click(); // a click after pointing must not shut it again
  await expect(build.locator('.drop')).toBeVisible();
  await build.getByRole('link', { name: /Wiring/ }).click();
  await expect(page.locator('#view-wiring h1')).toBeVisible();
  await expect(page.locator('#view-overview')).toBeHidden();
  await expect(build).toHaveClass(/here/);
  await expect(page.locator('.bar [aria-current=page]')).toHaveText(/Wiring/);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.mouse.move(10, 600);
  await button.focus(); await page.keyboard.press('Enter');
  await expect(build.locator('.drop')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(build.locator('.drop')).toBeHidden();
  await expect(button).toBeFocused();
});
test('top bar: quick clicks end on the last page picked', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#overview');
  await page.evaluate(async () => { for (const id of ['money', 'safety', 'why']) { location.hash = id; await new Promise((r) => setTimeout(r, 60)); } });
  await expect(page.locator('#view-why h1')).toBeVisible();
  await expect(page.locator('.view:not([hidden])')).toHaveCount(1);
  expect(errors).toEqual([]);
});
test('top bar: phones get one button, and nothing runs off the side', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, baseURL });
  const page = await ctx.newPage();
  await page.goto('./explore.html#overview');
  await expect(page.locator('.links')).toBeHidden();
  await page.getByRole('button', { name: 'Open menu' }).tap();
  await page.getByRole('button', { name: 'Use', exact: true }).tap();
  await page.getByRole('link', { name: /^Safety/ }).tap();
  await expect(page.locator('#view-safety h1')).toBeVisible();
  await expect(page.locator('.links')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await ctx.close();
});
test('company bar leads with Aegis, and the Aegis homepage menus open explorer pages', async ({ page }) => {
  await page.goto('./index.html');
  const links = page.locator('.bar .links > *'); await expect(links).toHaveCount(6);
  expect((await links.allInnerTexts()).map((t) => t.split('\n')[0].trim())).toEqual(['Aegis', 'Officer app', 'GitHub', 'Open source', 'About us', 'Our team']);
  await links.first().click(); await expect(page).toHaveURL(/aegis\.html$/);
  await page.locator('.bar .menu').nth(2).hover();
  await page.locator('.bar').getByRole('link', { name: /Practice run/ }).click();
  await expect(page.locator('#view-practice h1')).toBeVisible();
  await page.locator('.bar .logo').click(); await expect(page).toHaveURL(/aegis\.html$/);
});

test('modules: the 4TD refuses bleed control and cannot take light overdose either; no missing pictures', async ({ page }) => {
  await page.goto('./explore.html#modules');
  const view = page.locator('#view-modules');
  await expect(view).toContainText('Cannot take this call');
  await view.getByRole('button', { name: 'Overdose response' }).click();
  await expect(view).toContainText('Cannot take this call');
  for (const t of ['modules', 'overview', 'engineering', 'app']) {
    await page.goto(`./explore.html#${t}`);
    const imgs = page.locator(`#view-${t} img`);
    await expect(imgs.first()).toBeAttached();
    for (const im of await imgs.all()) { if (!(await im.isVisible())) continue; await im.scrollIntoViewIfNeeded(); await expect.poll(() => im.evaluate((e) => e.naturalWidth)).toBeGreaterThan(0); }
  }
});
test('3D: step through parts, show everything, and a hidden part comes into view when it is picked', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./explore.html#drone');
  const view = page.locator('#view-drone'), bar = view.locator('[data-picked]');
  await expect(view.locator('.mech').first()).toBeVisible();
  await view.locator('[data-id="drone-body"]').click();
  await expect(bar).toContainText('drone body');
  await bar.getByRole('button', { name: 'Next part' }).click();
  await expect(bar).toContainText('Folding arms');
  await view.locator('[data-id="any-saddle"]').click();
  await expect(view.locator('[data-drone="any"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(bar).toContainText('Saddle, universal');
  await expect(view.locator('[data-weight]')).toContainText('no limit to check');
  await bar.getByRole('button', { name: 'Show everything' }).click();
  await expect(bar).toBeHidden();
  await page.goto('./explore.html#dock');
  await expect(page.locator('#view-dock .mech')).toBeVisible();
  await page.locator('#view-dock [data-id="opt-display"]').click();
  await expect(page.locator('#view-dock [data-g="optional"]')).toHaveAttribute('aria-pressed', 'true');
});
test('dock: the front window lifts out, Reset all puts it back', async ({ page }) => {
  test.setTimeout(180000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./explore.html#dock');
  await expect(page.locator('#view-dock .mech')).toBeVisible();
  const door = page.locator('[data-door]');
  await expect(page.locator('[data-door-out]')).toHaveText('In place');
  await door.click();
  await expect(page.locator('[data-door-out]')).toHaveText('Out');
  await expect(page.locator('[data-door]')).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'shots/dock-door-open.png' });
  await page.getByRole('button', { name: 'Reset all' }).click();
  await expect(page.locator('[data-door-out]')).toHaveText('In place');
  await expect(page.locator('[data-door]')).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('downloads: a part offers its STL and the zip holds every print file', async ({ page }) => {
  await page.goto('./explore.html#dock/lift-carriage');
  const link = page.locator('#view-dock [data-detail] a[href$="stl/lift-carriage.stl"]');
  await expect(link).toBeVisible();
  await expect(link).toHaveText(/STL/);
  const stl = await page.request.get((await link.getAttribute('href')) || '');
  expect(stl.ok()).toBe(true);
  const head = (await stl.body()).subarray(0, 80).toString('latin1');
  expect(head).toContain('Aegis');                                  // binary STL header carries the ownership notice
  await page.goto('./explore.html#parts');
  const zip = page.getByRole('link', { name: /Download the print and cutting files/ });
  await expect(zip).toBeVisible();
  const z = await page.request.get((await zip.getAttribute('href')) || '');
  expect(z.ok()).toBe(true);
  const bytes = await z.body();
  expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK');
  const names = [...bytes.toString('latin1').matchAll(/PK\x01\x02[\s\S]{42}([\w.-]+?\.stl)/g)].map((m) => m[1]); // the zip's own list of files
  expect(new Set(names).size).toBe(39);
});
