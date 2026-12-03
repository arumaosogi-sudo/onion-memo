import type { CapacitorConfig } from '@capacitor/cli';

// Native shell around the Vite build (dist/). appId is permanent once published on a store.
const config: CapacitorConfig = {
  appId: 'com.onionmemo.app',
  appName: 'Onion Memo',
  webDir: 'dist',
  plugins: {
    // Google now, Apple later for iOS (App Store requires it next to Google sign-in); leave the rest out of the app.
    SocialLogin: { providers: { google: true, apple: true, facebook: false, twitter: false } },
  },
};

export default config;
