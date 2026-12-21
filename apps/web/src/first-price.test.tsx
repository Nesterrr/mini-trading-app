import { act, fireEvent, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { firstPriceWaitMs } from './prices/price-feed.ts';
import { priceCellOf, quote, renderLive, rowOf, snapshot, time, update } from './test-live.tsx';

const names = ['Apple Inc.', 'Microsoft Corporation', 'Berkshire Hathaway Inc.'];

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it('shows a skeleton in each row until its first price', async () => {
  await renderLive();

  for (const name of names) {
    expect(within(rowOf(name)).getByText('Loading price')).toBeInTheDocument();
    expect(within(rowOf(name)).queryByText('—')).not.toBeInTheDocument();
  }
});

it('shows a dash once a stock has had no price for 5 s', async () => {
  // The 5 s start when the list asks for prices, inside renderLive.
  await renderLive({ fakeTimers: true });

  wait(firstPriceWaitMs - 100);
  for (const name of names) {
    expect(within(rowOf(name)).getByText('Loading price')).toBeInTheDocument();
  }

  wait(100);
  for (const name of names) {
    expect(within(rowOf(name)).getByText('Price unavailable')).toBeInTheDocument();
    expect(within(rowOf(name)).getByText('—')).toHaveAttribute('aria-hidden', 'true');
    expect(within(rowOf(name)).queryByText('Loading price')).not.toBeInTheDocument();
  }
});

it('shows a price that arrives after the dash, with its daily change and no highlight', async () => {
  const { serverSends } = await renderLive({ fakeTimers: true });
  wait(firstPriceWaitMs);

  serverSends(snapshot(quote('AAPL', 101.23, undefined, 100)));

  const row = rowOf('Apple Inc.');
  expect(within(row).getByText('$101.23')).toBeInTheDocument();
  expect(within(row).getByText(/%$/)).toHaveTextContent('▲ +1.23%');
  expect(within(row).queryByText('Price unavailable')).not.toBeInTheDocument();
  expect(priceCellOf('Apple Inc.')).not.toHaveAttribute('data-highlighted');
});

it('shows a first price that comes in an update after the dash, with no highlight', async () => {
  const { serverSends } = await renderLive({ fakeTimers: true });
  wait(firstPriceWaitMs);

  serverSends(update(quote('AAPL', 187.3, time + 250)));

  const row = rowOf('Apple Inc.');
  expect(within(row).getByText('$187.30')).toBeInTheDocument();
  expect(within(row).queryByText('Price unavailable')).not.toBeInTheDocument();
  expect(priceCellOf('Apple Inc.')).not.toHaveAttribute('data-highlighted');
});

it('shows no dash for stocks whose prices came within 5 s', async () => {
  const { serverSends } = await renderLive({ fakeTimers: true });

  serverSends(snapshot(quote('AAPL', 187.3), quote('MSFT', 400), quote('BRK.B', 480)));
  wait(firstPriceWaitMs);

  expect(within(rowOf('Apple Inc.')).getByText('$187.30')).toBeInTheDocument();
  expect(within(rowOf('Microsoft Corporation')).getByText('$400.00')).toBeInTheDocument();
  expect(within(rowOf('Berkshire Hathaway Inc.')).getByText('$480.00')).toBeInTheDocument();
});

it('shows a dash only for a stock the snapshot left out', async () => {
  const { serverSends } = await renderLive({ fakeTimers: true });

  serverSends(snapshot(quote('AAPL', 187.3), quote('BRK.B', 480)));
  wait(firstPriceWaitMs);

  expect(within(rowOf('Microsoft Corporation')).getByText('Price unavailable')).toBeInTheDocument();
  expect(within(rowOf('Apple Inc.')).getByText('$187.30')).toBeInTheDocument();
  expect(within(rowOf('Berkshire Hathaway Inc.')).getByText('$480.00')).toBeInTheDocument();
});

it('keeps the dash in a row that a search hid and showed again', async () => {
  await renderLive({ fakeTimers: true });
  wait(firstPriceWaitMs);
  const search = screen.getByRole('searchbox', { name: 'Search stocks' });

  fireEvent.change(search, { target: { value: 'apple' } });
  fireEvent.change(search, { target: { value: '' } });

  expect(within(rowOf('Microsoft Corporation')).getByText('Price unavailable')).toBeInTheDocument();
});
