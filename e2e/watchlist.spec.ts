import { expect, test } from '@playwright/test';

// The web app tests read and write jsdom's storage. This scenario checks that the watchlist
// survives a real reload, together with the stock and period in the URL.
test('a starred stock, the selected stock and the period survive a reload', async ({ page }) => {
  await page.goto('/');
  const allStocks = page.getByRole('list', { name: 'All stocks' });
  // The second stock, so that the first visit's choice cannot pass for it after the reload.
  const row = allStocks.getByRole('listitem').nth(1);
  const name = (await row.getByRole('link').locator('span').first().textContent()) ?? '';
  expect(name).not.toBe('');

  await row.getByRole('link').click();
  const detail = page.getByRole('region', { name: 'Stock detail' });
  await expect(detail.getByRole('heading', { name })).toBeVisible();
  await detail.getByRole('button', { name: '1M' }).click();
  await detail.getByRole('button', { name: `Add ${name}`, exact: false }).click();

  await page.reload();

  await expect(detail.getByRole('heading', { name })).toBeVisible();
  await expect(detail.getByRole('button', { name: '1M' })).toHaveAttribute('aria-pressed', 'true');
  await expect(
    detail.getByRole('button', { name: `Remove ${name}`, exact: false }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('list', { name: 'Watchlist' }).getByRole('link', { name }),
  ).toBeVisible();
  await expect(detail.locator('canvas').first()).toBeVisible();
});
