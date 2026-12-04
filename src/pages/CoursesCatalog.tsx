import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  GraduationCap,
  Lock,
  PlayCircle,
  Search,
  Smile,
  Sparkles,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { COURSE_CATALOG, getCourseBySlug, isLessonFreeTrial } from '../data/curriculum/lessonEngine';
import { setSavedLastRoute } from '../lib/api';
import {
  applyModuleOrder,
  getSubjectStripPalette,
  sortLessonsFreeFirst,
} from '../utils/courseOrdering';

const LEVEL_COLORS: Record<
  string,
  {
    activeTab: string;
    topBorder: string;
    accentText: string;
    barGrad: string;
  }
> = {
  A1: {
    activeTab: 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-600/25',
    topBorder: 'border-t-emerald-500',
    accentText: 'text-emerald-600 dark:text-emerald-300',
    barGrad: 'from-emerald-500 to-green-500',
  },
  A2: {
    activeTab: 'bg-cyan-600 border-cyan-400 text-white shadow-lg shadow-cyan-600/25',
    topBorder: 'border-t-cyan-500',
    accentText: 'text-cyan-600 dark:text-cyan-300',
    barGrad: 'from-cyan-500 to-sky-500',
  },
  B1: {
    activeTab: 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/25',
    topBorder: 'border-t-blue-500',
    accentText: 'text-blue-600 dark:text-blue-300',
    barGrad: 'from-blue-500 to-indigo-500',
  },
  B2: {
    activeTab: 'bg-violet-600 border-violet-400 text-white shadow-lg shadow-violet-600/25',
    topBorder: 'border-t-violet-500',
    accentText: 'text-violet-600 dark:text-violet-300',
    barGrad: 'from-violet-500 to-purple-500',
  },
  C1: {
    activeTab: 'bg-fuchsia-600 border-fuchsia-400 text-white shadow-lg shadow-fuchsia-600/25',
    topBorder: 'border-t-fuchsia-500',
    accentText: 'text-fuchsia-600 dark:text-fuchsia-300',
    barGrad: 'from-fuchsia-500 to-purple-500',
  },
  C2: {
    activeTab: 'bg-rose-600 border-rose-400 text-white shadow-lg shadow-rose-600/25',
    topBorder: 'border-t-rose-500',
    accentText: 'text-rose-600 dark:text-rose-300',
    barGrad: 'from-rose-500 to-red-500',
  },
};

const COURSE_TOP_BORDERS: Record<string, string> = {
  main_journey: 'border-t-violet-500',
  business: 'border-t-sky-500',
  biblical: 'border-t-amber-500',
  kids: 'border-t-emerald-500',
};

export function CoursesCatalog({ slug }: { slug?: string }) {
  const {
    dashboard,
    route,
    navigate,
    goBack,
    customLessons,
    moduleOrders,
    hasFullAccess,
    startDirectCheckout,
    checkoutBusy,
  } = useAuth();
  const [search, setSearch] = useState('');

  const completedSet = useMemo(
    () => new Set((dashboard?.lessonProgress || []).filter((p) => p.completed).map((p) => p.lessonId)),
    [dashboard?.lessonProgress]
  );

  // Course Detail View (/course/:slug)
  const selectedCourse = slug ? getCourseBySlug(slug) : undefined;
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(0);
  const [openModuleId, setOpenModuleId] = useState<string | null>(null);

  // Keep active level & open module synced with ?level=...&module=... query parameters whenever route changes
  useEffect(() => {
    if (!selectedCourse) return;
    const queryString = route.includes('?') ? route.split('?')[1] : window.location.search.replace(/^\?/, '');
    const params = new URLSearchParams(queryString);
    const queryLevel = params.get('level');
    const queryModule = params.get('module');

    if (queryLevel) {
      const idx = selectedCourse.levels.findIndex((l) => l.cefr.toUpperCase() === queryLevel.toUpperCase());
      if (idx >= 0) {
        setActiveLevelIndex(idx);
        setOpenModuleId(queryModule || null);
        return;
      }
    }
    setActiveLevelIndex(0);
    setOpenModuleId(queryModule || null);
  }, [route, selectedCourse]);

  const syncCourseQueryParams = (levelCefr: string, modId: string | null) => {
    if (!selectedCourse) return;
    const params = new URLSearchParams();
    params.set('level', levelCefr);
    if (modId) params.set('module', modId);
    const nextUrl = `/course/${selectedCourse.slug}?${params.toString()}`;
    try {
      window.history.replaceState(window.history.state || {}, '', nextUrl);
      setSavedLastRoute(nextUrl);
    } catch {
      // ignore history errors
    }
  };

  if (selectedCourse) {
    const level = selectedCourse.levels[activeLevelIndex] || selectedCourse.levels[0];
    const lvlColor = LEVEL_COLORS[level.cefr] || LEVEL_COLORS.B2;
    const passScore = dashboard?.adminSettings.minExamPassScore || 60;

    // Apply exact sequence + Admin custom order for modules
    const orderedModules = applyModuleOrder(level.modules, moduleOrders, level.id);

    // Match custom lessons strictly to this course category AND CEFR level (for main_journey)
    const matchingCustom = customLessons.filter((c) => {
      const cat =
        c.category ||
        (c.courseId === 'business-english'
          ? 'business'
          : c.courseId === 'biblical-english'
            ? 'biblical'
            : c.courseId === 'kids-english'
              ? 'kids'
              : 'main_journey');
      if (selectedCourse.category === 'main_journey') {
        return cat === 'main_journey' && c.cefr === level.cefr;
      }
      return cat === selectedCourse.category || c.courseId === selectedCourse.id;
    });

    const sortedMatchingCustom = sortLessonsFreeFirst(matchingCustom, isLessonFreeTrial);

    const filteredCustom = search.trim()
      ? sortedMatchingCustom.filter(
          (l) =>
            l.title.toLowerCase().includes(search.toLowerCase()) ||
            l.grammarTopic.toLowerCase().includes(search.toLowerCase()) ||
            l.theme.toLowerCase().includes(search.toLowerCase())
        )
      : sortedMatchingCustom;

    // Free lessons in exact sequence (always pinned first at the top for immediate student access)
    const orderedBuiltinLessons = orderedModules.flatMap((m) => m.lessons);
    const allOrderedLevelLessons = [...sortedMatchingCustom.filter(isLessonFreeTrial), ...orderedBuiltinLessons];
    const freeTopLessons = Array.from(
      new Map(
        allOrderedLevelLessons
          .filter((l) => isLessonFreeTrial(l))
          .filter((l) =>
            !search.trim()
              ? true
              : l.title.toLowerCase().includes(search.toLowerCase()) ||
                l.grammarTopic.toLowerCase().includes(search.toLowerCase()) ||
                l.theme.toLowerCase().includes(search.toLowerCase())
          )
          .map((l) => [l.id, l])
      ).values()
    );

    const allLevelLessonIds = [
      ...orderedModules.flatMap((m) => m.lessons.map((l) => l.id)),
      ...matchingCustom.map((c) => c.id),
    ];
    const completedInLevel = allLevelLessonIds.filter((id) => completedSet.has(id)).length;
    const pct = Math.round((completedInLevel / Math.max(1, allLevelLessonIds.length)) * 100);

    const filteredModules = orderedModules
      .map((mod) => ({
        ...mod,
        lessons: sortLessonsFreeFirst(
          search.trim()
            ? mod.lessons.filter(
                (l) =>
                  l.title.toLowerCase().includes(search.toLowerCase()) ||
                  l.grammarTopic.toLowerCase().includes(search.toLowerCase()) ||
                  l.theme.toLowerCase().includes(search.toLowerCase())
              )
            : mod.lessons,
          isLessonFreeTrial
        ),
      }))
      .filter((mod) => mod.lessons.length > 0);

    return (
      <AppLayout title={selectedCourse.title} subtitle={selectedCourse.subtitle}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goBack('/courses')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-indigo-300 hover:text-violet-700 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 dark:text-indigo-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aula ou gramática..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#131645] border border-slate-300 dark:border-indigo-400/25 focus:border-violet-500 dark:focus:border-violet-400 focus:outline-none text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-indigo-300/60"
              />
            </div>
          </div>

          {!hasFullAccess && (
            <div className="rounded-2xl bg-gradient-to-r from-[#241566] to-[#17164D] border border-amber-400/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
              <div className="text-xs sm:text-sm text-indigo-100">
                <strong className="text-amber-300">Conta Gratuita (Amostra A1):</strong> as{' '}
                <strong>3 primeiras aulas do Nível A1</strong> abrem imediatamente grátis. Clique em qualquer aula dos
                outros níveis para ver o resumo e liberar tudo assinando por <strong>R$ 29,90/mês</strong>.
              </div>
              <button
                type="button"
                disabled={checkoutBusy}
                onClick={() => void startDirectCheckout()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] font-display font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{checkoutBusy ? 'Abrindo Checkout...' : 'Assinar R$ 29,90/mês →'}</span>
              </button>
            </div>
          )}

          {/* CEFR Level Selector — Distinct Color per Level */}
          {selectedCourse.levels.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {selectedCourse.levels.map((lvl, idx) => {
                const active = idx === activeLevelIndex;
                const color = LEVEL_COLORS[lvl.cefr] || LEVEL_COLORS.B2;
                const extraCount = customLessons.filter(
                  (c) => (c.category || 'main_journey') === 'main_journey' && c.cefr === lvl.cefr
                ).length;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      setActiveLevelIndex(idx);
                      setOpenModuleId(null);
                      syncCourseQueryParams(lvl.cefr, null);
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                      active
                        ? color.activeTab
                        : 'bg-white dark:bg-[#131645] border-slate-200 dark:border-indigo-400/20 text-slate-800 dark:text-indigo-200 hover:border-violet-400 dark:hover:border-indigo-400/50 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-lg">{lvl.cefr}</span>
                      {!hasFullAccess && lvl.cefr !== 'A1' ? (
                        <Lock className={`w-3.5 h-3.5 ${active ? 'text-white/90' : 'text-amber-500 dark:text-amber-300/80'}`} />
                      ) : !hasFullAccess && lvl.cefr === 'A1' ? (
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                            active
                              ? 'bg-white/25 text-white'
                              : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          GRÁTIS
                        </span>
                      ) : null}
                    </div>
                    <div className={`text-[11px] mt-0.5 tabular-nums ${active ? 'text-white/90' : 'text-slate-500 dark:text-indigo-300'}`}>
                      {lvl.totalLessons + extraCount} aulas
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Level Summary Banner */}
          <div
            className={`rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 ${lvlColor.topBorder} p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md dark:shadow-xl`}
          >
            <div className="space-y-2 max-w-2xl">
              <div className={`font-mono text-xs font-bold uppercase tracking-wider ${lvlColor.accentText}`}>
                {level.cefr} • {level.workloadHours}h • {level.modules.length} módulos •{' '}
                {level.totalLessons + matchingCustom.length} aulas
              </div>
              <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">{level.title}</h2>
              <p className="text-sm text-slate-600 dark:text-indigo-200/80">{level.description}</p>
              <div className="pt-2 flex items-center gap-3">
                <div className="flex-1 max-w-xs h-2.5 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${lvlColor.barGrad}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-slate-600 dark:text-indigo-200 tabular-nums">
                  {completedInLevel}/{allLevelLessonIds.length} concluídas ({pct}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {selectedCourse.category === 'main_journey' && (
                <button
                  type="button"
                  onClick={() => navigate(`/exams?level=${level.cefr}`)}
                  className="px-4 py-3 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 border border-cyan-300 dark:border-cyan-400/40 text-cyan-800 dark:text-cyan-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Exame Final {level.cefr} (Nota {passScore}% → PDF)</span>
                </button>
              )}
              {selectedCourse.category === 'kids' && (
                <button
                  type="button"
                  onClick={() => navigate('/kids')}
                  className="px-4 py-3 rounded-xl bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-400/40 text-amber-900 dark:text-amber-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Smile className="w-4 h-4" />
                  <span>Abrir Estúdio Infantil Seguro</span>
                </button>
              )}
            </div>
          </div>

          {/* FREE LESSONS PINNED FIRST AT THE TOP */}
          {freeTopLessons.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#131645] border-2 border-emerald-400/50 dark:border-emerald-400/40 overflow-hidden shadow-md dark:shadow-xl">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500" />
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-extrabold text-base text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>Aulas Gratuitas — Comece Aqui no Topo ({freeTopLessons.length})</span>
                  </h3>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-400/40">
                    ACESSO IMEDIATO GRÁTIS
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {freeTopLessons.map((fl, fIdx) => {
                    const done = completedSet.has(fl.id);
                    const strip = getSubjectStripPalette(fl.theme || fl.grammarTopic, fIdx);
                    return (
                      <button
                        key={`free-top-${fl.id}`}
                        type="button"
                        onClick={() => navigate(`/lesson/${fl.id}`)}
                        className="rounded-xl bg-slate-50 dark:bg-[#0D1036] border border-slate-200 dark:border-indigo-400/25 hover:border-emerald-400 overflow-hidden text-left transition-all hover:-translate-y-0.5 cursor-pointer group flex flex-col justify-between"
                      >
                        <div className={`h-1.5 w-full bg-gradient-to-r ${strip.stripBg}`} />
                        <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                {fl.cefr} • Aula {fl.lessonNumber}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold truncate max-w-[130px] ${strip.badgeBg}`}>
                                {fl.theme}
                              </span>
                            </div>
                            <div className="font-display font-bold text-sm text-slate-900 dark:text-white mt-1.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                              {fl.title}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-indigo-400/15 text-xs font-bold">
                            <span className="text-slate-500 dark:text-indigo-300 truncate">{fl.grammarTopic}</span>
                            <span className="text-emerald-600 dark:text-emerald-300 shrink-0">
                              {done ? 'Revisar ✓' : 'Assistir →'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Creator-Published Custom Lessons Routed Directly Into This Level & Category */}
          {filteredCustom.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#131645] border border-cyan-300 dark:border-cyan-400/35 border-t-4 border-t-cyan-500 p-5 shadow-md">
              <h3 className="font-display font-bold text-base text-cyan-700 dark:text-cyan-300 flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4" />
                Aulas Publicadas pelo Criador (
                {selectedCourse.category === 'main_journey' ? `Nível ${level.cefr}` : selectedCourse.title} •{' '}
                {filteredCustom.length})
              </h3>
              <div className="space-y-2.5">
                {filteredCustom.map((cl, cIdx) => {
                  const done = completedSet.has(cl.id);
                  const isFree = isLessonFreeTrial(cl);
                  const unlocked = hasFullAccess || isFree;
                  const strip = getSubjectStripPalette(cl.theme || cl.grammarTopic, cIdx);
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => navigate(`/lesson/${cl.id}`)}
                      className={`w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0D1036] hover:bg-cyan-50 dark:hover:bg-cyan-500/15 border border-slate-200 dark:border-indigo-400/20 border-l-4 ${strip.cardBorder} hover:border-cyan-400 px-4 py-3 transition-all cursor-pointer group`}
                    >
                      <div className="flex items-start gap-3">
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : unlocked ? (
                          <PlayCircle className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                        ) : (
                          <Lock className="w-5 h-5 text-amber-500 dark:text-amber-300 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-200">
                              {cl.title}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${strip.badgeBg}`}>
                              {cl.theme}
                            </span>
                            {isFree && !hasFullAccess && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-400/35">
                                GRÁTIS
                              </span>
                            )}
                            {!unlocked && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/30">
                                ASSINANTE
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-indigo-300 mt-0.5">
                            {cl.cefr} • Módulo {cl.moduleNumber} • {cl.grammarTopic}
                            {cl.youtubeUrl ? ' • YouTube' : ''}
                            {cl.audioUrl ? ' • Áudio MP3' : ''}
                            {cl.htmlContent ? ' • HTML Interativo' : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold self-start sm:self-center whitespace-nowrap ${
                          unlocked
                            ? 'bg-cyan-600 text-white'
                            : 'bg-amber-400 text-[#140D33]'
                        }`}
                      >
                        {unlocked ? (done ? 'Revisar Aula' : 'Estudar Aula →') : 'Ver Prévia / Assinar'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Modules Accordion — Exact Sequence (or Admin Custom Order) with Colorful Subject Strips */}
          <div className="space-y-3.5">
            {filteredModules.map((mod, idx) => {
              const isOpen = openModuleId ? openModuleId === mod.id : idx === 0;
              const modDone = mod.lessons.filter((l) => completedSet.has(l.id)).length;
              const modStrip = getSubjectStripPalette(mod.theme || mod.title, idx);
              return (
                <div
                  key={mod.id}
                  className="rounded-2xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 overflow-hidden shadow-sm dark:shadow-lg"
                >
                  {/* Distinct Colored Subject Strip per Module */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${modStrip.stripBg}`} />
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = isOpen ? '__none__' : mod.id;
                      setOpenModuleId(nextOpen);
                      syncCourseQueryParams(level.cefr, nextOpen);
                    }}
                    className={`w-full px-5 py-4 flex items-center justify-between gap-4 text-left ${modStrip.headerBg} hover:brightness-98 transition-colors cursor-pointer`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-mono font-bold uppercase ${modStrip.textAccent}`}>
                          Módulo {mod.moduleNumber} • {modDone}/{mod.lessons.length} concluídas
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${modStrip.badgeBg}`}>
                          {mod.theme}
                        </span>
                      </div>
                      <div className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white mt-0.5">
                        {mod.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-indigo-300/80 mt-0.5">{mod.description}</div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 dark:text-indigo-300 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200 dark:border-indigo-400/20 divide-y divide-slate-100 dark:divide-indigo-400/15">
                      {mod.lessons.map((lesson, lIdx) => {
                        const done = completedSet.has(lesson.id);
                        const isFree = isLessonFreeTrial(lesson);
                        const unlocked = hasFullAccess || isFree;
                        const lessonStrip = getSubjectStripPalette(lesson.theme || lesson.grammarTopic, lIdx);
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => navigate(`/lesson/${lesson.id}`)}
                            className={`w-full text-left px-5 py-3.5 border-l-4 ${lessonStrip.cardBorder} flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-violet-50/70 dark:hover:bg-[#0D1036]/80 transition-colors cursor-pointer group`}
                          >
                            <div className="flex items-start gap-3">
                              {done ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                              ) : unlocked ? (
                                <PlayCircle className="w-5 h-5 text-violet-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                              ) : (
                                <Lock className="w-5 h-5 text-amber-500 dark:text-amber-300/85 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-cyan-200">
                                    Aula {lesson.lessonNumber}: {lesson.title}
                                  </span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${lessonStrip.badgeBg}`}>
                                    {lesson.theme}
                                  </span>
                                  {isFree && !hasFullAccess && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-400/35">
                                      GRÁTIS (AMOSTRA A1)
                                    </span>
                                  )}
                                  {!unlocked && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-400/30">
                                      ASSINANTE
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-indigo-300/85 mt-0.5">
                                  Gramática: {lesson.grammarTopic} • Vídeo, Reading, Listening, Speaking, Writing & PDF
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap self-start sm:self-center ${
                                unlocked
                                  ? 'bg-violet-600 group-hover:bg-violet-500 text-white'
                                  : 'bg-amber-400 group-hover:bg-amber-300 text-[#140D33]'
                              }`}
                            >
                              {unlocked ? (done ? 'Revisar Aula' : 'Iniciar Aula →') : 'Ver Prévia / Assinar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </AppLayout>
    );
  }

  // Main Courses Catalog (/courses)
  const iconByCategory = {
    main_journey: GraduationCap,
    business: Briefcase,
    biblical: BookOpen,
    kids: Smile,
  };

  return (
    <AppLayout
      title="Meus Cursos"
      subtitle="Jornada completa do A1 ao C2 + Especializações — clique em qualquer curso ou nível para ir direto às aulas"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {COURSE_CATALOG.map((course) => {
            const Icon = iconByCategory[course.category];
            const courseCustom = customLessons.filter(
              (c) => (c.category || 'main_journey') === course.category || c.courseId === course.id
            );
            const courseLessonIds = [
              ...course.levels.flatMap((lv) => lv.modules.flatMap((m) => m.lessons.map((l) => l.id))),
              ...courseCustom.map((c) => c.id),
            ];
            const doneCount = courseLessonIds.filter((id) => completedSet.has(id)).length;
            const pct = Math.round((doneCount / Math.max(1, courseLessonIds.length)) * 100);
            const topBorder = COURSE_TOP_BORDERS[course.category] || 'border-t-violet-500';

            return (
              <div
                key={course.id}
                onClick={() => navigate(course.category === 'kids' ? '/kids' : `/course/${course.slug}`)}
                className={`rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 ${topBorder} hover:border-violet-400 dark:hover:border-violet-400/60 p-6 flex flex-col justify-between transition-all shadow-md dark:shadow-xl hover:-translate-y-0.5 cursor-pointer`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-600/20 border border-violet-200 dark:border-violet-400/35 flex items-center justify-center text-violet-700 dark:text-cyan-300">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-600 dark:text-indigo-300 tabular-nums">
                      {course.totalLessons + courseCustom.length} aulas
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white mt-4">{course.title}</h2>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-300 mt-1">{course.subtitle}</p>
                  <p className="text-sm text-slate-600 dark:text-indigo-200/80 mt-3 leading-relaxed">
                    {course.description}
                  </p>

                  {/* Quick CEFR Jump Buttons inside Main Journey card */}
                  {course.category === 'main_journey' && (
                    <div className="mt-4 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {course.levels.map((lv) => (
                        <button
                          key={lv.id}
                          type="button"
                          onClick={() => navigate(`/course/${course.slug}?level=${lv.cefr}`)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1C2160] hover:bg-violet-600 hover:text-white text-slate-700 dark:text-indigo-100 text-xs font-bold border border-slate-200 dark:border-indigo-400/25 transition-colors cursor-pointer"
                        >
                          {lv.cefr}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-indigo-400/20 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-indigo-300">
                    <span>Progresso geral</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-cyan-300 tabular-nums">
                      {doneCount}/{courseLessonIds.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(course.category === 'kids' ? '/kids' : `/course/${course.slug}`)
                      }
                      className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{course.category === 'kids' ? 'Abrir Kids English' : 'Explorar Módulos'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {course.category === 'kids' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/course/${course.slug}`)}
                        className="text-xs font-semibold text-violet-600 dark:text-indigo-300 hover:underline cursor-pointer"
                      >
                        Ver lista de aulas
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
