import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { ALL_LESSONS_LIST, getFullLesson } from '../data/curriculum/lessonEngine';
import { apiRequest } from '../lib/api';
import { pauseSpeech, resumeSpeech, speakEnglish, stopSpeech, useVoiceRecorder } from '../utils/speech';

const STEP_LABELS = [
  '1. Introdução',
  '2. Objetivos',
  '3. Warm-up',
  '4. Vocabulary Lab',
  '5. Pronúncia',
  '6. Reading Practice',
  '7. Listening Practice',
  '8. Grammar Lab',
  '9. Exercícios de Gramática',
  '10. Speaking Practice',
  '11. Writing Practice',
  '12. Atividade Interativa',
  '13. Quiz da Aula',
  '14. Resumo',
  '15. Conclusão',
];

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const { dashboard, customLessons, navigate, refreshDashboard } = useAuth();

  const customOverride = useMemo(
    () => customLessons.find((c) => c.id === lessonId),
    [customLessons, lessonId]
  );
  const lesson = useMemo(() => getFullLesson(lessonId, customOverride), [lessonId, customOverride]);

  const savedProgress = useMemo(
    () => dashboard?.lessonProgress.find((p) => p.lessonId === lessonId),
    [dashboard?.lessonProgress, lessonId]
  );

  const [step, setStep] = useState<number>(savedProgress?.currentStep || 1);
  const [completedSteps, setCompletedSteps] = useState<number[]>(savedProgress?.completedSteps || []);
  const [saving, setSaving] = useState(false);

  // Interactive states per step
  const [warmUpAnswer, setWarmUpAnswer] = useState<string>('');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [learnedWords, setLearnedWords] = useState<Record<string, boolean>>({});
  const [showReadingPt, setShowReadingPt] = useState(false);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [audioRate, setAudioRate] = useState<number>(1.0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [grammarAnswers, setGrammarAnswers] = useState<Record<string, string>>({});
  const [writingText, setWritingText] = useState('');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Interactive step 12 states
  const [orderedPicked, setOrderedPicked] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);

  // Quiz step 13 states
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);

  const recorder = useVoiceRecorder();

  useEffect(() => {
    setStep(savedProgress?.currentStep || 1);
    setCompletedSteps(savedProgress?.completedSteps || []);
    setWarmUpAnswer('');
    setReadingAnswers({});
    setListeningAnswers({});
    setGrammarAnswers({});
    setWritingText('');
    setAiFeedback(null);
    setOrderedPicked([]);
    setMatchedPairs({});
    setQuizAnswers({});
    setQuizSubmitted(false);
    setCompletionMessage(null);
    stopSpeech();
    return () => stopSpeech();
  }, [lessonId]);

  if (!lesson) {
    return (
      <AppLayout title="Aula não encontrada">
        <div className="rounded-2xl bg-[#0D1429] border border-slate-800 p-8 text-center">
          <p className="text-slate-300">Não encontramos a aula solicitada ({lessonId}).</p>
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

  const persistProgress = async (nextStep: number, markComplete = false, quizScorePct?: number) => {
    const updatedSteps = Array.from(new Set([...completedSteps, step, nextStep])).sort((a, b) => a - b);
    setCompletedSteps(updatedSteps);
    setStep(nextStep);
    stopSpeech();
    setAudioPlaying(false);

    if (!dashboard) return;
    setSaving(true);
    try {
      await apiRequest('/api/progress/lesson', {
        method: 'POST',
        body: {
          lessonId: lesson.id,
          completedSteps: updatedSteps,
          currentStep: nextStep,
          quizScore: quizScorePct ?? null,
          completed: markComplete,
          durationMinutes: markComplete ? lesson.estimatedMinutes : 3,
        },
      });
      await refreshDashboard();
    } catch {
      // ignore transient errors while navigating steps
    } finally {
      setSaving(false);
    }
  };

  const handleMarkWordLearned = async (vocabId: string, word: string, translationPt: string) => {
    setLearnedWords((prev) => ({ ...prev, [vocabId]: true }));
    if (!dashboard) return;
    await apiRequest('/api/progress/vocabulary', {
      method: 'POST',
      body: { vocabId, word, translationPt, cefr: lesson.cefr, quality: 5 },
    }).catch(() => null);
    await refreshDashboard();
  };

  const handleAiWritingFeedback = async () => {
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
  const quizScorePercent = Math.round((quizCorrectCount / lesson.quiz.length) * 100);

  const nextLessonSeed = useMemo(() => {
    const idx = ALL_LESSONS_LIST.findIndex((l) => l.id === lesson.id);
    return idx >= 0 && idx + 1 < ALL_LESSONS_LIST.length ? ALL_LESSONS_LIST[idx + 1] : null;
  }, [lesson.id]);

  const wordCount = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;

  return (
    <AppLayout
      title={`Aula ${lesson.lessonNumber} (${lesson.cefr}): ${lesson.title}`}
      subtitle={`Módulo ${lesson.moduleNumber} • ${lesson.theme} • Etapa ${step} de 15`}
    >
      <div className="space-y-5">
        {/* Top Lesson Breadcrumb & Progress Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(`/course/${lesson.courseId}`)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao curso
          </button>
          <div className="text-xs font-mono text-cyan-300 tabular-nums">
            {Math.round((step / 15) * 100)}% da aula • {saving ? 'Salvando...' : 'Progresso sincronizado'}
          </div>
        </div>

        {/* 15-Step Navigator Rail */}
        <div className="rounded-2xl bg-[#0D1429] border border-slate-800 p-3 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {STEP_LABELS.map((label, idx) => {
              const sNum = idx + 1;
              const isActive = step === sNum;
              const isDone = completedSteps.includes(sNum);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => persistProgress(sNum)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-violet-600 text-white'
                      : isDone
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#070B19] text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Step Canvas */}
        <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 sm:p-8 min-h-[420px]">
          {/* STEP 1: INTRODUCTION */}
          {step === 1 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 1 DE 15 • LESSON INTRODUCTION
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">{lesson.title}</h2>
              <p className="text-slate-300 leading-relaxed text-base">{lesson.introductionPt}</p>
              {lesson.kidsSongLyric && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4 text-amber-200 text-sm">
                  <strong>Canção / Ritmo Kids:</strong> {lesson.kidsSongLyric}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Nível CEFR</div>
                  <div className="font-display font-bold text-lg text-white mt-1">{lesson.cefr}</div>
                </div>
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Duração Estimada</div>
                  <div className="font-display font-bold text-lg text-white mt-1 tabular-nums">
                    {lesson.estimatedMinutes} min
                  </div>
                </div>
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Gramática Central</div>
                  <div className="font-display font-bold text-sm text-cyan-300 mt-1">{lesson.grammar.title}</div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: LEARNING OBJECTIVES */}
          {step === 2 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 2 DE 15 • LEARNING OBJECTIVES
              </div>
              <h2 className="font-display font-bold text-2xl text-white">O que você vai dominar nesta aula</h2>
              <div className="space-y-3">
                {lesson.objectivesPt.map((obj, idx) => (
                  <div
                    key={obj}
                    className="flex items-start gap-3 rounded-2xl bg-[#070B19] border border-slate-800 p-4"
                  >
                    <div className="w-7 h-7 rounded-lg bg-violet-600/20 text-violet-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      0{idx + 1}
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">{obj}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: WARM-UP */}
          {step === 3 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 3 DE 15 • WARM-UP (AQUECIMENTO)
              </div>
              <h2 className="font-display font-bold text-2xl text-white">{lesson.warmUp.questionPt}</h2>
              <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 flex items-center justify-between gap-4">
                <p className="text-lg font-medium text-white italic">"{lesson.warmUp.promptEn}"</p>
                <button
                  type="button"
                  onClick={() => speakEnglish(lesson.warmUp.promptEn)}
                  className="p-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/40 text-cyan-300 shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {lesson.warmUp.options.map((opt) => {
                  const chosen = warmUpAnswer === opt;
                  const correct = opt === lesson.warmUp.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setWarmUpAnswer(opt)}
                      className={`p-4 rounded-2xl border text-left text-sm font-medium transition-all cursor-pointer ${
                        !warmUpAnswer
                          ? 'bg-[#070B19] border-slate-800 hover:border-violet-500 text-slate-200'
                          : chosen && correct
                            ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                            : chosen && !correct
                              ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                              : correct
                                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                : 'bg-[#070B19]/50 border-slate-800 text-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {warmUpAnswer && (
                <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-4 text-sm text-cyan-200">
                  {lesson.warmUp.feedbackPt}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: VOCABULARY LAB */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                    ETAPA 4 DE 15 • VOCABULARY LAB (FLASHCARDS + SRS)
                  </div>
                  <h2 className="font-display font-bold text-2xl text-white mt-1">
                    Vocabulário Essencial da Aula
                  </h2>
                </div>
                <span className="text-xs text-slate-400">Clique no card para virar ou marque como aprendida</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lesson.vocabulary.map((item) => {
                  const flipped = Boolean(flippedCards[item.id]);
                  const learned = Boolean(learnedWords[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 flex flex-col justify-between gap-4"
                    >
                      <div
                        onClick={() => setFlippedCards((p) => ({ ...p, [item.id]: !p[item.id] }))}
                        className="cursor-pointer space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono uppercase text-violet-300">{item.partOfSpeech}</span>
                          <span className="text-xs font-mono text-slate-500">{item.ipa}</span>
                        </div>
                        <div className="font-display font-extrabold text-xl text-white">{item.word}</div>
                        {flipped ? (
                          <div className="pt-1 space-y-1.5">
                            <div className="text-sm font-semibold text-cyan-300">{item.translationPt}</div>
                            <p className="text-xs text-slate-400 italic">"{item.exampleEn}"</p>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400">
                            Tradução: <span className="text-cyan-300 font-medium">{item.translationPt}</span>
                            <p className="mt-2 text-slate-300">"{item.exampleEn}"</p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => speakEnglish(`${item.word}. ${item.exampleEn}`)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Ouvir
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkWordLearned(item.id, item.word, item.translationPt)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            learned
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-violet-600/20 hover:bg-violet-600 text-violet-200 hover:text-white'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {learned ? 'Aprendida (SRS)' : 'Marcar aprendida'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: VOCABULARY PRONUNCIATION */}
          {step === 5 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 5 DE 15 • VOCABULARY PRONUNCIATION
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Treino de Pronúncia e Cadência</h2>
              <p className="text-sm text-slate-400">
                Ouça cada palavra em velocidade normal (1.0x) ou lenta (0.75x) e repita em voz alta observando a sílaba
                tônica no IPA.
              </p>

              <div className="space-y-3">
                {lesson.vocabulary.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-display font-bold text-lg text-white">{item.word}</span>
                        <span className="font-mono text-xs text-cyan-400">{item.ipa}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{item.exampleEn}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakEnglish(item.word, 0.72)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        Lento 0.75x
                      </button>
                      <button
                        type="button"
                        onClick={() => speakEnglish(`${item.word}. ${item.exampleEn}`, 1.0)}
                        className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir Frase
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: READING PRACTICE */}
          {step === 6 && (
            <div className="space-y-6 max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                    ETAPA 6 DE 15 • READING PRACTICE
                  </div>
                  <h2 className="font-display font-bold text-2xl text-white mt-1">{lesson.reading.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakEnglish(lesson.reading.passageEn, 0.95)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Ouvir Texto
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReadingPt((v) => !v)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {showReadingPt ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showReadingPt ? 'Ocultar Tradução' : 'Mostrar Tradução (PT-BR)'}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-6 space-y-4">
                <p className="text-base sm:text-lg text-slate-100 leading-relaxed">{lesson.reading.passageEn}</p>
                {showReadingPt && (
                  <p className="text-sm text-slate-400 pt-4 border-t border-slate-800 leading-relaxed">
                    {lesson.reading.translationPt}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <h3 className="font-display font-bold text-lg text-white">Compreensão de Leitura</h3>
                {lesson.reading.questions.map((q) => {
                  const picked = readingAnswers[q.id];
                  return (
                    <div key={q.id} className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-3">
                      <p className="text-sm font-semibold text-white">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt) => {
                          const isPicked = picked === opt;
                          const isRight = opt === q.correctAnswer;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setReadingAnswers((p) => ({ ...p, [q.id]: opt }))}
                              className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                                !picked
                                  ? 'bg-[#0D1429] border-slate-700 hover:border-violet-500 text-slate-200'
                                  : isPicked && isRight
                                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                                    : isPicked && !isRight
                                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                      : isRight
                                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                        : 'bg-[#0D1429]/40 border-slate-800 text-slate-500'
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

          {/* STEP 7: LISTENING PRACTICE */}
          {step === 7 && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                  ETAPA 7 DE 15 • LISTENING PRACTICE
                </div>
                <h2 className="font-display font-bold text-2xl text-white mt-1">{lesson.listening.title}</h2>
                <p className="text-sm text-slate-400 mt-1">{lesson.listening.contextPt}</p>
              </div>

              {/* Audio Player Controls */}
              <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAudioPlaying(true);
                        speakEnglish(lesson.listening.scriptEn, audioRate, () => setAudioPlaying(false));
                      }}
                      className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {audioPlaying ? 'Reproduzindo...' : 'Reproduzir Áudio'}
                    </button>
                    <button
                      type="button"
                      onClick={() => pauseSpeech()}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      title="Pausar"
                    >
                      <Pause className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => resumeSpeech()}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      Continuar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setAudioPlaying(true);
                        speakEnglish(lesson.listening.scriptEn, audioRate, () => setAudioPlaying(false));
                      }}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 cursor-pointer"
                      title="Repetir do início"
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
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                            : 'bg-slate-800 text-slate-400'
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
                    className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showTranscript ? 'Ocultar Transcrição' : 'Exibir Transcrição Opcional'}
                  </button>
                  {showTranscript && (
                    <p className="mt-3 text-sm text-slate-300 leading-relaxed pt-3 border-t border-slate-800">
                      {lesson.listening.scriptEn}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {lesson.listening.questions.map((q) => {
                  const picked = listeningAnswers[q.id];
                  return (
                    <div key={q.id} className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-3">
                      <p className="text-sm font-semibold text-white">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                                  ? 'bg-[#0D1429] border-slate-700 hover:border-violet-500 text-slate-200'
                                  : isPicked && isRight
                                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                                    : isPicked && !isRight
                                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                      : isRight
                                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                        : 'bg-[#0D1429]/40 border-slate-800 text-slate-500'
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

          {/* STEP 8: GRAMMAR EXPLANATION */}
          {step === 8 && (
            <div className="space-y-6 max-w-4xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 8 DE 15 • GRAMMAR EXPLANATION
              </div>
              <h2 className="font-display font-bold text-2xl text-white">{lesson.grammar.title}</h2>
              <p className="text-slate-300 leading-relaxed">{lesson.grammar.explanationPt}</p>

              <div className="rounded-2xl bg-violet-600/15 border border-violet-500/35 p-5">
                <div className="text-xs font-mono uppercase text-violet-300">Estrutura Gramatical</div>
                <div className="mt-1 font-mono text-base sm:text-lg font-semibold text-white">
                  {lesson.grammar.structure}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-emerald-400">Afirmativa (+)</div>
                  {lesson.grammar.affirmative.map((ex) => (
                    <p key={ex} className="text-sm text-slate-200">
                      {ex}
                    </p>
                  ))}
                </div>
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-rose-400">Negativa (-)</div>
                  {lesson.grammar.negative.map((ex) => (
                    <p key={ex} className="text-sm text-slate-200">
                      {ex}
                    </p>
                  ))}
                </div>
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-cyan-400">Interrogativa (?)</div>
                  {lesson.grammar.interrogative.map((ex) => (
                    <p key={ex} className="text-sm text-slate-200">
                      {ex}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: GRAMMAR EXERCISES */}
          {step === 9 && (
            <div className="space-y-5 max-w-4xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 9 DE 15 • GRAMMAR EXERCISES (CORREÇÃO AUTOMÁTICA)
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Pratique a Estrutura</h2>
              {lesson.grammar.exercises.map((ex, i) => {
                const picked = grammarAnswers[ex.id];
                return (
                  <div key={ex.id} className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-3">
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
                                ? 'bg-[#0D1429] border-slate-700 hover:border-violet-500 text-slate-200'
                                : isPicked && isRight
                                  ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                                  : isPicked && !isRight
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : isRight
                                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                      : 'bg-[#0D1429]/40 border-slate-800 text-slate-500'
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
          )}

          {/* STEP 10: SPEAKING PRACTICE */}
          {step === 10 && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                  ETAPA 10 DE 15 • SPEAKING PRACTICE
                </div>
                <h2 className="font-display font-bold text-2xl text-white mt-1">Prática Oral e Gravação de Voz</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Ouça a frase modelo, grave sua própria voz pelo microfone e reproduza para comparar sua pronúncia e
                  ritmo (nesta versão, a gravação é para autoavaliação fiel — sem notas automáticas simuladas).
                </p>
              </div>

              <div className="rounded-2xl bg-[#070B19] border border-violet-500/30 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-white">Gravador de Voz do Aluno</div>
                  <div className="flex items-center gap-2">
                    {!recorder.isRecording ? (
                      <button
                        type="button"
                        onClick={recorder.startRecording}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        Gravar Minha Voz
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={recorder.stopRecording}
                        className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Parar Gravação
                      </button>
                    )}
                  </div>
                </div>
                {recorder.error && <p className="text-xs text-rose-300">{recorder.error}</p>}
                {recorder.audioUrl && (
                  <div className="pt-2 space-y-2">
                    <div className="text-xs text-emerald-300">Gravação pronta! Ouça e compare com o áudio modelo:</div>
                    <audio controls src={recorder.audioUrl} className="w-full" />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {lesson.speaking.phrases.map((ph) => (
                  <div
                    key={ph.id}
                    className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-base font-semibold text-white">"{ph.en}"</p>
                      <p className="text-xs text-slate-400 mt-1">{ph.tipPt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(ph.en, 0.95)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Ouvir Modelo
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-cyan-300">Simulação de Diálogo</div>
                <p className="text-xs text-slate-300">{lesson.speaking.dialoguePrompt.scenarioPt}</p>
                <div className="pt-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Parceiro: "{lesson.speaking.dialoguePrompt.partnerLineEn}"
                  </p>
                  <button
                    type="button"
                    onClick={() => speakEnglish(lesson.speaking.dialoguePrompt.partnerLineEn)}
                    className="p-2 rounded-lg bg-slate-800 text-cyan-300 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-400">
                  Sugestão de resposta: <span className="text-slate-200">{lesson.speaking.dialoguePrompt.suggestedResponseEn}</span>
                </p>
              </div>
            </div>
          )}

          {/* STEP 11: WRITING PRACTICE */}
          {step === 11 && (
            <div className="space-y-5 max-w-4xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 11 DE 15 • WRITING PRACTICE ({lesson.writing.taskType})
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Produção Escrita Guiada</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{lesson.writing.promptPt}</p>

              <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-violet-300">Critérios de Avaliação:</div>
                {lesson.writing.rubricCriteriaPt.map((c) => (
                  <div key={c} className="text-xs text-slate-400">
                    • {c}
                  </div>
                ))}
              </div>

              <div>
                <textarea
                  rows={6}
                  value={writingText}
                  onChange={(e) => setWritingText(e.target.value)}
                  placeholder="Write your English response here..."
                  className="w-full rounded-2xl bg-[#070B19] border border-slate-700 focus:border-violet-500 focus:outline-none p-4 text-sm text-white"
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    Palavras escritas: {wordCount} (mínimo recomendado: {lesson.writing.minWords})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      {showModelAnswer ? 'Ocultar Modelo' : 'Ver Exemplo Modelo'}
                    </button>
                    <button
                      type="button"
                      disabled={aiLoading || wordCount < 3}
                      onClick={handleAiWritingFeedback}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="w-4 h-4" />
                      {aiLoading ? 'Analisando...' : 'Corrigir com Assistente de IA'}
                    </button>
                  </div>
                </div>
              </div>

              {showModelAnswer && (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-100">
                  <div className="text-xs font-semibold uppercase text-emerald-300 mb-1">Resposta Modelo ({lesson.cefr})</div>
                  {lesson.writing.modelAnswerEn}
                </div>
              )}

              {aiFeedback && (
                <div className="rounded-2xl bg-violet-500/10 border border-violet-500/35 p-5 text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                  <div className="text-xs font-mono uppercase text-cyan-300 mb-2">Feedback do Assistente de IA</div>
                  {aiFeedback}
                </div>
              )}
            </div>
          )}

          {/* STEP 12: INTERACTIVE ACTIVITY */}
          {step === 12 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 12 DE 15 • INTERACTIVE ACTIVITY
              </div>
              <h2 className="font-display font-bold text-2xl text-white">{lesson.interactive.instructionPt}</h2>

              {lesson.interactive.type === 'sentence_ordering' && lesson.interactive.scrambledWords ? (
                <div className="space-y-4">
                  <div className="min-h-16 rounded-2xl bg-[#070B19] border border-slate-700 p-4 flex flex-wrap gap-2">
                    {orderedPicked.length === 0 ? (
                      <span className="text-xs text-slate-500">Clique nas palavras abaixo para montar a frase...</span>
                    ) : (
                      orderedPicked.map((w, idx) => (
                        <button
                          key={`${w}-${idx}`}
                          type="button"
                          onClick={() => setOrderedPicked((p) => p.filter((_, i) => i !== idx))}
                          className="px-3 py-1.5 rounded-xl bg-violet-600 text-white text-sm font-medium cursor-pointer"
                        >
                          {w}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {lesson.interactive.scrambledWords.map((w, idx) => {
                      const usedCount = orderedPicked.filter((x) => x === w).length;
                      const availCount = lesson.interactive.scrambledWords!.slice(0, idx + 1).filter((x) => x === w).length;
                      const isUsed = usedCount >= availCount;
                      return (
                        <button
                          key={`${w}-${idx}`}
                          type="button"
                          disabled={isUsed}
                          onClick={() => setOrderedPicked((p) => [...p, w])}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-100 text-sm cursor-pointer"
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>

                  {orderedPicked.length > 0 && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setOrderedPicked([])}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Limpar frase
                      </button>
                      {orderedPicked.join(' ').toLowerCase() ===
                        (lesson.interactive.sentenceTarget || '').toLowerCase() && (
                        <span className="text-xs font-semibold text-emerald-400">
                          Perfeito! Frase montada corretamente!
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400 uppercase">Inglês</div>
                    {(lesson.interactive.pairs || []).map((pair) => {
                      const done = matchedPairs[pair.left] === pair.right;
                      return (
                        <button
                          key={pair.left}
                          type="button"
                          onClick={() => setSelectedLeft(pair.left)}
                          className={`w-full p-3.5 rounded-xl border text-left text-sm font-semibold cursor-pointer ${
                            done
                              ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                              : selectedLeft === pair.left
                                ? 'bg-violet-600/25 border-violet-400 text-white'
                                : 'bg-[#070B19] border-slate-800 text-slate-200'
                          }`}
                        >
                          {pair.left}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400 uppercase">Português</div>
                    {[...(lesson.interactive.pairs || [])].reverse().map((pair) => {
                      const isMatched = Object.values(matchedPairs).includes(pair.right);
                      return (
                        <button
                          key={pair.right}
                          type="button"
                          onClick={() => {
                            if (!selectedLeft) return;
                            const correctPair = (lesson.interactive.pairs || []).find((p) => p.left === selectedLeft);
                            if (correctPair && correctPair.right === pair.right) {
                              setMatchedPairs((prev) => ({ ...prev, [selectedLeft]: pair.right }));
                            }
                            setSelectedLeft(null);
                          }}
                          className={`w-full p-3.5 rounded-xl border text-left text-sm cursor-pointer ${
                            isMatched
                              ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                              : 'bg-[#070B19] border-slate-800 hover:border-cyan-400 text-slate-200'
                          }`}
                        >
                          {pair.right}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 13: LESSON QUIZ */}
          {step === 13 && (
            <div className="space-y-5 max-w-4xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 13 DE 15 • LESSON QUIZ (5 QUESTÕES)
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Verificação de Aprendizagem</h2>

              {lesson.quiz.map((q, idx) => (
                <div key={q.id} className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {idx + 1}. {q.prompt}
                    </p>
                    {q.audioScript && (
                      <button
                        type="button"
                        onClick={() => speakEnglish(q.audioScript!)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300 text-xs inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir
                      </button>
                    )}
                  </div>

                  {q.options ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: opt }))}
                          className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                            quizAnswers[q.id] === opt
                              ? 'bg-violet-600/25 border-violet-400 text-white'
                              : 'bg-[#0D1429] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quizAnswers[q.id] || ''}
                      onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Digite sua resposta em inglês..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#0D1429] border border-slate-700 text-sm text-white focus:border-violet-500 focus:outline-none"
                    />
                  )}

                  {quizSubmitted && (
                    <p
                      className={`text-xs ${
                        (quizAnswers[q.id] || '').trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {q.explanationPt}
                    </p>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setQuizSubmitted(true)}
                  className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Corrigir Quiz da Aula
                </button>
                {quizSubmitted && (
                  <div className="font-mono text-sm text-cyan-300 tabular-nums">
                    Resultado: {quizCorrectCount}/{lesson.quiz.length} ({quizScorePercent}%)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 14: LESSON SUMMARY */}
          {step === 14 && (
            <div className="space-y-5 max-w-3xl">
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                ETAPA 14 DE 15 • LESSON SUMMARY
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Síntese da Aula</h2>
              <div className="space-y-3">
                {lesson.summaryPt.map((line) => (
                  <div key={line} className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 text-sm text-slate-200">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 15: LESSON COMPLETION */}
          {step === 15 && (
            <div className="space-y-6 max-w-2xl mx-auto text-center py-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                  ETAPA 15 DE 15 • LESSON COMPLETION
                </div>
                <h2 className="font-display font-extrabold text-3xl text-white mt-2">
                  Parabéns por avançar na Aula {lesson.lessonNumber}!
                </h2>
                <p className="text-sm text-slate-400 mt-2">
                  Clique abaixo para registrar a conclusão definitiva da aula, somar +80 XP e atualizar sua sequência de
                  estudos.
                </p>
              </div>

              {completionMessage && (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 text-sm text-emerald-200">
                  {completionMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await persistProgress(15, true, quizSubmitted ? quizScorePercent : 100);
                    setCompletionMessage('Aula concluída com sucesso! Seu progresso, XP e sequência foram salvos.');
                  }}
                  className="px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer"
                >
                  Confirmar Conclusão da Aula (+80 XP)
                </button>
                {nextLessonSeed && (
                  <button
                    type="button"
                    onClick={() => navigate(`/lesson/${nextLessonSeed.id}`)}
                    className="px-6 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Próxima Aula</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Step Controls */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={step <= 1}
            onClick={() => persistProgress(Math.max(1, step - 1))}
            className="px-4 py-2.5 rounded-xl bg-[#0D1429] hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-sm font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Etapa Anterior
          </button>

          {step < 15 && (
            <button
              type="button"
              onClick={() => persistProgress(Math.min(15, step + 1))}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Próxima Etapa</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
