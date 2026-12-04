import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { ALL_LESSONS_LIST, getAllVocabulary, getFullLesson } from '../data/curriculum/lessonEngine';
import { apiRequest } from '../lib/api';
import { pauseSpeech, resumeSpeech, speakEnglish, stopSpeech, useVoiceRecorder } from '../utils/speech';

export function SkillsLabs({ lab }: { lab: 'vocabulary' | 'listening' | 'speaking' | 'writing' }) {
  const { dashboard, refreshDashboard, navigate } = useAuth();
  const [cefrFilter, setCefrFilter] = useState<string>(dashboard?.profile.currentLevel || 'A1');

  // Vocabulary Lab (SM-2 SRS)
  const vocabList = useMemo(() => getAllVocabulary(cefrFilter).slice(0, 60), [cefrFilter]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [srsFeedback, setSrsFeedback] = useState<string | null>(null);

  // Listening & Grammar Lab
  const lessonsInCefr = useMemo(
    () => ALL_LESSONS_LIST.filter((l) => l.cefr === cefrFilter).slice(0, 12),
    [cefrFilter]
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessonsInCefr[0]?.id || 'level-a1-l1');
  const activeLesson = useMemo(
    () => getFullLesson(selectedLessonId) || getFullLesson(lessonsInCefr[0]?.id || 'level-a1-l1')!,
    [selectedLessonId, lessonsInCefr]
  );
  const [audioRate, setAudioRate] = useState(1.0);
  const [showTranscript, setShowTranscript] = useState(false);

  // Speaking Lab
  const recorder = useVoiceRecorder();
  const [practicedPhrases, setPracticedPhrases] = useState<Record<string, boolean>>({});

  // Writing Lab
  const [draft, setDraft] = useState('');
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const cefrTabs = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'];

  const handleCefrChange = (next: string) => {
    setCefrFilter(next);
    setCardIdx(0);
    setFlipped(false);
    const first = ALL_LESSONS_LIST.find((l) => l.cefr === next);
    if (first) setSelectedLessonId(first.id);
    stopSpeech();
  };

  const handleSrsReview = async (quality: number, label: string) => {
    const item = vocabList[cardIdx];
    if (!item) return;
    try {
      const res = await apiRequest<{ srs: { intervalDays: number; status: string } }>('/api/progress/vocabulary', {
        method: 'POST',
        body: {
          vocabId: item.id,
          word: item.word,
          translationPt: item.translationPt,
          cefr: item.cefr,
          quality,
        },
      });
      setSrsFeedback(`"${item.word}" marcada como ${label} • próxima revisão em ${res.srs.intervalDays} dia(s).`);
      await refreshDashboard();
    } catch {
      setSrsFeedback('Revisão registrada localmente.');
    }
    setFlipped(false);
    setCardIdx((i) => (i + 1) % Math.max(1, vocabList.length));
  };

  const handleAiCorrect = async () => {
    setAiBusy(true);
    setAiResult(null);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/correct-writing', {
        method: 'POST',
        body: { text: draft, promptEn: activeLesson.writing.promptEn, cefrLevel: activeLesson.cefr },
      });
      setAiResult(res.reply);
      await refreshDashboard();
    } catch (err) {
      setAiResult(err instanceof Error ? err.message : 'Erro ao solicitar correção.');
    } finally {
      setAiBusy(false);
    }
  };

  const titles = {
    vocabulary: { t: 'Vocabulary Lab (Repetição Espaçada SM-2)', s: 'Flashcards inteligentes com pronúncia IPA, áudio e revisão espaçada' },
    listening: { t: 'Listening & Grammar Lab', s: 'Treino auditivo com velocidade ajustável e explicações gramaticais claras' },
    speaking: { t: 'Speaking Lab', s: 'Prática oral com áudio modelo clicável e gravação de voz para autoavaliação' },
    writing: { t: 'Writing Lab', s: 'Redação guiada por nível CEFR com rubrica e correção pedagógica via IA' },
  };

  return (
    <AppLayout title={titles[lab].t} subtitle={titles[lab].s}>
      <div className="space-y-6">
        {/* CEFR Selector Bar + Direct Jump to Full Lesson */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {cefrTabs.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleCefrChange(code)}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  cefrFilter === code
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                    : 'bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-200 hover:border-violet-400 dark:hover:text-white'
                }`}
              >
                {code === 'SPEC' ? 'BUSINESS / BIBLICAL' : code}
              </button>
            ))}
          </div>

          {lab !== 'vocabulary' && activeLesson && (
            <button
              type="button"
              onClick={() => navigate(`/lesson/${activeLesson.id}`)}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Abrir Aula Completa ({activeLesson.cefr})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* VOCABULARY LAB */}
        {lab === 'vocabulary' && vocabList[cardIdx] && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-indigo-500 p-7 flex flex-col justify-between min-h-[360px] shadow-md dark:shadow-xl">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-indigo-300">
                <span className="font-mono font-bold uppercase text-indigo-600 dark:text-cyan-400">
                  Flashcard {cardIdx + 1} de {vocabList.length} • {vocabList[cardIdx].cefr}
                </span>
                <button
                  type="button"
                  onClick={() => speakEnglish(`${vocabList[cardIdx].word}. ${vocabList[cardIdx].exampleEn}`)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 border border-indigo-200 dark:border-indigo-400/35 text-indigo-700 dark:text-cyan-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Ouvir Áudio
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="my-6 w-full rounded-2xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/25 hover:border-violet-500 p-8 text-center cursor-pointer transition-all"
              >
                <div className="text-xs font-mono font-semibold text-violet-600 dark:text-violet-300 uppercase">
                  {vocabList[cardIdx].partOfSpeech} • {vocabList[cardIdx].ipa}
                </div>
                <div className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white mt-2">
                  {vocabList[cardIdx].word}
                </div>

                {flipped ? (
                  <div className="mt-5 pt-5 border-t border-slate-200 dark:border-indigo-400/20 space-y-2">
                    <div className="text-xl font-bold text-indigo-700 dark:text-cyan-300">
                      {vocabList[cardIdx].translationPt}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-indigo-100 italic">
                      "{vocabList[cardIdx].exampleEn}"
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-500 dark:text-indigo-300/75">
                    Clique no cartão para revelar tradução e exemplo
                  </p>
                )}
              </button>

              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSrsReview(1, 'Revisar já')}
                    className="py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 border border-rose-300 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Novamente (1d)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(3, 'Difícil')}
                    className="py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-300 dark:border-amber-500/35 text-amber-800 dark:text-amber-200 text-xs font-bold cursor-pointer"
                  >
                    Difícil
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(4, 'Bom')}
                    className="py-2.5 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 border border-cyan-300 dark:border-cyan-500/35 text-cyan-800 dark:text-cyan-200 text-xs font-bold cursor-pointer"
                  >
                    Bom
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(5, 'Dominada')}
                    className="py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-300 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    Dominada
                  </button>
                </div>
                {srsFeedback && (
                  <p className="text-xs font-semibold text-indigo-700 dark:text-cyan-300 text-center">{srsFeedback}</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 p-6 space-y-4 shadow-md dark:shadow-xl">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                Seu Banco SRS ({dashboard?.vocabProgress.length || 0} palavras)
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(dashboard?.vocabProgress || []).slice(0, 20).map((vp) => (
                  <button
                    key={vp.vocabId}
                    type="button"
                    onClick={() => speakEnglish(vp.word)}
                    className="w-full text-left rounded-xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/20 hover:border-violet-400 px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{vp.word}</div>
                      <div className="text-slate-500 dark:text-indigo-300">{vp.translationPt}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div
                        className={
                          vp.status === 'mastered'
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : 'text-amber-600 dark:text-amber-300 font-bold'
                        }
                      >
                        {vp.status === 'mastered' ? 'Dominada' : 'Em revisão'}
                      </div>
                      <div className="text-[11px] text-slate-400">{vp.intervalDays}d</div>
                    </div>
                  </button>
                ))}
                {(dashboard?.vocabProgress.length || 0) === 0 && (
                  <p className="text-xs text-slate-500 dark:text-indigo-300/80">
                    Avalie seus primeiros flashcards para iniciar a fila SM-2.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LISTENING & GRAMMAR LAB */}
        {lab === 'listening' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-sky-500 p-5 space-y-2 max-h-[560px] overflow-y-auto shadow-md dark:shadow-xl">
              <div className="text-xs font-mono font-bold uppercase text-sky-700 dark:text-cyan-300 px-1 mb-2">
                Selecione uma lição ({cefrFilter})
              </div>
              {lessonsInCefr.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setSelectedLessonId(l.id);
                    stopSpeech();
                  }}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                    activeLesson.id === l.id
                      ? 'bg-violet-600 border-violet-500 text-white shadow'
                      : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20 text-slate-800 dark:text-indigo-100 hover:border-violet-400'
                  }`}
                >
                  <div className="font-bold">
                    Aula {l.lessonNumber}: {l.title}
                  </div>
                  <div className={`mt-0.5 ${activeLesson.id === l.id ? 'text-violet-100' : 'text-slate-500 dark:text-indigo-300'}`}>
                    {l.grammarTopic}
                  </div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-2 space-y-5">
              {/* Listening Card — Cyan Division */}
              <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-cyan-500 p-6 space-y-4 shadow-md dark:shadow-xl">
                <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-300 text-xs font-mono font-bold uppercase">
                  <Headphones className="w-4 h-4" />
                  Listening Lab • {activeLesson.title}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.listening.scriptEn, audioRate)}
                    className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Reproduzir
                  </button>
                  <button
                    type="button"
                    onClick={pauseSpeech}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#1E2366] hover:bg-slate-200 dark:hover:bg-indigo-500/30 text-slate-800 dark:text-slate-100 cursor-pointer"
                    aria-label="Pausar áudio"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={resumeSpeech}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1E2366] hover:bg-slate-200 dark:hover:bg-indigo-500/30 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    Continuar
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.listening.scriptEn, audioRate)}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#1E2366] hover:bg-slate-200 dark:hover:bg-indigo-500/30 text-cyan-700 dark:text-cyan-300 cursor-pointer"
                    aria-label="Repetir áudio"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  {[0.75, 1.0, 1.25].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAudioRate(r)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                        audioRate === r
                          ? 'bg-cyan-600 text-white'
                          : 'bg-slate-100 dark:bg-[#1E2366] text-slate-600 dark:text-indigo-200'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="text-xs font-bold text-cyan-700 dark:text-cyan-300 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showTranscript ? 'Ocultar transcrição' : 'Ver transcrição'}
                </button>
                {showTranscript && (
                  <p className="text-sm text-slate-800 dark:text-indigo-100 bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/20 rounded-xl p-4 leading-relaxed">
                    {activeLesson.listening.scriptEn}
                  </p>
                )}
              </div>

              {/* Grammar Card — Fuchsia Division */}
              <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-fuchsia-500 p-6 space-y-3 shadow-md dark:shadow-xl">
                <div className="text-xs font-mono font-bold uppercase text-fuchsia-700 dark:text-fuchsia-300">
                  Grammar Lab • {activeLesson.grammar.title}
                </div>
                <p className="text-sm text-slate-700 dark:text-indigo-100 leading-relaxed">
                  {activeLesson.grammar.explanationPt}
                </p>
                <div className="rounded-xl bg-fuchsia-50 dark:bg-fuchsia-500/15 border border-fuchsia-200 dark:border-fuchsia-400/35 p-3 font-mono text-xs font-bold text-fuchsia-900 dark:text-fuchsia-200">
                  {activeLesson.grammar.structure}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.grammar.affirmative[0])}
                    className="text-left rounded-xl bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 p-3.5 border border-emerald-200 dark:border-emerald-400/30 cursor-pointer transition-colors"
                  >
                    <div className="text-emerald-700 dark:text-emerald-300 font-bold mb-1 flex items-center justify-between">
                      <span>Afirmativa</span>
                      <Volume2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-slate-900 dark:text-white font-medium">{activeLesson.grammar.affirmative[0]}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.grammar.interrogative[0])}
                    className="text-left rounded-xl bg-sky-50 dark:bg-sky-500/10 hover:bg-sky-100 dark:hover:bg-sky-500/20 p-3.5 border border-sky-200 dark:border-sky-400/30 cursor-pointer transition-colors"
                  >
                    <div className="text-sky-700 dark:text-sky-300 font-bold mb-1 flex items-center justify-between">
                      <span>Interrogativa</span>
                      <Volume2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-slate-900 dark:text-white font-medium">{activeLesson.grammar.interrogative[0]}</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SPEAKING LAB */}
        {lab === 'speaking' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-emerald-500 p-6 space-y-5 shadow-md dark:shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    Estúdio de Prática Oral ({activeLesson.cefr})
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-indigo-200/80 mt-1">
                    Clique em qualquer frase abaixo para ouvir a referência em inglês e grave sua voz para comparar.
                  </p>
                </div>
                {!recorder.isRecording ? (
                  <button
                    type="button"
                    onClick={recorder.startRecording}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Mic className="w-4 h-4" />
                    Iniciar Gravação
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={recorder.stopRecording}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Parar Gravação
                  </button>
                )}
              </div>

              {recorder.error && <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">{recorder.error}</p>}
              {recorder.audioUrl && (
                <div className="rounded-2xl bg-emerald-50 dark:bg-[#0B0F30] border border-emerald-300 dark:border-emerald-500/35 p-4 space-y-2">
                  <div className="text-xs text-emerald-700 dark:text-emerald-300 font-bold">
                    Sua gravação pronta para ouvir:
                  </div>
                  <audio controls src={recorder.audioUrl} className="w-full" />
                </div>
              )}

              <div className="space-y-3">
                {activeLesson.speaking.phrases.map((p) => {
                  const practiced = practicedPhrases[p.id];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        speakEnglish(p.en, 0.92);
                        setPracticedPhrases((prev) => ({ ...prev, [p.id]: true }));
                      }}
                      className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all cursor-pointer group ${
                        practiced
                          ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-400/40'
                          : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20 hover:border-emerald-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-200 flex items-center gap-2">
                          <span>"{p.en}"</span>
                          {practiced && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-indigo-200/80 mt-1">{p.tipPt}</div>
                      </div>
                      <span className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 group-hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 group-hover:text-white transition-colors shrink-0">
                        <Volume2 className="w-4 h-4" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 p-5 space-y-2 max-h-[540px] overflow-y-auto shadow-md dark:shadow-xl">
              <div className="text-xs font-mono font-bold uppercase text-violet-700 dark:text-violet-300 px-1 mb-2">
                Cenários de Conversação
              </div>
              {lessonsInCefr.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLessonId(l.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    activeLesson.id === l.id
                      ? 'bg-violet-600 border-violet-500 text-white shadow'
                      : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20 text-slate-700 dark:text-indigo-100 hover:border-violet-400'
                  }`}
                >
                  {l.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* WRITING LAB */}
        {lab === 'writing' && (
          <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-amber-500 p-6 sm:p-8 space-y-5 shadow-md dark:shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold uppercase text-amber-700 dark:text-amber-300">
                  Proposta de Redação • {activeLesson.cefr} ({activeLesson.title})
                </div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white mt-1">
                  {activeLesson.writing.promptPt}
                </h2>
              </div>
              <select
                value={activeLesson.id}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="rounded-xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-300 dark:border-indigo-400/30 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                {lessonsInCefr.map((l) => (
                  <option key={l.id} value={l.id}>
                    Aula {l.lessonNumber}: {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-amber-50/70 dark:bg-[#0B0F30] border border-amber-200 dark:border-amber-400/25 p-4 space-y-1.5">
              {activeLesson.writing.rubricCriteriaPt.map((r) => (
                <div key={r} className="text-xs text-slate-800 dark:text-indigo-100 flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
                  <span>{r}</span>
                </div>
              ))}
            </div>

            <textarea
              rows={7}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your paragraph or essay in English here..."
              className="w-full rounded-2xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-300 dark:border-indigo-400/30 focus:border-amber-500 focus:outline-none p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-500 dark:text-indigo-300 tabular-nums">
                {draft.trim() ? draft.trim().split(/\s+/).length : 0} palavras
              </span>
              <button
                type="button"
                disabled={aiBusy || draft.trim().length < 10}
                onClick={handleAiCorrect}
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow"
              >
                <Bot className="w-4 h-4" />
                {aiBusy ? 'Corrigindo com IA...' : 'Avaliar e Corrigir com Assistente de IA'}
              </button>
            </div>

            {aiResult && (
              <div className="rounded-2xl bg-violet-50 dark:bg-violet-600/15 border border-violet-300 dark:border-violet-500/35 p-5 text-sm text-slate-900 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                {aiResult}
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
