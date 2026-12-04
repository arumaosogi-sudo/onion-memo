// Push notifications for tasks that are due soon ("red": today or within 3 days).
// - Device opt-in: register the FCM service worker, get a token, store it under users/{uid}/devices.
// - The daily 08:00 (Asia/Bangkok) sender is .github/workflows/notify.yml + scripts/notify.mjs.
// Lazy-loaded together with Firebase (see account.ts).
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'firebase/messaging';
import { getApp } from 'firebase/app';
import { isIOS, isStandalone } from './reminders';

const SW_URL = `${import.meta.env.BASE_URL}firebase-messaging-sw.js`;
const TOKEN_KEY = 'stt.pushToken';


export type PushState = 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on';

export async function pushState(): Promise<PushState> {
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
  try { await deleteToken(getMessaging(getApp())); } catch { /* already gone */ }
  if (token) await remove(token).catch(() => {});
  localStorage.removeItem(TOKEN_KEY);
}

const ICON = `${import.meta.env.BASE_URL}icon-192.png`;
// renotify: a notification with the tag of one still in the tray replaces it silently (no sound, no pop-up),
// so a second push the same day, or a second test, looked like nothing happened.
const show = async (title: string, body: string, tag: string) => {
  const reg = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
  if (!reg) throw new Error('no service worker');
  await reg.showNotification(title, { body, icon: ICON, badge: ICON, tag, renotify: true } as NotificationOptions);
  return reg;
};

/** Show pushes that arrive while the app is in the foreground as normal notifications. */
export function listenForeground(): () => void {
  return onMessage(getMessaging(getApp()), (p) => {
    if (Notification.permission !== 'granted') return;
    const d = p.data ?? {};
    void show(d.title ?? 'Onion Memo', d.body ?? '', d.tag ?? 'onion-memo-due').catch(() => {});
  });
}

/**
 * Test button: a notification drawn on this device only (no server), with a new tag each time so it always
 * pops up. Returns what the browser reports, so a hidden notification can be told apart from a refused one.
 */
export async function testNotification(): Promise<{ permission: NotificationPermission; listed: boolean }> {
  const tag = `onion-memo-test-${Date.now()}`;
  const reg = await show('ทดสอบแจ้งเตือน · Onion Memo', 'ถ้าเห็นข้อความนี้ เครื่องนี้แสดงแจ้งเตือนของ Onion Memo ได้', tag);
  const listed = (await reg.getNotifications({ tag })).length > 0;
  return { permission: Notification.permission, listed };
}
