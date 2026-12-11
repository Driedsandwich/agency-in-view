import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const hasSample = Boolean(JSON.parse(readFileSync(new URL('../src/sample-answers.json', import.meta.url), 'utf8')).omission);

test('a model initialization failure keeps the fictional review available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'gpu', {
      get: () => ({ requestAdapter: async () => ({ features: new Set(['shader-f16']) }) }),
    });
  });
  let failLoad;
  const continueLoad = new Promise((resolve) => { failLoad = resolve; });
  await page.route('**/assets/model-worker-*.js', async (route) => {
    await continueLoad;
    await route.fulfill({ contentType: 'text/javascript', body: "self.onmessage = () => self.postMessage({action:'load-failed'});" });
  });
  try {
    await page.goto('./');
    await page.getByRole('button', { name: 'Enable local AI' }).click();
    await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
    await expect(page.getByText('Starting local AI. You can keep checking headlines.')).toBeVisible();
    await page.getByRole('button', { name: 'Try a fictional headline' }).click();
    await expect(page.locator('#marked-headline mark')).toHaveText('was grabbed');
    failLoad();
    await expect(page.getByRole('button', { name: 'Retry local AI' })).toBeEnabled();
    await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
    await expect(page.getByText(hasSample ? 'Sample answer' : 'Fictional example', { exact: true })).toBeVisible();
  } finally {
    failLoad();
  }
});
