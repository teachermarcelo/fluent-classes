import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Play,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/Layout';
import {
  LessonThumbnailArt,
  LevelSpotlightArtwork,
  LondonHeroArtwork,
  SignalBarsIcon,
} from '../components/VisualArtwork';
import { NORMALIZED_CEFR_LEVELS } from '../data/curriculum/lessonEngine';
import { speakEnglish } from '../utils/speech';

const CEFR_SHOWCASE_STYLES: Record<
  string,
  { shortName: string; rank: number; bg: string; border: string; glow: string; accent: string }
> = {
  A1: {
    shortName: 'Beginner',
    rank: 1,
    bg: 'from-emerald-600/90 to-green-700/85',
    border: 'border-emerald-400/75',
    glow: 'ring-2 ring-emerald-300/80 shadow-lg shadow-emerald-500/30',
    accent: 'text-emerald-400',
  },
  A2: {
    shortName: 'Elementary',
    rank: 2,
    bg: 'from-cyan-600/85 to-sky-700/85',
    border: 'border-cyan-400/70',
    glow: 'ring-2 ring-cyan-300/80 shadow-lg shadow-cyan-500/30',
    accent: 'text-cyan-400',
  },
  B1: {
    shortName: 'Intermediate',
    rank: 3,
    bg: 'from-blue-600/85 to-indigo-700/85',
    border: 'border-blue-400/70',
    glow: 'ring-2 ring-blue-300/80 shadow-lg shadow-blue-500/30',
    accent: 'text-blue-400',
  },
  B2: {
    shortName: 'Upper-Int.',
    rank: 4,
    bg: 'from-violet-600/85 to-indigo-800/85',
    border: 'border-violet-400/70',
    glow: 'ring-2 ring-violet-300/80 shadow-lg shadow-violet-500/30',
    accent: 'text-violet-300',
  },
  C1: {
    shortName: 'Advanced',
    rank: 5,
    bg: 'from-fuchsia-700/85 to-purple-800/85',
    border: 'border-fuchsia-400/70',
    glow: 'ring-2 ring-fuchsia-300/80 shadow-lg shadow-fuchsia-500/30',
    accent: 'text-fuchsia-300',
  },
  C2: {
    shortName: 'Proficient',
    rank: 6,
    bg: 'from-rose-700/85 to-red-800/85',
    border: 'border-rose-400/70',
    glow: 'ring-2 ring-rose-300/80 shadow-lg shadow-rose-500/30',
    accent: 'text-rose-300',
  },
};

const FAQS = [
  {
    q: 'O valor de R$ 29,90 por mês libera realmente todos os 6 níveis e especializações?',
    a: 'Sim. A assinatura única FLUENT IMMERSION MEMBERSHIP libera imediatamente os 6 níveis CEFR (A1 ao C2 — 360 aulas), Business English (30 aulas), Biblical English (30 aulas), Kids English (30 aulas), todos os laboratórios práticos, exames de 40 questões, assistente de IA e certificados digitais verificáveis, sem cobranças extras.',
  },
  {
    q: 'Posso começar mesmo sabendo zero de inglês ou já tendo base intermediária?',
    a: 'Pode sim. Ao entrar na plataforma, você pode iniciar da Aula 1 do Nível A1 (Beginner) ou fazer o Placement Test (Teste de Nivelamento) para descobrir exatamente qual nível CEFR corresponde ao seu conhecimento atual.',
  },
  {
    q: 'Existe fidelidade ou multa se eu decidir cancelar?',
    a: 'Não há fidelidade nem taxas de cancelamento. Você gerencia e cancela sua assinatura mensal diretamente na sua conta em poucos cliques.',
  },
  {
    q: 'Os certificados substituem exames oficiais como IELTS, TOEFL ou Cambridge?',
    a: 'Não. Emitimos certificados digitais próprios de conclusão da Fluent Immersion após aprovação mínima de 80% no exame de 40 questões do nível, com código público verificável. Eles comprovam sua carga horária e conclusão na escola, mas não substituem certificações oficiais internacionais.',
  },
  {
    q: 'O ambiente Kids English é realmente seguro para crianças?',
    a: 'Sim. O modo Kids English funciona em ambiente dedicado, sem anúncios e sem chat público, exigindo configuração prévia de responsável legal com consentimento LGPD e PIN parental de 4 dígitos.',
  },
];

export function LandingPage() {
  const { navigate, profile } = useAuth();
  const [selectedCefr, setSelectedCefr] = useState<string>('A1');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const activeLevel =
    NORMALIZED_CEFR_LEVELS.find((l) => l.cefr === selectedCefr) || NORMALIZED_CEFR_LEVELS[0];
  const activeStyle = CEFR_SHOWCASE_STYLES[activeLevel.cefr] || CEFR_SHOWCASE_STYLES.A1;
  const previewLessons = activeLevel.modules.flatMap((m) => m.lessons).slice(0, 8);
  const sampleVocab = previewLessons[0]?.focusVocab[0];

  const goStart = () => navigate(profile ? '/dashboard' : '/register');
  const goSubscribe = () => navigate(profile ? '/subscription' : '/register');

  const scrollPreview = (dir: -1 | 1) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0D2C] text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-[72px] border-b border-indigo-400/15 bg-[#0C0F34]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <BrandLogo compact onClick={() => navigate('/')} />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-indigo-100/85">
            <a href="#por-dentro" className="hover:text-white transition-colors whitespace-nowrap">
              Por Dentro
            </a>
            <a href="#metodologia" className="hover:text-white transition-colors whitespace-nowrap">
              Metodologia
            </a>
            <a href="#especializacoes" className="hover:text-white transition-colors whitespace-nowrap">
              Especializações
            </a>
            <a href="#plano" className="hover:text-white transition-colors whitespace-nowrap">
              Plano Único
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={() => navigate(profile.role === 'admin' ? '/admin' : '/dashboard')}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-sm font-bold transition-all whitespace-nowrap cursor-pointer shadow-lg shadow-violet-600/30"
              >
                Entrar no Painel
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex px-3.5 py-2 text-sm font-semibold text-indigo-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Já sou aluno
                </button>
                <button
                  type="button"
                  onClick={goStart}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] font-display font-extrabold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer shadow-lg shadow-amber-500/25"
                >
                  Assinar R$ 29,90/mês
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* CONVERSION HERO BANNER — Matching Reference Palette & London Visual */}
      <section className="relative overflow-hidden pt-8 pb-14 sm:pt-12 sm:pb-20">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[960px] h-[440px] rounded-full bg-gradient-to-r from-violet-600/25 via-indigo-600/20 to-cyan-500/20 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#171A58] via-[#212674] to-[#1A1C54] border border-indigo-400/30 shadow-2xl">
            {/* Background London Skyline Artwork */}
            <div className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[56%] opacity-30 lg:opacity-95">
              <LondonHeroArtwork className="w-full h-full object-cover" />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14174E] via-[#14174E]/95 lg:via-[#14174E]/78 to-transparent" />

            <div className="relative px-6 py-9 sm:px-10 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
                  YOUR ENGLISH JOURNEY STARTS HERE
                </p>

                <h1 className="mt-3 font-display font-extrabold text-[clamp(2.2rem,4.3vw,3.65rem)] text-white tracking-tight leading-[1.06]">
                  Aprenda Inglês do <span className="text-amber-300">A1 ao C2</span> com método completo por{' '}
                  <span className="text-emerald-400 whitespace-nowrap">R$ 29,90/mês</span>
                </h1>

                <p className="mt-4 text-base sm:text-lg text-indigo-100/90 leading-relaxed max-w-2xl">
                  450 aulas estruturadas em 15 etapas, prática guiada de fala, escuta, leitura, escrita e flashcards
                  inteligentes — mais Business, Biblical e Kids English liberados na mesma assinatura.
                </p>

                {/* Inline Value Props matching mockup hero bar */}
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs sm:text-sm font-medium text-white">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center">
                      <Play className="w-3 h-3 fill-current text-white" />
                    </span>
                    450 Aulas Interativas
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-cyan-300" />
                    Áudios 0.75x a 1.25x
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Mic className="w-4 h-4 text-fuchsia-300" />
                    Laboratório de Fala
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    Certificados A1–C2
                  </span>
                </div>

                {/* Conversion CTA Row */}
                <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                  <button
                    type="button"
                    onClick={goStart}
                    className="px-7 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] font-display font-extrabold text-sm sm:text-base shadow-xl shadow-amber-500/30 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span>Começar Agora por R$ 29,90/mês</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>

                  <a
                    href="#por-dentro"
                    className="px-6 py-4 rounded-xl bg-[#1F246A]/90 hover:bg-[#293088] border border-indigo-300/30 text-white font-semibold text-sm sm:text-base text-center transition-colors"
                  >
                    Ver Plataforma por Dentro
                  </a>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-indigo-200/85">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Acesso imediato após inscrição
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Sem taxa de matrícula ou material
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Cancele online quando quiser
                  </span>
                </div>
              </div>

              {/* Right floating parchment note + quick offer summary card */}
              <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-between gap-5">
                <div className="rotate-[-4deg] rounded-xl bg-[#FDF6E3] border-2 border-amber-200 px-5 py-3.5 shadow-2xl shadow-black/45 text-center">
                  <div className="font-display font-extrabold text-lg sm:text-xl text-[#1A1647] leading-tight">
                    Do Básico à Fluência!
                  </div>
                  <div className="mt-1.5 h-1 w-24 mx-auto rounded-full bg-rose-500/85" />
                </div>

                <div className="w-full max-w-xs rounded-2xl bg-[#121545]/92 backdrop-blur-md border border-violet-400/40 p-5 shadow-2xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Crown className="w-4 h-4 fill-amber-400/30" />
                      PLANO ÚNICO TOTAL
                    </span>
                    <span className="text-xs font-mono text-emerald-300 font-bold">450 AULAS</span>
                  </div>
                  <div className="mt-2.5 flex items-baseline gap-1">
                    <span className="text-sm font-bold text-indigo-200">R$</span>
                    <span className="font-display font-extrabold text-4xl text-white tabular-nums">29,90</span>
                    <span className="text-xs text-indigo-300">/mês</span>
                  </div>
                  <p className="mt-1.5 text-xs text-indigo-200/85">
                    Menos de R$ 1,00 por dia para estudar do A1 ao C2 com todas as especializações inclusas.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Concrete Numbers Trust Strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { num: '360', label: 'Aulas Principais CEFR', sub: '60 aulas por nível (A1 ao C2)' },
              { num: '90', label: 'Aulas de Especialização', sub: 'Business, Biblical e Kids inclusos' },
              { num: '15', label: 'Etapas por Aula', sub: 'Teoria em PT-BR + prática em inglês' },
              { num: '40', label: 'Questões por Exame', sub: 'Aprovação 80% + certificado verificável' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-[#131747] border border-indigo-400/20 px-5 py-4 flex items-center gap-4"
              >
                <div className="font-display font-extrabold text-3xl text-amber-300 tabular-nums shrink-0">
                  {stat.num}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{stat.label}</div>
                  <div className="text-xs text-indigo-300/85 truncate">{stat.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE PLATFORM PREVIEW — Live Experience Matching the Mockup */}
      <section id="por-dentro" className="py-14 sm:py-18 border-t border-indigo-400/15 bg-[#0E1138]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                EXPERIMENTE POR DENTRO ANTES DE ASSINAR
              </p>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white mt-2">
                Veja a interface real da sua área de estudos
              </h2>
              <p className="mt-2 text-sm sm:text-base text-indigo-200/85">
                Clique nos níveis A1 a C2 abaixo para explorar os módulos, ouvir uma amostra de pronúncia em inglês e
                navegar pelas aulas do currículo.
              </p>
            </div>
            <button
              type="button"
              onClick={goStart}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-[#052316] font-display font-extrabold text-sm inline-flex items-center gap-2 self-start md:self-auto cursor-pointer shadow-lg shadow-emerald-600/25 whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Criar Conta e Começar</span>
            </button>
          </div>

          {/* Interactive Workspace Preview Container */}
          <div className="rounded-[26px] bg-[#131747] border border-indigo-400/25 p-4 sm:p-6 shadow-2xl space-y-5">
            {/* 6 Color-Coded CEFR Level Tabs */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-display font-bold text-sm sm:text-base text-white">
                  Escolha o seu nível (CEFR)
                </span>
                <span className="text-xs text-indigo-300 tabular-nums">
                  {activeLevel.workloadHours}h de carga horária no {activeLevel.cefr}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {NORMALIZED_CEFR_LEVELS.map((lvl) => {
                  const st = CEFR_SHOWCASE_STYLES[lvl.cefr] || CEFR_SHOWCASE_STYLES.A1;
                  const selected = lvl.cefr === selectedCefr;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSelectedCefr(lvl.cefr)}
                      className={`relative rounded-xl px-3.5 py-3 text-left border transition-all cursor-pointer bg-gradient-to-br ${st.bg} ${
                        selected
                          ? `${st.border} ${st.glow} -translate-y-0.5`
                          : 'border-white/15 opacity-80 hover:opacity-100'
                      }`}
                    >
                      {selected && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-400 text-[#0B0D2C] flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <div className="flex items-center gap-2">
                        <SignalBarsIcon level={st.rank} className="w-4 h-4 text-white shrink-0" />
                        <div>
                          <div className="font-display font-extrabold text-base text-white leading-none">
                            {lvl.cefr}
                          </div>
                          <div className="text-[11px] text-white/90 mt-0.5">{st.shortName}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Level Spotlight Card + Audio Sample */}
            <div className="rounded-2xl bg-[#181D58] border border-indigo-400/20 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-4 relative rounded-xl overflow-hidden border border-white/15 min-h-[175px]">
                <LevelSpotlightArtwork cefr={activeLevel.cefr} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={goStart}
                  className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-lg border-2 border-white/85 cursor-pointer"
                  aria-label={`Começar nível ${activeLevel.cefr}`}
                >
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </button>
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between">
                <div>
                  <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                    Nível <span className={activeStyle.accent}>{activeLevel.cefr}</span> – {activeStyle.shortName}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-indigo-100/85 leading-relaxed">
                    {activeLevel.description}
                  </p>
                </div>

                {/* Live Interactive Audio Sample */}
                {sampleVocab && (
                  <div className="mt-4 rounded-xl bg-[#101340] border border-indigo-400/25 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase text-cyan-300">
                        Ouça uma palavra do {activeLevel.cefr}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakEnglish(`${sampleVocab[0]}. ${sampleVocab[4]}`)}
                        className="px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Ouvir</span>
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="font-display font-bold text-base text-white">{sampleVocab[0]}</span>
                      <span className="text-xs font-mono text-indigo-300">{sampleVocab[2]}</span>
                    </div>
                    <div className="text-xs text-amber-300 font-medium">{sampleVocab[1]}</div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 rounded-xl bg-[#101340] border border-indigo-400/20 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-white mb-2.5">
                    O que você vai dominar no {activeLevel.cefr}:
                  </div>
                  <ul className="space-y-2">
                    {activeLevel.modules.slice(0, 6).map((mod) => (
                      <li key={mod.id} className="flex items-start gap-2 text-xs text-indigo-100/90">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{mod.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={goStart}
                  className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-[#052316] font-display font-extrabold text-xs sm:text-sm cursor-pointer transition-all"
                >
                  Desbloquear Nível {activeLevel.cefr} (60 Aulas)
                </button>
              </div>
            </div>

            {/* Horizontal Lesson Cards Carousel Preview */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-violet-400" />
                  <span className="font-display font-bold text-sm sm:text-base text-white">
                    Prévia das Aulas do Nível {activeLevel.cefr}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-indigo-300 hidden sm:inline tabular-nums">60 aulas completas</span>
                  <button
                    type="button"
                    onClick={() => scrollPreview(-1)}
                    className="w-7 h-7 rounded-lg bg-[#212668] hover:bg-violet-600 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollPreview(1)}
                    className="w-7 h-7 rounded-lg bg-[#212668] hover:bg-violet-600 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Próximo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div ref={carouselRef} className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
                {previewLessons.map((lesson, idx) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={goStart}
                    className="w-[178px] shrink-0 rounded-xl overflow-hidden bg-white text-left shadow-lg hover:-translate-y-1 transition-all group cursor-pointer flex flex-col"
                  >
                    <div className="relative h-[94px] w-full overflow-hidden">
                      <LessonThumbnailArt
                        index={idx}
                        cefr={lesson.cefr}
                        title={lesson.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-violet-600 text-white flex items-center justify-center shadow border border-white/80">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </div>
                    <div className="p-2.5 bg-white flex-1">
                      <div className="text-[11px] font-bold text-indigo-600">Aula {lesson.lessonNumber}</div>
                      <div className="text-xs font-extrabold text-slate-900 line-clamp-2 mt-0.5 leading-snug">
                        {lesson.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom 4 Gradient Pillars matching dashboard footer strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl px-4 py-3.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 flex items-center gap-3">
                <Target className="w-6 h-6 text-white shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Placement Test</div>
                  <div className="text-[11px] text-purple-100">Descubra seu nível CEFR</div>
                </div>
              </div>
              <div className="rounded-xl px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center gap-3">
                <SignalBarsIcon level={5} className="w-6 h-6 text-white shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Simulados CEFR</div>
                  <div className="text-[11px] text-blue-100">40 questões por nível</div>
                </div>
              </div>
              <div className="rounded-xl px-4 py-3.5 bg-gradient-to-r from-orange-500 to-red-600 flex items-center gap-3">
                <Award className="w-6 h-6 text-white shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Certificados</div>
                  <div className="text-[11px] text-orange-100">Código público verificável</div>
                </div>
              </div>
              <div className="rounded-xl px-4 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 flex items-center gap-3">
                <Compass className="w-6 h-6 text-white shrink-0" />
                <div>
                  <div className="font-display font-bold text-sm text-white">Especializações</div>
                  <div className="text-[11px] text-emerald-50">Business • Biblical • Kids</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ASYMMETRIC BENTO METHODOLOGY SECTION */}
      <section id="metodologia" className="py-16 sm:py-20 border-t border-indigo-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              ARQUITETURA DE RESULTADOS REAIS
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white mt-2">
              Cada aula tem 15 etapas para você ler, ouvir, entender e falar inglês de verdade
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-[#14184A] border border-indigo-400/20 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono font-bold text-amber-300">01. LABORATÓRIOS INTERATIVOS</div>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white mt-2">
                  Quatro laboratórios práticos integrados à sua rotina diária
                </h3>
                <p className="mt-2.5 text-sm text-indigo-100/80 leading-relaxed">
                  Nada de aulas passivas que você esquece no dia seguinte. Na Fluent Immersion, cada conceito vira
                  prática ativa com memorização inteligente e acompanhamento de progresso.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { icon: Layers, title: 'Flashcards SRS (SM-2)', desc: 'Revisão espaçada com IPA e áudio', color: 'text-amber-300' },
                  { icon: Headphones, title: 'Listening 0.75x–1.25x', desc: 'Transcrição opcional e questões', color: 'text-cyan-300' },
                  { icon: Mic, title: 'Speaking com Voz', desc: 'Grave e compare sua pronúncia', color: 'text-emerald-300' },
                  { icon: PenTool, title: 'Writing + Tutor IA', desc: 'Correção detalhada por nível', color: 'text-violet-300' },
                ].map((lab) => {
                  const Icon = lab.icon;
                  return (
                    <div key={lab.title} className="rounded-xl bg-[#0E1138] border border-indigo-400/20 p-3.5">
                      <Icon className={`w-5 h-5 ${lab.color} mb-2`} />
                      <div className="text-xs sm:text-sm font-bold text-white">{lab.title}</div>
                      <div className="text-[11px] text-indigo-300 mt-0.5">{lab.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-gradient-to-b from-[#211B66] to-[#14174A] border border-violet-400/35 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono font-bold text-emerald-300">02. PROGRESSÃO SERIA CEFR</div>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white mt-2">
                  Gramática explicada em português claro, sem enrolação
                </h3>
                <p className="mt-2.5 text-sm text-indigo-100/85 leading-relaxed">
                  Estruturas afirmativas, negativas, interrogativas, erros comuns de brasileiros e exercícios
                  instantâneos em todas as 450 aulas.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-indigo-100">
                  {[
                    'Continue exatamente na etapa onde parou',
                    'Sequência diária, XP e conquistas motivadoras',
                    'Exames finais de 40 questões com diagnóstico',
                    'Certificado digital verificável ao concluir cada nível',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={goStart}
                className="mt-6 w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-display font-bold text-sm transition-colors cursor-pointer"
              >
                Fazer Meu Teste de Nivelamento
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3 SPECIALIZATIONS INCLUDED */}
      <section id="especializacoes" className="py-16 sm:py-20 border-t border-indigo-400/15 bg-[#0E1138]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              TUDO INCLUÍDO NO MESMO VALOR
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white mt-2">
              3 cursos completos de especialização sem pagar 1 centavo a mais
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Briefcase,
                accent: 'from-blue-600 to-indigo-700',
                title: 'Business English',
                meta: '30 AULAS • 5 MÓDULOS',
                desc: 'Domine entrevistas internacionais (STAR), reuniões globais, negociação executiva, apresentações, e-mails corporativos e finanças SaaS.',
                action: () => navigate(profile ? '/course/business-english' : '/register'),
              },
              {
                icon: BookOpen,
                accent: 'from-violet-600 to-purple-700',
                title: 'Biblical English',
                meta: '30 AULAS • TEXTOS WEB / KJV',
                desc: 'Aprenda inglês estudando passagens em domínio público do Antigo e Novo Testamento, vocabulário bíblico, oração, louvor e estudo indutivo.',
                action: () => navigate(profile ? '/course/biblical-english' : '/register'),
              },
              {
                icon: Smile,
                accent: 'from-emerald-500 to-teal-600',
                title: 'Kids English',
                meta: '30 AULAS • SEGURO LGPD',
                desc: 'Ambiente colorido e lúdico para crianças de 4 a 11 anos, sem anúncios e sem chat público, com controle e PIN exclusivo do responsável.',
                action: () => navigate(profile ? '/kids' : '/register'),
              },
            ].map((spec) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.title}
                  className="rounded-2xl bg-[#15194D] border border-indigo-400/20 p-6 flex flex-col justify-between hover:border-violet-400/50 transition-colors"
                >
                  <div>
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${spec.accent} flex items-center justify-center text-white shadow-lg mb-4`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-display font-extrabold text-xl text-white">{spec.title}</h3>
                    <div className="text-xs font-mono font-bold text-amber-300 mt-1">{spec.meta}</div>
                    <p className="mt-3 text-sm text-indigo-100/80 leading-relaxed">{spec.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={spec.action}
                    className="mt-6 text-sm font-bold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Começar esta trilha</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMPARISON + SINGLE IRRESISTIBLE OFFER — R$ 29,90/mês */}
      <section id="plano" className="py-16 sm:py-22 border-t border-indigo-400/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-amber-300">
              OFERTA ÚNICA E TRANSPARENTE
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white mt-2">
              Uma escola completa de inglês pelo preço de um lanche por mês
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Comparison Column: Traditional School */}
            <div className="lg:col-span-5 rounded-3xl bg-[#121542] border border-indigo-400/20 p-7 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-indigo-300">ESCOLAS TRADICIONAIS</div>
                <div className="mt-2 font-display font-extrabold text-3xl text-indigo-200/75 line-through tabular-nums">
                  R$ 390 – R$ 650/mês
                </div>
                <p className="mt-2 text-xs text-indigo-300/80">
                  Além da mensalidade alta, costumam exigir contratos anuais, material caro e taxas extras.
                </p>

                <ul className="mt-6 space-y-3 text-sm text-indigo-200/75">
                  {[
                    'Contrato com multa de fidelidade',
                    'Material didático cobrado à parte todo semestre',
                    'Horários engessados que dificultam manter constância',
                    'Business e Kids vendidos como cursos separados',
                    'Pouca prática individual de escuta e revisão SRS',
                  ].map((con) => (
                    <li key={con} className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-indigo-400/15 text-xs text-indigo-300/80">
                Economize mais de <span className="text-white font-bold">R$ 4.300 por ano</span> estudando com método
                estruturado na Fluent Immersion.
              </div>
            </div>

            {/* Main Conversion Offer Card — Matching Sidebar Premium Aesthetic */}
            <div className="lg:col-span-7 rounded-3xl bg-gradient-to-b from-[#251D6B] via-[#1B1755] to-[#141446] border-2 border-amber-400/70 p-7 sm:p-9 shadow-2xl shadow-violet-900/40 flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-indigo-300/20">
                  <div>
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                      <Crown className="w-4 h-4 fill-amber-400/30" />
                      <span>FLUENT IMMERSION MEMBERSHIP</span>
                    </div>
                    <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-1.5">
                      Acesso Total Ilimitado
                    </h3>
                  </div>

                  <div className="shrink-0 sm:text-right">
                    <div className="flex items-baseline sm:justify-end gap-1">
                      <span className="text-lg font-bold text-amber-200">R$</span>
                      <span className="font-display font-extrabold text-5xl text-white tabular-nums">29,90</span>
                      <span className="text-sm text-indigo-200">/mês</span>
                    </div>
                    <div className="text-xs text-emerald-300 font-semibold mt-0.5">
                      Sem taxa de matrícula • Cancele quando quiser
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-white">
                  {[
                    '360 aulas completas do A1 ao C2',
                    'Business English (30 aulas) incluído',
                    'Biblical English (30 aulas) incluído',
                    'Kids English (30 aulas) seguro LGPD',
                    'Teste de Nivelamento CEFR completo',
                    'Simulados finais de 40 questões por nível',
                    'Certificados digitais verificáveis',
                    'Vocabulary SRS, Listening, Speaking & Writing',
                    'Assistente de IA calibrado ao seu nível',
                    'Acesso 24h em celular, tablet e computador',
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={goSubscribe}
                  className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] font-display font-extrabold text-base sm:text-lg shadow-xl shadow-amber-500/30 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Garantir Meu Acesso por R$ 29,90/mês</span>
                  <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                </button>

                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-indigo-200/85">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Pagamento seguro via Mercado Pago
                  </span>
                  <span>•</span>
                  <span>Proteção de dados conforme LGPD</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 border-t border-indigo-400/15 bg-[#0E1138]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white text-center mb-8">
            Dúvidas Frequentes Antes de Começar
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-[#15194D] border border-indigo-400/20 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="font-display font-bold text-sm sm:text-base text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-amber-300 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-sm text-indigo-100/80 leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CONVERSION CALLOUT */}
      <section className="py-14 border-t border-indigo-400/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 border border-white/15 px-6 py-9 sm:px-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
            <div className="text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-amber-300">
                <Sparkles className="w-4 h-4" />
                <span>COMECE HOJE MESMO</span>
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white mt-1.5">
                Dê o primeiro passo da sua fluência em inglês agora
              </h2>
              <p className="text-sm text-indigo-100/90 mt-1">
                Crie sua conta, faça seu teste de nivelamento e tenha acesso completo por R$ 29,90/mês.
              </p>
            </div>
            <button
              type="button"
              onClick={goStart}
              className="px-7 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] font-display font-extrabold text-sm sm:text-base whitespace-nowrap cursor-pointer shadow-xl shadow-black/30"
            >
              Criar Minha Conta Agora
            </button>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="py-10 border-t border-indigo-400/15 bg-[#080922]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo compact onClick={() => navigate('/')} />
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-indigo-300/85">
            <button type="button" onClick={() => navigate('/verify')} className="hover:text-white cursor-pointer">
              Validar Certificado
            </button>
            <button type="button" onClick={() => navigate('/login')} className="hover:text-white cursor-pointer">
              Área do Aluno
            </button>
            <button type="button" onClick={() => navigate('/register')} className="hover:text-white cursor-pointer">
              Assinar R$ 29,90/mês
            </button>
            <span>© {new Date().getFullYear()} FLUENT IMMERSION — Your English Journey Starts Here.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
