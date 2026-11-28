import React, { useMemo, useState } from 'react';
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

export function CoursesCatalog({ slug }: { slug?: string }) {
  const { dashboard, navigate, customLessons, hasFullAccess, startDirectCheckout, checkoutBusy } = useAuth();
  const [search, setSearch] = useState('');

  const completedSet = useMemo(
    () => new Set((dashboard?.lessonProgress || []).filter((p) => p.completed).map((p) => p.lessonId)),
    [dashboard?.lessonProgress]
  );

  // Course Detail View (/course/:slug)
  const selectedCourse = slug ? getCourseBySlug(slug) : undefined;
  const queryLevel =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('level') : null;
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(() => {
    if (selectedCourse && queryLevel) {
      const idx = selectedCourse.levels.findIndex((l) => l.cefr === queryLevel);
      if (idx >= 0) return idx;
    }
    return 0;
  });
  const [openModuleId, setOpenModuleId] = useState<string | null>(null);

  if (selectedCourse) {
    const level = selectedCourse.levels[activeLevelIndex] || selectedCourse.levels[0];
    const passScore = dashboard?.adminSettings.minExamPassScore || 60;

    // Match custom lessons strictly to this course category AND CEFR level (for main_journey)
    const matchingCustom = customLessons.filter((c) => {
      const cat = c.category || (c.courseId === 'business-english' ? 'business' : c.courseId === 'biblical-english' ? 'biblical' : c.courseId === 'kids-english' ? 'kids' : 'main_journey');
      if (selectedCourse.category === 'main_journey') {
        return cat === 'main_journey' && c.cefr === level.cefr;
      }
      return cat === selectedCourse.category || c.courseId === selectedCourse.id;
    });

    const filteredCustom = search.trim()
      ? matchingCustom.filter(
          (l) =>
            l.title.toLowerCase().includes(search.toLowerCase()) ||
            l.grammarTopic.toLowerCase().includes(search.toLowerCase()) ||
            l.theme.toLowerCase().includes(search.toLowerCase())
        )
      : matchingCustom;

    const allLevelLessonIds = [
      ...level.modules.flatMap((m) => m.lessons.map((l) => l.id)),
      ...matchingCustom.map((c) => c.id),
    ];
    const completedInLevel = allLevelLessonIds.filter((id) => completedSet.has(id)).length;
    const pct = Math.round((completedInLevel / Math.max(1, allLevelLessonIds.length)) * 100);

    const filteredModules = level.modules
      .map((mod) => ({
        ...mod,
        lessons: search.trim()
          ? mod.lessons.filter(
              (l) =>
                l.title.toLowerCase().includes(search.toLowerCase()) ||
                l.grammarTopic.toLowerCase().includes(search.toLowerCase()) ||
                l.theme.toLowerCase().includes(search.toLowerCase())
            )
          : mod.lessons,
      }))
      .filter((mod) => mod.lessons.length > 0);

    return (
      <AppLayout title={selectedCourse.title} subtitle={selectedCourse.subtitle}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="inline-flex items-center gap-1.5 text-sm text-indigo-300 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Meus Cursos
            </button>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-indigo-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aula ou gramática..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#131645] border border-indigo-400/25 focus:border-violet-400 focus:outline-none text-xs text-white"
              />
            </div>
          </div>

          {!hasFullAccess && (
            <div className="rounded-2xl bg-gradient-to-r from-[#241566] to-[#17164D] border border-amber-400/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-indigo-100">
                <strong className="text-amber-300">Conta Gratuita (Amostra A1):</strong> as{' '}
                <strong>3 primeiras aulas do Nível A1</strong> estão liberadas para teste. Assine por{' '}
                <strong>R$ 29,90/mês</strong> para desbloquear todas as 450+ aulas e certificados em PDF.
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

          {/* CEFR Level Selector */}
          {selectedCourse.levels.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {selectedCourse.levels.map((lvl, idx) => {
                const active = idx === activeLevelIndex;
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
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                      active
                        ? 'bg-violet-600/25 border-violet-400 text-white shadow-lg shadow-violet-900/40'
                        : 'bg-[#131645] border-indigo-400/20 text-indigo-200 hover:border-indigo-400/45'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-lg">{lvl.cefr}</span>
                      {!hasFullAccess && lvl.cefr !== 'A1' && <Lock className="w-3.5 h-3.5 text-amber-300/80" />}
                    </div>
                    <div className="text-[11px] text-indigo-300 mt-0.5 tabular-nums">
                      {lvl.totalLessons + extraCount} aulas
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Level Summary Banner */}
          <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                {level.cefr} • {level.workloadHours}h • {level.modules.length} módulos •{' '}
                {level.totalLessons + matchingCustom.length} aulas
              </div>
              <h2 className="font-display font-bold text-2xl text-white">{level.title}</h2>
              <p className="text-sm text-indigo-200/80">{level.description}</p>
              <div className="pt-2 flex items-center gap-3">
                <div className="flex-1 max-w-xs h-2.5 rounded-full bg-[#24296E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-indigo-200 tabular-nums">
                  {completedInLevel}/{allLevelLessonIds.length} concluídas ({pct}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {selectedCourse.category === 'main_journey' && (
                <button
                  type="button"
                  onClick={() => navigate(`/exams?level=${level.cefr}`)}
                  className="px-4 py-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Exame Final {level.cefr} (Nota {passScore}% → PDF)</span>
                </button>
              )}
              {selectedCourse.category === 'kids' && (
                <button
                  type="button"
                  onClick={() => navigate('/kids')}
                  className="px-4 py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Smile className="w-4 h-4" />
                  <span>Abrir Estúdio Infantil Seguro</span>
                </button>
              )}
            </div>
          </div>

          {/* Creator-Published Custom Lessons Routed Directly Into This Level & Category */}
          {filteredCustom.length > 0 && (
            <div className="rounded-2xl bg-[#131645] border border-cyan-400/35 p-5">
              <h3 className="font-display font-bold text-base text-cyan-300 flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4" />
                Aulas Publicadas pelo Criador ({selectedCourse.category === 'main_journey' ? `Nível ${level.cefr}` : selectedCourse.title} • {filteredCustom.length})
              </h3>
              <div className="space-y-2.5">
                {filteredCustom.map((cl) => {
                  const done = completedSet.has(cl.id);
                  const isFree = isLessonFreeTrial(cl);
                  const unlocked = hasFullAccess || isFree;
                  return (
                    <div
                      key={cl.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#0D1036] border border-indigo-400/20 px-4 py-3"
                    >
                      <div className="flex items-start gap-3">
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : unlocked ? (
                          <PlayCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                        ) : (
                          <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-white">{cl.title}</span>
                            {isFree && !hasFullAccess && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                                GRÁTIS
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-indigo-300 mt-0.5">
                            {cl.cefr} • Módulo {cl.moduleNumber} • {cl.grammarTopic}
                            {cl.youtubeUrl ? ' • YouTube' : ''}
                            {cl.audioUrl ? ' • Áudio MP3' : ''}
                            {cl.htmlContent ? ' • HTML' : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (unlocked ? navigate(`/lesson/${cl.id}`) : void startDirectCheckout())}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer self-start sm:self-center whitespace-nowrap ${
                          unlocked
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                            : 'bg-amber-400 hover:bg-amber-300 text-[#140D33]'
                        }`}
                      >
                        {unlocked ? (done ? 'Revisar Aula' : 'Estudar Aula') : 'Assinar para Liberar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Modules Accordion */}
          <div className="space-y-3.5">
            {filteredModules.map((mod, idx) => {
              const isOpen = openModuleId ? openModuleId === mod.id : idx === 0;
              const modDone = mod.lessons.filter((l) => completedSet.has(l.id)).length;
              return (
                <div key={mod.id} className="rounded-2xl bg-[#131645] border border-indigo-400/25 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenModuleId(isOpen ? '__none__' : mod.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-indigo-500/10 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-mono text-violet-300 uppercase">
                        Módulo {mod.moduleNumber} • {modDone}/{mod.lessons.length} concluídas
                      </div>
                      <div className="font-display font-bold text-base sm:text-lg text-white mt-0.5">{mod.title}</div>
                      <div className="text-xs text-indigo-300/80 mt-0.5">{mod.description}</div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-indigo-300 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-indigo-400/20 divide-y divide-indigo-400/15">
                      {mod.lessons.map((lesson) => {
                        const done = completedSet.has(lesson.id);
                        const isFree = isLessonFreeTrial(lesson);
                        const unlocked = hasFullAccess || isFree;
                        return (
                          <div
                            key={lesson.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#0D1036]/75 transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              {done ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                              ) : unlocked ? (
                                <PlayCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                              ) : (
                                <Lock className="w-5 h-5 text-amber-300/85 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-white">
                                    Aula {lesson.lessonNumber}: {lesson.title}
                                  </span>
                                  {isFree && !hasFullAccess && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                                      GRÁTIS (AMOSTRA A1)
                                    </span>
                                  )}
                                  {!unlocked && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
                                      ASSINANTE
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-indigo-300/85 mt-0.5">
                                  Gramática: {lesson.grammarTopic} • Vídeo, Reading, Listening, Speaking, Writing & PDF
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => (unlocked ? navigate(`/lesson/${lesson.id}`) : void startDirectCheckout())}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap self-start sm:self-center cursor-pointer ${
                                unlocked
                                  ? 'bg-violet-600/25 hover:bg-violet-600 text-violet-100 hover:text-white border border-violet-400/35'
                                  : 'bg-amber-400 hover:bg-amber-300 text-[#140D33]'
                              }`}
                            >
                              {unlocked ? (done ? 'Revisar Aula' : 'Iniciar Aula') : 'Assinar R$ 29,90'}
                            </button>
                          </div>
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
      subtitle="Jornada completa do A1 ao C2 + Especializações — 3 primeiras aulas do A1 gratuitas para teste"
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

            return (
              <div
                key={course.id}
                className="rounded-3xl bg-[#131645] border border-indigo-400/25 hover:border-violet-400/55 p-6 flex flex-col justify-between transition-colors shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-400/35 flex items-center justify-center text-cyan-300">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs text-indigo-300 tabular-nums">
                      {course.totalLessons + courseCustom.length} aulas
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xl text-white mt-4">{course.title}</h2>
                  <p className="text-xs font-medium text-amber-300 mt-1">{course.subtitle}</p>
                  <p className="text-sm text-indigo-200/80 mt-3 leading-relaxed">{course.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-indigo-400/20 space-y-3">
                  <div className="flex items-center justify-between text-xs text-indigo-300">
                    <span>Progresso geral</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {doneCount}/{courseLessonIds.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#24296E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3">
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
                        className="text-xs text-indigo-300 hover:text-white cursor-pointer"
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
