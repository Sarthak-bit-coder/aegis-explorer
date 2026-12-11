// Browser run of the officer approval site. Every web source is mocked, so the tests need no network and no model key.
import { test, expect } from '@playwright/test';

const URL = 'Module/Police%20app%20software/';
const calm = { current: { interval: 900, time: '2026-12-07T10:00', temperature_2m: 12, wind_speed_10m: 3, wind_gusts_10m: 5, precipitation: 0 } };
const windy = { current: { ...calm.current, wind_speed_10m: 15, wind_gusts_10m: 19 } };
const elements = { elements: [{ tags: { natural: 'water' }, center: { lat: 37.5561, lon: -121.964 } }, { tags: { leisure: 'park' }, center: { lat: 37.556, lon: -121.9641 } }] };

/** opts: weather (object | 'fail'), map ('ok' | 'fail'), second (status number or text) */
async function mock(page, { weather = calm, map = 'ok', second = 503 } = {}) {
  const seen = { urls: [] };
  await page.route('https://api.open-meteo.com/**', (r) => { seen.urls.push(r.request().url()); return weather === 'fail' ? r.fulfill({ status: 500, body: '{}' }) : r.fulfill({ json: weather }); });
  await page.route('https://marine-api.open-meteo.com/**', (r) => r.fulfill({ json: { current: { wave_height: 0.4 } } }));
  await page.route('https://overpass-api.de/**', (r) => (map === 'fail' ? r.fulfill({ status: 502, body: '' }) : r.fulfill({ json: elements })));
  await page.route('https://en.wikipedia.org/api/**', (r) => r.fulfill({ json: { type: 'standard', title: 'Tourniquet', extract: 'A tourniquet is a device that applies pressure to a limb.', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Tourniquet' } } } }));
  await page.route('https://raw.githubusercontent.com/**', (r) => r.abort());
  await page.route('**/api/second-opinion', (r) => (typeof second === 'number' ? r.fulfill({ status: second, json: { error: 'x' } }) : r.fulfill({ json: { text: second } })));
  return seen;
}
const go = async (page, i, officer = 'badge-4471') => {
  await page.goto(URL);
  await page.fill('#officer', officer);
  await page.locator(`#samples [data-i="${i}"]`).click();
  await page.click('#analyse');
};

test('officer site: loads with no console errors', async ({ page }) => {
  await mock(page);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await go(page, 0);
  await expect(page.locator('#ctx')).toContainText('Go');
  expect(errs).toEqual([]);
});

test('officer site: overdose call picks NAL-02, wrong tag blocks approval, right tag then approval arms the latch', async ({ page }) => {
  await mock(page);
  await go(page, 0);
  await expect(page.locator('#ai')).toContainText('Overdose response');
  await expect(page.locator('#ai')).toContainText('Research:');
  await expect(page.locator('#mod')).toContainText('NAL-01');
  await expect(page.locator('#mod')).toContainText('Blocked');
  await expect(page.locator('#approve')).toBeDisabled(); // no tag yet
  await page.click('#sim-bad');
  await expect(page.locator('#nfc')).toContainText('Refused');
  await expect(page.locator('#approve')).toBeDisabled();
  await page.click('#sim-ok');
  await expect(page.locator('#nfc')).toContainText('tag matches NAL-02');
  await expect(page.locator('#approve')).toBeEnabled();
  await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('armed its latch');
  await expect(page.locator('#approve')).toBeDisabled(); // one approval per call
  await expect(page.locator('#dock')).toContainText('release'); // dock sequence ran to the latch
  await expect(page.locator('#dock')).toContainText('wire w8'); // load cell step names its wire
  await expect(page.locator('#dock')).toContainText('MG90S needs 4.8 V'); // known power note is shown
});

test('officer site: swimmer call picks flotation, the map backs it, and the weight check refuses it', async ({ page }) => {
  await mock(page);
  await go(page, 1);
  await expect(page.locator('#ai')).toContainText('Flotation');
  await expect(page.locator('#ai')).toContainText('supports flotation');
  await expect(page.locator('#mod')).toContainText('FLT-01');
  await expect(page.locator('#sim-ok')).toBeDisabled(); // 277 g is over every drone's limit
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: unclear call abstains and nothing can be approved', async ({ page }) => {
  await mock(page);
  await go(page, 2);
  await expect(page.locator('#ai')).toContainText('keywords do not settle');
  await expect(page.locator('#sim-ok')).toBeDisabled();
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: nobody approves or rejects without giving an officer id', async ({ page }) => {
  await mock(page);
  await go(page, 0, '');
  await page.click('#sim-ok');
  await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('Enter your officer id first');
  await page.click('#reject');
  await expect(page.locator('#tok')).toContainText('Enter your officer id first');
  expect(await page.evaluate(() => localStorage.getItem('aegis.audit.v1'))).toBeNull();
  await page.fill('#officer', 'badge-7');
  await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('armed its latch');
});

test('officer site: names the drone to send and why, and that drone is the one approved', async ({ page }) => {
  await mock(page);
  await go(page, 0);
  const lead = page.locator('#mod .lead');
  await expect(lead).toContainText('Send the');
  await expect(page.locator('#mod')).toContainText('What matters here');
  const id = (await lead.textContent()).includes('Matrice') ? 'M4TD-1' : 'X10-1';
  await page.click('#sim-ok');
  await page.click('#approve');
  await expect(page.locator('#tok .mono')).toContainText(`"drone":"${id}"`);
});

test('officer site: the agency rules saved on the fleet page apply here', async ({ page }) => {
  await mock(page);
  await page.addInitScript(() => localStorage.setItem('aegis.policy.v1', JSON.stringify({ expiry: 'warn', charge: 'block', minCharge: 50, warnCharge: 20 })));
  await page.goto(`${URL}?today=2026-12-08`);
  await page.click('#analyse');
  await expect(page.locator('#mod .pair', { hasText: 'NAL-01' })).toContainText('Warning');
});

test('officer site: with the relay connected, the relay signs and logs, and its refusal is final', async ({ page }) => {
  await mock(page);
  const sent = [];
  let answer = { type: 'release_result', ok: true, steps: [{ name: 'carousel', tMs: 1000 }], warns: [] };
  await page.route('http://localhost:8787/**', async (r) => {
    const q = r.request(), path = new globalThis.URL(q.url()).pathname, headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers });
    if (path === '/state') return r.fulfill({ headers, json: { sub: 'badge-relay', docks: [{}, {}] } });
    sent.push({ path, auth: q.headers().authorization, body: q.postDataJSON() });
    return r.fulfill({ headers, json: { result: answer } });
  });
  await page.goto(URL);
  await page.locator('details', { has: page.locator('#relay-code') }).evaluateAll((ds) => ds.forEach((d) => { d.open = true; }));
  await page.fill('#relay-url', 'http://localhost:8787');
  await page.fill('#relay-code', 'a-long-access-code');
  await page.click('#relay-go');
  await expect(page.locator('#relay-out')).toContainText('Signed in as badge-relay');
  await expect(page.locator('#officer')).toBeDisabled(); // the relay says who you are
  await page.click('#analyse'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('Signed and logged by the relay');
  expect(sent[0].path).toBe('/approve');
  expect(sent[0].body).not.toHaveProperty('sub'); // the page never claims an identity
  answer = { type: 'release_result', ok: false, reasons: ['weigh'], blockedAt: 'weigh', steps: [] };
  await page.click('#analyse'); await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('Refused');
  await expect(page.locator('#tok')).not.toContainText('armed');
});

test('build page: checks a definition as you type and says what is wrong', async ({ page }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${URL}build.html`);
  const box = page.locator('textarea').first(), start = await box.inputValue();
  await expect(page.locator('#out')).toContainText('Passes');
  await box.fill(start.replace(/"payloadG":\s*\d+/, '"payloadG": 250'));
  await expect(page.locator('main')).toContainText('the strongest drone can carry');
  expect(errs).toEqual([]);
});

test('officer site: when the AI is silent or wrong, a person chooses the module and every check still runs', async ({ page }) => {
  await mock(page);
  await go(page, 2);
  await expect(page.locator('#ai')).toContainText('keywords do not settle');
  await page.click('#ai [data-type="COM"]');
  await expect(page.locator('#ai')).toContainText('your choice');
  await expect(page.locator('#ai')).toContainText('had no suggestion');
  await expect(page.locator('#sim-ok')).toBeDisabled(); // no communications module is both charged and light enough for this drone
  await expect(page.locator('#approve')).toBeDisabled();
  await page.click('#ai [data-type="NAL"]');
  await expect(page.locator('#mod')).toContainText('NAL-');
  await expect(page.locator('#approve')).toBeDisabled(); // the tag still has to be scanned
  await page.click('#sim-ok'); await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('Ready for the drone pilot');
  await page.locator('#samples [data-i="0"]').click(); await page.click('#analyse');
  await page.click('#ai [data-type="BLD"]');
  await expect(page.locator('#ai')).toContainText('suggested Overdose response');
  await expect(page.locator('#mod .lead')).toContainText('BLD-');
});

test('officer site: reject issues no token', async ({ page }) => {
  await mock(page);
  await go(page, 0);
  await page.click('#reject');
  await expect(page.locator('#tok')).toContainText('Rejected');
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: edited call text is re-analysed', async ({ page }) => {
  await mock(page);
  await go(page, 0);
  await page.fill('#call-text', 'Stab wound, blood everywhere, he is bleeding.');
  await page.click('#analyse');
  await expect(page.locator('#ai')).toContainText('Bleed control');
  await expect(page.locator('#mod')).toContainText('BLD-01');
});

test('officer site: strong wind is a no-go and scanning and approval stay blocked', async ({ page }) => {
  await mock(page, { weather: windy });
  await go(page, 0);
  await expect(page.locator('#ctx')).toContainText('No-go');
  await expect(page.locator('#ctx')).toContainText('over the 10 m/s limit');
  await expect(page.locator('#sim-ok')).toBeDisabled(); // no scan, so no approval
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: web sources down still gives a suggestion, warns, and fails open', async ({ page }) => {
  await mock(page, { weather: 'fail', map: 'fail' });
  await go(page, 0);
  await expect(page.locator('#ai')).toContainText('Overdose response');
  await expect(page.locator('#ctx')).toContainText('Unknown');
  await expect(page.locator('#ctx')).toContainText('weather unavailable');
  await page.click('#sim-ok');
  await expect(page.locator('#approve')).toBeEnabled(); // officer still decides, with the warning in view
});

test('officer site: live data off sends nothing to the web', async ({ page }) => {
  const seen = await mock(page);
  await page.goto(URL);
  await page.locator('#samples [data-i="0"]').click();
  await page.uncheck('#use-web');
  await page.click('#analyse');
  await expect(page.locator('#ai')).toContainText('Overdose response');
  expect(seen.urls).toEqual([]);
});

test('officer site: location sent to the weather service is rounded', async ({ page }) => {
  const seen = await mock(page);
  await page.goto(URL);
  await page.locator('#samples [data-i="1"]').click();
  await page.fill('#lat', '37.55612345');
  await page.fill('#lon', '-121.96498765');
  await page.click('#analyse');
  await expect(page.locator('#ctx')).toContainText('Go');
  expect(seen.urls[0]).toContain('latitude=37.556&longitude=-121.965');
});

test('officer site: second opinion is advisory and says so when the server has no key', async ({ page }) => {
  await mock(page, { second: 503 });
  await go(page, 0);
  await page.click('#second');
  await expect(page.locator('#second-out')).toContainText('Second opinion unavailable');
  await expect(page.locator('#second-out')).toContainText('no model key');
});

test('officer site: second opinion text is shown as text, never as markup', async ({ page }) => {
  await mock(page, { second: 'Looks right. <img src=x onerror="window.__x=1">' });
  await go(page, 0);
  await page.click('#second');
  await expect(page.locator('#second-out')).toContainText('advisory only');
  await expect(page.locator('#second-out img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
});

test('officer site: a plugged-in module is used by the next suggestion', async ({ page }) => {
  await mock(page);
  await page.goto(URL);
  await page.locator('details', { has: page.locator('#reg-json') }).locator('summary').click();
  await page.click('#add-module');
  await expect(page.locator('#reg-out')).toContainText('HYP is plugged in');
  await page.fill('#call-text', 'He is freezing, hypothermia after hours of exposure.');
  await page.click('#analyse');
  await expect(page.locator('#ai')).toContainText('Cold exposure blanket');
  await expect(page.locator('#mod')).toContainText('HYP-01');
});

test('officer site: a bad module definition is refused with reasons', async ({ page }) => {
  await mock(page);
  await page.goto(URL);
  await page.locator('details', { has: page.locator('#reg-json') }).locator('summary').click();
  await page.fill('#reg-json', '{"type":"hyp","name":"x","keywords":["a"]}');
  await page.click('#add-module');
  await expect(page.locator('#reg-out li').first()).toBeVisible();
  await page.fill('#reg-json', '{not json');
  await page.click('#add-module');
  await expect(page.locator('#reg-out')).toContainText('not valid JSON');
});

test('build page: a passing module can be shared on GitHub, a failing one cannot, and community modules open in the editor', async ({ page }) => {
  await page.goto(`${URL}build.html`);
  const share = page.getByRole('link', { name: 'Share on GitHub' });
  await expect(share).toHaveAttribute('href', /^https:\/\/github\.com\/Sarthak-bit-coder\/aegis-modules\/new\/main\?filename=modules%2Fcold-exposure-blanket%2Fmodule\.json&value=/);
  await page.locator('#def').fill('{}');
  await expect(share).toHaveCount(0);
  await expect(page.locator('#out')).toContainText('GitHub username');
  await page.locator('#shared button').first().click();
  await expect(page.locator('#out')).toContainText('Passes');
  await expect(page.locator('#def')).toHaveValue(/"HYP"/);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `test-results/shots/build-${w}.png`, fullPage: true });
  }
});
