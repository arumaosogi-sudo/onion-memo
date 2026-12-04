// Daily push sender, run every hour by .github/workflows/notify.yml.
// Once a day per user, at the first run from their chosen hour on (users/{uid}/private/settings.notifyHour,
// Bangkok time, default 08): tasks not done and due today or within 3 days ("red") -> one push to each device.
// Needs the FIREBASE_SERVICE_ACCOUNT secret (service account JSON).
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { isDue } from './notify-time.mjs';

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
if (!sa.project_id) { console.error('Missing FIREBASE_SERVICE_ACCOUNT'); process.exit(1); }
initializeApp({ credential: cert(sa) });
const db = getFirestore();
const fcm = getMessaging();
const DRY = process.env.DRY_RUN === '1';
const FORCE = process.env.FORCE === '1'; // manual test: everyone now, whatever hour they chose

const bkkToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()); // YYYY-MM-DD
const dayDiff = (iso) => Math.round((Date.UTC(...iso.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) -
  Date.UTC(...bkkToday.split('-').map((n, i) => (i === 1 ? n - 1 : +n)))) / 86_400_000);
const bkkHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
// Per-device lines in the (public) Actions log: browser family, last 6 token chars, FCM result. No uid/token.
const browserOf = (ua = '') => (/; wv\)/.test(ua) ? 'Android WebView (old Android app)' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
  : /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'other')
  + (/Mobile|Android/.test(ua) ? ' (mobile)' : '');
const deviceLine = (d, result) => `  - ${browserOf(d.get('ua'))}, token …${d.id.slice(-6)}, saved ${new Date(d.get('updatedAt') || 0).toISOString().slice(0, 10)}: ${result}`;
const label = (d) => (d === 0 ? 'วันนี้' : `เหลือ ${d} วัน`);

let users = 0, sent = 0, failed = 0, pruned = 0;
for (const userRef of await db.collection('users').listDocuments()) {
  // Settings first: one small read per user per run; tasks are only read once the day's push is due.
  const settingsRef = userRef.collection('private').doc('settings');
  if (!FORCE) {
    if (!isDue((await settingsRef.get()).data(), bkkToday, bkkHour)) continue;
    // Mark the day before sending: even with nothing red, later runs today skip this user.
    if (!DRY) await settingsRef.set({ lastNotified: bkkToday }, { merge: true });
  }
  const tasksSnap = await userRef.collection('tasks').where('doneAt', '==', null).get();
  const red = tasksSnap.docs.map((d) => d.data())
    .filter((t) => typeof t.due === 'string')
    .map((t) => ({ ...t, days: dayDiff(t.due) }))
    .filter((t) => t.days >= 0 && t.days <= 3)
    .sort((a, b) => a.days - b.days || (b.starred ? 1 : 0) - (a.starred ? 1 : 0));
  if (!red.length) continue;
  let devices = (await userRef.collection('devices').get()).docs;
  // Tokens saved by the removed Android (Capacitor) app: FCM accepts them but nothing can show a web push there.
  const stale = devices.filter((d) => /; wv\)/.test(d.get('ua') || ''));
  if (stale.length && !DRY) { await Promise.all(stale.map((d) => d.ref.delete())); pruned += stale.length; }
  devices = devices.filter((d) => !stale.includes(d));
  if (!devices.length) continue;
  users++;

  const title = red.some((t) => t.days === 0) ? `วันนี้มีงานต้องส่ง · ใกล้ส่ง ${red.length} งาน` : `งานใกล้ส่ง ${red.length} งาน`;
  const lines = red.slice(0, 4).map((t) => `${t.starred ? '★ ' : ''}${t.title} (${label(t.days)})`);
  const body = lines.join('\n') + (red.length > 4 ? `\nและอีก ${red.length - 4} งาน` : '');
  if (DRY) {
    console.log(`[dry] ${userRef.id.slice(0, 4)}…: ${devices.length} device(s) · ${title}`);
    devices.forEach((d) => console.log(deviceLine(d, 'would send')));
    continue;
  }

  const tokens = devices.map((d) => d.id);
  const res = await fcm.sendEachForMulticast({
    tokens,
    data: { title, body, tag: `due-${bkkToday}` },
    webpush: { headers: { Urgency: 'high', TTL: String(12 * 3600) } },
  });
  sent += res.successCount; failed += res.failureCount;
  console.log(`${userRef.id.slice(0, 4)}…: ${devices.length} device(s)`);
  res.responses.forEach((r, i) => console.log(deviceLine(devices[i], r.success ? 'accepted by FCM' : r.error?.code)));
  // Remove tokens of uninstalled/expired devices.
  await Promise.all(res.responses.map((r, i) => {
    const code = r.error?.code ?? '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token') || code.includes('invalid-argument')) {
      pruned++;
      return devices[i].ref.delete();
    }
  }));
}
console.log(`date=${bkkToday} hour=${bkkHour}${FORCE ? ' (force)' : ''} users=${users} sent=${sent} failed=${failed} pruned=${pruned}`);
