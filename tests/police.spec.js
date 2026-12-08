// Browser run of the officer approval site through the three sample calls.
import { test, expect } from '@playwright/test';

const URL = 'Module/Police%20app%20software/';
const go = async (page, i) => {
  await page.goto(URL);
  await page.locator(`#samples [data-i="${i}"]`).click();
  await page.click('#analyse');
};

test('officer site: loads with no console errors', async ({ page }) => {
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await go(page, 0);
  expect(errs).toEqual([]);
});

test('officer site: overdose call picks NAL-02, wrong tag blocks approval, right tag then approval arms the latch', async ({ page }) => {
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

test('officer site: swimmer call picks the flotation module', async ({ page }) => {
  await go(page, 1);
  await expect(page.locator('#ai')).toContainText('Flotation');
  await expect(page.locator('#mod')).toContainText('FLT-01');
  await page.click('#sim-ok');
  await page.click('#approve');
  await expect(page.locator('#tok')).toContainText('FLT-01 verified the token');
});

test('officer site: unclear call abstains and nothing can be approved', async ({ page }) => {
  await go(page, 2);
  await expect(page.locator('#ai')).toContainText('No recommendation');
  await expect(page.locator('#sim-ok')).toBeDisabled();
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: reject issues no token', async ({ page }) => {
  await go(page, 1);
  await page.click('#reject');
  await expect(page.locator('#tok')).toContainText('Rejected');
  await expect(page.locator('#approve')).toBeDisabled();
});

test('officer site: edited call text is re-analysed', async ({ page }) => {
  await go(page, 0);
  await page.fill('#call-text', 'Stab wound, blood everywhere, he is bleeding.');
  await page.click('#analyse');
  await expect(page.locator('#ai')).toContainText('Bleed control');
  await expect(page.locator('#mod')).toContainText('BLD-01');
});
