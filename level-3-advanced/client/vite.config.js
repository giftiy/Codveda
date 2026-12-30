import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Forwarding keeps the page and the server on one origin, as in production.
const target = process.env.API_URL ?? 'http://localhost:4200';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    proxy: { '/api': target, '/socket.io': { target, ws: true } },
  },
});
