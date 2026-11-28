import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Download,
  GraduationCap,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { PLACEMENT_TEST, getLevelFinalExam, type ExamDefinition } from '../data/curriculum/exams';
import { apiRequest } from '../lib/api';
import type { CEFRLevel, QuizQuestion } from '../types/lms';
import { downloadCertificatePdf } from '../utils/certificatePdf';
import { speakEnglish } from '../utils/speech';

const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function AssessmentsPage() {
  const { dashboard, navigate, refreshDashboard } = useAuth();
  const [activeExam, setActiveExam] = useState<ExamDefinition | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [preferStartAtA1, setPreferStartAtA1] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Per-question helper state for matching & sentence ordering
  const [orderTokensMap, setOrderTokensMap] = useState<Record<string, string[]>>({});
  const [matchStateMap, setMatchStateMap] = useState<Record<string, Record<string, string>>>({});

  const passScore = dashboard?.adminSettings.minExamPassScore || 60;

  const startExam = (exam: ExamDefinition) => {
    setActiveExam(exam);
    setAnswers({});
    setOrderTokensMap({});
    setMatchStateMap({});
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const answeredCount = useMemo(() => {
    if (!activeExam) return 0;
    return activeExam.questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  }, [activeExam, answers]);

  const handleSubmit = async () => {
    if (!activeExam) return;
    setSubmitting(true);
    setError(null);
    try {
      if (activeExam.examType === 'placement') {
        const res = await apiRequest<Record<string, unknown>>('/api/assessments/placement', {
          method: 'POST',
          body: { answers, preferStartAtA1 },
        });
        setResult({ type: 'placement', ...res });
      } else {
        const res = await apiRequest<Record<string, unknown>>('/api/assessments/exam', {
          method: 'POST',
          body: { levelCode: activeExam.levelCode, answers },
        });
        setResult({ type: 'level_final', ...res });
      }
      await refreshDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestionInput = (q: QuizQuestion) => {
    if (q.options && q.options.length > 0) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {q.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
              className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                answers[q.id] === opt
                  ? 'bg-violet-600/25 border-violet-400 text-white font-medium'
                  : 'bg-[#070B19] border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      );
    }

    if (q.format === 'matching' && q.matchPairs) {
      const currentMap = matchStateMap[q.id] || {};
      const rightOptions = [...q.matchPairs.map((p) => p.right)].sort();
      return (
        <div className="space-y-2.5">
          {q.matchPairs.map((pair) => (
            <div
              key={pair.left}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-[#070B19] border border-slate-800 px-3.5 py-2.5"
            >
              <span className="text-sm font-semibold text-white">{pair.left}</span>
              <select
                value={currentMap[pair.left] || ''}
                onChange={(e) => {
                  const nextMap = { ...currentMap, [pair.left]: e.target.value };
                  setMatchStateMap((prev) => ({ ...prev, [q.id]: nextMap }));
                  const serialized = q.matchPairs!
                    .map((p) => `${p.left}=${nextMap[p.left] || ''}`)
                    .join('|');
                  setAnswers((prev) => ({ ...prev, [q.id]: serialized }));
                }}
                className="rounded-lg bg-[#0D1429] border border-slate-700 px-3 py-1.5 text-xs text-slate-200"
              >
                <option value="">Selecione a tradução...</option>
                {rightOptions.map((ro) => (
                  <option key={ro} value={ro}>
                    {ro}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      );
    }

    if (q.format === 'sentence_ordering' && q.orderedTokens) {
      const picked = orderTokensMap[q.id] || [];
      return (
        <div className="space-y-3">
          <div className="min-h-12 rounded-xl bg-[#070B19] border border-slate-700 p-3 flex flex-wrap gap-1.5">
            {picked.length === 0 ? (
              <span className="text-xs text-slate-500">Clique nas palavras na ordem correta...</span>
            ) : (
              picked.map((w, idx) => (
                <button
                  key={`${w}-${idx}`}
                  type="button"
                  onClick={() => {
                    const next = picked.filter((_, i) => i !== idx);
                    setOrderTokensMap((p) => ({ ...p, [q.id]: next }));
                    setAnswers((p) => ({ ...p, [q.id]: next.join(' ') }));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-xs font-medium cursor-pointer"
                >
                  {w}
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {q.orderedTokens.map((w, idx) => {
              const usedCount = picked.filter((x) => x === w).length;
              const availCount = q.orderedTokens!.slice(0, idx + 1).filter((x) => x === w).length;
              const disabled = usedCount >= availCount;
              return (
                <button
                  key={`${w}-${idx}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    const next = [...picked, w];
                    setOrderTokensMap((p) => ({ ...p, [q.id]: next }));
                    setAnswers((p) => ({ ...p, [q.id]: next.join(' ') }));
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 text-xs cursor-pointer"
                >
                  {w}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (q.format === 'writing_task') {
      return (
        <textarea
          rows={3}
          value={answers[q.id] || ''}
          onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
          placeholder="Escreva sua resposta em inglês (mínimo 12 palavras)..."
          className="w-full rounded-xl bg-[#070B19] border border-slate-700 focus:border-violet-500 focus:outline-none p-3 text-sm text-white"
        />
      );
    }

    return (
      <input
        type="text"
        value={answers[q.id] || ''}
        onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
        placeholder="Digite sua resposta em inglês..."
        className="w-full rounded-xl bg-[#070B19] border border-slate-700 focus:border-violet-500 focus:outline-none px-4 py-2.5 text-sm text-white"
      />
    );
  };

  return (
    <AppLayout
      title="Avaliações & Exames CEFR"
      subtitle={`Teste de Nivelamento e Exames Finais de 40 questões (aprovação mínima ${passScore}%)`}
    >
      <div className="space-y-6">
        {/* Result Summary Banner */}
        {result && (
          <div className="rounded-3xl bg-[#0D1429] border border-violet-500/40 p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {result.type === 'placement' || result.passed ? (
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-10 h-10 text-amber-400 shrink-0" />
                )}
                <div>
                  <div className="font-mono text-xs uppercase text-cyan-400">
                    {result.type === 'placement' ? 'RESULTADO DO NIVELAMENTO' : 'RESULTADO DO EXAME FINAL'}
                  </div>
                  <h2 className="font-display font-extrabold text-2xl text-white">
                    {result.type === 'placement'
                      ? `Nível Recomendado: ${result.recommendedLevel} (${result.scorePercent}%)`
                      : result.passed
                        ? `Aprovado no Nível ${result.levelCode} com ${result.scorePercent}%!`
                        : `Nota obtida: ${result.scorePercent}% (mínimo exigido: ${result.passingScore}%)`}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    Acertos: {result.correctCount} de {result.totalQuestions} questões
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {result.certificate && (
                  <>
                    <button
                      type="button"
                      onClick={() => downloadCertificatePdf(result.certificate)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/25"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Certificado em PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/certificates')}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      Ver Certificado ({result.certificate.verificationCode})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setActiveExam(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
                >
                  Voltar às Avaliações
                </button>
              </div>
            </div>

            {result.skillBreakdown && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(result.skillBreakdown as Record<string, { correct: number; total: number }>).map(
                  ([skill, stat]) => (
                    <div key={skill} className="rounded-2xl bg-[#070B19] border border-slate-800 p-3.5">
                      <div className="text-[11px] uppercase font-mono text-slate-400">{skill}</div>
                      <div className="font-display font-bold text-lg text-white mt-1 tabular-nums">
                        {stat.correct}/{stat.total}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {result.weakTopics && result.weakTopics.length > 0 && (
              <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-4">
                <div className="text-xs font-semibold text-amber-300 mb-2">
                  Tópicos recomendados para revisão:
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.weakTopics.map((t: string) => (
                    <span
                      key={t}
                      className="text-xs text-slate-300 bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Exam Runner */}
        {activeExam && !result && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-[#0D1429] border border-violet-500/35 p-6 flex flex-wrap items-center justify-between gap-4 sticky top-18 z-20">
              <div>
                <div className="font-mono text-xs text-cyan-400 uppercase">
                  {activeExam.questions.length} QUESTÕES • TEMPO SUGERIDO: {activeExam.timeLimitMinutes} MIN
                </div>
                <h2 className="font-display font-bold text-xl text-white mt-0.5">{activeExam.title}</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-slate-300 tabular-nums">
                  Respondidas: {answeredCount}/{activeExam.questions.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveExam(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                >
                  Sair
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-200">{error}</div>
            )}

            {activeExam.examType === 'placement' && (
              <label className="flex items-center gap-2.5 rounded-2xl bg-[#0D1429] border border-slate-800 p-4 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferStartAtA1}
                  onChange={(e) => setPreferStartAtA1(e.target.checked)}
                  className="rounded border-slate-600"
                />
                <span>Prefiro começar pelo nível A1 para revisar toda a base mesmo se o resultado recomendar nível superior.</span>
              </label>
            )}

            <div className="space-y-4">
              {activeExam.questions.map((q, idx) => (
                <div key={q.id} className="rounded-2xl bg-[#0D1429] border border-slate-800 p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase text-violet-300">
                      Questão {idx + 1} • {q.skill} • {q.format.replace('_', ' ')}
                    </span>
                    {q.audioScript && (
                      <button
                        type="button"
                        onClick={() => speakEnglish(q.audioScript!, 0.95)}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Ouvir Áudio da Questão
                      </button>
                    )}
                  </div>

                  {q.contextText && (
                    <div className="rounded-xl bg-[#070B19] border border-slate-800 p-4 text-sm text-slate-300 leading-relaxed">
                      {q.contextText}
                    </div>
                  )}

                  <p className="text-sm sm:text-base font-semibold text-white">{q.prompt}</p>
                  {renderQuestionInput(q)}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="px-7 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
              >
                {submitting ? 'Corrigindo no servidor...' : 'Finalizar e Corrigir Avaliação'}
              </button>
            </div>
          </div>
        )}

        {/* Assessments Hub */}
        {!activeExam && (
          <>
            {/* Placement Test Card */}
            <div className="rounded-3xl bg-gradient-to-r from-[#141E3E] to-[#0D1429] border border-violet-500/35 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="font-mono text-xs uppercase text-cyan-400">DIAGNÓSTICO INICIAL • 24 QUESTÕES</div>
                <h2 className="font-display font-bold text-2xl text-white">{PLACEMENT_TEST.title}</h2>
                <p className="text-sm text-slate-300">{PLACEMENT_TEST.subtitle}</p>
                {dashboard?.profile.placementLevel && (
                  <p className="text-xs text-emerald-300 font-medium">
                    Último resultado: Nível recomendado {dashboard.profile.placementLevel} (
                    {dashboard.profile.placementScore}%)
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => startExam(PLACEMENT_TEST)}
                className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{dashboard?.profile.placementLevel ? 'Refazer Nivelamento' : 'Iniciar Nivelamento'}</span>
              </button>
            </div>

            {/* 6 Final Level Exams (40 questions each) */}
            <div>
              <h3 className="font-display font-bold text-lg text-white mb-4 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-cyan-400" />
                Avaliações Finais de Nível CEFR (40 Questões • Aprovação {passScore}%+)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CEFR_LEVELS.map((cefr) => {
                  const attemptsForLvl = (dashboard?.examAttempts || []).filter((a) => a.levelCode === cefr);
                  const best = attemptsForLvl.reduce((m, a) => Math.max(m, a.scorePercent), 0);
                  const passed = attemptsForLvl.some((a) => a.passed);
                  return (
                    <div
                      key={cefr}
                      className="rounded-2xl bg-[#0D1429] border border-slate-800 p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display font-extrabold text-2xl text-white">Nível {cefr}</span>
                          {passed && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          40 questões: Múltipla Escolha, V/F, Lacunas, Associação, Ordenação, Listening, Reading,
                          Resposta Curta e Writing.
                        </p>
                        {attemptsForLvl.length > 0 && (
                          <div className="mt-3 text-xs font-mono text-cyan-300 tabular-nums">
                            Melhor nota: {best}% • {attemptsForLvl.length} tentativa(s)
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => startExam(getLevelFinalExam(cefr, passScore))}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-violet-600 text-slate-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {attemptsForLvl.length > 0 ? <RotateCcw className="w-3.5 h-3.5" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
                        <span>{attemptsForLvl.length > 0 ? 'Nova Tentativa (40Q)' : 'Realizar Exame Final (40Q)'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attempt History */}
            {(dashboard?.examAttempts.length || 0) > 0 && (
              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6">
                <h3 className="font-display font-bold text-lg text-white mb-4">Histórico de Tentativas</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2.5 pr-4">Avaliação</th>
                        <th className="py-2.5 pr-4">Nota</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {dashboard!.examAttempts.map((att) => (
                        <tr key={att.id}>
                          <td className="py-3 pr-4 font-semibold text-white">{att.examTitle}</td>
                          <td className="py-3 pr-4 font-mono text-cyan-300 tabular-nums">
                            {att.scorePercent}% ({att.correctCount}/{att.totalQuestions})
                          </td>
                          <td className="py-3 pr-4">
                            <span className={att.passed ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                              {att.levelCode === 'PLACEMENT'
                                ? 'Concluído'
                                : att.passed
                                  ? 'Aprovado'
                                  : 'Revisar e tentar novamente'}
                            </span>
                          </td>
                          <td className="py-3 text-slate-400">
                            {new Date(att.completedAt).toLocaleDateString('pt-BR')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
