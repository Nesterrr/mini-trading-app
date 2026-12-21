import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The server's port. The browser tests start their own server on another port, so that
// they can run next to `pnpm dev`, and point the preview at it.
const serverPort = process.env['SERVER_PORT'] || '3001';

const proxy = {
  '/api': `http://127.0.0.1:${serverPort}`,
  '/ws': { target: `ws://127.0.0.1:${serverPort}`, ws: true },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    // A zone far from UTC, with a half-hour offset and no daylight saving, so a test can
    // tell local time labels from UTC ones.
    env: { TZ: 'Asia/Kolkata' },
  },
});
