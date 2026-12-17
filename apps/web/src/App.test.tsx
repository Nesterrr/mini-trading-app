import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './App.tsx';

it('shows that the server is online', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ status: 'ok' })));

  render(<App />);

  expect(await screen.findByText('Server: online')).toBeInTheDocument();
});

it('shows that the server is unavailable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

  render(<App />);

  expect(await screen.findByText('Server: unavailable')).toBeInTheDocument();
});
