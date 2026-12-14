// Daily push at 08:00 Asia/Bangkok, run by Firebase (Cloud Scheduler) instead of GitHub Actions:
// GitHub started its daily cron 7-15 hours late (Dec 2026), so the 08:00 reminder arrived at night.
// For every user: tasks not done and due today or within 3 days ("red") -> one push to each device.
// Runs inside the project, so it needs no service-account secret.
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

initializeApp();
const db = getFirestore();
const fcm = getMessaging();
const label = (d) => (d === 0 ? 'วันนี้' : `เหลือ ${d} วัน`);

export const dailyDuePush = onSchedule(
  { schedule: '0 8 * * *', timeZone: 'Asia/Bangkok', region: 'asia-southeast1', retryCount: 0 },
  async () => {
    const bkkToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()); // YYYY-MM-DD
    const dayDiff = (iso) => Math.round((Date.UTC(...iso.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) -
      Date.UTC(...bkkToday.split('-').map((n, i) => (i === 1 ? n - 1 : +n)))) / 86_400_000);

    let users = 0, sent = 0, failed = 0, pruned = 0;
    for (const userRef of await db.collection('users').listDocuments()) {
      const tasksSnap = await userRef.collection('tasks').where('doneAt', '==', null).get();
      const red = tasksSnap.docs.map((d) => d.data())
        .filter((t) => typeof t.due === 'string')
        .map((t) => ({ ...t, days: dayDiff(t.due) }))
        .filter((t) => t.days >= 0 && t.days <= 3)
        .sort((a, b) => a.days - b.days || (b.starred ? 1 : 0) - (a.starred ? 1 : 0));
      if (!red.length) continue;
      const devices = (await userRef.collection('devices').get()).docs;
      if (!devices.length) continue;
      users++;

      const title = red.some((t) => t.days === 0) ? `วันนี้มีงานต้องส่ง · ใกล้ส่ง ${red.length} งาน` : `งานใกล้ส่ง ${red.length} งาน`;
      const lines = red.slice(0, 4).map((t) => `${t.starred ? '★ ' : ''}${t.title} (${label(t.days)})`);
      const body = lines.join('\n') + (red.length > 4 ? `\nและอีก ${red.length - 4} งาน` : '');

      const res = await fcm.sendEachForMulticast({
        tokens: devices.map((d) => d.id),
        data: { title, body, tag: `due-${bkkToday}` },
        webpush: { headers: { Urgency: 'high', TTL: String(12 * 3600) } },
      });
      sent += res.successCount; failed += res.failureCount;
      // Remove tokens of uninstalled/expired devices.
      await Promise.all(res.responses.map((r, i) => {
        const code = r.error?.code ?? '';
        if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token') || code.includes('invalid-argument')) {
          pruned++;
          return devices[i].ref.delete();
        }
      }));
    }
    logger.info(`date=${bkkToday} users=${users} sent=${sent} failed=${failed} pruned=${pruned}`);
  },
);
