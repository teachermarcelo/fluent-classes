import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Lock,
  PlayCircle,
  Search,
  Smile,
  Sparkles,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { COURSE_CATALOG, getCourseBySlug } from '../data/curriculum/lessonEngine';

export function CoursesCatalog({ slug }: { slug?: string }) {
  const { dashboard, navigate, customLessons } = useAuth();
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
    const unlockedLevels = dashboard?.profile.unlockedLevels || ['A1'];
    const isAdmin = dashboard?.profile.role === 'admin';
    const isLevelUnlocked =
      selectedCourse.category !== 'main_journey' ||
      unlockedLevels.includes(level.cefr as any) ||
      isAdmin;

    const allLevelLessonIds = level.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const completedInLevel = allLevelLessonIds.filter((id) => completedSet.has(id)).length;
    const pct = Math.round((completedInLevel / Math.max(1, allLevelLessonIds.length)) * 100);

    const matchingCustom = customLessons.filter(
      (c) => c.courseId === selectedCourse.id || c.cefr === level.cefr
    );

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
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Meus Cursos
            </button>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aula ou gramática..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#0D1429] border border-slate-800 focus:border-violet-500 focus:outline-none text-xs text-white"
              />
            </div>
          </div>

          {/* CEFR Level Selector (for English Master Journey) */}
          {selectedCourse.levels.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {selectedCourse.levels.map((lvl, idx) => {
                const active = idx === activeLevelIndex;
                const unlocked = unlockedLevels.includes(lvl.cefr as any) || isAdmin;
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
                        ? 'bg-violet-600/20 border-violet-500 text-white'
                        : 'bg-[#0D1429] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-lg">{lvl.cefr}</span>
                      {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">60 aulas</div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Level Summary Banner */}
          <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="font-mono text-xs uppercase tracking-wider text-cyan-400">
                {level.cefr} • {level.workloadHours}h • {level.modules.length} módulos • {level.totalLessons} aulas
              </div>
              <h2 className="font-display font-bold text-2xl text-white">{level.title}</h2>
              <p className="text-sm text-slate-400">{level.description}</p>
              <div className="pt-2 flex items-center gap-3">
                <div className="flex-1 max-w-xs h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-slate-300 tabular-nums">
                  {completedInLevel}/{allLevelLessonIds.length} concluídas ({pct}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {selectedCourse.category === 'main_journey' && (
                <button
                  type="button"
                  onClick={() => navigate(`/exams?level=${level.cefr}`)}
                  className="px-4 py-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Exame Final {level.cefr} (40 questões)</span>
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

          {!isLevelUnlocked && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                Nível {level.cefr} bloqueado na progressão acadêmica padrão. Conclua o exame anterior com 80%+ ou
                realize o Teste de Nivelamento para acompanhar seu avanço.
              </span>
              <button
                type="button"
                onClick={() => navigate('/exams')}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-semibold shrink-0 cursor-pointer"
              >
                Ir para Avaliações
              </button>
            </div>
          )}

          {/* Modules Accordion */}
          <div className="space-y-3.5">
            {filteredModules.map((mod, idx) => {
              const isOpen = openModuleId ? openModuleId === mod.id : idx === 0;
              const modDone = mod.lessons.filter((l) => completedSet.has(l.id)).length;
              return (
                <div key={mod.id} className="rounded-2xl bg-[#0D1429] border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenModuleId(isOpen ? '__none__' : mod.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-mono text-violet-300 uppercase">
                        Módulo {mod.moduleNumber} • {modDone}/{mod.lessons.length} concluídas
                      </div>
                      <div className="font-display font-bold text-base sm:text-lg text-white mt-0.5">{mod.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{mod.description}</div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-800/80 divide-y divide-slate-800/60">
                      {mod.lessons.map((lesson) => {
                        const done = completedSet.has(lesson.id);
                        return (
                          <div
                            key={lesson.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#080E1F]/70 transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              {done ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <PlayCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="text-sm font-semibold text-white">
                                  Aula {lesson.lessonNumber}: {lesson.title}
                                </div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                  Gramática: {lesson.grammarTopic} • 15 etapas interativas
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate(`/lesson/${lesson.id}`)}
                              className="px-4 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600 text-violet-200 hover:text-white border border-violet-500/30 text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-center cursor-pointer"
                            >
                              {done ? 'Revisar Aula' : 'Iniciar Aula'}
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

          {/* Admin-Published Custom Lessons for this Course */}
          {matchingCustom.length > 0 && (
            <div className="rounded-2xl bg-[#0D1429] border border-cyan-500/30 p-5">
              <h3 className="font-display font-bold text-base text-cyan-300 flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4" />
                Aulas Extras Publicadas pela Coordenação
              </h3>
              <div className="space-y-2.5">
                {matchingCustom.map((cl) => (
                  <div
                    key={cl.id}
                    className="flex items-center justify-between rounded-xl bg-[#070B19] border border-slate-800 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{cl.title}</div>
                      <div className="text-xs text-slate-400">
                        {cl.cefr} • {cl.grammarTopic}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/lesson/${cl.id}`)}
                      className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Estudar Aula
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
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
      subtitle="450 aulas estruturadas incluídas na assinatura única FLUENT IMMERSION MEMBERSHIP"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {COURSE_CATALOG.map((course) => {
            const Icon = iconByCategory[course.category];
            const courseLessonIds = course.levels.flatMap((lv) => lv.modules.flatMap((m) => m.lessons.map((l) => l.id)));
            const doneCount = courseLessonIds.filter((id) => completedSet.has(id)).length;
            const pct = Math.round((doneCount / Math.max(1, courseLessonIds.length)) * 100);

            return (
              <div
                key={course.id}
                className="rounded-3xl bg-[#0D1429] border border-slate-800 hover:border-violet-500/45 p-6 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-violet-600/15 border border-violet-500/30 flex items-center justify-center text-cyan-400">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">{course.totalLessons} aulas</span>
                  </div>
                  <h2 className="font-display font-bold text-xl text-white mt-4">{course.title}</h2>
                  <p className="text-xs font-medium text-violet-300 mt-1">{course.subtitle}</p>
                  <p className="text-sm text-slate-400 mt-3 leading-relaxed">{course.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Progresso geral</span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {doneCount}/{courseLessonIds.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(course.category === 'kids' ? '/kids' : `/course/${course.slug}`)
                      }
                      className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{course.category === 'kids' ? 'Abrir Kids English' : 'Explorar Módulos'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {course.category === 'kids' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/course/${course.slug}`)}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Ver lista de 30 aulas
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
