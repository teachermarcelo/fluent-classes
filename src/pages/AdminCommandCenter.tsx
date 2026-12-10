import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Code2,
  Copy,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Gamepad2,
  GraduationCap,
  Headphones,
  KeyRound,
  Languages,
  Layers,
  Link2,
  Mic,
  PenTool,
  Play,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  Youtube,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AdminBlockHtmlTtsStudio } from '../components/AdminBlockHtmlTtsStudio';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { COURSE_CATALOG, getFullLesson } from '../data/curriculum/lessonEngine';
import {
  apiRequest,
  getCachedModuleOrders,
  getVaultCustomLessons,
  mergeCustomLessonSources,
  removeVaultCustomLesson,
  saveVaultCustomLessons,
  setCachedModuleOrders,
  upsertVaultCustomLessons,
} from '../lib/api';
import { applyModuleOrder, getSubjectStripPalette } from '../utils/courseOrdering';
import {
  auth,
  deleteCustomLessonFromFirestore,
  fetchAllCustomLessonsFromFirestore,
  googleProvider,
  isVerifiedBootstrapAdmin,
  saveCustomLessonsBatchToFirestore,
  saveCustomLessonToFirestore,
} from '../lib/firebase';
import {
  DEFAULT_LESSON_SECTION_ORDER,
  type CEFRLevel,
  type CourseCategory,
  type FullLesson,
  type LessonSectionKey,
  type LessonSeed,
  type SectionHtmlMap,
  type TtsAudioClip,
} from '../types/lms';
import {
  BULK_PROMPT_TEMPLATES,
  BULK_SAMPLE_JSON,
  BULK_SAMPLE_TXT,
  extractBlockLinksFromHtml,
  formatQuizLines,
  formatSpeakingLines,
  formatVocabLines,
  isYouTubeSearchUrl,
  parseBulkLessonsInput,
  parseMaterialsLines,
  parseQuizLines,
  parseSpeakingLines,
  parseVocabLines,
  resolveCourseMeta,
  type BulkCreateMode,
  type BulkLessonDraft,
} from '../utils/mediaSanitizer';
import { RichTextVisualEditor } from '../components/RichTextVisualEditor';
import { LessonPlayer } from './LessonPlayer';

type AdminTab = 'overview' | 'students' | 'content' | 'payments' | 'settings';
type ContentSubTab = 'single' | 'bulk' | 'manage' | 'modules';
type PromptTemplateKey = keyof typeof BULK_PROMPT_TEMPLATES;

const CATEGORY_LABELS: Record<CourseCategory, string> = {
  main_journey: 'Jornada CEFR (A1–C2)',
  business: 'Business English',
  biblical: 'Biblical English',
  kids: 'Kids English',
};

const CATEGORY_ORDER: CourseCategory[] = ['main_journey', 'business', 'biblical', 'kids'];

const SECTION_BLOCKS_META: Record<
  LessonSectionKey,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }>; accent: string }
> = {
  video: {
    title: 'Video Lesson',
    subtitle: 'YouTube, vídeo MP4, áudio, HTML personalizado, objetivos e materiais',
    icon: PlayCircle,
    accent: 'text-violet-300 bg-violet-500/20 border-violet-400/35',
  },
  reading: {
    title: 'Reading',
    subtitle: 'Leitura e compreensão',
    icon: BookOpen,
    accent: 'text-sky-300 bg-sky-500/20 border-sky-400/35',
  },
  listening: {
    title: 'Listening',
    subtitle: 'Áudio e atividades',
    icon: Headphones,
    accent: 'text-cyan-300 bg-cyan-500/20 border-cyan-400/35',
  },
  speaking: {
    title: 'Speaking',
    subtitle: 'Prática de conversação',
    icon: Mic,
    accent: 'text-emerald-300 bg-emerald-500/20 border-emerald-400/35',
  },
  writing: {
    title: 'Writing',
    subtitle: 'Produção de texto',
    icon: PenTool,
    accent: 'text-amber-300 bg-amber-500/20 border-amber-400/35',
  },
  grammar: {
    title: 'Grammar',
    subtitle: 'Explicação e exercícios',
    icon: GraduationCap,
    accent: 'text-fuchsia-300 bg-fuchsia-500/20 border-fuchsia-400/35',
  },
  vocabulary: {
    title: 'Vocabulary',
    subtitle: 'Vocabulário e expressões',
    icon: Languages,
    accent: 'text-indigo-200 bg-indigo-500/25 border-indigo-400/35',
  },
  exercises: {
    title: 'Exercises',
    subtitle: 'Atividades e Quiz',
    icon: Gamepad2,
    accent: 'text-rose-300 bg-rose-500/20 border-rose-400/35',
  },
};

const BULK_EXAMPLES: Record<BulkCreateMode, string> = {
  complete: BULK_SAMPLE_TXT,
  json: BULK_SAMPLE_JSON,
  topics: `[A1] Greetings and Introductions | Verb To Be
[A1] Numbers, Dates and Telling Time | Cardinal & Ordinal Numbers
[A2] Talking About Your Daily Routine | Present Simple
[B1 | Business] Writing Clear Executive Emails | Formal Connectors
[B2 | Biblical] Reading the Parables in English | Narrative Past
[KIDS | Kids] Animals and Colors Adventure | Singular & Plural`,
  youtube: `[A1] Verb To Be Explained | https://www.youtube.com/watch?v=dQw4w9WgXcQ
[A2] Past Simple Conversation | https://youtu.be/dQw4w9WgXcQ
[B1 | Business] Job Interview Tips | https://www.youtube.com/watch?v=dQw4w9WgXcQ`,
  links: `[A1] Audio Dialog 1 — Coffee Shop | https://example.com/audio/coffee-shop.mp3
[A2] Video Class — Airport Check-In | https://example.com/video/airport.mp4
[B1] Listening Podcast — Remote Work | https://example.com/audio/remote-work.mp3`,
  html: `[A1]
<h2>Apresentações em Inglês</h2>
<p>Aprenda as expressões mais usadas para se apresentar com confiança:</p>
<ul><li><strong>Nice to meet you!</strong> — Prazer em conhecer você!</li><li><strong>Where are you from?</strong> — De onde você é?</li></ul>
---
[A2 | Business]
<h2>Reuniões Rápidas (Daily Stand-Up)</h2>
<p>Use <strong>Yesterday I worked on...</strong> e <strong>Today I will focus on...</strong> para atualizar sua equipe.</p>`,
};

interface SingleLessonFormState {
  id: string | null;
  category: CourseCategory;
  cefr: CEFRLevel;
  moduleNumber: number;
  lessonNumber: number;
  title: string;
  theme: string;
  youtubeUrl: string;
  videoUrl: string;
  audioUrl: string;
  transcription: string;
  listeningDialogue: string;
  htmlContent: string;
  grammarTopic: string;
  grammarFormula: string;
  grammarNotePt: string;
  readingHeadline: string;
  readingText: string;
  readingPt: string;
  speakingPhrasesText: string;
  speakingScenarioPt: string;
  speakingPartnerLineEn: string;
  speakingSuggestedResponseEn: string;
  writingPromptPt: string;
  writingModelAnswer: string;
  vocabText: string;
  exercisesText: string;
  objectivesText: string;
  materialsText: string;
  sectionOrder: LessonSectionKey[];
  hiddenSections: LessonSectionKey[];
  sectionHtml: SectionHtmlMap;
  ttsAudios: TtsAudioClip[];
  isFreePreview: boolean;
  isPublished: boolean;
}

const EMPTY_SINGLE_FORM: SingleLessonFormState = {
  id: null,
  category: 'main_journey',
  cefr: 'A1',
  moduleNumber: 1,
  lessonNumber: 61,
  title: '',
  theme: '',
  youtubeUrl: '',
  videoUrl: '',
  audioUrl: '',
  transcription: '',
  listeningDialogue: '',
  htmlContent: '',
  grammarTopic: '',
  grammarFormula: '',
  grammarNotePt: '',
  readingHeadline: '',
  readingText: '',
  readingPt: '',
  speakingPhrasesText: '',
  speakingScenarioPt: '',
  speakingPartnerLineEn: '',
  speakingSuggestedResponseEn: '',
  writingPromptPt: '',
  writingModelAnswer: '',
  vocabText: '',
  exercisesText: '',
  objectivesText: '',
  materialsText: '',
  sectionOrder: [...DEFAULT_LESSON_SECTION_ORDER],
  hiddenSections: [],
  sectionHtml: {},
  ttsAudios: [],
  isFreePreview: false,
  isPublished: true,
};

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildPreviewSeed(form: SingleLessonFormState): LessonSeed {
  const meta = resolveCourseMeta(form.category, form.cefr);
  const customObjectives = form.objectivesText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const parsedVocab = parseVocabLines(form.vocabText);
  const parsedSpeakingPhrases = parseSpeakingLines(form.speakingPhrasesText);
  const hasCustomSpeaking =
    parsedSpeakingPhrases.length > 0 ||
    form.speakingScenarioPt.trim() ||
    form.speakingPartnerLineEn.trim() ||
    form.speakingSuggestedResponseEn.trim();
  const parsedQuiz = parseQuizLines(form.exercisesText, 'preview-q');

  return {
    id: form.id || 'preview-draft',
    courseId: meta.courseId,
    category: form.category,
    levelId: meta.levelId,
    moduleId: `${meta.levelId}-m${form.moduleNumber || 1}`,
    moduleNumber: Number(form.moduleNumber || 1),
    lessonNumber: Number(form.lessonNumber || 1),
    title: form.title.trim() || `Lesson ${form.lessonNumber || 1} — ${form.cefr}`,
    cefr: meta.resolvedCefr,
    theme: form.theme.trim() || form.title.trim() || `Nível ${form.cefr}`,
    grammarTopic: form.grammarTopic.trim() || 'Prática Comunicativa',
    grammarFormula: form.grammarFormula.trim() || 'Subject + Verb + Complement',
    grammarNotePt:
      form.grammarNotePt.trim() ||
      'Observe os exemplos em contexto e pratique em voz alta com o player da aula.',
    readingHeadline: form.readingHeadline.trim() || form.title.trim() || 'Reading Passage',
    readingText:
      form.readingText.trim() ||
      form.transcription.trim() ||
      'Read the lesson materials and listen carefully to practice your comprehension.',
    readingPt:
      form.readingPt.trim() ||
      'Leia o conteúdo da aula e ouça atentamente para praticar sua compreensão.',
    listeningDialogue:
      form.listeningDialogue.trim() ||
      form.transcription.trim() ||
      'Teacher: Welcome to today’s lesson! Student: Thank you, I am ready to practice.',
    writingPromptPt:
      form.writingPromptPt.trim() ||
      'Escreva 3 a 5 frases em inglês aplicando o tema desta aula.',
    writingModelAnswer: form.writingModelAnswer.trim() || undefined,
    focusVocab:
      parsedVocab.length > 0
        ? parsedVocab
        : [
            ['fluency', 'fluência', '/ˈfluː.ən.si/', 'noun', 'Daily practice builds natural fluency.'],
            ['context', 'contexto', '/ˈkɒn.tekst/', 'noun', 'Always learn expressions in context.'],
            ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Speak with clarity and confidence.'],
          ],
    customSpeaking: hasCustomSpeaking
      ? {
          phrases: parsedSpeakingPhrases,
          scenarioPt: form.speakingScenarioPt.trim() || undefined,
          partnerLineEn: form.speakingPartnerLineEn.trim() || undefined,
          suggestedResponseEn: form.speakingSuggestedResponseEn.trim() || undefined,
        }
      : null,
    customQuiz: parsedQuiz.length > 0 ? parsedQuiz : null,
    sectionOrder: form.sectionOrder,
    hiddenSections: form.hiddenSections,
    sectionHtml: Object.keys(form.sectionHtml).length > 0 ? form.sectionHtml : undefined,
    ttsAudios: form.ttsAudios.length > 0 ? form.ttsAudios : undefined,
    videoUrl: form.videoUrl.trim(),
    youtubeUrl: form.youtubeUrl.trim(),
    audioUrl: form.audioUrl.trim(),
    transcription: (form.transcription.trim() || form.listeningDialogue.trim()),
    htmlContent: form.htmlContent.trim(),
    materials: parseMaterialsLines(form.materialsText),
    customObjectives,
    isFreePreview: form.isFreePreview,
    isPublished: form.isPublished,
  };
}

export function AdminCommandCenter() {
  const { profile, firebaseUser, refreshCustomLessons, refreshDashboard, logout, navigate } = useAuth();
  const [tab, setTabState] = useState<AdminTab>(() => {
    try {
      const saved = localStorage.getItem('fluent_immersion_admin_tab') as AdminTab | null;
      if (saved && ['content', 'payments', 'students', 'analytics', 'security'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'content';
  });
  const [contentSubTab, setContentSubTabState] = useState<ContentSubTab>(() => {
    try {
      const saved = localStorage.getItem('fluent_immersion_admin_subtab') as ContentSubTab | null;
      if (saved && ['single', 'bulk', 'manage', 'modules'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'single';
  });

  const setTab = (next: AdminTab) => {
    setTabState(next);
    try {
      localStorage.setItem('fluent_immersion_admin_tab', next);
    } catch {
      // ignore storage errors
    }
  };

  const setContentSubTab = (next: ContentSubTab) => {
    setContentSubTabState(next);
    try {
      localStorage.setItem('fluent_immersion_admin_subtab', next);
    } catch {
      // ignore storage errors
    }
  };

  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [customLessons, setCustomLessons] = useState<LessonSeed[]>(() => getVaultCustomLessons());
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [manageFilterCat, setManageFilterCat] = useState<'all' | CourseCategory>('all');
  const [manageFilterCefr, setManageFilterCefr] = useState<string>('all');
  const [manageFilterStatus, setManageFilterStatus] = useState<'all' | 'published' | 'hidden'>('all');
  const [manageQuery, setManageQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [payments, setPayments] = useState<{ subscriptions: any[]; transactions: any[] }>({
    subscriptions: [],
    transactions: [],
  });
  const [mpAdminStatus, setMpAdminStatus] = useState<any>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [mpTestEmail, setMpTestEmail] = useState('gestorpaid@gmail.com');
  const [mpTestMode, setMpTestMode] = useState<'checkout_pro' | 'recurring'>('checkout_pro');
  const [mpTestResult, setMpTestResult] = useState<{
    ok: boolean;
    checkoutUrl?: string;
    preapprovalId?: string;
    paymentMode?: string;
    env?: string;
    error?: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [settingsForm, setSettingsForm] = useState({
    minExamPassScore: 60,
    aiDailyLimit: 30,
    subscriptionGraceDays: 3,
    placementUnlocksLevel: false,
  });

  // Password Change state
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Single Creator Form + Modular Block Accordion state (auto-persisted draft across reloads/switches)
  const [singleForm, setSingleForm] = useState<SingleLessonFormState>(() => {
    try {
      const raw = localStorage.getItem('fluent_immersion_admin_single_draft');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SingleLessonFormState>;
        if (parsed && typeof parsed === 'object') {
          return {
            ...EMPTY_SINGLE_FORM,
            ...parsed,
            sectionOrder:
              Array.isArray(parsed.sectionOrder) && parsed.sectionOrder.length > 0
                ? parsed.sectionOrder
                : [...DEFAULT_LESSON_SECTION_ORDER],
            hiddenSections: Array.isArray(parsed.hiddenSections) ? parsed.hiddenSections : [],
            sectionHtml:
              parsed.sectionHtml && typeof parsed.sectionHtml === 'object' ? parsed.sectionHtml : {},
            ttsAudios: Array.isArray(parsed.ttsAudios) ? parsed.ttsAudios : [],
          };
        }
      }
    } catch {
      // ignore malformed draft
    }
    return EMPTY_SINGLE_FORM;
  });
  const [expandedBlocks, setExpandedBlocks] = useState<Record<LessonSectionKey, boolean>>({
    video: true,
    reading: true,
    listening: false,
    speaking: false,
    writing: false,
    grammar: false,
    vocabulary: false,
    exercises: false,
  });
  const [savingSingle, setSavingSingle] = useState(false);
  const [generalHtmlMode, setGeneralHtmlMode] = useState<'visual' | 'html'>('visual');

  // Bulk Creator State + Prompt Template + File Upload (auto-persisted draft across reloads)
  const [bulkMode, setBulkMode] = useState<BulkCreateMode>('complete');
  const [bulkCategory, setBulkCategory] = useState<CourseCategory>('main_journey');
  const [bulkCefr, setBulkCefr] = useState<CEFRLevel>('A1');
  const [bulkModule, setBulkModule] = useState<number>(1);
  const [bulkStartNumber, setBulkStartNumber] = useState<number>(61);
  const [bulkPublished, setBulkPublished] = useState<boolean>(true);
  const [bulkFreePreview, setBulkFreePreview] = useState<boolean>(false);
  const [bulkRawText, setBulkRawText] = useState<string>(() => {
    try {
      return localStorage.getItem('fluent_immersion_admin_bulk_draft') || '';
    } catch {
      return '';
    }
  });
  const [savingBulk, setSavingBulk] = useState<boolean>(false);
  const [promptTab, setPromptTab] = useState<PromptTemplateKey>('blocks');
  const [showPromptHelper, setShowPromptHelper] = useState<boolean>(true);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);

  // Module Order Manager state
  const [moduleOrdersDraft, setModuleOrdersDraft] = useState<Record<string, string[]>>(() => getCachedModuleOrders());
  const [selectedOrderLevelId, setSelectedOrderLevelId] = useState<string>('level-a1');
  const [savingModuleOrders, setSavingModuleOrders] = useState<boolean>(false);

  // Live Preview Modal
  const [previewFullLesson, setPreviewFullLesson] = useState<FullLesson | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const isCloudAdminConnected = isVerifiedBootstrapAdmin() && Boolean(firebaseUser);

  // Auto-save Single Lesson in-progress draft so leaving/reloading never loses work
  useEffect(() => {
    try {
      localStorage.setItem('fluent_immersion_admin_single_draft', JSON.stringify(singleForm));
    } catch {
      // ignore storage quota errors
    }
  }, [singleForm]);

  // Auto-save Bulk Lesson text draft so leaving/reloading never loses pasted content
  useEffect(() => {
    try {
      if (bulkRawText) {
        localStorage.setItem('fluent_immersion_admin_bulk_draft', bulkRawText);
      } else {
        localStorage.removeItem('fluent_immersion_admin_bulk_draft');
      }
    } catch {
      // ignore storage errors
    }
  }, [bulkRawText]);

  const loadAll = async () => {
    const results = await Promise.allSettled([
      apiRequest<any>('/api/admin/overview'),
      apiRequest<{ students: any[] }>(`/api/admin/students?q=${encodeURIComponent(studentQuery)}`),
      apiRequest<{ lessons: LessonSeed[] }>('/api/admin/custom-lessons'),
      apiRequest<{ subscriptions: any[]; transactions: any[] }>('/api/admin/payments'),
      apiRequest<any>('/api/admin/mercadopago/status'),
      fetchAllCustomLessonsFromFirestore(),
    ]);

    const ov = results[0].status === 'fulfilled' ? results[0].value : null;
    const st = results[1].status === 'fulfilled' ? results[1].value : null;
    const cl = results[2].status === 'fulfilled' ? results[2].value : null;
    const py = results[3].status === 'fulfilled' ? results[3].value : null;
    const mp = results[4].status === 'fulfilled' ? results[4].value : null;
    const cloudLessons = results[5].status === 'fulfilled' ? results[5].value : [];

    if (ov) {
      setOverview(ov);
      if (ov.settings) {
        setSettingsForm({
          minExamPassScore: ov.settings.minExamPassScore ?? 60,
          aiDailyLimit: ov.settings.aiDailyLimit ?? 30,
          subscriptionGraceDays: ov.settings.subscriptionGraceDays ?? 3,
          placementUnlocksLevel: Boolean(ov.settings.placementUnlocksLevel),
        });
        if (ov.settings.moduleOrders && typeof ov.settings.moduleOrders === 'object') {
          setModuleOrdersDraft(ov.settings.moduleOrders);
          setCachedModuleOrders(ov.settings.moduleOrders);
        }
      }
    }
    if (st) setStudents(st.students || []);
    if (py) setPayments(py);
    if (mp) setMpAdminStatus(mp);

    const serverLessons = cl?.lessons || [];
    const vaultLessons = getVaultCustomLessons();
    // Merge Vault + Server + Cloud Firestore (respecting deleted IDs)
    const mergedAll = mergeCustomLessonSources([vaultLessons, serverLessons, cloudLessons], true);
    setCustomLessons(mergedAll);
    saveVaultCustomLessons(mergedAll);

    // If serverless SQLite lost lessons on cold start, transparently restore them from Vault/Cloud
    const serverIds = new Set(serverLessons.map((l) => l.id));
    const missingOnServer = mergedAll.filter((l) => !serverIds.has(l.id));
    if (missingOnServer.length > 0 && cl !== null) {
      void apiRequest('/api/admin/custom-lessons/sync', {
        method: 'POST',
        body: { lessons: missingOnServer },
      }).catch(() => {});
    }

    // If verified Google admin is connected, push any lessons missing in Cloud Firestore up to the cloud
    if (isVerifiedBootstrapAdmin()) {
      const cloudIds = new Set(cloudLessons.map((l) => l.id));
      const missingInCloud = mergedAll.filter((l) => !cloudIds.has(l.id));
      if (missingInCloud.length > 0) {
        void saveCustomLessonsBatchToFirestore(missingInCloud, 6).catch(() => {});
      }
    }
  };

  useEffect(() => {
    if (profile?.role === 'admin') {
      void loadAll();
    }
  }, [profile?.role, firebaseUser?.uid]);

  const handleConnectAndSyncCloud = async () => {
    setCloudSyncing(true);
    setFeedback(null);
    try {
      if (!isVerifiedBootstrapAdmin()) {
        await signInWithPopup(auth, googleProvider);
      }
      if (!isVerifiedBootstrapAdmin()) {
        setFeedback('Entre com a conta Google do criador (marcellospropaganda@gmail.com) para ativar o salvamento na nuvem.');
        return;
      }
      const cloudLessons = await fetchAllCustomLessonsFromFirestore().catch(() => [] as LessonSeed[]);
      const mergedAll = mergeCustomLessonSources([getVaultCustomLessons(), customLessons, cloudLessons], true);
      const batchResult = await saveCustomLessonsBatchToFirestore(mergedAll, 6);
      setCustomLessons(mergedAll);
      saveVaultCustomLessons(mergedAll);
      if (mergedAll.length > 0) {
        await apiRequest('/api/admin/custom-lessons/sync', {
          method: 'POST',
          body: { lessons: mergedAll },
        }).catch(() => {});
      }
      await refreshCustomLessons();
      if (batchResult.failed > 0) {
        setFeedback(
          `Backup parcial: ${batchResult.saved} aula(s) sincronizadas na nuvem, ${batchResult.failed} com falha (${batchResult.firstError || 'verifique permissões'}).`
        );
      } else {
        setFeedback(
          `Backup na nuvem ativo! ${batchResult.saved} aula(s) sincronizadas permanentemente para todos os dispositivos e alunos.`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setFeedback('Para ativar o backup na nuvem via Google neste endereço, autorize o domínio em Authentication → Authorized domains no Firebase Console. Suas aulas continuam salvas localmente neste navegador.');
      } else if (msg.includes('popup-closed-by-user')) {
        setFeedback('Janela de login do Google fechada antes de concluir.');
      } else {
        setFeedback(msg || 'Não foi possível sincronizar na nuvem agora.');
      }
    } finally {
      setCloudSyncing(false);
    }
  };

  const parsedBulkItems: BulkLessonDraft[] = useMemo(() => {
    if (!bulkRawText.trim()) return [];
    return parseBulkLessonsInput({
      mode: bulkMode,
      rawText: bulkRawText,
      defaultCategory: bulkCategory,
      defaultCefr: bulkCefr,
      startModuleNumber: bulkModule,
      startLessonNumber: bulkStartNumber,
      isPublished: bulkPublished,
      isFreePreview: bulkFreePreview,
    });
  }, [bulkMode, bulkRawText, bulkCategory, bulkCefr, bulkModule, bulkStartNumber, bulkPublished, bulkFreePreview]);

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | CourseCategory, number> = {
      all: customLessons.length,
      main_journey: 0,
      business: 0,
      biblical: 0,
      kids: 0,
    };
    for (const cl of customLessons) {
      const cat = (cl.category as CourseCategory) || 'main_journey';
      if (counts[cat] !== undefined) counts[cat] += 1;
    }
    return counts;
  }, [customLessons]);

  const filteredManagedLessons = useMemo(() => {
    const q = manageQuery.trim().toLowerCase();
    return customLessons.filter((cl) => {
      const cat = (cl.category as CourseCategory) || 'main_journey';
      if (manageFilterCat !== 'all' && cat !== manageFilterCat) return false;
      if (manageFilterCefr !== 'all' && cl.cefr !== manageFilterCefr) return false;
      if (manageFilterStatus === 'published' && cl.isPublished === false) return false;
      if (manageFilterStatus === 'hidden' && cl.isPublished !== false) return false;
      if (
        q &&
        !`${cl.title || ''} ${cl.theme || ''} ${cl.grammarTopic || ''}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [customLessons, manageFilterCat, manageFilterCefr, manageFilterStatus, manageQuery]);

  const groupedManagedLessons = useMemo(() => {
    const catsToShow: CourseCategory[] =
      manageFilterCat === 'all' ? CATEGORY_ORDER : [manageFilterCat];
    return catsToShow
      .map((cat) => ({
        category: cat,
        label: CATEGORY_LABELS[cat],
        items: filteredManagedLessons.filter((cl) => ((cl.category as CourseCategory) || 'main_journey') === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredManagedLessons, manageFilterCat]);

  if (profile?.role !== 'admin') {
    return (
      <AppLayout title="Acesso Restrito">
        <div className="rounded-3xl bg-rose-500/10 border border-rose-500/35 p-8 text-center max-w-xl mx-auto space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="font-display font-bold text-xl text-white">Área Exclusiva do Criador (Admin)</h2>
          <p className="text-sm text-rose-200">
            Sua conta atual não possui permissões administrativas para acessar o Painel do Criador.
          </p>
        </div>
      </AppLayout>
    );
  }

  const handleToggleStudentStatus = async (studentId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await apiRequest(`/api/admin/students/${studentId}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    setFeedback(`Status do estudante atualizado para ${nextStatus}.`);
    await loadAll();
  };

  const handleUnlockAllLevels = async (studentId: string) => {
    const allLevels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    await apiRequest(`/api/admin/students/${studentId}`, {
      method: 'PATCH',
      body: { unlockedLevels: allLevels },
    });
    setFeedback('Todos os níveis A1–C2 liberados para o estudante.');
    await loadAll();
  };

  // Modular Block Controls (Move Up, Move Down, Hide/Show, Clear/Delete Block)
  const moveSectionBlock = (key: LessonSectionKey, direction: -1 | 1) => {
    setSingleForm((prev) => {
      const order = [...prev.sectionOrder];
      const idx = order.indexOf(key);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= order.length) return prev;
      [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];
      return { ...prev, sectionOrder: order };
    });
  };

  const toggleHideSectionBlock = (key: LessonSectionKey) => {
    setSingleForm((prev) => {
      const isHidden = prev.hiddenSections.includes(key);
      const nextHidden = isHidden
        ? prev.hiddenSections.filter((k) => k !== key)
        : [...prev.hiddenSections, key];
      return { ...prev, hiddenSections: nextHidden };
    });
  };

  const clearAndHideSectionBlock = (key: LessonSectionKey) => {
    setSingleForm((prev) => {
      const next: SingleLessonFormState = { ...prev };
      if (key === 'video') {
        next.youtubeUrl = '';
        next.videoUrl = '';
        next.htmlContent = '';
        next.objectivesText = '';
        next.materialsText = '';
      } else if (key === 'reading') {
        next.readingHeadline = '';
        next.readingText = '';
        next.readingPt = '';
      } else if (key === 'listening') {
        next.audioUrl = '';
        next.listeningDialogue = '';
        next.transcription = '';
      } else if (key === 'speaking') {
        next.speakingPhrasesText = '';
        next.speakingScenarioPt = '';
        next.speakingPartnerLineEn = '';
        next.speakingSuggestedResponseEn = '';
      } else if (key === 'writing') {
        next.writingPromptPt = '';
        next.writingModelAnswer = '';
      } else if (key === 'grammar') {
        next.grammarTopic = '';
        next.grammarFormula = '';
        next.grammarNotePt = '';
      } else if (key === 'vocabulary') {
        next.vocabText = '';
      } else if (key === 'exercises') {
        next.exercisesText = '';
      }
      if (!next.hiddenSections.includes(key)) {
        next.hiddenSections = [...next.hiddenSections, key];
      }
      const nextSectionHtml = { ...prev.sectionHtml };
      delete nextSectionHtml[key];
      next.sectionHtml = nextSectionHtml;
      next.ttsAudios = prev.ttsAudios.filter((clip) => clip.section !== key);
      return next;
    });
    setFeedback(`Conteúdo, HTML e áudios TTS do bloco "${SECTION_BLOCKS_META[key].title}" limpos e ocultados (você pode reativá-lo a qualquer momento).`);
  };

  const handleAutoFillPedagogicalBlocks = () => {
    const topicTitle = singleForm.title.trim() || singleForm.theme.trim() || 'Everyday English Communication';
    const topicTheme = singleForm.theme.trim() || topicTitle;
    const grammarFocus = singleForm.grammarTopic.trim() || `Key structures for ${topicTheme}`;
    const existingVocab = parseVocabLines(singleForm.vocabText).map(
      ([word, translationPt, ipa, partOfSpeech, exampleEn]) => ({
        word: word || 'practice',
        translationPt: translationPt || 'praticar',
        ipa: ipa || '/ˈpræk.tɪs/',
        partOfSpeech: partOfSpeech || 'expression',
        exampleEn: exampleEn || `I practice ${word || 'English'} every day.`,
      })
    );
    const readingSentences = singleForm.readingText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12);

    const filledBlocks: string[] = [];
    const next: SingleLessonFormState = { ...singleForm };

    if (!next.objectivesText.trim()) {
      next.objectivesText = [
        `Compreender e usar vocabulário essencial sobre "${topicTitle}" em situações reais.`,
        `Aplicar a estrutura "${grammarFocus}" na leitura, escuta e montagem de frases.`,
        `Produzir respostas próprias falando em voz alta (Role-Play) e escrevendo um pequeno texto em inglês.`,
      ].join('\n');
      filledBlocks.push('Objetivos');
    }

    const vocabPool =
      existingVocab.length >= 3
        ? existingVocab
        : [
            {
              word: 'usually',
              translationPt: 'geralmente',
              ipa: '/ˈjuː.ʒu.ə.li/',
              partOfSpeech: 'adverb',
              exampleEn: `I usually practice ${topicTheme.toLowerCase()} in the morning.`,
            },
            {
              word: 'actually',
              translationPt: 'na verdade',
              ipa: '/ˈæk.tʃu.ə.li/',
              partOfSpeech: 'adverb',
              exampleEn: `Actually, this topic is very useful in real conversations.`,
            },
            {
              word: 'comfortable',
              translationPt: 'confortável / confiante',
              ipa: '/ˈkʌmf.tə.bəl/',
              partOfSpeech: 'adjective',
              exampleEn: `I feel more comfortable speaking English every week.`,
            },
            {
              word: 'improve',
              translationPt: 'melhorar / evoluir',
              ipa: '/ɪmˈpruːv/',
              partOfSpeech: 'verb',
              exampleEn: `Daily practice helps me improve my pronunciation quickly.`,
            },
          ];

    if (!next.vocabText.trim()) {
      next.vocabText = vocabPool
        .map((v) => `${v.word} | ${v.translationPt} | ${v.ipa} | ${v.partOfSpeech} | ${v.exampleEn}`)
        .join('\n');
      filledBlocks.push('Vocabulary');
    }

    if (!next.readingText.trim()) {
      next.readingHeadline = next.readingHeadline.trim() || `Real-Life English: ${topicTitle}`;
      next.readingText = `In everyday life, talking about ${topicTheme.toLowerCase()} is one of the best ways to build fluency. ${vocabPool[0].exampleEn} ${vocabPool[1].exampleEn} When you repeat clear expressions aloud and connect them to your routine, you remember them much faster. ${vocabPool[2].exampleEn}`;
      next.readingPt = `No dia a dia, conversar sobre "${topicTheme}" é uma das melhores formas de construir fluência. Quando você repete expressões claras em voz alta e conecta com a sua rotina, memoriza muito mais rápido.`;
      filledBlocks.push('Reading');
    }

    if (!next.listeningDialogue.trim() && !next.transcription.trim()) {
      next.listeningDialogue = [
        `Alex: Hi! Today we are talking about ${topicTitle}. How do you usually practice?`,
        `Maya: ${vocabPool[0].exampleEn}`,
        `Alex: That sounds great! Do you feel confident using these expressions?`,
        `Maya: Yes! ${vocabPool[2].exampleEn}`,
      ].join('\n');
      filledBlocks.push('Listening');
    }

    if (!next.grammarTopic.trim() || !next.grammarFormula.trim() || !next.grammarNotePt.trim()) {
      if (!next.grammarTopic.trim()) next.grammarTopic = grammarFocus;
      if (!next.grammarFormula.trim()) next.grammarFormula = 'Subject + Main Verb / Auxiliary + Key Expression + Context';
      if (!next.grammarNotePt.trim()) {
        next.grammarNotePt = `Use esta estrutura ao falar sobre "${topicTitle}". Observe a ordem natural das palavras em inglês (Sujeito + Verbo + Complemento) e pratique as formas afirmativa, negativa e interrogativa em voz alta.`;
      }
      filledBlocks.push('Grammar');
    }

    if (!next.speakingPhrasesText.trim()) {
      const phraseLines =
        readingSentences.length >= 3
          ? readingSentences
              .slice(0, 4)
              .map((s) => `${s} | Pratique a frase do texto em voz alta. | Fale com ritmo natural e boa entonação.`)
          : vocabPool
              .slice(0, 4)
              .map(
                (v) =>
                  `${v.exampleEn} | Exemplo com "${v.word}" (${v.translationPt}). | Destaque a pronúncia de "${v.word}".`
              );
      next.speakingPhrasesText = phraseLines.join('\n');
      filledBlocks.push('Speaking');
    }

    if (!next.speakingScenarioPt.trim()) {
      next.speakingScenarioPt = `Você está conversando com um amigo estrangeiro sobre "${topicTitle}" e precisa responder de forma natural.`;
    }
    if (!next.speakingPartnerLineEn.trim()) {
      next.speakingPartnerLineEn = `Hey! Tell me a little bit about ${topicTheme.toLowerCase()} in your daily life.`;
    }
    if (!next.speakingSuggestedResponseEn.trim()) {
      next.speakingSuggestedResponseEn =
        readingSentences[0] || `${vocabPool[0].exampleEn} ${vocabPool[2].exampleEn}`;
    }

    if (!next.writingPromptPt.trim()) {
      next.writingPromptPt = `Escreva um pequeno parágrafo pessoal em inglês sobre "${topicTitle}", usando pelo menos 3 palavras-chave desta aula e 2 frases completas.`;
      filledBlocks.push('Writing');
    }
    if (!next.writingModelAnswer.trim()) {
      next.writingModelAnswer = `${vocabPool[0].exampleEn} ${vocabPool[1].exampleEn} ${vocabPool[3]?.exampleEn || vocabPool[2].exampleEn}`;
    }

    if (!next.exercisesText.trim()) {
      const v0 = vocabPool[0];
      const v1 = vocabPool[1] || vocabPool[0];
      const v2 = vocabPool[2] || vocabPool[0];
      const v3 = vocabPool[3] || vocabPool[0];
      next.exercisesText = [
        `Qual é o significado mais adequado de "${v0.word}" no contexto desta aula? | ${v0.translationPt} ; ${v1.translationPt} ; ${v2.translationPt} ; ${v3.translationPt} | ${v0.translationPt} | "${v0.word}" significa "${v0.translationPt}".`,
        `Complete a frase corretamente: "${v1.exampleEn.replace(new RegExp(`\\b${v1.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'), '_____')}" | ${v1.word} ; ${v0.word} ; ${v2.word} ; ${v3.word} | ${v1.word} | A palavra "${v1.word}" (${v1.translationPt}) completa a frase com sentido natural.`,
        `Qual frase está estruturada corretamente em inglês para o tema "${topicTheme}"? | ${v2.exampleEn} ; I very like to ${v2.word} every day ; Does you ${v2.word} yesterday? ; No have ${v2.word} here | ${v2.exampleEn} | Esta opção respeita a ordem e o auxiliar corretos em inglês.`,
        `Qual expressão combina melhor com "${v3.translationPt}"? | ${v3.word} ; ${v0.word} ; ${v1.word} ; ${v2.word} | ${v3.word} | "${v3.word}" equivale a "${v3.translationPt}".`,
      ].join('\n');
      filledBlocks.push('Exercises');
    }

    setSingleForm(next);
    setFeedback(
      filledBlocks.length > 0
        ? `Pronto! Auto-preenchemos ${filledBlocks.length} bloco(s) vazios (${filledBlocks.join(', ')}) sem apagar o que você já escreveu. Clique em Preview ou Salvar Aula!`
        : 'Todos os blocos pedagógicos já possuem conteúdo preenchido! Revise ou clique em Preview para testar como aluno.'
    );
  };

  const handleBulkFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setFeedback('Arquivo muito grande. Envie arquivos de texto, JSON ou HTML com até 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      const nameLow = file.name.toLowerCase();
      setUploadedFileName(file.name);
      if (nameLow.endsWith('.json')) {
        setBulkMode('json');
      } else if (nameLow.endsWith('.html') || nameLow.endsWith('.htm')) {
        setBulkMode('html');
      } else {
        setBulkMode('complete');
      }
      setBulkRawText(content);
      setFeedback(`Arquivo "${file.name}" carregado! Revise a prévia abaixo e clique em Registrar.`);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSaveSingleLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSingle(true);
    setFeedback(null);
    try {
      const meta = resolveCourseMeta(singleForm.category, singleForm.cefr);
      const parsedVocab = parseVocabLines(singleForm.vocabText);
      const parsedSpeakingPhrases = parseSpeakingLines(singleForm.speakingPhrasesText);
      const hasCustomSpeaking =
        parsedSpeakingPhrases.length > 0 ||
        singleForm.speakingScenarioPt.trim() ||
        singleForm.speakingPartnerLineEn.trim() ||
        singleForm.speakingSuggestedResponseEn.trim();
      const parsedQuiz = parseQuizLines(singleForm.exercisesText, 'custom-q');

      const payload = {
        courseId: meta.courseId,
        category: singleForm.category,
        levelId: meta.levelId,
        cefr: meta.resolvedCefr,
        moduleNumber: Number(singleForm.moduleNumber || 1),
        lessonNumber: Number(singleForm.lessonNumber || 61),
        title: singleForm.title.trim(),
        theme: singleForm.theme.trim(),
        youtubeUrl: singleForm.youtubeUrl.trim(),
        videoUrl: singleForm.videoUrl.trim(),
        audioUrl: singleForm.audioUrl.trim(),
        transcription: (singleForm.transcription.trim() || singleForm.listeningDialogue.trim()),
        listeningDialogue: (singleForm.listeningDialogue.trim() || singleForm.transcription.trim()),
        htmlContent: singleForm.htmlContent.trim(),
        grammarTopic: singleForm.grammarTopic.trim(),
        grammarFormula: singleForm.grammarFormula.trim(),
        grammarNotePt: singleForm.grammarNotePt.trim(),
        readingHeadline: singleForm.readingHeadline.trim() || singleForm.title.trim(),
        readingText: singleForm.readingText.trim(),
        readingPt: singleForm.readingPt.trim(),
        writingPromptPt: singleForm.writingPromptPt.trim(),
        writingModelAnswer: singleForm.writingModelAnswer.trim(),
        focusVocab: parsedVocab.length > 0 ? parsedVocab : undefined,
        customSpeaking: hasCustomSpeaking
          ? {
              phrases: parsedSpeakingPhrases,
              scenarioPt: singleForm.speakingScenarioPt.trim() || undefined,
              partnerLineEn: singleForm.speakingPartnerLineEn.trim() || undefined,
              suggestedResponseEn: singleForm.speakingSuggestedResponseEn.trim() || undefined,
            }
          : null,
        customQuiz: parsedQuiz,
        sectionOrder: singleForm.sectionOrder,
        hiddenSections: singleForm.hiddenSections,
        sectionHtml: singleForm.sectionHtml,
        ttsAudios: singleForm.ttsAudios,
        customObjectives: singleForm.objectivesText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        materials: parseMaterialsLines(singleForm.materialsText),
        isFreePreview: singleForm.isFreePreview,
        isPublished: singleForm.isPublished,
      };

      let savedLesson: LessonSeed | null = null;
      let baseSuccessMsg = '';
      if (singleForm.id) {
        const res = await apiRequest<{ ok: boolean; lesson?: LessonSeed }>(`/api/admin/custom-lessons/${singleForm.id}`, {
          method: 'PUT',
          body: payload,
        });
        savedLesson = res.lesson || { ...buildPreviewSeed(singleForm), id: singleForm.id };
        baseSuccessMsg = 'Aula atualizada e salva permanentemente!';
      } else {
        const res = await apiRequest<{ id: string; ok: boolean; lesson?: LessonSeed }>('/api/admin/custom-lessons', {
          method: 'POST',
          body: payload,
        });
        savedLesson = res.lesson || { ...buildPreviewSeed(singleForm), id: res.id };
        baseSuccessMsg = `Nova aula salva em ${CATEGORY_LABELS[singleForm.category]} (${meta.resolvedCefr}) com sucesso!`;
      }

      if (savedLesson) {
        const updatedVault = upsertVaultCustomLessons([savedLesson]);
        setCustomLessons(updatedVault);
        if (isVerifiedBootstrapAdmin()) {
          try {
            await saveCustomLessonToFirestore(savedLesson);
            setFeedback(`${baseSuccessMsg} Sincronizada também na nuvem.`);
          } catch (cloudErr) {
            setFeedback(
              `${baseSuccessMsg} (Aviso nuvem: ${cloudErr instanceof Error ? cloudErr.message : 'clique em Sincronizar para reenviar'})`
            );
          }
        } else {
          setFeedback(baseSuccessMsg);
        }
      } else {
        setFeedback(baseSuccessMsg);
      }

      setSingleForm(EMPTY_SINGLE_FORM);
      try {
        localStorage.removeItem('fluent_immersion_admin_single_draft');
      } catch {
        // ignore
      }
      await Promise.allSettled([loadAll(), refreshCustomLessons()]);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar aula.');
    } finally {
      setSavingSingle(false);
    }
  };

  const handleBulkRegister = async () => {
    if (parsedBulkItems.length === 0) {
      setFeedback('Cole pelo menos 1 item ou importe um arquivo acima para criar aulas em massa.');
      return;
    }
    setSavingBulk(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ ok: boolean; count: number; lessons?: LessonSeed[] }>('/api/admin/custom-lessons/bulk', {
        method: 'POST',
        body: { lessons: parsedBulkItems },
      });
      const createdLessons = res.lessons || [];
      let cloudSuffix = '';
      if (createdLessons.length > 0) {
        const updatedVault = upsertVaultCustomLessons(createdLessons);
        setCustomLessons(updatedVault);
        if (isVerifiedBootstrapAdmin()) {
          const batchResult = await saveCustomLessonsBatchToFirestore(createdLessons, 6);
          if (batchResult.failed > 0) {
            cloudSuffix = ` (${batchResult.saved}/${createdLessons.length} sincronizadas na nuvem — clique em "Backup na Nuvem" para reenviar o restante)`;
          } else {
            cloudSuffix = ` Todas as ${batchResult.saved} aulas também foram salvas na nuvem!`;
          }
        }
      }
      setBulkRawText('');
      try {
        localStorage.removeItem('fluent_immersion_admin_bulk_draft');
      } catch {
        // ignore
      }
      setUploadedFileName(null);
      setFeedback(
        `Registro garantido! ${res.count} aula(s) criadas em massa e salvas nos níveis e categorias selecionados.${cloudSuffix}`
      );
      await Promise.allSettled([loadAll(), refreshCustomLessons()]);
      setContentSubTab('manage');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao registrar aulas em massa.');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleOpenEditLesson = (cl: LessonSeed) => {
    const restoredOrder =
      Array.isArray(cl.sectionOrder) && cl.sectionOrder.length > 0
        ? [
            ...cl.sectionOrder.filter((k) => DEFAULT_LESSON_SECTION_ORDER.includes(k)),
            ...DEFAULT_LESSON_SECTION_ORDER.filter((k) => !cl.sectionOrder!.includes(k)),
          ]
        : [...DEFAULT_LESSON_SECTION_ORDER];

    setSingleForm({
      id: cl.id,
      category: (cl.category as CourseCategory) || 'main_journey',
      cefr: (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(cl.cefr) ? cl.cefr : 'A1') as CEFRLevel,
      moduleNumber: cl.moduleNumber || 1,
      lessonNumber: cl.lessonNumber || 61,
      title: cl.title || '',
      theme: cl.theme || '',
      youtubeUrl: cl.youtubeUrl || '',
      videoUrl: cl.videoUrl || '',
      audioUrl: cl.audioUrl || '',
      transcription: cl.transcription || '',
      listeningDialogue: cl.listeningDialogue || cl.transcription || '',
      htmlContent: cl.htmlContent || '',
      grammarTopic: cl.grammarTopic || '',
      grammarFormula: cl.grammarFormula || '',
      grammarNotePt: cl.grammarNotePt || '',
      readingHeadline: cl.readingHeadline || cl.title || '',
      readingText: cl.readingText || '',
      readingPt: cl.readingPt || '',
      speakingPhrasesText: formatSpeakingLines(cl.customSpeaking?.phrases),
      speakingScenarioPt: cl.customSpeaking?.scenarioPt || '',
      speakingPartnerLineEn: cl.customSpeaking?.partnerLineEn || '',
      speakingSuggestedResponseEn: cl.customSpeaking?.suggestedResponseEn || '',
      writingPromptPt: cl.writingPromptPt || '',
      writingModelAnswer: cl.writingModelAnswer || '',
      vocabText: formatVocabLines(cl.focusVocab),
      exercisesText: formatQuizLines(cl.customQuiz),
      objectivesText: (cl.customObjectives || []).join('\n'),
      materialsText: (cl.materials || []).map((m) => `${m.label} | ${m.url}`).join('\n'),
      sectionOrder: restoredOrder,
      hiddenSections: Array.isArray(cl.hiddenSections) ? cl.hiddenSections : [],
      sectionHtml: cl.sectionHtml && typeof cl.sectionHtml === 'object' ? { ...cl.sectionHtml } : {},
      ttsAudios: Array.isArray(cl.ttsAudios) ? cl.ttsAudios.map((c) => ({ ...c })) : [],
      isFreePreview: Boolean(cl.isFreePreview),
      isPublished: cl.isPublished !== false,
    });
    setExpandedBlocks({
      video: true,
      reading: true,
      listening: true,
      speaking: true,
      writing: true,
      grammar: true,
      vocabulary: true,
      exercises: true,
    });
    setContentSubTab('single');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewSeed = (seed: LessonSeed) => {
    try {
      const full = getFullLesson(seed.id || 'preview-draft', {
        ...seed,
        title: seed.title?.trim() || `Lesson ${seed.lessonNumber || 1} — ${seed.cefr || 'A1'}`,
      });
      if (full) {
        setPreviewFullLesson(full);
      } else {
        setFeedback('Não foi possível montar a pré-visualização desta aula.');
      }
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? `Erro ao abrir pré-visualização: ${err.message}`
          : 'Erro ao abrir pré-visualização da aula.'
      );
    }
  };

  const handleToggleLessonPublish = async (lesson: LessonSeed) => {
    const nextState = !lesson.isPublished;
    const res = await apiRequest<{ ok: boolean; lesson?: LessonSeed }>(`/api/admin/custom-lessons/${lesson.id}`, {
      method: 'PUT',
      body: { isPublished: nextState },
    });
    const updatedLesson: LessonSeed = res.lesson || { ...lesson, isPublished: nextState };
    const updatedVault = upsertVaultCustomLessons([updatedLesson]);
    setCustomLessons(updatedVault);
    void saveCustomLessonToFirestore(updatedLesson).catch(() => {});
    setFeedback(`Aula "${lesson.title}" agora está ${nextState ? 'PUBLICADA' : 'OCULTA'}.`);
    await Promise.allSettled([loadAll(), refreshCustomLessons()]);
  };

  const handleDeleteLesson = async (id: string) => {
    await apiRequest(`/api/admin/custom-lessons/${id}`, { method: 'DELETE' });
    const updatedVault = removeVaultCustomLesson(id);
    setCustomLessons(updatedVault);
    void deleteCustomLessonFromFirestore(id).catch(() => {});
    setConfirmDeleteId(null);
    setFeedback('Aula excluída permanentemente do catálogo.');
    await Promise.allSettled([loadAll(), refreshCustomLessons()]);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings', {
      method: 'PATCH',
      body: settingsForm,
    });
    setFeedback('Configurações pedagógicas e operacionais atualizadas com sucesso!');
    await Promise.all([loadAll(), refreshDashboard()]);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (pwdForm.newPassword.length < 6) {
      setPwdFeedback({ type: 'err', text: 'A nova senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdFeedback({ type: 'err', text: 'A confirmação da nova senha não confere.' });
      return;
    }
    setPwdBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/change-password', {
        method: 'POST',
        body: {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        },
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdFeedback({ type: 'ok', text: res.message || 'Senha alterada com sucesso!' });
    } catch (err) {
      setPwdFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível alterar a senha.',
      });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => null);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreateMpPlan = async () => {
    setMpBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ ok: boolean; planId: string }>('/api/admin/mercadopago/create-plan', {
        method: 'POST',
      });
      setFeedback(`Plano mensal R$ 29,90 criado e vinculado no Mercado Pago (ID: ${res.planId}).`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao criar plano no Mercado Pago.');
    } finally {
      setMpBusy(false);
    }
  };

  const handleTestMpCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpBusy(true);
    setMpTestResult(null);
    try {
      const res = await apiRequest<{
        ok: boolean;
        checkoutUrl: string;
        preapprovalId: string;
        paymentMode?: string;
        env: string;
      }>('/api/admin/mercadopago/test-checkout', {
        method: 'POST',
        body: { payerEmail: mpTestEmail.trim(), paymentMode: mpTestMode },
      });
      setMpTestResult(res);
    } catch (err) {
      setMpTestResult({
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao testar checkout do Mercado Pago.',
      });
    } finally {
      setMpBusy(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'content', label: 'Criador de Aulas & Massa', icon: BookOpen },
    { id: 'payments', label: 'Pagamentos (Mercado Pago)', icon: CreditCard },
    { id: 'students', label: 'Estudantes', icon: Users },
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Senha & Configurações', icon: Settings },
  ];

  return (
    <AppLayout
      title="Painel do Criador (Admin)"
      subtitle="Crie aulas unitárias ou em massa com preview ao vivo, verifique pagamentos Mercado Pago e gerencie sua senha"
    >
      <div className="space-y-6">
        {/* Top Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    tab === t.id
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/40'
                      : 'bg-[#131645] border border-indigo-400/25 text-indigo-200 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (() => {
          const isAuthExpired =
            feedback.toLowerCase().includes('token expirado') ||
            feedback.toLowerCase().includes('sessão não autenticada') ||
            feedback.toLowerCase().includes('faça login');
          return (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-2 border ${
                isAuthExpired
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
              }`}
            >
              <span>{feedback}</span>
              <div className="flex items-center gap-3">
                {isAuthExpired && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/admin-login');
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
                  >
                    Fazer login novamente
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="text-indigo-200 hover:text-white text-xs font-bold cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          );
        })()}

        {/* LIVE LESSON PREVIEW MODAL (EXACT STUDENT FORMAT) */}
        {previewFullLesson && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-3 sm:p-6">
            <div className="max-w-6xl mx-auto">
              <LessonPlayer
                previewLesson={previewFullLesson}
                isPreviewMode
                onClosePreview={() => setPreviewFullLesson(null)}
              />
            </div>
          </div>
        )}

        {/* TAB: CREATOR STUDIO (SINGLE + BULK + MANAGE) */}
        {tab === 'content' && (
          <div className="space-y-5">
            {/* Sub-Tabs + Cloud Backup Sync */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 bg-[#131645] border border-indigo-400/25 p-1.5 rounded-2xl w-fit">
                <button
                  type="button"
                  onClick={() => setContentSubTab('single')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    contentSubTab === 'single' ? 'bg-violet-600 text-white' : 'text-indigo-300 hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{singleForm.id ? 'Editando Aula' : 'Criar Aula (Tudo Opcional)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentSubTab('bulk')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    contentSubTab === 'bulk' ? 'bg-amber-400 text-[#140D33]' : 'text-indigo-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Criação em Massa (Ilimitada)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentSubTab('manage')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    contentSubTab === 'manage' ? 'bg-cyan-600 text-white' : 'text-indigo-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Aulas Criadas ({customLessons.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentSubTab('modules')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    contentSubTab === 'modules' ? 'bg-emerald-500 text-[#052116]' : 'text-indigo-300 hover:text-white'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                  <span>Ordem dos Módulos</span>
                </button>
              </div>

              <button
                type="button"
                disabled={cloudSyncing}
                onClick={handleConnectAndSyncCloud}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                  isCloudAdminConnected
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                    : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/45 text-amber-200'
                }`}
              >
                <Cloud className="w-4 h-4" />
                <span>
                  {cloudSyncing
                    ? 'Sincronizando na nuvem...'
                    : isCloudAdminConnected
                      ? 'Backup na Nuvem Ativo (Sincronizar)'
                      : 'Ativar Backup na Nuvem (Google)'}
                </span>
              </button>
            </div>

            {/* SUB-TAB 1: SINGLE LESSON CREATOR — 8 MODULAR REORDERABLE/HIDEABLE BLOCKS */}
            {contentSubTab === 'single' && (
              <form
                onSubmit={handleSaveSingleLesson}
                className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-6 shadow-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      {singleForm.id
                        ? 'Editar Aula Existente (Blocos Modulares)'
                        : 'Criar Nova Aula — Blocos Separados, Reordenáveis e Tudo Opcional'}
                    </h2>
                    <p className="text-xs text-indigo-300 mt-0.5">
                      Edite cada bloco individualmente (Reading, Listening, Speaking, Writing, Grammar, Vocabulary,
                      Exercises e Video). Mova a ordem ↑ ↓, oculte ou limpe os blocos que não quiser exibir para o aluno.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewSeed(buildPreviewSeed(singleForm))}
                      className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pré-visualizar Aula (Modelo Aluno)</span>
                    </button>
                    {singleForm.id && (
                      <button
                        type="button"
                        onClick={() => setSingleForm(EMPTY_SINGLE_FORM)}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
                      >
                        Cancelar Edição
                      </button>
                    )}
                  </div>
                </div>

                {/* Routing & Placement */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Categoria de Destino</label>
                    <select
                      value={singleForm.category}
                      onChange={(e) => setSingleForm((p) => ({ ...p, category: e.target.value as CourseCategory }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="main_journey">Jornada CEFR (A1–C2)</option>
                      <option value="business">Business English</option>
                      <option value="biblical">Biblical English</option>
                      <option value="kids">Kids English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Nível CEFR</label>
                    <select
                      value={singleForm.cefr}
                      onChange={(e) => setSingleForm((p) => ({ ...p, cefr: e.target.value as CEFRLevel }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Módulo / Unit #</label>
                    <input
                      type="number"
                      min={1}
                      value={singleForm.moduleNumber}
                      onChange={(e) => setSingleForm((p) => ({ ...p, moduleNumber: Number(e.target.value) || 1 }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Número da Aula</label>
                    <input
                      type="number"
                      min={1}
                      value={singleForm.lessonNumber}
                      onChange={(e) => setSingleForm((p) => ({ ...p, lessonNumber: Number(e.target.value) || 1 }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Title & Theme */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Título da Aula (opcional)</label>
                    <input
                      type="text"
                      value={singleForm.title}
                      onChange={(e) => setSingleForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Ex: Talking about your daily routine"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Tema / Unidade (opcional)</label>
                    <input
                      type="text"
                      value={singleForm.theme}
                      onChange={(e) => setSingleForm((p) => ({ ...p, theme: e.target.value }))}
                      placeholder="Ex: Daily Routine"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Modular Blocks Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-400/20">
                  <div>
                    <h3 className="font-display font-bold text-sm text-white">
                      Blocos Separados da Aula ({singleForm.sectionOrder.length - singleForm.hiddenSections.length}/
                      {singleForm.sectionOrder.length} visíveis para o aluno)
                    </h3>
                    <p className="text-[11px] text-indigo-300">
                      Use as setas ↑ ↓ para mover qualquer bloco de posição, ou clique em Ocultar / Excluir conteúdo.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBlocks({
                          video: true,
                          reading: true,
                          listening: true,
                          speaking: true,
                          writing: true,
                          grammar: true,
                          vocabulary: true,
                          exercises: true,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1036] hover:bg-[#1B2060] border border-indigo-400/25 text-indigo-200 font-semibold cursor-pointer"
                    >
                      Expandir Todos
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBlocks({
                          video: false,
                          reading: false,
                          listening: false,
                          speaking: false,
                          writing: false,
                          grammar: false,
                          vocabulary: false,
                          exercises: false,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D1036] hover:bg-[#1B2060] border border-indigo-400/25 text-indigo-200 font-semibold cursor-pointer"
                    >
                      Recolher Todos
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSingleForm((p) => ({
                          ...p,
                          sectionOrder: [...DEFAULT_LESSON_SECTION_ORDER],
                          hiddenSections: [],
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar Ordem & Visibilidade
                    </button>
                  </div>
                </div>

                {/* 4-STAGE PEDAGOGICAL COMPLETENESS TRACKER + 1-CLICK AUTO-FILL */}
                {(() => {
                  const hasActivation = Boolean(
                    singleForm.title.trim() &&
                      (singleForm.objectivesText.trim() || singleForm.youtubeUrl.trim() || singleForm.htmlContent.trim())
                  );
                  const hasPresentation = Boolean(
                    singleForm.readingText.trim() ||
                      singleForm.listeningDialogue.trim() ||
                      singleForm.grammarTopic.trim() ||
                      singleForm.vocabText.trim()
                  );
                  const hasActivities = Boolean(singleForm.exercisesText.trim() || singleForm.vocabText.trim());
                  const hasProduction = Boolean(
                    (singleForm.speakingPhrasesText.trim() || singleForm.speakingPartnerLineEn.trim()) &&
                      singleForm.writingPromptPt.trim()
                  );
                  const stages = [
                    { label: '01. Ativação', ok: hasActivation, hint: 'Título, vídeo/texto e objetivos' },
                    { label: '02. Apresentação', ok: hasPresentation, hint: 'Reading, Listening, Grammar & Vocab' },
                    { label: '03. Atividades', ok: hasActivities, hint: 'Arena 5 atividades + Quiz' },
                    { label: '04. Produção', ok: hasProduction, hint: 'Speaking Role-Play + Writing' },
                  ];
                  const readyCount = stages.filter((s) => s.ok).length;

                  return (
                    <div className="rounded-2xl bg-gradient-to-r from-violet-950/80 via-[#15184F] to-indigo-950/80 border border-violet-400/35 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-extrabold uppercase tracking-wide text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Ciclo Pedagógico da Aula ({readyCount}/4 etapas completas)</span>
                          </div>
                          <p className="text-[11px] text-indigo-200/85 mt-0.5">
                            Toda aula salva já ganha automaticamente Ativação, Montar Frases, Ligar Pares, Lacunas e Ditado. Use o botão ao lado para preencher blocos vazios em 1 clique.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAutoFillPedagogicalBlocks}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-[#140D33] font-display font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Auto-Preencher Atividades & Produção
                        </button>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                        {stages.map((st) => (
                          <div
                            key={st.label}
                            className={`rounded-xl border px-3 py-2 text-xs ${
                              st.ok
                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                                : 'bg-[#0D1036]/80 border-indigo-400/20 text-indigo-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 font-bold">
                              <span>{st.label}</span>
                              {st.ok ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <span className="text-[10px] text-amber-300 font-mono">Faltando</span>
                              )}
                            </div>
                            <div className="text-[10px] opacity-75 mt-0.5 truncate">{st.hint}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* 8 SEPARATE, MOVABLE, HIDEABLE, EDITABLE BLOCKS */}
                <div className="space-y-3">
                  {singleForm.sectionOrder.map((blockKey, index) => {
                    const meta = SECTION_BLOCKS_META[blockKey];
                    const Icon = meta.icon;
                    const isHidden = singleForm.hiddenSections.includes(blockKey);
                    const isExpanded = expandedBlocks[blockKey];
                    const blockClips = singleForm.ttsAudios.filter((c) => c.section === blockKey);
                    const blockHtmlValue = singleForm.sectionHtml[blockKey] || '';
                    const parsedBlockRich = extractBlockLinksFromHtml(blockHtmlValue);
                    const blockHasText = parsedBlockRich.bodyHtml.trim().length > 0;
                    const blockLinksCount = parsedBlockRich.links.length;

                    const suggestedBlockText = (() => {
                      if (blockKey === 'reading') return singleForm.readingText.trim();
                      if (blockKey === 'listening') return (singleForm.listeningDialogue || singleForm.transcription).trim();
                      if (blockKey === 'speaking') {
                        const firstPhrase = singleForm.speakingPhrasesText
                          .split(/\r?\n/)
                          .map((l) => l.split('|')[0]?.trim())
                          .filter(Boolean)
                          .join(' ');
                        return firstPhrase || singleForm.speakingPartnerLineEn.trim();
                      }
                      if (blockKey === 'writing') return singleForm.writingModelAnswer.trim();
                      if (blockKey === 'grammar') return singleForm.grammarFormula.trim();
                      if (blockKey === 'vocabulary') {
                        return singleForm.vocabText
                          .split(/\r?\n/)
                          .map((l) => {
                            const parts = l.split('|').map((s) => s.trim());
                            return parts[4] || parts[0] || '';
                          })
                          .filter(Boolean)
                          .slice(0, 5)
                          .join('. ');
                      }
                      if (blockKey === 'video') return singleForm.title.trim();
                      return '';
                    })();

                    return (
                      <div
                        key={blockKey}
                        className={`rounded-2xl border transition-all ${
                          isHidden
                            ? 'bg-[#0B0E2E]/65 border-slate-700/60 opacity-70'
                            : 'bg-[#0D1036] border-indigo-400/30 shadow-md'
                        }`}
                      >
                        {/* Block Header with Move ↑ ↓, Hide/Show, Clear/Delete, Expand/Collapse */}
                        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBlocks((prev) => ({ ...prev, [blockKey]: !prev[blockKey] }))
                            }
                            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <span className="font-mono text-[11px] font-bold text-indigo-300 w-6">#{index + 1}</span>
                            <span
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.accent}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display font-bold text-sm text-white">{meta.title}</span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    isHidden
                                      ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                                  }`}
                                >
                                  {isHidden ? 'Oculto' : 'Visível'}
                                </span>
                                {blockClips.length > 0 && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">
                                    TTS ({blockClips.length})
                                  </span>
                                )}
                                {blockHasText && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/35">
                                    Texto / HTML
                                  </span>
                                )}
                                {blockLinksCount > 0 && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                                    Links ({blockLinksCount})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-indigo-300/85 truncate">{meta.subtitle}</div>
                            </div>
                          </button>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveSectionBlock(blockKey, -1)}
                              title="Mover bloco para cima"
                              className="p-1.5 rounded-lg bg-[#181D56] hover:bg-violet-600 disabled:opacity-35 text-indigo-100 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === singleForm.sectionOrder.length - 1}
                              onClick={() => moveSectionBlock(blockKey, 1)}
                              title="Mover bloco para baixo"
                              className="p-1.5 rounded-lg bg-[#181D56] hover:bg-violet-600 disabled:opacity-35 text-indigo-100 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleHideSectionBlock(blockKey)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                isHidden
                                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200'
                                  : 'bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                              }`}
                            >
                              {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              <span>{isHidden ? 'Mostrar' : 'Ocultar'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => clearAndHideSectionBlock(blockKey)}
                              title="Limpar conteúdo e ocultar bloco"
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Limpar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedBlocks((prev) => ({ ...prev, [blockKey]: !prev[blockKey] }))
                              }
                              className="p-1.5 rounded-lg bg-[#181D56] hover:bg-[#242B78] text-indigo-200 cursor-pointer"
                              title={isExpanded ? 'Recolher' : 'Expandir'}
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Block Body */}
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 border-t border-indigo-400/15 space-y-3">
                            {blockKey === 'video' && (
                              <>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                                      <Youtube className="w-3.5 h-3.5 text-rose-400" />
                                      Link do YouTube (opcional)
                                    </label>
                                    <input
                                      type="url"
                                      value={singleForm.youtubeUrl}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
                                      placeholder="https://www.youtube.com/watch?v=..."
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                    {(() => {
                                      const searchMat = parseMaterialsLines(singleForm.materialsText).find((m) =>
                                        isYouTubeSearchUrl(m.url)
                                      );
                                      if (!searchMat || singleForm.youtubeUrl.trim()) return null;
                                      return (
                                        <a
                                          href={searchMat.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 hover:text-amber-200"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          Abrir busca sugerida no YouTube para escolher o vídeo
                                        </a>
                                      );
                                    })()}
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                                      <Video className="w-3.5 h-3.5 text-sky-400" />
                                      Link de Vídeo MP4/WebM (opcional)
                                    </label>
                                    <input
                                      type="url"
                                      value={singleForm.videoUrl}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, videoUrl: e.target.value }))}
                                      placeholder="https://.../aula.mp4"
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                                      <Link2 className="w-3.5 h-3.5 text-violet-300" />
                                      Link de Áudio MP3 (opcional)
                                    </label>
                                    <input
                                      type="url"
                                      value={singleForm.audioUrl}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, audioUrl: e.target.value }))}
                                      placeholder="https://.../audio.mp3"
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-3">
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                      <label className="text-[11px] font-semibold text-indigo-200 flex items-center gap-1.5">
                                        <Code2 className="w-3.5 h-3.5 text-amber-300" />
                                        Texto Formatado / HTML Geral da Aula (cores, negrito, forte, colar texto e TTS)
                                      </label>
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setGeneralHtmlMode('visual')}
                                          className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                            generalHtmlMode === 'visual'
                                              ? 'bg-fuchsia-500/25 border-fuchsia-400/50 text-fuchsia-100'
                                              : 'bg-[#080A26] border-indigo-400/25 text-indigo-300'
                                          }`}
                                        >
                                          Editor Visual
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setGeneralHtmlMode('html')}
                                          className={`px-2.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                            generalHtmlMode === 'html'
                                              ? 'bg-amber-500/25 border-amber-400/50 text-amber-100'
                                              : 'bg-[#080A26] border-indigo-400/25 text-indigo-300'
                                          }`}
                                        >
                                          Código HTML
                                        </button>
                                        {generalHtmlMode === 'html' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setSingleForm((p) => ({
                                                ...p,
                                                htmlContent: `${p.htmlContent}${p.htmlContent.trim() ? '\n' : ''}<p>[tts text="Hello! Welcome to this English lesson." accent="en-US" label="Ouvir em Inglês (US)"]</p>`,
                                              }))
                                            }
                                            className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 text-[10px] font-bold text-cyan-200 cursor-pointer"
                                          >
                                            + Botão TTS
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    {generalHtmlMode === 'visual' ? (
                                      <RichTextVisualEditor
                                        value={singleForm.htmlContent}
                                        onChange={(nextHtml) =>
                                          setSingleForm((p) => ({ ...p, htmlContent: nextHtml }))
                                        }
                                        suggestedEnglishSample={singleForm.title}
                                        minHeightClass="min-h-[140px]"
                                        placeholder="Cole aqui o texto geral da aula ou formate com negrito, FORTE, cores, marca-texto, listas, caixas de dica e links..."
                                      />
                                    ) : (
                                      <textarea
                                        rows={5}
                                        value={singleForm.htmlContent}
                                        onChange={(e) => setSingleForm((p) => ({ ...p, htmlContent: e.target.value }))}
                                        placeholder='<h3>Resumo Visual</h3><p>Tabelas, listas e botões TTS: [tts text="Good morning!" accent="en-US" label="Ouvir"]</p>'
                                        className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-cyan-200"
                                      />
                                    )}
                                  </div>
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                        Objetivos da Aula (1 por linha)
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={singleForm.objectivesText}
                                        onChange={(e) => setSingleForm((p) => ({ ...p, objectivesText: e.target.value }))}
                                        placeholder="Dominar o vocabulário essencial&#10;Praticar conversação natural"
                                        className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                        Materiais Extras (Nome | https://link)
                                      </label>
                                      <textarea
                                        rows={2}
                                        value={singleForm.materialsText}
                                        onChange={(e) => setSingleForm((p) => ({ ...p, materialsText: e.target.value }))}
                                        placeholder="Apostila PDF | https://exemplo.com/guia.pdf"
                                        className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </>
                            )}

                            {blockKey === 'reading' && (
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Título do Texto de Leitura (opcional)
                                  </label>
                                  <input
                                    type="text"
                                    value={singleForm.readingHeadline}
                                    onChange={(e) => setSingleForm((p) => ({ ...p, readingHeadline: e.target.value }))}
                                    placeholder="Ex: A Morning in London"
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Texto em Inglês (Reading Passage)
                                    </label>
                                    <textarea
                                      rows={4}
                                      value={singleForm.readingText}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, readingText: e.target.value }))}
                                      placeholder="Cole ou escreva o texto em inglês para leitura e compreensão..."
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Tradução em Português (opcional)
                                    </label>
                                    <textarea
                                      rows={4}
                                      value={singleForm.readingPt}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, readingPt: e.target.value }))}
                                      placeholder="Tradução correspondente para consulta do aluno..."
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            {blockKey === 'listening' && (
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Link do Áudio MP3 / Podcast (opcional — se vazio, o player usa narração nativa EN-US)
                                  </label>
                                  <input
                                    type="url"
                                    value={singleForm.audioUrl}
                                    onChange={(e) => setSingleForm((p) => ({ ...p, audioUrl: e.target.value }))}
                                    placeholder="https://.../listening-dialog.mp3"
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Diálogo / Transcrição do Listening (em inglês)
                                  </label>
                                  <textarea
                                    rows={4}
                                    value={singleForm.listeningDialogue || singleForm.transcription}
                                    onChange={(e) =>
                                      setSingleForm((p) => ({
                                        ...p,
                                        listeningDialogue: e.target.value,
                                        transcription: e.target.value,
                                      }))
                                    }
                                    placeholder="Host: Good morning! How are you today?&#10;Guest: I am great, thank you!"
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                              </div>
                            )}

                            {blockKey === 'speaking' && (
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Frases para Prática de Conversação (1 por linha: Frase em Inglês | Tradução PT | Dica de Pronúncia)
                                  </label>
                                  <textarea
                                    rows={4}
                                    value={singleForm.speakingPhrasesText}
                                    onChange={(e) =>
                                      setSingleForm((p) => ({ ...p, speakingPhrasesText: e.target.value }))
                                    }
                                    placeholder="I would like a coffee, please. | Eu gostaria de um café, por favor. | Pronuncie 'would' sem o L.&#10;Can I pay by card? | Posso pagar com cartão? | Suba a entonação no final."
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-emerald-100"
                                  />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Cenário do Diálogo (PT)
                                    </label>
                                    <input
                                      type="text"
                                      value={singleForm.speakingScenarioPt}
                                      onChange={(e) =>
                                        setSingleForm((p) => ({ ...p, speakingScenarioPt: e.target.value }))
                                      }
                                      placeholder="Você está em uma cafeteria em Londres..."
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Fala do Parceiro (EN)
                                    </label>
                                    <input
                                      type="text"
                                      value={singleForm.speakingPartnerLineEn}
                                      onChange={(e) =>
                                        setSingleForm((p) => ({ ...p, speakingPartnerLineEn: e.target.value }))
                                      }
                                      placeholder="Hi! What can I get for you today?"
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Resposta Sugerida (EN)
                                    </label>
                                    <input
                                      type="text"
                                      value={singleForm.speakingSuggestedResponseEn}
                                      onChange={(e) =>
                                        setSingleForm((p) => ({ ...p, speakingSuggestedResponseEn: e.target.value }))
                                      }
                                      placeholder="I would like a medium cappuccino, please."
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                            {blockKey === 'writing' && (
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Proposta de Produção de Texto (em português)
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={singleForm.writingPromptPt}
                                    onChange={(e) => setSingleForm((p) => ({ ...p, writingPromptPt: e.target.value }))}
                                    placeholder="Ex: Escreva um parágrafo de 5 linhas descrevendo sua rotina matinal em inglês..."
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Modelo de Resposta em Inglês (opcional)
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={singleForm.writingModelAnswer}
                                    onChange={(e) =>
                                      setSingleForm((p) => ({ ...p, writingModelAnswer: e.target.value }))
                                    }
                                    placeholder="Ex: Every morning I wake up at 7 AM, make coffee, and study English for 20 minutes..."
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                              </div>
                            )}

                            {blockKey === 'grammar' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Tópico Gramatical
                                    </label>
                                    <input
                                      type="text"
                                      value={singleForm.grammarTopic}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, grammarTopic: e.target.value }))}
                                      placeholder="Ex: Present Simple & Frequency Adverbs"
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                      Fórmula / Estrutura
                                    </label>
                                    <input
                                      type="text"
                                      value={singleForm.grammarFormula}
                                      onChange={(e) => setSingleForm((p) => ({ ...p, grammarFormula: e.target.value }))}
                                      placeholder="Ex: Subject + always/usually + verb (+ s/es)"
                                      className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                    Explicação Clara em Português
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={singleForm.grammarNotePt}
                                    onChange={(e) => setSingleForm((p) => ({ ...p, grammarNotePt: e.target.value }))}
                                    placeholder="Explique quando usar esta estrutura, exceções e dicas práticas..."
                                    className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                                  />
                                </div>
                              </div>
                            )}

                            {blockKey === 'vocabulary' && (
                              <div>
                                <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                  Vocabulário e Expressões (1 por linha: palavra | tradução | IPA | classe | frase exemplo EN)
                                </label>
                                <textarea
                                  rows={5}
                                  value={singleForm.vocabText}
                                  onChange={(e) => setSingleForm((p) => ({ ...p, vocabText: e.target.value }))}
                                  placeholder="beverage | bebida | /ˈbev.ər.ɪdʒ/ | noun | Would you like a hot beverage?&#10;receipt | recibo | /rɪˈsiːt/ | noun | Here is your receipt.&#10;to go | para viagem | /tuː ɡoʊ/ | expression | I will take my coffee to go."
                                  className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-indigo-100"
                                />
                              </div>
                            )}

                            {blockKey === 'exercises' && (
                              <div>
                                <label className="block text-[11px] font-semibold text-indigo-200 mb-1">
                                  Atividades / Quiz Personalizado (1 por linha: Pergunta | Opção A ; Opção B ; Opção C ; Opção D | Resposta Correta | Explicação PT)
                                </label>
                                <textarea
                                  rows={5}
                                  value={singleForm.exercisesText}
                                  onChange={(e) => setSingleForm((p) => ({ ...p, exercisesText: e.target.value }))}
                                  placeholder="Qual frase está mais educada em inglês? | I want coffee ; I would like a coffee, please ; Give me coffee | I would like a coffee, please | 'Would like' é a forma polida padrão."
                                  className="w-full px-3 py-2 rounded-xl bg-[#080A26] border border-indigo-400/30 font-mono text-xs text-rose-100"
                                />
                              </div>
                            )}

                            {/* UNIVERSAL PER-BLOCK HTML + UNLIMITED NATIVE ENGLISH TTS AUDIO STUDIO */}
                            <AdminBlockHtmlTtsStudio
                              blockKey={blockKey}
                              blockTitle={meta.title}
                              blockHtml={blockHtmlValue}
                              clips={blockClips}
                              suggestedText={suggestedBlockText}
                              onChangeHtml={(nextHtml) =>
                                setSingleForm((p) => {
                                  const nextMap = { ...p.sectionHtml };
                                  if (nextHtml.trim()) {
                                    nextMap[blockKey] = nextHtml;
                                  } else {
                                    delete nextMap[blockKey];
                                  }
                                  return { ...p, sectionHtml: nextMap };
                                })
                              }
                              onChangeClips={(nextBlockClips) =>
                                setSingleForm((p) => ({
                                  ...p,
                                  ttsAudios: [
                                    ...p.ttsAudios.filter((c) => c.section !== blockKey),
                                    ...nextBlockClips,
                                  ],
                                }))
                              }
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Publish & Free Preview Switches */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-indigo-400/20">
                  <div className="flex flex-wrap items-center gap-5 text-xs text-indigo-100">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={singleForm.isPublished}
                        onChange={(e) => setSingleForm((p) => ({ ...p, isPublished: e.target.checked }))}
                      />
                      <span>Publicada no catálogo</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={singleForm.isFreePreview}
                        onChange={(e) => setSingleForm((p) => ({ ...p, isFreePreview: e.target.checked }))}
                      />
                      <span>Liberar como aula grátis (sem assinatura)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSingle}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shadow-lg shadow-violet-900/40"
                  >
                    {savingSingle
                      ? 'Salvando...'
                      : singleForm.id
                        ? 'Salvar Alterações da Aula'
                        : 'Salvar e Publicar Aula'}
                  </button>
                </div>
              </form>
            )}

            {/* SUB-TAB 2: MASS / BULK CREATION STUDIO + PERFECT AI PROMPT + FILE UPLOAD */}
            {contentSubTab === 'bulk' && (
              <div className="rounded-3xl bg-[#131645] border border-amber-400/35 p-6 space-y-5 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      Modo Criação em Massa — Prompt Perfeito, Arquivo & Direcionamento Automático
                    </h2>
                    <p className="text-xs text-indigo-200/85 mt-1 max-w-3xl">
                      Crie quantas aulas quiser de uma só vez usando blocos completos com todas as 8 seções (Reading,
                      Listening, Speaking, Writing, Grammar, Vocabulary, Exercises e Video), arquivo JSON/TXT/HTML ou
                      listas rápidas. Use <code className="text-amber-300">[A2 | Business]</code> ou{' '}
                      <code className="text-amber-300">[B1]</code> para direcionar automaticamente cada aula.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPromptHelper((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{showPromptHelper ? 'Ocultar Prompt Perfeito' : 'Ver Prompt Perfeito'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkRawText(BULK_EXAMPLES[bulkMode])}
                      className="px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer"
                    >
                      Inserir Exemplo Deste Modo
                    </button>
                  </div>
                </div>

                {/* PERFECT PROMPT TEMPLATE & DOWNLOADABLE FILE MODELS */}
                {showPromptHelper && (
                  <div className="rounded-2xl bg-[#0D1036] border border-cyan-400/35 p-4 sm:p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                          <FileCode2 className="w-4 h-4 text-cyan-300" />
                          Modelo &ldquo;Prompt Perfeito&rdquo; para Gerar Aulas em Massa (ChatGPT / Gemini)
                        </div>
                        <p className="text-[11px] text-indigo-300 mt-0.5">
                          Copie o prompt abaixo, cole na sua IA favorita substituindo apenas seus temas, e cole o
                          resultado aqui (ou importe o arquivo gerado).
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => downloadTextFile('modelo-aulas-blocos.txt', BULK_SAMPLE_TXT)}
                          className="px-3 py-1.5 rounded-lg bg-[#191F5A] hover:bg-[#242C7A] border border-indigo-400/30 text-indigo-100 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-300" />
                          Baixar Modelo .TXT
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile('modelo-aulas.json', BULK_SAMPLE_JSON, 'application/json;charset=utf-8')
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#191F5A] hover:bg-[#242C7A] border border-indigo-400/30 text-indigo-100 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-cyan-300" />
                          Baixar Modelo .JSON
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'blocks', label: 'Blocos Completos (---) — 8 Seções' },
                            { id: 'json', label: 'Arquivo JSON Estruturado' },
                            { id: 'topics', label: 'Lista Rápida / Links' },
                          ] as Array<{ id: PromptTemplateKey; label: string }>
                        ).map((pt) => (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => setPromptTab(pt.id)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              promptTab === pt.id
                                ? 'bg-cyan-500 text-[#051B24]'
                                : 'bg-[#161B52] text-indigo-200 hover:text-white'
                            }`}
                          >
                            {pt.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyText(`prompt-${promptTab}`, BULK_PROMPT_TEMPLATES[promptTab])}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        {copiedKey === `prompt-${promptTab}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedKey === `prompt-${promptTab}` ? 'Prompt Copiado!' : 'Copiar Prompt Perfeito'}
                        </span>
                      </button>
                    </div>

                    <pre className="max-h-48 overflow-y-auto rounded-xl bg-[#070922] border border-indigo-400/20 p-3.5 text-[11px] font-mono text-indigo-100 whitespace-pre-wrap leading-relaxed">
                      {BULK_PROMPT_TEMPLATES[promptTab]}
                    </pre>
                  </div>
                )}

                {/* 6 Bulk Mode Selector Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {(
                    [
                      { id: 'complete', label: 'Completo (Blocos ---)' },
                      { id: 'json', label: 'JSON Estruturado' },
                      { id: 'topics', label: 'Somente Tópicos' },
                      { id: 'youtube', label: 'Links YouTube' },
                      { id: 'links', label: 'Links Áudio/Vídeo' },
                      { id: 'html', label: 'HTML em Massa' },
                    ] as Array<{ id: BulkCreateMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBulkMode(m.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        bulkMode === m.id
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-[#140D33] border-amber-300 shadow'
                          : 'bg-[#0D1036] border-indigo-400/25 text-indigo-200 hover:border-violet-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* File Import Bar */}
                <div className="rounded-2xl bg-[#0D1036] border border-dashed border-violet-400/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-indigo-200">
                    <div className="font-bold text-white flex items-center gap-2">
                      <Upload className="w-4 h-4 text-violet-300" />
                      Importar Arquivo Pronto (.txt, .md, .json, .html)
                    </div>
                    <p className="text-[11px] text-indigo-300 mt-0.5">
                      {uploadedFileName
                        ? `Arquivo carregado: ${uploadedFileName}`
                        : 'Selecione um arquivo do seu computador para preencher e validar todas as aulas automaticamente.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={bulkFileInputRef}
                      type="file"
                      accept=".txt,.md,.json,.html,.htm,.csv"
                      onChange={handleBulkFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => bulkFileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Selecionar Arquivo</span>
                    </button>
                  </div>
                </div>

                {/* Default Target Destination */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Categoria Padrão</label>
                    <select
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value as CourseCategory)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="main_journey">Jornada CEFR (A1–C2)</option>
                      <option value="business">Business English</option>
                      <option value="biblical">Biblical English</option>
                      <option value="kids">Kids English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Nível CEFR Padrão</label>
                    <select
                      value={bulkCefr}
                      onChange={(e) => setBulkCefr(e.target.value as CEFRLevel)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Módulo Inicial</label>
                    <input
                      type="number"
                      min={1}
                      value={bulkModule}
                      onChange={(e) => setBulkModule(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Aula Inicial #</label>
                    <input
                      type="number"
                      min={1}
                      value={bulkStartNumber}
                      onChange={(e) => setBulkStartNumber(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Input Textarea */}
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1.5">
                    Cole aqui seus blocos completos, JSON, tópicos, links ou HTML (ou use o botão Selecionar Arquivo acima):
                  </label>
                  <textarea
                    rows={10}
                    value={bulkRawText}
                    onChange={(e) => setBulkRawText(e.target.value)}
                    placeholder={BULK_EXAMPLES[bulkMode]}
                    className="w-full px-4 py-3 rounded-2xl bg-[#0D1036] border border-indigo-400/30 focus:border-amber-400 focus:outline-none font-mono text-xs text-indigo-100 leading-relaxed"
                  />
                </div>

                {/* Live Parsed Routing Preview Table */}
                {parsedBulkItems.length > 0 && (
                  <div className="rounded-2xl bg-[#0D1036] border border-cyan-400/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-cyan-300">
                        Prévia de Redirecionamento Automático: {parsedBulkItems.length} aula(s) prontas para registro
                      </div>
                      <div className="flex items-center gap-4 text-xs text-indigo-200">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bulkPublished}
                            onChange={(e) => setBulkPublished(e.target.checked)}
                          />
                          Publicar todas agora
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bulkFreePreview}
                            onChange={(e) => setBulkFreePreview(e.target.checked)}
                          />
                          Marcar como grátis
                        </label>
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-indigo-400/15">
                      {parsedBulkItems.map((item, idx) => (
                        <div
                          key={`${item.title}-${idx}`}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 font-mono font-bold">
                              {item.cefr}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-semibold">
                              {CATEGORY_LABELS[item.category]}
                            </span>
                            <span className="text-white font-semibold truncate">{item.title}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {item.youtubeUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[10px] font-bold">
                                YouTube
                              </span>
                            )}
                            {item.videoUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 text-[10px] font-bold">
                                Vídeo
                              </span>
                            )}
                            {item.audioUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 text-[10px] font-bold">
                                Áudio
                              </span>
                            )}
                            {item.focusVocab && item.focusVocab.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 text-[10px] font-bold">
                                Vocab ({item.focusVocab.length})
                              </span>
                            )}
                            {item.customSpeaking?.phrases?.length ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 text-[10px] font-bold">
                                Speaking
                              </span>
                            ) : null}
                            {item.customQuiz && item.customQuiz.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200 text-[10px] font-bold">
                                Quiz ({item.customQuiz.length})
                              </span>
                            )}
                            {(item.htmlContent || (item.sectionHtml && Object.keys(item.sectionHtml).length > 0)) && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold">
                                HTML
                              </span>
                            )}
                            {item.ttsAudios && item.ttsAudios.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">
                                TTS ({item.ttsAudios.length})
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handlePreviewSeed({
                                  ...item,
                                  id: `bulk-preview-${idx}`,
                                  moduleId: `${item.levelId}-m${item.moduleNumber}`,
                                  theme: item.theme || item.title,
                                  grammarTopic: item.grammarTopic || 'Prática Guiada',
                                  grammarFormula: item.grammarFormula || 'Subject + Verb',
                                  grammarNotePt: item.grammarNotePt || 'Conteúdo criado em massa.',
                                  readingHeadline: item.readingHeadline || item.title,
                                  readingText: item.readingText || item.transcription || item.title,
                                  readingPt: item.readingPt || item.title,
                                  listeningDialogue: item.listeningDialogue || item.transcription || item.title,
                                  writingPromptPt: item.writingPromptPt || 'Pratique escrevendo em inglês.',
                                  focusVocab:
                                    item.focusVocab && item.focusVocab.length > 0
                                      ? item.focusVocab
                                      : [['practice', 'prática', '/ˈpræk.tɪs/', 'noun', 'Daily practice works.']],
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#1A1F5B] hover:bg-cyan-600 text-cyan-200 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Preview
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={savingBulk || parsedBulkItems.length === 0}
                    onClick={handleBulkRegister}
                    className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-50 text-[#140D33] font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {savingBulk
                        ? 'Registrando no banco...'
                        : `Registrar ${parsedBulkItems.length} Aula(s) em Massa`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: MANAGE CREATED LESSONS — DIVIDED BY CATEGORY + FULL LIFECYCLE ACTIONS */}
            {contentSubTab === 'manage' && (
              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      Aulas Criadas pelo Admin — Divididas por Categoria ({filteredManagedLessons.length})
                    </h2>
                    <p className="text-xs text-indigo-300">
                      Edite blocos, publique, oculte ou exclua qualquer aula. As alterações refletem imediatamente
                      para os alunos.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-indigo-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={manageQuery}
                        onChange={(e) => setManageQuery(e.target.value)}
                        placeholder="Buscar aula..."
                        className="pl-8 pr-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white w-44"
                      />
                    </div>
                    <select
                      value={manageFilterCefr}
                      onChange={(e) => setManageFilterCefr(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="all">Todos Níveis</option>
                      {['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={manageFilterStatus}
                      onChange={(e) => setManageFilterStatus(e.target.value as 'all' | 'published' | 'hidden')}
                      className="px-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="all">Todos Status</option>
                      <option value="published">Publicadas</option>
                      <option value="hidden">Ocultas</option>
                    </select>
                  </div>
                </div>

                {/* Category Division Tabs with Counts */}
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'Todas Categorias' },
                      { id: 'main_journey', label: CATEGORY_LABELS.main_journey },
                      { id: 'business', label: CATEGORY_LABELS.business },
                      { id: 'biblical', label: CATEGORY_LABELS.biblical },
                      { id: 'kids', label: CATEGORY_LABELS.kids },
                    ] as Array<{ id: 'all' | CourseCategory; label: string }>
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setManageFilterCat(ct.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-2 ${
                        manageFilterCat === ct.id
                          ? 'bg-cyan-500 text-[#051B24] border-cyan-300 shadow'
                          : 'bg-[#0D1036] border-indigo-400/25 text-indigo-200 hover:border-cyan-400/60'
                      }`}
                    >
                      <span>{ct.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                          manageFilterCat === ct.id ? 'bg-[#051B24]/20 text-[#051B24]' : 'bg-indigo-500/25 text-indigo-200'
                        }`}
                      >
                        {categoryCounts[ct.id]}
                      </span>
                    </button>
                  ))}
                </div>

                {groupedManagedLessons.length === 0 ? (
                  <div className="rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-8 text-center text-xs text-indigo-300">
                    Nenhuma aula personalizada encontrada nesta categoria ou filtro. Use &ldquo;Criar Aula&rdquo; ou
                    &ldquo;Criação em Massa&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-6 max-h-[600px] overflow-y-auto pr-1">
                    {groupedManagedLessons.map((group) => (
                      <div key={group.category} className="space-y-2.5">
                        <div className="flex items-center justify-between border-b border-indigo-400/20 pb-2">
                          <div className="font-display font-bold text-sm text-cyan-200 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-cyan-400" />
                            <span>{group.label}</span>
                            <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-200 text-[11px] font-mono">
                              {group.items.length} aula(s)
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          {group.items.map((cl) => {
                            const visibleCount =
                              DEFAULT_LESSON_SECTION_ORDER.length - (cl.hiddenSections?.length || 0);
                            return (
                              <div
                                key={cl.id}
                                className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs ${
                                  cl.isPublished
                                    ? 'bg-[#0D1036] border-indigo-400/25'
                                    : 'bg-[#0B0D2B] border-amber-400/30 opacity-85'
                                }`}
                              >
                                <div className="space-y-1.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 font-mono font-bold">
                                      {cl.cefr}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                        cl.isPublished
                                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                          : 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                                      }`}
                                    >
                                      {cl.isPublished ? 'Publicada' : 'Oculta'}
                                    </span>
                                    <span className="font-bold text-white text-sm truncate">{cl.title}</span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 text-indigo-300">
                                    <span>
                                      Unit {cl.moduleNumber} • Aula {cl.lessonNumber}
                                    </span>
                                    <span>• {visibleCount}/8 blocos visíveis</span>
                                    {cl.isFreePreview && <span className="text-emerald-300 font-bold">• Grátis</span>}
                                    {cl.youtubeUrl && <span className="text-rose-300">• YouTube</span>}
                                    {cl.videoUrl && <span className="text-sky-300">• Vídeo</span>}
                                    {cl.audioUrl && <span className="text-violet-300">• Áudio</span>}
                                    {cl.htmlContent && <span className="text-amber-300">• HTML</span>}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewSeed(cl)}
                                    className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    Preview
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditLesson(cl)}
                                    className="px-3 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    Editar Blocos
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLessonPublish(cl)}
                                    className={`px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                      cl.isPublished
                                        ? 'bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200'
                                    }`}
                                  >
                                    {cl.isPublished ? (
                                      <>
                                        <EyeOff className="w-3.5 h-3.5" />
                                        <span>Ocultar</span>
                                      </>
                                    ) : (
                                      <>
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Publicar</span>
                                      </>
                                    )}
                                  </button>
                                  {confirmDeleteId === cl.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteLesson(cl.id)}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                      >
                                        Confirmar Exclusão
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1.5 rounded-lg bg-[#1A1F5B] text-indigo-200 cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(cl.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                      title="Excluir aula"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Excluir</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB 4: ADMIN MODULE ORDERING (REORDERABLE MODULES FOR STUDENTS) */}
            {contentSubTab === 'modules' && (() => {
              const allCatalogLevels = COURSE_CATALOG.flatMap((c) =>
                c.levels.map((lv) => ({
                  courseTitle: c.title,
                  level: lv,
                }))
              );
              const selectedEntry =
                allCatalogLevels.find((e) => e.level.id === selectedOrderLevelId) || allCatalogLevels[0];
              const targetLevel = selectedEntry.level;
              const currentOrderedModules = applyModuleOrder(
                targetLevel.modules,
                moduleOrdersDraft,
                targetLevel.id
              );

              const moveModule = (index: number, dir: -1 | 1) => {
                const nextIdx = index + dir;
                if (nextIdx < 0 || nextIdx >= currentOrderedModules.length) return;
                const ids = currentOrderedModules.map((m) => m.id);
                const [moved] = ids.splice(index, 1);
                ids.splice(nextIdx, 0, moved);
                setModuleOrdersDraft((prev) => ({
                  ...prev,
                  [targetLevel.id]: ids,
                }));
              };

              const resetLevelOrder = () => {
                const defaultIds = [...targetLevel.modules]
                  .sort((a, b) => a.moduleNumber - b.moduleNumber)
                  .map((m) => m.id);
                setModuleOrdersDraft((prev) => ({
                  ...prev,
                  [targetLevel.id]: defaultIds,
                }));
              };

              const saveModuleOrders = async () => {
                setSavingModuleOrders(true);
                setFeedback(null);
                try {
                  const res = await apiRequest<{ ok: boolean; moduleOrders: Record<string, string[]> }>(
                    '/api/admin/module-orders',
                    {
                      method: 'PUT',
                      body: { moduleOrders: moduleOrdersDraft },
                    }
                  );
                  const saved = res.moduleOrders || moduleOrdersDraft;
                  setModuleOrdersDraft(saved);
                  setCachedModuleOrders(saved);
                  await Promise.all([refreshCustomLessons(), refreshDashboard()]);
                  setFeedback(
                    `Ordem dos módulos salva com sucesso! Os alunos já visualizam os módulos de ${targetLevel.cefr} nesta sequência.`
                  );
                } catch (err) {
                  setFeedback(
                    err instanceof Error ? err.message : 'Não foi possível salvar a ordem dos módulos agora.'
                  );
                } finally {
                  setSavingModuleOrders(false);
                }
              };

              return (
                <div className="rounded-3xl bg-[#131645] border border-emerald-400/30 p-6 space-y-5 shadow-xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-bold text-lg text-white">
                        Reordenar Módulos para os Alunos
                      </h2>
                      <p className="text-xs text-indigo-300 mt-0.5">
                        Escolha o nível ou trilha e mova qualquer módulo para cima (↑) ou para baixo (↓). As aulas
                        gratuitas continuam fixadas no topo para atrair novos alunos.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={resetLevelOrder}
                        className="px-3.5 py-2 rounded-xl bg-[#0D1036] hover:bg-indigo-500/20 border border-indigo-400/30 text-xs font-semibold text-indigo-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Sequência Padrão (1..{targetLevel.modules.length})</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingModuleOrders}
                        onClick={() => void saveModuleOrders()}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-60 text-[#052116] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        <Save className="w-4 h-4" />
                        <span>{savingModuleOrders ? 'Salvando...' : 'Salvar Ordem para Alunos'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Level / Specialization Selector */}
                  <div className="flex flex-wrap gap-2">
                    {allCatalogLevels.map(({ level: lv }) => {
                      const active = lv.id === targetLevel.id;
                      const label =
                        lv.courseId === 'business-english'
                          ? 'Business'
                          : lv.courseId === 'biblical-english'
                            ? 'Biblical'
                            : lv.courseId === 'kids-english'
                              ? 'Kids'
                              : `CEFR ${lv.cefr}`;
                      return (
                        <button
                          key={lv.id}
                          type="button"
                          onClick={() => setSelectedOrderLevelId(lv.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-500 text-[#052116] border-emerald-300 shadow'
                              : 'bg-[#0D1036] border-indigo-400/25 text-indigo-200 hover:border-emerald-400/60'
                          }`}
                        >
                          {label} ({lv.modules.length} mód.)
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-2.5">
                    {currentOrderedModules.map((mod, idx) => {
                      const strip = getSubjectStripPalette(mod.theme || mod.title, idx);
                      return (
                        <div
                          key={mod.id}
                          className="rounded-2xl bg-[#0D1036] border border-indigo-400/25 overflow-hidden flex items-center justify-between gap-4 pr-4"
                        >
                          <div className="flex items-stretch gap-3.5 min-w-0 flex-1">
                            <div className={`w-2 shrink-0 bg-gradient-to-b ${strip.stripBg}`} />
                            <div className="py-3.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 font-bold">
                                  Posição {idx + 1}
                                </span>
                                <span className="text-indigo-300">Módulo Original #{mod.moduleNumber}</span>
                                <span className={`px-2 py-0.5 rounded border font-bold ${strip.badgeBg}`}>
                                  {mod.theme}
                                </span>
                                <span className="text-emerald-300">• {mod.lessons.length} aulas</span>
                              </div>
                              <div className="font-display font-bold text-sm text-white mt-1 truncate">
                                {mod.title}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveModule(idx, -1)}
                              className="p-2 rounded-xl bg-[#191E59] hover:bg-emerald-500 hover:text-[#052116] disabled:opacity-30 text-white transition-colors cursor-pointer disabled:cursor-default"
                              title="Mover módulo para cima"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentOrderedModules.length - 1}
                              onClick={() => moveModule(idx, 1)}
                              className="p-2 rounded-xl bg-[#191E59] hover:bg-emerald-500 hover:text-[#052116] disabled:opacity-30 text-white transition-colors cursor-pointer disabled:cursor-default"
                              title="Mover módulo para baixo"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: OVERVIEW & ANALYTICS */}
        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total de Estudantes',
                  value: overview.kpis.totalStudents,
                  sub: `+${overview.kpis.newSignups7d} nos últimos 7d`,
                },
                {
                  label: 'Assinaturas Ativas',
                  value: overview.kpis.activeSubs,
                  sub: `${overview.kpis.cancelledSubs} canceladas`,
                },
                {
                  label: 'Receita Recorrente (MRR)',
                  value: `R$ ${overview.kpis.mrr.toFixed(2).replace('.', ',')}`,
                  sub: `${overview.kpis.confirmedPayments} pag. confirmados`,
                },
                {
                  label: 'Média nos Exames',
                  value: `${overview.kpis.averageExamScore}%`,
                  sub: `${overview.kpis.totalCertificates} certificados emitidos`,
                },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-5">
                  <div className="text-xs text-indigo-300">{k.label}</div>
                  <div className="font-display font-extrabold text-2xl text-white mt-2 tabular-nums">{k.value}</div>
                  <div className="text-xs text-cyan-300 mt-1">{k.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">
                  Distribuição de Estudantes por Nível CEFR
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.levelDistribution || []}>
                      <XAxis dataKey="level" stroke="#818CF8" fontSize={12} />
                      <YAxis stroke="#818CF8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0D1036', border: '1px solid #4F46E5', borderRadius: '12px' }}
                      />
                      <Bar dataKey="count" fill="#22D3EE" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">Estudantes Mais Engajados</h3>
                <div className="space-y-2.5">
                  {(overview.topStudents || []).map((s: any) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-[#0D1036] border border-indigo-400/20 px-4 py-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{s.full_name}</div>
                        <div className="text-indigo-300">
                          {s.email} • Nível {s.current_level}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-cyan-300">{s.xp_points} XP</div>
                        <div className="text-indigo-300/75">{s.lessons_done} aulas</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: STUDENT MANAGEMENT */}
        {tab === 'students' && (
          <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-white">Gestão de Estudantes ({students.length})</h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-indigo-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Buscar nome ou e-mail..."
                    className="pl-9 pr-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadAll}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Filtrar
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-indigo-400/20 text-indigo-300">
                    <th className="py-2.5 pr-4">Estudante</th>
                    <th className="py-2.5 pr-4">Nível / Progresso</th>
                    <th className="py-2.5 pr-4">Assinatura</th>
                    <th className="py-2.5 pr-4">Kids</th>
                    <th className="py-2.5">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-400/15">
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-white">{st.fullName}</div>
                        <div className="text-indigo-300">{st.email}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-indigo-200">
                        {st.currentLevel} • {st.lessonsCompleted} aulas • {st.certificatesCount} cert.
                      </td>
                      <td className="py-3 pr-4 uppercase text-cyan-300 font-bold">{st.subscriptionStatus}</td>
                      <td className="py-3 pr-4 text-indigo-200">{st.childrenCount} perfil(is)</td>
                      <td className="py-3 flex flex-wrap gap-2">
                        {st.role !== 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStudentStatus(st.id, st.status)}
                              className="px-2.5 py-1 rounded-lg bg-[#1C2161] hover:bg-[#272E80] text-indigo-100 cursor-pointer"
                            >
                              {st.status === 'active' ? 'Suspender' : 'Reativar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUnlockAllLevels(st.id)}
                              className="px-2.5 py-1 rounded-lg bg-violet-600/25 hover:bg-violet-600/45 text-violet-100 cursor-pointer"
                            >
                              Liberar A1–C2
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: PAYMENTS & LIVE MERCADO PAGO TEST */}
        {tab === 'payments' && (
          <div className="space-y-6">
            <div className="rounded-3xl bg-[#15184B] border border-indigo-400/25 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-white">
                    Configuração Mercado Pago — Assinatura Mensal (R$ 29,90/mês)
                  </h2>
                  <p className="text-xs text-indigo-200/80 mt-0.5">
                    As credenciais ficam armazenadas exclusivamente nos Segredos do servidor (Settings → Secrets).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={mpBusy || !mpAdminStatus?.tokenConfigured}
                  onClick={handleCreateMpPlan}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-45 text-[#120F33] font-display font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${mpBusy ? 'animate-spin' : ''}`} />
                  <span>{mpBusy ? 'Processando...' : 'Criar Plano Mensal no Mercado Pago'}</span>
                </button>
              </div>

              {mpAdminStatus && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Access Token (Servidor)</div>
                      <div
                        className={`mt-1.5 font-bold flex items-center gap-1.5 ${
                          mpAdminStatus.tokenConfigured ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{mpAdminStatus.tokenConfigured ? 'Configurado' : 'Pendente em Secrets'}</span>
                      </div>
                      {mpAdminStatus.accountCheck?.ok && (
                        <div className="text-[11px] text-indigo-300 mt-1 truncate">
                          Conta: {mpAdminStatus.accountCheck.nickname} ({mpAdminStatus.accountCheck.siteId})
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Webhook Secret (HMAC)</div>
                      <div
                        className={`mt-1.5 font-bold flex items-center gap-1.5 ${
                          mpAdminStatus.webhookConfigured ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{mpAdminStatus.webhookConfigured ? 'Configurado' : 'Pendente em Secrets'}</span>
                      </div>
                      <div className="text-[11px] text-indigo-300 mt-1">Validação HMAC-SHA256</div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Ambiente & Valor</div>
                      <div className="mt-1.5 font-bold text-white uppercase">{mpAdminStatus.env}</div>
                      <div className="text-[11px] text-emerald-300 mt-1">
                        R$ {Number(mpAdminStatus.priceBrl).toFixed(2).replace('.', ',')} • {mpAdminStatus.billingCycle}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Plano Mensal (ID)</div>
                      <div className="mt-1.5 font-mono text-white truncate">
                        {mpAdminStatus.planId || 'Checkout Preapproval Direto'}
                      </div>
                      <div className="text-[11px] text-indigo-300 mt-1">Auto-renovável 1 mês</div>
                    </div>
                  </div>

                  {/* LIVE CHECKOUT VERIFICATION TEST (PIX/BOLETO/CARD + RECURRING) */}
                  <form
                    onSubmit={handleTestMpCheckout}
                    className="rounded-2xl bg-[#0F123B] border border-cyan-400/35 p-4 space-y-3"
                  >
                    <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <Play className="w-4 h-4 text-emerald-400" />
                      Certificar Funcionamento do Checkout Real (PIX, Boleto, Cartão e Saldo)
                    </div>
                    <p className="text-xs text-indigo-200/85">
                      Meios autorizados no Checkout Pro:{' '}
                      <strong className="text-emerald-300">
                        {(mpAdminStatus.acceptedMethods || ['PIX', 'Boleto Bancário', 'Cartão de Crédito', 'Débito', 'Saldo MP']).join(' • ')}
                      </strong>
                      . Gere um link real de R$ 29,90 agora para confirmar na tela do Mercado Pago.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setMpTestMode('checkout_pro')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                          mpTestMode === 'checkout_pro'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-[#080A26] border-indigo-400/25 text-indigo-300'
                        }`}
                      >
                        Checkout Pro (PIX, Boleto, Cartão e Saldo)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMpTestMode('recurring')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                          mpTestMode === 'recurring'
                            ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                            : 'bg-[#080A26] border-indigo-400/25 text-indigo-300'
                        }`}
                      >
                        Recorrente Automático (Cartão Mensal)
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="email"
                        required
                        value={mpTestEmail}
                        onChange={(e) => setMpTestEmail(e.target.value)}
                        placeholder="E-mail de teste do pagador (ex: gestorpaid@gmail.com)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={mpBusy}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#052116] font-extrabold text-xs cursor-pointer whitespace-nowrap"
                      >
                        {mpBusy ? 'Testando API...' : 'Testar Geração de Checkout Real'}
                      </button>
                    </div>

                    {mpTestResult && (
                      <div
                        className={`rounded-xl p-3.5 text-xs ${
                          mpTestResult.ok
                            ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-100'
                            : 'bg-rose-500/15 border border-rose-400/40 text-rose-100'
                        }`}
                      >
                        {mpTestResult.ok ? (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <strong>
                                {mpTestResult.paymentMode === 'checkout_pro'
                                  ? 'Checkout Pro (PIX, Boleto, Cartão e Saldo) 100% operacional!'
                                  : 'Checkout Recorrente 100% operacional!'}
                              </strong>{' '}
                              Referência criada (<code>{mpTestResult.preapprovalId}</code>) em modo{' '}
                              <strong className="uppercase">{mpTestResult.env}</strong>.
                            </div>
                            <a
                              href={mpTestResult.checkoutUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 rounded-lg bg-amber-400 text-[#140D33] font-extrabold inline-flex items-center gap-1.5 shrink-0"
                            >
                              Abrir Checkout Gerado
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ) : (
                          <div>
                            <strong>Atenção no teste:</strong> {mpTestResult.error}
                          </div>
                        )}
                      </div>
                    )}
                  </form>

                  {/* Copyable URLs */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4 space-y-2">
                      <div className="font-semibold text-white">URL de Webhook (Painel Mercado Pago)</div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 rounded-lg bg-[#080A26] text-cyan-300 font-mono text-[11px] truncate">
                          {mpAdminStatus.webhookUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyText('webhook', mpAdminStatus.webhookUrl)}
                          className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedKey === 'webhook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'webhook' ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4 space-y-2">
                      <div className="font-semibold text-white">URL de Retorno Após Pagamento</div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 rounded-lg bg-[#080A26] text-emerald-300 font-mono text-[11px] truncate">
                          {mpAdminStatus.backUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyText('back', mpAdminStatus.backUrl)}
                          className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedKey === 'back' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'back' ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Subscriptions Table */}
            <div className="rounded-3xl bg-[#15184B] border border-indigo-400/20 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                Assinaturas Mensais ({payments.subscriptions.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-indigo-400/20 text-indigo-300">
                      <th className="py-2 pr-4">Estudante</th>
                      <th className="py-2 pr-4">ID Preapproval</th>
                      <th className="py-2 pr-4">Valor</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Atualizado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-400/15">
                    {payments.subscriptions.map((s: any) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-white">{s.full_name}</div>
                          <div className="text-indigo-300">{s.email}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-indigo-200">{s.mp_preapproval_id || '—'}</td>
                        <td className="py-3 pr-4 font-mono text-white">
                          R$ {Number(s.price_brl).toFixed(2).replace('.', ',')}
                        </td>
                        <td className="py-3 pr-4 uppercase font-bold text-cyan-300">{s.status}</td>
                        <td className="py-3 text-indigo-300">{new Date(s.updated_at).toLocaleDateString('pt-BR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SECURITY (CHANGE PASSWORD) & GLOBAL SETTINGS */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Change Creator Admin Password */}
            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl bg-[#131645] border border-cyan-400/35 p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-white">Alterar Senha do Criador (Admin)</h2>
                  <p className="text-xs text-indigo-300">Conta: {profile.email}</p>
                </div>
              </div>

              {pwdFeedback && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs font-medium ${
                    pwdFeedback.type === 'ok'
                      ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-100'
                      : 'bg-rose-500/15 border border-rose-400/40 text-rose-100'
                  }`}
                >
                  {pwdFeedback.text}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Senha Atual</label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Digite sua senha atual"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Nova Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Confirmar Nova Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Repita a nova senha"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                disabled={pwdBusy}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
              >
                {pwdBusy ? 'Atualizando...' : 'Atualizar Senha do Admin'}
              </button>
            </form>

            {/* Pedagogical Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 sm:p-7 space-y-5"
            >
              <h2 className="font-display font-bold text-lg text-white">Regras Pedagógicas & Certificados</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-indigo-200 mb-1.5">
                    Nota mínima para Certificado PDF (%)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={settingsForm.minExamPassScore}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, minExamPassScore: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-indigo-200 mb-1.5">Dias de carência em falha</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={settingsForm.subscriptionGraceDays}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, subscriptionGraceDays: Number(e.target.value) }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-4 text-xs text-indigo-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.placementUnlocksLevel}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, placementUnlocksLevel: e.target.checked }))}
                />
                <span>
                  Permitir que o Teste de Nivelamento desbloqueie automaticamente os níveis anteriores ao nível
                  recomendado
                </span>
              </label>

              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações Globais</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
