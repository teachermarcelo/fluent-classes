import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  Gamepad2,
  Headphones,
  Infinity as InfinityIcon,
  Layers,
  Laptop,
  Mic,
  Monitor,
  PenTool,
  Play,
  ShieldCheck,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/Layout';
import { ThemeToggleButton } from '../context/ThemeContext';
import heroStudentImg from '../assets/images/hero_student_london_1795868426333.jpg';
import lessonTeacherImg from '../assets/images/lesson_teacher_preview_1795868426968.jpg';

const HERO_BENEFITS = [
  'Aulas em vídeo, áudio e PDF',
  'Prática de Speaking e pronúncia',
  'Reading, Writing e Listening',
  'Exercícios interativos e quizzes',
  '3 primeiras aulas do A1 grátis',
  'Certificado em PDF por nível (A1 ao C2)',
];

const PHONE_LEVELS = [
  { code: 'A1', name: 'Beginner', bg: 'from-emerald-500 to-green-600' },
  { code: 'A2', name: 'Elementary', bg: 'from-cyan-500 to-teal-600' },
  { code: 'B1', name: 'Intermediate', bg: 'from-blue-500 to-indigo-600' },
  { code: 'B2', name: 'Upper-Intermediate', bg: 'from-violet-500 to-purple-600' },
  { code: 'C1', name: 'Advanced', bg: 'from-fuchsia-500 to-pink-600' },
  { code: 'C2', name: 'Proficient', bg: 'from-rose-500 to-red-600' },
];

const ROADMAP_LEVELS = [
  {
    code: 'A1',
    title: 'Beginner',
    badge: '3 primeiras aulas grátis',
    desc: 'Base sólida do zero: apresentações, verb to be, rotina diária, vocabulário essencial e compreensão inicial.',
    color: 'border-emerald-400/35 from-emerald-500/15 to-transparent',
    codeColor: 'text-emerald-300',
  },
  {
    code: 'A2',
    title: 'Elementary',
    badge: '60+ aulas completas',
    desc: 'Conversas do dia a dia, viagens, trabalho, passado simples, futuro e escuta guiada com transcrição.',
    color: 'border-cyan-400/35 from-cyan-500/15 to-transparent',
    codeColor: 'text-cyan-300',
  },
  {
    code: 'B1',
    title: 'Intermediate',
    badge: '60+ aulas completas',
    desc: 'Independência real para opiniões, narrativas, entrevistas, phrasal verbs e redação estruturada.',
    color: 'border-blue-400/35 from-blue-500/15 to-transparent',
    codeColor: 'text-blue-300',
  },
  {
    code: 'B2',
    title: 'Upper-Intermediate',
    badge: '60+ aulas completas',
    desc: 'Fluência profissional, debates complexos, apresentações, leitura crítica e precisão gramatical.',
    color: 'border-violet-400/35 from-violet-500/15 to-transparent',
    codeColor: 'text-violet-300',
  },
  {
    code: 'C1',
    title: 'Advanced',
    badge: '60+ aulas completas',
    desc: 'Nuances idiomáticas, discursos acadêmicos, negociação executiva e comunicação natural de alto nível.',
    color: 'border-fuchsia-400/35 from-fuchsia-500/15 to-transparent',
    codeColor: 'text-fuchsia-300',
  },
  {
    code: 'C2',
    title: 'Proficient',
    badge: '60+ aulas completas',
    desc: 'Domínio pleno do idioma com estilo, precisão retórica, leitura profunda e preparação internacional.',
    color: 'border-amber-400/35 from-amber-500/15 to-transparent',
    codeColor: 'text-amber-300',
  },
];

const TESTIMONIALS = [
  {
    name: 'Camila Ferreira',
    role: 'Analista de Marketing • Nível B1',
    quote:
      'Testei as 3 primeiras aulas do A1 grátis, adorei o formato com vídeo, leitura e áudio na mesma tela e assinei no mesmo dia. Já baixei meu certificado A1 e A2 em PDF!',
  },
  {
    name: 'Rafael Oliveira',
    role: 'Desenvolvedor Full-Stack • Nível B2',
    quote:
      'Por R$ 29,90 por mês tenho todas as trilhas do A1 ao C2 mais Business English. A prática diária de Listening e Speaking destravou minhas reuniões em inglês.',
  },
  {
    name: 'Juliana Mendes',
    role: 'Mãe e Empreendedora • Nível A2 + Kids',
    quote:
      'Estudo no celular à noite e meu filho pratica na área Kids English. Tudo muito organizado, bonito e com progresso claro em cada lição.',
  },
];

export function LandingPage() {
  const { navigate, profile, checkoutBusy, startDirectCheckout } = useAuth();

  const handleGoCheckout = () => {
    if (profile) {
      void startDirectCheckout();
    } else {
      navigate('/register?next=checkout');
    }
  };

  const handleStartFree = () => {
    if (profile) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#080722] text-slate-900 dark:text-slate-100 overflow-x-hidden transition-colors">
      {/* Top 3-Zone Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#0A092B]/85 backdrop-blur-xl border-b border-slate-200 dark:border-indigo-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[76px] flex items-center justify-between gap-4">
          <BrandLogo onClick={() => navigate('/')} />

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600 dark:text-indigo-100/90">
            <a href="#inicio" className="hover:text-violet-700 dark:hover:text-white transition-colors whitespace-nowrap">
              Início
            </a>
            <a href="#o-curso" className="hover:text-violet-700 dark:hover:text-white transition-colors whitespace-nowrap">
              O Curso
            </a>
            <a href="#como-funciona" className="hover:text-violet-700 dark:hover:text-white transition-colors whitespace-nowrap">
              Como Funciona
            </a>
            <a href="#planos" className="hover:text-violet-700 dark:hover:text-white transition-colors whitespace-nowrap">
              Planos
            </a>
            <a href="#depoimentos" className="hover:text-violet-700 dark:hover:text-white transition-colors whitespace-nowrap">
              Depoimentos
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ThemeToggleButton compact />
            {profile ? (
              <button
                type="button"
                onClick={() => navigate(profile.role === 'admin' ? '/admin' : '/dashboard')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 text-white font-display font-bold text-sm shadow-lg shadow-violet-600/35 cursor-pointer whitespace-nowrap"
              >
                Acessar Minha Conta
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-indigo-200 hover:text-violet-700 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={handleStartFree}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 text-white font-display font-bold text-sm shadow-lg shadow-violet-600/40 cursor-pointer whitespace-nowrap"
                >
                  Começar Agora
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO SECTION — Rich Dark Showcase preserved in both themes for visual contrast */}
      <section id="inicio" className="relative pt-8 pb-12 sm:pt-10 sm:pb-16 overflow-hidden bg-[#080722] text-slate-100">
        {/* Atmospheric Cosmic Glows */}
        <div className="pointer-events-none absolute -top-24 left-1/4 w-[620px] h-[520px] rounded-full bg-violet-600/25 blur-[130px]" />
        <div className="pointer-events-none absolute top-24 right-0 w-[480px] h-[480px] rounded-full bg-fuchsia-600/20 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 w-[520px] h-[260px] rounded-full bg-indigo-500/20 blur-[120px]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* 3-Column Hero Composition: Headline + Mockups + London Student */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-6 items-center">
            {/* LEFT COLUMN: Headline, Golden A1 ao C2, Subtitle & 6 Violet Checkmarks */}
            <div className="lg:col-span-4 space-y-5">
              <div>
                <h1 className="font-display font-extrabold tracking-tight text-white text-4xl sm:text-[44px] leading-[1.06]">
                  Aprenda Inglês do
                  <span className="block mt-1 text-5xl sm:text-[56px] leading-none">
                    <span className="bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 bg-clip-text text-transparent">
                      A1
                    </span>{' '}
                    <span className="text-white text-4xl sm:text-[46px]">ao</span>{' '}
                    <span className="bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 bg-clip-text text-transparent">
                      C2
                    </span>
                  </span>
                </h1>
                {/* Curved Golden Underline matching Image 4 */}
                <svg
                  className="w-56 h-4 mt-1 text-amber-400"
                  viewBox="0 0 240 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 13C66 3 162 2 236 10"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-indigo-100/90 text-[15px] sm:text-base leading-relaxed">
                Um curso completo, interativo e prático para você desenvolver a sua fluência, no seu ritmo e com
                resultados reais.
              </p>

              <ul className="space-y-2.5 pt-1">
                {HERO_BENEFITS.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm sm:text-[15px] text-white/95 font-medium">
                    <span className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shrink-0 shadow shadow-violet-600/40">
                      <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* CENTER COLUMN: Interactive Laptop + Smartphone Platform Preview */}
            <div className="lg:col-span-5 relative py-2">
              <div className="relative mx-auto max-w-[540px]">
                {/* Laptop Frame */}
                <div className="rounded-2xl bg-[#111235] border-2 border-indigo-300/30 shadow-2xl shadow-violet-950/80 overflow-hidden">
                  {/* Top Laptop Bezel */}
                  <div className="h-5 bg-[#0A0B24] border-b border-indigo-400/20 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400/60" />
                  </div>

                  {/* Inside Laptop Screen */}
                  <div className="grid grid-cols-12 bg-[#0D0F33] p-2.5 gap-2">
                    {/* Mini Sidebar */}
                    <div className="col-span-3 hidden sm:flex flex-col gap-1 bg-[#141645] rounded-lg p-2 border border-indigo-400/15">
                      <div className="text-[8px] font-extrabold text-white leading-tight mb-1">
                        FLUENT <span className="text-amber-300">PRO</span>
                      </div>
                      {['Meu Curso', 'Aulas', 'Grammar Lab', 'Vocabulary', 'Listening', 'Speaking', 'Writing'].map(
                        (nav, idx) => (
                          <div
                            key={nav}
                            className={`px-1.5 py-1 rounded text-[8px] font-semibold truncate ${
                              idx === 0
                                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                                : 'text-indigo-200/80'
                            }`}
                          >
                            {nav}
                          </div>
                        )
                      )}
                    </div>

                    {/* Mini Lesson Player Preview */}
                    <div className="col-span-12 sm:col-span-9 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-sky-500 text-white text-[9px] font-extrabold">
                            A2
                          </span>
                          <span className="text-[10px] font-bold text-white truncate">Unit 3 – Daily Routine</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="w-16 h-1.5 rounded-full bg-indigo-950 overflow-hidden">
                            <div className="w-3/4 h-full bg-emerald-400 rounded-full" />
                          </div>
                          <span className="text-[8px] font-bold text-emerald-300">75%</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2">
                        {/* Video Preview */}
                        <div className="col-span-8 relative rounded-lg overflow-hidden border border-violet-400/30 aspect-video bg-[#17124A]">
                          <img
                            src={lessonTeacherImg}
                            alt="Professor apresentando aula em vídeo"
                            className="w-full h-full object-cover object-top"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#090822]/85 via-transparent to-transparent flex items-center justify-center">
                            <span className="w-9 h-9 rounded-full bg-violet-600/90 border-2 border-white flex items-center justify-center shadow-lg">
                              <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                            </span>
                          </div>
                          <div className="absolute bottom-1.5 left-2 right-2 flex items-center gap-1.5">
                            <div className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                              <div className="w-2/5 h-full bg-violet-400" />
                            </div>
                            <span className="text-[7px] text-white/90 font-mono">4:20 / 12:36</span>
                          </div>
                        </div>

                        {/* Mini Activity Rail */}
                        <div className="col-span-4 space-y-1">
                          {[
                            { icon: BookOpen, label: 'Reading' },
                            { icon: Headphones, label: 'Listening' },
                            { icon: Mic, label: 'Speaking' },
                            { icon: PenTool, label: 'Writing' },
                          ].map((act) => {
                            const Icon = act.icon;
                            return (
                              <div
                                key={act.label}
                                className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-[#181B52] border border-indigo-400/20 text-[8px] text-indigo-100 font-semibold"
                              >
                                <Icon className="w-2.5 h-2.5 text-violet-300 shrink-0" />
                                <span className="truncate">{act.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Bottom Mini Feature Tiles */}
                      <div className="grid grid-cols-5 gap-1">
                        {[
                          { icon: Play, label: 'Vídeo Aula', bg: 'from-violet-600 to-indigo-700' },
                          { icon: FileText, label: 'Material PDF', bg: 'from-rose-600 to-purple-700' },
                          { icon: Gamepad2, label: 'Exercícios', bg: 'from-blue-600 to-indigo-700' },
                          { icon: Layers, label: 'Flashcards', bg: 'from-fuchsia-600 to-violet-700' },
                          { icon: Trophy, label: 'Quiz', bg: 'from-amber-500 to-orange-600' },
                        ].map((tile) => {
                          const Icon = tile.icon;
                          return (
                            <div
                              key={tile.label}
                              className={`rounded-md bg-gradient-to-b ${tile.bg} p-1.5 text-center border border-white/15`}
                            >
                              <Icon className="w-3 h-3 text-white mx-auto mb-0.5" />
                              <div className="text-[7px] font-bold text-white leading-tight truncate">{tile.label}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Laptop Base */}
                <div className="mx-auto w-[92%] h-2.5 rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-500 shadow-lg" />

                {/* Overlapping Smartphone Mockup showing A1–C2 CEFR Levels */}
                <div className="hidden sm:block absolute -right-3 -bottom-3 w-[132px] rounded-[22px] bg-[#0B0C28] border-[3px] border-slate-300/70 p-2 shadow-2xl shadow-black/70">
                  <div className="w-10 h-1 rounded-full bg-indigo-400/40 mx-auto mb-1.5" />
                  <div className="space-y-1">
                    {PHONE_LEVELS.map((lvl) => (
                      <div
                        key={lvl.code}
                        className={`rounded-lg bg-gradient-to-r ${lvl.bg} px-2 py-1 text-white shadow-sm`}
                      >
                        <div className="text-[10px] font-extrabold leading-none">{lvl.code}</div>
                        <div className="text-[7px] text-white/90 leading-tight">{lvl.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Smiling Student with Headphones, English Book & Big Ben */}
            <div className="lg:col-span-3 relative">
              <div className="relative rounded-3xl overflow-hidden border border-violet-400/30 shadow-2xl shadow-violet-950/60 aspect-[3/4] max-w-[320px] mx-auto">
                <img
                  src={heroStudentImg}
                  alt="Aluna sorrindo com fones de ouvido e livro de inglês diante do Big Ben"
                  className="w-full h-full object-cover object-top"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080722] via-transparent to-transparent opacity-70" />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#0D0E36]/85 backdrop-blur-md border border-indigo-400/30 px-3 py-2 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-white">Do A1 ao C2</div>
                    <div className="text-[10px] text-amber-300 font-semibold">450+ aulas interativas</div>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span className="text-xs font-extrabold text-white ml-0.5">4.9</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* GLOWING VIOLET PRICING CARD — Matching Image 4 */}
          <div className="mt-8 sm:mt-10 max-w-4xl mx-auto">
            <div className="rounded-3xl bg-gradient-to-r from-[#211058]/95 via-[#2E1372]/95 to-[#1D1252]/95 border-2 border-violet-400/60 p-5 sm:p-7 shadow-[0_0_55px_-10px_rgba(168,85,247,0.6)]">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-6 text-center md:text-left md:border-r md:border-violet-300/25 md:pr-6">
                  <div className="text-base sm:text-lg font-semibold text-indigo-200/80">
                    De{' '}
                    <span className="line-through decoration-rose-500 decoration-2 text-indigo-100">R$ 59,90</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-center md:justify-start gap-2">
                    <span className="text-sm sm:text-base font-semibold text-indigo-100">Por apenas</span>
                    <span className="font-display font-extrabold text-4xl sm:text-5xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 bg-clip-text text-transparent tabular-nums">
                      R$ 29,90
                    </span>
                    <span className="text-base sm:text-lg font-bold text-white">/mês</span>
                  </div>
                  <p className="text-xs text-indigo-200/80 mt-1.5">
                    Cancele quando quiser • Checkout seguro Mercado Pago
                  </p>
                </div>

                <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    'Acesso imediato',
                    'Todos os níveis (A1 ao C2)',
                    'Atualizações contínuas',
                    'Suporte ao aluno',
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2.5 text-sm font-semibold text-white">
                      <span className="w-5 h-5 rounded-md bg-amber-400 text-[#160D38] flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM CONVERSION STRIP — Matching Image 4 */}
          <div className="mt-7 max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-3 flex items-center justify-center md:justify-end gap-5 text-xs sm:text-sm font-semibold text-indigo-100">
                <div className="flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-indigo-300 shrink-0" />
                  <span>100% Online</span>
                </div>
                <div className="flex items-center gap-2">
                  <InfinityIcon className="w-5 h-5 text-indigo-300 shrink-0" />
                  <span>Acesso completo</span>
                </div>
              </div>

              <div className="md:col-span-5 flex flex-col items-center">
                <button
                  type="button"
                  disabled={checkoutBusy}
                  onClick={handleGoCheckout}
                  className="w-full py-4 px-8 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-[#140D33] font-display font-extrabold text-lg sm:text-xl shadow-[0_0_40px_-4px_rgba(251,191,36,0.7)] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-70"
                >
                  <span>{checkoutBusy ? 'Abrindo Checkout...' : 'Começar Agora'}</span>
                  <ArrowRight className="w-5 h-5 stroke-[2.75]" />
                </button>
                <button
                  type="button"
                  onClick={handleStartFree}
                  className="mt-2.5 text-xs sm:text-sm text-indigo-200 hover:text-amber-300 font-semibold transition-colors cursor-pointer"
                >
                  Prefere testar antes? Cadastre-se grátis por e-mail e assista às 3 primeiras aulas do A1 →
                </button>
              </div>

              <div className="md:col-span-4 flex items-center justify-center md:justify-start gap-5 text-xs sm:text-sm font-semibold text-indigo-100">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-300 shrink-0" />
                  <span>Certificado por nível</span>
                </div>
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-indigo-300 shrink-0" />
                  <span>Celular, tablet e PC</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: O CURSO — CEFR A1 AO C2 + ESPECIALIZAÇÕES */}
      <section id="o-curso" className="py-16 sm:py-20 border-t border-slate-200 dark:border-indigo-400/15 bg-white dark:bg-[#0B0A2B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white">
              Jornada estruturada do <span className="text-amber-500 dark:text-amber-300">A1 ao C2</span>
            </h2>
            <p className="text-slate-600 dark:text-indigo-200/85 mt-3 text-sm sm:text-base">
              Cada aula combina explicação em vídeo/áudio, texto de leitura, vocabulário interativo, gramática,
              listening, speaking, writing e exercícios com progresso salvo automaticamente.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ROADMAP_LEVELS.map((lvl) => (
              <div
                key={lvl.code}
                className={`rounded-2xl bg-gradient-to-b ${lvl.color} bg-slate-50 dark:bg-[#141447] border border-slate-200 dark:border-indigo-400/25 p-6 flex flex-col justify-between shadow-sm`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-display font-extrabold text-2xl text-violet-700 dark:text-amber-300">
                      {lvl.code} <span className="text-slate-900 dark:text-white text-lg font-bold">• {lvl.title}</span>
                    </span>
                    <span className="text-[11px] font-bold text-slate-700 dark:text-indigo-200 bg-white dark:bg-white/10 border border-slate-200 dark:border-transparent px-2.5 py-1 rounded-lg">
                      {lvl.badge}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-indigo-200/85 leading-relaxed">{lvl.desc}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-slate-600 dark:text-indigo-200">
                  <span>Certificado PDF ao atingir 60%</span>
                  <button
                    type="button"
                    onClick={lvl.code === 'A1' ? handleStartFree : handleGoCheckout}
                    className="font-bold text-violet-700 dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    {lvl.code === 'A1' ? 'Testar 3 aulas grátis →' : 'Assinar agora →'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 3 Specializations Strip */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: Briefcase,
                title: 'Business English',
                desc: 'Reuniões, negociações, apresentações executivas, e-mails corporativos e entrevistas.',
              },
              {
                icon: BookOpen,
                title: 'Biblical English',
                desc: 'Leitura, vocabulário e compreensão de passagens bíblicas em inglês com clareza.',
              },
              {
                icon: Smile,
                title: 'Kids English',
                desc: 'Ambiente lúdico com estrelas, jogos e controle parental para crianças.',
              },
            ].map((sp) => {
              const Icon = sp.icon;
              return (
                <div
                  key={sp.title}
                  className="rounded-2xl bg-slate-50 dark:bg-[#15174D] border border-slate-200 dark:border-indigo-400/20 p-5 flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-500/20 border border-violet-200 dark:border-violet-400/35 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-violet-700 dark:text-amber-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">{sp.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-indigo-200/80 mt-1 leading-relaxed">{sp.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION: COMO FUNCIONA */}
      <section id="como-funciona" className="py-16 sm:py-20 border-t border-slate-200 dark:border-indigo-400/15 bg-slate-50 dark:bg-[#080722]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white">
              Como funciona a sua evolução
            </h2>
            <p className="text-slate-600 dark:text-indigo-200/80 mt-2.5 text-sm sm:text-base">
              Comece gratuitamente em segundos e desbloqueie toda a plataforma quando estiver pronto.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Cadastro rápido por e-mail',
                desc: 'Crie sua conta grátis agora e assista às 3 primeiras aulas do Nível A1 para conhecer toda a metodologia.',
              },
              {
                step: '02',
                title: 'Assinatura direta R$ 29,90/mês',
                desc: 'Clique em Assinar para ir direto ao checkout seguro do Mercado Pago e liberar A1 ao C2 + especializações.',
              },
              {
                step: '03',
                title: 'Teste final e Certificado em PDF',
                desc: 'Conclua o exame final de cada nível com nota mínima 60% e baixe na hora seu certificado oficial em PDF.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white dark:bg-[#131444] border border-slate-200 dark:border-indigo-400/25 p-6 relative overflow-hidden shadow-sm"
              >
                <div className="font-mono text-3xl font-extrabold text-violet-500/40 dark:text-violet-400/40 mb-3">{item.step}</div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-indigo-200/85 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: PLANOS */}
      <section id="planos" className="py-16 sm:py-20 border-t border-slate-200 dark:border-indigo-400/15 bg-white dark:bg-[#0B0A2B]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white">
              Escolha como começar hoje
            </h2>
            <p className="text-slate-600 dark:text-indigo-200/80 mt-2 text-sm sm:text-base">
              Sem multas de fidelidade. Cancele sua assinatura mensal quando quiser.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Free Trial Card */}
            <div className="rounded-3xl bg-slate-50 dark:bg-[#131546] border border-slate-200 dark:border-indigo-400/25 p-7 flex flex-col justify-between shadow-sm">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                  Amostra Gratuita
                </div>
                <h3 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white mt-1">Conta Grátis</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display font-extrabold text-4xl text-slate-900 dark:text-white">R$ 0</span>
                  <span className="text-sm text-slate-500 dark:text-indigo-300">para testar</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-indigo-100/90">
                  {[
                    'Cadastro instantâneo pelo e-mail',
                    'Acesso completo às 3 primeiras aulas do A1',
                    'Player com vídeo, áudio, leitura e exercícios',
                    'Teste de nivelamento CEFR incluído',
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={handleStartFree}
                className="mt-7 w-full py-3.5 rounded-xl bg-white dark:bg-white/10 hover:bg-slate-100 dark:hover:bg-white/15 border border-slate-300 dark:border-indigo-300/30 text-slate-900 dark:text-white font-display font-bold text-sm transition-colors cursor-pointer"
              >
                Criar Conta Grátis (3 Aulas A1)
              </button>
            </div>

            {/* Premium Monthly Plan Card */}
            <div className="rounded-3xl bg-gradient-to-b from-[#2A156E] to-[#17124C] border-2 border-amber-400/70 p-7 flex flex-col justify-between shadow-2xl shadow-violet-900/35">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">Acesso Total</span>
                  <span className="text-[11px] font-bold bg-amber-400 text-[#160D38] px-2.5 py-0.5 rounded-md">
                    50% OFF
                  </span>
                </div>
                <h3 className="font-display font-extrabold text-2xl text-white mt-1">Plano Mensal Completo</h3>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-sm line-through text-indigo-300/80">R$ 59,90</span>
                  <span className="font-display font-extrabold text-4xl text-amber-300 tabular-nums">R$ 29,90</span>
                  <span className="text-sm text-indigo-100">/mês</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-white">
                  {[
                    'Todas as aulas do A1 ao C2 liberadas imediatamente',
                    'Business English, Biblical English e Kids English',
                    'Materiais em PDF, textos e áudios MP3 em cada aula',
                    'Simulados finais e Certificado PDF com nota ≥ 60%',
                    'Novas aulas adicionadas continuamente pelo criador',
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={checkoutBusy}
                onClick={handleGoCheckout}
                className="mt-7 w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] font-display font-extrabold text-sm shadow-lg shadow-amber-500/30 transition-all cursor-pointer disabled:opacity-60"
              >
                {checkoutBusy ? 'Abrindo Checkout...' : 'Assinar Agora — Ir para Checkout →'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: DEPOIMENTOS */}
      <section id="depoimentos" className="py-16 sm:py-20 border-t border-slate-200 dark:border-indigo-400/15 bg-slate-50 dark:bg-[#080722]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display font-extrabold text-3xl text-slate-900 dark:text-white">Quem estuda recomenda</h2>
            <p className="text-slate-600 dark:text-indigo-200/80 mt-2 text-sm sm:text-base">
              Resultados reais de alunos evoluindo do básico à fluência no próprio ritmo.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl bg-white dark:bg-[#131546] border border-slate-200 dark:border-indigo-400/20 p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-400 mb-3">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-indigo-100/90 leading-relaxed">"{t.quote}"</p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-200 dark:border-indigo-400/15">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</div>
                  <div className="text-xs text-slate-500 dark:text-indigo-300">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 dark:border-indigo-400/15 bg-white dark:bg-[#07061C] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-indigo-300/80">
          <div className="flex items-center gap-3">
            <BrandLogo compact onClick={() => navigate('/')} />
            <span>© {new Date().getFullYear()} FLUENT IMMERSION. Todos os direitos reservados.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/verify')}
              className="hover:text-violet-700 dark:hover:text-white transition-colors cursor-pointer"
            >
              Verificar Certificado
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="hover:text-violet-700 dark:hover:text-white transition-colors cursor-pointer"
            >
              Criar Conta Grátis
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin-login')}
              className="inline-flex items-center gap-1 text-slate-500 dark:text-indigo-400 hover:text-violet-700 dark:hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Aba Admin</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
