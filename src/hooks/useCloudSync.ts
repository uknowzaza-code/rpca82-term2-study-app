import { useCallback, useEffect, useRef, useState } from 'react';
import type { UserStudyState } from '../types/study';
import {
  fetchCloudGeminiKey,
  fetchCloudStudyState,
  getFirebaseRuntime,
  saveCloudGeminiKey,
  saveCloudStudyState,
  signInWithGoogleCloud,
  signOutCloud,
  subscribeCloudAuth,
  type CloudAuthUser,
} from '../utils/firebaseClient';
import { saveGeminiApiKey, saveStudyState } from '../utils/storage';
import { mergeStudyStates } from '../utils/syncMerge';

export type CloudSyncStatus =
  | 'checking'
  | 'unavailable'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export interface CloudSyncController {
  user: CloudAuthUser | null;
  status: CloudSyncStatus;
  lastSyncedAt: number | null;
  errorMessage: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  pushGeminiKey: (apiKey: string) => Promise<void>;
}

function formatFirebaseError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('permission-denied') || raw.includes('PERMISSION_DENIED')) {
    return 'บัญชีนี้ไม่มีสิทธิ์เข้าถึง Firestore หรือยังไม่ได้ Deploy firestore.rules (อนุญาตเฉพาะบัญชีส่วนตัวของคุณ)';
  }
  if (
    raw.includes('configuration-not-found') ||
    raw.includes('operation-not-allowed')
  ) {
    return 'กรุณาเปิดใช้งาน Google Sign-In ใน Firebase Console -> Authentication -> Sign-in method ก่อน';
  }
  if (raw.includes('failed-precondition') || raw.includes('NOT_FOUND')) {
    return 'กรุณาสร้างฐานข้อมูล Firestore Database ใน Firebase Console ก่อนเริ่มซิงก์';
  }
  return raw;
}

export function useCloudSync({
  studyState,
  geminiApiKey,
  onMergedStudyState,
  onSyncedGeminiKey,
}: {
  studyState: UserStudyState;
  geminiApiKey: string;
  onMergedStudyState: (merged: UserStudyState) => void;
  onSyncedGeminiKey: (key: string) => void;
}): CloudSyncController {
  const [user, setUser] = useState<CloudAuthUser | null>(null);
  const [status, setStatus] = useState<CloudSyncStatus>('checking');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const studyStateRef = useRef(studyState);
  studyStateRef.current = studyState;
  const geminiKeyRef = useRef(geminiApiKey);
  geminiKeyRef.current = geminiApiKey;

  const lastPushedUpdatedAtRef = useRef<number>(studyState.updatedAt ?? 0);
  const hasInitialMergedRef = useRef(false);

  const runPullAndMerge = useCallback(
    async (uid: string) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatus('offline');
        return;
      }
      setStatus('syncing');
      setErrorMessage(null);
      try {
        const [remoteState, remoteKey] = await Promise.all([
          fetchCloudStudyState(uid),
          fetchCloudGeminiKey(uid),
        ]);

        const localNow = studyStateRef.current;
        const merged = remoteState
          ? mergeStudyStates(localNow, remoteState)
          : { ...localNow, updatedAt: localNow.updatedAt ?? Date.now() };

        saveStudyState(merged);
        onMergedStudyState(merged);
        lastPushedUpdatedAtRef.current = merged.updatedAt ?? Date.now();
        await saveCloudStudyState(uid, merged);

        // Sync private Gemini API key both ways
        const localKey = geminiKeyRef.current.trim();
        if (!localKey && remoteKey) {
          saveGeminiApiKey(remoteKey);
          onSyncedGeminiKey(remoteKey);
        } else if (localKey && !remoteKey) {
          await saveCloudGeminiKey(uid, localKey);
        }

        hasInitialMergedRef.current = true;
        setLastSyncedAt(Date.now());
        setStatus('synced');
      } catch (error) {
        setErrorMessage(formatFirebaseError(error));
        setStatus('error');
      }
    },
    [onMergedStudyState, onSyncedGeminiKey],
  );

  // Initialize Firebase Auth listener lazily
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      const rt = await getFirebaseRuntime();
      if (!active) return;
      if (!rt) {
        setStatus('unavailable');
        return;
      }
      unsubscribe = await subscribeCloudAuth((nextUser) => {
        if (!active) return;
        setUser(nextUser);
        if (!nextUser) {
          hasInitialMergedRef.current = false;
          setStatus('signed-out');
          return;
        }
        void runPullAndMerge(nextUser.uid);
      });
    })();

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [runPullAndMerge]);

  // Debounced background push when studyState changes locally
  useEffect(() => {
    if (!user || !hasInitialMergedRef.current) return;
    const currentUpdatedAt = studyState.updatedAt ?? 0;
    if (currentUpdatedAt <= lastPushedUpdatedAtRef.current) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('offline');
      return;
    }

    const timer = window.setTimeout(async () => {
      setStatus('syncing');
      try {
        await saveCloudStudyState(user.uid, studyStateRef.current);
        lastPushedUpdatedAtRef.current =
          studyStateRef.current.updatedAt ?? Date.now();
        setLastSyncedAt(Date.now());
        setErrorMessage(null);
        setStatus('synced');
      } catch (error) {
        setErrorMessage(formatFirebaseError(error));
        setStatus('error');
      }
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [user, studyState]);

  // Re-sync automatically when device comes back online
  useEffect(() => {
    if (!user) return;
    const onOnline = () => {
      void runPullAndMerge(user.uid);
    };
    const onOffline = () => {
      setStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, runPullAndMerge]);

  const signIn = useCallback(async () => {
    setErrorMessage(null);
    setStatus('syncing');
    try {
      await signInWithGoogleCloud();
    } catch (error) {
      setErrorMessage(formatFirebaseError(error));
      setStatus('error');
    }
  }, []);

  const signOut = useCallback(async () => {
    setErrorMessage(null);
    await signOutCloud();
    setUser(null);
    hasInitialMergedRef.current = false;
    setStatus('signed-out');
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return;
    await runPullAndMerge(user.uid);
  }, [user, runPullAndMerge]);

  const pushGeminiKey = useCallback(
    async (apiKey: string) => {
      if (!user) return;
      try {
        await saveCloudGeminiKey(user.uid, apiKey);
      } catch (error) {
        setErrorMessage(formatFirebaseError(error));
      }
    },
    [user],
  );

  return {
    user,
    status,
    lastSyncedAt,
    errorMessage,
    signIn,
    signOut,
    syncNow,
    pushGeminiKey,
  };
}
