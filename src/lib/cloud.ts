// Firebase Auth (Google) + Firestore sync. Loaded lazily so device-only users don't download it.
// Data layout: users/{uid}/tasks/{taskId}, users/{uid}/private/settings { geminiKey }, users/{uid}/devices/{fcmToken}.
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider, deleteUser, getAuth, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, signInWithCredential, signInWithPopup, signOut,
  type User,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import {
  clearIndexedDbPersistence, collection, deleteDoc, doc, getDoc, getDocsFromServer, initializeFirestore, terminate, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc, writeBatch, type DocumentReference,
} from 'firebase/firestore';
import { firebaseConfig, googleWebClientId } from './firebase-config';
import type { Task } from './store';

const app = initializeApp(firebaseConfig!);
// In the Android/iOS app the web view can't open Google's popup (nor load its helper iframe),
// so sign-in runs natively and the session is kept in IndexedDB.
const native = Capacitor.isNativePlatform();
// Web: getAuth already keeps the session on this device (IndexedDB, localStorage fallback). Forcing
// setPersistence(browserLocalPersistence) on every start moved the session between stores (delete, then write),
// which could lose it if the page reloaded or another tab read in between: random sign-outs.
const auth = native ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
// Offline-first: reads/writes work without network and sync when back online.
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

export interface CloudUser { uid: string; name: string; email: string; photo: string | null }
const toUser = (u: User): CloudUser => ({ uid: u.uid, name: u.displayName ?? u.email ?? 'ผู้ใช้', email: u.email ?? '', photo: u.photoURL });

export function watchAuth(cb: (u: CloudUser | null) => void): () => void {
  return onAuthStateChanged(auth, (u) => cb(u ? toUser(u) : null));
}

const authError = (code: string) => Object.assign(new Error(code), { code });

/** Native app: Google account picker → Firebase credential. */
async function nativeGoogleCredential() {
  if (!googleWebClientId) throw authError('auth/no-web-client-id');
  await SocialLogin.initialize({ google: { webClientId: googleWebClientId } });
  const res = await SocialLogin.login({ provider: 'google', options: {} }).catch((e: { code?: string }) => {
    throw e.code === 'USER_CANCELLED' ? authError('auth/popup-closed-by-user') : e;
  });
  const idToken = (res.result as { idToken?: string | null }).idToken;
  if (!idToken) throw authError('auth/missing-id-token');
  return GoogleAuthProvider.credential(idToken);
}

const googleProvider = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
};

export async function signInGoogle(): Promise<CloudUser> {
  if (native) return toUser((await signInWithCredential(auth, await nativeGoogleCredential())).user);
  // Popup only: redirect sign-in breaks on Safari/iOS for sites not hosted on the
  // Firebase auth domain (cross-site storage is blocked), and GitHub Pages is one of them.
  return toUser((await signInWithPopup(auth, googleProvider())).user);
}

/** Sign out and wipe the offline cache so the next person on this device can't read the data. */
export async function signOutUser(): Promise<void> {
  await signOut(auth);
  // Forget the Google account picked in the app, so the next sign-in asks again (and can switch account).
  if (native) await SocialLogin.logout({ provider: 'google' }).catch(() => {});
  try { await terminate(db); await clearIndexedDbPersistence(db); } catch { /* best effort */ }
}

const tasksCol = (uid: string) => collection(db, 'users', uid, 'tasks');
const clean = (t: Task) => ({ ...t, detail: t.detail ?? '', due: t.due ?? null, doneAt: t.doneAt ?? null, starred: !!t.starred });

export function subscribeTasks(uid: string, cb: (tasks: Task[]) => void, onError: (e: unknown) => void): () => void {
  return onSnapshot(tasksCol(uid), (snap) => cb(snap.docs.map((d) => d.data() as Task)), onError);
}

export const putTask = (uid: string, t: Task) => setDoc(doc(db, 'users', uid, 'tasks', t.id), clean(t));

/** Upload device-only tasks into the account (first sign-in on this device). */
export async function importTasks(uid: string, list: Task[]): Promise<void> {
  for (let i = 0; i < list.length; i += 400) {
    const batch = writeBatch(db);
    for (const t of list.slice(i, i + 400)) batch.set(doc(db, 'users', uid, 'tasks', t.id), clean(t));
    await batch.commit();
  }
}

async function removeRefs(refs: DocumentReference[]): Promise<void> {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    for (const r of refs.slice(i, i + 400)) batch.delete(r);
    await batch.commit();
  }
}

export const removeAll = (uid: string, ids: string[]) => removeRefs(ids.map((id) => doc(db, 'users', uid, 'tasks', id)));

/**
 * Delete the account (store rules: users must be able to do this in the app): confirm who it is with Google
 * again (Firebase only deletes a user who signed in recently), then delete every doc under users/{uid},
 * then the Auth user, then this device's offline cache. Needs a connection: deletes must reach the server.
 */
export async function deleteAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw authError('auth/no-current-user');
  if (!navigator.onLine) throw authError('auth/network-request-failed');
  // Reauth first, so a cancelled picker leaves the account untouched (and a different Google account is refused).
  if (native) await reauthenticateWithCredential(user, await nativeGoogleCredential());
  else await reauthenticateWithPopup(user, googleProvider());
  for (const name of ['tasks', 'devices', 'private']) {
    const snap = await getDocsFromServer(collection(db, 'users', user.uid, name));
    await removeRefs(snap.docs.map((d) => d.ref));
  }
  await deleteUser(user);
  if (native) await SocialLogin.logout({ provider: 'google' }).catch(() => {});
  try { await terminate(db); await clearIndexedDbPersistence(db); } catch { /* best effort */ }
}

const settingsRef = (uid: string) => doc(db, 'users', uid, 'private', 'settings');
/** null = never set in the account; '' = removed on purpose (other devices drop theirs too). */
export async function getCloudGeminiKey(uid: string): Promise<string | null> {
  const k = (await getDoc(settingsRef(uid))).data()?.geminiKey;
  return typeof k === 'string' ? k : null;
}
export const setCloudGeminiKey = (uid: string, key: string) => setDoc(settingsRef(uid), { geminiKey: key }, { merge: true });

// Push devices: users/{uid}/devices/{fcmToken} (read by the daily sender in scripts/notify.mjs).
export const saveDevice = (uid: string, token: string) =>
  setDoc(doc(db, 'users', uid, 'devices', token), { token, ua: navigator.userAgent.slice(0, 200), updatedAt: Date.now() });
export const removeDevice = (uid: string, token: string) => deleteDoc(doc(db, 'users', uid, 'devices', token));
export const loadPush = () => import('./push');
