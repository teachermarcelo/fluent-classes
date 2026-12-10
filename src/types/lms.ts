export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type CourseCategory = 'main_journey' | 'business' | 'biblical' | 'kids';
export type UserRole = 'student' | 'guardian' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: UserRole;
  status: 'active' | 'suspended';
  currentLevel: CEFRLevel;
  unlockedLevels: CEFRLevel[];
  placementLevel?: CEFRLevel | null;
  placementScore?: number | null;
  xpPoints: number;
  streakDays: number;
  weeklyGoalMinutes: number;
  lastStudyDate?: string | null;
  createdAt: string;
}

export interface SubscriptionInfo {
  id?: string;
  userId: string;
  planName: string;
  priceBrl: number;
  status: 'none' | 'pending' | 'authorized' | 'active' | 'past_due' | 'paused' | 'cancelled';
  mpPreapprovalId?: string | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  gracePeriodEndsAt?: string | null;
  cancelledAt?: string | null;
  updatedAt?: string;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  mpPaymentId: string;
  amountBrl: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'refunded';
  createdAt: string;
}

export interface VocabularyItem {
  id: string;
  word: string;
  translationPt: string;
  ipa: string;
  partOfSpeech: string;
  exampleEn: string;
  examplePt: string;
  cefr: CEFRLevel | 'SPEC' | 'KIDS';
  visualEmoji?: string;
}

export interface GrammarRule {
  title: string;
  explanationPt: string;
  structure: string;
  affirmative: string[];
  negative: string[];
  interrogative: string[];
  commonMistake?: {
    wrongEn: string;
    rightEn: string;
    tipPt: string;
  };
  exercises: {
    id: string;
    prompt: string;
    options: string[];
    correctAnswer: string;
    feedbackPt: string;
  }[];
}

export interface ReadingLabContent {
  title: string;
  passageEn: string;
  translationPt: string;
  keyWords: string[];
  questions: {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanationPt: string;
  }[];
}

export interface ListeningClozeItem {
  id: string;
  beforeBlank: string;
  afterBlank: string;
  answer: string;
  fullSentence: string;
}

export interface ListeningLabContent {
  title: string;
  contextPt: string;
  scriptEn: string;
  speakerVoiceHint?: 'female' | 'male';
  clozeChallenge?: {
    wordBank: string[];
    items: ListeningClozeItem[];
  };
  questions: {
    id: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanationPt: string;
  }[];
}

export interface SpeakingFreePrompt {
  id: string;
  questionEn: string;
  questionPt: string;
  starterEn: string;
  targetWords: string[];
}

export interface SpeakingLabContent {
  phrases: {
    id: string;
    en: string;
    pt: string;
    tipPt: string;
  }[];
  dialoguePrompt: {
    scenarioPt: string;
    partnerLineEn: string;
    suggestedResponseEn: string;
  };
  freeProductionPrompts?: SpeakingFreePrompt[];
}

export interface WritingLabContent {
  taskType: string;
  promptPt: string;
  promptEn: string;
  minWords: number;
  rubricCriteriaPt: string[];
  modelAnswerEn: string;
  sentenceStarters?: string[];
  targetWords?: string[];
}

export interface SentenceBuilderItem {
  id: string;
  translationPt: string;
  targetSentence: string;
  scrambledWords: string[];
}

export interface WordBankClozeItem {
  id: string;
  beforeBlank: string;
  afterBlank: string;
  correctWord: string;
  hintPt: string;
  fullSentence: string;
}

export interface DictationChallengeItem {
  id: string;
  audioText: string;
  hintPt: string;
}

export interface LessonActivitiesPack {
  sentenceBuilders: SentenceBuilderItem[];
  matchingPairs: { id: string; leftEn: string; rightPt: string; ipa?: string }[];
  wordBankCloze: {
    wordBank: string[];
    items: WordBankClozeItem[];
  };
  dictationItems: DictationChallengeItem[];
}

export interface InteractiveActivity {
  type: 'sentence_ordering' | 'matching';
  instructionPt: string;
  sentenceTarget?: string;
  scrambledWords?: string[];
  pairs?: { left: string; right: string }[];
}

export interface QuizQuestion {
  id: string;
  skill: 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'writing';
  format:
    | 'multiple_choice'
    | 'true_false'
    | 'fill_blank'
    | 'matching'
    | 'sentence_ordering'
    | 'listening'
    | 'reading'
    | 'short_answer'
    | 'writing_task';
  prompt: string;
  contextText?: string;
  audioScript?: string;
  options?: string[];
  matchPairs?: { left: string; right: string }[];
  orderedTokens?: string[];
  correctAnswer: string;
  explanationPt: string;
  topicTag: string;
}

export type LessonSectionKey =
  | 'video'
  | 'reading'
  | 'listening'
  | 'speaking'
  | 'writing'
  | 'grammar'
  | 'vocabulary'
  | 'exercises';

export const DEFAULT_LESSON_SECTION_ORDER: LessonSectionKey[] = [
  'video',
  'reading',
  'listening',
  'speaking',
  'writing',
  'grammar',
  'vocabulary',
  'exercises',
];

export interface CustomSpeakingPhrase {
  en: string;
  pt: string;
  tipPt?: string;
}

export interface CustomSpeakingData {
  phrases?: CustomSpeakingPhrase[];
  scenarioPt?: string;
  partnerLineEn?: string;
  suggestedResponseEn?: string;
}

export interface LessonMaterialItem {
  label: string;
  url: string;
  type?: 'pdf' | 'audio' | 'link';
}

export interface TtsAudioClip {
  id: string;
  section: LessonSectionKey;
  title: string;
  text: string;
  accent: 'en-US' | 'en-GB';
  voiceGender?: 'auto' | 'female' | 'male';
  rate?: number;
}

export type SectionHtmlMap = Partial<Record<LessonSectionKey, string>>;

export interface LessonSeed {
  id: string;
  courseId: string;
  category?: CourseCategory;
  levelId: string;
  moduleId: string;
  moduleNumber: number;
  lessonNumber: number;
  title: string;
  cefr: CEFRLevel | 'SPEC' | 'KIDS';
  theme: string;
  grammarTopic: string;
  focusVocab: [string, string, string, string, string][]; // [word, translationPt, ipa, pos, exampleEn]
  readingHeadline: string;
  readingText: string;
  readingPt: string;
  listeningDialogue: string;
  grammarFormula: string;
  grammarNotePt: string;
  writingPromptPt: string;
  writingModelAnswer?: string;
  isFreePreview?: boolean;
  isPublished?: boolean;
  kidsColor?: string;
  kidsSongLyric?: string;
  videoUrl?: string;
  youtubeUrl?: string;
  audioUrl?: string;
  transcription?: string;
  htmlContent?: string;
  materials?: LessonMaterialItem[];
  customObjectives?: string[];
  sectionOrder?: LessonSectionKey[];
  hiddenSections?: LessonSectionKey[];
  customSpeaking?: CustomSpeakingData | null;
  customQuiz?: QuizQuestion[] | null;
  sectionHtml?: SectionHtmlMap;
  ttsAudios?: TtsAudioClip[];
  updatedAt?: string;
}

export interface FullLesson {
  id: string;
  courseId: string;
  category?: CourseCategory;
  levelId: string;
  moduleId: string;
  moduleNumber: number;
  lessonNumber: number;
  title: string;
  cefr: CEFRLevel | 'SPEC' | 'KIDS';
  theme: string;
  estimatedMinutes: number;
  isFreePreview: boolean;
  introductionPt: string;
  objectivesPt: string[];
  warmUp: {
    questionPt: string;
    promptEn: string;
    options: string[];
    correctAnswer: string;
    feedbackPt: string;
    activationHookPt?: string;
    activationChoicesPt?: string[];
  };
  vocabulary: VocabularyItem[];
  reading: ReadingLabContent;
  listening: ListeningLabContent;
  grammar: GrammarRule;
  speaking: SpeakingLabContent;
  writing: WritingLabContent;
  interactive: InteractiveActivity;
  activitiesPack?: LessonActivitiesPack;
  quiz: QuizQuestion[];
  summaryPt: string[];
  kidsSongLyric?: string;
  videoUrl?: string;
  youtubeUrl?: string;
  audioUrl?: string;
  transcription?: string;
  htmlContent?: string;
  materials?: LessonMaterialItem[];
  sectionOrder?: LessonSectionKey[];
  hiddenSections?: LessonSectionKey[];
  sectionHtml?: SectionHtmlMap;
  ttsAudios?: TtsAudioClip[];
}

export interface CourseModule {
  id: string;
  levelId: string;
  moduleNumber: number;
  title: string;
  theme: string;
  description: string;
  lessons: LessonSeed[];
}

export interface CourseLevel {
  id: string;
  courseId: string;
  cefr: CEFRLevel | 'SPEC' | 'KIDS';
  title: string;
  subtitle: string;
  description: string;
  totalLessons: number;
  workloadHours: number;
  minPassScore: number;
  modules: CourseModule[];
}

export interface CourseCatalogItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: CourseCategory;
  totalLessons: number;
  levels: CourseLevel[];
}

export interface LessonProgressRecord {
  lessonId: string;
  completedSteps: number[];
  currentStep: number;
  quizScore: number | null;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
}

export interface VocabProgressRecord {
  vocabId: string;
  word: string;
  translationPt: string;
  cefr: string;
  status: 'new' | 'learning' | 'mastered';
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string;
}

export interface ExamAttemptRecord {
  id: string;
  examId: string;
  levelCode: string;
  examTitle: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  weakTopics: string[];
  skillBreakdown: Record<string, { correct: number; total: number }>;
  completedAt: string;
}

export interface CertificateRecord {
  id: string;
  userId: string;
  studentName: string;
  courseName: string;
  cefrLevel: string;
  workloadHours: number;
  examScore: number;
  verificationCode: string;
  issuedAt: string;
}

export interface StudySessionRecord {
  id: string;
  activityType: string;
  referenceId: string;
  durationMinutes: number;
  xpEarned: number;
  createdAt: string;
}

export interface ChildProfileRecord {
  id: string;
  displayName: string;
  avatarTheme: string;
  ageGroup: '4-5' | '6-8' | '9-11';
  starsEarned: number;
  lessonsCompleted: number;
  dailyLimitMinutes: number;
  createdAt: string;
}

export interface GuardianInfo {
  configured: boolean;
  lgpdConsentAccepted: boolean;
  lgpdConsentAt?: string | null;
  children: ChildProfileRecord[];
}

export interface AchievementItem {
  id: string;
  code: string;
  title: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
  unlockedAt?: string | null;
}

export interface GamificationDayActivity {
  date: string;
  weekdayShort: string;
  isToday: boolean;
  active: boolean;
  xpEarned: number;
}

export interface GamificationSummary {
  xpPoints: number;
  xpLevel: number;
  xpTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpProgressPct: number;
  xpToday: number;
  dailyXpGoal: number;
  streakDays: number;
  bestStreakDays: number;
  studiedToday: boolean;
  dailyCheckInClaimed: boolean;
  last7Days: GamificationDayActivity[];
}

export interface DashboardPayload {
  profile: UserProfile;
  subscription: SubscriptionInfo;
  lessonProgress: LessonProgressRecord[];
  vocabProgress: VocabProgressRecord[];
  examAttempts: ExamAttemptRecord[];
  certificates: CertificateRecord[];
  studySessions: StudySessionRecord[];
  achievements: AchievementItem[];
  guardian: GuardianInfo;
  aiUsageToday: number;
  aiDailyLimit: number;
  adminSettings: {
    minExamPassScore: number;
    aiDailyLimit: number;
    subscriptionGraceDays: number;
    placementUnlocksLevel: boolean;
    membershipPriceBrl: number;
    moduleOrders?: Record<string, string[]>;
  };
  gamification?: GamificationSummary;
}
