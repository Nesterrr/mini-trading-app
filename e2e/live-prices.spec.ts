import { expect, test } from '@playwright/test';

// A formatted price, such as "$187.30" or "€1,234.50". The price depends on the time the
// test runs, so the scenario checks that it changes, not what it is.
const formattedPrice = /^[^\d\s]*[\d,]+\.\d{2}$/;

test('a price in the list updates', async ({ page }) => {
  await page.goto('/');

  const firstRow = page.getByRole('list', { name: 'All stocks' }).getByRole('listitem').first();
  const price = firstRow.getByText(formattedPrice);
  await expect(price).toBeVisible();
  const initialPrice = await price.textContent();

  await expect.poll(() => price.textContent(), { timeout: 10_000 }).not.toBe(initialPrice);
});
