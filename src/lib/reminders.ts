// Due-soon reminders that work without Firebase (in-app + local notification while open).
import type { Task } from './store';
import { urgencyOf, toISODate } from './date';

const LOCAL_KEY = 'stt.lastLocalReminder';

export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Red tasks: due today or in 1–3 days, not done. */
export function dueSoon(tasks: Task[], now = new Date()): Task[] {
  return tasks.filter((t) => t.doneAt === null && ['today', 'urgent'].includes(urgencyOf(t.due, now).level));
}

export function reminderText(list: Task[], now = new Date()): string {
  return list
    .map((t) => `${t.title} (${urgencyOf(t.due, now).label})`)
    .slice(0, 4).join(' · ') + (list.length > 4 ? ` และอีก ${list.length - 4} งาน` : '');
}

/** While the app is open: one local notification per day if notifications are allowed. */
export async function localDailyReminder(tasks: Task[], now = new Date()): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const today = toISODate(now);
  try { if (localStorage.getItem(LOCAL_KEY) === today) return; } catch { return; }
  const list = dueSoon(tasks, now);
  if (!list.length) return;
  const reg = await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL);
  if (!reg) return;
  await reg.showNotification(`งานใกล้ส่ง ${list.length} งาน`, {
    // Same tag as the 08:00 push (scripts/notify.mjs) so opening the app replaces it instead of stacking a second one.
    body: reminderText(list, now), icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: `due-${today}`,
  });
  try { localStorage.setItem(LOCAL_KEY, today); } catch { /* storage blocked */ }
}
