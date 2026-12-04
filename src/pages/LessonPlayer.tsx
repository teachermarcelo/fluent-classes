import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Captions,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Headphones,
  Languages,
  Lock,
  Mic,
  Pause,
  PenTool,
  Play,
  PlayCircle,
  RotateCcw,
  Square,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import {
  ALL_LESSONS_LIST,
  FREE_TRIAL_A1_LESSON_IDS,
  getFullLesson,
  isLessonFreeTrial,
} from '../data/curriculum/lessonEngine';
import { apiRequest } from '../lib/api';
import type { FullLesson } from '../types/lms';
import { downloadLessonReadingTxt, downloadLessonWorksheetPdf } from '../utils/certificatePdf';
import { RichLessonHtml, TtsAudioDeck } from '../components/RichLessonHtml';
import {
  extractYouTubeEmbedUrl,
  isSafeHttpUrl,
  isYouTubeSearchUrl,
} from '../utils/mediaSanitizer';
import { getFlashcardColorTheme, getSubjectStripPalette } from '../utils/courseOrdering';
import {
  pauseSpeech,
  resumeSpeech,
  speakEnglish,
  stopSpeech,
  usePronunciationEvaluator,
  useVoiceRecorder,
} from '../utils/speech';
import lessonTeacherImg from '../assets/images/lesson_teacher_preview_1795868426968.jpg';

type ActivityKey =
  | 'video'
  | 'reading'
  | 'listening'
  | 'speaking'
  | 'writing'
  | 'grammar'
  | 'vocabulary'
  | 'exercises';

const ACTIVITIES: Array<{
  key: ActivityKey;
  stepNum: number;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  activeGradient: string;
  idleIconClass: string;
  headerTint: string;
  kickerText: string;
}> = [
  {
    key: 'video',
    stepNum: 1,
    title: 'Video Lesson',
    subtitle: 'Aula principal (Explicação)',
    icon: PlayCircle,
    activeGradient: 'from-violet-600 via-purple-600 to-indigo-600',
    idleIconClass: 'bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300',
    headerTint: 'bg-violet-50 dark:bg-violet-500/10 border-b border-violet-200 dark:border-violet-400/25',
    kickerText: 'text-violet-700 dark:text-violet-300',
  },
  {
    key: 'reading',
    stepNum: 2,
    title: 'Reading',
    subtitle: 'Leitura e compreensão',
    icon: BookOpen,
    activeGradient: 'from-sky-500 via-blue-600 to-indigo-600',
    idleIconClass: 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300',
    headerTint: 'bg-sky-50 dark:bg-sky-500/10 border-b border-sky-200 dark:border-sky-400/25',
    kickerText: 'text-sky-700 dark:text-sky-300',
  },
  {
    key: 'listening',
    stepNum: 3,
    title: 'Listening',
    subtitle: 'Áudio e atividades',
    icon: Headphones,
    activeGradient: 'from-cyan-500 via-teal-600 to-sky-600',
    idleIconClass: 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300',
    headerTint: 'bg-cyan-50 dark:bg-cyan-500/10 border-b border-cyan-200 dark:border-cyan-400/25',
    kickerText: 'text-cyan-700 dark:text-cyan-300',
  },
  {
    key: 'speaking',
    stepNum: 4,
    title: 'Speaking',
    subtitle: 'Prática de conversação',
    icon: Mic,
    activeGradient: 'from-emerald-500 via-green-600 to-teal-600',
    idleIconClass: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
    headerTint: 'bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-400/25',
    kickerText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    key: 'writing',
    stepNum: 5,
    title: 'Writing',
    subtitle: 'Produção de texto',
    icon: PenTool,
    activeGradient: 'from-amber-500 via-orange-500 to-yellow-600',
    idleIconClass: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300',
    headerTint: 'bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-400/25',
    kickerText: 'text-amber-700 dark:text-amber-300',
  },
  {
    key: 'grammar',
    stepNum: 6,
    title: 'Grammar',
    subtitle: 'Explicação e exercícios',
    icon: GraduationCap,
    activeGradient: 'from-fuchsia-600 via-purple-600 to-pink-600',
    idleIconClass: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300',
    headerTint: 'bg-fuchsia-50 dark:bg-fuchsia-500/10 border-b border-fuchsia-200 dark:border-fuchsia-400/25',
    kickerText: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    key: 'vocabulary',
    stepNum: 7,
    title: 'Vocabulary',
    subtitle: 'Vocabulário e expressões',
    icon: Languages,
    activeGradient: 'from-indigo-500 via-blue-600 to-violet-600',
    idleIconClass: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    headerTint: 'bg-indigo-50 dark:bg-indigo-500/10 border-b border-indigo-200 dark:border-indigo-400/25',
    kickerText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    key: 'exercises',
    stepNum: 8,
    title: 'Exercises',
    subtitle: 'Atividades e Quiz',
    icon: Gamepad2,
    activeGradient: 'from-rose-500 via-pink-600 to-red-600',
    idleIconClass: 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300',
    headerTint: 'bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-400/25',
    kickerText: 'text-rose-700 dark:text-rose-300',
  },
];

const LEVEL_BADGE_COLORS: Record<string, string> = {
  A1: 'from-emerald-500 to-green-600',
  A2: 'from-sky-500 to-cyan-600',
  B1: 'from-blue-500 to-indigo-600',
  B2: 'from-violet-500 to-purple-600',
  C1: 'from-fuchsia-500 to-pink-600',
  C2: 'from-amber-500 to-orange-600',
};

interface LessonPlayerProps {
  lessonId?: string;
  previewLesson?: FullLesson;
  isPreviewMode?: boolean;
  onClosePreview?: () => void;
}

export function LessonPlayer({
  lessonId,
  previewLesson,
  isPreviewMode = false,
  onClosePreview,
}: LessonPlayerProps) {
  const {
    dashboard,
    customLessons,
    hasFullAccess,
    checkoutBusy,
    startDirectCheckout,
    navigate,
    goBack,
    refreshDashboard,
  } = useAuth();

  const customOverride = useMemo(
    () => (lessonId ? customLessons.find((c) => c.id === lessonId) : undefined),
    [customLessons, lessonId]
  );

  const lesson = useMemo(() => {
    if (previewLesson) return previewLesson;
    if (!lessonId) return null;
    return getFullLesson(lessonId, customOverride);
  }, [previewLesson, lessonId, customOverride]);

  const savedProgress = useMemo(
    () => (lesson && !isPreviewMode ? dashboard?.lessonProgress.find((p) => p.lessonId === lesson.id) : undefined),
    [dashboard?.lessonProgress, lesson, isPreviewMode]
  );

  const [activeKey, setActiveKey] = useState<ActivityKey>('video');
  const [completedActivities, setCompletedActivities] = useState<ActivityKey[]>(['video']);
  const [saving, setSaving] = useState(false);

  // Media & interactive states
  const [showCaptions, setShowCaptions] = useState(true);
  const [videoNarrating, setVideoNarrating] = useState(false);
  const [showReadingPt, setShowReadingPt] = useState(false);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [audioRate, setAudioRate] = useState<number>(1.0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, string>>({});
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [learnedWords, setLearnedWords] = useState<Record<string, boolean>>({});
  const [writingText, setWritingText] = useState('');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [writingCheckFeedback, setWritingCheckFeedback] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<string | null>(null);

  const recorder = useVoiceRecorder();
  const speechEval = usePronunciationEvaluator('en-US');

  const visibleActivities = useMemo(() => {
    const hiddenSet = new Set(lesson?.hiddenSections || []);
    const customOrder = lesson?.sectionOrder?.length ? lesson.sectionOrder : ACTIVITIES.map((a) => a.key);
    const orderedKeys: ActivityKey[] = [
      ...customOrder.filter((k): k is ActivityKey => ACTIVITIES.some((a) => a.key === k)),
      ...ACTIVITIES.map((a) => a.key).filter((k) => !customOrder.includes(k)),
    ];
    const filtered = orderedKeys
      .filter((k) => !hiddenSet.has(k))
      .map((k) => ACTIVITIES.find((a) => a.key === k)!)
      .filter(Boolean);
    return filtered.length > 0 ? filtered : [ACTIVITIES[0]];
  }, [lesson?.sectionOrder, lesson?.hiddenSections]);

  useEffect(() => {
    const firstKey = visibleActivities[0]?.key || 'video';
    const restored: ActivityKey[] = [firstKey];
    if (savedProgress?.completedSteps?.length) {
      for (const act of visibleActivities) {
        if (savedProgress.completedSteps.includes(act.stepNum) && !restored.includes(act.key)) {
          restored.push(act.key);
        }
      }
    }
    setActiveKey(firstKey);
    setCompletedActivities(restored);
    setReadingAnswers({});
    setListeningAnswers({});
    setGrammarAnswers({});
    setWritingText('');
    setWritingCheckFeedback(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setCompletionBanner(null);
    setVideoNarrating(false);
    setAudioPlaying(false);
    stopSpeech();
    speechEval.stopEvaluation();
    return () => {
      stopSpeech();
      speechEval.stopEvaluation();
    };
  }, [lesson?.id, visibleActivities]);

  const youtubeEmbed = useMemo(() => {
    if (lesson?.youtubeUrl && !isYouTubeSearchUrl(lesson.youtubeUrl)) {
      const embed = extractYouTubeEmbedUrl(lesson.youtubeUrl);
      if (embed) return embed;
    }
    if (lesson?.videoUrl && !isYouTubeSearchUrl(lesson.videoUrl)) {
      const embed = extractYouTubeEmbedUrl(lesson.videoUrl);
      if (embed) return embed;
    }
    return null;
  }, [lesson?.youtubeUrl, lesson?.videoUrl]);

  const safeDirectVideo = useMemo(() => {
    if (!lesson?.videoUrl || !isSafeHttpUrl(lesson.videoUrl)) return null;
    if (isYouTubeSearchUrl(lesson.videoUrl) || extractYouTubeEmbedUrl(lesson.videoUrl)) return null;
    return lesson.videoUrl;
  }, [lesson?.videoUrl]);

  const safeAudioUrl = useMemo(
    () => (lesson?.audioUrl && isSafeHttpUrl(lesson.audioUrl) ? lesson.audioUrl : null),
    [lesson?.audioUrl]
  );

  const activeSectionTtsClips = useMemo(
    () => (lesson?.ttsAudios || []).filter((c) => c.section === activeKey && c.text?.trim()),
    [lesson?.ttsAudios, activeKey]
  );

  const activeSectionHtml = useMemo(
    () => (lesson?.sectionHtml?.[activeKey] || '').trim(),
    [lesson?.sectionHtml, activeKey]
  );

  const nextLessonSeed = useMemo(() => {
    if (!lesson) return null;
    const all = [...ALL_LESSONS_LIST, ...customLessons];
    const idx = all.findIndex((l) => l.id === lesson.id);
    return idx >= 0 && idx + 1 < all.length ? all[idx + 1] : null;
  }, [lesson, customLessons]);

  if (!lesson) {
    return (
      <AppLayout title="Aula não encontrada">
        <div className="rounded-2xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 p-8 text-center">
          <p className="text-slate-600 dark:text-indigo-200">Não encontramos a aula solicitada ({lessonId}).</p>
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="mt-4 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold cursor-pointer"
          >
            Voltar para Meus Cursos
          </button>
        </div>
      </AppLayout>
    );
  }

  // Enforce 3-lesson A1 Free Trial Paywall
  const canAccessLesson = isPreviewMode || hasFullAccess || isLessonFreeTrial(lesson);

  if (!canAccessLesson) {
    return (
      <AppLayout title={`Aula ${lesson.lessonNumber} (${lesson.cefr})`} subtitle={lesson.title}>
        <div className="max-w-3xl mx-auto rounded-3xl bg-white dark:bg-gradient-to-b dark:from-[#1E145A] dark:to-[#121442] border-2 border-violet-300 dark:border-violet-400/45 p-7 sm:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-400/15 border border-amber-300 dark:border-amber-400/40 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-amber-600 dark:text-amber-300" />
          </div>

          <div className="space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-700 dark:text-amber-300 font-bold">
              AULA {lesson.lessonNumber} • NÍVEL {lesson.cefr} • LIBERADA APÓS A ASSINATURA
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
              {lesson.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-indigo-200/90 max-w-xl mx-auto leading-relaxed">
              Na conta gratuita você pode assistir às <strong>3 primeiras aulas do Nível A1</strong> para conhecer toda
              a plataforma. Assine por <strong>R$ 29,90/mês</strong> para desbloquear esta aula e todos os 6 níveis (A1
              ao C2), Business, Biblical, Kids e Certificados em PDF.
            </p>
          </div>

          {/* Preview of what this lesson unlocks */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1036]/80 border border-slate-200 dark:border-indigo-400/25 p-4 text-left max-w-xl mx-auto space-y-2">
            <div className="text-xs font-bold text-violet-700 dark:text-violet-300 uppercase tracking-wide">
              O que você vai dominar nesta aula:
            </div>
            <ul className="space-y-1.5">
              {lesson.objectivesPt.slice(0, 3).map((obj) => (
                <li key={obj} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-indigo-100">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={checkoutBusy}
              onClick={() => void startDirectCheckout()}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-xl shadow-amber-500/30 cursor-pointer disabled:opacity-60"
            >
              <CreditCard className="w-5 h-5" />
              <span>{checkoutBusy ? 'Abrindo Checkout...' : 'Assinar Agora e Liberar Aula →'}</span>
            </button>
            <button
              type="button"
              onClick={() => goBack(`/course/${lesson.courseId}?level=${lesson.cefr}`)}
              className="w-full sm:w-auto px-5 py-4 rounded-2xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-300 dark:border-indigo-400/30 text-slate-800 dark:text-indigo-100 text-sm font-semibold cursor-pointer"
            >
              Voltar para Módulos do {lesson.cefr}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-indigo-400/20">
            <div className="text-xs font-semibold text-slate-600 dark:text-indigo-300 mb-2.5">
              Ou experimente agora gratuitamente no Nível A1:
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from(FREE_TRIAL_A1_LESSON_IDS).map((freeId, idx) => (
                <button
                  key={freeId}
                  type="button"
                  onClick={() => navigate(`/lesson/${freeId}`)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-300 dark:border-emerald-400/35 text-emerald-800 dark:text-emerald-200 text-xs font-bold cursor-pointer"
                >
                  Assistir Aula {idx + 1} (A1 Grátis)
                </button>
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  const activeIdx = Math.max(0, visibleActivities.findIndex((a) => a.key === activeKey));
  const completedVisibleCount = completedActivities.filter((k) => visibleActivities.some((a) => a.key === k)).length;
  const progressPct = Math.round((completedVisibleCount / Math.max(1, visibleActivities.length)) * 100);
  const badgeGradient = LEVEL_BADGE_COLORS[lesson.cefr] || LEVEL_BADGE_COLORS.A1;
  const transcriptText = lesson.transcription?.trim() || lesson.listening.scriptEn;

  const persistActivity = async (targetKey: ActivityKey, markComplete = false, quizScorePct?: number) => {
    const nextCompleted = Array.from(new Set([...completedActivities, activeKey, targetKey]));
    setCompletedActivities(nextCompleted);
    setActiveKey(targetKey);
    stopSpeech();
    setAudioPlaying(false);
    setVideoNarrating(false);

    if (isPreviewMode || !dashboard) return;

    const stepNumbers = nextCompleted
      .map((k) => ACTIVITIES.find((a) => a.key === k)?.stepNum || 1)
      .sort((a, b) => a - b);
    const currentStepNum = ACTIVITIES.find((a) => a.key === targetKey)?.stepNum || 1;
    const doneVisible = nextCompleted.filter((k) => visibleActivities.some((a) => a.key === k)).length;

    setSaving(true);
    try {
      await apiRequest('/api/progress/lesson', {
        method: 'POST',
        body: {
          lessonId: lesson.id,
          completedSteps: markComplete ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] : stepNumbers,
          currentStep: currentStepNum,
          quizScore: quizScorePct ?? null,
          completed: markComplete || doneVisible >= visibleActivities.length,
          durationMinutes: markComplete ? lesson.estimatedMinutes : 3,
        },
      });
      await refreshDashboard();
    } catch {
      // ignore transient errors
    } finally {
      setSaving(false);
    }
  };

  const handleNextActivity = () => {
    if (activeIdx < visibleActivities.length - 1) {
      void persistActivity(visibleActivities[activeIdx + 1].key);
    } else {
      const lastKey = visibleActivities[visibleActivities.length - 1]?.key || 'exercises';
      void persistActivity(lastKey, true, quizSubmitted ? quizScorePercent : 100);
      setCompletionBanner('Parabéns! Aula concluída com sucesso e salva no seu progresso (+80 XP).');
    }
  };

  const handleMarkWordLearned = async (vocabId: string, word: string, translationPt: string) => {
    setLearnedWords((prev) => ({ ...prev, [vocabId]: true }));
    if (isPreviewMode || !dashboard) return;
    await apiRequest('/api/progress/vocabulary', {
      method: 'POST',
      body: { vocabId, word, translationPt, cefr: lesson.cefr, quality: 5 },
    }).catch(() => null);
    await refreshDashboard();
  };

  const handleSelfCheckWriting = () => {
    const words = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;
    const min = lesson.writing.minWords;
    const sentences = writingText
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;
    const sizeNote =
      words >= min
        ? `Ótima extensão: ${words} palavras (mínimo recomendado: ${min}).`
        : `Você escreveu ${words} palavra(s). Tente alcançar pelo menos ${min} palavras para consolidar o conteúdo.`;
    const structureNote =
      sentences >= 2
        ? `Estrutura clara com ${sentences} frases completas.`
        : 'Dica: procure estruturar sua resposta em 2 ou mais frases completas em inglês.';
    setWritingCheckFeedback(`${sizeNote}\n${structureNote}`);
    setShowModelAnswer(true);
  };

  const quizCorrectCount = lesson.quiz.filter((q) => {
    const ans = (quizAnswers[q.id] || '').trim().toLowerCase();
    return ans === q.correctAnswer.trim().toLowerCase();
  }).length;
  const quizScorePercent = Math.round((quizCorrectCount / Math.max(1, lesson.quiz.length)) * 100);
  const wordCount = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;

  const toggleMainNarration = () => {
    if (videoNarrating) {
      stopSpeech();
      setVideoNarrating(false);
      return;
    }
    setVideoNarrating(true);
    speakEnglish(
      `${lesson.title}. ${lesson.reading.passageEn}`,
      audioRate,
      () => setVideoNarrating(false)
    );
  };

  const playerBody = (
    <div className="space-y-5">
      {/* Top Breadcrumb / Preview Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isPreviewMode ? (
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-800 dark:text-cyan-200 bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-400/35 px-3.5 py-2 rounded-xl">
            <Eye className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
            <span>Pré-visualização Ao Vivo (Formato exato do Aluno)</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => goBack(`/course/${lesson.courseId}?level=${lesson.cefr}&module=${lesson.moduleId}`)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-indigo-300 hover:text-violet-700 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              Voltar • Nível {lesson.cefr} &rsaquo; Unit {lesson.moduleNumber} &rsaquo;{' '}
              <strong className="text-violet-700 dark:text-amber-300">Lesson {lesson.lessonNumber}</strong>
            </span>
          </button>
        )}

        <div className="flex items-center gap-3">
          {!isPreviewMode && (
            <span className="text-xs font-mono text-slate-500 dark:text-indigo-300">
              {saving ? 'Salvando progresso...' : 'Progresso sincronizado'}
            </span>
          )}
          {onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="px-3.5 py-2 rounded-xl bg-rose-100 dark:bg-rose-500/20 hover:bg-rose-200 dark:hover:bg-rose-500/30 border border-rose-300 dark:border-rose-400/40 text-rose-800 dark:text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              Fechar Preview
            </button>
          )}
        </div>
      </div>

      {/* MAIN LESSON HEADER BAR WITH COLORFUL SUBJECT STRIP */}
      {(() => {
        const subjectStrip = getSubjectStripPalette(lesson.theme || lesson.title, lesson.moduleNumber);
        return (
          <div className="rounded-2xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 overflow-hidden shadow-lg dark:shadow-xl">
            <div className={`h-2 w-full bg-gradient-to-r ${subjectStrip.stripBg}`} />
            <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-14 h-11 rounded-xl bg-gradient-to-br ${badgeGradient} flex items-center justify-center font-display font-extrabold text-xl text-white shadow-lg shrink-0`}
                >
                  {lesson.cefr}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white truncate">
                      Unit {lesson.moduleNumber} – {lesson.theme || lesson.title}
                    </h1>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${subjectStrip.badgeBg}`}>
                      Assunto: {lesson.theme || 'Geral'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/85 truncate">
                    Lesson {lesson.lessonNumber}: {lesson.title}
                  </p>
                </div>
              </div>

              {/* Horizontal Green Progresso da Aula Bar */}
              <div className="w-full lg:w-[320px] shrink-0">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700 dark:text-indigo-100">Progresso da Aula</span>
                  <span className="font-display font-extrabold text-sm text-emerald-700 dark:text-white tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-[#252A6E] p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-green-500 to-teal-400 transition-all duration-500"
                    style={{ width: `${Math.max(12, progressPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {completionBanner && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/40 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-900 dark:text-emerald-100">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{completionBanner}</span>
          </div>
          {nextLessonSeed && !isPreviewMode && (
            <button
              type="button"
              onClick={() => navigate(`/lesson/${nextLessonSeed.id}`)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
            >
              Ir para Próxima Aula →
            </button>
          )}
        </div>
      )}

      {/* 2-COLUMN WORKSPACE: Left ~68% Stage + Bottom Cards | Right ~32% 8-Activity Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* ACTIVE ACTIVITY CANVAS */}
          <div className="rounded-2xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 overflow-hidden shadow-lg dark:shadow-2xl">
            {/* 1. VIDEO LESSON (YouTube / Video / Audio / Teacher Poster + Transcription + Safe HTML) */}
            {activeKey === 'video' && (
              <div>
                {/* Media Stage */}
                {youtubeEmbed ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={youtubeEmbed}
                      title={lesson.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : safeDirectVideo ? (
                  <div className="aspect-video w-full bg-black">
                    <video src={safeDirectVideo} controls className="w-full h-full" />
                  </div>
                ) : (
                  <div className="relative aspect-video w-full overflow-hidden bg-[#17124A]">
                    <img
                      src={lessonTeacherImg}
                      alt={lesson.title}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B26] via-[#0A0B26]/15 to-transparent" />
                    {/* On-screen Topic Card matching Image 3 */}
                    <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 max-w-[230px] sm:max-w-[280px] text-left">
                      <span
                        className={`inline-block px-3 py-1 rounded-xl bg-gradient-to-r ${badgeGradient} font-display font-extrabold text-xl sm:text-2xl text-white shadow-lg border border-white/25`}
                      >
                        {lesson.cefr}
                      </span>
                      <div className="mt-2 font-display font-extrabold text-2xl sm:text-3xl text-white leading-tight drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)]">
                        {lesson.title}
                      </div>
                      <div className="mt-1 h-1.5 w-28 rounded-full bg-fuchsia-500" />
                    </div>

                    {/* Player Controls Strip matching Image 3 */}
                    <div className="absolute bottom-0 inset-x-0 bg-[#0A0C29]/90 backdrop-blur-md px-4 py-3 flex items-center gap-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={toggleMainNarration}
                        className="w-9 h-9 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        title={videoNarrating ? 'Pausar explicação' : 'Ouvir explicação da aula'}
                      >
                        {videoNarrating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                      </button>
                      <div className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500 ${
                            videoNarrating ? 'w-3/4' : 'w-1/3'
                          }`}
                        />
                      </div>
                      <span className="text-xs font-mono text-indigo-200 hidden sm:inline">
                        {lesson.estimatedMinutes}:00
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCaptions((v) => !v)}
                        className={`p-1.5 rounded-lg text-xs cursor-pointer ${
                          showCaptions ? 'bg-white text-[#0B0D2C]' : 'bg-white/10 text-indigo-200'
                        }`}
                        title="Alternar Transcrição / Legendas"
                      >
                        <Captions className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Optional Creator MP3 Audio Player */}
                {safeAudioUrl && (
                  <div className="px-5 py-3.5 bg-cyan-50 dark:bg-[#0F123A] border-t border-cyan-200 dark:border-indigo-400/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-800 dark:text-cyan-300 shrink-0">
                      <Headphones className="w-4 h-4" />
                      <span>Áudio da Aula (MP3)</span>
                    </div>
                    <audio controls src={safeAudioUrl} className="w-full sm:max-w-md h-9" />
                  </div>
                )}

                {/* Lesson Intro, Collapsible Transcription & Optional Sanitized HTML */}
                <div className="p-5 sm:p-6 space-y-4">
                  <p className="text-sm text-slate-700 dark:text-indigo-100/90 leading-relaxed">{lesson.introductionPt}</p>

                  {/* Transcription Accordion */}
                  <div className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCaptions((v) => !v)}
                        className="text-xs font-bold text-sky-700 dark:text-cyan-300 hover:text-sky-900 dark:hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {showCaptions ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showCaptions ? 'Ocultar Transcrição' : 'Ver Transcrição da Aula'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => speakEnglish(transcriptText, audioRate)}
                        className="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-500/20 text-xs font-semibold text-violet-800 dark:text-violet-200 hover:bg-violet-200 dark:hover:bg-violet-500/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Ouvir em Inglês</span>
                      </button>
                    </div>
                    {showCaptions && (
                      <p className="mt-3 pt-3 border-t border-slate-200 dark:border-indigo-400/15 text-sm text-slate-700 dark:text-indigo-100/90 whitespace-pre-line leading-relaxed">
                        {transcriptText}
                      </p>
                    )}
                  </div>

                  {/* Creator Optional Sanitized HTML Block (auto-transformed into color-coded interactive sections!) */}
                  {lesson.htmlContent && lesson.htmlContent.trim() && (
                    <div className="space-y-2">
                      <RichLessonHtml html={lesson.htmlContent} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. READING (Sky Blue Accent + Clickable Sentences!) */}
            {activeKey === 'reading' && (
              <div>
                <div className="px-6 py-4 bg-sky-50 dark:bg-sky-500/10 border-b border-sky-200 dark:border-sky-400/25 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase text-sky-700 dark:text-sky-300">
                      READING • LEITURA E COMPREENSÃO
                    </div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                      {lesson.reading.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakEnglish(lesson.reading.passageEn, 0.95)}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Ouvir Texto Completo
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReadingPt((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1D2263] hover:bg-sky-100 dark:hover:bg-[#262C7A] border border-sky-200 dark:border-sky-400/30 text-xs font-semibold text-sky-900 dark:text-indigo-100 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showReadingPt ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showReadingPt ? 'Ocultar Tradução' : 'Tradução PT-BR'}
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="rounded-2xl bg-sky-50/50 dark:bg-[#0D1036] border border-sky-200 dark:border-sky-400/25 p-5 space-y-4">
                    <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Dica: clique em qualquer frase abaixo para ouvir a pronúncia isolada</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 leading-relaxed">
                      {lesson.reading.passageEn
                        .split(/(?<=[.!?])\s+/)
                        .filter(Boolean)
                        .map((sentence, sIdx) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => speakEnglish(sentence, 0.92)}
                            className="text-left text-base sm:text-lg text-slate-900 dark:text-white hover:bg-sky-200/70 dark:hover:bg-sky-500/25 rounded-lg px-1.5 py-0.5 transition-colors cursor-pointer"
                            title="Clique para ouvir esta frase em inglês"
                          >
                            {sentence}
                          </button>
                        ))}
                    </div>
                    {showReadingPt && (
                      <p className="text-sm text-slate-600 dark:text-indigo-200/85 pt-4 border-t border-sky-200 dark:border-indigo-400/20 leading-relaxed whitespace-pre-line">
                        {lesson.reading.translationPt}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3.5">
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Questões de Compreensão
                    </h3>
                    {lesson.reading.questions.map((q) => {
                      const picked = readingAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-2.5"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.question}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt) => {
                              const isPicked = picked === opt;
                              const isRight = opt === q.correctAnswer;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setReadingAnswers((p) => ({ ...p, [q.id]: opt }))}
                                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                                    !picked
                                      ? 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 hover:border-sky-500 dark:hover:border-violet-400 text-slate-800 dark:text-indigo-100'
                                      : isPicked && isRight
                                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold'
                                        : isPicked && !isRight
                                          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 font-semibold'
                                          : isRight
                                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                            : 'bg-slate-100 dark:bg-[#101340] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-300/50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {picked && (
                            <p className="text-xs font-medium text-sky-800 dark:text-cyan-300">{q.explanationPt}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 3. LISTENING (Cyan Accent) */}
            {activeKey === 'listening' && (
              <div>
                <div className="px-6 py-4 bg-cyan-50 dark:bg-cyan-500/10 border-b border-cyan-200 dark:border-cyan-400/25">
                  <div className="font-mono text-xs font-bold uppercase text-cyan-700 dark:text-cyan-300">
                    LISTENING • ÁUDIO E ATIVIDADES
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                    {lesson.listening.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/80 mt-1">
                    {lesson.listening.contextPt}
                  </p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="rounded-2xl bg-cyan-50/50 dark:bg-[#0D1036] border border-cyan-200 dark:border-cyan-400/25 p-5 space-y-4">
                    {safeAudioUrl && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                          Áudio Oficial da Aula (MP3)
                        </div>
                        <audio controls src={safeAudioUrl} className="w-full" />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAudioPlaying(true);
                            speakEnglish(transcriptText, audioRate, () => setAudioPlaying(false));
                          }}
                          className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          {audioPlaying ? 'Reproduzindo...' : 'Ouvir Diálogo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => pauseSpeech()}
                          className="p-2.5 rounded-xl bg-white dark:bg-[#1D2263] hover:bg-slate-100 dark:hover:bg-[#272D7D] border border-slate-200 dark:border-indigo-400/25 text-slate-800 dark:text-white cursor-pointer"
                          title="Pausar"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => resumeSpeech()}
                          className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#1D2263] hover:bg-slate-100 dark:hover:bg-[#272D7D] border border-slate-200 dark:border-indigo-400/25 text-xs font-semibold text-slate-800 dark:text-indigo-100 cursor-pointer"
                        >
                          Continuar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            setAudioPlaying(true);
                            speakEnglish(transcriptText, audioRate, () => setAudioPlaying(false));
                          }}
                          className="p-2.5 rounded-xl bg-white dark:bg-[#1D2263] hover:bg-slate-100 dark:hover:bg-[#272D7D] border border-slate-200 dark:border-indigo-400/25 text-cyan-700 dark:text-cyan-300 cursor-pointer"
                          title="Repetir"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[0.75, 1.0, 1.25].map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setAudioRate(r)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                              audioRate === r
                                ? 'bg-cyan-600 text-white'
                                : 'bg-white dark:bg-[#1A1F5B] border border-slate-200 dark:border-indigo-400/25 text-slate-600 dark:text-indigo-300'
                            }`}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowTranscript((v) => !v)}
                        className="text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:text-cyan-900 dark:hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showTranscript ? 'Ocultar Transcrição' : 'Exibir Transcrição'}
                      </button>
                      {showTranscript && (
                        <p className="mt-3 pt-3 border-t border-cyan-200 dark:border-indigo-400/20 text-sm text-slate-800 dark:text-indigo-100 whitespace-pre-line leading-relaxed">
                          {transcriptText}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {lesson.listening.questions.map((q) => {
                      const picked = listeningAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-2.5"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.question}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt) => {
                              const isPicked = picked === opt;
                              const isRight = opt === q.correctAnswer;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setListeningAnswers((p) => ({ ...p, [q.id]: opt }))}
                                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                                    !picked
                                      ? 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 hover:border-cyan-500 dark:hover:border-violet-400 text-slate-800 dark:text-indigo-100'
                                      : isPicked && isRight
                                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold'
                                        : isPicked && !isRight
                                          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 font-semibold'
                                          : isRight
                                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                            : 'bg-slate-100 dark:bg-[#101340] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-300/50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {picked && (
                            <p className="text-xs font-medium text-cyan-800 dark:text-cyan-300">{q.explanationPt}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. SPEAKING (Emerald Accent — Every phrase card is clickable!) */}
            {activeKey === 'speaking' && (
              <div>
                <div className="px-6 py-4 bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-400/25">
                  <div className="font-mono text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    SPEAKING • PRÁTICA DE CONVERSAÇÃO
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                    Grave e Compare sua Pronúncia
                  </h2>
                </div>

                <div className="p-6 space-y-5">
                  <div className="rounded-2xl bg-emerald-50/60 dark:bg-[#0D1036] border border-emerald-300 dark:border-emerald-400/30 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          Avaliação de Fala (%) & Gravador de Voz
                        </span>
                        <p className="text-xs text-slate-600 dark:text-indigo-200/80">
                          Clique em <strong>Avaliar Fala (%)</strong> em qualquer frase abaixo para ver sua precisão em
                          tempo real.
                        </p>
                      </div>
                      {!recorder.isRecording ? (
                        <button
                          type="button"
                          onClick={recorder.startRecording}
                          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Mic className="w-4 h-4" />
                          Gravar Minha Voz
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={recorder.stopRecording}
                          className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                          Parar Gravação
                        </button>
                      )}
                    </div>
                    {(speechEval.error || recorder.error) && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                        {speechEval.error || recorder.error}
                      </p>
                    )}
                    {recorder.audioUrl && <audio controls src={recorder.audioUrl} className="w-full" />}
                  </div>

                  <div className="space-y-3">
                    {lesson.speaking.phrases.map((ph) => {
                      const isListeningThis = speechEval.isListening && speechEval.activePhraseId === ph.id;
                      const res = speechEval.resultsByPhrase[ph.id];
                      const badgeColor = !res
                        ? ''
                        : res.scorePercent >= 80
                          ? 'bg-emerald-500 text-white'
                          : res.scorePercent >= 55
                            ? 'bg-amber-400 text-[#140D33]'
                            : 'bg-rose-500 text-white';

                      return (
                        <div
                          key={ph.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-2.5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-base font-bold text-slate-900 dark:text-white">"{ph.en}"</p>
                                {res && (
                                  <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-extrabold ${badgeColor}`}>
                                    {res.scorePercent}%
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-indigo-300 mt-0.5">{ph.tipPt}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => speakEnglish(ph.en, 0.95)}
                                className="px-3.5 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 hover:bg-emerald-600 text-emerald-800 dark:text-emerald-200 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                Ouvir Modelo
                              </button>
                              <button
                                type="button"
                                onClick={() => speechEval.evaluatePhrase(ph.id, ph.en)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                  isListeningThis
                                    ? 'bg-rose-600 text-white animate-pulse'
                                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                                }`}
                              >
                                <Mic className="w-3.5 h-3.5" />
                                {isListeningThis ? 'Ouvindo...' : 'Avaliar Fala (%)'}
                              </button>
                            </div>
                          </div>

                          {res && (
                            <div className="rounded-xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/25 p-3 space-y-1.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-indigo-300">
                                <span>
                                  Você disse: <strong className="text-slate-900 dark:text-white">"{res.transcript}"</strong>
                                </span>
                                <span className="font-mono font-bold">{res.scorePercent}% precisão</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {res.words.map((w, wi) => (
                                  <span
                                    key={`${ph.id}-w-${wi}`}
                                    className={`px-2 py-0.5 rounded font-semibold ${
                                      w.matched
                                        ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                                        : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200'
                                    }`}
                                  >
                                    {w.word}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 5. WRITING (Amber Accent) */}
            {activeKey === 'writing' && (
              <div>
                <div className="px-6 py-4 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-400/25">
                  <div className="font-mono text-xs font-bold uppercase text-amber-700 dark:text-amber-300">
                    WRITING • PRODUÇÃO DE TEXTO
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                    Escrita Guiada ({lesson.writing.taskType})
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-indigo-200/90 mt-1">{lesson.writing.promptPt}</p>
                </div>

                <div className="p-6 space-y-4">
                  <textarea
                    rows={6}
                    value={writingText}
                    onChange={(e) => setWritingText(e.target.value)}
                    placeholder="Write your English response here..."
                    className="w-full rounded-2xl bg-slate-50 dark:bg-[#0D1036] border border-slate-300 dark:border-indigo-400/30 focus:border-amber-500 dark:focus:border-violet-400 focus:outline-none p-4 text-sm text-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-mono text-slate-600 dark:text-indigo-300 tabular-nums">
                      Palavras: {wordCount} (mínimo recomendado: {lesson.writing.minWords})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowModelAnswer((v) => !v)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1D2263] hover:bg-slate-200 dark:hover:bg-[#272D7D] border border-slate-200 dark:border-indigo-400/25 text-xs font-semibold text-slate-800 dark:text-indigo-100 cursor-pointer"
                      >
                        {showModelAnswer ? 'Ocultar Modelo' : 'Ver Exemplo Modelo'}
                      </button>
                      <button
                        type="button"
                        disabled={wordCount < 3}
                        onClick={handleSelfCheckWriting}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#140D33] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Verificar Escrita e Modelo
                      </button>
                    </div>
                  </div>

                  {writingCheckFeedback && (
                    <div className="rounded-xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-400/35 p-4 text-sm text-cyan-950 dark:text-cyan-100 whitespace-pre-line">
                      {writingCheckFeedback}
                    </div>
                  )}

                  {showModelAnswer && (
                    <button
                      type="button"
                      onClick={() => speakEnglish(lesson.writing.modelAnswerEn, 0.95)}
                      className="w-full text-left rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/35 p-4 text-sm text-emerald-950 dark:text-emerald-100 hover:border-emerald-500 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300 mb-1">
                        <span>Exemplo Modelo</span>
                        <span className="inline-flex items-center gap-1 normal-case">
                          <Volume2 className="w-3.5 h-3.5" /> Ouvir modelo
                        </span>
                      </div>
                      {lesson.writing.modelAnswerEn}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 6. GRAMMAR (Fuchsia Accent + Clickable Examples!) */}
            {activeKey === 'grammar' && (
              <div>
                <div className="px-6 py-4 bg-fuchsia-50 dark:bg-fuchsia-500/10 border-b border-fuchsia-200 dark:border-fuchsia-400/25">
                  <div className="font-mono text-xs font-bold uppercase text-fuchsia-700 dark:text-fuchsia-300">
                    GRAMMAR • EXPLICAÇÃO E EXERCÍCIOS
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                    {lesson.grammar.title}
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-indigo-200/90 mt-1.5 leading-relaxed">
                    {lesson.grammar.explanationPt}
                  </p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="rounded-2xl bg-gradient-to-r from-fuchsia-600/15 via-violet-600/15 to-amber-500/15 dark:from-fuchsia-600/20 dark:to-violet-600/20 border-2 border-fuchsia-400/50 p-4">
                    <div className="text-[11px] font-mono font-bold uppercase text-fuchsia-800 dark:text-amber-300">
                      Estrutura Gramatical Principal
                    </div>
                    <div className="font-mono text-base font-extrabold text-slate-950 dark:text-white mt-1">
                      {lesson.grammar.structure}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0D1036] border border-emerald-300 dark:border-emerald-400/30 p-4 space-y-2">
                      <div className="text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-400">
                        Afirmativa (+)
                      </div>
                      {lesson.grammar.affirmative.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => speakEnglish(ex, 0.95)}
                          className="w-full text-left text-xs sm:text-sm text-slate-800 dark:text-indigo-100 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-start gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{ex}</span>
                        </button>
                      ))}
                    </div>
                    <div className="rounded-xl bg-rose-50/70 dark:bg-[#0D1036] border border-rose-300 dark:border-rose-400/30 p-4 space-y-2">
                      <div className="text-xs font-extrabold uppercase text-rose-700 dark:text-rose-400">
                        Negativa (-)
                      </div>
                      {lesson.grammar.negative.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => speakEnglish(ex, 0.95)}
                          className="w-full text-left text-xs sm:text-sm text-slate-800 dark:text-indigo-100 hover:text-rose-700 dark:hover:text-rose-300 flex items-start gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                          <span>{ex}</span>
                        </button>
                      ))}
                    </div>
                    <div className="rounded-xl bg-sky-50/70 dark:bg-[#0D1036] border border-sky-300 dark:border-sky-400/30 p-4 space-y-2">
                      <div className="text-xs font-extrabold uppercase text-sky-700 dark:text-cyan-400">
                        Interrogativa (?)
                      </div>
                      {lesson.grammar.interrogative.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => speakEnglish(ex, 0.95)}
                          className="w-full text-left text-xs sm:text-sm text-slate-800 dark:text-indigo-100 hover:text-sky-700 dark:hover:text-cyan-300 flex items-start gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                          <span>{ex}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {lesson.grammar.exercises.map((ex, i) => {
                      const picked = grammarAnswers[ex.id];
                      return (
                        <div
                          key={ex.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-2.5"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {i + 1}. {ex.prompt}
                          </p>
                          <div className="grid grid-cols-1 gap-2">
                            {ex.options.map((opt) => {
                              const isPicked = picked === opt;
                              const isRight = opt === ex.correctAnswer;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setGrammarAnswers((p) => ({ ...p, [ex.id]: opt }))}
                                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                                    !picked
                                      ? 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 hover:border-fuchsia-500 text-slate-800 dark:text-indigo-100'
                                      : isPicked && isRight
                                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold'
                                        : isPicked && !isRight
                                          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 font-semibold'
                                          : isRight
                                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                            : 'bg-slate-100 dark:bg-[#101340] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-300/50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {picked && (
                            <p className="text-xs font-medium text-fuchsia-800 dark:text-cyan-300">{ex.feedbackPt}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 7. VOCABULARY (Indigo Accent) */}
            {activeKey === 'vocabulary' && (
              <div>
                <div className="px-6 py-4 bg-indigo-50 dark:bg-indigo-500/10 border-b border-indigo-200 dark:border-indigo-400/25">
                  <div className="font-mono text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300">
                    VOCABULARY • VOCABULÁRIO E EXPRESSÕES
                  </div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                    Flashcards e Pronúncia da Aula
                  </h2>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {lesson.vocabulary.map((item, vIdx) => {
                      const flipped = Boolean(flippedCards[item.id]);
                      const learned = Boolean(learnedWords[item.id]);
                      const cardTheme = getFlashcardColorTheme(item.partOfSpeech, vIdx);
                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between transition-all shadow-sm ${
                            flipped ? cardTheme.flippedCard : cardTheme.frontCard
                          }`}
                        >
                          <div className={`h-1.5 w-full bg-gradient-to-r ${cardTheme.topStrip}`} />
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div
                              onClick={() => setFlippedCards((p) => ({ ...p, [item.id]: !p[item.id] }))}
                              className="cursor-pointer space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-[11px] font-mono">
                                <span className={`px-2 py-0.5 rounded border font-bold uppercase ${cardTheme.badge}`}>
                                  {item.partOfSpeech}
                                </span>
                                <span className="text-slate-600 dark:text-indigo-200/85">{item.ipa}</span>
                              </div>
                              <div className={`font-display font-extrabold text-xl ${cardTheme.wordColor}`}>
                                {item.word}
                              </div>
                              <div className={`text-sm font-bold ${cardTheme.translationColor}`}>
                                {item.translationPt}
                              </div>
                              {!flipped && (
                                <p className="text-xs text-slate-600 dark:text-indigo-200/85 italic">
                                  "{item.exampleEn}"
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/80 dark:border-white/10">
                              <button
                                type="button"
                                onClick={() => speakEnglish(`${item.word}. ${item.exampleEn}`)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${cardTheme.listenBtn}`}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                Ouvir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMarkWordLearned(item.id, item.word, item.translationPt)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  learned
                                    ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-400/60'
                                    : 'bg-white/75 dark:bg-white/10 hover:bg-violet-600 text-slate-800 dark:text-white hover:text-white border border-slate-300/60 dark:border-white/15'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                {learned ? 'Aprendida' : 'Salvar SRS'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 8. EXERCISES & QUIZ (Rose Accent) */}
            {activeKey === 'exercises' && (
              <div>
                <div className="px-6 py-4 bg-rose-50 dark:bg-rose-500/10 border-b border-rose-200 dark:border-rose-400/25 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase text-rose-700 dark:text-rose-300">
                      EXERCISES • ATIVIDADES E QUIZ
                    </div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white mt-0.5">
                      Fixação Final da Aula
                    </h2>
                  </div>
                  {quizSubmitted && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-400 text-emerald-800 dark:text-emerald-200 font-mono text-sm font-bold">
                      Nota: {quizScorePercent}% ({quizCorrectCount}/{lesson.quiz.length})
                    </span>
                  )}
                </div>

                <div className="p-6 space-y-5">
                  <div className="space-y-3.5">
                    {lesson.quiz.map((q, idx) => {
                      const picked = quizAnswers[q.id] || '';
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-2.5"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {idx + 1}. {q.prompt}
                          </p>
                          {q.options && q.options.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt) => {
                                const isPicked = picked === opt;
                                const isRight = opt === q.correctAnswer;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: opt }))}
                                    className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                                      !quizSubmitted
                                        ? isPicked
                                          ? 'bg-rose-100 dark:bg-violet-600/35 border-rose-500 dark:border-violet-400 text-rose-950 dark:text-white font-semibold'
                                          : 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 text-slate-800 dark:text-indigo-100 hover:border-rose-400'
                                        : isPicked && isRight
                                          ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold'
                                          : isPicked && !isRight
                                            ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 font-semibold'
                                            : isRight
                                              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                              : 'bg-slate-100 dark:bg-[#101340] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-300/50'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={picked}
                              onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                              placeholder="Digite sua resposta em inglês..."
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#15184B] border border-slate-300 dark:border-indigo-400/30 text-sm text-slate-900 dark:text-white"
                            />
                          )}
                          {quizSubmitted && (
                            <p className="text-xs font-medium text-sky-800 dark:text-cyan-300">
                              Gabarito: <strong>{q.correctAnswer}</strong> — {q.explanationPt}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuizSubmitted(true);
                        void persistActivity('exercises', true, quizScorePercent);
                        setCompletionBanner(
                          `Quiz corrigido (${quizScorePercent}%)! Aula concluída e registrada no seu progresso.`
                        );
                      }}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:brightness-105 text-[#052116] font-display font-extrabold text-sm cursor-pointer shadow-lg shadow-emerald-600/25"
                    >
                      Corrigir Quiz e Concluir Aula
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PER-BLOCK UNLIMITED NATIVE ENGLISH TTS AUDIOS + OPTIONAL BLOCK HTML (available on ALL 8 blocks) */}
            {(activeSectionTtsClips.length > 0 || activeSectionHtml) && (
              <div className="px-6 pb-6 space-y-4 border-t border-slate-200 dark:border-indigo-400/15 pt-5">
                {activeSectionTtsClips.length > 0 && (
                  <TtsAudioDeck
                    clips={activeSectionTtsClips}
                    title={`Áudios Nativos em Inglês — ${
                      visibleActivities.find((a) => a.key === activeKey)?.title || activeKey
                    }`}
                  />
                )}
                {activeSectionHtml && (
                  <div className="space-y-2">
                    <RichLessonHtml html={activeSectionHtml} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BOTTOM 2-CARD STRIP — Distinct Color-Coded Headers: Objetivos (Emerald) & Materiais (Sky) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Objetivos da Aula */}
            <div className="rounded-2xl bg-white dark:bg-[#131645] border border-emerald-200 dark:border-emerald-400/25 overflow-hidden shadow-md dark:shadow-xl">
              <div className="px-5 py-3.5 bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200 dark:border-emerald-400/20">
                <h3 className="font-display font-bold text-base text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
                  <span>Objetivos da Aula</span>
                </h3>
              </div>
              <div className="p-5">
                <ul className="space-y-2.5">
                  {lesson.objectivesPt.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-indigo-100/90"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white dark:text-[#052116] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Materiais da Aula */}
            <div className="rounded-2xl bg-white dark:bg-[#131645] border border-sky-200 dark:border-sky-400/25 overflow-hidden shadow-md dark:shadow-xl">
              <div className="px-5 py-3.5 bg-sky-50 dark:bg-sky-500/10 border-b border-sky-200 dark:border-sky-400/20">
                <h3 className="font-display font-bold text-base text-sky-900 dark:text-sky-200 flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-sky-600 dark:text-sky-300" />
                  <span>Materiais da Aula</span>
                </h3>
              </div>
              <div className="p-5 space-y-2">
                <button
                  type="button"
                  onClick={() => downloadLessonWorksheetPdf(lesson)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1036] hover:bg-rose-50 dark:hover:bg-[#1B1F5E] border border-slate-200 dark:border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white">
                    <span className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    Worksheet (PDF)
                  </span>
                  <Download className="w-4 h-4 text-slate-500 dark:text-indigo-300 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => downloadLessonReadingTxt(lesson)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1036] hover:bg-sky-50 dark:hover:bg-[#1B1F5E] border border-slate-200 dark:border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white">
                    <span className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    Texto da Leitura
                  </span>
                  <Download className="w-4 h-4 text-slate-500 dark:text-indigo-300 shrink-0" />
                </button>

                {safeAudioUrl ? (
                  <a
                    href={safeAudioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1036] hover:bg-violet-50 dark:hover:bg-[#1B1F5E] border border-slate-200 dark:border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white">
                      <span className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4" />
                      </span>
                      Áudio (MP3)
                    </span>
                    <Download className="w-4 h-4 text-slate-500 dark:text-indigo-300 shrink-0" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => speakEnglish(transcriptText, audioRate)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1036] hover:bg-violet-50 dark:hover:bg-[#1B1F5E] border border-slate-200 dark:border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white">
                      <span className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4" />
                      </span>
                      Áudio (MP3 / Narração)
                    </span>
                    <Volume2 className="w-4 h-4 text-slate-500 dark:text-indigo-300 shrink-0" />
                  </button>
                )}

                {(lesson.materials || [])
                  .filter((m) => m.url && isSafeHttpUrl(m.url) && !isYouTubeSearchUrl(m.url))
                  .map((m) => (
                    <a
                      key={`${m.label}-${m.url}`}
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-cyan-50/70 dark:bg-[#0D1036] hover:bg-cyan-100 dark:hover:bg-[#1B1F5E] border border-cyan-300 dark:border-cyan-400/25 flex items-center justify-between gap-3 text-left transition-colors"
                    >
                      <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-cyan-800 dark:text-cyan-200 truncate">
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        <span className="truncate">{m.label}</span>
                      </span>
                      <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
                    </a>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Color-Coded Modular Vertical Activity Cards + "Próxima Atividade →" */}
        <div className="xl:col-span-4 space-y-3">
          <div className="rounded-2xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 p-3.5 space-y-2.5 shadow-lg dark:shadow-xl">
            {visibleActivities.map((act) => {
              const Icon = act.icon;
              const isActive = activeKey === act.key;
              const isDone = completedActivities.includes(act.key);
              const hasExtras =
                Boolean(lesson.sectionHtml?.[act.key]?.trim()) ||
                Boolean(lesson.ttsAudios?.some((c) => c.section === act.key));
              return (
                <button
                  key={act.key}
                  type="button"
                  onClick={() => void persistActivity(act.key)}
                  className={`w-full px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                    isActive
                      ? `bg-gradient-to-r ${act.activeGradient} border-white/30 text-white shadow-lg`
                      : 'bg-slate-50 dark:bg-[#0E1138] hover:bg-slate-100 dark:hover:bg-[#191E59] border-slate-200 dark:border-indigo-400/25 text-slate-800 dark:text-indigo-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : act.idleIconClass
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-display font-bold text-sm leading-tight ${
                            isActive ? 'text-white' : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {act.title}
                        </span>
                        {hasExtras && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                            }`}
                          >
                            +Interativo
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          isActive ? 'text-white/90' : 'text-slate-500 dark:text-indigo-300/85'
                        }`}
                      >
                        {act.subtitle}
                      </div>
                    </div>
                  </div>

                  {isDone ? (
                    <span className="w-6 h-6 rounded-full bg-emerald-400 text-[#052116] flex items-center justify-center shrink-0 shadow">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span
                      className={`w-5 h-5 rounded-full border-2 shrink-0 ${
                        isActive ? 'border-white/60' : 'border-slate-300 dark:border-indigo-400/45'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNextActivity}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 text-white font-display font-extrabold text-base shadow-[0_0_30px_-6px_rgba(168,85,247,0.6)] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{activeIdx < visibleActivities.length - 1 ? 'Próxima Atividade' : 'Concluir Aula'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );

  if (isPreviewMode) {
    return (
      <div className="bg-[var(--fi-bg)] text-[var(--fi-text)] p-4 sm:p-6 rounded-3xl border border-[var(--fi-border)] shadow-2xl">
        {playerBody}
      </div>
    );
  }

  return <AppLayout>{playerBody}</AppLayout>;
}
