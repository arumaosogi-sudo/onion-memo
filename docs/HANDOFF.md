# Onion Memo: สรุปงานทั้งหมด + วิธีทำต่อบนเครื่องอื่น

อัปเดตล่าสุด: 3 ธ.ค. 2569 (2026-12-03)

- เว็บจริง: https://arumaosogi-sudo.github.io/onion-memo/
- Repo: https://github.com/arumaosogi-sudo/onion-memo (branch `main`, push แล้ว deploy อัตโนมัติ)
- Figma: https://www.figma.com/design/1PLMgNYpSb16K9VY7EgbFH/
- Firebase project: `onion-memo-fbbe4` (บัญชี Google ที่สร้าง: arumaosogi@gmail.com)

---

## 1. เริ่มทำงานบนเครื่องใหม่

ต้องมี Node.js 20+ และ Git

```bash
git clone https://github.com/arumaosogi-sudo/onion-memo.git
cd onion-memo
npm install
npm run dev      # http://localhost:5173
npm test         # 13 เทสของตัวแยกข้อความไทย
npm run build    # tsc + vite build -> dist/
```

ตั้งชื่อผู้ commit ให้เหมือนเดิม:

```bash
git config user.name "Nitiphum Hongson"
git config user.email "6731503017@lamduan.mfu.ac.th"
```

ข้อตกลง: ไม่ใส่บรรทัด `Co-Authored-By: Claude` ใน commit ของ repo นี้

สิ่งที่ **ไม่อยู่ใน repo** (ตั้งใจ เพราะเป็นความลับ) และต้องจัดการเองถ้าจำเป็น:

| อะไร | อยู่ที่ไหน | ใช้ทำอะไร |
|---|---|---|
| Gemini API key | ใส่ในแอป: บัญชี → ตั้งค่า AI (เก็บใน localStorage และซิงก์ไปบัญชี Firestore `users/{uid}/private/settings`) | AI ช่วยแยกหัวข้อ/รายละเอียด/วันส่ง |
| Firebase service account (JSON) | GitHub → Settings → Secrets → `FIREBASE_SERVICE_ACCOUNT` เท่านั้น (ไฟล์ในเครื่องลบแล้ว) | ส่งแจ้งเตือนรายวัน |
| Firebase CLI login | `npx firebase-tools login` บนเครื่องใหม่ | deploy `firestore.rules` |

ค่า `src/lib/firebase-config.ts` และใน `public/firebase-messaging-sw.js` เป็น Firebase web config (เปิดเผยได้ตามปกติของ Firebase) ความปลอดภัยของข้อมูลอยู่ที่ `firestore.rules`

แนะนำ: เคย paste Gemini key และ service account ลงในแชทกับ AI มาแล้ว ควรสร้าง key ใหม่ (rotate) แล้วลบ key เก่าทิ้ง

---

## 2. แอปทำอะไรได้บ้าง (ฟีเจอร์ปัจจุบัน)

- **พิมพ์งานเป็นประโยคไทย** → "ให้ AI ช่วยแยก" หรือ "+ เพิ่ม" → **Review Board** เด้งขึ้นให้ตรวจ/แก้ หัวข้อ รายละเอียด วันส่ง ก่อนบันทึก (มีตัวเลือก "ไม่มีกำหนดส่ง" และลิงก์วันทางเลือกเมื่อวันกำกวม)
  - แตะตรงไหนก็ได้ในกรอบพิมพ์ = เข้าโหมดพิมพ์ (กรอบเป็น `<label>` ของ textarea จึงเปิดคีย์บอร์ดมือถือได้)
- **AI (Gemini)** เรียกจากเบราว์เซอร์โดยตรง โมเดล `gemini-3.5-flash-lite` สำรอง `gemini-3.5-flash`, `thinkingLevel: minimal`, JSON schema + ตัวอย่างภาษาไทย ถ้าไม่มี key/ล่ม/ออฟไลน์ ใช้ตัวแยกในเครื่อง (`parse.ts`) แทน
- **สถานะความเร่งด่วน**: เลยกำหนด / วันนี้ / ด่วน 1–3 วัน (สีแดง) / ต้องเริ่มทำ 4–5 วัน / ยังมีเวลา ≥6 / ไม่มีวัน
- **ปฏิทิน** สัปดาห์/เดือน มีจุดรูปทรงต่างกันตามระดับ แตะวันเพื่อกรอง, แถบแจ้งเตือนด้านบนแตะเพื่อกรองงานด่วน
- **ติดดาว (สำคัญ)**: ปุ่มดาวบนการ์ด งานติดดาวเรียงขึ้นก่อน มีชิปกรอง "สำคัญ"
- **เสร็จงาน** → เอฟเฟกต์สีเขียว (ใบหัวหอมพุ่ง + เครื่องหมายถูก "เสร็จแล้ว เก่งมาก!") + Toast "เลิกทำ" → ย้ายไป **Memory Box** เก็บ 30 วันแล้วลบเอง กู้คืนได้
- **บันทึกงาน** → เอฟเฟกต์สีม่วง (ดาว/หัวใจพุ่งรอบมาสคอต "บันทึกแล้ว!")
- **บัญชี Google (Firebase Auth)**: ไม่ล็อกอินก็ใช้ได้ (เก็บในเครื่อง) ล็อกอินแล้วงานซิงก์ทุกเครื่องผ่าน Firestore ใช้ออฟไลน์ได้ ล็อกอินครั้งแรกย้ายงานในเครื่องเข้าบัญชีให้
  - ใช้ popup เท่านั้น (redirect พังบน Safari/iPad สำหรับเว็บบน GitHub Pages) และโหลด Firebase ล่วงหน้าเพื่อให้ popup เปิดภายในการแตะ
  - เปิดแอปครั้งถัดไป: โหลด Firebase ทันทีตอนสคริปต์เริ่ม + จำชื่อ/รูปโปรไฟล์ไว้ + **หน้าโหลด** (มาสคอต + "กำลังโหลดงานของ …") จนกว่าบัญชีและงานพร้อม
  - ออกจากระบบ = ล้าง cache ออฟไลน์ในเครื่อง
  - ลบบัญชี: บัญชี → "ลบบัญชี…" → เลือกบัญชี Google ยืนยัน → ลบ `users/{uid}/tasks|devices|private` แล้วลบ Auth user (`deleteAccount` ใน `cloud.ts`)
- **แจ้งเตือน**
  - ในแอป: เปิดแอปวันละครั้งจะแจ้งงานใกล้ส่ง (`reminders.ts`)
  - Push จริง (FCM) แม้ปิดแอป: ทุกวัน **เวลาที่ผู้ใช้เลือก** (บัญชี → 🔔 → เวลาแจ้งเตือน, เวลาไทย, ค่าเริ่มต้น 08:00, ใช้ทุกเครื่องในบัญชี) เฉพาะงานสีแดง (ส่งวันนี้ถึงอีก 3 วัน ไม่รวมงานเลยกำหนด) งานติดดาวขึ้นก่อน
  - เปิดทีละเครื่อง: บัญชี → 🔔 → เปิด, iPhone/iPad ต้อง "เพิ่มลงหน้าจอโฮม" แล้วเปิดจากไอคอนก่อน
- **PWA**: manifest + ไอคอน ติดตั้งลงหน้าจอโฮมได้, โหมดมืดตาม `prefers-color-scheme`
  - เปิดได้แม้ออฟไลน์: `public/firebase-messaging-sw.js` (ตัวเดียวกับ push) แคชหน้าแอป (network ก่อน) และไฟล์ build `/assets/` (cache ก่อน) อ่านรายการไฟล์จาก `asset-manifest.json` ที่ `vite build` สร้าง ไฟล์ build เก่าถูกลบเอง; ลงทะเบียน SW ตอนเปิดแอป (`main.tsx`, เฉพาะ production)
  - หลัง deploy หน้าที่เปิดค้างไว้หาไฟล์เก่าไม่เจอ → รีโหลดเองครั้งเดียว (`vite:preloadError` ใน `main.tsx`)
  - ฟอนต์ Itim/Prompt มากับแอป (`@fontsource/*`) ไม่เรียก Google Fonts
  - ไม่มีปุ่มติดตั้งในแอป (ตัดสินใจ 4 ธ.ค. 2569): บน Samsung การติดตั้งเป็นแอปแยกทำให้แจ้งเตือนไปที่แอปนั้นแล้วไม่แสดง ใช้ผ่านเบราว์เซอร์แจ้งเตือนขึ้นปกติ (iPhone/iPad ยังต้อง "เพิ่มลงหน้าจอโฮม" เองถึงจะรับแจ้งเตือนได้)
  - ทดสอบออฟไลน์: `npm run build && npm run preview` เปิดหน้าเว็บสองครั้ง แล้วปิด server แล้วรีโหลด
- **Layout**: มือถือ (แถบล่าง), แท็บเล็ต ≥768px (แถบบน + ปฏิทินด้านข้าง), เดสก์ท็อป ≥1280px (แถบข้าง), รองรับจอ 320px

---

## 3. โครงสร้างโค้ด

```
src/
  App.tsx                 ต่อทุกส่วนเข้าด้วยกัน, nav, ตัวกรอง, หน้าโหลด, เอฟเฟกต์
  styles.css              tokens สีสว่าง/มืด, layout 3 ขนาด, คอมโพเนนต์ทั้งหมด
  lib/
    date.ts               วันที่ไทย/พ.ศ., urgencyOf()
    parse.ts (+ .test.ts) ตัวแยกข้อความไทยในเครื่อง
    gemini.ts             เรียก Gemini + prompt/schema, จัดการ key
    ai.ts                 ลอง Gemini ก่อน ไม่ได้ค่อยใช้ parse.ts
    store.ts              useTasks(): localStorage หรือ Firestore, Memory Box 30 วัน
    firebase-config.ts    Firebase web config
    account.ts            useAccount(): โหลด Firebase แบบ lazy, cache โปรไฟล์, signIn/signOut
    cloud.ts              Auth + Firestore (tasks, settings, devices)
    push.ts               เปิด/ปิด FCM บนเครื่อง (แสดงแจ้งเตือนทำใน public/firebase-messaging-sw.js เสมอ ทั้งตอนเปิดและปิดแอป)
    reminders.ts          แจ้งเตือนในแอป, ตรวจ iOS/standalone
  components/
    Home.tsx              AlertStrip, Composer, TaskCard
    TaskForm.tsx          Review Board / แก้ไขงาน
    Calendar.tsx          ปฏิทินสัปดาห์/เดือน
    Extras.tsx            Toast, EmptyState, MemoryBox, ConfirmModal
    AccountPanel.tsx      บัญชี, ปุ่มแจ้งเตือน 🔔, ตั้งค่า AI
    AiSettings.tsx        ใส่/ทดสอบ/ลบ Gemini key
    Celebrate.tsx         เอฟเฟกต์บันทึกแล้ว / เสร็จแล้ว
    Bits.tsx, Icons.tsx, Modal.tsx
public/                   ไอคอน, manifest, firebase-messaging-sw.js
scripts/notify.mjs        ตัวส่ง push รายวัน (firebase-admin)
.github/workflows/
  pages.yml               test → build (BASE_PATH=/onion-memo/) → deploy GitHub Pages
  notify.yml              cron ทุกชั่วโมง '0 * * * *' ส่งให้ผู้ใช้ที่เลือกชั่วโมงนั้น + กดรันเองได้ (dry_run, force = ส่งทุกคนตอนนี้)
firestore.rules           อ่าน/เขียนได้เฉพาะเจ้าของ users/{uid}/**
docs/design/              ไฟล์ HTML ต้นแบบดีไซน์ + สคริปต์ Figma
```

ข้อมูลใน Firestore:

- `users/{uid}/tasks/{taskId}`: `{ id, title, detail, due (YYYY-MM-DD|null), createdAt, doneAt|null, starred }`
- `users/{uid}/private/settings`: `{ geminiKey, notifyHour }`
- `users/{uid}/devices/{fcmToken}`: `{ token, ua, updatedAt }`

---

## 4. Deploy และงานดูแล

- **เว็บ**: push เข้า `main` → GitHub Actions `pages.yml` build + deploy เอง (~1–2 นาที)
- **Firestore rules**: แก้ `firestore.rules` แล้ว `npx firebase-tools deploy --only firestore:rules --project onion-memo-fbbe4`
- **ทดสอบแจ้งเตือน**: GitHub → Actions → "notify" → Run workflow (ติ๊ก `force` = ส่งทุกคนตอนนี้, `dry_run` = ดูเฉยๆ ไม่ส่ง) ดู log `date= users= sent= failed= pruned=` และบรรทัดรายเครื่อง (เบราว์เซอร์, token 6 ตัวท้าย, ผลจาก FCM)
- **เวลาแจ้งเตือน**: ผู้ใช้เลือกเองในแอป (`notifyHour` ใน settings) ค่าเริ่มต้นอยู่ที่ `NOTIFY_HOUR_DEFAULT` ทั้งใน `cloud.ts` และ `scripts/notify-time.mjs` (ต้องตรงกัน); ส่งวันละครั้งที่รอบแรกตั้งแต่ชั่วโมงนั้น (`lastNotified` กันส่งซ้ำ) รันเองจาก Actions ต้องติ๊ก `force` ถึงจะส่งทุกคนทันที
- **ตัวสั่งรันทุกชั่วโมง (สำคัญ)**: cron ของ GitHub เองช้าหลายชั่วโมง/ข้ามรอบ (ธ.ค. 2569 ไม่รันเลย 21 ชม.) จึงใช้ cron-job.org (ฟรี) เรียก workflow_dispatch แทน, cron ใน `notify.yml` เป็นแค่สำรอง
  1. GitHub → Settings → Developer settings → Fine-grained tokens → Generate: Repository access = เฉพาะ `onion-memo`, Permissions → Actions = Read and write (ต่ออายุก่อนหมด)
  2. cron-job.org → Create cronjob: URL `https://api.github.com/repos/arumaosogi-sudo/onion-memo/actions/workflows/notify.yml/dispatches`, ทุกชั่วโมง นาทีที่ 0, เขตเวลา Asia/Bangkok
  3. Advanced: Method `POST`, Headers `Accept: application/vnd.github+json`, `Authorization: Bearer <token>`, `X-GitHub-Api-Version: 2022-11-28`, Body `{"ref":"main"}` → กด Test ได้ 204 = ใช้ได้ (Actions จะมีรัน "workflow_dispatch" ขึ้น)
- **เปลี่ยนเงื่อนไขแจ้งเตือน**: แก้ช่วงวันใน `scripts/notify.mjs`
- Firebase Console → Authentication → Settings → Authorized domains ต้องมี `arumaosogi-sudo.github.io` (มีแล้ว)
- โปรเจกต์ Vercel เก่ายังไม่ได้ลบ (ตั้งใจเก็บไว้) ไม่ได้ใช้แล้ว ลบได้ภายหลังที่ vercel.com

---

## 4.1 แอปมือถือ: ใช้ PWA (ตัดสินใจ 3 ธ.ค. 2569)

- ไม่ทำแอปบน Google Play / App Store (ค่าใช้จ่ายสูง) ใช้เว็บแบบ PWA: ติดตั้งลงหน้าจอโฮม + push ผ่านเว็บ
- เคยทำแอป Android ด้วย Capacitor ไว้ (ล็อกอิน native, push native) แล้วถอดออก ดูโค้ดเดิมได้ที่ PR #3 (`git show 7f18ef3`) ถ้าจะกลับไปทำ
- Firebase ยังมีแอป Android `com.onionmemo.app` ลงทะเบียนอยู่ ไม่กระทบเว็บ ลบได้ใน Project settings

---

## 5. ดีไซน์ (Figma)

- ไฟล์ Figma ข้างบน มีเฟรมมือถือ/320px/แท็บเล็ต/เดสก์ท็อป, Memory Box, Review Board (รวม iPad), dark mode, flow เพิ่มงาน/เสร็จงาน (Section 06), prototype กดเล่นได้
- ฟอนต์: Itim (หัวข้อ), Prompt (เนื้อหา) โทนลาเวนเดอร์พาสเทล มาสคอตหัวหอม (= โลโก้แอป)
- `docs/design/*.html` ต้นแบบที่ใช้แปลงเข้า Figma, `notes.html` บันทึกการตัดสินใจ
- `docs/design/dark-mode.js` สคริปต์สร้าง Variables โหมดมืดใน Figma, `prototype-flows.js` สคริปต์ต่อ prototype (ยังค้างรันเพราะโควตา Figma MCP ของแพลน Starter เต็ม รันผ่าน Figma plugin/MCP ได้เมื่อโควตารีเซ็ต)

---

## 6. ประวัติการเปลี่ยนแปลงหลัก

1. ออกแบบ UI ใน Figma ตาม prompt + draft ผู้ใช้, เพิ่ม Review Board, 320px, tablet/desktop, dark mode, flows, prototype
2. สร้างเว็บแอปจริง React 18 + Vite 5 + TypeScript, localStorage, ตัวแยกไทยในเครื่อง
3. Deploy (เริ่มที่ Vercel) → ย้ายไป GitHub Pages อย่างเดียว ไม่มีข้อมูลตัวอย่าง
4. AI ช่วยแยกด้วย Gemini จริง + ปรับ prompt แยก หัวข้อใหญ่ / รายละเอียด
5. โลโก้มาสคอตหัวหอม, เปลี่ยนชื่อเป็น Onion Memo, repo `onion-memo`
6. ติดดาวงานสำคัญ, บัญชี Google + ซิงก์ Firestore, แก้ล็อกอิน iPad Safari
7. แจ้งเตือน push 08:00 งานสีแดง (FCM + GitHub Actions cron) ทดสอบส่งจริงแล้ว
8. หน้าโหลดตอนเปิดแอป + เข้าบัญชีเร็วขึ้น, ข้อความช่องพิมพ์ใหม่ + กรอบเข้มขึ้น, แตะทั้งกรอบเพื่อพิมพ์
9. เอฟเฟกต์ บันทึกแล้ว (ม่วง) / เสร็จแล้ว (เขียว)

## 7. ไอเดียทำต่อ (ยังไม่ได้ทำ)

- Rotate Gemini key และ service account key
- รันสคริปต์ Figma dark-mode Variables + prototype ให้ครบเมื่อโควตาพร้อม
- ลบโปรเจกต์ Vercel เก่าเมื่อแน่ใจ
