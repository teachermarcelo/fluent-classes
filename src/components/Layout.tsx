import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  Check,
  Crown,
  Eye,
  Flame,
  GraduationCap,
  Headphones,
  Home,
  Layers,
  LogOut,
  Menu,
  Mic,
  PenTool,
  PlayCircle,
  Search,
  Settings,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggleButton } from '../context/ThemeContext';
import { ALL_LESSONS_LIST } from '../data/curriculum/lessonEngine';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function BrandLogo({
  onClick,
  compact = false,
  forceLightText = false,
}: {
  onClick?: () => void;
  compact?: boolean;
  forceLightText?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer shrink-0"
    >
      <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/30 border border-white/15">
        <BookOpen className="w-5 h-5 text-white" />
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-tr from-cyan-400 to-violet-400 flex items-center justify-center shadow">
          <PlayCircle className="w-3 h-3 text-[#0B0D2C] fill-current" />
        </span>
      </div>
      <div>
        <div
          className={`font-display font-extrabold tracking-tight text-base leading-none whitespace-nowrap ${
            forceLightText ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          FLUENT{' '}
          <span className={forceLightText ? 'text-amber-300' : 'text-violet-600 dark:text-amber-300'}>
            IMMERSION
          </span>
        </div>
        {!compact && (
          <div
            className={`text-[11px] font-medium mt-1 leading-none whitespace-nowrap ${
              forceLightText ? 'text-indigo-200' : 'text-slate-500 dark:text-indigo-300/90'
            }`}
          >
            Do A1 ao C2
          </div>
        )}
      </div>
    </button>
  );
}

export function AppLayout({ children, title, subtitle }: LayoutProps) {
  const {
    route,
    navigate,
    profile,
    dashboard,
    customLessons,
    isRealAdmin,
    viewAsStudent,
    studentPreviewSubscribed,
    hasFullAccess,
    checkoutBusy,
    setViewAsStudent,
    setStudentPreviewSubscribed,
    startDirectCheckout,
    logout,
  } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const combined = [...ALL_LESSONS_LIST, ...customLessons];
    return combined
      .filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.grammarTopic.toLowerCase().includes(q) ||
          l.cefr.toLowerCase().includes(q) ||
          l.focusVocab.some((v) => v[0].toLowerCase().includes(q) || v[1].toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [searchQuery, customLessons]);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home, dot: 'text-violet-500 dark:text-violet-300' },
    { path: '/course/english-master-journey', label: 'Meu Curso', icon: GraduationCap, dot: 'text-emerald-600 dark:text-emerald-300' },
    { path: '/courses', label: 'Aulas & Especializações', icon: PlayCircle, dot: 'text-sky-600 dark:text-sky-300' },
    { path: '/labs/speaking', label: 'Prática de Fala', icon: Mic, dot: 'text-rose-500 dark:text-rose-300' },
    { path: '/labs/listening', label: 'Listening & Grammar', icon: Headphones, dot: 'text-cyan-600 dark:text-cyan-300' },
    { path: '/labs/writing', label: 'Reading & Writing', icon: PenTool, dot: 'text-amber-600 dark:text-amber-300' },
    { path: '/labs/vocabulary', label: 'Flashcards (SRS)', icon: Layers, dot: 'text-indigo-600 dark:text-indigo-300' },
    { path: '/exams', label: 'Simulados (CEFR)', icon: Target, dot: 'text-fuchsia-600 dark:text-fuchsia-300' },
    { path: '/certificates', label: 'Certificados', icon: Award, dot: 'text-yellow-600 dark:text-amber-300' },
    { path: '/kids', label: 'Kids English', icon: Smile, dot: 'text-pink-500 dark:text-pink-300' },
    { path: '/ai-assistant', label: 'Assistente IA', icon: Bot, dot: 'text-teal-600 dark:text-teal-300' },
    { path: '/settings', label: 'Configurações', icon: Settings, dot: 'text-slate-500 dark:text-indigo-300' },
  ];

  const handleNav = (path: string) => {
    navigate(path);
    setMobileOpen(false);
  };

  const firstName = profile?.fullName?.split(' ')[0] || 'Estudante';
  const initials = (profile?.fullName || 'FI')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--fi-sidebar)] border-r border-[var(--fi-border)] transition-colors">
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-[var(--fi-border)] shrink-0">
        <BrandLogo onClick={() => handleNav('/dashboard')} />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 dark:text-indigo-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 border-b border-[var(--fi-border)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const cleanRoute = route.split('?')[0];
          const active =
            cleanRoute === item.path ||
            (item.path === '/course/english-master-journey' &&
              cleanRoute.startsWith('/course/english-master-journey')) ||
            (item.path === '/courses' && cleanRoute === '/courses') ||
            (item.path !== '/dashboard' &&
              item.path !== '/courses' &&
              item.path !== '/course/english-master-journey' &&
              cleanRoute.startsWith(item.path));

          return (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/30 font-semibold'
                  : 'text-slate-700 dark:text-indigo-100/80 hover:text-slate-950 dark:hover:text-white hover:bg-indigo-50 dark:hover:bg-indigo-500/15'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : item.dot}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {isRealAdmin && !viewAsStudent && (
          <button
            type="button"
            onClick={() => handleNav('/admin')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all cursor-pointer whitespace-nowrap mt-2 ${
              route.startsWith('/admin')
                ? 'bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border border-cyan-500/40'
                : 'text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 border border-transparent'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
            <span className="truncate">Painel Criador (Admin)</span>
          </button>
        )}
      </div>

      {/* Bottom Plano Premium Card */}
      <div className="p-3.5 shrink-0 bg-[var(--fi-sidebar)]">
        <div className="rounded-2xl bg-gradient-to-b from-indigo-900 to-[#161447] dark:from-[#231B62] dark:to-[#161447] border border-violet-400/35 p-3.5 shadow-lg">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400 fill-amber-400/25 shrink-0" />
            <span className="font-display font-bold text-white text-sm">
              {hasFullAccess ? 'Plano Premium Ativo' : 'Plano Premium'}
            </span>
          </div>

          <ul className="mt-2.5 space-y-1 text-[11.5px] text-indigo-100/90">
            {[
              'Todos os níveis (A1 – C2)',
              'Certificado PDF (nota ≥ 60%)',
              'Business, Biblical & Kids',
              'Aulas com vídeo, áudio e PDF',
            ].map((feat) => (
              <li key={feat} className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{feat}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            disabled={checkoutBusy}
            onClick={() => {
              setMobileOpen(false);
              if (hasFullAccess) {
                navigate('/subscription');
              } else {
                void startDirectCheckout();
              }
            }}
            className={`mt-3 w-full py-2 px-3 rounded-xl font-display font-bold text-xs transition-all cursor-pointer shadow-md disabled:opacity-60 ${
              hasFullAccess
                ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                : 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] shadow-amber-500/25'
            }`}
          >
            {checkoutBusy
              ? 'Abrindo Checkout...'
              : hasFullAccess
                ? 'Gerenciar Assinatura'
                : 'Assinar • R$ 29,90/mês'}
          </button>
        </div>

        <button
          type="button"
          onClick={logout}
          className="mt-2 w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-indigo-300/80 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sair da conta</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--fi-bg)] text-[var(--fi-text)] flex flex-col transition-colors">
      {/* Creator "Ver como Aluno" Preview Control Strip */}
      {isRealAdmin && viewAsStudent && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-cyan-600 via-indigo-600 to-violet-600 text-white px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shadow-lg no-print">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>Modo Visualização como Aluno ativo</span>
            <div className="inline-flex rounded-lg bg-black/25 p-0.5 ml-1">
              <button
                type="button"
                onClick={() => setStudentPreviewSubscribed(false)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  !studentPreviewSubscribed ? 'bg-amber-400 text-[#120F33]' : 'text-white/85 hover:text-white'
                }`}
              >
                Aluno Gratuito (3 aulas A1)
              </button>
              <button
                type="button"
                onClick={() => setStudentPreviewSubscribed(true)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  studentPreviewSubscribed ? 'bg-emerald-400 text-[#120F33]' : 'text-white/85 hover:text-white'
                }`}
              >
                Aluno Assinante
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setViewAsStudent(false)}
            className="px-3 py-1 rounded-lg bg-white text-[#120F33] hover:bg-slate-100 font-bold text-[11px] cursor-pointer"
          >
            Voltar ao Painel Criador (Admin)
          </button>
        </div>
      )}

      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen no-print">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex no-print">
            <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
            <div className="flex-1 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-[72px] px-4 sm:px-6 lg:px-7 border-b border-[var(--fi-border)] bg-[var(--fi-header)] backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-3 no-print transition-colors">
            <div className="flex items-center gap-3 flex-1 max-w-xl min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 cursor-pointer shrink-0"
                aria-label="Abrir menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Real Instant Lesson & Vocabulary Search Bar */}
              <div ref={searchRef} className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 dark:text-indigo-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Buscar aulas, temas, vocabulário..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-[#181C52] border border-slate-300/80 dark:border-indigo-400/25 focus:border-violet-500 dark:focus:border-violet-400 focus:outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-indigo-300/65 transition-colors"
                />
                {searchOpen && searchQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-12 rounded-2xl bg-white dark:bg-[#141848] border border-slate-200 dark:border-indigo-400/30 shadow-2xl overflow-hidden z-50">
                    {searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-500 dark:text-indigo-300">
                        Nenhuma aula encontrada para "{searchQuery}".
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-indigo-400/15">
                        {searchResults.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                              navigate(`/lesson/${item.id}`);
                            }}
                            className="w-full px-4 py-2.5 text-left hover:bg-violet-50 dark:hover:bg-violet-600/25 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {item.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-indigo-300 truncate">
                                {item.grammarTopic}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono font-bold text-violet-700 dark:text-amber-300 shrink-0">
                              {item.cefr} #{item.lessonNumber}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
              {/* Light / Dark Mode Switch */}
              <ThemeToggleButton />

              {dashboard && (
                <>
                  {isRealAdmin && !viewAsStudent && (
                    <button
                      type="button"
                      onClick={() => setViewAsStudent(true)}
                      className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 border border-cyan-300 dark:border-cyan-400/35 text-xs font-semibold text-cyan-800 dark:text-cyan-200 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver como Aluno</span>
                    </button>
                  )}

                  {/* XP Counter */}
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="hidden sm:flex items-center gap-2 text-left cursor-pointer group"
                    title="Seu total de XP e nível atual"
                  >
                    <div className="w-8 h-8 rounded-full bg-violet-100 dark:bg-violet-500/15 border border-violet-300 dark:border-violet-400/35 flex items-center justify-center">
                      <Zap className="w-4 h-4 text-violet-600 dark:text-violet-300 fill-violet-500/25" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {dashboard.profile.xpPoints.toLocaleString('pt-BR')} XP
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-indigo-300 tabular-nums">
                        Nível{' '}
                        {dashboard.gamification?.xpLevel ??
                          Math.max(1, Math.floor(dashboard.profile.xpPoints / 250) + 1)}
                      </div>
                    </div>
                  </button>

                  {/* Streak Counter */}
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="hidden sm:flex items-center gap-2 text-left cursor-pointer group"
                    title="Sua sequência diária de estudos"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/30 flex items-center justify-center">
                      <Flame className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-400/40" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {dashboard.gamification?.streakDays ?? dashboard.profile.streakDays}{' '}
                        {(dashboard.gamification?.streakDays ?? dashboard.profile.streakDays) === 1 ? 'dia' : 'dias'}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-indigo-300">de sequência</div>
                    </div>
                  </button>

                  {/* Profile Display */}
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 p-[2px] shrink-0">
                      <div className="w-full h-full rounded-full bg-white dark:bg-[#13174A] flex items-center justify-center text-xs font-bold text-indigo-900 dark:text-white">
                        {initials}
                      </div>
                    </div>
                    <div className="hidden md:block text-left leading-tight">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">Olá, {firstName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-indigo-300">
                        {isRealAdmin && !viewAsStudent
                          ? 'Criador (Admin)'
                          : `Aluno • Nível ${dashboard.profile.currentLevel}`}
                      </div>
                    </div>
                  </button>
                </>
              )}
            </div>
          </header>

          <main className="flex-1 px-4 sm:px-6 lg:px-7 py-5 sm:py-6 max-w-[1440px] w-full mx-auto">
            {(title || subtitle) && (
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  {title && (
                    <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-indigo-300/85 mt-0.5">{subtitle}</p>
                  )}
                </div>
                {dashboard && (
                  <div className="text-xs font-mono text-violet-700 dark:text-amber-300/90 tabular-nums flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{dashboard.profile.xpPoints.toLocaleString('pt-BR')} XP acumulados</span>
                  </div>
                )}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
