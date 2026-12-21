import { expect, test } from '@playwright/test';

// The web app tests use a stand-in for the chart library, because jsdom has no canvas.
// This scenario checks that the real library draws in the stock detail.
test('the stock detail shows a chart of the selected stock', async ({ page }) => {
  await page.goto('/?symbol=MSFT');

  const detail = page.getByRole('region', { name: 'Stock detail' });
  await expect(detail.getByRole('heading', { name: 'Microsoft Corporation' })).toBeVisible();
  await expect(detail.locator('canvas').first()).toBeVisible();
  const box = await detail.locator('canvas').first().boundingBox();
  expect(box?.height).toBeGreaterThan(100);
  await expect(detail.getByRole('link', { name: 'Chart by TradingView' })).toBeVisible();
});
