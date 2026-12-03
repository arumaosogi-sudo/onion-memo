// Push notifications for tasks that are due soon ("red": today or within 3 days).
// - Device opt-in: register the FCM service worker, get a token, store it under users/{uid}/devices.
// - The daily 08:00 (Asia/Bangkok) sender is .github/workflows/notify.yml + scripts/notify.mjs.
// Lazy-loaded together with Firebase (see account.ts).
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'firebase/messaging';
import { getApp } from 'firebase/app';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { isIOS, isStandalone } from './reminders';

const SW_URL = `${import.meta.env.BASE_URL}firebase-messaging-sw.js`;
const TOKEN_KEY = 'stt.pushToken';
// In the Android app there is no service worker: the OS delivers FCM pushes and the plugin gives the token.
const native = Capacitor.isNativePlatform();

export type PushState = 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on';

async function nativeToken(): Promise<string> {
  let resolve!: (t: string) => void, reject!: (e: Error) => void;
  const got = new Promise<string>((a, b) => { resolve = a; reject = b; });
  const subs = await Promise.all([
    PushNotifications.addListener('registration', (t) => resolve(t.value)),
    PushNotifications.addListener('registrationError', (e) => reject(new Error(e.error))),
  ]);
  try {
    await PushNotifications.register();
    return await got;
  } finally {
    subs.forEach((s) => void s.remove());
  }
}

export async function pushState(): Promise<PushState> {
  if (native) {
    const p = await PushNotifications.checkPermissions();
    if (p.receive === 'denied') return 'denied';
    return p.receive === 'granted' && localStorage.getItem(TOKEN_KEY) ? 'on' : 'off';
  }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return isIOS() && !isStandalone() ? 'needs-install' : 'unsupported';
  if (isIOS() && !isStandalone()) return 'needs-install';
  if (!(await isSupported().catch(() => false))) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && localStorage.getItem(TOKEN_KEY) ? 'on' : 'off';
}

async function registration() {
  return navigator.serviceWorker.register(SW_URL, { scope: import.meta.env.BASE_URL });
}

/** Must be called from a tap (permission prompt). Returns the token stored for this device. */
export async function enablePush(save: (token: string) => Promise<void>): Promise<PushState> {
  if (native) {
    const p = await PushNotifications.requestPermissions();
    if (p.receive !== 'granted') return p.receive === 'denied' ? 'denied' : 'off';
    const token = await nativeToken();
    await save(token);
    localStorage.setItem(TOKEN_KEY, token);
    return 'on';
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  const reg = await registration();
  const token = await getToken(getMessaging(getApp()), { serviceWorkerRegistration: reg });
  await save(token);
  localStorage.setItem(TOKEN_KEY, token);
  return 'on';
}

export async function disablePush(remove: (token: string) => Promise<void>): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (native) await PushNotifications.unregister().catch(() => {});
  else try { await deleteToken(getMessaging(getApp())); } catch { /* already gone */ }
  if (token) await remove(token).catch(() => {});
  localStorage.removeItem(TOKEN_KEY);
}

/** Show pushes that arrive while the app is in the foreground as normal notifications. */
export function listenForeground(): () => void {
  return onMessage(getMessaging(getApp()), async (p) => {
    const reg = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
    const d = p.data ?? {};
    reg?.showNotification(d.title ?? 'Onion Memo', { body: d.body ?? '', icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: d.tag ?? 'onion-memo-due' });
  });
}
