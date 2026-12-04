import { useEffect, useId, useState } from 'react';
import { prefetchCloud, type CloudModule } from '../lib/account';
import type { PushState } from '../lib/push';
import type { CloudUser } from '../lib/cloud';
import { getGeminiKey } from '../lib/gemini';
import { isIOS, isStandalone } from '../lib/reminders';
import { Mascot } from './Bits';
import { IconSpark, IconWarn } from './Icons';
import { Modal } from './Modal';

/** Account (Google sign-in + sync) and app settings in one sheet. */
export function AccountPanel({ enabled, user, cloud, taskCount, onSignIn, onSignOut, onDeleteAccount, onOpenAi, onClose, onToast }: {
  enabled: boolean; user: CloudUser | null; cloud: CloudModule | null; taskCount: number; onToast: (m: string, error?: boolean) => void;
  onSignIn: () => Promise<void>; onSignOut: () => Promise<void>; onDeleteAccount: () => Promise<void>; onOpenAi: () => void; onClose: () => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const hasKey = !!getGeminiKey();
  useEffect(() => { if (enabled && !user) prefetchCloud(); }, [enabled, user]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await fn(); } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      setError(code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
        ? (confirmDelete ? 'ยกเลิกแล้ว · บัญชียังอยู่ครบ' : 'ยกเลิกการเข้าสู่ระบบ')
        : code === 'auth/popup-blocked' ? 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ แตะปุ่มอีกครั้ง หรืออนุญาตป๊อปอัปสำหรับเว็บนี้'
        : code === 'auth/network-request-failed' ? 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง'
        : code === 'auth/unauthorized-domain' ? 'โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase'
        : code === 'auth/user-mismatch' ? 'เลือกบัญชี Google คนละบัญชีกับที่เข้าสู่ระบบอยู่' : `${confirmDelete ? 'ลบบัญชีไม่สำเร็จ' : 'เข้าสู่ระบบไม่สำเร็จ'} ลองใหม่อีกครั้ง${code ? ` (${code})` : ''}`);
    } finally { setBusy(false); }
  };

  return (
    <Modal labelledBy={id} onClose={onClose}>
      <div className="form">
        <div className="form-head">
          {user?.photo ? <img className="avatar" src={user.photo} alt="" referrerPolicy="no-referrer" /> : <Mascot size={44} />}
          <div className="grow">
            <h2 id={id} className="h-sec">{user ? user.name : 'บัญชีของฉัน'}</h2>
            <p className="t-xs">{user ? user.email : 'ยังไม่ได้เข้าสู่ระบบ · ข้อมูลอยู่ในเครื่องนี้เท่านั้น'}</p>
          </div>
        </div>

        {!enabled ? (
          <p className="quote">ระบบบัญชียังไม่เปิดใช้งาน ตอนนี้งานถูกเก็บไว้ในเครื่องนี้</p>
        ) : user ? (
          <div className="sync-ok">
            <p className="t-body">✓ ซิงก์อยู่ · งานของคุณ {taskCount} รายการเก็บในบัญชีนี้</p>
            <p className="t-xs">เข้าสู่ระบบด้วยบัญชีเดียวกันบนเครื่องอื่น ข้อมูลจะตามไปทันที ใช้งานออฟไลน์ได้และจะซิงก์เมื่อกลับมาออนไลน์</p>
          </div>
        ) : (
          <div className="col" style={{ gap: 10 }}>
            <p className="t-body">เข้าสู่ระบบเพื่อใช้ข้อมูลชุดเดียวกันทุกเครื่อง</p>
            <p className="t-xs">ครั้งแรกที่เข้าสู่ระบบ งานที่อยู่ในเครื่องนี้ ({taskCount} รายการ) จะถูกย้ายเข้าบัญชีให้</p>
            <button className="btn google" disabled={busy} onClick={() => run(onSignIn)}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>
              {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบด้วย Google'}
            </button>
          </div>
        )}
        {error && !confirmDelete && <span className="hint warn"><IconWarn width={16} height={16} />{error}</span>}

        <InstallRow />
        {user && cloud && <NotifyRow uid={user.uid} cloud={cloud} onToast={onToast} />}

        <button className="setting-row" onClick={onOpenAi}>
          <IconSpark width={20} height={20} className="ic-brand" />
          <span className="grow">ตั้งค่า AI (Gemini)</span>
          <span className="t-xs">{hasKey ? 'ใส่ key แล้ว' : 'ยังไม่ได้ใส่ key'}</span>
        </button>

        {confirmDelete && user ? (
          // Users can delete their account and all its data themselves. Asks Google sign-in again before deleting.
          <div className="quote col" style={{ gap: 10 }} role="alert">
            <p className="t-body"><strong>ลบบัญชีถาวร?</strong></p>
            <p className="t-sm">งานทั้งหมด {taskCount} รายการ, Gemini key และการแจ้งเตือนที่เก็บในบัญชี {user.email} จะถูกลบจากทุกเครื่อง และกู้คืนไม่ได้ จะให้เลือกบัญชี Google อีกครั้งเพื่อยืนยัน</p>
            {error && <span className="hint warn"><IconWarn width={16} height={16} />{error}</span>}
            <div className="acts">
              <span className="grow" />
              <button className="btn g sm" disabled={busy} onClick={() => { setConfirmDelete(false); setError(''); }}>ยกเลิก</button>
              <button className="btn danger-p" disabled={busy} onClick={() => run(onDeleteAccount)}>{busy ? 'กำลังลบ…' : 'ลบบัญชีถาวร'}</button>
            </div>
          </div>
        ) : (
          <div className="acts">
            {user && <button className="btn g sm danger" disabled={busy} onClick={() => run(onSignOut)}>ออกจากระบบ</button>}
            {user && <button className="btn g sm danger" disabled={busy} onClick={() => { setConfirmDelete(true); setError(''); }}>ลบบัญชี…</button>}
            <span className="grow" />
            <button className="btn s sm" onClick={onClose}>ปิด</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
const pushText = (state: PushState, hour: number): string => ({
  on: `เปิดอยู่บนเครื่องนี้ · แจ้งงานสีแดงทุกวัน ${hh(hour)}`,
  off: `แจ้งงานที่ต้องส่งวันนี้หรือภายใน 3 วัน ทุกวัน ${hh(hour)}`,
  denied: 'การแจ้งเตือนของ Onion Memo ถูกปิดอยู่ เปิดได้ในการตั้งค่าของเครื่องหรือเบราว์เซอร์',
  'needs-install': 'บน iPad/iPhone: แตะปุ่มแชร์ → “เพิ่มลงหน้าจอโฮม” แล้วเปิด Onion Memo จากไอคอนนั้น จึงจะเปิดแจ้งเตือนได้',
  unsupported: 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน',
})[state];

function NotifyRow({ uid, cloud, onToast }: { uid: string; cloud: CloudModule; onToast: (m: string, error?: boolean) => void }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [hour, setHour] = useState(cloud.NOTIFY_HOUR_DEFAULT);
  useEffect(() => { cloud.loadPush().then((p) => p.pushState()).then(setState).catch(() => setState('unsupported')); }, [cloud]);
  useEffect(() => { cloud.getNotifyHour(uid).then(setHour).catch(() => {}); }, [cloud, uid]);

  const toggle = async () => {
    setBusy(true);
    try {
      const p = await cloud.loadPush();
      if (state === 'on') {
        await p.disablePush((t) => cloud.removeDevice(uid, t));
        setState('off'); onToast('ปิดการแจ้งเตือนบนเครื่องนี้แล้ว');
      } else {
        const s = await p.enablePush((t) => cloud.saveDevice(uid, t));
        setState(s);
        if (s === 'on') onToast(`เปิดการแจ้งเตือนแล้ว · จะแจ้งงานใกล้ส่งทุกวัน ${hh(hour)}`);
      }
    } catch {
      onToast('เปิดการแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง', true);
    } finally { setBusy(false); }
  };

  const pickHour = (h: number) => {
    const before = hour;
    setHour(h);
    cloud.setNotifyHour(uid, h).then(() => onToast(`จะแจ้งเตือนทุกวันเวลา ${hh(h)} (ทุกเครื่องในบัญชีนี้)`))
      .catch(() => { setHour(before); onToast('บันทึกเวลาแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง', true); });
  };

  const test = async () => {
    try {
      const r = await (await cloud.loadPush()).testNotification();
      if (r.permission !== 'granted') onToast('เบราว์เซอร์ยังไม่อนุญาตแจ้งเตือนของเว็บนี้ ปิดแล้วเปิดแจ้งเตือนใหม่', true);
      // The browser holds the notification; if it is not on screen, the phone hid it (Android notification category).
      else if (r.listed) onToast('ส่งแจ้งเตือนทดสอบแล้ว · ถ้าไม่เห็นบนจอ แปลว่ามือถือซ่อนไว้: ตั้งค่า → แอป → เบราว์เซอร์ → การแจ้งเตือน → หมวดหมู่ เปิดหมวดของเว็บนี้');
      else onToast('เบราว์เซอร์ไม่ยอมแสดงแจ้งเตือน ลองเปิดการแจ้งเตือนของเว็บนี้ในตั้งค่าของเบราว์เซอร์', true);
    } catch { onToast('แสดงแจ้งเตือนทดสอบไม่ได้ ลองปิดแล้วเปิดแจ้งเตือนใหม่', true); }
  };

  const canToggle = state === 'on' || state === 'off';
  return (
    <div className="setting-row notify">
      <span className="bell" aria-hidden="true">🔔</span>
      <span className="grow">
        <span className="row-title">แจ้งเตือนงานใกล้ส่ง</span>
        <span className="t-xs">{state ? pushText(state, hour) : 'กำลังตรวจสอบ…'}</span>
        {canToggle && (
          <label className="t-xs hour-pick">
            เวลาแจ้งเตือน{' '}
            <select value={hour} onChange={(e) => pickHour(Number(e.target.value))}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hh(h)}</option>)}
            </select>
            {' '}น. (เวลาไทย)
          </label>
        )}
        {state === 'on' && <button type="button" className="link" onClick={test}>ทดสอบแจ้งเตือนบนเครื่องนี้</button>}
      </span>
      {canToggle && (
        <button className={`btn sm ${state === 'on' ? 'g' : 'p'}`} disabled={busy} onClick={toggle} aria-pressed={state === 'on'}>
          {busy ? '…' : state === 'on' ? 'ปิด' : 'เปิด'}
        </button>
      )}
    </div>
  );
}

// Chrome / Edge / Samsung Internet fire this once, early (this module loads with the app): keep it so the
// install button can open the system prompt later. Safari has no such event, so iPhone/iPad get instructions.
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };
let installPrompt: InstallPrompt | null = null;
addEventListener('beforeinstallprompt', (e) => { installPrompt = e as InstallPrompt; });
addEventListener('appinstalled', () => { installPrompt = null; });

function InstallRow() {
  const [, setTick] = useState(0);
  const ios = isIOS();
  if (isStandalone() || (!installPrompt && !ios)) return null;
  const install = async () => {
    const p = installPrompt;
    if (!p) return;
    await p.prompt();
    await p.userChoice;
    installPrompt = null; // a prompt can be used once
    setTick((n) => n + 1);
  };
  return (
    <div className="setting-row notify">
      <span className="bell" aria-hidden="true">📲</span>
      <span className="grow">
        <span className="row-title">ติดตั้งลงหน้าจอโฮม</span>
        <span className="t-xs">{ios
          ? 'ใน Safari แตะปุ่มแชร์ → “เพิ่มลงหน้าจอโฮม” แล้วเปิด Onion Memo จากไอคอนนั้น (iPhone/iPad เปิดแจ้งเตือนได้หลังติดตั้ง)'
          : 'เปิดจากไอคอนได้เหมือนแอป และเปิดได้แม้ไม่มีเน็ต'}</span>
      </span>
      {!ios && <button className="btn sm p" onClick={install}>ติดตั้ง</button>}
    </div>
  );
}
