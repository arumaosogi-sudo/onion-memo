import type { CapacitorConfig } from '@capacitor/cli';

// Native shell around the Vite build (dist/). appId is permanent once published on a store.
const config: CapacitorConfig = {
  appId: 'com.onionmemo.app',
  appName: 'Onion Memo',
  webDir: 'dist',
};

export default config;
