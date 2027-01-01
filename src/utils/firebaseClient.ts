import type { UserStudyState } from '../types/study';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export interface CloudAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface FirebaseRuntime {
  app: import('firebase/app').FirebaseApp;
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
}

let cachedRuntimePromise: Promise<FirebaseRuntime | null> | null = null;

function readEnvFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;
  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }
  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId,
  };
}

async function resolveFirebaseConfig(): Promise<FirebaseWebConfig | null> {
  const fromEnv = readEnvFirebaseConfig();
  if (fromEnv) return fromEnv;

  // On Firebase Hosting, /__/firebase/init.json is served automatically with zero hardcoded keys
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return null;
  }
  try {
    const resp = await fetch('/__/firebase/init.json', { cache: 'no-store' });
    if (!resp.ok) return null;
    const contentType = resp.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) return null;
    const json = (await resp.json()) as Partial<FirebaseWebConfig>;
    if (json.apiKey && json.authDomain && json.projectId && json.appId) {
      return json as FirebaseWebConfig;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Lazily loads Firebase SDK modules and initializes Auth + Firestore.
 * Returns null gracefully when Firebase Hosting config / env vars are absent.
 */
export async function getFirebaseRuntime(): Promise<FirebaseRuntime | null> {
  if (cachedRuntimePromise) {
    return cachedRuntimePromise;
  }
  cachedRuntimePromise = (async () => {
    const config = await resolveFirebaseConfig();
    if (!config) return null;

    const [{ initializeApp, getApps }, { getAuth }, { getFirestore }] =
      await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore'),
      ]);

    const existing = getApps();
    const app = existing.length > 0 ? existing[0] : initializeApp(config);
    const auth = getAuth(app);
    const db = getFirestore(app);
    return { app, auth, db };
  })();

  return cachedRuntimePromise;
}

export async function subscribeCloudAuth(
  onChange: (user: CloudAuthUser | null) => void,
): Promise<(() => void) | null> {
  const rt = await getFirebaseRuntime();
  if (!rt) return null;
  const { onAuthStateChanged } = await import('firebase/auth');
  return onAuthStateChanged(rt.auth, (user) => {
    if (!user) {
      onChange(null);
      return;
    }
    onChange({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    });
  });
}

export async function signInWithGoogleCloud(): Promise<CloudAuthUser> {
  const rt = await getFirebaseRuntime();
  if (!rt) {
    throw new Error('Firebase config is not available on this host.');
  }
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } =
    await import('firebase/auth');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(rt.auth, provider);
    return {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName,
      photoURL: cred.user.photoURL,
    };
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(rt.auth, provider);
      throw new Error('กำลังนำทางไปยังหน้าลงชื่อเข้าใช้ Google...');
    }
    throw error;
  }
}

export async function signOutCloud(): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  const { signOut } = await import('firebase/auth');
  await signOut(rt.auth);
}

export async function fetchCloudStudyState(
  uid: string,
): Promise<UserStudyState | null> {
  const rt = await getFirebaseRuntime();
  if (!rt) return null;
  const { doc, getDoc } = await import('firebase/firestore');
  const ref = doc(rt.db, 'users', uid, 'study', 'state');
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as UserStudyState;
}

export async function saveCloudStudyState(
  uid: string,
  state: UserStudyState,
): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  const { doc, setDoc } = await import('firebase/firestore');
  const ref = doc(rt.db, 'users', uid, 'study', 'state');
  await setDoc(ref, state, { merge: false });
}

export async function fetchCloudGeminiKey(uid: string): Promise<string | null> {
  const rt = await getFirebaseRuntime();
  if (!rt) return null;
  const { doc, getDoc } = await import('firebase/firestore');
  const ref = doc(rt.db, 'users', uid, 'secrets', 'gemini');
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data() as { apiKey?: unknown };
  return typeof data.apiKey === 'string' ? data.apiKey : null;
}

export async function saveCloudGeminiKey(
  uid: string,
  apiKey: string,
): Promise<void> {
  const rt = await getFirebaseRuntime();
  if (!rt) return;
  const { doc, setDoc, deleteDoc } = await import('firebase/firestore');
  const ref = doc(rt.db, 'users', uid, 'secrets', 'gemini');
  const trimmed = apiKey.trim();
  if (!trimmed) {
    await deleteDoc(ref);
    return;
  }
  await setDoc(ref, { apiKey: trimmed, updatedAt: Date.now() });
}
