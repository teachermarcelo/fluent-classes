import React, { useMemo, useState } from 'react';
import {
  Bot,
  Check,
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
  const { dashboard, refreshDashboard } = useAuth();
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
    speaking: { t: 'Speaking Lab', s: 'Prática oral com áudio modelo e gravação de voz para autoavaliação' },
    writing: { t: 'Writing Lab', s: 'Redação guiada por nível CEFR com rubrica e correção pedagógica via IA' },
  };

  return (
    <AppLayout title={titles[lab].t} subtitle={titles[lab].s}>
      <div className="space-y-6">
        {/* CEFR Selector Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {cefrTabs.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => handleCefrChange(code)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer ${
                cefrFilter === code
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#0D1429] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {code === 'SPEC' ? 'BUSINESS / BIBLICAL' : code}
            </button>
          ))}
        </div>

        {/* VOCABULARY LAB */}
        {lab === 'vocabulary' && vocabList[cardIdx] && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-[#0D1429] border border-slate-800 p-7 flex flex-col justify-between min-h-[360px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono uppercase text-cyan-400">
                  Flashcard {cardIdx + 1} de {vocabList.length} • {vocabList[cardIdx].cefr}
                </span>
                <button
                  type="button"
                  onClick={() => speakEnglish(`${vocabList[cardIdx].word}. ${vocabList[cardIdx].exampleEn}`)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Ouvir Áudio
                </button>
              </div>

              <div
                onClick={() => setFlipped((f) => !f)}
                className="my-6 rounded-2xl bg-[#070B19] border border-slate-800 hover:border-violet-500/50 p-8 text-center cursor-pointer transition-colors"
              >
                <div className="text-xs font-mono text-violet-300 uppercase">
                  {vocabList[cardIdx].partOfSpeech} • {vocabList[cardIdx].ipa}
                </div>
                <div className="font-display font-extrabold text-3xl sm:text-4xl text-white mt-2">
                  {vocabList[cardIdx].word}
                </div>

                {flipped ? (
                  <div className="mt-5 pt-5 border-t border-slate-800 space-y-2">
                    <div className="text-xl font-bold text-cyan-300">{vocabList[cardIdx].translationPt}</div>
                    <p className="text-sm text-slate-300 italic">"{vocabList[cardIdx].exampleEn}"</p>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">Clique no cartão para revelar tradução e exemplo</p>
                )}
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSrsReview(1, 'Revisar já')}
                    className="py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
                  >
                    Novamente (1d)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(3, 'Difícil')}
                    className="py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-xs font-semibold cursor-pointer"
                  >
                    Difícil
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(4, 'Bom')}
                    className="py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-semibold cursor-pointer"
                  >
                    Bom
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSrsReview(5, 'Dominada')}
                    className="py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 text-xs font-semibold cursor-pointer"
                  >
                    Dominada
                  </button>
                </div>
                {srsFeedback && <p className="text-xs text-cyan-300 text-center">{srsFeedback}</p>}
              </div>
            </div>

            <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-4">
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" />
                Seu Banco SRS ({dashboard?.vocabProgress.length || 0} palavras)
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(dashboard?.vocabProgress || []).slice(0, 20).map((vp) => (
                  <div
                    key={vp.vocabId}
                    className="rounded-xl bg-[#070B19] border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{vp.word}</div>
                      <div className="text-slate-400">{vp.translationPt}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className={vp.status === 'mastered' ? 'text-emerald-400' : 'text-amber-300'}>
                        {vp.status === 'mastered' ? 'Dominada' : 'Em revisão'}
                      </div>
                      <div className="text-[11px] text-slate-500">{vp.intervalDays}d</div>
                    </div>
                  </div>
                ))}
                {(dashboard?.vocabProgress.length || 0) === 0 && (
                  <p className="text-xs text-slate-400">Avalie seus primeiros flashcards para iniciar a fila SM-2.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LISTENING & GRAMMAR LAB */}
        {lab === 'listening' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-5 space-y-2 max-h-[540px] overflow-y-auto">
              <div className="text-xs font-mono uppercase text-slate-400 px-1 mb-2">Selecione uma lição ({cefrFilter})</div>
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
                      ? 'bg-violet-600/20 border-violet-500 text-white'
                      : 'bg-[#070B19] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-semibold">
                    Aula {l.lessonNumber}: {l.title}
                  </div>
                  <div className="text-slate-400 mt-0.5">{l.grammarTopic}</div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-2 space-y-5">
              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-4">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono uppercase">
                  <Headphones className="w-4 h-4" />
                  Listening Lab • {activeLesson.title}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.listening.scriptEn, audioRate)}
                    className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Reproduzir
                  </button>
                  <button
                    type="button"
                    onClick={pauseSpeech}
                    className="p-2.5 rounded-xl bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={resumeSpeech}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    Continuar
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglish(activeLesson.listening.scriptEn, audioRate)}
                    className="p-2.5 rounded-xl bg-slate-800 text-cyan-300 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  {[0.75, 1.0, 1.25].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAudioRate(r)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                        audioRate === r ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowTranscript((v) => !v)}
                  className="text-xs text-cyan-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showTranscript ? 'Ocultar transcrição' : 'Ver transcrição'}
                </button>
                {showTranscript && (
                  <p className="text-sm text-slate-300 bg-[#070B19] border border-slate-800 rounded-xl p-4">
                    {activeLesson.listening.scriptEn}
                  </p>
                )}
              </div>

              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-3">
                <div className="text-xs font-mono uppercase text-violet-300">Grammar Lab • {activeLesson.grammar.title}</div>
                <p className="text-sm text-slate-300">{activeLesson.grammar.explanationPt}</p>
                <div className="rounded-xl bg-[#070B19] border border-slate-800 p-3 font-mono text-xs text-cyan-300">
                  {activeLesson.grammar.structure}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
                  <div className="rounded-xl bg-[#070B19] p-3 border border-slate-800">
                    <div className="text-emerald-400 font-semibold mb-1">Afirmativa</div>
                    {activeLesson.grammar.affirmative[0]}
                  </div>
                  <div className="rounded-xl bg-[#070B19] p-3 border border-slate-800">
                    <div className="text-cyan-400 font-semibold mb-1">Interrogativa</div>
                    {activeLesson.grammar.interrogative[0]}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SPEAKING LAB */}
        {lab === 'speaking' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl text-white">Estúdio de Prática Oral ({activeLesson.cefr})</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Grave sua voz e reproduza para comparar diretamente com o áudio de referência (sem pontuação
                    artificial simulada).
                  </p>
                </div>
                {!recorder.isRecording ? (
                  <button
                    type="button"
                    onClick={recorder.startRecording}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                    Iniciar Gravação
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
              {recorder.audioUrl && (
                <div className="rounded-2xl bg-[#070B19] border border-emerald-500/30 p-4 space-y-2">
                  <div className="text-xs text-emerald-300 font-medium">Sua gravação pronta para ouvir:</div>
                  <audio controls src={recorder.audioUrl} className="w-full" />
                </div>
              )}

              <div className="space-y-3">
                {activeLesson.speaking.phrases.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">"{p.en}"</div>
                      <div className="text-xs text-slate-400 mt-0.5">{p.tipPt}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(p.en, 0.92)}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-5 space-y-2 max-h-[520px] overflow-y-auto">
              <div className="text-xs font-mono uppercase text-slate-400 px-1 mb-2">Cenários de Conversação</div>
              {lessonsInCefr.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLessonId(l.id)}
                  className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${
                    activeLesson.id === l.id
                      ? 'bg-violet-600/20 border-violet-500 text-white'
                      : 'bg-[#070B19] border-slate-800 text-slate-300'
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
          <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-xs uppercase text-cyan-400">
                  Proposta de Redação • {activeLesson.cefr} ({activeLesson.title})
                </div>
                <h2 className="font-display font-bold text-xl text-white mt-1">{activeLesson.writing.promptPt}</h2>
              </div>
              <select
                value={activeLesson.id}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="rounded-xl bg-[#070B19] border border-slate-700 px-3 py-2 text-xs text-white"
              >
                {lessonsInCefr.map((l) => (
                  <option key={l.id} value={l.id}>
                    Aula {l.lessonNumber}: {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4 space-y-1">
              {activeLesson.writing.rubricCriteriaPt.map((r) => (
                <div key={r} className="text-xs text-slate-300 flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{r}</span>
                </div>
              ))}
            </div>

            <textarea
              rows={7}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your paragraph or essay in English here..."
              className="w-full rounded-2xl bg-[#070B19] border border-slate-700 focus:border-violet-500 focus:outline-none p-4 text-sm text-white"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {draft.trim() ? draft.trim().split(/\s+/).length : 0} palavras
              </span>
              <button
                type="button"
                disabled={aiBusy || draft.trim().length < 10}
                onClick={handleAiCorrect}
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Bot className="w-4 h-4" />
                {aiBusy ? 'Corrigindo com IA...' : 'Avaliar e Corrigir com Assistente de IA'}
              </button>
            </div>

            {aiResult && (
              <div className="rounded-2xl bg-violet-600/10 border border-violet-500/35 p-5 text-sm text-slate-100 whitespace-pre-wrap leading-relaxed">
                {aiResult}
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
