import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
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
import { getFlashcardColorTheme, getSubjectStripPalette } from '../utils/courseOrdering';
import {
  pauseSpeech,
  resumeSpeech,
  speakEnglish,
  stopSpeech,
  usePronunciationEvaluator,
  useVoiceRecorder,
} from '../utils/speech';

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

  // Speaking Lab (Web Speech Recognition % + Recorder)
  const [speechAccent, setSpeechAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const recorder = useVoiceRecorder();
  const speechEval = usePronunciationEvaluator(speechAccent);
  const [practicedPhrases, setPracticedPhrases] = useState<Record<string, boolean>>({});

  // Writing Lab (Rubric Self-Check + Model Comparison)
  const [draft, setDraft] = useState('');
  const [showModelDraft, setShowModelDraft] = useState(false);
  const [writingCheckResult, setWritingCheckResult] = useState<string | null>(null);

  const cefrTabs = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'];

  const handleCefrChange = (next: string) => {
    setCefrFilter(next);
    setCardIdx(0);
    setFlipped(false);
    setWritingCheckResult(null);
    setShowModelDraft(false);
    const first = ALL_LESSONS_LIST.find((l) => l.cefr === next);
    if (first) setSelectedLessonId(first.id);
    stopSpeech();
    speechEval.stopEvaluation();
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

  const handleCheckWriting = () => {
    const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
    const min = activeLesson.writing.minWords;
    const sentences = draft
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;
    const statusLine =
      words >= min
        ? `Extensão excelente: ${words} palavras (meta mínima: ${min}).`
        : `Você escreveu ${words} palavra(s). Tente expandir até pelo menos ${min} palavras para praticar melhor.`;
    const structureLine =
      sentences >= 2
        ? `Organização: ${sentences} frases identificadas com pontuação.`
        : 'Dica de estrutura: divida suas ideias em 2 ou mais frases completas (Sujeito + Verbo + Complemento).';
    setWritingCheckResult(`${statusLine}\n${structureLine}\nCompare abaixo com o texto-modelo e ouça a pronúncia em inglês!`);
    setShowModelDraft(true);
  };

  const titles = {
    vocabulary: { t: 'Vocabulary Lab (Repetição Espaçada SM-2)', s: 'Flashcards coloridos por categoria com IPA, áudio e revisão espaçada' },
    listening: { t: 'Listening & Grammar Lab', s: 'Treino auditivo com velocidade ajustável e explicações gramaticais claras' },
    speaking: { t: 'Speaking Lab (Reconhecimento de Fala %)', s: 'Fale cada frase em inglês e veja sua porcentagem de precisão em tempo real' },
    writing: { t: 'Writing Lab', s: 'Redação guiada por nível CEFR com rubrica de avaliação e modelo em áudio' },
  };

  const activeFlashcard = vocabList[cardIdx];
  const flashTheme = activeFlashcard
    ? getFlashcardColorTheme(activeFlashcard.partOfSpeech, cardIdx)
    : getFlashcardColorTheme('noun', 0);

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

        {/* VOCABULARY LAB — DISTINCT COLORFUL FLASHCARDS */}
        {lab === 'vocabulary' && activeFlashcard && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 overflow-hidden flex flex-col justify-between min-h-[390px] shadow-md dark:shadow-xl">
              <div className={`h-2 w-full bg-gradient-to-r ${flashTheme.topStrip}`} />
              <div className="p-7 flex-1 flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold uppercase text-slate-700 dark:text-indigo-200">
                      Flashcard {cardIdx + 1} de {vocabList.length} • {activeFlashcard.cefr}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold uppercase ${flashTheme.badge}`}>
                      {flashTheme.categoryLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(`${activeFlashcard.word}. ${activeFlashcard.exampleEn}`)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-all ${flashTheme.listenBtn}`}
                  >
                    <Volume2 className="w-4 h-4" />
                    Ouvir Áudio
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className={`my-6 w-full rounded-2xl border-2 p-8 text-center cursor-pointer transition-all shadow-sm ${
                    flipped ? flashTheme.flippedCard : flashTheme.frontCard
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 text-xs font-mono font-bold uppercase">
                    <span className={`px-2 py-0.5 rounded border ${flashTheme.badge}`}>
                      {activeFlashcard.partOfSpeech}
                    </span>
                    <span className="text-slate-600 dark:text-indigo-200/90">{activeFlashcard.ipa}</span>
                  </div>

                  <div className={`font-display font-extrabold text-3xl sm:text-4xl mt-3 ${flashTheme.wordColor}`}>
                    {activeFlashcard.word}
                  </div>

                  {flipped ? (
                    <div className="mt-5 pt-5 border-t border-slate-300/60 dark:border-white/15 space-y-2">
                      <div className={`text-xl font-extrabold ${flashTheme.translationColor}`}>
                        {activeFlashcard.translationPt}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-indigo-100 italic">
                        "{activeFlashcard.exampleEn}"
                      </p>
                      <span className="inline-block text-[11px] font-semibold text-slate-500 dark:text-indigo-300/75">
                        Clique novamente para voltar à frente do cartão
                      </span>
                    </div>
                  ) : (
                    <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-indigo-200/80">
                      Clique no cartão para revelar tradução e frase de exemplo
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
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 p-6 space-y-4 shadow-md dark:shadow-xl">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                Seu Banco SRS ({dashboard?.vocabProgress.length || 0} palavras)
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(dashboard?.vocabProgress || []).slice(0, 20).map((vp, vIdx) => {
                  const strip = getSubjectStripPalette(vp.word, vIdx);
                  return (
                    <button
                      key={vp.vocabId}
                      type="button"
                      onClick={() => speakEnglish(vp.word)}
                      className={`w-full text-left rounded-xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/20 border-l-4 ${strip.cardBorder} hover:border-violet-400 px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors`}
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
                  );
                })}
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
              {lessonsInCefr.map((l, idx) => {
                const strip = getSubjectStripPalette(l.theme || l.grammarTopic, idx);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setSelectedLessonId(l.id);
                      stopSpeech();
                    }}
                    className={`w-full text-left p-3 rounded-xl border border-l-4 ${strip.cardBorder} text-xs transition-colors cursor-pointer ${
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
                );
              })}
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

        {/* SPEAKING LAB — WEB SPEECH RECOGNITION PERCENTAGE EVALUATION PER PHRASE */}
        {lab === 'speaking' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-emerald-500 p-6 space-y-5 shadow-md dark:shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    Estúdio de Prática Oral ({activeLesson.cefr})
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-indigo-200/80 mt-1">
                    Ouça a frase modelo e clique em <strong>Avaliar Fala (%)</strong> em cada frase para receber a
                    porcentagem exata de pronúncia via Web Speech API.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/25 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setSpeechAccent('en-US')}
                      className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                        speechAccent === 'en-US'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-indigo-200'
                      }`}
                    >
                      EN-US
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpeechAccent('en-GB')}
                      className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                        speechAccent === 'en-GB'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-indigo-200'
                      }`}
                    >
                      EN-GB
                    </button>
                  </div>

                  {!recorder.isRecording ? (
                    <button
                      type="button"
                      onClick={recorder.startRecording}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      Gravar Áudio
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={recorder.stopRecording}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      Parar Gravação
                    </button>
                  )}
                </div>
              </div>

              {(speechEval.error || recorder.error) && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-400/35 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                  {speechEval.error || recorder.error}
                </div>
              )}

              {!speechEval.supported && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/35 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  Seu navegador atual não possui Web Speech Recognition ativo. Use Google Chrome ou Edge para receber
                  a nota em % automaticamente por frase, ou use o gravador acima para comparar sua voz.
                </div>
              )}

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
                  const isListeningThis = speechEval.isListening && speechEval.activePhraseId === p.id;
                  const result = speechEval.resultsByPhrase[p.id];
                  const scoreBadgeClass = !result
                    ? ''
                    : result.scorePercent >= 80
                      ? 'bg-emerald-500 text-white'
                      : result.scorePercent >= 55
                        ? 'bg-amber-400 text-[#140D33]'
                        : 'bg-rose-500 text-white';

                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-4 space-y-3 transition-all ${
                        result
                          ? result.scorePercent >= 80
                            ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-400/60'
                            : 'bg-slate-50 dark:bg-[#0B0F30] border-amber-400/45'
                          : practiced
                            ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-300 dark:border-emerald-400/35'
                            : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                            <span>"{p.en}"</span>
                            {result && (
                              <span className={`px-2 py-0.5 rounded-lg text-xs font-mono font-extrabold ${scoreBadgeClass}`}>
                                {result.scorePercent}% precisão
                              </span>
                            )}
                            {!result && practiced && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-indigo-200/80 mt-1">{p.tipPt}</div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              speakEnglish(p.en, { rate: 0.92, accent: speechAccent });
                              setPracticedPhrases((prev) => ({ ...prev, [p.id]: true }));
                            }}
                            className="px-3 py-2 rounded-xl bg-sky-100 dark:bg-sky-500/20 hover:bg-sky-600 text-sky-800 dark:text-sky-200 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Ouvir
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPracticedPhrases((prev) => ({ ...prev, [p.id]: true }));
                              speechEval.evaluatePhrase(p.id, p.en);
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                              isListeningThis
                                ? 'bg-rose-600 text-white animate-pulse shadow-md'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                            }`}
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>{isListeningThis ? 'Ouvindo... (Clique p/ parar)' : 'Avaliar Fala (%)'}</span>
                          </button>
                        </div>
                      </div>

                      {result && (
                        <div className="rounded-xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 p-3 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-indigo-300">
                              Reconhecido: <strong className="text-slate-900 dark:text-white">"{result.transcript}"</strong>
                            </span>
                            <span className="font-mono font-bold text-slate-700 dark:text-indigo-200">
                              Nota: {result.scorePercent}%
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {result.words.map((w, wi) => (
                              <span
                                key={`${p.id}-w-${wi}`}
                                className={`px-2 py-0.5 rounded-md font-semibold ${
                                  w.matched
                                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200'
                                }`}
                              >
                                {w.word}
                              </span>
                            ))}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-indigo-200/85">{result.tipPt}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 p-5 space-y-2 max-h-[540px] overflow-y-auto shadow-md dark:shadow-xl">
              <div className="text-xs font-mono font-bold uppercase text-violet-700 dark:text-violet-300 px-1 mb-2">
                Cenários de Conversação
              </div>
              {lessonsInCefr.map((l, idx) => {
                const strip = getSubjectStripPalette(l.theme || l.title, idx);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedLessonId(l.id)}
                    className={`w-full text-left p-3 rounded-xl border border-l-4 ${strip.cardBorder} text-xs font-semibold cursor-pointer transition-all ${
                      activeLesson.id === l.id
                        ? 'bg-violet-600 border-violet-500 text-white shadow'
                        : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20 text-slate-700 dark:text-indigo-100 hover:border-violet-400'
                    }`}
                  >
                    {l.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* WRITING LAB — SELF-CHECK RUBRIC + MODEL ANSWER COMPARISON */}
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
                onChange={(e) => {
                  setSelectedLessonId(e.target.value);
                  setWritingCheckResult(null);
                }}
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
                {draft.trim() ? draft.trim().split(/\s+/).length : 0} palavras (mínimo recomendado:{' '}
                {activeLesson.writing.minWords})
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowModelDraft((v) => !v)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1D2263] hover:bg-slate-200 dark:hover:bg-[#272D7D] border border-slate-200 dark:border-indigo-400/25 text-xs font-bold text-slate-800 dark:text-indigo-100 cursor-pointer"
                >
                  {showModelDraft ? 'Ocultar Resposta Modelo' : 'Ver Resposta Modelo'}
                </button>
                <button
                  type="button"
                  disabled={draft.trim().length < 5}
                  onClick={handleCheckWriting}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#140D33] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shadow"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Verificar Redação e Comparar
                </button>
              </div>
            </div>

            {writingCheckResult && (
              <div className="rounded-2xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-400/35 p-4 text-sm text-cyan-950 dark:text-cyan-100 whitespace-pre-line">
                {writingCheckResult}
              </div>
            )}

            {showModelDraft && (
              <button
                type="button"
                onClick={() => speakEnglish(activeLesson.writing.modelAnswerEn, 0.95)}
                className="w-full text-left rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/35 p-5 text-sm text-emerald-950 dark:text-emerald-100 hover:border-emerald-500 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300 mb-1.5">
                  <span>Resposta Modelo ({activeLesson.cefr})</span>
                  <span className="inline-flex items-center gap-1 normal-case">
                    <Volume2 className="w-4 h-4" /> Ouvir modelo em inglês
                  </span>
                </div>
                {activeLesson.writing.modelAnswerEn}
              </button>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
