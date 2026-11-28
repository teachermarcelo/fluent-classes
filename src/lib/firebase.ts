import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CEFRLevel,
  CertificateRecord,
  CourseCategory,
  CustomSpeakingData,
  DashboardPayload,
  LessonProgressRecord,
  LessonSectionKey,
  LessonSeed,
  SectionHtmlMap,
  TtsAudioClip,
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
      examScore: Math.round(clampNumber(cert.examScore ?? 60, 60, 100)),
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

// ============================================================================
// CLOUD FIRESTORE CUSTOM LESSONS PERSISTENCE (Permanent across Vercel cold starts)
// ============================================================================
const VALID_SECTION_KEYS: LessonSectionKey[] = [
  'video',
  'reading',
  'listening',
  'speaking',
  'writing',
  'grammar',
  'vocabulary',
  'exercises',
];

const VALID_CATEGORIES: CourseCategory[] = ['main_journey', 'business', 'biblical', 'kids'];

export function isVerifiedBootstrapAdmin(): boolean {
  const user = auth.currentUser;
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

function mapFirestoreDocToLessonSeed(docId: string, data: Record<string, unknown>): LessonSeed {
  const category = VALID_CATEGORIES.includes(data.category as CourseCategory)
    ? (data.category as CourseCategory)
    : 'main_journey';
  const cefr = normalizeLessonCefr(typeof data.cefr === 'string' ? data.cefr : 'A1');
  const levelId = typeof data.levelId === 'string' && data.levelId.trim() ? data.levelId.trim() : `level-${cefr.toLowerCase()}`;
  const moduleNumber = Math.max(1, Number(data.moduleNumber || 1));
  const lessonNumber = Math.max(1, Number(data.lessonNumber || 1));

  // Convert Firestore array of vocab maps back into [word, translation, ipa, pos, example] tuples
  const rawVocab = Array.isArray(data.focusVocab) ? data.focusVocab : [];
  const focusVocab: [string, string, string, string, string][] = rawVocab
    .map((item) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const m = item as Record<string, unknown>;
        return [
          String(m.word || '').trim(),
          String(m.translationPt || '').trim(),
          String(m.ipa || '').trim(),
          String(m.partOfSpeech || 'word').trim(),
          String(m.exampleEn || '').trim(),
        ] as [string, string, string, string, string];
      }
      return null;
    })
    .filter((v): v is [string, string, string, string, string] => Boolean(v && v[0]));

  const sectionOrder = Array.isArray(data.sectionOrder)
    ? data.sectionOrder
        .map(String)
        .filter((k): k is LessonSectionKey => VALID_SECTION_KEYS.includes(k as LessonSectionKey))
    : undefined;

  const hiddenSections = Array.isArray(data.hiddenSections)
    ? data.hiddenSections
        .map(String)
        .filter((k): k is LessonSectionKey => VALID_SECTION_KEYS.includes(k as LessonSectionKey))
    : undefined;

  const materials = Array.isArray(data.materials)
    ? data.materials
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
        .map((m) => ({
          label: String(m.label || 'Material'),
          url: String(m.url || ''),
          type: (m.type === 'pdf' || m.type === 'audio' ? m.type : 'link') as 'pdf' | 'audio' | 'link',
        }))
        .filter((m) => Boolean(m.url))
    : [];

  const customObjectives = Array.isArray(data.customObjectives)
    ? data.customObjectives.map((s) => String(s || '').trim()).filter(Boolean)
    : undefined;

  const customSpeaking =
    data.customSpeaking && typeof data.customSpeaking === 'object'
      ? (data.customSpeaking as CustomSpeakingData)
      : undefined;

  const validSkills = ['vocabulary', 'grammar', 'reading', 'listening', 'writing'] as const;
  const validFormats = [
    'multiple_choice',
    'true_false',
    'fill_blank',
    'matching',
    'sentence_ordering',
    'listening',
    'reading',
    'short_answer',
    'writing_task',
  ] as const;

  const customQuiz: LessonSeed['customQuiz'] = Array.isArray(data.customQuiz)
    ? data.customQuiz.map((raw, idx) => {
        const item = raw as Record<string, unknown>;
        const skill = validSkills.includes(item.skill as (typeof validSkills)[number])
          ? (item.skill as (typeof validSkills)[number])
          : 'grammar';
        const format = validFormats.includes(item.format as (typeof validFormats)[number])
          ? (item.format as (typeof validFormats)[number])
          : 'multiple_choice';
        return {
          id: String(item.id || `q-${idx + 1}`),
          skill,
          format,
          prompt: String(item.prompt || item.question || ''),
          options: Array.isArray(item.options) ? item.options.map((o) => String(o || '')) : undefined,
          correctAnswer: String(item.correctAnswer || ''),
          explanationPt: String(item.explanationPt || ''),
          topicTag: String(item.topicTag || 'lesson'),
        };
      })
    : undefined;

  let sectionHtml: SectionHtmlMap | undefined;
  if (data.sectionHtml && typeof data.sectionHtml === 'object' && !Array.isArray(data.sectionHtml)) {
    const rawMap = data.sectionHtml as Record<string, unknown>;
    const cleanMap: SectionHtmlMap = {};
    for (const key of VALID_SECTION_KEYS) {
      if (typeof rawMap[key] === 'string' && rawMap[key].trim()) {
        cleanMap[key] = rawMap[key];
      }
    }
    if (Object.keys(cleanMap).length > 0) sectionHtml = cleanMap;
  }

  const ttsAudios: TtsAudioClip[] | undefined = Array.isArray(data.ttsAudios)
    ? data.ttsAudios
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => {
          const sec = VALID_SECTION_KEYS.includes(item.section as LessonSectionKey)
            ? (item.section as LessonSectionKey)
            : 'listening';
          const accent: 'en-US' | 'en-GB' = item.accent === 'en-GB' ? 'en-GB' : 'en-US';
          const voiceGender: 'auto' | 'female' | 'male' =
            item.voiceGender === 'female' || item.voiceGender === 'male' ? item.voiceGender : 'auto';
          const rateNum = Number(item.rate);
          const rate = Number.isFinite(rateNum) ? clampNumber(rateNum, 0.65, 1.35) : 0.95;
          return {
            id: String(item.id || `tts-${idx + 1}`),
            section: sec,
            title: String(item.title || `Áudio ${idx + 1}`),
            text: String(item.text || ''),
            accent,
            voiceGender,
            rate,
          };
        })
        .filter((c) => Boolean(c.text.trim()))
    : undefined;

  return {
    id: String(data.lessonId || docId),
    courseId: String(data.courseId || 'english-master-journey'),
    category,
    levelId,
    moduleId: `${levelId}-m${moduleNumber}`,
    moduleNumber,
    lessonNumber,
    title: String(data.title || 'Aula Personalizada'),
    cefr,
    theme: String(data.theme || 'Aula do Criador'),
    grammarTopic: String(data.grammarTopic || 'Applied Communication & Structure'),
    grammarFormula: String(data.grammarFormula || 'Subject + Verb + Complement'),
    grammarNotePt: String(data.grammarNotePt || 'Observe o padrão gramatical nos exemplos desta aula.'),
    readingHeadline: String(data.readingHeadline || data.title || 'Reading'),
    readingText: String(data.readingText || ''),
    readingPt: String(data.readingPt || ''),
    listeningDialogue: String(data.listeningDialogue || ''),
    writingPromptPt: String(data.writingPromptPt || ''),
    writingModelAnswer: typeof data.writingModelAnswer === 'string' && data.writingModelAnswer ? data.writingModelAnswer : undefined,
    focusVocab:
      focusVocab.length > 0
        ? focusVocab
        : [['fluency', 'fluência', '/ˈfluː.ən.si/', 'noun', 'Daily practice builds natural fluency.']],
    videoUrl: typeof data.videoUrl === 'string' && data.videoUrl ? data.videoUrl : undefined,
    youtubeUrl: typeof data.youtubeUrl === 'string' && data.youtubeUrl ? data.youtubeUrl : undefined,
    audioUrl: typeof data.audioUrl === 'string' && data.audioUrl ? data.audioUrl : undefined,
    transcription: typeof data.transcription === 'string' && data.transcription ? data.transcription : undefined,
    htmlContent: typeof data.htmlContent === 'string' && data.htmlContent ? data.htmlContent : undefined,
    materials,
    customObjectives,
    sectionOrder: sectionOrder && sectionOrder.length > 0 ? sectionOrder : undefined,
    hiddenSections: hiddenSections && hiddenSections.length > 0 ? hiddenSections : undefined,
    customSpeaking,
    customQuiz: customQuiz && customQuiz.length > 0 ? customQuiz : undefined,
    sectionHtml,
    ttsAudios: ttsAudios && ttsAudios.length > 0 ? ttsAudios : undefined,
    isFreePreview: Boolean(data.isFreePreview),
    isPublished: data.isPublished !== false,
  };
}

function buildFirestoreLessonPayload(lesson: LessonSeed, safeId: string): Record<string, unknown> {
  const category = VALID_CATEGORIES.includes(lesson.category as CourseCategory)
    ? (lesson.category as CourseCategory)
    : 'main_journey';
  const cefr = normalizeLessonCefr(lesson.cefr);
  const courseId = String(lesson.courseId || 'english-master-journey').trim().slice(0, 64) || 'english-master-journey';
  const levelId = String(lesson.levelId || `level-${cefr.toLowerCase()}`).trim().slice(0, 32) || 'level-a1';
  const title = (String(lesson.title || 'Aula Personalizada').trim() || 'Aula Personalizada').slice(0, 160);
  const grammarTopic =
    (String(lesson.grammarTopic || 'Applied Communication & Structure').trim() || 'Applied Communication & Structure').slice(
      0,
      160
    );

  const payload: Record<string, unknown> = {
    lessonId: safeId,
    courseId,
    category,
    levelId,
    moduleNumber: Math.round(clampNumber(Number(lesson.moduleNumber || 1), 1, 500)),
    lessonNumber: Math.round(clampNumber(Number(lesson.lessonNumber || 1), 1, 5000)),
    cefr,
    title,
    theme: String(lesson.theme || 'Aula do Criador').slice(0, 160),
    grammarTopic,
    grammarFormula: String(lesson.grammarFormula || 'Subject + Verb + Complement').slice(0, 240),
    grammarNotePt: String(lesson.grammarNotePt || '').slice(0, 4000),
    readingHeadline: String(lesson.readingHeadline || title).slice(0, 180),
    readingText: String(lesson.readingText || '').slice(0, 15000),
    readingPt: String(lesson.readingPt || '').slice(0, 15000),
    listeningDialogue: String(lesson.listeningDialogue || '').slice(0, 15000),
    writingPromptPt: String(lesson.writingPromptPt || '').slice(0, 2000),
    writingModelAnswer: String(lesson.writingModelAnswer || '').slice(0, 4000),
    videoUrl: String(lesson.videoUrl || '').slice(0, 2048),
    youtubeUrl: String(lesson.youtubeUrl || '').slice(0, 2048),
    audioUrl: String(lesson.audioUrl || '').slice(0, 2048),
    transcription: String(lesson.transcription || '').slice(0, 20000),
    htmlContent: String(lesson.htmlContent || '').slice(0, 40000),
    isFreePreview: Boolean(lesson.isFreePreview),
    isPublished: lesson.isPublished !== false,
  };

  if (Array.isArray(lesson.sectionOrder) && lesson.sectionOrder.length > 0) {
    const cleanOrder = lesson.sectionOrder
      .filter((k) => VALID_SECTION_KEYS.includes(k))
      .slice(0, 8);
    if (cleanOrder.length > 0) payload.sectionOrder = cleanOrder;
  }

  if (Array.isArray(lesson.hiddenSections) && lesson.hiddenSections.length > 0) {
    const cleanHidden = lesson.hiddenSections
      .filter((k) => VALID_SECTION_KEYS.includes(k))
      .slice(0, 8);
    if (cleanHidden.length > 0) payload.hiddenSections = cleanHidden;
  }

  if (Array.isArray(lesson.customObjectives) && lesson.customObjectives.length > 0) {
    const cleanObj = lesson.customObjectives
      .map((s) => String(s || '').trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, 10);
    if (cleanObj.length > 0) payload.customObjectives = cleanObj;
  }

  if (Array.isArray(lesson.focusVocab) && lesson.focusVocab.length > 0) {
    // Store as array of maps (Firestore forbids nested arrays)
    const vocabMaps = lesson.focusVocab
      .slice(0, 40)
      .map((v) => ({
        word: String(v[0] || '').slice(0, 100),
        translationPt: String(v[1] || '').slice(0, 160),
        ipa: String(v[2] || '').slice(0, 100),
        partOfSpeech: String(v[3] || 'word').slice(0, 40),
        exampleEn: String(v[4] || '').slice(0, 300),
      }))
      .filter((m) => m.word.length > 0);
    if (vocabMaps.length > 0) payload.focusVocab = vocabMaps;
  }

  if (Array.isArray(lesson.materials) && lesson.materials.length > 0) {
    const cleanMaterials = lesson.materials
      .slice(0, 15)
      .map((m) => ({
        label: String(m.label || 'Material').slice(0, 120),
        url: String(m.url || '').slice(0, 1000),
        type: m.type === 'pdf' || m.type === 'audio' ? m.type : 'link',
      }))
      .filter((m) => m.url.length > 0);
    if (cleanMaterials.length > 0) payload.materials = cleanMaterials;
  }

  if (lesson.customSpeaking && typeof lesson.customSpeaking === 'object') {
    const phrases = Array.isArray(lesson.customSpeaking.phrases)
      ? lesson.customSpeaking.phrases.slice(0, 20).map((p) => ({
          en: String(p.en || '').slice(0, 300),
          pt: String(p.pt || '').slice(0, 300),
          tipPt: String(p.tipPt || '').slice(0, 300),
        }))
      : [];
    payload.customSpeaking = {
      phrases,
      scenarioPt: String(lesson.customSpeaking.scenarioPt || '').slice(0, 500),
      partnerLineEn: String(lesson.customSpeaking.partnerLineEn || '').slice(0, 500),
      suggestedResponseEn: String(lesson.customSpeaking.suggestedResponseEn || '').slice(0, 500),
    };
  }

  if (Array.isArray(lesson.customQuiz) && lesson.customQuiz.length > 0) {
    const cleanQuiz = lesson.customQuiz.slice(0, 40).map((q, idx) => ({
      id: String(q.id || `q-${idx + 1}`).slice(0, 64),
      skill: String(q.skill || 'grammar').slice(0, 32),
      format: String(q.format || 'multiple_choice').slice(0, 32),
      prompt: String(q.prompt || '').slice(0, 400),
      options: Array.isArray(q.options) ? q.options.slice(0, 6).map((o) => String(o || '').slice(0, 200)) : [],
      correctAnswer: String(q.correctAnswer || '').slice(0, 200),
      explanationPt: String(q.explanationPt || '').slice(0, 400),
      topicTag: String(q.topicTag || 'lesson').slice(0, 64),
    }));
    if (cleanQuiz.length > 0) payload.customQuiz = cleanQuiz;
  }

  if (lesson.sectionHtml && typeof lesson.sectionHtml === 'object') {
    const cleanMap: Record<string, string> = {};
    for (const key of VALID_SECTION_KEYS) {
      const val = lesson.sectionHtml[key];
      if (typeof val === 'string' && val.trim()) {
        cleanMap[key] = val.slice(0, 20000);
      }
    }
    if (Object.keys(cleanMap).length > 0) {
      payload.sectionHtml = cleanMap;
    }
  }

  if (Array.isArray(lesson.ttsAudios) && lesson.ttsAudios.length > 0) {
    const cleanClips = lesson.ttsAudios
      .slice(0, 60)
      .map((c, idx) => ({
        id: String(c.id || `tts-${idx + 1}`).slice(0, 64),
        section: VALID_SECTION_KEYS.includes(c.section) ? c.section : 'listening',
        title: String(c.title || `Áudio ${idx + 1}`).slice(0, 120),
        text: String(c.text || '').slice(0, 4000),
        accent: c.accent === 'en-GB' ? 'en-GB' : 'en-US',
        voiceGender: c.voiceGender === 'female' || c.voiceGender === 'male' ? c.voiceGender : 'auto',
        rate: Number.isFinite(Number(c.rate)) ? clampNumber(Number(c.rate), 0.65, 1.35) : 0.95,
      }))
      .filter((c) => c.text.trim().length > 0);
    if (cleanClips.length > 0) {
      payload.ttsAudios = cleanClips;
    }
  }

  return payload;
}

export async function saveCustomLessonToFirestore(lesson: LessonSeed): Promise<boolean> {
  if (!isVerifiedBootstrapAdmin()) {
    return false;
  }
  const safeId = sanitizeFirestoreId(lesson.id);
  const path = `customLessons/${safeId}`;
  const ref = doc(db, 'customLessons', safeId);

  try {
    const existingSnap = await getDoc(ref);
    const payload = buildFirestoreLessonPayload(lesson, safeId);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: existingSnap.data()?.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCustomLessonsBatchToFirestore(
  lessons: LessonSeed[],
  concurrency = 6
): Promise<{ saved: number; failed: number; firstError?: string }> {
  if (!isVerifiedBootstrapAdmin() || lessons.length === 0) {
    return { saved: 0, failed: 0 };
  }
  let saved = 0;
  let failed = 0;
  let firstError: string | undefined;

  for (let i = 0; i < lessons.length; i += concurrency) {
    const chunk = lessons.slice(i, i + concurrency);
    const results = await Promise.allSettled(chunk.map((item) => saveCustomLessonToFirestore(item)));
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) {
        saved += 1;
      } else {
        failed += 1;
        if (!firstError && r.status === 'rejected') {
          firstError = r.reason instanceof Error ? r.reason.message : String(r.reason);
        }
      }
    }
  }
  return { saved, failed, firstError };
}

export async function deleteCustomLessonFromFirestore(lessonId: string): Promise<boolean> {
  if (!isVerifiedBootstrapAdmin()) {
    return false;
  }
  const safeId = sanitizeFirestoreId(lessonId);
  const path = `customLessons/${safeId}`;
  try {
    await deleteDoc(doc(db, 'customLessons', safeId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublishedCustomLessonsFromFirestore(): Promise<LessonSeed[]> {
  const path = 'customLessons';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapFirestoreDocToLessonSeed(d.id, d.data() as Record<string, unknown>));
  } catch {
    // Non-fatal fallback if offline or blocked
    return [];
  }
}

export async function fetchAllCustomLessonsFromFirestore(): Promise<LessonSeed[]> {
  if (!isVerifiedBootstrapAdmin()) {
    return fetchPublishedCustomLessonsFromFirestore();
  }
  const path = 'customLessons';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => mapFirestoreDocToLessonSeed(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

