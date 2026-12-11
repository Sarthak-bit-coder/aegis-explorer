// The private officer website in a real browser: shut to visitors, opened by an invitation, run by an admin.
import { test, expect } from '@playwright/test';

const AT = 'http://localhost:4184', PW = 'four plain words here';
const fill = async (page) => { await page.fill('#new', PW); await page.fill('#again', PW); await page.click('#join button'); };

test('a visitor gets only the sign-in page, whatever they ask for', async ({ page, request }) => {
  for (const p of ['/', '/fleet.html', '/admin.html', '/?call=INC-4101']) { await page.goto(AT + p); await expect(page).toHaveURL(/\/enter\/\?next=/); await expect(page.locator('h1')).toHaveText('Sign in'); }
  for (const p of ['/assets/x.js', '/api/second-opinion']) expect((await request.get(AT + p, { headers: { accept: '*/*' } })).status()).toBe(401);
  await page.fill('#id', 'nobody'); await page.fill('#password', 'wrong wrong wrong'); await page.click('#signin button'); await expect(page.locator('#out')).toContainText('do not match');
});

test('the admin invites an officer, who joins, launches under their own name and is then blocked', async ({ browser, request }) => {
  const errors = [], open = async () => { const p = await (await browser.newContext()).newPage(); p.on('pageerror', (e) => { if (!/^Transition was/.test(e.message)) errors.push(e.message); }); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); }); return p; };
  const admin = await open(), id = `badge-${Date.now() % 1e6}`;
  await admin.goto(`${AT}/enter/#invite=${await (await request.get(`${AT}/test-admin`)).text()}`); await expect(admin.locator('h1')).toContainText('Welcome'); expect(admin.url()).not.toContain('invite='); await fill(admin);
  await admin.getByRole('link', { name: 'People' }).click(); await expect(admin.locator('#people')).toContainText('Test Admin');
  await admin.fill('#name', 'Sam <b>R</b>'); await admin.fill('#id', id); await admin.fill('#agency', 'Example PD'); await admin.click('#invite button');
  await expect(admin.locator('#link')).toContainText('tick the box'); await admin.check('#checked'); await admin.click('#invite button');
  const link = await admin.inputValue('#url'); await expect(admin.locator('#people')).toContainText('Sam <b>R</b>');
  const sam = await open(); await sam.goto(link); await expect(sam.locator('#lead')).toContainText(id); await fill(sam);
  await expect(sam.locator('#hint')).toContainText('police officer'); await expect(sam.locator('#officer')).toHaveValue(id); await expect(sam.locator('#officer')).toBeDisabled(); await expect(sam.locator('#links')).not.toContainText('People');
  await sam.click('#analyse'); await expect(sam.locator('#sim-ok')).toBeEnabled({ timeout: 20000 }); await sam.click('#sim-ok'); await sam.click('#approve'); await expect(sam.locator('#tok')).toContainText(`Approved by ${id}`);
  await sam.goto(`${AT}/admin.html`); await expect(sam.locator('#people')).toContainText('only an admin');
  admin.on('dialog', (d) => d.accept()); await admin.reload(); await admin.locator(`[data-do=block][data-id="${id}"]`).click(); await expect(admin.locator('tr', { hasText: id })).toContainText('Blocked');
  await expect(async () => { await sam.goto(`${AT}/`); await expect(sam).toHaveURL(/enter/, { timeout: 1000 }); }).toPass({ timeout: 40000 });
  await admin.click('#sign-out'); await expect(admin).toHaveURL(/enter/); await admin.goto(`${AT}/admin.html`); await expect(admin).toHaveURL(/enter/);
  expect(errors).toEqual([]);
});
