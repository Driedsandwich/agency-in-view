import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { examples } from '../src/examples.mjs';

const answers = JSON.parse(readFileSync(new URL('../src/sample-answers.json', import.meta.url), 'utf8'));
const screenshot = process.env.SAVE_SCREENS === '1';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }));
});

test('desktop Sample mode opens the first sample review, shows output and clears it', async ({ page }) => {
  const requests = [];
  const errors = [];
  page.on('request', (request) => requests.push(request.url()));
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('./', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'Who does the headline put in focus?' })).toBeVisible();
  await expect(page.getByText('Free to use. Your text stays on this device.')).toBeVisible();
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  await expect(page.getByText('Check your own English headline now.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Local AI unavailable' })).toBeDisabled();
  await expect(page.locator('#ai-download')).toContainText('about 870 MB');
  await expect(page.getByLabel('Draft headline')).toHaveAccessibleDescription(/The app never sends your draft\. Closing or reloading this tab clears it\./);

  const timing = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0];
    return {
      domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd),
      loadMs: Math.round(navigation.loadEventEnd),
    };
  });
  if (screenshot) await page.screenshot({ path: 'screens/01-desktop-home.png' });

  const started = Date.now();
  await page.getByRole('button', { name: 'Try an example headline' }).click();
  await expect(page.getByLabel('Draft headline')).toHaveValue(examples[0].headline);
  await expect(page.getByRole('heading', { name: 'Editorial review' })).toBeFocused();
  const summary = page.locator('#review-status');
  await expect(summary).toHaveText(`1 wording cue flagged. ${answers.omission ? 'Rewrite below.' : 'See details below.'}`);
  await expect(summary).toBeInViewport();
  await expect(page.locator('#marked-headline mark')).toHaveText('was grabbed');
  await expect(page.locator('#marked-headline mark')).toBeInViewport();
  await expect(page.getByText(answers.omission ? 'Sample answer' : 'Sample', { exact: true })).toBeVisible();
  await expect(page.locator('#rewrite')).toHaveText(answers.omission?.rewrite ?? '—');
  await expect(page.locator('#rewrite')).toBeInViewport();
  await expect(page.locator('#translation')).toHaveText(answers.omission?.translation ?? '—');
  if (!answers.omission) await expect(page.getByText('Sample answer unavailable.')).toBeVisible();
  console.log(JSON.stringify({ ...timing, clickThroughAssertionsMs: Date.now() - started }));
  if (screenshot) await page.screenshot({ path: 'screens/02-desktop-sample.png', fullPage: true });

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByLabel('Draft headline')).toHaveValue('');
  await expect(page.locator('#review')).toBeHidden();
  await expect(summary).toHaveClass(/sr-only/);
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
  await expect(page.getByText('Wording check', { exact: true })).toBeVisible();
  await expect(page.locator('#marked-headline mark')).toHaveText('was threatened');
  await expect(page.getByText('A rewrite and Japanese translation for your draft require local AI.')).toBeVisible();
  await headline.fill('Volunteers met in the rehearsal room');
  await expect(page.locator('#review')).toBeHidden();
  await page.getByRole('combobox', { name: 'Examples' }).selectOption('framing');
  await expect(headline).toHaveValue('Volunteers met in the rehearsal room');
  await expect(page.locator('#review')).toBeHidden();
  await page.getByRole('button', { name: 'Load example' }).click();
  const summary = page.locator('#review-status');
  await expect(summary).toHaveText(`2 wording cues flagged. ${answers.framing ? 'Rewrite below.' : 'See details below.'}`);
  await expect(summary).toBeInViewport();
  await expect(page.locator('#marked-headline mark')).toHaveText(['was pushed', 'because of her outfit']);
  await expect(page.getByRole('heading', { name: 'Editorial review' })).toBeFocused();
  await expect(page.locator('#marked-headline')).toBeInViewport();
  await expect(page.locator('#rewrite')).toHaveText(answers.framing?.rewrite ?? '—');
  await expect(page.locator('#rewrite')).toBeInViewport();
  await expect(page.locator('#translation')).toHaveText(answers.framing?.translation ?? '—');
  if (!answers.framing) await expect(page.getByText('Sample answer unavailable.')).toBeVisible();
  if (screenshot) await page.screenshot({ path: 'screens/04-mobile-review.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth)).toBe(true);
  await page.getByRole('combobox', { name: 'Examples' }).selectOption('attribution');
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(summary).toHaveText(`0 wording cues flagged. ${answers.attribution ? 'Rewrite below.' : 'See details below.'}`);
  await expect(page.locator('#marked-headline mark')).toHaveCount(0);
  await expect(page.locator('#translation')).toHaveText(answers.attribution?.translation ?? '—');
  await expect(page.locator('head link[href="./llms.txt"]')).toHaveCount(1);
  expect((await request.get('./llms.txt')).ok()).toBe(true);
  const manifest = await request.get('./agent.json');
  expect((await manifest.json()).tool.name).toBe('check_headline');
});

test('copies and downloads a local review while a reopened tab starts empty', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  const appURL = page.url();
  await page.getByRole('button', { name: 'Try an example headline' }).click();
  await page.getByRole('button', { name: 'Copy review' }).click();
  await expect(page.getByText('Review copied to your clipboard.')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(examples[0].headline);
  expect(copied).toContain('“was grabbed”');
  if (answers.omission) {
    expect(copied).toContain(answers.omission.rewrite);
    expect(copied).toContain(answers.omission.translation);
  }

  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download review' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('agency-in-view-review.txt');
  expect(download.url()).toMatch(/^blob:http:\/\/127\.0\.0\.1:/);
  expect(readFileSync(await download.path(), 'utf8')).toBe(copied);

  await page.getByLabel('Draft headline').fill('A girl was threatened outside the prop room');
  await expect(page.getByRole('button', { name: 'Copy review' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Download review' })).toBeHidden();
  await page.reload();
  await expect(page.getByLabel('Draft headline')).toHaveValue('');
  await page.getByLabel('Draft headline').fill('A girl was threatened outside the prop room');
  await page.getByRole('button', { name: 'Check headline' }).click();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(appURL);
  await expect(reopened.getByLabel('Draft headline')).toHaveValue('');
  await expect(reopened.locator('#review')).toBeHidden();
});

test('the home link returns to the top without clearing the draft and review', async ({ page }) => {
  await page.goto('./');
  const headline = 'A reporter was threatened outside the hall';
  await page.getByLabel('Draft headline').fill(headline);
  await page.getByRole('button', { name: 'Check headline' }).click();
  await page.getByRole('link', { name: 'How it works' }).click();
  await page.getByRole('link', { name: 'Agency in View home' }).click();

  await expect(page.getByRole('heading', { name: 'Who does the headline put in focus?' })).toBeInViewport();
  await expect(page.getByLabel('Draft headline')).toHaveValue(headline);
  await expect(page.locator('#marked-headline mark')).toHaveText('was threatened');
});
