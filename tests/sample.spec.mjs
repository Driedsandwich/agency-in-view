import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { examples } from '../src/examples.mjs';

const answers = JSON.parse(readFileSync(new URL('../src/sample-answers.json', import.meta.url), 'utf8'));
const screenshot = process.env.SAVE_SCREENS === '1';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }));
});

test('desktop Sample mode opens the first fictional review, shows output and clears it', async ({ page }) => {
  const requests = [];
  const errors = [];
  page.on('request', (request) => requests.push(request.url()));
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('./', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'Who does the headline put in focus?' })).toBeVisible();
  await expect(page.getByText('Free to use. Your text stays on this device.')).toBeVisible();
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'WebGPU unavailable' })).toBeDisabled();

  const timing = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    return {
      domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd),
      loadMs: Math.round(navigation.loadEventEnd),
    };
  });
  if (screenshot) await page.screenshot({ path: 'screens/01-desktop-home.png' });

  const started = Date.now();
  await page.getByRole('button', { name: 'Try a fictional headline' }).click();
  await expect(page.getByLabel('Draft headline')).toHaveValue(examples[0].headline);
  await expect(page.locator('#marked-headline mark')).toHaveText('was grabbed');
  await expect(page.getByText(answers.omission ? 'CPU sample' : 'Fictional example', { exact: true })).toBeVisible();
  await expect(page.locator('#rewrite')).toHaveText(answers.omission?.rewrite ?? '—');
  await expect(page.locator('#translation')).toHaveText(answers.omission?.translation ?? '—');
  if (!answers.omission) await expect(page.getByText('Sample answer unavailable.')).toBeVisible();
  console.log(JSON.stringify({ ...timing, clickThroughAssertionsMs: Date.now() - started }));
  if (screenshot) await page.screenshot({ path: 'screens/02-desktop-sample.png', fullPage: true });

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByLabel('Draft headline')).toHaveValue('');
  await expect(page.locator('#review')).toBeHidden();
  await expect(page.locator('#rewrite')).toBeEmpty();
  await expect(page.getByLabel('Draft headline')).toBeFocused();
  expect(requests.every((url) => url.startsWith('http://127.0.0.1:4319/agency-in-view/'))).toBe(true);
  expect(requests.some((url) => url.includes('model-worker'))).toBe(false);
  expect(errors).toEqual([]);
});

test('draft rules and sample switch work on mobile under the repository path', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  if (screenshot) await page.screenshot({ path: 'screens/03-mobile-home.png' });
  const headline = page.getByLabel('Draft headline');
  await headline.fill('A girl was threatened outside the prop room');
  await page.getByRole('button', { name: 'Check headline' }).click();
  await expect(page.getByText('Rules only', { exact: true })).toBeVisible();
  await expect(page.locator('#marked-headline mark')).toHaveText('was threatened');
  await expect(page.getByText('Enable local AI to generate', { exact: false })).toBeVisible();
  await headline.fill('Volunteers met in the rehearsal room');
  await expect(page.locator('#review')).toBeHidden();
  await page.getByRole('combobox', { name: 'Fictional examples' }).selectOption('framing');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(page.locator('#marked-headline mark')).toHaveText(['was pushed', 'because of her outfit']);
  await expect(page.locator('#rewrite')).toHaveText(answers.framing?.rewrite ?? '—');
  await expect(page.locator('#translation')).toHaveText(answers.framing?.translation ?? '—');
  if (!answers.framing) await expect(page.getByText('Sample answer unavailable.')).toBeVisible();
  if (screenshot) await page.screenshot({ path: 'screens/04-mobile-review.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth)).toBe(true);
  await page.getByRole('combobox', { name: 'Fictional examples' }).selectOption('attribution');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(page.locator('#marked-headline mark')).toHaveCount(0);
  await expect(page.locator('#translation')).toHaveText(answers.attribution?.translation ?? '—');
  await expect(page.locator('head link[href="./llms.txt"]')).toHaveCount(1);
  expect((await request.get('./llms.txt')).ok()).toBe(true);
  const manifest = await request.get('./agent.json');
  expect((await manifest.json()).tool.name).toBe('check_headline');
});
