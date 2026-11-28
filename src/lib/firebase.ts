import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CEFRLevel,
  CertificateRecord,
  DashboardPayload,
  LessonProgressRecord,
  UserProfile,
  VocabProgressRecord,
} from '../types/lms';

// Initialize Firebase SDK with the provisioned named Firestore database
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.firestoreDatabaseId
);

const BOOTSTRAP_ADMIN_EMAIL = 'marcellospropaganda@gmail.com';
const VALID_CEFR: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const VALID_LESSON_CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'] as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate live connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
    }
  }
}
void testConnection();

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 128);
  return cleaned.length > 0 ? cleaned : 'item';
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function normalizeCefr(level: string | undefined): CEFRLevel {
  return VALID_CEFR.includes(level as CEFRLevel) ? (level as CEFRLevel) : 'A1';
}

function normalizeLessonCefr(level: string | undefined): (typeof VALID_LESSON_CEFR)[number] {
  const upper = String(level || 'A1').toUpperCase();
  return (VALID_LESSON_CEFR as readonly string[]).includes(upper)
    ? (upper as (typeof VALID_LESSON_CEFR)[number])
    : 'A1';
}

function normalizeUnlockedLevels(levels: CEFRLevel[] | undefined): CEFRLevel[] {
  const filtered = Array.from(
    new Set((levels || ['A1']).filter((lv): lv is CEFRLevel => VALID_CEFR.includes(lv)))
  ).slice(0, 6);
  return filtered.length > 0 ? filtered : ['A1'];
}

export async function upsertUserProfileToFirestore(uid: string, profile: UserProfile): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid || !currentUser.emailVerified || !currentUser.email) {
    return;
  }

  const safeUid = sanitizeFirestoreId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  try {
    const existingSnap = await getDoc(ref);
    const fullName = (profile.fullName || currentUser.displayName || 'Estudante').trim().slice(0, 120) || 'Estudante';
    const currentLevel = normalizeCefr(profile.currentLevel);
    const unlockedLevels = normalizeUnlockedLevels(profile.unlockedLevels);
    const xpPoints = Math.round(clampNumber(profile.xpPoints ?? 0, 0, 10000000));
    const streakDays = Math.round(clampNumber(profile.streakDays ?? 1, 0, 10000));
    const weeklyGoalMinutes = Math.round(clampNumber(profile.weeklyGoalMinutes ?? 150, 15, 1200));
    const placementLevel =
      typeof profile.placementLevel === 'string' && profile.placementLevel.trim().length > 0
        ? profile.placementLevel.trim().slice(0, 10)
        : undefined;

    if (!existingSnap.exists()) {
      const isBootstrap = currentUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
      const createPayload: Record<string, unknown> = {
        uid: safeUid,
        email: currentUser.email.slice(0, 254),
        fullName,
        role: isBootstrap && profile.role === 'admin' ? 'admin' : 'student',
        status: 'active',
        currentLevel,
        unlockedLevels,
        xpPoints,
        streakDays,
        weeklyGoalMinutes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (placementLevel) {
        createPayload.placementLevel = placementLevel;
      }
      await setDoc(ref, createPayload);
    } else {
      const updatePayload: Record<string, unknown> = {
        fullName,
        currentLevel,
        unlockedLevels,
        xpPoints,
        streakDays,
        weeklyGoalMinutes,
        updatedAt: serverTimestamp(),
      };
      if (placementLevel) {
        updatePayload.placementLevel = placementLevel;
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncLessonProgressToFirestore(
  uid: string,
  progress: LessonProgressRecord
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid || !currentUser.emailVerified) {
    return;
  }

  const safeUid = sanitizeFirestoreId(uid);
  const safeLessonId = sanitizeFirestoreId(progress.lessonId);
  const path = `users/${safeUid}/lessonProgress/${safeLessonId}`;
  const ref = doc(db, 'users', safeUid, 'lessonProgress', safeLessonId);

  try {
    const existingSnap = await getDoc(ref);
    const completedSteps = (progress.completedSteps || [])
      .map((s) => Number(s))
      .filter((n) => Number.isFinite(n))
      .slice(0, 15);
    const currentStep = Math.round(clampNumber(progress.currentStep ?? 1, 1, 15));
    const hasValidScore =
      typeof progress.quizScore === 'number' && Number.isFinite(progress.quizScore);
    const quizScore = hasValidScore ? Math.round(clampNumber(progress.quizScore!, 0, 100)) : undefined;

    if (!existingSnap.exists()) {
      const createPayload: Record<string, unknown> = {
        userId: safeUid,
        lessonId: safeLessonId,
        completedSteps,
        currentStep,
        completed: Boolean(progress.completed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (quizScore !== undefined) {
        createPayload.quizScore = quizScore;
      }
      await setDoc(ref, createPayload);
    } else {
      const data = existingSnap.data();
      // Respect terminal state lock: completed lessons are immutable for students
      if (data?.completed === true) {
        return;
      }
      const updatePayload: Record<string, unknown> = {
        completedSteps,
        currentStep,
        completed: Boolean(progress.completed),
        updatedAt: serverTimestamp(),
      };
      if (quizScore !== undefined) {
        updatePayload.quizScore = quizScore;
      }
      await updateDoc(ref, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncVocabProgressToFirestore(
  uid: string,
  vocab: VocabProgressRecord
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid || !currentUser.emailVerified) {
    return;
  }

  const safeUid = sanitizeFirestoreId(uid);
  const safeVocabId = sanitizeFirestoreId(vocab.vocabId);
  const path = `users/${safeUid}/vocabProgress/${safeVocabId}`;
  const ref = doc(db, 'users', safeUid, 'vocabProgress', safeVocabId);

  try {
    const existingSnap = await getDoc(ref);
    const word = String(vocab.word || 'word').trim().slice(0, 100) || 'word';
    const translationPt = String(vocab.translationPt || '').trim().slice(0, 160);
    const cefr = normalizeLessonCefr(vocab.cefr);
    const status = ['new', 'learning', 'mastered'].includes(vocab.status) ? vocab.status : 'learning';
    const easeFactor = Number(clampNumber(vocab.easeFactor ?? 2.5, 1.3, 4.0).toFixed(2));
    const intervalDays = Math.round(clampNumber(vocab.intervalDays ?? 0, 0, 3650));
    const repetitions = Math.round(clampNumber(vocab.repetitions ?? 0, 0, 1000));
    const rawNext = String(vocab.nextReviewAt || new Date().toISOString()).slice(0, 40);
    const nextReviewAt = rawNext.length >= 10 ? rawNext : new Date().toISOString();

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        userId: safeUid,
        vocabId: safeVocabId,
        word,
        translationPt,
        cefr,
        status,
        easeFactor,
        intervalDays,
        repetitions,
        nextReviewAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = existingSnap.data();
      if (data?.word && data.word !== word) {
        return;
      }
      await updateDoc(ref, {
        status,
        easeFactor,
        intervalDays,
        repetitions,
        nextReviewAt,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCertificateToFirestore(
  uid: string,
  cert: CertificateRecord
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid || !currentUser.emailVerified) {
    return;
  }

  const safeUid = sanitizeFirestoreId(uid);
  const safeCode = sanitizeFirestoreId(cert.verificationCode).slice(0, 48);
  const path = `certificates/${safeCode}`;
  const ref = doc(db, 'certificates', safeCode);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      return;
    }

    const studentName = String(cert.studentName || 'Estudante').trim().slice(0, 120);
    const courseName = String(cert.courseName || 'FLUENT IMMERSION').trim().slice(0, 160);
    if (studentName.length < 2 || courseName.length < 2) {
      return;
    }

    await setDoc(ref, {
      userId: safeUid,
      studentName,
      courseName,
      cefrLevel: normalizeCefr(cert.cefrLevel),
      workloadHours: Math.round(clampNumber(cert.workloadHours ?? 60, 10, 500)),
      examScore: Math.round(clampNumber(cert.examScore ?? 80, 80, 100)),
      verificationCode: safeCode,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncDashboardToFirestore(
  uid: string,
  dashboard: DashboardPayload
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid || !currentUser.emailVerified) {
    return;
  }

  // Always ensure parent /users/{uid} exists before syncing subcollections or certificates
  await upsertUserProfileToFirestore(uid, dashboard.profile);

  const recentLessons = (dashboard.lessonProgress || []).slice(0, 15);
  for (const item of recentLessons) {
    await syncLessonProgressToFirestore(uid, item);
  }

  const recentVocab = (dashboard.vocabProgress || []).slice(0, 15);
  for (const item of recentVocab) {
    await syncVocabProgressToFirestore(uid, item);
  }

  const certs = (dashboard.certificates || []).slice(0, 10);
  for (const cert of certs) {
    await syncCertificateToFirestore(uid, cert);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (data: Record<string, unknown> | null) => void
): Unsubscribe {
  const safeUid = sanitizeFirestoreId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  return onSnapshot(
    ref,
    (snapshot) => {
      onData(snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}
