import { useCallback, useEffect, useState } from 'react';
import { firebaseConfig } from './firebase-config';
import type { CloudUser } from './cloud';

export type CloudModule = typeof import('./cloud');
export const cloudEnabled = firebaseConfig !== null;
let modPromise: Promise<CloudModule> | null = null;
let loaded: CloudModule | null = null;
export const loadCloud = () => (modPromise ??= import('./cloud').then((m) => (loaded = m)));
/** Load Firebase ahead of the tap so the Google popup opens inside the user gesture
 *  (Safari/iPad blocks popups opened after an await). */
export const prefetchCloud = () => { if (cloudEnabled) void loadCloud(); };

const HINT = 'stt.signedIn'; // lets us load Firebase eagerly only for people who use an account
const PROFILE = 'stt.profile'; // last signed-in profile, shown instantly while Firebase boots
const hinted = () => { try { return cloudEnabled && localStorage.getItem(HINT) === '1'; } catch { return false; } };
const setHint = (on: boolean) => { try { if (on) localStorage.setItem(HINT, '1'); else localStorage.removeItem(HINT); } catch { /* storage blocked */ } };
// Start downloading Firebase as soon as the app script runs (before React mounts) for signed-in users.
if (hinted()) void loadCloud();

function cachedProfile(): CloudUser | null {
  try { const raw = localStorage.getItem(PROFILE); return raw ? (JSON.parse(raw) as CloudUser) : null; } catch { return null; }
}
function rememberProfile(u: CloudUser | null) {
  try { if (u) localStorage.setItem(PROFILE, JSON.stringify(u)); else localStorage.removeItem(PROFILE); } catch { /* ignore */ }
}

export function useAccount() {
  const [user, setUser] = useState<CloudUser | null>(() => (hinted() ? cachedProfile() : null));
  const [cloud, setCloud] = useState<CloudModule | null>(null);
  const [checking, setChecking] = useState(hinted);

  // Returning user: load Firebase at start. New sign-in: loaded by signIn(). Either way one auth listener
  // then follows the session for as long as the app is open.
  useEffect(() => {
    if (hinted()) loadCloud().then(setCloud).catch(() => setChecking(false));
  }, []);
  useEffect(() => {
    if (!cloud) return;
    return cloud.watchAuth((u) => {
      setUser(u); setChecking(false);
      if (u) rememberProfile(u);
      // A null here can be a passing glitch (auth storage briefly unreadable, another tab mid-write). It used to
      // clear the hint, so later starts never loaded Firebase and the user looked signed out for good.
      // Now only an explicit sign-out or account delete clears it; the next start simply checks again.
    });
  }, [cloud]);

  const signIn = useCallback(async () => {
    // Use the already-loaded module synchronously so the popup is opened in the same tap.
    const m = loaded ?? (await loadCloud());
    const u = await m.signInGoogle();
    setHint(true);
    rememberProfile(u);
    setUser(u);
    setCloud(m);
  }, []);

  const signOut = useCallback(async () => {
    const m = cloud ?? (await loadCloud());
    await m.signOutUser();
    setHint(false);
    rememberProfile(null);
    setUser(null);
    // The Firestore instance was terminated to wipe its offline cache; start fresh.
    location.reload();
  }, [cloud]);

  const deleteAccount = useCallback(async () => {
    await (cloud ?? (await loadCloud())).deleteAccount();
    setHint(false);
    rememberProfile(null);
    try { localStorage.removeItem('stt.pushToken'); } catch { /* storage blocked */ }
    location.reload();
  }, [cloud]);

  return { enabled: cloudEnabled, user, cloud, checking, signIn, signOut, deleteAccount };
}
