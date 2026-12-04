import React, { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

interface ChatMessage {
  id: string;
  sender: 'student' | 'assistant';
  text: string;
}

const QUICK_MODES = [
  {
    id: 'grammar',
    label: 'Explicar Gramática',
    sample: 'Qual é a diferença entre Present Perfect e Past Simple com 3 exemplos do dia a dia?',
  },
  {
    id: 'vocabulary',
    label: 'Vocabulário & Exemplos',
    sample: 'Me explique como usar "although", "despite" e "however" em frases naturais.',
  },
  {
    id: 'writing',
    label: 'Corrigir Minha Frase',
    sample: 'Corrija minha frase e explique: "Yesterday I have went to the office for make a meeting."',
  },
  {
    id: 'study_plan',
    label: 'Plano de Estudos',
    sample: 'Monte um plano prático de 25 minutos por dia durante 5 dias para evoluir no meu nível atual.',
  },
];

export function AiAssistantPage() {
  const { dashboard, refreshDashboard } = useAuth();
  const [mode, setMode] = useState('grammar');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Olá! Sou o Assistente de Estudos da FLUENT IMMERSION, calibrado para o seu nível atual (${dashboard?.profile.currentLevel || 'A1'}). Posso explicar gramática em português, dar exemplos extras em inglês, corrigir sua escrita e sugerir planos de revisão. Como posso ajudar hoje?`,
    },
  ]);

  const usageToday = dashboard?.aiUsageToday || 0;
  const dailyLimit = dashboard?.aiDailyLimit || 30;

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'student', text }]);
    setSending(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/assist', {
        method: 'POST',
        body: {
          mode,
          message: text,
          cefrLevel: dashboard?.profile.currentLevel || 'A1',
        },
      });
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, sender: 'assistant', text: res.reply }]);
      await refreshDashboard();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'assistant',
          text: err instanceof Error ? err.message : 'Não foi possível responder no momento.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <AppLayout
      title="Assistente Pedagógico de Inglês (IA)"
      subtitle={`Explicações em português com exemplos calibrados ao nível ${dashboard?.profile.currentLevel || 'A1'}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Controls */}
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-cyan-500 p-5 space-y-3 shadow-md dark:shadow-xl">
            <div className="text-xs font-mono font-bold uppercase text-cyan-700 dark:text-cyan-400">MODO DE ESTUDO</div>
            <div className="space-y-2">
              {QUICK_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setInput(m.sample);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    mode === m.id
                      ? 'bg-violet-600 border-violet-500 text-white shadow'
                      : 'bg-slate-50 dark:bg-[#0B0F30] border-slate-200 dark:border-indigo-400/20 text-slate-700 dark:text-indigo-100 hover:border-violet-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 p-5 space-y-2 shadow-md dark:shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-indigo-200 font-medium">Consultas Hoje</span>
              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                {usageToday} / {dailyLimit}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-[#24296E] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                style={{ width: `${Math.min(100, Math.round((usageToday / Math.max(1, dailyLimit)) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-indigo-300/75 pt-1">
              Limite diário configurável pela administração.
            </p>
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 rounded-3xl bg-white dark:bg-[#131645] border border-slate-200 dark:border-indigo-400/25 border-t-4 border-t-violet-500 flex flex-col h-[600px] shadow-md dark:shadow-xl">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'student' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.sender === 'student'
                      ? 'bg-violet-600 text-white shadow'
                      : 'bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/20 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {m.sender === 'assistant' && (
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-cyan-700 dark:text-cyan-400 mb-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      <span>TUTOR FLUENT IMMERSION</span>
                    </div>
                  )}
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-200 dark:border-indigo-400/20 px-4 py-3 text-xs text-slate-500 dark:text-indigo-200 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-500 animate-spin" />
                  <span>Preparando explicação pedagógica...</span>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-slate-200 dark:border-indigo-400/20 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre gramática, vocabulário, escrita ou revisão..."
              className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0B0F30] border border-slate-300 dark:border-indigo-400/30 focus:border-violet-500 focus:outline-none text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
