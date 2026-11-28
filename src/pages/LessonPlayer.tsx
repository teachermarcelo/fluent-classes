import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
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
import { pauseSpeech, resumeSpeech, speakEnglish, stopSpeech, useVoiceRecorder } from '../utils/speech';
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
}> = [
  { key: 'video', stepNum: 1, title: 'Video Lesson', subtitle: 'Aula principal (Explicação)', icon: PlayCircle },
  { key: 'reading', stepNum: 2, title: 'Reading', subtitle: 'Leitura e compreensão', icon: BookOpen },
  { key: 'listening', stepNum: 3, title: 'Listening', subtitle: 'Áudio e atividades', icon: Headphones },
  { key: 'speaking', stepNum: 4, title: 'Speaking', subtitle: 'Prática de conversação', icon: Mic },
  { key: 'writing', stepNum: 5, title: 'Writing', subtitle: 'Produção de texto', icon: PenTool },
  { key: 'grammar', stepNum: 6, title: 'Grammar', subtitle: 'Explicação e exercícios', icon: GraduationCap },
  { key: 'vocabulary', stepNum: 7, title: 'Vocabulary', subtitle: 'Vocabulário e expressões', icon: Languages },
  { key: 'exercises', stepNum: 8, title: 'Exercises', subtitle: 'Atividades e Quiz', icon: Gamepad2 },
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
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<string | null>(null);

  const recorder = useVoiceRecorder();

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
    setAiFeedback(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setCompletionBanner(null);
    setVideoNarrating(false);
    setAudioPlaying(false);
    stopSpeech();
    return () => stopSpeech();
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
        <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-8 text-center">
          <p className="text-indigo-200">Não encontramos a aula solicitada ({lessonId}).</p>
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
        <div className="max-w-3xl mx-auto rounded-3xl bg-gradient-to-b from-[#1E145A] to-[#121442] border-2 border-violet-400/45 p-7 sm:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-amber-300" />
          </div>

          <div className="space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-300">
              CONTEÚDO EXCLUSIVO PARA ASSINANTES
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              Desbloqueie todas as aulas por R$ 29,90/mês
            </h2>
            <p className="text-sm sm:text-base text-indigo-200/90 max-w-xl mx-auto leading-relaxed">
              Na conta gratuita você pode assistir às <strong>3 primeiras aulas do Nível A1</strong> para conhecer toda
              a plataforma. Assine agora para liberar os 6 níveis (A1 ao C2), Business, Biblical, Kids e Certificados em
              PDF.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={checkoutBusy}
              onClick={() => void startDirectCheckout()}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-xl shadow-amber-500/30 cursor-pointer disabled:opacity-60"
            >
              <CreditCard className="w-5 h-5" />
              <span>{checkoutBusy ? 'Abrindo Checkout...' : 'Assinar Agora — Ir para Checkout →'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/course/english-master-journey?level=A1')}
              className="w-full sm:w-auto px-5 py-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-indigo-400/30 text-indigo-100 text-sm font-semibold cursor-pointer"
            >
              Ver minhas 3 aulas grátis do A1
            </button>
          </div>

          <div className="pt-4 border-t border-indigo-400/20">
            <div className="text-xs font-semibold text-indigo-300 mb-2.5">Aulas liberadas gratuitamente no Nível A1:</div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from(FREE_TRIAL_A1_LESSON_IDS).map((freeId, idx) => (
                <button
                  key={freeId}
                  type="button"
                  onClick={() => navigate(`/lesson/${freeId}`)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-bold cursor-pointer"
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

  const handleAiWritingFeedback = async () => {
    if (isPreviewMode) {
      setAiFeedback('No modo de visualização do aluno, o Assistente de IA analisa gramática, vocabulário e clareza do texto.');
      return;
    }
    setAiLoading(true);
    setAiFeedback(null);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/correct-writing', {
        method: 'POST',
        body: {
          text: writingText,
          promptEn: lesson.writing.promptEn,
          cefrLevel: lesson.cefr,
        },
      });
      setAiFeedback(res.reply);
      await refreshDashboard();
    } catch (err) {
      setAiFeedback(err instanceof Error ? err.message : 'Não foi possível corrigir o texto agora.');
    } finally {
      setAiLoading(false);
    }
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
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-200 bg-cyan-500/15 border border-cyan-400/35 px-3.5 py-2 rounded-xl">
            <Eye className="w-4 h-4 text-cyan-300" />
            <span>Pré-visualização Ao Vivo (Formato exato do Aluno)</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate(`/course/${lesson.courseId}`)}
            className="inline-flex items-center gap-1.5 text-sm text-indigo-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              Meu Curso &rsaquo; Nível {lesson.cefr} &rsaquo; Unit {lesson.moduleNumber} &rsaquo;{' '}
              <strong className="text-amber-300">Lesson {lesson.lessonNumber}</strong>
            </span>
          </button>
        )}

        <div className="flex items-center gap-3">
          {!isPreviewMode && (
            <span className="text-xs font-mono text-indigo-300">
              {saving ? 'Salvando progresso...' : 'Progresso sincronizado'}
            </span>
          )}
          {onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              Fechar Preview
            </button>
          )}
        </div>
      </div>

      {/* MAIN LESSON HEADER BAR — Matching Reference Image 3 */}
      <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-14 h-11 rounded-xl bg-gradient-to-br ${badgeGradient} flex items-center justify-center font-display font-extrabold text-xl text-white shadow-lg shrink-0`}
          >
            {lesson.cefr}
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-white truncate">
              Unit {lesson.moduleNumber} – {lesson.theme || lesson.title}
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200/85 truncate">
              Lesson {lesson.lessonNumber}: {lesson.title}
            </p>
          </div>
        </div>

        {/* Horizontal Green Progresso da Aula Bar */}
        <div className="w-full lg:w-[320px] shrink-0">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-indigo-100">Progresso da Aula</span>
            <span className="font-display font-extrabold text-sm text-white tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-3 rounded-full bg-[#252A6E] p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-green-400 to-teal-300 transition-all duration-500"
              style={{ width: `${Math.max(12, progressPct)}%` }}
            />
          </div>
        </div>
      </div>

      {completionBanner && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-100">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{completionBanner}</span>
          </div>
          {nextLessonSeed && !isPreviewMode && (
            <button
              type="button"
              onClick={() => navigate(`/lesson/${nextLessonSeed.id}`)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#052116] font-bold text-xs cursor-pointer"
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
          <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 overflow-hidden shadow-2xl">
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
                  <div className="px-5 py-3.5 bg-[#0F123A] border-t border-indigo-400/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-300 shrink-0">
                      <Headphones className="w-4 h-4" />
                      <span>Áudio da Aula (MP3)</span>
                    </div>
                    <audio controls src={safeAudioUrl} className="w-full sm:max-w-md h-9" />
                  </div>
                )}

                {/* Lesson Intro, Collapsible Transcription & Optional Sanitized HTML */}
                <div className="p-5 sm:p-6 space-y-4">
                  <p className="text-sm text-indigo-100/90 leading-relaxed">{lesson.introductionPt}</p>

                  {/* Transcription Accordion */}
                  <div className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCaptions((v) => !v)}
                        className="text-xs font-bold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {showCaptions ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showCaptions ? 'Ocultar Transcrição' : 'Ver Transcrição da Aula'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => speakEnglish(transcriptText, audioRate)}
                        className="text-xs font-semibold text-violet-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Ouvir em Inglês</span>
                      </button>
                    </div>
                    {showCaptions && (
                      <p className="mt-3 pt-3 border-t border-indigo-400/15 text-sm text-indigo-100/90 whitespace-pre-line leading-relaxed">
                        {transcriptText}
                      </p>
                    )}
                  </div>

                  {/* Creator Optional Sanitized HTML Block (supports interactive [tts ...] audio buttons) */}
                  {lesson.htmlContent && lesson.htmlContent.trim() && (
                    <div className="rounded-xl bg-[#0D1036] border border-violet-400/30 p-5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-violet-300 mb-2">
                        Conteúdo Complementar da Aula
                      </div>
                      <RichLessonHtml html={lesson.htmlContent} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. READING */}
            {activeKey === 'reading' && (
              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs uppercase text-cyan-300">READING • LEITURA E COMPREENSÃO</div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                      {lesson.reading.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakEnglish(lesson.reading.passageEn, 0.95)}
                      className="px-3 py-2 rounded-xl bg-violet-600/25 hover:bg-violet-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Ouvir Texto
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReadingPt((v) => !v)}
                      className="px-3 py-2 rounded-xl bg-[#1D2263] hover:bg-[#262C7A] text-xs text-indigo-100 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showReadingPt ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showReadingPt ? 'Ocultar Tradução' : 'Tradução PT-BR'}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-5 space-y-4">
                  <p className="text-base sm:text-lg text-white leading-relaxed whitespace-pre-line">
                    {lesson.reading.passageEn}
                  </p>
                  {showReadingPt && (
                    <p className="text-sm text-indigo-200/85 pt-4 border-t border-indigo-400/20 leading-relaxed whitespace-pre-line">
                      {lesson.reading.translationPt}
                    </p>
                  )}
                </div>

                <div className="space-y-3.5">
                  <h3 className="font-display font-bold text-base text-white">Questões de Compreensão</h3>
                  {lesson.reading.questions.map((q) => {
                    const picked = readingAnswers[q.id];
                    return (
                      <div key={q.id} className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-2.5">
                        <p className="text-sm font-semibold text-white">{q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const isPicked = picked === opt;
                            const isRight = opt === q.correctAnswer;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setReadingAnswers((p) => ({ ...p, [q.id]: opt }))}
                                className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                                  !picked
                                    ? 'bg-[#15184B] border-indigo-400/25 hover:border-violet-400 text-indigo-100'
                                    : isPicked && isRight
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                      : isPicked && !isRight
                                        ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                                        : isRight
                                          ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                                          : 'bg-[#101340] border-indigo-400/10 text-indigo-300/50'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {picked && <p className="text-xs text-cyan-300">{q.explanationPt}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. LISTENING */}
            {activeKey === 'listening' && (
              <div className="p-6 space-y-5">
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-300">LISTENING • ÁUDIO E ATIVIDADES</div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                    {lesson.listening.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-indigo-200/80 mt-1">{lesson.listening.contextPt}</p>
                </div>

                <div className="rounded-2xl bg-[#0D1036] border border-indigo-400/25 p-5 space-y-4">
                  {safeAudioUrl && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-amber-300">Áudio Oficial da Aula (MP3)</div>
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
                        className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {audioPlaying ? 'Reproduzindo...' : 'Ouvir Diálogo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => pauseSpeech()}
                        className="p-2.5 rounded-xl bg-[#1D2263] hover:bg-[#272D7D] text-white cursor-pointer"
                        title="Pausar"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resumeSpeech()}
                        className="px-3 py-2.5 rounded-xl bg-[#1D2263] hover:bg-[#272D7D] text-xs text-indigo-100 cursor-pointer"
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
                        className="p-2.5 rounded-xl bg-[#1D2263] hover:bg-[#272D7D] text-cyan-300 cursor-pointer"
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
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                            audioRate === r
                              ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                              : 'bg-[#1A1F5B] text-indigo-300'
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
                      className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showTranscript ? 'Ocultar Transcrição' : 'Exibir Transcrição'}
                    </button>
                    {showTranscript && (
                      <p className="mt-3 pt-3 border-t border-indigo-400/20 text-sm text-indigo-100 whitespace-pre-line leading-relaxed">
                        {transcriptText}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3.5">
                  {lesson.listening.questions.map((q) => {
                    const picked = listeningAnswers[q.id];
                    return (
                      <div key={q.id} className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-2.5">
                        <p className="text-sm font-semibold text-white">{q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const isPicked = picked === opt;
                            const isRight = opt === q.correctAnswer;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => setListeningAnswers((p) => ({ ...p, [q.id]: opt }))}
                                className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                                  !picked
                                    ? 'bg-[#15184B] border-indigo-400/25 hover:border-violet-400 text-indigo-100'
                                    : isPicked && isRight
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                      : isPicked && !isRight
                                        ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                                        : isRight
                                          ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                                          : 'bg-[#101340] border-indigo-400/10 text-indigo-300/50'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {picked && <p className="text-xs text-cyan-300">{q.explanationPt}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. SPEAKING */}
            {activeKey === 'speaking' && (
              <div className="p-6 space-y-5">
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-300">SPEAKING • PRÁTICA DE CONVERSAÇÃO</div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                    Grave e Compare sua Pronúncia
                  </h2>
                </div>

                <div className="rounded-2xl bg-[#0D1036] border border-violet-400/30 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-bold text-white">Gravador de Voz do Aluno</span>
                    {!recorder.isRecording ? (
                      <button
                        type="button"
                        onClick={recorder.startRecording}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        Gravar Minha Voz
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={recorder.stopRecording}
                        className="px-4 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Parar Gravação
                      </button>
                    )}
                  </div>
                  {recorder.error && <p className="text-xs text-rose-300">{recorder.error}</p>}
                  {recorder.audioUrl && <audio controls src={recorder.audioUrl} className="w-full" />}
                </div>

                <div className="space-y-2.5">
                  {lesson.speaking.phrases.map((ph) => (
                    <div
                      key={ph.id}
                      className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-base font-semibold text-white">"{ph.en}"</p>
                        <p className="text-xs text-indigo-300 mt-0.5">{ph.tipPt}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglish(ph.en, 0.95)}
                        className="px-3.5 py-2 rounded-xl bg-violet-600/25 hover:bg-violet-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir Modelo
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. WRITING */}
            {activeKey === 'writing' && (
              <div className="p-6 space-y-4">
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-300">WRITING • PRODUÇÃO DE TEXTO</div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                    Escrita Guiada ({lesson.writing.taskType})
                  </h2>
                  <p className="text-sm text-indigo-200/90 mt-1">{lesson.writing.promptPt}</p>
                </div>

                <textarea
                  rows={6}
                  value={writingText}
                  onChange={(e) => setWritingText(e.target.value)}
                  placeholder="Write your English response here..."
                  className="w-full rounded-2xl bg-[#0D1036] border border-indigo-400/30 focus:border-violet-400 focus:outline-none p-4 text-sm text-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-indigo-300 tabular-nums">
                    Palavras: {wordCount} (mínimo recomendado: {lesson.writing.minWords})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-[#1D2263] hover:bg-[#272D7D] text-xs font-semibold text-indigo-100 cursor-pointer"
                    >
                      {showModelAnswer ? 'Ocultar Modelo' : 'Ver Exemplo Modelo'}
                    </button>
                    <button
                      type="button"
                      disabled={aiLoading || wordCount < 3}
                      onClick={handleAiWritingFeedback}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="w-4 h-4" />
                      {aiLoading ? 'Corrigindo...' : 'Corrigir com IA'}
                    </button>
                  </div>
                </div>

                {showModelAnswer && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-4 text-sm text-emerald-100">
                    <div className="text-xs font-bold uppercase text-emerald-300 mb-1">Exemplo Modelo</div>
                    {lesson.writing.modelAnswerEn}
                  </div>
                )}

                {aiFeedback && (
                  <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 p-4 text-sm text-cyan-100 whitespace-pre-line">
                    {aiFeedback}
                  </div>
                )}
              </div>
            )}

            {/* 6. GRAMMAR */}
            {activeKey === 'grammar' && (
              <div className="p-6 space-y-5">
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-300">GRAMMAR • EXPLICAÇÃO E EXERCÍCIOS</div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                    {lesson.grammar.title}
                  </h2>
                  <p className="text-sm text-indigo-200/90 mt-1.5 leading-relaxed">{lesson.grammar.explanationPt}</p>
                </div>

                <div className="rounded-2xl bg-violet-600/20 border border-violet-400/40 p-4">
                  <div className="text-[11px] font-mono uppercase text-amber-300">Estrutura Gramatical</div>
                  <div className="font-mono text-base font-bold text-white mt-1">{lesson.grammar.structure}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase text-emerald-400">Afirmativa (+)</div>
                    {lesson.grammar.affirmative.map((ex) => (
                      <p key={ex} className="text-xs sm:text-sm text-indigo-100">{ex}</p>
                    ))}
                  </div>
                  <div className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase text-rose-400">Negativa (-)</div>
                    {lesson.grammar.negative.map((ex) => (
                      <p key={ex} className="text-xs sm:text-sm text-indigo-100">{ex}</p>
                    ))}
                  </div>
                  <div className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-1.5">
                    <div className="text-xs font-bold uppercase text-cyan-400">Interrogativa (?)</div>
                    {lesson.grammar.interrogative.map((ex) => (
                      <p key={ex} className="text-xs sm:text-sm text-indigo-100">{ex}</p>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {lesson.grammar.exercises.map((ex, i) => {
                    const picked = grammarAnswers[ex.id];
                    return (
                      <div key={ex.id} className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-2.5">
                        <p className="text-sm font-semibold text-white">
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
                                className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                                  !picked
                                    ? 'bg-[#15184B] border-indigo-400/25 hover:border-violet-400 text-indigo-100'
                                    : isPicked && isRight
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                      : isPicked && !isRight
                                        ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                                        : isRight
                                          ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                                          : 'bg-[#101340] border-indigo-400/10 text-indigo-300/50'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {picked && <p className="text-xs text-cyan-300">{ex.feedbackPt}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. VOCABULARY */}
            {activeKey === 'vocabulary' && (
              <div className="p-6 space-y-4">
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-300">VOCABULARY • VOCABULÁRIO E EXPRESSÕES</div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                    Flashcards e Pronúncia da Aula
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {lesson.vocabulary.map((item) => {
                    const flipped = Boolean(flippedCards[item.id]);
                    const learned = Boolean(learnedWords[item.id]);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 flex flex-col justify-between gap-3"
                      >
                        <div
                          onClick={() => setFlippedCards((p) => ({ ...p, [item.id]: !p[item.id] }))}
                          className="cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-violet-300 uppercase">{item.partOfSpeech}</span>
                            <span className="text-indigo-300/80">{item.ipa}</span>
                          </div>
                          <div className="font-display font-extrabold text-lg text-white">{item.word}</div>
                          <div className="text-xs text-cyan-300 font-semibold">{item.translationPt}</div>
                          {!flipped && <p className="text-xs text-indigo-200/80 italic">"{item.exampleEn}"</p>}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-indigo-400/15">
                          <button
                            type="button"
                            onClick={() => speakEnglish(`${item.word}. ${item.exampleEn}`)}
                            className="px-3 py-1.5 rounded-lg bg-[#1D2263] hover:bg-violet-600 text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Ouvir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMarkWordLearned(item.id, item.word, item.translationPt)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              learned
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                : 'bg-violet-600/25 hover:bg-violet-600 text-violet-100'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {learned ? 'Aprendida' : 'Salvar SRS'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 8. EXERCISES & QUIZ */}
            {activeKey === 'exercises' && (
              <div className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs uppercase text-cyan-300">EXERCISES • ATIVIDADES E QUIZ</div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
                      Fixação Final da Aula
                    </h2>
                  </div>
                  {quizSubmitted && (
                    <span className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono text-sm font-bold">
                      Nota: {quizScorePercent}% ({quizCorrectCount}/{lesson.quiz.length})
                    </span>
                  )}
                </div>

                <div className="space-y-3.5">
                  {lesson.quiz.map((q, idx) => {
                    const picked = quizAnswers[q.id] || '';
                    return (
                      <div key={q.id} className="rounded-xl bg-[#0D1036] border border-indigo-400/20 p-4 space-y-2.5">
                        <p className="text-sm font-semibold text-white">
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
                                  className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                                    !quizSubmitted
                                      ? isPicked
                                        ? 'bg-violet-600/35 border-violet-400 text-white font-semibold'
                                        : 'bg-[#15184B] border-indigo-400/25 text-indigo-100 hover:border-violet-400'
                                      : isPicked && isRight
                                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                        : isPicked && !isRight
                                          ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                                          : isRight
                                            ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                                            : 'bg-[#101340] border-indigo-400/10 text-indigo-300/50'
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
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#15184B] border border-indigo-400/30 text-sm text-white"
                          />
                        )}
                        {quizSubmitted && (
                          <p className="text-xs text-cyan-300">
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
            )}

            {/* PER-BLOCK UNLIMITED NATIVE ENGLISH TTS AUDIOS + OPTIONAL BLOCK HTML (available on ALL 8 blocks) */}
            {(activeSectionTtsClips.length > 0 || activeSectionHtml) && (
              <div className="px-6 pb-6 space-y-4 border-t border-indigo-400/15 pt-5">
                {activeSectionTtsClips.length > 0 && (
                  <TtsAudioDeck
                    clips={activeSectionTtsClips}
                    title={`Áudios Nativos em Inglês — ${
                      visibleActivities.find((a) => a.key === activeKey)?.title || activeKey
                    }`}
                  />
                )}
                {activeSectionHtml && (
                  <div className="rounded-xl bg-[#0D1036] border border-cyan-400/25 p-5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 mb-2">
                      Material Interativo deste Bloco
                    </div>
                    <RichLessonHtml html={activeSectionHtml} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BOTTOM 2-CARD STRIP — Objetivos da Aula & Materiais da Aula (Matching Reference Image 3!) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Objetivos da Aula */}
            <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-5 shadow-xl">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 mb-3.5">
                <Target className="w-5 h-5 text-violet-300" />
                <span>Objetivos da Aula</span>
              </h3>
              <ul className="space-y-2.5">
                {lesson.objectivesPt.map((obj) => (
                  <li key={obj} className="flex items-start gap-2.5 text-xs sm:text-sm text-indigo-100/90">
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-[#052116] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Materiais da Aula */}
            <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-5 shadow-xl">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2 mb-3.5">
                <FolderOpen className="w-5 h-5 text-violet-300" />
                <span>Materiais da Aula</span>
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => downloadLessonWorksheetPdf(lesson)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] hover:bg-[#1B1F5E] border border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-white">
                    <span className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </span>
                    Worksheet (PDF)
                  </span>
                  <Download className="w-4 h-4 text-indigo-300 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => downloadLessonReadingTxt(lesson)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] hover:bg-[#1B1F5E] border border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-white">
                    <span className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    Texto da Leitura
                  </span>
                  <Download className="w-4 h-4 text-indigo-300 shrink-0" />
                </button>

                {safeAudioUrl ? (
                  <a
                    href={safeAudioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] hover:bg-[#1B1F5E] border border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-white">
                      <span className="w-7 h-7 rounded-lg bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4" />
                      </span>
                      Áudio (MP3)
                    </span>
                    <Download className="w-4 h-4 text-indigo-300 shrink-0" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => speakEnglish(transcriptText, audioRate)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] hover:bg-[#1B1F5E] border border-indigo-400/20 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-white">
                      <span className="w-7 h-7 rounded-lg bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                        <Headphones className="w-4 h-4" />
                      </span>
                      Áudio (MP3 / Narração)
                    </span>
                    <Volume2 className="w-4 h-4 text-indigo-300 shrink-0" />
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] hover:bg-[#1B1F5E] border border-cyan-400/25 flex items-center justify-between gap-3 text-left transition-colors"
                    >
                      <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-cyan-200 truncate">
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        <span className="truncate">{m.label}</span>
                      </span>
                      <Download className="w-4 h-4 text-cyan-300 shrink-0" />
                    </a>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Modular Vertical Activity Cards + Glowing "Próxima Atividade →" Button */}
        <div className="xl:col-span-4 space-y-3">
          <div className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-3.5 space-y-2.5 shadow-xl">
            {visibleActivities.map((act) => {
              const Icon = act.icon;
              const isActive = activeKey === act.key;
              const isDone = completedActivities.includes(act.key);
              return (
                <button
                  key={act.key}
                  type="button"
                  onClick={() => void persistActivity(act.key)}
                  className={`w-full px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 border-violet-300/70 text-white shadow-lg shadow-violet-700/40'
                      : 'bg-[#0E1138] hover:bg-[#191E59] border-indigo-400/25 text-indigo-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-[#1A1F5B] text-indigo-200'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-white leading-tight">{act.title}</div>
                      <div className={`text-[11px] truncate mt-0.5 ${isActive ? 'text-purple-100' : 'text-indigo-300/85'}`}>
                        {act.subtitle}
                      </div>
                    </div>
                  </div>

                  {isDone ? (
                    <span className="w-6 h-6 rounded-full bg-emerald-400 text-[#052116] flex items-center justify-center shrink-0 shadow">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-5 h-5 rounded-full border-2 border-indigo-400/45 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNextActivity}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 text-white font-display font-extrabold text-base shadow-[0_0_35px_-6px_rgba(168,85,247,0.7)] flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{activeIdx < visibleActivities.length - 1 ? 'Próxima Atividade' : 'Concluir Aula'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );

  if (isPreviewMode) {
    return <div className="bg-[#0B0D2C] text-slate-100 p-4 sm:p-6 rounded-3xl">{playerBody}</div>;
  }

  return <AppLayout>{playerBody}</AppLayout>;
}
