import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Headphones,
  Layers,
  MessageSquare,
  Mic,
  PenTool,
  Play,
  Puzzle,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { FullLesson, LessonSectionKey, VocabularyItem } from '../types/lms';
import { scorePronunciation, speakEnglish } from '../utils/speech';

/* ============================================================================
 * 1. 4-STAGE PEDAGOGICAL JOURNEY BAR (Ativação -> Apresentação -> Atividades -> Produção)
 * ========================================================================== */
interface PedagogicalJourneyBarProps {
  activeKey: LessonSectionKey;
  completedKeys: LessonSectionKey[];
  visibleKeys: LessonSectionKey[];
  onSelectSection: (key: LessonSectionKey) => void;
}

const STAGE_DEFS: {
  id: 'activation' | 'presentation' | 'practice' | 'production';
  stepNum: string;
  label: string;
  subtitle: string;
  keys: LessonSectionKey[];
  activeClasses: string;
  doneClasses: string;
}[] = [
  {
    id: 'activation',
    stepNum: '01',
    label: 'Ativação',
    subtitle: 'Aquecimento & Vídeo',
    keys: ['video'],
    activeClasses: 'bg-amber-500/15 border-amber-500 text-amber-950 dark:text-amber-200',
    doneClasses: 'bg-emerald-500/10 border-emerald-500/45 text-emerald-900 dark:text-emerald-200',
  },
  {
    id: 'presentation',
    stepNum: '02',
    label: 'Apresentação',
    subtitle: 'Leitura, Áudio, Gramática & Vocab',
    keys: ['reading', 'listening', 'grammar', 'vocabulary'],
    activeClasses: 'bg-sky-500/15 border-sky-500 text-sky-950 dark:text-sky-200',
    doneClasses: 'bg-emerald-500/10 border-emerald-500/45 text-emerald-900 dark:text-emerald-200',
  },
  {
    id: 'practice',
    stepNum: '03',
    label: 'Atividades',
    subtitle: 'Frases, Pares, Ditado & Quiz',
    keys: ['exercises'],
    activeClasses: 'bg-rose-500/15 border-rose-500 text-rose-950 dark:text-rose-200',
    doneClasses: 'bg-emerald-500/10 border-emerald-500/45 text-emerald-900 dark:text-emerald-200',
  },
  {
    id: 'production',
    stepNum: '04',
    label: 'Produção',
    subtitle: 'Role-Play Oral & Escrita Real',
    keys: ['speaking', 'writing'],
    activeClasses: 'bg-violet-500/15 border-violet-500 text-violet-950 dark:text-violet-200',
    doneClasses: 'bg-emerald-500/10 border-emerald-500/45 text-emerald-900 dark:text-emerald-200',
  },
];

export const LessonPedagogicalJourneyBar: React.FC<PedagogicalJourneyBarProps> = ({
  activeKey,
  completedKeys,
  visibleKeys,
  onSelectSection,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {STAGE_DEFS.map((stage) => {
        const available = stage.keys.filter((k) => visibleKeys.includes(k));
        if (available.length === 0) return null;
        const isCurrent = available.includes(activeKey);
        const doneCount = available.filter((k) => completedKeys.includes(k)).length;
        const isAllDone = doneCount === available.length;

        return (
          <button
            key={stage.id}
            type="button"
            onClick={() => onSelectSection(available[0])}
            className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
              isCurrent
                ? `${stage.activeClasses} shadow-sm`
                : isAllDone
                  ? stage.doneClasses
                  : 'bg-white dark:bg-[#131645] border-slate-200 dark:border-indigo-400/20 text-slate-700 dark:text-indigo-200 hover:border-violet-400'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold opacity-80">
                {stage.stepNum}. {stage.label}
              </span>
              {isAllDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <span className="font-mono text-[11px] font-semibold tabular-nums opacity-75">
                  {doneCount}/{available.length}
                </span>
              )}
            </div>
            <div className="text-[11px] opacity-80 truncate mt-0.5">{stage.subtitle}</div>
          </button>
        );
      })}
    </div>
  );
};

/* ============================================================================
 * 2. WARM-UP / ATIVAÇÃO CARD (Stage 1: Schema Activation + Audio Hook)
 * ========================================================================== */
export const WarmUpActivationCard: React.FC<{ lesson: FullLesson }> = ({ lesson }) => {
  const [selectedHook, setSelectedHook] = useState<string | null>(null);
  const [pickedWarmOpt, setPickedWarmOpt] = useState<string | null>(null);

  const isCorrect = pickedWarmOpt === lesson.warmUp.correctAnswer;

  return (
    <div className="rounded-2xl border border-amber-300 dark:border-amber-400/35 bg-amber-50/60 dark:bg-[#1A1438] overflow-hidden">
      <div className="px-5 py-3.5 bg-amber-100/80 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-400/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-600 dark:text-amber-300" />
          <span className="font-display font-bold text-sm text-amber-950 dark:text-amber-100">
            Etapa 1 · Ativação Rápida (Warm-Up)
          </span>
        </div>
        <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
          {pickedWarmOpt ? (isCorrect ? 'Ativação concluída' : 'Revisado') : '1–2 min para destravar'}
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* Part A: Personal Schema Activation */}
        {lesson.warmUp.activationHookPt && lesson.warmUp.activationChoicesPt && (
          <div className="space-y-2">
            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-indigo-100">
              {lesson.warmUp.activationHookPt}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {lesson.warmUp.activationChoicesPt.map((choice) => {
                const active = selectedHook === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setSelectedHook(choice)}
                    className={`px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-[#140D33] border-amber-500 font-bold shadow-sm'
                        : 'bg-white dark:bg-[#0F133A] border-amber-200 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-100 hover:border-amber-400'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Part B: Contextual Audio Vocab Teaser */}
        <div className="rounded-xl bg-white dark:bg-[#0D1036] border border-amber-200 dark:border-indigo-400/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
              {lesson.warmUp.questionPt}
            </p>
            <button
              type="button"
              onClick={() => speakEnglish(lesson.warmUp.promptEn, 0.92)}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#140D33] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Ouvir Frase
            </button>
          </div>

          <button
            type="button"
            onClick={() => speakEnglish(lesson.warmUp.promptEn, 0.92)}
            className="w-full text-left px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/30 font-display font-bold text-sm sm:text-base text-slate-900 dark:text-amber-100 hover:border-amber-400 cursor-pointer transition-colors"
          >
            &ldquo;{lesson.warmUp.promptEn}&rdquo;
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {lesson.warmUp.options.map((opt) => {
              const isPicked = pickedWarmOpt === opt;
              const isRight = opt === lesson.warmUp.correctAnswer;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setPickedWarmOpt(opt);
                    if (isRight) speakEnglish(lesson.warmUp.promptEn, 0.95);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                    !pickedWarmOpt
                      ? 'bg-slate-50 dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 hover:border-amber-500 text-slate-800 dark:text-indigo-100'
                      : isPicked && isRight
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-bold'
                        : isPicked && !isRight
                          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-500 text-rose-950 dark:text-rose-100 font-bold'
                          : isRight
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-semibold'
                            : 'bg-slate-100 dark:bg-[#101340] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-300/50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {pickedWarmOpt && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 ${
                isCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-400/35'
                  : 'bg-amber-50 dark:bg-amber-500/15 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-400/35'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{lesson.warmUp.feedbackPt}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. INTERACTIVE READING WITH CLICKABLE KEYWORD GLOSSARY
 * ========================================================================== */
export const InteractiveReadingHighlighter: React.FC<{
  passageEn: string;
  vocabulary: VocabularyItem[];
}> = ({ passageEn, vocabulary }) => {
  const [selectedVocab, setSelectedVocab] = useState<VocabularyItem | null>(null);

  const vocabLookup = useMemo(() => {
    const map = new Map<string, VocabularyItem>();
    for (const v of vocabulary) {
      map.set(v.word.toLowerCase(), v);
    }
    return map;
  }, [vocabulary]);

  const sentences = useMemo(
    () => passageEn.split(/(?<=[.!?])\s+/).filter(Boolean),
    [passageEn]
  );

  return (
    <div className="space-y-3.5">
      {/* Clickable Key Terms Glossary Strip */}
      {vocabulary.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 mr-1">
            Palavras-chave do texto (clique para ouvir e traduzir):
          </span>
          {vocabulary.map((v) => {
            const active = selectedVocab?.id === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSelectedVocab(v);
                  speakEnglish(v.word, 0.9);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white dark:bg-[#15184B] border-sky-200 dark:border-sky-400/30 text-sky-900 dark:text-sky-200 hover:border-sky-500'
                }`}
              >
                {v.word}
              </button>
            );
          })}
        </div>
      )}

      {selectedVocab && (
        <div className="rounded-xl bg-white dark:bg-[#151A50] border border-sky-300 dark:border-sky-400/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <strong className="text-sm text-slate-900 dark:text-white">{selectedVocab.word}</strong>
              <span className="font-mono text-sky-700 dark:text-sky-300">{selectedVocab.ipa}</span>
              <span className="text-slate-400">·</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-300">{selectedVocab.translationPt}</span>
            </div>
            <p className="text-slate-600 dark:text-indigo-200/85 italic">&ldquo;{selectedVocab.exampleEn}&rdquo;</p>
          </div>
          <button
            type="button"
            onClick={() => speakEnglish(`${selectedVocab.word}. ${selectedVocab.exampleEn}`, 0.92)}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Ouvir Exemplo
          </button>
        </div>
      )}

      {/* Sentence-by-sentence clickable audio passage with highlighted vocab tokens */}
      <div className="flex flex-wrap gap-1.5 leading-relaxed">
        {sentences.map((sentence, sIdx) => {
          const words = sentence.split(/(\s+)/);
          return (
            <span
              key={sIdx}
              onClick={() => speakEnglish(sentence, 0.92)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  speakEnglish(sentence, 0.92);
                }
              }}
              className="text-left text-base sm:text-lg text-slate-900 dark:text-white hover:bg-sky-200/60 dark:hover:bg-sky-500/20 rounded-lg px-1.5 py-0.5 transition-colors cursor-pointer"
              title="Clique para ouvir esta frase em inglês"
            >
              {words.map((token, tIdx) => {
                const clean = token.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
                const hit = clean ? vocabLookup.get(clean) : undefined;
                if (!hit) return <React.Fragment key={tIdx}>{token}</React.Fragment>;
                return (
                  <span
                    key={tIdx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVocab(hit);
                      speakEnglish(hit.word, 0.9);
                    }}
                    className="underline decoration-sky-500 decoration-2 underline-offset-4 font-bold text-sky-800 dark:text-sky-300 hover:text-violet-700 dark:hover:text-amber-300"
                    title={`${hit.word} = ${hit.translationPt}`}
                  >
                    {token}
                  </span>
                );
              })}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. LISTENING CLOZE DRILL (Listen & Complete Gaps with Word Bank)
 * ========================================================================== */
export const ListeningClozeDrill: React.FC<{
  cloze: NonNullable<FullLesson['listening']['clozeChallenge']>;
}> = ({ cloze }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [activeGapId, setActiveGapId] = useState<string>(cloze.items[0]?.id || '');
  const [checked, setChecked] = useState(false);

  const handlePickWord = (word: string) => {
    const targetId = activeGapId || cloze.items.find((it) => !answers[it.id])?.id || cloze.items[0]?.id;
    if (!targetId) return;
    setAnswers((prev) => ({ ...prev, [targetId]: word }));
    setChecked(false);
    const nextEmpty = cloze.items.find((it) => it.id !== targetId && !answers[it.id]);
    if (nextEmpty) setActiveGapId(nextEmpty.id);
  };

  const correctCount = cloze.items.filter(
    (it) => (answers[it.id] || '').trim().toLowerCase() === it.answer.trim().toLowerCase()
  ).length;

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0D1036] border border-cyan-300 dark:border-cyan-400/30 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5">
            <Headphones className="w-4 h-4" />
            <span>Atividade Prática · Ouça e Complete as Lacunas</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-indigo-200/80 mt-0.5">
            Clique no áudio de cada frase e escolha a palavra correta do banco abaixo para preencher o espaço.
          </p>
        </div>
        {checked && (
          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            Acertos: {correctCount}/{cloze.items.length}
          </span>
        )}
      </div>

      {/* Clickable Word Bank */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-cyan-50/70 dark:bg-[#13184A] border border-cyan-200 dark:border-cyan-400/20">
        <span className="text-[11px] font-bold text-cyan-900 dark:text-cyan-200 mr-1">Banco de palavras:</span>
        {cloze.wordBank.map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => handlePickWord(w)}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C2366] hover:bg-cyan-600 hover:text-white border border-cyan-300 dark:border-cyan-400/35 text-xs font-bold text-slate-900 dark:text-white transition-colors cursor-pointer"
          >
            {w}
          </button>
        ))}
      </div>

      {/* Sentences with interactive gaps */}
      <div className="space-y-2.5">
        {cloze.items.map((item, idx) => {
          const picked = answers[item.id] || '';
          const isSelected = activeGapId === item.id;
          const isRight = picked.trim().toLowerCase() === item.answer.trim().toLowerCase();

          return (
            <div
              key={item.id}
              className="rounded-xl bg-slate-50 dark:bg-[#121647] border border-slate-200 dark:border-indigo-400/20 p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-800 dark:text-indigo-100 leading-relaxed flex-1">
                <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300 mr-1">
                  {idx + 1}.
                </span>
                <span>{item.beforeBlank}</span>
                <button
                  type="button"
                  onClick={() => setActiveGapId(item.id)}
                  className={`px-3 py-1 rounded-lg border-2 font-bold text-xs sm:text-sm min-w-[96px] text-center transition-all cursor-pointer ${
                    checked
                      ? isRight
                        ? 'bg-emerald-100 dark:bg-emerald-500/25 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                        : 'bg-rose-100 dark:bg-rose-500/25 border-rose-500 text-rose-900 dark:text-rose-100'
                      : isSelected
                        ? 'bg-cyan-100 dark:bg-cyan-500/25 border-cyan-500 text-cyan-950 dark:text-white'
                        : 'bg-white dark:bg-[#0B0E30] border-dashed border-slate-400 dark:border-indigo-400/50 text-slate-600 dark:text-indigo-200'
                  }`}
                >
                  {picked || '______'}
                </button>
                <span>{item.afterBlank}</span>
                {checked && !isRight && (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 ml-1">
                    (Correto: {item.answer})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => speakEnglish(item.fullSentence, 0.88)}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Ouvir
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Conferir Lacunas
        </button>
        <button
          type="button"
          onClick={() => {
            setAnswers({});
            setChecked(false);
            setActiveGapId(cloze.items[0]?.id || '');
          }}
          className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#191E5A] border border-slate-200 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Limpar
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. QUICK VOCABULARY MATCHING GAME (Interactive Pair Connector)
 * ========================================================================== */
export const VocabQuickMatchDrill: React.FC<{
  pairs: { id: string; leftEn: string; rightPt: string; ipa?: string }[];
  title?: string;
}> = ({ pairs, title = 'Desafio Rápido · Conecte Inglês ↔ Português' }) => {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  const shuffledRight = useMemo(() => {
    const arr = [...pairs];
    // Deterministic reorder based on string lengths so order differs from left column
    arr.sort((a, b) => (a.rightPt.charCodeAt(0) + a.rightPt.length * 7) - (b.rightPt.charCodeAt(0) + b.rightPt.length * 7));
    return arr;
  }, [pairs]);

  const handleRightClick = (pair: { id: string; leftEn: string; rightPt: string }) => {
    if (!selectedLeft || matchedIds.includes(pair.id)) return;
    if (selectedLeft === pair.id) {
      setMatchedIds((prev) => [...prev, pair.id]);
      setSelectedLeft(null);
      speakEnglish(pair.leftEn, 0.95);
    } else {
      setWrongFlash(pair.id);
      window.setTimeout(() => setWrongFlash(null), 650);
    }
  };

  const allMatched = pairs.length > 0 && matchedIds.length === pairs.length;

  return (
    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-400/30 bg-indigo-50/50 dark:bg-[#0D1036] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
            <Puzzle className="w-4 h-4 text-violet-600 dark:text-cyan-300" />
            <span>{title}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-indigo-300/80 mt-0.5">
            Clique primeiro em uma palavra em <strong>Inglês</strong> e depois na tradução correspondente em <strong>Português</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            {matchedIds.length}/{pairs.length} pares
          </span>
          {matchedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMatchedIds([]);
                setSelectedLeft(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#191E5A] border border-slate-200 dark:border-indigo-400/30 text-[11px] font-semibold text-slate-700 dark:text-indigo-200 cursor-pointer"
            >
              Recomeçar
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Left: English */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-500 dark:text-indigo-300">Inglês</div>
          {pairs.map((p) => {
            const isMatched = matchedIds.includes(p.id);
            const isPicked = selectedLeft === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  setSelectedLeft(p.id);
                  speakEnglish(p.leftEn, 0.92);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isMatched
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-900 dark:text-emerald-200 opacity-85'
                    : isPicked
                      ? 'bg-violet-600 text-white border-violet-500 shadow-sm'
                      : 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 text-slate-900 dark:text-white hover:border-violet-400'
                }`}
              >
                <span>{p.leftEn}</span>
                {isMatched ? <Check className="w-4 h-4 shrink-0" /> : <Volume2 className="w-3.5 h-3.5 opacity-70 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Right: Portuguese */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-500 dark:text-indigo-300">Português</div>
          {shuffledRight.map((p) => {
            const isMatched = matchedIds.includes(p.id);
            const isWrong = wrongFlash === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isMatched}
                onClick={() => handleRightClick(p)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isMatched
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500 text-emerald-900 dark:text-emerald-200 opacity-85'
                    : isWrong
                      ? 'bg-rose-100 dark:bg-rose-500/25 border-rose-500 text-rose-900 dark:text-rose-100'
                      : selectedLeft
                        ? 'bg-white dark:bg-[#181D59] border-violet-300 dark:border-violet-400/45 text-slate-900 dark:text-white hover:bg-violet-50 dark:hover:bg-violet-500/20'
                        : 'bg-white dark:bg-[#15184B] border-slate-200 dark:border-indigo-400/25 text-slate-800 dark:text-indigo-100'
                }`}
              >
                <span>{p.rightPt}</span>
                {isMatched && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {allMatched && (
        <div className="rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-400 px-4 py-2.5 text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Parabéns! Todos os pares de vocabulário foram conectados corretamente.</span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. SPEAKING PRODUCTION STUDIO (Role-Play + Free Oral Production with %)
 * ========================================================================== */
interface SpeechEvalHookShape {
  isListening: boolean;
  activePhraseId: string | null;
  resultsByPhrase: Record<
    string,
    { scorePercent: number; transcript: string; words: { word: string; matched: boolean }[] }
  >;
  evaluatePhrase: (phraseId: string, expectedText: string) => void;
}

export const SpeakingProductionStudio: React.FC<{
  lesson: FullLesson;
  speechEval: SpeechEvalHookShape;
}> = ({ lesson, speechEval }) => {
  const [showRolePlayHint, setShowRolePlayHint] = useState(true);
  const rolePlayId = `${lesson.id}-roleplay-turn`;
  const rolePlayRes = speechEval.resultsByPhrase[rolePlayId];
  const isListeningRolePlay = speechEval.isListening && speechEval.activePhraseId === rolePlayId;

  return (
    <div className="space-y-5 pt-2">
      {/* A. Role-Play Interativo (Simulação de Diálogo) */}
      <div className="rounded-2xl border border-violet-300 dark:border-violet-400/35 bg-violet-50/60 dark:bg-[#14113E] overflow-hidden">
        <div className="px-5 py-3.5 bg-violet-100/80 dark:bg-violet-500/15 border-b border-violet-200 dark:border-violet-400/25 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-violet-700 dark:text-violet-300" />
            <span className="font-display font-bold text-sm text-violet-950 dark:text-violet-100">
              Produção Oral · Simulação de Diálogo (Role-Play)
            </span>
          </div>
          {rolePlayRes && (
            <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
              Precisão: {rolePlayRes.scorePercent}%
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-indigo-200/90">
            {lesson.speaking.dialoguePrompt.scenarioPt}
          </p>

          {/* Partner Line */}
          <div className="rounded-xl bg-white dark:bg-[#0D1036] border border-cyan-300 dark:border-cyan-400/35 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                Turno 1 · Parceiro de Conversa
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                &ldquo;{lesson.speaking.dialoguePrompt.partnerLineEn}&rdquo;
              </p>
            </div>
            <button
              type="button"
              onClick={() => speakEnglish(lesson.speaking.dialoguePrompt.partnerLineEn, 0.94)}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Ouvir Parceiro
            </button>
          </div>

          {/* Student Response Turn */}
          <div className="rounded-xl bg-white dark:bg-[#0D1036] border border-emerald-300 dark:border-emerald-400/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Turno 2 · Sua Resposta em Inglês
              </div>
              <button
                type="button"
                onClick={() => setShowRolePlayHint((v) => !v)}
                className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
              >
                {showRolePlayHint ? 'Modo Desafio (Ocultar Modelo)' : 'Mostrar Resposta Sugerida'}
              </button>
            </div>

            {showRolePlayHint && (
              <p className="text-sm font-semibold text-slate-800 dark:text-indigo-100 bg-emerald-50/70 dark:bg-emerald-500/10 rounded-lg px-3 py-2 border border-emerald-200 dark:border-emerald-400/20">
                Sugestão: &ldquo;{lesson.speaking.dialoguePrompt.suggestedResponseEn}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => speakEnglish(lesson.speaking.dialoguePrompt.suggestedResponseEn, 0.94)}
                className="px-3.5 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 hover:bg-emerald-600 text-emerald-800 dark:text-emerald-200 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Ouvir Sugestão
              </button>
              <button
                type="button"
                onClick={() =>
                  speechEval.evaluatePhrase(rolePlayId, lesson.speaking.dialoguePrompt.suggestedResponseEn)
                }
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isListeningRolePlay
                    ? 'bg-rose-600 text-white'
                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                {isListeningRolePlay ? 'Ouvindo sua resposta...' : 'Responder no Role-Play (%)'}
              </button>
            </div>

            {rolePlayRes && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/25 p-3 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 dark:text-indigo-300">
                  <span>
                    Reconhecido: <strong className="text-slate-900 dark:text-white">&ldquo;{rolePlayRes.transcript}&rdquo;</strong>
                  </span>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {rolePlayRes.scorePercent}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* B. Free Oral Production (Personal Speaking Prompts) */}
      {lesson.speaking.freeProductionPrompts && lesson.speaking.freeProductionPrompts.length > 0 && (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50/40 dark:bg-[#0C1E33] p-5 space-y-3.5">
          <div>
            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Desafio de Produção Livre · Fale Sobre Você</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-indigo-200/80 mt-0.5">
              Ouça a pergunta, comece com a estrutura sugerida e tente incluir as palavras-alvo em voz alta.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {lesson.speaking.freeProductionPrompts.map((fp) => {
              const fpRes = speechEval.resultsByPhrase[fp.id];
              const isListeningFp = speechEval.isListening && speechEval.activePhraseId === fp.id;
              return (
                <div
                  key={fp.id}
                  className="rounded-xl bg-white dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/25 p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="font-bold text-sm text-slate-900 dark:text-white">{fp.questionEn}</div>
                    <p className="text-xs text-slate-600 dark:text-indigo-200/80">{fp.questionPt}</p>
                    <div className="text-xs font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1.5 rounded-lg">
                      Comece com: {fp.starterEn}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakEnglish(fp.questionEn, 0.92)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#191E5A] text-slate-800 dark:text-indigo-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir Pergunta
                      </button>
                      <button
                        type="button"
                        onClick={() => speechEval.evaluatePhrase(fp.id, `${fp.starterEn} ${fp.targetWords.join(' ')}`)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                          isListeningFp ? 'bg-rose-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        {isListeningFp ? 'Ouvindo...' : 'Falar Resposta'}
                      </button>
                    </div>
                    {fpRes && (
                      <div className="text-xs text-slate-700 dark:text-indigo-200 bg-slate-50 dark:bg-[#15184B] rounded-lg px-2.5 py-1.5">
                        Você disse: <strong>&ldquo;{fpRes.transcript}&rdquo;</strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 7. FULL ACTIVITIES ARENA (5 Interactive Activity Types + Audio Quiz Fix!)
 * ========================================================================== */
type ArenaTab = 'builder' | 'matching' | 'cloze' | 'dictation' | 'quiz';

interface FullActivitiesArenaProps {
  lesson: FullLesson;
  quizAnswers: Record<string, string>;
  setQuizAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  quizSubmitted: boolean;
  quizScorePercent: number;
  quizCorrectCount: number;
  onSubmitQuiz: () => void;
}

export const FullActivitiesArena: React.FC<FullActivitiesArenaProps> = ({
  lesson,
  quizAnswers,
  setQuizAnswers,
  quizSubmitted,
  quizScorePercent,
  quizCorrectCount,
  onSubmitQuiz,
}) => {
  const pack = lesson.activitiesPack;
  const [arenaTab, setArenaTab] = useState<ArenaTab>('builder');

  // 1. Sentence Builders state (array of picked word indices per builder item)
  const [pickedIndicesByBuilder, setPickedIndicesByBuilder] = useState<Record<string, number[]>>({});
  const [checkedBuilders, setCheckedBuilders] = useState<Record<string, boolean>>({});

  // 3. Word Bank Cloze state
  const [clozeAnswers, setClozeAnswers] = useState<Record<string, string>>({});
  const [activeClozeId, setActiveClozeId] = useState<string>(pack?.wordBankCloze.items[0]?.id || '');
  const [clozeChecked, setClozeChecked] = useState(false);

  // 4. Audio Dictation state
  const [dictationInputs, setDictationInputs] = useState<Record<string, string>>({});
  const [dictationChecked, setDictationChecked] = useState<Record<string, boolean>>({});

  const builders = pack?.sentenceBuilders || [];
  const matchingPairs = pack?.matchingPairs || [];
  const wordBankCloze = pack?.wordBankCloze;
  const dictationItems = pack?.dictationItems || [];

  const solvedBuildersCount = builders.filter((b) => {
    const idxs = pickedIndicesByBuilder[b.id] || [];
    const assembled = idxs.map((idx) => b.scrambledWords[idx]).join(' ').trim().toLowerCase();
    return assembled === b.targetSentence.trim().toLowerCase();
  }).length;

  const solvedClozeCount = (wordBankCloze?.items || []).filter(
    (it) => (clozeAnswers[it.id] || '').trim().toLowerCase() === it.correctWord.trim().toLowerCase()
  ).length;

  const arenaTabs: { key: ArenaTab; label: string; icon: React.ComponentType<{ className?: string }>; badge: string }[] = [
    {
      key: 'builder',
      label: '1. Montar Frases',
      icon: Shuffle,
      badge: `${solvedBuildersCount}/${builders.length}`,
    },
    {
      key: 'matching',
      label: '2. Ligar Pares',
      icon: Puzzle,
      badge: `${matchingPairs.length}`,
    },
    {
      key: 'cloze',
      label: '3. Completar Lacunas',
      icon: Layers,
      badge: `${solvedClozeCount}/${wordBankCloze?.items.length || 0}`,
    },
    {
      key: 'dictation',
      label: '4. Ditado com Áudio',
      icon: Headphones,
      badge: `${dictationItems.length}`,
    },
    {
      key: 'quiz',
      label: '5. Quiz Final',
      icon: Award,
      badge: quizSubmitted ? `${quizScorePercent}%` : `${lesson.quiz.length}`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Segmented 5-Activity Selector Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-[#0B0E2E] border border-slate-200 dark:border-indigo-400/20">
        {arenaTabs.map((t) => {
          const Icon = t.icon;
          const active = arenaTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setArenaTab(t.key)}
              className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-indigo-200 hover:bg-white dark:hover:bg-[#171B54]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? 'text-rose-100' : 'text-slate-500 dark:text-indigo-300'
                }`}
              >
                ({t.badge})
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SENTENCE BUILDERS (Clickable Word Tiles!) */}
      {arenaTab === 'builder' && (
        <div className="space-y-4">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/85">
            Clique nas palavras embaralhadas na ordem correta para formar frases autênticas desta aula. Clique em uma palavra já escolhida para devolvê-la.
          </div>

          {builders.map((b, bIdx) => {
            const pickedIdxs = pickedIndicesByBuilder[b.id] || [];
            const assembled = pickedIdxs.map((idx) => b.scrambledWords[idx]).join(' ');
            const isChecked = Boolean(checkedBuilders[b.id]);
            const isCorrect = assembled.trim().toLowerCase() === b.targetSentence.trim().toLowerCase();

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/25 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    {bIdx + 1}. {b.translationPt}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(b.targetSentence, 0.85)}
                    className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Ouvir Dica
                  </button>
                </div>

                {/* Assembled sentence dropzone */}
                <div
                  className={`min-h-[48px] rounded-xl border-2 p-2.5 flex flex-wrap items-center gap-1.5 ${
                    isChecked
                      ? isCorrect
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500'
                        : 'bg-rose-50 dark:bg-rose-500/15 border-rose-500'
                      : 'bg-white dark:bg-[#141848] border-dashed border-slate-300 dark:border-indigo-400/35'
                  }`}
                >
                  {pickedIdxs.length === 0 ? (
                    <span className="text-xs text-slate-400 dark:text-indigo-300/60 px-1">
                      Clique nas palavras abaixo para montar a frase...
                    </span>
                  ) : (
                    pickedIdxs.map((wordIdx, pos) => (
                      <button
                        key={`${wordIdx}-${pos}`}
                        type="button"
                        onClick={() => {
                          setPickedIndicesByBuilder((prev) => ({
                            ...prev,
                            [b.id]: (prev[b.id] || []).filter((_, i) => i !== pos),
                          }));
                          setCheckedBuilders((prev) => ({ ...prev, [b.id]: false }));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        {b.scrambledWords[wordIdx]}
                      </button>
                    ))
                  )}
                </div>

                {/* Word bank tiles */}
                <div className="flex flex-wrap gap-2">
                  {b.scrambledWords.map((word, wIdx) => {
                    const alreadyUsed = pickedIdxs.includes(wIdx);
                    return (
                      <button
                        key={`${wIdx}-${word}`}
                        type="button"
                        disabled={alreadyUsed}
                        onClick={() => {
                          setPickedIndicesByBuilder((prev) => ({
                            ...prev,
                            [b.id]: [...(prev[b.id] || []), wIdx],
                          }));
                          setCheckedBuilders((prev) => ({ ...prev, [b.id]: false }));
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                          alreadyUsed
                            ? 'bg-slate-200 dark:bg-[#10133C] border-slate-200 dark:border-indigo-400/10 text-slate-400 dark:text-indigo-400/35'
                            : 'bg-white dark:bg-[#1A1F5B] hover:border-rose-500 border-slate-300 dark:border-indigo-400/35 text-slate-900 dark:text-white'
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pickedIdxs.length === 0}
                      onClick={() => {
                        setCheckedBuilders((prev) => ({ ...prev, [b.id]: true }));
                        if (isCorrect) speakEnglish(b.targetSentence, 0.95);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verificar Frase
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPickedIndicesByBuilder((prev) => ({ ...prev, [b.id]: [] }));
                        setCheckedBuilders((prev) => ({ ...prev, [b.id]: false }));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#181D56] border border-slate-200 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Refazer
                    </button>
                  </div>

                  {isChecked && (
                    <span
                      className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                        isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Perfeito! Ordem exata.
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          Ordem esperada: &ldquo;{b.targetSentence}&rdquo;
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setArenaTab('matching')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Próxima Atividade: Ligar Pares →
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: MATCHING PAIRS */}
      {arenaTab === 'matching' && (
        <div className="space-y-4">
          <VocabQuickMatchDrill
            pairs={matchingPairs}
            title="Atividade 2 · Associação de Vocabulário e Expressões"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setArenaTab('cloze')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Próxima Atividade: Completar Lacunas →
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: WORD BANK CLOZE */}
      {arenaTab === 'cloze' && wordBankCloze && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/25 p-5 space-y-4">
            <div className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/85">
              Selecione uma lacuna e clique na palavra certa do banco para completar cada frase no contexto.
            </div>

            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white dark:bg-[#141848] border border-slate-200 dark:border-indigo-400/25">
              <span className="text-[11px] font-bold text-slate-600 dark:text-indigo-200 mr-1">Banco de palavras:</span>
              {wordBankCloze.wordBank.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    const target = activeClozeId || wordBankCloze.items[0]?.id;
                    if (!target) return;
                    setClozeAnswers((prev) => ({ ...prev, [target]: w }));
                    setClozeChecked(false);
                    const nextGap = wordBankCloze.items.find((it) => it.id !== target && !clozeAnswers[it.id]);
                    if (nextGap) setActiveClozeId(nextGap.id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/20 hover:bg-rose-600 hover:text-white border border-rose-300 dark:border-rose-400/35 text-xs font-bold text-rose-900 dark:text-rose-100 transition-colors cursor-pointer"
                >
                  {w}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {wordBankCloze.items.map((it, idx) => {
                const picked = clozeAnswers[it.id] || '';
                const isSelected = activeClozeId === it.id;
                const isRight = picked.trim().toLowerCase() === it.correctWord.trim().toLowerCase();
                return (
                  <div
                    key={it.id}
                    className="rounded-xl bg-white dark:bg-[#141848] border border-slate-200 dark:border-indigo-400/20 p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-900 dark:text-white">
                        <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-300">{idx + 1}.</span>
                        <span>{it.beforeBlank}</span>
                        <button
                          type="button"
                          onClick={() => setActiveClozeId(it.id)}
                          className={`px-3 py-1 rounded-lg border-2 font-bold text-xs sm:text-sm min-w-[96px] cursor-pointer ${
                            clozeChecked
                              ? isRight
                                ? 'bg-emerald-100 dark:bg-emerald-500/25 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                                : 'bg-rose-100 dark:bg-rose-500/25 border-rose-500 text-rose-900 dark:text-rose-100'
                              : isSelected
                                ? 'bg-rose-100 dark:bg-rose-500/25 border-rose-500 text-rose-950 dark:text-white'
                                : 'bg-slate-50 dark:bg-[#0B0E30] border-dashed border-slate-400 dark:border-indigo-400/45 text-slate-500 dark:text-indigo-200'
                          }`}
                        >
                          {picked || '______'}
                        </button>
                        <span>{it.afterBlank}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglish(it.fullSentence, 0.92)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1E2468] text-slate-700 dark:text-indigo-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-indigo-300/80">
                      Dica em português: <strong>{it.hintPt}</strong>
                      {clozeChecked && !isRight && (
                        <span className="ml-2 font-bold text-emerald-700 dark:text-emerald-300">
                          · Resposta correta: {it.correctWord}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setClozeChecked(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Conferir Respostas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClozeAnswers({});
                    setClozeChecked(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-[#191E5A] border border-slate-200 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-200 text-xs font-semibold cursor-pointer"
                >
                  Limpar
                </button>
              </div>
              <button
                type="button"
                onClick={() => setArenaTab('dictation')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Próxima Atividade: Ditado com Áudio →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIO DICTATION CHALLENGE */}
      {arenaTab === 'dictation' && (
        <div className="space-y-4">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/85">
            Ouça cada frase em inglês (normal ou devagar 0.75x) e digite exatamente o que você ouviu para testar sua escuta e ortografia.
          </div>

          {dictationItems.map((dic, idx) => {
            const val = dictationInputs[dic.id] || '';
            const isChecked = Boolean(dictationChecked[dic.id]);
            const evalResult = isChecked ? scorePronunciation(dic.audioText, val) : null;

            return (
              <div
                key={dic.id}
                className="rounded-2xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/25 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Ditado {idx + 1} · <span className="font-normal text-slate-600 dark:text-indigo-300">{dic.hintPt}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakEnglish(dic.audioText, 0.75)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      0.75x Lento
                    </button>
                    <button
                      type="button"
                      onClick={() => speakEnglish(dic.audioText, 0.96)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      1.0x Normal
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => {
                      setDictationInputs((p) => ({ ...p, [dic.id]: e.target.value }));
                      setDictationChecked((p) => ({ ...p, [dic.id]: false }));
                    }}
                    placeholder="Digite em inglês a frase que você ouviu..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#15184B] border border-slate-300 dark:border-indigo-400/30 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={!val.trim()}
                    onClick={() => setDictationChecked((p) => ({ ...p, [dic.id]: true }))}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Corrigir Ditado
                  </button>
                </div>

                {evalResult && (
                  <div className="rounded-xl bg-white dark:bg-[#141848] border border-slate-200 dark:border-indigo-400/25 p-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-white">
                        Frase original: &ldquo;{dic.audioText}&rdquo;
                      </span>
                      <span
                        className={`font-mono font-extrabold tabular-nums ${
                          evalResult.scorePercent >= 80
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-amber-600 dark:text-amber-300'
                        }`}
                      >
                        Precisão: {evalResult.scorePercent}%
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {evalResult.words.map((w, wi) => (
                        <span
                          key={wi}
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

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setArenaTab('quiz')}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Ir para o Quiz Final →
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: FINAL QUIZ (WITH FIXED AUDIO PLAYER FOR LISTENING QUESTIONS + MASTERY SUMMARY) */}
      {arenaTab === 'quiz' && (
        <div className="space-y-4">
          <div className="space-y-3.5">
            {lesson.quiz.map((q, idx) => {
              const picked = quizAnswers[q.id] || '';
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white flex-1">
                      {idx + 1}. {q.prompt}
                    </p>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-indigo-300">
                      {q.skill}
                    </span>
                  </div>

                  {/* FIXED: Real Audio Player whenever a quiz question includes an audioScript! */}
                  {q.audioScript && (
                    <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-400/30">
                      <button
                        type="button"
                        onClick={() => speakEnglish(q.audioScript!, 0.94)}
                        className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Ouvir Áudio da Questão (1.0x)
                      </button>
                      <button
                        type="button"
                        onClick={() => speakEnglish(q.audioScript!, 0.75)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#141848] border border-cyan-300 dark:border-cyan-400/35 text-cyan-800 dark:text-cyan-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        0.75x Lento
                      </button>
                    </div>
                  )}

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
              onClick={onSubmitQuiz}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:brightness-105 text-[#052116] font-display font-extrabold text-sm cursor-pointer shadow-lg shadow-emerald-600/25"
            >
              Corrigir Quiz e Concluir Aula
            </button>
            {quizSubmitted && (
              <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                Resultado Final: {quizScorePercent}% ({quizCorrectCount}/{lesson.quiz.length} acertos)
              </span>
            )}
          </div>

          {/* Mastery Summary Card (Previously hidden summaryPt!) */}
          {quizSubmitted && lesson.summaryPt.length > 0 && (
            <div className="rounded-2xl border border-emerald-300 dark:border-emerald-400/35 bg-emerald-50/70 dark:bg-emerald-500/10 p-5 space-y-2.5">
              <div className="text-sm font-display font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                <span>Resumo de Domínio desta Aula</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100/90">
                {lesson.summaryPt.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 8. WRITING PRODUCTION SCAFFOLD (Live Checklist + Target Words + Starters)
 * ========================================================================== */
export const WritingProductionScaffold: React.FC<{
  writing: FullLesson['writing'];
  writingText: string;
  wordCount: number;
  onInsertStarter: (starter: string) => void;
}> = ({ writing, writingText, wordCount, onInsertStarter }) => {
  const lower = writingText.toLowerCase();
  const targetWords = writing.targetWords || [];
  const usedTargetWords = targetWords.filter((w) => lower.includes(w.toLowerCase()));
  const minReached = wordCount >= writing.minWords;

  return (
    <div className="space-y-3.5">
      {/* Live Target Vocabulary Chips (turn emerald automatically as the student types!) */}
      {targetWords.length > 0 && (
        <div className="rounded-xl bg-amber-50/70 dark:bg-[#0D1036] border border-amber-200 dark:border-amber-400/25 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5" />
              Palavras-chave da aula para usar no seu texto:
            </span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {usedTargetWords.length}/{targetWords.length} usadas
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {targetWords.map((w) => {
              const used = lower.includes(w.toLowerCase());
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onInsertStarter(`${w} `)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    used
                      ? 'bg-emerald-100 dark:bg-emerald-500/25 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                      : 'bg-white dark:bg-[#15184B] border-amber-300 dark:border-indigo-400/30 text-slate-800 dark:text-indigo-100 hover:border-amber-500'
                  }`}
                >
                  {used && <Check className="w-3 h-3" />}
                  <span>{w}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clickable Sentence Starters to beat writer's block */}
      {writing.sentenceStarters && writing.sentenceStarters.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-600 dark:text-indigo-300">
            Frases de apoio (clique para inserir no seu texto e continuar escrevendo):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {writing.sentenceStarters.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onInsertStarter(st)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#15194D] hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-slate-200 dark:border-indigo-400/25 text-xs text-slate-800 dark:text-indigo-100 text-left transition-colors cursor-pointer"
              >
                + {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live Rubric Criteria Checklist */}
      {writing.rubricCriteriaPt.length > 0 && (
        <div className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/20 p-3.5 space-y-1.5">
          <div className="text-[11px] font-bold text-slate-700 dark:text-indigo-200">
            Critérios de Produção Escrita:
          </div>
          {writing.rubricCriteriaPt.map((crit, idx) => {
            const autoPassed =
              (idx === 1 && usedTargetWords.length >= Math.min(3, targetWords.length)) ||
              (idx === 2 && minReached);
            return (
              <div
                key={idx}
                className={`text-xs flex items-start gap-2 ${
                  autoPassed
                    ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-indigo-300/85'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    autoPassed ? 'text-emerald-600 dark:text-emerald-400' : 'opacity-40'
                  }`}
                />
                <span>{crit}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
