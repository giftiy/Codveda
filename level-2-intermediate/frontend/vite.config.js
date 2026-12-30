import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Forwarding /api keeps the page and the API on one origin, so the session cookie works without CORS.
const proxy = { '/api': process.env.API_URL ?? 'http://localhost:4100' };

export default defineConfig({
  plugins: [react()],
  server: { port: 5174, proxy },
  preview: { port: 5174, proxy },
});
