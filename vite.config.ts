import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /<repo>/ (BASE_PATH set in pages.yml); local dev serves it from /.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  server: { port: 5173 },
  // Read by public/firebase-messaging-sw.js to cache the current build for offline use.
  build: { manifest: 'asset-manifest.json' },
});
