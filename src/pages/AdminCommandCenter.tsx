import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CEFRLevel } from '../types/lms';

type AdminTab = 'overview' | 'students' | 'content' | 'payments' | 'settings';

export function AdminCommandCenter() {
  const { profile, refreshCustomLessons, refreshDashboard } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [customLessons, setCustomLessons] = useState<any[]>([]);
  const [payments, setPayments] = useState<{ subscriptions: any[]; transactions: any[] }>({
    subscriptions: [],
    transactions: [],
  });
  const [mpAdminStatus, setMpAdminStatus] = useState<any>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [settingsForm, setSettingsForm] = useState({
    minExamPassScore: 80,
    aiDailyLimit: 30,
    subscriptionGraceDays: 3,
    placementUnlocksLevel: false,
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  // New Lesson Editor state
  const [newLesson, setNewLesson] = useState({
    courseId: 'english-master-journey',
    cefr: 'A1',
    title: '',
    theme: '',
    grammarTopic: '',
    grammarFormula: '',
    grammarNotePt: '',
    readingText: '',
  });

  const loadAll = async () => {
    try {
      const [ov, st, cl, py, mp] = await Promise.all([
        apiRequest<any>('/api/admin/overview'),
        apiRequest<{ students: any[] }>(`/api/admin/students?q=${encodeURIComponent(studentQuery)}`),
        apiRequest<{ lessons: any[] }>('/api/admin/custom-lessons'),
        apiRequest<{ subscriptions: any[]; transactions: any[] }>('/api/admin/payments'),
        apiRequest<any>('/api/admin/mercadopago/status').catch(() => null),
      ]);
      setOverview(ov);
      setStudents(st.students || []);
      setCustomLessons(cl.lessons || []);
      setPayments(py);
      setMpAdminStatus(mp);
      if (ov.settings) {
        setSettingsForm({
          minExamPassScore: ov.settings.minExamPassScore,
          aiDailyLimit: ov.settings.aiDailyLimit,
          subscriptionGraceDays: ov.settings.subscriptionGraceDays,
          placementUnlocksLevel: ov.settings.placementUnlocksLevel,
        });
      }
    } catch {
      // ignore if non-admin
    }
  };

  useEffect(() => {
    if (profile?.role === 'admin') {
      loadAll();
    }
  }, [profile?.role]);

  if (profile?.role !== 'admin') {
    return (
      <AppLayout title="Acesso Restrito">
        <div className="rounded-3xl bg-rose-500/10 border border-rose-500/35 p-8 text-center max-w-xl mx-auto space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="font-display font-bold text-xl text-white">Área Exclusiva da Administração</h2>
          <p className="text-sm text-rose-200">
            Sua conta atual não possui permissões administrativas para acessar o Admin Command Center.
          </p>
        </div>
      </AppLayout>
    );
  }

  const handleToggleStudentStatus = async (studentId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await apiRequest(`/api/admin/students/${studentId}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    setFeedback(`Status do estudante atualizado para ${nextStatus}.`);
    await loadAll();
  };

  const handleUnlockAllLevels = async (studentId: string) => {
    const allLevels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    await apiRequest(`/api/admin/students/${studentId}`, {
      method: 'PATCH',
      body: { unlockedLevels: allLevels },
    });
    setFeedback('Todos os níveis A1–C2 liberados para o estudante.');
    await loadAll();
  };

  const handleCreateCustomLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/custom-lessons', {
      method: 'POST',
      body: newLesson,
    });
    setNewLesson({
      courseId: 'english-master-journey',
      cefr: 'A1',
      title: '',
      theme: '',
      grammarTopic: '',
      grammarFormula: '',
      grammarNotePt: '',
      readingText: '',
    });
    setFeedback('Nova aula publicada no catálogo ao vivo!');
    await Promise.all([loadAll(), refreshCustomLessons()]);
  };

  const handleToggleLessonPublish = async (lesson: any) => {
    await apiRequest(`/api/admin/custom-lessons/${lesson.id}`, {
      method: 'PUT',
      body: { isPublished: !lesson.isPublished },
    });
    await Promise.all([loadAll(), refreshCustomLessons()]);
  };

  const handleDeleteLesson = async (id: string) => {
    await apiRequest(`/api/admin/custom-lessons/${id}`, { method: 'DELETE' });
    await Promise.all([loadAll(), refreshCustomLessons()]);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings', {
      method: 'PATCH',
      body: settingsForm,
    });
    setFeedback('Configurações pedagógicas e operacionais atualizadas com sucesso!');
    await Promise.all([loadAll(), refreshDashboard()]);
  };

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => null);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreateMpPlan = async () => {
    setMpBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ ok: boolean; planId: string }>('/api/admin/mercadopago/create-plan', {
        method: 'POST',
      });
      setFeedback(`Plano mensal R$ 29,90 criado e vinculado no Mercado Pago (ID: ${res.planId}).`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao criar plano no Mercado Pago.');
    } finally {
      setMpBusy(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard & Analytics', icon: BarChart3 },
    { id: 'students', label: 'Estudantes', icon: Users },
    { id: 'content', label: 'Cursos & Aulas', icon: BookOpen },
    { id: 'payments', label: 'Pagamentos', icon: CreditCard },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <AppLayout
      title="Admin Command Center"
      subtitle="Gestão de alunos, catálogo pedagógico, assinaturas Mercado Pago, analytics e políticas globais"
    >
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#0D1429] border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-4 py-3 text-xs text-cyan-200">
            {feedback}
          </div>
        )}

        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total de Estudantes', value: overview.kpis.totalStudents, sub: `+${overview.kpis.newSignups7d} nos últimos 7d` },
                { label: 'Assinaturas Ativas', value: overview.kpis.activeSubs, sub: `${overview.kpis.cancelledSubs} canceladas` },
                { label: 'Receita Recorrente (MRR)', value: `R$ ${overview.kpis.mrr.toFixed(2).replace('.', ',')}`, sub: `${overview.kpis.confirmedPayments} pag. confirmados` },
                { label: 'Média nos Exames', value: `${overview.kpis.averageExamScore}%`, sub: `${overview.kpis.totalCertificates} certificados emitidos` },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl bg-[#0D1429] border border-slate-800 p-5">
                  <div className="text-xs text-slate-400">{k.label}</div>
                  <div className="font-display font-extrabold text-2xl text-white mt-2 tabular-nums">{k.value}</div>
                  <div className="text-xs text-cyan-300 mt-1">{k.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">Distribuição de Estudantes por Nível CEFR</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.levelDistribution || []}>
                      <XAxis dataKey="level" stroke="#64748B" fontSize={12} />
                      <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0B1226', border: '1px solid #334155', borderRadius: '12px' }}
                      />
                      <Bar dataKey="count" fill="#22D3EE" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">Estudantes Mais Engajados</h3>
                <div className="space-y-2.5">
                  {(overview.topStudents || []).map((s: any) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-[#070B19] border border-slate-800 px-4 py-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{s.full_name}</div>
                        <div className="text-slate-400">{s.email} • Nível {s.current_level}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-cyan-300">{s.xp_points} XP</div>
                        <div className="text-slate-500">{s.lessons_done} aulas</div>
                      </div>
                    </div>
                  ))}
                  {(overview.topStudents || []).length === 0 && (
                    <p className="text-xs text-slate-400">Nenhum estudante cadastrado além da administração ainda.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT MANAGEMENT */}
        {tab === 'students' && (
          <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-white">Gestão de Estudantes ({students.length})</h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Buscar nome ou e-mail..."
                    className="pl-9 pr-3 py-2 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadAll}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Filtrar
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 pr-4">Estudante</th>
                    <th className="py-2.5 pr-4">Nível / Progresso</th>
                    <th className="py-2.5 pr-4">Assinatura</th>
                    <th className="py-2.5 pr-4">Kids</th>
                    <th className="py-2.5">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-white">{st.fullName}</div>
                        <div className="text-slate-400">{st.email}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                        {st.currentLevel} • {st.lessonsCompleted} aulas • {st.certificatesCount} cert.
                      </td>
                      <td className="py-3 pr-4 uppercase text-cyan-300">{st.subscriptionStatus}</td>
                      <td className="py-3 pr-4 text-slate-300">{st.childrenCount} perfil(is)</td>
                      <td className="py-3 flex flex-wrap gap-2">
                        {st.role !== 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStudentStatus(st.id, st.status)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                            >
                              {st.status === 'active' ? 'Suspender' : 'Reativar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUnlockAllLevels(st.id)}
                              className="px-2.5 py-1 rounded-lg bg-violet-600/20 hover:bg-violet-600/40 text-violet-200 cursor-pointer"
                            >
                              Liberar A1–C2
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: COURSE & LESSON CMS */}
        {tab === 'content' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateCustomLesson}
              className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-4"
            >
              <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-cyan-400" />
                Publicar Nova Aula no Catálogo
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Curso</label>
                  <select
                    value={newLesson.courseId}
                    onChange={(e) => setNewLesson((p) => ({ ...p, courseId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
                  >
                    <option value="english-master-journey">English Master Journey</option>
                    <option value="business-english">Business English</option>
                    <option value="biblical-english">Biblical English</option>
                    <option value="kids-english">Kids English</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Nível CEFR</label>
                  <select
                    value={newLesson.cefr}
                    onChange={(e) => setNewLesson((p) => ({ ...p, cefr: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
                  >
                    {['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                type="text"
                required
                value={newLesson.title}
                onChange={(e) => setNewLesson((p) => ({ ...p, title: e.target.value }))}
                placeholder="Título da aula em inglês"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={newLesson.grammarTopic}
                onChange={(e) => setNewLesson((p) => ({ ...p, grammarTopic: e.target.value }))}
                placeholder="Tópico gramatical principal"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                value={newLesson.grammarFormula}
                onChange={(e) => setNewLesson((p) => ({ ...p, grammarFormula: e.target.value }))}
                placeholder="Fórmula gramatical (ex: Subject + have/has + V3)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
              />
              <textarea
                rows={3}
                value={newLesson.readingText}
                onChange={(e) => setNewLesson((p) => ({ ...p, readingText: e.target.value }))}
                placeholder="Texto original em inglês para o Reading Practice..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
              >
                Salvar e Publicar Aula (15 Etapas Automáticas)
              </button>
            </form>

            <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-lg text-white">
                Aulas Personalizadas Publicadas ({customLessons.length})
              </h2>
              <p className="text-xs text-slate-400">
                Catálogo base ativo: 360 aulas CEFR (A1–C2) + 30 Business + 30 Biblical + 30 Kids = 450 aulas.
              </p>
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {customLessons.map((cl) => (
                  <div
                    key={cl.id}
                    className="rounded-xl bg-[#070B19] border border-slate-800 p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{cl.title}</div>
                      <div className="text-slate-400">
                        {cl.cefr} • {cl.grammarTopic} • {cl.isPublished ? 'Publicada' : 'Rascunho'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleLessonPublish(cl)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-cyan-300 cursor-pointer"
                      >
                        {cl.isPublished ? 'Ocultar' : 'Publicar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLesson(cl.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PAYMENTS & SUBSCRIPTIONS */}
        {tab === 'payments' && (
          <div className="space-y-6">
            {/* Mercado Pago Monthly Configuration Panel */}
            <div className="rounded-3xl bg-[#15184B] border border-indigo-400/25 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-white">
                    Configuração Mercado Pago — Assinatura Mensal (R$ 29,90/mês)
                  </h2>
                  <p className="text-xs text-indigo-200/80 mt-0.5">
                    As credenciais ficam armazenadas exclusivamente nos Segredos do servidor (Settings → Secrets).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={mpBusy || !mpAdminStatus?.tokenConfigured}
                  onClick={handleCreateMpPlan}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-45 text-[#120F33] font-display font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${mpBusy ? 'animate-spin' : ''}`} />
                  <span>{mpBusy ? 'Criando plano...' : 'Criar Plano Mensal no Mercado Pago'}</span>
                </button>
              </div>

              {mpAdminStatus && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Access Token (Servidor)</div>
                      <div
                        className={`mt-1.5 font-bold flex items-center gap-1.5 ${
                          mpAdminStatus.tokenConfigured ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{mpAdminStatus.tokenConfigured ? 'Configurado' : 'Pendente em Secrets'}</span>
                      </div>
                      {mpAdminStatus.accountCheck?.ok && (
                        <div className="text-[11px] text-indigo-300 mt-1 truncate">
                          Conta: {mpAdminStatus.accountCheck.nickname} ({mpAdminStatus.accountCheck.siteId})
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Webhook Secret (HMAC)</div>
                      <div
                        className={`mt-1.5 font-bold flex items-center gap-1.5 ${
                          mpAdminStatus.webhookConfigured ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{mpAdminStatus.webhookConfigured ? 'Configurado' : 'Pendente em Secrets'}</span>
                      </div>
                      <div className="text-[11px] text-indigo-300 mt-1">Validação HMAC-SHA256</div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Ambiente & Recorrência</div>
                      <div className="mt-1.5 font-bold text-white uppercase">{mpAdminStatus.env}</div>
                      <div className="text-[11px] text-emerald-300 mt-1">
                        R$ {Number(mpAdminStatus.priceBrl).toFixed(2).replace('.', ',')} • {mpAdminStatus.billingCycle}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4">
                      <div className="text-indigo-300">Plano Mensal (ID)</div>
                      <div className="mt-1.5 font-mono text-white truncate">
                        {mpAdminStatus.planId || 'Checkout Preapproval Direto'}
                      </div>
                      <div className="text-[11px] text-indigo-300 mt-1">Auto-renovável 1 mês</div>
                    </div>
                  </div>

                  {/* Copyable URLs for Mercado Pago Developers Portal */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4 space-y-2">
                      <div className="font-semibold text-white">URL de Webhook (cole no Painel Mercado Pago)</div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 rounded-lg bg-[#080A26] text-cyan-300 font-mono text-[11px] truncate">
                          {mpAdminStatus.webhookUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyText('webhook', mpAdminStatus.webhookUrl)}
                          className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedKey === 'webhook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'webhook' ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                      <div className="text-[11px] text-indigo-300">
                        Marque os eventos:{' '}
                        <span className="font-mono text-amber-300">
                          {(mpAdminStatus.recommendedTopics || []).join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4 space-y-2">
                      <div className="font-semibold text-white">URL de Retorno Após Pagamento</div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-3 py-2 rounded-lg bg-[#080A26] text-emerald-300 font-mono text-[11px] truncate">
                          {mpAdminStatus.backUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyText('back', mpAdminStatus.backUrl)}
                          className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedKey === 'back' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'back' ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                      <div className="text-[11px] text-indigo-300">
                        Ao retornar, a plataforma valida o status real diretamente na API do Mercado Pago.
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Active & Recent Subscriptions Table */}
            <div className="rounded-3xl bg-[#15184B] border border-indigo-400/20 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                Assinaturas Mensais ({payments.subscriptions.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-indigo-400/20 text-indigo-300">
                      <th className="py-2 pr-4">Estudante</th>
                      <th className="py-2 pr-4">ID Preapproval</th>
                      <th className="py-2 pr-4">Valor</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Atualizado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-400/15">
                    {payments.subscriptions.map((s: any) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-white">{s.full_name}</div>
                          <div className="text-indigo-300">{s.email}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-indigo-200">{s.mp_preapproval_id || '—'}</td>
                        <td className="py-3 pr-4 font-mono text-white">R$ {Number(s.price_brl).toFixed(2).replace('.', ',')}</td>
                        <td className="py-3 pr-4 uppercase font-bold text-cyan-300">{s.status}</td>
                        <td className="py-3 text-indigo-300">{new Date(s.updated_at).toLocaleDateString('pt-BR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Confirmed Transactions Log */}
            <div className="rounded-3xl bg-[#15184B] border border-indigo-400/20 p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">
                Transações e Webhooks Registrados ({payments.transactions.length})
              </h2>
              {payments.transactions.length === 0 ? (
                <p className="text-xs text-indigo-200/80">
                  Nenhuma notificação de cobrança recebida ainda. Assim que um estudante assinar via Mercado Pago, os
                  eventos verificados aparecerão aqui.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-indigo-400/20 text-indigo-300">
                        <th className="py-2 pr-4">Estudante</th>
                        <th className="py-2 pr-4">ID Mercado Pago</th>
                        <th className="py-2 pr-4">Valor</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-400/15">
                      {payments.transactions.map((t: any) => (
                        <tr key={t.id}>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-white">{t.full_name}</div>
                            <div className="text-indigo-300">{t.email}</div>
                          </td>
                          <td className="py-3 pr-4 font-mono text-indigo-200">{t.mp_payment_id}</td>
                          <td className="py-3 pr-4 font-mono text-white">R$ {Number(t.amount_brl).toFixed(2).replace('.', ',')}</td>
                          <td className="py-3 pr-4 uppercase font-bold text-emerald-300">{t.status}</td>
                          <td className="py-3 text-indigo-300">{new Date(t.created_at).toLocaleString('pt-BR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: GLOBAL ADMIN SETTINGS */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl rounded-3xl bg-[#0D1429] border border-slate-800 p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display font-bold text-xl text-white">Regras Pedagógicas & Operacionais</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Nota mínima de aprovação nos exames (%)</label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={settingsForm.minExamPassScore}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, minExamPassScore: Number(e.target.value) }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Limite diário de consultas IA por aluno</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={settingsForm.aiDailyLimit}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, aiDailyLimit: Number(e.target.value) }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5">Dias de carência em falha de renovação</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={settingsForm.subscriptionGraceDays}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, subscriptionGraceDays: Number(e.target.value) }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070B19] border border-slate-700 text-sm text-white"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-2xl bg-[#070B19] border border-slate-800 p-4 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.placementUnlocksLevel}
                onChange={(e) => setSettingsForm((p) => ({ ...p, placementUnlocksLevel: e.target.checked }))}
              />
              <span>
                Permitir que o Teste de Nivelamento desbloqueie automaticamente os níveis anteriores ao nível recomendado
              </span>
            </label>

            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Configurações Globais</span>
            </button>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
