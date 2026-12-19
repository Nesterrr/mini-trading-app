import { act, fireEvent, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { quote, renderLive, rowOf, snapshot } from './test-live.tsx';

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

  wait(4900);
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
  wait(5000);

  serverSends(snapshot(quote('AAPL', 101.23, undefined, 100)));

  const row = rowOf('Apple Inc.');
  expect(within(row).getByText('$101.23')).toBeInTheDocument();
  expect(within(row).getByText(/%$/)).toHaveTextContent('▲ +1.23%');
  expect(within(row).queryByText('Price unavailable')).not.toBeInTheDocument();
  expect(row.lastElementChild).not.toHaveAttribute('data-highlighted');
});

it('shows no dash for a stock whose price came within 5 s', async () => {
  const { serverSends } = await renderLive({ fakeTimers: true });

  serverSends(snapshot(quote('AAPL', 187.3)));
  wait(5000);

  expect(within(rowOf('Apple Inc.')).getByText('$187.30')).toBeInTheDocument();
  expect(within(rowOf('Apple Inc.')).queryByText('Price unavailable')).not.toBeInTheDocument();
  expect(within(rowOf('Microsoft Corporation')).getByText('Price unavailable')).toBeInTheDocument();
});

it('keeps the dash in a row that a search hid and showed again', async () => {
  await renderLive({ fakeTimers: true });
  wait(5000);
  const search = screen.getByRole('searchbox', { name: 'Search stocks' });

  fireEvent.change(search, { target: { value: 'apple' } });
  fireEvent.change(search, { target: { value: '' } });

  expect(within(rowOf('Microsoft Corporation')).getByText('Price unavailable')).toBeInTheDocument();
});
