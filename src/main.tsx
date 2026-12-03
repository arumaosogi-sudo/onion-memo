import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Fonts ship with the app (offline, no Google Fonts request); the browser only fetches the Thai/Latin parts it needs.
import '@fontsource/itim/400.css';
import '@fontsource/prompt/400.css';
import '@fontsource/prompt/500.css';
import '@fontsource/prompt/600.css';
import './styles.css';

// After a deploy, a page opened before it asks for build files that no longer exist (e.g. Firebase's chunk at
// sign-in). Reload once to get the new build instead of failing; the flag stops a reload loop.
addEventListener('vite:preloadError', (e) => {
  if (!navigator.onLine || sessionStorage.getItem('reloadedForDeploy')) return; // offline: a reload can't help
  e.preventDefault();
  sessionStorage.setItem('reloadedForDeploy', '1');
  location.reload();
});
addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('reloadedForDeploy'), 10_000));

// Offline app shell + push live in one service worker (public/firebase-messaging-sw.js). Not in dev: no stale caches.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}firebase-messaging-sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
