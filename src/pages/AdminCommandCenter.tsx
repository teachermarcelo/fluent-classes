import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  KeyRound,
  Layers,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Video,
  Youtube,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { getFullLesson } from '../data/curriculum/lessonEngine';
import { apiRequest } from '../lib/api';
import type { CEFRLevel, CourseCategory, FullLesson, LessonMaterialItem, LessonSeed } from '../types/lms';
import {
  parseBulkLessonsInput,
  resolveCourseMeta,
  type BulkCreateMode,
  type BulkLessonDraft,
} from '../utils/mediaSanitizer';
import { LessonPlayer } from './LessonPlayer';

type AdminTab = 'overview' | 'students' | 'content' | 'payments' | 'settings';
type ContentSubTab = 'single' | 'bulk' | 'manage';

const CATEGORY_LABELS: Record<CourseCategory, string> = {
  main_journey: 'Jornada CEFR (A1–C2)',
  business: 'Business English',
  biblical: 'Biblical English',
  kids: 'Kids English',
};

const BULK_EXAMPLES: Record<BulkCreateMode, string> = {
  complete: `[A1 | Jornada]
Titulo: Daily Routine & Morning Habits
Tema: Daily Routine
Youtube: https://www.youtube.com/watch?v=dQw4w9WgXcQ
Audio: https://example.com/audio/daily-routine.mp3
Gramatica: Present Simple
Formula: Subject + base verb (+ s/es)
Leitura: Every morning I wake up at 6:30, drink coffee, and review my English notes.
Traducao: Todas as manhãs acordo às 6h30, tomo café e reviso minhas anotações de inglês.
Transcricao: Host: What time do you wake up? Student: I usually wake up at 6:30 AM.
HTML: <h3>Dica de Ouro</h3><p>Use <strong>always, usually, sometimes</strong> antes do verbo principal.</p>
---
[B1 | Business]
Titulo: Leading International Stand-Up Meetings
Youtube: https://youtu.be/dQw4w9WgXcQ
Gramatica: Present Perfect for Status Updates
HTML: <p>Pratique frases curtas como <em>"We have completed the sprint goals."</em></p>`,
  topics: `[A1] Greetings and Introductions
[A1] Numbers, Dates and Telling Time
[A2] Talking About Your Daily Routine
[B1 | Business] Writing Clear Executive Emails
[B2 | Biblical] Reading the Parables in English`,
  youtube: `[A1] Verb To Be Explained | https://www.youtube.com/watch?v=dQw4w9WgXcQ
[A2] Past Simple Conversation | https://youtu.be/dQw4w9WgXcQ
[B1 | Business] Job Interview Tips | https://www.youtube.com/watch?v=dQw4w9WgXcQ`,
  links: `[A1] Audio Dialog 1 — Coffee Shop | https://example.com/audio/coffee-shop.mp3
[A2] Video Class — Airport Check-In | https://example.com/video/airport.mp4
[B1] Listening Podcast — Remote Work | https://example.com/audio/remote-work.mp3`,
  html: `[A1]
<h2>Apresentações em Inglês</h2>
<p>Aprenda as expressões mais usadas para se apresentar com confiança:</p>
<ul><li><strong>Nice to meet you!</strong> — Prazer em conhecer você!</li><li><strong>Where are you from?</strong> — De onde você é?</li></ul>
---
[A2 | Business]
<h2>Reuniões Rápidas (Daily Stand-Up)</h2>
<p>Use <strong>Yesterday I worked on...</strong> e <strong>Today I will focus on...</strong> para atualizar sua equipe.</p>`,
};

interface SingleLessonFormState {
  id: string | null;
  category: CourseCategory;
  cefr: CEFRLevel;
  moduleNumber: number;
  lessonNumber: number;
  title: string;
  theme: string;
  youtubeUrl: string;
  videoUrl: string;
  audioUrl: string;
  transcription: string;
  htmlContent: string;
  grammarTopic: string;
  grammarFormula: string;
  grammarNotePt: string;
  readingText: string;
  readingPt: string;
  writingPromptPt: string;
  objectivesText: string;
  materialsText: string;
  isFreePreview: boolean;
  isPublished: boolean;
}

const EMPTY_SINGLE_FORM: SingleLessonFormState = {
  id: null,
  category: 'main_journey',
  cefr: 'A1',
  moduleNumber: 1,
  lessonNumber: 61,
  title: '',
  theme: '',
  youtubeUrl: '',
  videoUrl: '',
  audioUrl: '',
  transcription: '',
  htmlContent: '',
  grammarTopic: '',
  grammarFormula: '',
  grammarNotePt: '',
  readingText: '',
  readingPt: '',
  writingPromptPt: '',
  objectivesText: '',
  materialsText: '',
  isFreePreview: false,
  isPublished: true,
};

function parseMaterialsLines(raw: string): LessonMaterialItem[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      if (parts.length >= 2) {
        return { label: parts[0], url: parts[1], type: 'link' as const };
      }
      return { label: 'Material Complementar', url: parts[0], type: 'link' as const };
    })
    .filter((m) => /^https?:\/\//i.test(m.url));
}

function buildPreviewSeed(form: SingleLessonFormState): LessonSeed {
  const meta = resolveCourseMeta(form.category, form.cefr);
  const customObjectives = form.objectivesText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    id: form.id || 'preview-draft',
    courseId: meta.courseId,
    category: form.category,
    levelId: meta.levelId,
    moduleId: `${meta.levelId}-m${form.moduleNumber || 1}`,
    moduleNumber: Number(form.moduleNumber || 1),
    lessonNumber: Number(form.lessonNumber || 1),
    title: form.title.trim() || `Lesson ${form.lessonNumber || 1} — ${form.cefr}`,
    cefr: form.cefr,
    theme: form.theme.trim() || form.title.trim() || `Nível ${form.cefr}`,
    grammarTopic: form.grammarTopic.trim() || 'Prática Comunicativa',
    grammarFormula: form.grammarFormula.trim() || 'Subject + Verb + Complement',
    grammarNotePt:
      form.grammarNotePt.trim() ||
      'Observe os exemplos em contexto e pratique em voz alta com o player da aula.',
    readingHeadline: form.title.trim() || 'Reading Passage',
    readingText:
      form.readingText.trim() ||
      form.transcription.trim() ||
      'Read the lesson materials and listen carefully to practice your comprehension.',
    readingPt:
      form.readingPt.trim() ||
      'Leia o conteúdo da aula e ouça atentamente para praticar sua compreensão.',
    listeningDialogue:
      form.transcription.trim() ||
      'Teacher: Welcome to today’s lesson! Student: Thank you, I am ready to practice.',
    writingPromptPt:
      form.writingPromptPt.trim() ||
      'Escreva 3 a 5 frases em inglês aplicando o tema desta aula.',
    focusVocab: [
      ['fluency', 'fluência', '/ˈfluː.ən.si/', 'noun', 'Daily practice builds natural fluency.'],
      ['context', 'contexto', '/ˈkɒn.tekst/', 'noun', 'Always learn expressions in context.'],
      ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Speak with clarity and confidence.'],
    ],
    videoUrl: form.videoUrl.trim(),
    youtubeUrl: form.youtubeUrl.trim(),
    audioUrl: form.audioUrl.trim(),
    transcription: form.transcription.trim(),
    htmlContent: form.htmlContent.trim(),
    materials: parseMaterialsLines(form.materialsText),
    customObjectives,
    isFreePreview: form.isFreePreview,
    isPublished: form.isPublished,
  };
}

export function AdminCommandCenter() {
  const { profile, setViewAsStudent, refreshCustomLessons, refreshDashboard, logout, navigate } = useAuth();
  const [tab, setTab] = useState<AdminTab>('content');
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('single');

  const [overview, setOverview] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentQuery, setStudentQuery] = useState('');
  const [customLessons, setCustomLessons] = useState<LessonSeed[]>([]);
  const [manageFilterCat, setManageFilterCat] = useState<string>('all');
  const [manageFilterCefr, setManageFilterCefr] = useState<string>('all');

  const [payments, setPayments] = useState<{ subscriptions: any[]; transactions: any[] }>({
    subscriptions: [],
    transactions: [],
  });
  const [mpAdminStatus, setMpAdminStatus] = useState<any>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [mpTestEmail, setMpTestEmail] = useState('gestorpaid@gmail.com');
  const [mpTestResult, setMpTestResult] = useState<{
    ok: boolean;
    checkoutUrl?: string;
    preapprovalId?: string;
    env?: string;
    error?: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [settingsForm, setSettingsForm] = useState({
    minExamPassScore: 60,
    aiDailyLimit: 30,
    subscriptionGraceDays: 3,
    placementUnlocksLevel: false,
  });

  // Password Change state
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Single Creator Form
  const [singleForm, setSingleForm] = useState<SingleLessonFormState>(EMPTY_SINGLE_FORM);
  const [savingSingle, setSavingSingle] = useState(false);

  // Bulk Creator State
  const [bulkMode, setBulkMode] = useState<BulkCreateMode>('complete');
  const [bulkCategory, setBulkCategory] = useState<CourseCategory>('main_journey');
  const [bulkCefr, setBulkCefr] = useState<CEFRLevel>('A1');
  const [bulkModule, setBulkModule] = useState<number>(1);
  const [bulkStartNumber, setBulkStartNumber] = useState<number>(61);
  const [bulkPublished, setBulkPublished] = useState<boolean>(true);
  const [bulkFreePreview, setBulkFreePreview] = useState<boolean>(false);
  const [bulkRawText, setBulkRawText] = useState<string>('');
  const [savingBulk, setSavingBulk] = useState<boolean>(false);

  // Live Preview Modal
  const [previewFullLesson, setPreviewFullLesson] = useState<FullLesson | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [ov, st, cl, py, mp] = await Promise.all([
        apiRequest<any>('/api/admin/overview'),
        apiRequest<{ students: any[] }>(`/api/admin/students?q=${encodeURIComponent(studentQuery)}`),
        apiRequest<{ lessons: LessonSeed[] }>('/api/admin/custom-lessons'),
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
          minExamPassScore: ov.settings.minExamPassScore ?? 60,
          aiDailyLimit: ov.settings.aiDailyLimit ?? 30,
          subscriptionGraceDays: ov.settings.subscriptionGraceDays ?? 3,
          placementUnlocksLevel: Boolean(ov.settings.placementUnlocksLevel),
        });
      }
    } catch {
      // ignore if non-admin
    }
  };

  useEffect(() => {
    if (profile?.role === 'admin') {
      void loadAll();
    }
  }, [profile?.role]);

  const parsedBulkItems: BulkLessonDraft[] = useMemo(() => {
    if (!bulkRawText.trim()) return [];
    return parseBulkLessonsInput({
      mode: bulkMode,
      rawText: bulkRawText,
      defaultCategory: bulkCategory,
      defaultCefr: bulkCefr,
      startModuleNumber: bulkModule,
      startLessonNumber: bulkStartNumber,
      isPublished: bulkPublished,
      isFreePreview: bulkFreePreview,
    });
  }, [bulkMode, bulkRawText, bulkCategory, bulkCefr, bulkModule, bulkStartNumber, bulkPublished, bulkFreePreview]);

  const filteredManagedLessons = useMemo(() => {
    return customLessons.filter((cl) => {
      const cat = cl.category || 'main_journey';
      if (manageFilterCat !== 'all' && cat !== manageFilterCat) return false;
      if (manageFilterCefr !== 'all' && cl.cefr !== manageFilterCefr) return false;
      return true;
    });
  }, [customLessons, manageFilterCat, manageFilterCefr]);

  if (profile?.role !== 'admin') {
    return (
      <AppLayout title="Acesso Restrito">
        <div className="rounded-3xl bg-rose-500/10 border border-rose-500/35 p-8 text-center max-w-xl mx-auto space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="font-display font-bold text-xl text-white">Área Exclusiva do Criador (Admin)</h2>
          <p className="text-sm text-rose-200">
            Sua conta atual não possui permissões administrativas para acessar o Painel do Criador.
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

  const handleSaveSingleLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSingle(true);
    setFeedback(null);
    try {
      const meta = resolveCourseMeta(singleForm.category, singleForm.cefr);
      const payload = {
        courseId: meta.courseId,
        category: singleForm.category,
        levelId: meta.levelId,
        cefr: singleForm.cefr,
        moduleNumber: Number(singleForm.moduleNumber || 1),
        lessonNumber: Number(singleForm.lessonNumber || 61),
        title: singleForm.title.trim(),
        theme: singleForm.theme.trim(),
        youtubeUrl: singleForm.youtubeUrl.trim(),
        videoUrl: singleForm.videoUrl.trim(),
        audioUrl: singleForm.audioUrl.trim(),
        transcription: singleForm.transcription.trim(),
        htmlContent: singleForm.htmlContent.trim(),
        grammarTopic: singleForm.grammarTopic.trim(),
        grammarFormula: singleForm.grammarFormula.trim(),
        grammarNotePt: singleForm.grammarNotePt.trim(),
        readingText: singleForm.readingText.trim(),
        readingPt: singleForm.readingPt.trim(),
        writingPromptPt: singleForm.writingPromptPt.trim(),
        customObjectives: singleForm.objectivesText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        materials: parseMaterialsLines(singleForm.materialsText),
        isFreePreview: singleForm.isFreePreview,
        isPublished: singleForm.isPublished,
      };

      if (singleForm.id) {
        await apiRequest(`/api/admin/custom-lessons/${singleForm.id}`, {
          method: 'PUT',
          body: payload,
        });
        setFeedback('Aula atualizada e sincronizada no catálogo imediatamente!');
      } else {
        await apiRequest('/api/admin/custom-lessons', {
          method: 'POST',
          body: payload,
        });
        setFeedback(
          `Nova aula registrada em ${CATEGORY_LABELS[singleForm.category]} (${singleForm.cefr}) com sucesso!`
        );
      }
      setSingleForm(EMPTY_SINGLE_FORM);
      await Promise.all([loadAll(), refreshCustomLessons()]);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar aula.');
    } finally {
      setSavingSingle(false);
    }
  };

  const handleBulkRegister = async () => {
    if (parsedBulkItems.length === 0) {
      setFeedback('Cole pelo menos 1 item acima para criar aulas em massa.');
      return;
    }
    setSavingBulk(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ ok: boolean; count: number }>('/api/admin/custom-lessons/bulk', {
        method: 'POST',
        body: { lessons: parsedBulkItems },
      });
      setBulkRawText('');
      setFeedback(
        `Registro garantido! ${res.count} aula(s) criadas em massa e direcionadas automaticamente aos níveis e categorias selecionados.`
      );
      await Promise.all([loadAll(), refreshCustomLessons()]);
      setContentSubTab('manage');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao registrar aulas em massa.');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleOpenEditLesson = (cl: LessonSeed) => {
    setSingleForm({
      id: cl.id,
      category: (cl.category as CourseCategory) || 'main_journey',
      cefr: (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(cl.cefr) ? cl.cefr : 'A1') as CEFRLevel,
      moduleNumber: cl.moduleNumber || 1,
      lessonNumber: cl.lessonNumber || 61,
      title: cl.title || '',
      theme: cl.theme || '',
      youtubeUrl: cl.youtubeUrl || '',
      videoUrl: cl.videoUrl || '',
      audioUrl: cl.audioUrl || '',
      transcription: cl.transcription || '',
      htmlContent: cl.htmlContent || '',
      grammarTopic: cl.grammarTopic || '',
      grammarFormula: cl.grammarFormula || '',
      grammarNotePt: cl.grammarNotePt || '',
      readingText: cl.readingText || '',
      readingPt: cl.readingPt || '',
      writingPromptPt: cl.writingPromptPt || '',
      objectivesText: (cl.customObjectives || []).join('\n'),
      materialsText: (cl.materials || []).map((m) => `${m.label} | ${m.url}`).join('\n'),
      isFreePreview: Boolean(cl.isFreePreview),
      isPublished: cl.isPublished !== false,
    });
    setContentSubTab('single');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewSeed = (seed: LessonSeed) => {
    const full = getFullLesson(seed.id, seed);
    if (full) setPreviewFullLesson(full);
  };

  const handleToggleLessonPublish = async (lesson: LessonSeed) => {
    await apiRequest(`/api/admin/custom-lessons/${lesson.id}`, {
      method: 'PUT',
      body: { isPublished: !lesson.isPublished },
    });
    await Promise.all([loadAll(), refreshCustomLessons()]);
  };

  const handleDeleteLesson = async (id: string) => {
    await apiRequest(`/api/admin/custom-lessons/${id}`, { method: 'DELETE' });
    setFeedback('Aula removida do catálogo.');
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (pwdForm.newPassword.length < 6) {
      setPwdFeedback({ type: 'err', text: 'A nova senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdFeedback({ type: 'err', text: 'A confirmação da nova senha não confere.' });
      return;
    }
    setPwdBusy(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/change-password', {
        method: 'POST',
        body: {
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        },
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdFeedback({ type: 'ok', text: res.message || 'Senha alterada com sucesso!' });
    } catch (err) {
      setPwdFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível alterar a senha.',
      });
    } finally {
      setPwdBusy(false);
    }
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

  const handleTestMpCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpBusy(true);
    setMpTestResult(null);
    try {
      const res = await apiRequest<{
        ok: boolean;
        checkoutUrl: string;
        preapprovalId: string;
        env: string;
      }>('/api/admin/mercadopago/test-checkout', {
        method: 'POST',
        body: { payerEmail: mpTestEmail.trim() },
      });
      setMpTestResult(res);
    } catch (err) {
      setMpTestResult({
        ok: false,
        error: err instanceof Error ? err.message : 'Falha ao testar checkout do Mercado Pago.',
      });
    } finally {
      setMpBusy(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'content', label: 'Criador de Aulas & Massa', icon: BookOpen },
    { id: 'payments', label: 'Pagamentos (Mercado Pago)', icon: CreditCard },
    { id: 'students', label: 'Estudantes', icon: Users },
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Senha & Configurações', icon: Settings },
  ];

  return (
    <AppLayout
      title="Painel do Criador (Admin)"
      subtitle="Crie aulas unitárias ou em massa com preview ao vivo, verifique pagamentos Mercado Pago e gerencie sua senha"
    >
      <div className="space-y-6">
        {/* Top Tabs + "Ver como Aluno" Quick Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    tab === t.id
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/40'
                      : 'bg-[#131645] border border-indigo-400/25 text-indigo-200 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setViewAsStudent(true)}
            className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shadow"
          >
            <Eye className="w-4 h-4 text-cyan-300" />
            <span>Ver como Aluno</span>
          </button>
        </div>

        {feedback && (() => {
          const isAuthExpired =
            feedback.toLowerCase().includes('token expirado') ||
            feedback.toLowerCase().includes('sessão não autenticada') ||
            feedback.toLowerCase().includes('faça login');
          return (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-2 border ${
                isAuthExpired
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                  : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
              }`}
            >
              <span>{feedback}</span>
              <div className="flex items-center gap-3">
                {isAuthExpired && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/admin-login');
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
                  >
                    Fazer login novamente
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="text-indigo-200 hover:text-white text-xs font-bold cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          );
        })()}

        {/* LIVE LESSON PREVIEW MODAL (EXACT STUDENT FORMAT) */}
        {previewFullLesson && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-3 sm:p-6">
            <div className="max-w-6xl mx-auto">
              <LessonPlayer
                previewLesson={previewFullLesson}
                isPreviewMode
                onClosePreview={() => setPreviewFullLesson(null)}
              />
            </div>
          </div>
        )}

        {/* TAB: CREATOR STUDIO (SINGLE + BULK + MANAGE) */}
        {tab === 'content' && (
          <div className="space-y-5">
            {/* Sub-Tabs */}
            <div className="flex flex-wrap gap-2 bg-[#131645] border border-indigo-400/25 p-1.5 rounded-2xl w-fit">
              <button
                type="button"
                onClick={() => setContentSubTab('single')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  contentSubTab === 'single' ? 'bg-violet-600 text-white' : 'text-indigo-300 hover:text-white'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>{singleForm.id ? 'Editando Aula' : 'Criar Aula (Tudo Opcional)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setContentSubTab('bulk')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  contentSubTab === 'bulk' ? 'bg-amber-400 text-[#140D33]' : 'text-indigo-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Criação em Massa (Ilimitada)</span>
              </button>
              <button
                type="button"
                onClick={() => setContentSubTab('manage')}
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  contentSubTab === 'manage' ? 'bg-cyan-600 text-white' : 'text-indigo-300 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Aulas Criadas ({customLessons.length})</span>
              </button>
            </div>

            {/* SUB-TAB 1: SINGLE LESSON CREATOR (ALL OPTIONAL + LIVE PREVIEW) */}
            {contentSubTab === 'single' && (
              <form
                onSubmit={handleSaveSingleLesson}
                className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-5 shadow-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      {singleForm.id ? 'Editar Aula Existente' : 'Criar Nova Aula — Todos os Campos São Opcionais'}
                    </h2>
                    <p className="text-xs text-indigo-300 mt-0.5">
                      Preencha apenas o que desejar: YouTube, vídeo direto, áudio MP3, transcrição, texto, HTML
                      personalizado ou materiais extras.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreviewSeed(buildPreviewSeed(singleForm))}
                      className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pré-visualizar Aula (Modelo Aluno)</span>
                    </button>
                    {singleForm.id && (
                      <button
                        type="button"
                        onClick={() => setSingleForm(EMPTY_SINGLE_FORM)}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
                      >
                        Cancelar Edição
                      </button>
                    )}
                  </div>
                </div>

                {/* Routing & Placement */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Categoria de Destino</label>
                    <select
                      value={singleForm.category}
                      onChange={(e) => setSingleForm((p) => ({ ...p, category: e.target.value as CourseCategory }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="main_journey">Jornada CEFR (A1–C2)</option>
                      <option value="business">Business English</option>
                      <option value="biblical">Biblical English</option>
                      <option value="kids">Kids English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Nível CEFR</label>
                    <select
                      value={singleForm.cefr}
                      onChange={(e) => setSingleForm((p) => ({ ...p, cefr: e.target.value as CEFRLevel }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Módulo / Unit #</label>
                    <input
                      type="number"
                      min={1}
                      value={singleForm.moduleNumber}
                      onChange={(e) => setSingleForm((p) => ({ ...p, moduleNumber: Number(e.target.value) || 1 }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Número da Aula</label>
                    <input
                      type="number"
                      min={1}
                      value={singleForm.lessonNumber}
                      onChange={(e) => setSingleForm((p) => ({ ...p, lessonNumber: Number(e.target.value) || 1 }))}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Title & Theme */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Título da Aula (opcional)</label>
                    <input
                      type="text"
                      value={singleForm.title}
                      onChange={(e) => setSingleForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Ex: Talking about your daily routine"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Tema / Unidade (opcional)</label>
                    <input
                      type="text"
                      value={singleForm.theme}
                      onChange={(e) => setSingleForm((p) => ({ ...p, theme: e.target.value }))}
                      placeholder="Ex: Daily Routine"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Media Links: YouTube, Direct Video, Audio MP3 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                      <Youtube className="w-3.5 h-3.5 text-rose-400" />
                      Link do YouTube (opcional)
                    </label>
                    <input
                      type="url"
                      value={singleForm.youtubeUrl}
                      onChange={(e) => setSingleForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-sky-400" />
                      Link de Vídeo MP4/WebM (opcional)
                    </label>
                    <input
                      type="url"
                      value={singleForm.videoUrl}
                      onChange={(e) => setSingleForm((p) => ({ ...p, videoUrl: e.target.value }))}
                      placeholder="https://.../aula.mp4"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-violet-300" />
                      Link de Áudio MP3 (opcional)
                    </label>
                    <input
                      type="url"
                      value={singleForm.audioUrl}
                      onChange={(e) => setSingleForm((p) => ({ ...p, audioUrl: e.target.value }))}
                      placeholder="https://.../audio.mp3"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Transcription & Custom HTML */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">
                      Transcrição / Diálogo da Aula (opcional)
                    </label>
                    <textarea
                      rows={4}
                      value={singleForm.transcription}
                      onChange={(e) => setSingleForm((p) => ({ ...p, transcription: e.target.value }))}
                      placeholder="Cole aqui a transcrição completa do vídeo ou áudio..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-amber-300" />
                      HTML Personalizado da Aula (opcional — sanitizado com segurança)
                    </label>
                    <textarea
                      rows={4}
                      value={singleForm.htmlContent}
                      onChange={(e) => setSingleForm((p) => ({ ...p, htmlContent: e.target.value }))}
                      placeholder="<h3>Resumo Visual</h3><p>Você pode inserir tabelas, listas, destaques e links em HTML...</p>"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 font-mono text-xs text-cyan-200"
                    />
                  </div>
                </div>

                {/* Reading, Grammar & Materials */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={singleForm.grammarTopic}
                        onChange={(e) => setSingleForm((p) => ({ ...p, grammarTopic: e.target.value }))}
                        placeholder="Tópico gramatical (opcional)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={singleForm.grammarFormula}
                        onChange={(e) => setSingleForm((p) => ({ ...p, grammarFormula: e.target.value }))}
                        placeholder="Fórmula (opcional)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={singleForm.readingText}
                      onChange={(e) => setSingleForm((p) => ({ ...p, readingText: e.target.value }))}
                      placeholder="Texto de Reading em inglês (opcional)..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                    <textarea
                      rows={2}
                      value={singleForm.readingPt}
                      onChange={(e) => setSingleForm((p) => ({ ...p, readingPt: e.target.value }))}
                      placeholder="Tradução do Reading em português (opcional)..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      value={singleForm.objectivesText}
                      onChange={(e) => setSingleForm((p) => ({ ...p, objectivesText: e.target.value }))}
                      placeholder="Objetivos da aula (1 por linha, opcional)..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                    <textarea
                      rows={3}
                      value={singleForm.materialsText}
                      onChange={(e) => setSingleForm((p) => ({ ...p, materialsText: e.target.value }))}
                      placeholder="Materiais extras (1 por linha: Nome do Arquivo | https://link..., opcional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Publish & Free Preview Switches */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-indigo-400/20">
                  <div className="flex flex-wrap items-center gap-5 text-xs text-indigo-100">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={singleForm.isPublished}
                        onChange={(e) => setSingleForm((p) => ({ ...p, isPublished: e.target.checked }))}
                      />
                      <span>Publicada no catálogo</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={singleForm.isFreePreview}
                        onChange={(e) => setSingleForm((p) => ({ ...p, isFreePreview: e.target.checked }))}
                      />
                      <span>Liberar como aula grátis (sem assinatura)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingSingle}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shadow-lg shadow-violet-900/40"
                  >
                    {savingSingle
                      ? 'Salvando...'
                      : singleForm.id
                        ? 'Salvar Alterações da Aula'
                        : 'Salvar e Publicar Aula'}
                  </button>
                </div>
              </form>
            )}

            {/* SUB-TAB 2: MASS / BULK CREATION STUDIO */}
            {contentSubTab === 'bulk' && (
              <div className="rounded-3xl bg-[#131645] border border-amber-400/35 p-6 space-y-5 shadow-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      Modo Criação em Massa — Direcionamento Automático por Nível & Categoria
                    </h2>
                    <p className="text-xs text-indigo-200/85 mt-1 max-w-3xl">
                      Crie quantas aulas quiser de uma só vez. Tudo é opcional: escolha o formato abaixo e use tags
                      como <code className="text-amber-300">[A2 | Business]</code> ou{' '}
                      <code className="text-amber-300">[B1]</code> para redirecionar automaticamente cada aula ao
                      nível e categoria corretos.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setBulkRawText(BULK_EXAMPLES[bulkMode])}
                    className="px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer"
                  >
                    Inserir Exemplo Deste Modo
                  </button>
                </div>

                {/* 5 Bulk Mode Selector Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { id: 'complete', label: 'Completo (Blocos ---)' },
                      { id: 'topics', label: 'Somente Tópicos' },
                      { id: 'youtube', label: 'Links YouTube' },
                      { id: 'links', label: 'Links Áudio/Vídeo' },
                      { id: 'html', label: 'HTML em Massa' },
                    ] as Array<{ id: BulkCreateMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBulkMode(m.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        bulkMode === m.id
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-[#140D33] border-amber-300 shadow'
                          : 'bg-[#0D1036] border-indigo-400/25 text-indigo-200 hover:border-violet-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Default Target Destination */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Categoria Padrão</label>
                    <select
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value as CourseCategory)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="main_journey">Jornada CEFR (A1–C2)</option>
                      <option value="business">Business English</option>
                      <option value="biblical">Biblical English</option>
                      <option value="kids">Kids English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Nível CEFR Padrão</label>
                    <select
                      value={bulkCefr}
                      onChange={(e) => setBulkCefr(e.target.value as CEFRLevel)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Módulo Inicial</label>
                    <input
                      type="number"
                      min={1}
                      value={bulkModule}
                      onChange={(e) => setBulkModule(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-indigo-200 mb-1">Aula Inicial #</label>
                    <input
                      type="number"
                      min={1}
                      value={bulkStartNumber}
                      onChange={(e) => setBulkStartNumber(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    />
                  </div>
                </div>

                {/* Input Textarea */}
                <div>
                  <label className="block text-xs font-semibold text-indigo-200 mb-1.5">
                    Cole aqui seus tópicos, links, textos completos ou blocos HTML:
                  </label>
                  <textarea
                    rows={10}
                    value={bulkRawText}
                    onChange={(e) => setBulkRawText(e.target.value)}
                    placeholder={BULK_EXAMPLES[bulkMode]}
                    className="w-full px-4 py-3 rounded-2xl bg-[#0D1036] border border-indigo-400/30 focus:border-amber-400 focus:outline-none font-mono text-xs text-indigo-100 leading-relaxed"
                  />
                </div>

                {/* Live Parsed Routing Preview Table */}
                {parsedBulkItems.length > 0 && (
                  <div className="rounded-2xl bg-[#0D1036] border border-cyan-400/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-cyan-300">
                        Prévia de Redirecionamento Automático: {parsedBulkItems.length} aula(s) prontas para registro
                      </div>
                      <div className="flex items-center gap-4 text-xs text-indigo-200">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bulkPublished}
                            onChange={(e) => setBulkPublished(e.target.checked)}
                          />
                          Publicar todas agora
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bulkFreePreview}
                            onChange={(e) => setBulkFreePreview(e.target.checked)}
                          />
                          Marcar como grátis
                        </label>
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-indigo-400/15">
                      {parsedBulkItems.map((item, idx) => (
                        <div
                          key={`${item.title}-${idx}`}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 font-mono font-bold">
                              {item.cefr}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-semibold">
                              {CATEGORY_LABELS[item.category]}
                            </span>
                            <span className="text-white font-semibold truncate">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.youtubeUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[10px] font-bold">
                                YouTube
                              </span>
                            )}
                            {item.videoUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 text-[10px] font-bold">
                                Vídeo
                              </span>
                            )}
                            {item.audioUrl && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 text-[10px] font-bold">
                                Áudio
                              </span>
                            )}
                            {item.htmlContent && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold">
                                HTML
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handlePreviewSeed({
                                  ...item,
                                  id: `bulk-preview-${idx}`,
                                  moduleId: `${item.levelId}-m${item.moduleNumber}`,
                                  theme: item.theme || item.title,
                                  grammarTopic: item.grammarTopic || 'Prática Guiada',
                                  grammarFormula: item.grammarFormula || 'Subject + Verb',
                                  grammarNotePt: item.grammarNotePt || 'Conteúdo criado em massa.',
                                  readingHeadline: item.title,
                                  readingText: item.readingText || item.transcription || item.title,
                                  readingPt: item.readingPt || item.title,
                                  listeningDialogue: item.transcription || item.title,
                                  writingPromptPt: item.writingPromptPt || 'Pratique escrevendo em inglês.',
                                  focusVocab: [
                                    ['practice', 'prática', '/ˈpræk.tɪs/', 'noun', 'Daily practice works.'],
                                  ],
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-[#1A1F5B] hover:bg-cyan-600 text-cyan-200 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Preview
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={savingBulk || parsedBulkItems.length === 0}
                    onClick={handleBulkRegister}
                    className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-50 text-[#140D33] font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {savingBulk
                        ? 'Registrando no banco...'
                        : `Registrar ${parsedBulkItems.length} Aula(s) em Massa`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: MANAGE CREATED LESSONS */}
            {contentSubTab === 'manage' && (
              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-4 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg text-white">
                      Aulas Criadas pelo Admin ({filteredManagedLessons.length})
                    </h2>
                    <p className="text-xs text-indigo-300">
                      Cada aula aparece automaticamente no nível CEFR e categoria escolhidos.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={manageFilterCat}
                      onChange={(e) => setManageFilterCat(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="all">Todas Categorias</option>
                      <option value="main_journey">Jornada CEFR</option>
                      <option value="business">Business</option>
                      <option value="biblical">Biblical</option>
                      <option value="kids">Kids</option>
                    </select>
                    <select
                      value={manageFilterCefr}
                      onChange={(e) => setManageFilterCefr(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
                    >
                      <option value="all">Todos Níveis</option>
                      {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredManagedLessons.length === 0 ? (
                  <div className="rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-8 text-center text-xs text-indigo-300">
                    Nenhuma aula personalizada encontrada com este filtro. Use "Criar Aula" ou "Criação em Massa".
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {filteredManagedLessons.map((cl) => (
                      <div
                        key={cl.id}
                        className="rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-violet-600/30 text-violet-200 font-mono font-bold">
                              {cl.cefr}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-semibold">
                              {CATEGORY_LABELS[(cl.category as CourseCategory) || 'main_journey']}
                            </span>
                            <span className="font-bold text-white text-sm truncate">{cl.title}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-indigo-300">
                            <span>
                              Unit {cl.moduleNumber} • Aula {cl.lessonNumber}
                            </span>
                            <span>• {cl.isPublished ? 'Publicada' : 'Oculta'}</span>
                            {cl.isFreePreview && <span className="text-emerald-300 font-bold">• Grátis</span>}
                            {cl.youtubeUrl && <span className="text-rose-300">• YouTube</span>}
                            {cl.videoUrl && <span className="text-sky-300">• Vídeo</span>}
                            {cl.audioUrl && <span className="text-violet-300">• Áudio</span>}
                            {cl.htmlContent && <span className="text-amber-300">• HTML</span>}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePreviewSeed(cl)}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditLesson(cl)}
                            className="px-3 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleLessonPublish(cl)}
                            className="px-3 py-1.5 rounded-lg bg-[#1A1F5B] text-indigo-200 hover:text-white cursor-pointer"
                          >
                            {cl.isPublished ? 'Ocultar' : 'Publicar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(cl.id)}
                            className="p-1.5 text-indigo-300 hover:text-rose-400 cursor-pointer"
                            title="Excluir aula"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB: OVERVIEW & ANALYTICS */}
        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total de Estudantes',
                  value: overview.kpis.totalStudents,
                  sub: `+${overview.kpis.newSignups7d} nos últimos 7d`,
                },
                {
                  label: 'Assinaturas Ativas',
                  value: overview.kpis.activeSubs,
                  sub: `${overview.kpis.cancelledSubs} canceladas`,
                },
                {
                  label: 'Receita Recorrente (MRR)',
                  value: `R$ ${overview.kpis.mrr.toFixed(2).replace('.', ',')}`,
                  sub: `${overview.kpis.confirmedPayments} pag. confirmados`,
                },
                {
                  label: 'Média nos Exames',
                  value: `${overview.kpis.averageExamScore}%`,
                  sub: `${overview.kpis.totalCertificates} certificados emitidos`,
                },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl bg-[#131645] border border-indigo-400/25 p-5">
                  <div className="text-xs text-indigo-300">{k.label}</div>
                  <div className="font-display font-extrabold text-2xl text-white mt-2 tabular-nums">{k.value}</div>
                  <div className="text-xs text-cyan-300 mt-1">{k.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">
                  Distribuição de Estudantes por Nível CEFR
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.levelDistribution || []}>
                      <XAxis dataKey="level" stroke="#818CF8" fontSize={12} />
                      <YAxis stroke="#818CF8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0D1036', border: '1px solid #4F46E5', borderRadius: '12px' }}
                      />
                      <Bar dataKey="count" fill="#22D3EE" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6">
                <h3 className="font-display font-bold text-base text-white mb-4">Estudantes Mais Engajados</h3>
                <div className="space-y-2.5">
                  {(overview.topStudents || []).map((s: any) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-[#0D1036] border border-indigo-400/20 px-4 py-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{s.full_name}</div>
                        <div className="text-indigo-300">
                          {s.email} • Nível {s.current_level}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-cyan-300">{s.xp_points} XP</div>
                        <div className="text-indigo-300/75">{s.lessons_done} aulas</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: STUDENT MANAGEMENT */}
        {tab === 'students' && (
          <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-white">Gestão de Estudantes ({students.length})</h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-indigo-300/70 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Buscar nome ou e-mail..."
                    className="pl-9 pr-3 py-2 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-xs text-white"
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
                  <tr className="border-b border-indigo-400/20 text-indigo-300">
                    <th className="py-2.5 pr-4">Estudante</th>
                    <th className="py-2.5 pr-4">Nível / Progresso</th>
                    <th className="py-2.5 pr-4">Assinatura</th>
                    <th className="py-2.5 pr-4">Kids</th>
                    <th className="py-2.5">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-400/15">
                  {students.map((st) => (
                    <tr key={st.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-white">{st.fullName}</div>
                        <div className="text-indigo-300">{st.email}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-indigo-200">
                        {st.currentLevel} • {st.lessonsCompleted} aulas • {st.certificatesCount} cert.
                      </td>
                      <td className="py-3 pr-4 uppercase text-cyan-300 font-bold">{st.subscriptionStatus}</td>
                      <td className="py-3 pr-4 text-indigo-200">{st.childrenCount} perfil(is)</td>
                      <td className="py-3 flex flex-wrap gap-2">
                        {st.role !== 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStudentStatus(st.id, st.status)}
                              className="px-2.5 py-1 rounded-lg bg-[#1C2161] hover:bg-[#272E80] text-indigo-100 cursor-pointer"
                            >
                              {st.status === 'active' ? 'Suspender' : 'Reativar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUnlockAllLevels(st.id)}
                              className="px-2.5 py-1 rounded-lg bg-violet-600/25 hover:bg-violet-600/45 text-violet-100 cursor-pointer"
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

        {/* TAB: PAYMENTS & LIVE MERCADO PAGO TEST */}
        {tab === 'payments' && (
          <div className="space-y-6">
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
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 disabled:opacity-45 text-[#120F33] font-display font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${mpBusy ? 'animate-spin' : ''}`} />
                  <span>{mpBusy ? 'Processando...' : 'Criar Plano Mensal no Mercado Pago'}</span>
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
                      <div className="text-indigo-300">Ambiente & Valor</div>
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

                  {/* LIVE CHECKOUT VERIFICATION TEST */}
                  <form
                    onSubmit={handleTestMpCheckout}
                    className="rounded-2xl bg-[#0F123B] border border-cyan-400/35 p-4 space-y-3"
                  >
                    <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <Play className="w-4 h-4 text-emerald-400" />
                      Certificar Funcionamento do Checkout Real (Mercado Pago)
                    </div>
                    <p className="text-xs text-indigo-200/85">
                      Gere um link real de checkout de R$ 29,90/mês agora mesmo para confirmar que seu token do
                      Mercado Pago está aceitando assinaturas.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="email"
                        required
                        value={mpTestEmail}
                        onChange={(e) => setMpTestEmail(e.target.value)}
                        placeholder="E-mail de teste do pagador (ex: gestorpaid@gmail.com)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#080A26] border border-indigo-400/30 text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={mpBusy}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#052116] font-extrabold text-xs cursor-pointer whitespace-nowrap"
                      >
                        {mpBusy ? 'Testando API...' : 'Testar Geração de Checkout Real'}
                      </button>
                    </div>

                    {mpTestResult && (
                      <div
                        className={`rounded-xl p-3.5 text-xs ${
                          mpTestResult.ok
                            ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-100'
                            : 'bg-rose-500/15 border border-rose-400/40 text-rose-100'
                        }`}
                      >
                        {mpTestResult.ok ? (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <strong>Checkout Mercado Pago 100% operacional!</strong> Preapproval criado (
                              <code>{mpTestResult.preapprovalId}</code>) em modo{' '}
                              <strong className="uppercase">{mpTestResult.env}</strong>.
                            </div>
                            <a
                              href={mpTestResult.checkoutUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 rounded-lg bg-amber-400 text-[#140D33] font-extrabold inline-flex items-center gap-1.5 shrink-0"
                            >
                              Abrir Checkout Gerado
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ) : (
                          <div>
                            <strong>Atenção no teste:</strong> {mpTestResult.error}
                          </div>
                        )}
                      </div>
                    )}
                  </form>

                  {/* Copyable URLs */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl bg-[#0F123B] border border-indigo-400/20 p-4 space-y-2">
                      <div className="font-semibold text-white">URL de Webhook (Painel Mercado Pago)</div>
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
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Subscriptions Table */}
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
                        <td className="py-3 pr-4 font-mono text-white">
                          R$ {Number(s.price_brl).toFixed(2).replace('.', ',')}
                        </td>
                        <td className="py-3 pr-4 uppercase font-bold text-cyan-300">{s.status}</td>
                        <td className="py-3 text-indigo-300">{new Date(s.updated_at).toLocaleDateString('pt-BR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SECURITY (CHANGE PASSWORD) & GLOBAL SETTINGS */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Change Creator Admin Password */}
            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl bg-[#131645] border border-cyan-400/35 p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-cyan-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-white">Alterar Senha do Criador (Admin)</h2>
                  <p className="text-xs text-indigo-300">Conta: {profile.email}</p>
                </div>
              </div>

              {pwdFeedback && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs font-medium ${
                    pwdFeedback.type === 'ok'
                      ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-100'
                      : 'bg-rose-500/15 border border-rose-400/40 text-rose-100'
                  }`}
                >
                  {pwdFeedback.text}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Senha Atual</label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Digite sua senha atual"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Nova Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-200 mb-1">Confirmar Nova Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Repita a nova senha"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                disabled={pwdBusy}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
              >
                {pwdBusy ? 'Atualizando...' : 'Atualizar Senha do Admin'}
              </button>
            </form>

            {/* Pedagogical Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 sm:p-7 space-y-5"
            >
              <h2 className="font-display font-bold text-lg text-white">Regras Pedagógicas & Certificados</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-indigo-200 mb-1.5">
                    Nota mínima para Certificado PDF (%)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={settingsForm.minExamPassScore}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, minExamPassScore: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-indigo-200 mb-1.5">Limite diário de consultas IA</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={settingsForm.aiDailyLimit}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, aiDailyLimit: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-indigo-200 mb-1.5">Dias de carência em falha</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={settingsForm.subscriptionGraceDays}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, subscriptionGraceDays: Number(e.target.value) }))
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D1036] border border-indigo-400/30 text-sm text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-4 text-xs text-indigo-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.placementUnlocksLevel}
                  onChange={(e) => setSettingsForm((p) => ({ ...p, placementUnlocksLevel: e.target.checked }))}
                />
                <span>
                  Permitir que o Teste de Nivelamento desbloqueie automaticamente os níveis anteriores ao nível
                  recomendado
                </span>
              </label>

              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Configurações Globais</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
