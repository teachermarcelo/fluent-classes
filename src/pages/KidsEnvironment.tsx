import React, { useState } from 'react';
import { CheckCircle2, Lock, Plus, ShieldCheck, Smile, Star, Trash2, Volume2 } from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { KIDS_LEVEL } from '../data/curriculum/specializations';
import { apiRequest } from '../lib/api';
import { speakEnglish } from '../utils/speech';

const AVATAR_THEMES = [
  { id: 'astronaut', label: 'Astronauta', color: 'from-cyan-500 to-blue-600' },
  { id: 'dino', label: 'Dinossauro', color: 'from-emerald-500 to-teal-600' },
  { id: 'star', label: 'Superestrela', color: 'from-amber-400 to-orange-500' },
  { id: 'unicorn', label: 'Arco-Íris', color: 'from-pink-500 to-violet-600' },
];

export function KidsEnvironment() {
  const { dashboard, navigate, refreshDashboard } = useAuth();
  const guardian = dashboard?.guardian;

  // Guardian Setup state
  const [pin, setPin] = useState('');
  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Child Profile state
  const [childName, setChildName] = useState('');
  const [ageGroup, setAgeGroup] = useState<'4-5' | '6-8' | '9-11'>('6-8');
  const [avatarTheme, setAvatarTheme] = useState('astronaut');
  const [dailyLimit, setDailyLimit] = useState(30);

  // Active child studio view
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [selectedKidsLessonIdx, setSelectedKidsLessonIdx] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);

  const kidsLessons = KIDS_LEVEL.modules.flatMap((m) => m.lessons);
  const currentKidsLesson = kidsLessons[selectedKidsLessonIdx] || kidsLessons[0];
  const activeChild = guardian?.children.find((c) => c.id === activeChildId) || null;

  const handleGuardianSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    setBusy(true);
    try {
      await apiRequest('/api/guardian/setup', {
        method: 'POST',
        body: { pin, lgpdConsentAccepted: lgpdConsent },
      });
      setMsg('Perfil de Responsável LGPD configurado com sucesso! Agora cadastre o perfil da criança abaixo.');
      setPin('');
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao configurar responsável.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await apiRequest('/api/guardian/children', {
        method: 'POST',
        body: { displayName: childName, ageGroup, avatarTheme, dailyLimitMinutes: dailyLimit },
      });
      setChildName('');
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar perfil infantil.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChild = async (id: string) => {
    await apiRequest(`/api/guardian/children/${id}`, { method: 'DELETE' });
    if (activeChildId === id) setActiveChildId(null);
    await refreshDashboard();
  };

  const handleEarnStars = async () => {
    if (!activeChild) return;
    await apiRequest(`/api/guardian/children/${activeChild.id}/reward`, {
      method: 'POST',
      body: { stars: 5, completedLesson: true },
    });
    await refreshDashboard();
  };

  return (
    <AppLayout
      title="Kids English — Ambiente Seguro & Controle Parental (LGPD)"
      subtitle="30 aulas lúdicas • Sem anúncios • Sem chat público • Protegido por consentimento dos pais"
    >
      <div className="space-y-6">
        {/* LGPD Safety Guarantee Banner */}
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              <strong>Proteção Infantil LGPD:</strong> Ambiente 100% isolado sob supervisão de um responsável legal, sem
              anúncios externos, sem chat aberto e sem coleta de dados sensíveis de menores.
            </span>
          </div>
          {activeChild && (
            <button
              type="button"
              onClick={() => setActiveChildId(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-200 font-semibold cursor-pointer"
            >
              Sair do Modo Infantil
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-200">{error}</div>
        )}
        {msg && (
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-4 text-sm text-cyan-200">{msg}</div>
        )}

        {/* STEP A: Guardian LGPD Setup Gate */}
        {!guardian?.configured ? (
          <form
            onSubmit={handleGuardianSetup}
            className="max-w-2xl rounded-3xl bg-[#0D1429] border border-violet-500/35 p-6 sm:p-8 space-y-5"
          >
            <div>
              <div className="font-mono text-xs uppercase text-cyan-400">PASSO 1 • CONFIGURAÇÃO DO RESPONSÁVEL</div>
              <h2 className="font-display font-bold text-2xl text-white mt-1">Ativar Kids English com Consentimento LGPD</h2>
              <p className="text-sm text-slate-400 mt-1">
                Antes de criar perfis infantis, o responsável adulto deve confirmar o consentimento legal e criar um PIN
                parental de 4 dígitos.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">PIN Parental (4 dígitos)</label>
              <div className="relative max-w-xs">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  maxLength={4}
                  pattern="\d{4}"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Ex: 1234"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#070B19] border border-slate-700 text-sm font-mono text-white"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-2xl bg-[#070B19] border border-slate-800 p-4 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={lgpdConsent}
                onChange={(e) => setLgpdConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Declaro ser pai, mãe ou responsável legal e concedo consentimento expresso (LGPD — Art. 14) para criar
                perfis infantis vinculados exclusivamente à minha conta nesta escola de inglês, ciente de que não há
                anúncios nem comunicação com terceiros.
              </span>
            </label>

            <button
              type="submit"
              disabled={busy || !lgpdConsent || pin.length !== 4}
              className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Salvando...' : 'Confirmar Consentimento e Ativar Modo Kids'}
            </button>
          </form>
        ) : activeChild ? (
          /* STEP C: Playful Child-Safe Interactive Kids Studio */
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-r from-violet-600/25 via-cyan-500/20 to-amber-500/20 border border-cyan-400/40 p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg">
                  <Smile className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase text-amber-300">
                    ESTÚDIO KIDS • FAIXA {activeChild.ageGroup} ANOS
                  </div>
                  <h2 className="font-display font-extrabold text-2xl text-white">
                    Olá, {activeChild.displayName}! Let's play & learn!
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="rounded-2xl bg-[#070B19]/80 border border-amber-400/40 px-4 py-2.5 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span className="font-display font-extrabold text-xl text-white tabular-nums">
                    {activeChild.starsEarned}
                  </span>
                  <span className="text-xs text-slate-400">estrelas</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Kids 30 Lessons Selector */}
              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-4 space-y-2 max-h-[540px] overflow-y-auto">
                <div className="text-xs font-mono uppercase text-cyan-400 px-2 py-1">30 Aventuras Kids English</div>
                {kidsLessons.map((kl, idx) => (
                  <button
                    key={kl.id}
                    type="button"
                    onClick={() => {
                      setSelectedKidsLessonIdx(idx);
                      setQuizAnswer(null);
                    }}
                    className={`w-full text-left p-3 rounded-2xl border text-xs transition-all cursor-pointer ${
                      idx === selectedKidsLessonIdx
                        ? 'bg-violet-600/25 border-cyan-400 text-white font-semibold'
                        : 'bg-[#070B19] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-mono text-amber-300 mr-2">#{kl.lessonNumber}</span>
                    {kl.title}
                  </button>
                ))}
              </div>

              {/* Colorful Flashcards + Song + Mini Quiz */}
              <div className="lg:col-span-2 rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono uppercase text-amber-300">
                      AVENTURA {currentKidsLesson.lessonNumber} DE 30
                    </div>
                    <h3 className="font-display font-extrabold text-2xl text-white mt-0.5">
                      {currentKidsLesson.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/lesson/${currentKidsLesson.id}`)}
                    className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold cursor-pointer"
                  >
                    Abrir Aula Completa (15 etapas)
                  </button>
                </div>

                {/* Playful Vocab Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {currentKidsLesson.focusVocab.map(([word, pt, ipa, , ex], i) => {
                    const colors = [
                      'border-cyan-400/40 bg-cyan-500/10',
                      'border-amber-400/40 bg-amber-500/10',
                      'border-emerald-400/40 bg-emerald-500/10',
                      'border-pink-400/40 bg-pink-500/10',
                      'border-violet-400/40 bg-violet-500/10',
                    ];
                    return (
                      <button
                        key={word}
                        type="button"
                        onClick={() => speakEnglish(`${word}! ${ex}`, 0.88)}
                        className={`rounded-2xl border p-4 text-left transition-transform hover:-translate-y-0.5 cursor-pointer ${colors[i % colors.length]}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display font-extrabold text-xl text-white">{word}</span>
                          <Volume2 className="w-4 h-4 text-white" />
                        </div>
                        <div className="text-xs font-semibold text-slate-200 mt-1">{pt}</div>
                        <div className="text-[11px] font-mono text-slate-400">{ipa}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Kids Song / Chant */}
                {currentKidsLesson.kidsSongLyric && (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase text-amber-300">Hora da Música & Ritmo!</div>
                      <p className="text-sm text-amber-100 mt-1">{currentKidsLesson.kidsSongLyric}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentKidsLesson.focusVocab.map((v) => v[4]).join(' '), 0.85)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      Ouvir
                    </button>
                  </div>
                )}

                {/* Mini Visual Quiz */}
                <div className="rounded-2xl bg-[#070B19] border border-slate-800 p-5 space-y-3">
                  <div className="text-xs font-bold uppercase text-cyan-400">Mini Quiz das Estrelas!</div>
                  <p className="text-sm font-semibold text-white">
                    Qual palavra em inglês significa "{currentKidsLesson.focusVocab[0][1]}"?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {currentKidsLesson.focusVocab.slice(0, 4).map(([w]) => {
                      const picked = quizAnswer === w;
                      const correct = w === currentKidsLesson.focusVocab[0][0];
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => {
                            setQuizAnswer(w);
                            if (correct) handleEarnStars();
                          }}
                          className={`p-3 rounded-xl border text-sm font-bold cursor-pointer ${
                            !quizAnswer
                              ? 'bg-[#0D1429] border-slate-700 hover:border-amber-400 text-white'
                              : picked && correct
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : picked && !correct
                                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                  : 'bg-[#0D1429]/50 border-slate-800 text-slate-500'
                          }`}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                  {quizAnswer === currentKidsLesson.focusVocab[0][0] && (
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Incrível! +5 estrelas adicionadas ao perfil de {activeChild.displayName}!</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* STEP B: Guardian Dashboard & Child Profiles Manager */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-display font-bold text-xl text-white">Perfis Infantis Vinculados</h2>
              {guardian.children.length === 0 ? (
                <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-8 text-center text-sm text-slate-400">
                  Nenhum perfil infantil cadastrado ainda. Crie o primeiro perfil ao lado para iniciar o modo Kids
                  English.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {guardian.children.map((child) => (
                    <div
                      key={child.id}
                      className="rounded-3xl bg-[#0D1429] border border-slate-800 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-white font-display font-extrabold text-lg">
                            {child.displayName[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="font-display font-bold text-lg text-white">{child.displayName}</div>
                            <div className="text-xs text-slate-400">
                              Faixa {child.ageGroup} anos • Limite {child.dailyLimitMinutes} min/dia
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteChild(child.id)}
                          title="Remover perfil infantil"
                          className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-[#070B19] border border-slate-800 p-3">
                          <div className="text-slate-400">Estrelas</div>
                          <div className="font-display font-bold text-lg text-amber-300 tabular-nums mt-0.5">
                            {child.starsEarned}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#070B19] border border-slate-800 p-3">
                          <div className="text-slate-400">Atividades</div>
                          <div className="font-display font-bold text-lg text-cyan-300 tabular-nums mt-0.5">
                            {child.lessonsCompleted}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveChildId(child.id)}
                        className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        Entrar no Estúdio de {child.displayName}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateChild}
              className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-4 h-fit"
            >
              <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Novo Perfil Infantil
              </h3>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Nome ou Apelido</label>
                <input
                  type="text"
                  required
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Ex: Sofia"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Faixa Etária</label>
                <select
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as '4-5' | '6-8' | '9-11')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                >
                  <option value="4-5">4 a 5 anos</option>
                  <option value="6-8">6 a 8 anos</option>
                  <option value="9-11">9 a 11 anos</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tema do Avatar</label>
                <div className="grid grid-cols-2 gap-2">
                  {AVATAR_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAvatarTheme(t.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                        avatarTheme === t.id
                          ? 'bg-violet-600/20 border-violet-400 text-white'
                          : 'bg-[#070B19] border-slate-800 text-slate-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Limite Diário (minutos)</label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
              >
                Criar Perfil Seguro
              </button>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
