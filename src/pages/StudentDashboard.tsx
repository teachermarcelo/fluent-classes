import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Gamepad2,
  GraduationCap,
  Headphones,
  Layers,
  Lock,
  Mic,
  Play,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import {
  LessonThumbnailArt,
  LevelSpotlightArtwork,
  LondonHeroArtwork,
  SignalBarsIcon,
} from '../components/VisualArtwork';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { isLessonFreeTrial, NORMALIZED_CEFR_LEVELS } from '../data/curriculum/lessonEngine';
import {
  applyModuleOrder,
  getSubjectStripPalette,
  sortLessonsFreeFirst,
} from '../utils/courseOrdering';

const CEFR_META: Record<
  string,
  {
    shortName: string;
    rank: number;
    tabBg: string;
    tabBorder: string;
    activeGlow: string;
    titleAccent: string;
    barColor: string;
    topBorder: string;
    softBadge: string;
    iconColor: string;
  }
> = {
  A1: {
    shortName: 'Beginner',
    rank: 1,
    tabBg: 'from-emerald-600 to-green-700',
    tabBorder: 'border-emerald-300',
    activeGlow: 'ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/30',
    titleAccent: 'text-emerald-600 dark:text-emerald-400',
    barColor: 'from-emerald-500 to-green-500',
    topBorder: 'border-t-emerald-500',
    softBadge: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  A2: {
    shortName: 'Elementary',
    rank: 2,
    tabBg: 'from-cyan-600 to-sky-700',
    tabBorder: 'border-cyan-300',
    activeGlow: 'ring-2 ring-cyan-400 shadow-lg shadow-cyan-500/30',
    titleAccent: 'text-cyan-600 dark:text-cyan-400',
    barColor: 'from-cyan-500 to-sky-500',
    topBorder: 'border-t-cyan-500',
    softBadge: 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-400/40',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  B1: {
    shortName: 'Intermediate',
    rank: 3,
    tabBg: 'from-blue-600 to-indigo-700',
    tabBorder: 'border-blue-300',
    activeGlow: 'ring-2 ring-blue-400 shadow-lg shadow-blue-500/30',
    titleAccent: 'text-blue-600 dark:text-blue-400',
    barColor: 'from-blue-500 to-indigo-500',
    topBorder: 'border-t-blue-500',
    softBadge: 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-400/40',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  B2: {
    shortName: 'Upper-Int.',
    rank: 4,
    tabBg: 'from-violet-600 to-indigo-800',
    tabBorder: 'border-violet-300',
    activeGlow: 'ring-2 ring-violet-400 shadow-lg shadow-violet-500/30',
    titleAccent: 'text-violet-600 dark:text-violet-300',
    barColor: 'from-violet-500 to-purple-500',
    topBorder: 'border-t-violet-500',
    softBadge: 'bg-violet-100 dark:bg-violet-500/20 text-violet-800 dark:text-violet-200 border-violet-300 dark:border-violet-400/40',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  C1: {
    shortName: 'Advanced',
    rank: 5,
    tabBg: 'from-fuchsia-700 to-purple-800',
    tabBorder: 'border-fuchsia-300',
    activeGlow: 'ring-2 ring-fuchsia-400 shadow-lg shadow-fuchsia-500/30',
    titleAccent: 'text-fuchsia-600 dark:text-fuchsia-300',
    barColor: 'from-fuchsia-500 to-purple-500',
    topBorder: 'border-t-fuchsia-500',
    softBadge: 'bg-fuchsia-100 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-200 border-fuchsia-300 dark:border-fuchsia-400/40',
    iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
  C2: {
    shortName: 'Proficient',
    rank: 6,
    tabBg: 'from-rose-700 to-red-800',
    tabBorder: 'border-rose-300',
    activeGlow: 'ring-2 ring-rose-400 shadow-lg shadow-rose-500/30',
    titleAccent: 'text-rose-600 dark:text-rose-300',
    barColor: 'from-rose-500 to-red-500',
    topBorder: 'border-t-rose-500',
    softBadge: 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-400/40',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
};

export function StudentDashboard() {
  const { dashboard, customLessons, moduleOrders, hasFullAccess, refreshDashboard, navigate } = useAuth();
  const carouselRef = useRef<HTMLDivElement>(null);
  const lessonsSectionRef = useRef<HTMLDivElement>(null);
  const [selectedCefr, setSelectedCefr] = useState<string>(dashboard?.profile.currentLevel || 'A1');
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [checkInToast, setCheckInToast] = useState<string | null>(null);

  const completedLessonIds = useMemo(
    () => new Set((dashboard?.lessonProgress || []).filter((p) => p.completed).map((p) => p.lessonId)),
    [dashboard?.lessonProgress]
  );

  if (!dashboard) return null;

  const { profile, studySessions, achievements } = dashboard;
  const gamification = dashboard.gamification || {
    xpPoints: profile.xpPoints,
    xpLevel: Math.max(1, Math.floor(profile.xpPoints / 250) + 1),
    xpTitle: 'Iniciante Dedicado',
    xpIntoLevel: profile.xpPoints % 250,
    xpForNextLevel: 250,
    xpProgressPct: Math.min(100, Math.round(((profile.xpPoints % 250) / 250) * 100)),
    xpToday: 0,
    dailyXpGoal: 100,
    streakDays: profile.streakDays,
    bestStreakDays: Math.max(1, profile.streakDays),
    studiedToday: false,
    dailyCheckInClaimed: false,
    last7Days: [],
  };

  const dailyXpPct = Math.min(
    100,
    Math.round((gamification.xpToday / Math.max(1, gamification.dailyXpGoal)) * 100)
  );
  const xpRemainingNextLevel = Math.max(0, gamification.xpForNextLevel - gamification.xpIntoLevel);

  const handleDailyCheckIn = async () => {
    if (checkInBusy || gamification.dailyCheckInClaimed) return;
    setCheckInBusy(true);
    setCheckInToast(null);
    try {
      const res = await apiRequest<{ ok: boolean; alreadyCheckedIn: boolean; xpAwarded: number }>(
        '/api/progress/daily-checkin',
        { method: 'POST' }
      );
      await refreshDashboard();
      if (res.alreadyCheckedIn) {
        setCheckInToast('Seu check-in de hoje já foi registrado. Continue estudando para ganhar mais XP!');
      } else {
        setCheckInToast(`+${res.xpAwarded} XP conquistados! Sua sequência de estudos foi mantida hoje.`);
      }
    } catch (err) {
      setCheckInToast(err instanceof Error ? err.message : 'Não foi possível registrar o check-in agora.');
    } finally {
      setCheckInBusy(false);
    }
  };

  const activeLevelObj =
    NORMALIZED_CEFR_LEVELS.find((l) => l.cefr === selectedCefr) || NORMALIZED_CEFR_LEVELS[0];
  const activeMeta = CEFR_META[activeLevelObj.cefr] || CEFR_META.A1;
  const activeLevelModules = applyModuleOrder(activeLevelObj.modules, moduleOrders, activeLevelObj.id);
  const customForActiveLevel = customLessons.filter(
    (c) => (c.category || 'main_journey') === 'main_journey' && c.cefr === activeLevelObj.cefr
  );
  const activeLevelLessons = sortLessonsFreeFirst(
    [...activeLevelModules.flatMap((m) => m.lessons), ...customForActiveLevel],
    isLessonFreeTrial
  );
  const doneInActiveLevel = activeLevelLessons.filter((l) => completedLessonIds.has(l.id)).length;
  const activeLevelPct = Math.round((doneInActiveLevel / Math.max(1, activeLevelLessons.length)) * 100);

  const nextLessonInLevel =
    activeLevelLessons.find((l) => !completedLessonIds.has(l.id)) || activeLevelLessons[0];

  const freeCountInLevel = activeLevelLessons.filter((l) => isLessonFreeTrial(l)).length;

  // Overall Progress Donut math
  const totalCompleted = completedLessonIds.size;
  const overallPct = Math.min(100, Math.round((totalCompleted / 360) * 100));
  const totalMinutes = studySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const studyTimeText = hours > 0 ? `${hours}h ${mins}min` : `${mins}min`;

  // Circular SVG ring parameters
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference - (overallPct / 100) * ringCircumference;

  const scrollCarousel = (dir: -1 | 1) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  const handleSelectLevel = (cefr: string) => {
    setSelectedCefr(cefr);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  // 4 highlight medals
  const topMedals = [
    {
      label: '1ª Aula',
      unlocked: totalCompleted >= 1 || achievements.some((a) => a.code === 'first_lesson' && a.unlocked),
      bg: 'from-amber-400 to-yellow-600',
      icon: Star,
    },
    {
      label: '7 Dias',
      unlocked: profile.streakDays >= 7 || achievements.some((a) => a.code === 'streak_7' && a.unlocked),
      bg: 'from-orange-500 to-rose-600',
      icon: Flame,
    },
    {
      label: '10 Aulas',
      unlocked: totalCompleted >= 10 || achievements.some((a) => a.code === 'lessons_10' && a.unlocked),
      bg: 'from-sky-400 to-blue-600',
      icon: Target,
    },
    {
      label: `Nível ${profile.currentLevel}`,
      unlocked: dashboard.certificates.length > 0 || totalCompleted >= 20,
      bg: 'from-yellow-400 to-amber-600',
      icon: Trophy,
    },
  ];

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* TOP HERO BANNER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1A1D5E] via-[#222773] to-[#1A1C54] border border-indigo-400/30 shadow-2xl">
          <div className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[58%] opacity-40 lg:opacity-95">
            <LondonHeroArtwork className="w-full h-full object-cover" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#171952] via-[#171952]/92 lg:via-[#171952]/75 to-transparent" />

          <div className="relative px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-tight">
                Aprenda Inglês do <span className="text-amber-300">A1 ao C2</span>
              </h1>
              <p className="mt-2 text-sm sm:text-[15px] text-indigo-100/90 leading-relaxed">
                Aulas completas em 15 etapas, prática real, exercícios, listening, speaking e preparação estruturada
                pelo padrão internacional CEFR.
              </p>

              {/* Interactive Quick-Jump Chips */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs sm:text-[13px] font-semibold text-white">
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${nextLessonInLevel.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-violet-600/80 border border-white/15 transition-colors cursor-pointer"
                >
                  <span className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 fill-current text-white" />
                  </span>
                  <span>Aulas Interativas</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/labs/listening')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-cyan-600/80 border border-white/15 transition-colors cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Áudios com Velocidade</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/labs/speaking')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-fuchsia-600/80 border border-white/15 transition-colors cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-fuchsia-300" />
                  <span>Prática de Fala</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-600/80 border border-white/15 transition-colors cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Progresso Real</span>
                </button>
              </div>
            </div>

            {/* Tilted Parchment Note Sticker — Clickable to jump directly to current level */}
            <button
              type="button"
              onClick={() => navigate(`/lesson/${nextLessonInLevel.id}`)}
              className="hidden xl:flex shrink-0 items-center pr-2 cursor-pointer group"
              title="Começar próxima aula agora"
            >
              <div className="rotate-[-4deg] group-hover:rotate-0 transition-transform rounded-xl bg-[#FDF6E3] border-2 border-amber-200/90 px-5 py-4 shadow-2xl shadow-black/40 text-center max-w-[195px]">
                <div className="font-display font-extrabold text-lg text-[#1A1647] leading-tight">
                  Do Básico à Fluência!
                </div>
                <div className="mt-1.5 h-1 w-20 mx-auto rounded-full bg-rose-500/80" />
                <div className="mt-2 text-[11px] font-bold text-indigo-700 inline-flex items-center gap-1">
                  <span>Abrir {activeLevelObj.cefr}</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* XP & STREAKS MOTIVATION PANEL (Amber/Violet Color Division) */}
        <section
          aria-label="XP e Sequência de Estudos"
          className="rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 border-t-amber-500 p-5 sm:p-6 shadow-md dark:shadow-xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left: Streak Flame, 7-Day Consistency Calendar & Daily Check-in */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4 lg:pr-6 lg:border-r lg:border-slate-200 dark:lg:border-indigo-400/15">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/25 shrink-0">
                    <Flame className="w-6 h-6 text-white fill-white/30" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white tabular-nums leading-none">
                        {gamification.streakDays}
                      </span>
                      <span className="text-sm font-semibold text-amber-600 dark:text-amber-300">
                        {gamification.streakDays === 1 ? 'dia seguido' : 'dias seguidos'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-600 dark:text-indigo-200/85 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>
                        {gamification.studiedToday
                          ? 'Sequência protegida hoje'
                          : 'Faça seu check-in ou 1 aula hoje'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Recorde: {gamification.bestStreakDays} dias</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={checkInBusy || gamification.dailyCheckInClaimed}
                  onClick={() => void handleDailyCheckIn()}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                    gamification.dailyCheckInClaimed
                      ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-400/35'
                      : 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140F33] shadow-md shadow-amber-500/20'
                  }`}
                >
                  {checkInBusy
                    ? 'Registrando...'
                    : gamification.dailyCheckInClaimed
                      ? 'Check-in de hoje concluído ✓'
                      : 'Check-in Diário (+25 XP)'}
                </button>
              </div>

              {checkInToast && (
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{checkInToast}</div>
              )}

              {/* Last 7 Days Consistency Tracker */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-indigo-300 mb-2.5">
                  <span className="font-semibold text-slate-800 dark:text-indigo-100">Consistência nos últimos 7 dias</span>
                  <span className="tabular-nums font-medium">
                    {gamification.last7Days.filter((d) => d.active).length} / 7 dias ativos
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {gamification.last7Days.map((day) => (
                    <div
                      key={day.date}
                      title={`${day.weekdayShort} (${day.date}) · ${day.xpEarned} XP`}
                      className={`rounded-xl py-2 px-1 text-center border transition-colors ${
                        day.active
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/45 text-amber-800 dark:text-amber-200'
                          : day.isToday
                            ? 'bg-violet-50 dark:bg-violet-500/15 border-violet-300 dark:border-violet-400/45 text-violet-900 dark:text-white'
                            : 'bg-slate-50 dark:bg-[#10133C] border-slate-200 dark:border-indigo-400/15 text-slate-500 dark:text-indigo-300/70'
                      }`}
                    >
                      <div className="text-[11px] font-semibold">{day.weekdayShort}</div>
                      <div className="mt-1.5 flex items-center justify-center">
                        {day.active ? (
                          <Flame className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-400/45" />
                        ) : day.isToday ? (
                          <Target className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-indigo-400/30 inline-block" />
                        )}
                      </div>
                      <div className="mt-1 text-[10px] font-mono tabular-nums opacity-85">
                        {day.xpEarned > 0 ? `+${day.xpEarned}` : day.isToday ? 'Hoje' : '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: XP Level, Total XP Progress & Daily XP Goal */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-600/25 shrink-0">
                    <Zap className="w-6 h-6 text-white fill-white/30" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white tabular-nums leading-none">
                        {gamification.xpPoints.toLocaleString('pt-BR')} XP
                      </span>
                      <span className="text-xs font-bold text-violet-600 dark:text-violet-300">
                        Nível {gamification.xpLevel}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-600 dark:text-indigo-200/85 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{gamification.xpTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Faltam {xpRemainingNextLevel} XP para o Nível {gamification.xpLevel + 1}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-500 dark:text-indigo-300">Meta diária</div>
                  <div className="font-display font-extrabold text-base text-emerald-600 dark:text-emerald-300 tabular-nums">
                    {gamification.xpToday} / {gamification.dailyXpGoal} XP
                  </div>
                </div>
              </div>

              {/* Level XP & Daily Goal Bars */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 dark:text-indigo-200 font-medium">
                      Evolução do Nível {gamification.xpLevel}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {gamification.xpIntoLevel} / {gamification.xpForNextLevel} XP ({gamification.xpProgressPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 transition-all duration-500"
                      style={{ width: `${Math.max(gamification.xpProgressPct, gamification.xpPoints > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 dark:text-indigo-200 font-medium">XP ganho hoje</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums">
                      {dailyXpPct}% da meta diária
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                      style={{ width: `${Math.max(dailyXpPct, gamification.xpToday > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-indigo-400/15 text-[11px] text-slate-600 dark:text-indigo-300/90 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                <span className="font-semibold text-slate-800 dark:text-indigo-100">Como ganhar XP:</span>
                <span>Check-in +25 XP</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/labs/vocabulary')}
                  className="hover:text-violet-600 dark:hover:text-white underline decoration-dotted cursor-pointer"
                >
                  Flashcards +10 XP
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${nextLessonInLevel.id}`)}
                  className="hover:text-violet-600 dark:hover:text-white underline decoration-dotted cursor-pointer"
                >
                  Aula concluída +80 XP
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/exams')}
                  className="hover:text-violet-600 dark:hover:text-white underline decoration-dotted cursor-pointer"
                >
                  Prova final +250 XP
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* MAIN 2-COLUMN WORKSPACE (Left 8 cols + Right 4 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT MAIN COLUMN (8 cols) */}
          <div className="xl:col-span-8 space-y-5 min-w-0">
            {/* CEFR LEVEL SELECTOR STRIP */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Escolha o seu nível (CEFR)</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${activeMeta.softBadge}`}>
                    {activeLevelObj.cefr} ativo
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                  className="text-xs font-semibold text-violet-600 dark:text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Abrir grade completa do {activeLevelObj.cefr}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                {NORMALIZED_CEFR_LEVELS.map((lvl) => {
                  const m = CEFR_META[lvl.cefr] || CEFR_META.A1;
                  const isSelected = selectedCefr === lvl.cefr;
                  const levelCustomCount = customLessons.filter(
                    (c) => (c.category || 'main_journey') === 'main_journey' && c.cefr === lvl.cefr
                  ).length;
                  const totalLvl = lvl.totalLessons + levelCustomCount;
                  const hasFreeSample = lvl.cefr === 'A1';
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => handleSelectLevel(lvl.cefr)}
                      onDoubleClick={() => navigate(`/course/english-master-journey?level=${lvl.cefr}`)}
                      className={`relative rounded-xl px-3 py-2.5 text-left border transition-all cursor-pointer bg-gradient-to-br ${m.tabBg} ${
                        isSelected
                          ? `${m.tabBorder} ${m.activeGlow} -translate-y-0.5`
                          : 'border-white/20 opacity-90 hover:opacity-100 hover:-translate-y-0.5'
                      }`}
                    >
                      {isSelected ? (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-400 text-[#0B0D2C] flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : !hasFullAccess && !hasFreeSample ? (
                        <Lock className="w-3 h-3 text-white/80 absolute top-2 right-2" />
                      ) : null}

                      <div className="flex items-center gap-2">
                        <SignalBarsIcon level={m.rank} className="w-4 h-4 text-white/95 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-base text-white leading-none">
                            {lvl.cefr}
                          </div>
                          <div className="text-[11px] text-white/90 truncate mt-0.5">{m.shortName}</div>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] font-semibold text-white/85 flex items-center justify-between">
                        <span>{totalLvl} aulas</span>
                        {!hasFullAccess && hasFreeSample && (
                          <span className="px-1 py-0.2 rounded bg-white/20 text-white text-[9px] font-bold">
                            GRÁTIS
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SELECTED LEVEL SPOTLIGHT CARD (Color-coded by Active CEFR Level) */}
            <div
              className={`rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 ${activeMeta.topBorder} p-4 sm:p-5 shadow-md dark:shadow-xl`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Visual Thumbnail with Play Overlay */}
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${nextLessonInLevel.id}`)}
                  className="lg:col-span-4 relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/15 group cursor-pointer min-h-[168px]"
                  aria-label={`Iniciar próxima aula do nível ${activeLevelObj.cefr}`}
                >
                  <LevelSpotlightArtwork
                    cefr={activeLevelObj.cefr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D2C]/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 text-left">
                    <span className="inline-block px-2 py-0.5 rounded bg-black/50 backdrop-blur-sm text-[10px] font-bold text-white">
                      Aula {nextLessonInLevel.lessonNumber} • Ir direto
                    </span>
                  </div>
                  <span className="absolute bottom-3 right-3 w-11 h-11 rounded-full bg-violet-600 group-hover:bg-violet-500 text-white flex items-center justify-center shadow-lg shadow-violet-900/60 border-2 border-white/80 transition-transform group-hover:scale-110">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>
                </button>

                {/* Center Level Info & Progress Bar */}
                <div className="lg:col-span-4 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white">
                      Nível <span className={activeMeta.titleAccent}>{activeLevelObj.cefr}</span> – {activeMeta.shortName}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 dark:text-indigo-100/80 leading-relaxed line-clamp-3">
                      {activeLevelObj.description}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-600 dark:text-indigo-200 font-medium">
                          Seu progresso no {activeLevelObj.cefr}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white tabular-nums">{activeLevelPct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${activeMeta.barColor} transition-all duration-500`}
                          style={{ width: `${Math.max(activeLevelPct, doneInActiveLevel > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/lesson/${nextLessonInLevel.id}`)}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-400 hover:to-green-400 text-[#062115] font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>
                        {doneInActiveLevel > 0 ? 'Continuar meu curso' : `Abrir Nível ${activeLevelObj.cefr}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#202568] hover:bg-violet-100 dark:hover:bg-[#2A3180] border border-slate-200 dark:border-indigo-400/30 text-slate-800 dark:text-indigo-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5 text-violet-600 dark:text-cyan-300" />
                      <span>Ver 10 Módulos</span>
                    </button>
                  </div>
                </div>

                {/* Right Checklist Box — Clickable Modules jumping straight to lessons */}
                <div className="lg:col-span-4 rounded-xl bg-slate-50 dark:bg-[#101340] border border-slate-200 dark:border-indigo-400/20 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Módulos do {activeLevelObj.cefr} (clique para abrir):
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {activeLevelModules.slice(0, 6).map((mod, mIdx) => {
                        const firstModLesson = mod.lessons[0];
                        const modStrip = getSubjectStripPalette(mod.theme || mod.title, mIdx);
                        return (
                          <li key={mod.id}>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/course/english-master-journey?level=${activeLevelObj.cefr}&module=${mod.id}`
                                )
                              }
                              onDoubleClick={() =>
                                firstModLesson && navigate(`/lesson/${firstModLesson.id}`)
                              }
                              className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-indigo-500/20 text-left text-[12px] text-slate-700 dark:text-indigo-100/90 hover:text-violet-700 dark:hover:text-white transition-colors group cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${modStrip.dotBg}`} />
                                <span className="truncate font-medium">
                                  M{mod.moduleNumber}. {mod.title}
                                </span>
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-indigo-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-indigo-400/15 flex items-center justify-between gap-2 text-[11px]">
                    {hasFullAccess ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Acesso total liberado
                      </span>
                    ) : freeCountInLevel > 0 ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                        {freeCountInLevel} aulas grátis + {activeLevelLessons.length - freeCountInLevel} assinante
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                        <Lock className="w-3 h-3 shrink-0" />
                        Prévia disponível • Libera ao assinar
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                      className="font-bold text-violet-600 dark:text-cyan-300 hover:underline cursor-pointer shrink-0"
                    >
                      Ver todos →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* HORIZONTAL LESSON CARDS CAROUSEL — Every Lesson Clickable Directly */}
            <div
              ref={lessonsSectionRef}
              className={`rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 ${activeMeta.topBorder} p-4 sm:p-5 shadow-md dark:shadow-xl`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2.5">
                  <BookOpen className={`w-5 h-5 ${activeMeta.iconColor}`} />
                  <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                    Aulas do Nível {activeLevelObj.cefr}
                  </h3>
                  {!hasFullAccess && freeCountInLevel > 0 && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-400/35">
                      {freeCountInLevel} GRÁTIS
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 dark:text-indigo-200/90 tabular-nums font-medium">
                    Total: {activeLevelLessons.length} aulas
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                    className="text-xs font-bold text-violet-600 dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    Ver todas →
                  </button>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollCarousel(-1)}
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#212668] hover:bg-violet-600 hover:text-white text-slate-700 dark:text-white flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Rolar aulas para esquerda"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel(1)}
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#212668] hover:bg-violet-600 hover:text-white text-slate-700 dark:text-white flex items-center justify-center transition-colors cursor-pointer"
                      aria-label="Rolar aulas para direita"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                ref={carouselRef}
                className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory"
              >
                {activeLevelLessons.slice(0, 24).map((lesson, idx) => {
                  const isDone = completedLessonIds.has(lesson.id);
                  const isFree = isLessonFreeTrial(lesson);
                  const unlocked = hasFullAccess || isFree;
                  const subjectStrip = getSubjectStripPalette(lesson.theme || lesson.grammarTopic, idx);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => navigate(`/lesson/${lesson.id}`)}
                      className="w-[186px] shrink-0 snap-start rounded-xl overflow-hidden bg-slate-50 dark:bg-white text-left shadow-md hover:shadow-xl hover:-translate-y-1 transition-all group cursor-pointer flex flex-col border border-slate-200 dark:border-white/20"
                    >
                      <div className={`h-1.5 w-full bg-gradient-to-r ${subjectStrip.stripBg}`} />
                      <div className="relative h-[92px] w-full overflow-hidden bg-[#1D215E]">
                        <LessonThumbnailArt
                          index={idx}
                          cefr={lesson.cefr}
                          title={lesson.title}
                          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                            unlocked ? '' : 'opacity-75'
                          }`}
                        />
                        {isFree && !hasFullAccess && (
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[9px] font-extrabold shadow">
                            GRÁTIS
                          </span>
                        )}
                        {!unlocked && (
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-amber-400 text-[#140D33] text-[9px] font-extrabold shadow inline-flex items-center gap-0.5">
                            <Lock className="w-2.5 h-2.5" />
                            ASSINANTE
                          </span>
                        )}
                        {isDone ? (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow border border-white">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        ) : unlocked ? (
                          <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-violet-600 text-white flex items-center justify-center shadow border border-white/80 group-hover:scale-110 transition-transform">
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          </span>
                        ) : (
                          <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-[#140D33]/90 text-amber-300 flex items-center justify-center shadow border border-amber-400/60 group-hover:scale-110 transition-transform">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between bg-white">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-indigo-600">
                              Aula {lesson.lessonNumber}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">{lesson.cefr}</span>
                          </div>
                          <div className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2 mt-0.5 group-hover:text-violet-700 transition-colors">
                            {lesson.title}
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 min-w-0">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${subjectStrip.dotBg}`} />
                          <span className="text-[10px] font-semibold text-slate-600 truncate">
                            {lesson.theme || lesson.grammarTopic}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* View all lessons tile */}
                <button
                  type="button"
                  onClick={() => navigate(`/course/english-master-journey?level=${activeLevelObj.cefr}`)}
                  className="w-[164px] shrink-0 snap-start rounded-xl bg-slate-100 dark:bg-[#20266A] hover:bg-violet-600 border border-slate-200 dark:border-indigo-400/30 p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-violet-600/15 dark:bg-violet-600/30 group-hover:bg-white/20 flex items-center justify-center text-violet-600 dark:text-amber-300 group-hover:text-white">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                  <div className="font-display font-bold text-sm text-slate-900 dark:text-white group-hover:text-white">
                    Ver todas as {activeLevelLessons.length} aulas
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-indigo-300 group-hover:text-violet-100">
                    10 módulos completos
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT STATUS & PRACTICE RAIL (4 cols) */}
          <div className="xl:col-span-4 space-y-5">
            {/* 1. Meu Progresso Geral — Emerald/Cyan Division */}
            <div className="rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 border-t-emerald-500 p-5 shadow-md dark:shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Meu Progresso Geral</h3>
                <button
                  type="button"
                  onClick={() => navigate('/courses')}
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  Cursos →
                </button>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative w-[104px] h-[104px] shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 104 104">
                    <circle
                      cx="52"
                      cy="52"
                      r={ringRadius}
                      fill="none"
                      className="stroke-slate-200 dark:stroke-[#2B317A]"
                      strokeWidth="10"
                    />
                    <circle
                      cx="52"
                      cy="52"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#progressRingGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                    />
                    <defs>
                      <linearGradient id="progressRingGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#10B981" />
                        <stop offset="100%" stopColor="#0EA5E9" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-display font-extrabold text-2xl text-slate-900 dark:text-white tabular-nums">
                      {overallPct}%
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-indigo-100">
                    <GraduationCap className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="text-slate-500 dark:text-indigo-300">Nível atual:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{profile.currentLevel}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-indigo-100">
                    <BookOpen className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                    <span className="text-slate-500 dark:text-indigo-300">Concluídas:</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">{totalCompleted} / 360</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-indigo-100">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />
                    <span className="text-slate-500 dark:text-indigo-300">Estudo:</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">{studyTimeText}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-indigo-100">
                    <Flame className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-slate-500 dark:text-indigo-300">Sequência:</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">{profile.streakDays} dias</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Minhas Conquistas — Amber Division */}
            <div className="rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 border-t-amber-500 p-5 shadow-md dark:shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Minhas Conquistas</h3>
                <button
                  type="button"
                  onClick={() => setShowAllAchievements((v) => !v)}
                  className="text-xs font-semibold text-amber-600 dark:text-amber-300 hover:underline transition-colors cursor-pointer"
                >
                  {showAllAchievements ? 'Compactar' : 'Ver todas >'}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2.5 text-center">
                {topMedals.map((medal) => {
                  const Icon = medal.icon;
                  return (
                    <button
                      key={medal.label}
                      type="button"
                      onClick={() => setShowAllAchievements((v) => !v)}
                      className="flex flex-col items-center cursor-pointer group"
                    >
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${medal.bg} p-[2px] shadow-md group-hover:scale-105 transition-transform ${
                          medal.unlocked ? 'opacity-100' : 'opacity-45 grayscale-[45%]'
                        }`}
                      >
                        <div className="w-full h-full rounded-[14px] bg-black/20 flex items-center justify-center">
                          <Icon className="w-6 h-6 text-white drop-shadow" />
                        </div>
                      </div>
                      <span className="mt-1.5 text-[11px] font-semibold text-slate-700 dark:text-indigo-100 truncate w-full">
                        {medal.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {showAllAchievements && (
                <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-indigo-400/15 space-y-2 max-h-48 overflow-y-auto pr-1">
                  {achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs border ${
                        ach.unlocked
                          ? 'bg-violet-50 dark:bg-violet-600/20 border-violet-300 dark:border-violet-400/40 text-violet-950 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#0F123A] border-slate-200 dark:border-indigo-400/15 text-slate-500 dark:text-indigo-300/75'
                      }`}
                    >
                      <span className="truncate font-medium">{ach.title}</span>
                      <span className="font-mono text-[11px] text-amber-600 dark:text-amber-300 font-bold shrink-0">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Pratique Agora — Violet Division */}
            <div className="rounded-2xl bg-white dark:bg-[#15184B] border border-slate-200 dark:border-indigo-400/20 border-t-4 border-t-violet-500 p-5 shadow-md dark:shadow-xl">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-3.5">Pratique Agora</h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/labs/speaking')}
                  className="rounded-xl p-3.5 text-left bg-gradient-to-br from-emerald-500 to-green-600 hover:brightness-110 transition-all shadow-md shadow-emerald-900/25 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-white">
                    <Mic className="w-5 h-5 shrink-0" />
                    <span className="font-display font-bold text-sm leading-tight">Speaking Lab</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-emerald-50/95">Pratique sua pronúncia</div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/labs/listening')}
                  className="rounded-xl p-3.5 text-left bg-gradient-to-br from-blue-500 to-indigo-600 hover:brightness-110 transition-all shadow-md shadow-blue-900/25 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-white">
                    <Headphones className="w-5 h-5 shrink-0" />
                    <span className="font-display font-bold text-sm leading-tight">Listening</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-blue-50/95">Áudios e gramática</div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/exams')}
                  className="rounded-xl p-3.5 text-left bg-gradient-to-br from-violet-600 to-purple-700 hover:brightness-110 transition-all shadow-md shadow-violet-900/25 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-white">
                    <Gamepad2 className="w-5 h-5 shrink-0" />
                    <span className="font-display font-bold text-sm leading-tight">Quizzes</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-violet-100/95">Teste seu conhecimento</div>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/labs/vocabulary')}
                  className="rounded-xl p-3.5 text-left bg-gradient-to-br from-amber-500 to-orange-600 hover:brightness-110 transition-all shadow-md shadow-orange-900/25 cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-white">
                    <Layers className="w-5 h-5 shrink-0" />
                    <span className="font-display font-bold text-sm leading-tight">Flashcards</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-amber-50/95">Revisão espaçada SRS</div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM 4-TILE GRADIENT STRIP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/exams')}
            className="rounded-2xl px-5 py-4 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 text-left flex items-center gap-3.5 shadow-lg shadow-purple-900/25 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base text-white">Placement Test</div>
              <div className="text-xs text-purple-100 truncate">
                {profile.placementLevel ? `Resultado atual: ${profile.placementLevel}` : 'Descubra seu nível CEFR'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/exams')}
            className="rounded-2xl px-5 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-left flex items-center gap-3.5 shadow-lg shadow-blue-900/25 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <SignalBarsIcon level={5} className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base text-white">Simulados CEFR</div>
              <div className="text-xs text-blue-100 truncate">A1 • A2 • B1 • B2 • C1 • C2</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/certificates')}
            className="rounded-2xl px-5 py-4 bg-gradient-to-r from-orange-500 to-red-600 hover:brightness-110 text-left flex items-center gap-3.5 shadow-lg shadow-orange-900/25 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base text-white">Certificados</div>
              <div className="text-xs text-orange-100 truncate">Emissão Digital Verificável</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="rounded-2xl px-5 py-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-left flex items-center gap-3.5 shadow-lg shadow-emerald-900/25 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base text-white">Especializações</div>
              <div className="text-xs text-emerald-50 truncate">Business • Biblical • Kids</div>
            </div>
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
