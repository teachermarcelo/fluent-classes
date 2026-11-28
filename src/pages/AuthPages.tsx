import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/Layout';
import { apiRequest } from '../lib/api';

function GoogleGlyph() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.18-2.08H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.3-2.56c-.9.6-2.06.96-3.32.96-2.56 0-4.72-1.73-5.5-4.05H3.09v2.64A9.99 9.99 0 0 0 12 22z"
      />
      <path
        fill="#FBBC05"
        d="M6.5 13.93A5.99 5.99 0 0 1 6.18 12c0-.67.12-1.32.32-1.93V7.43H3.09A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.09 4.57l3.41-2.64z"
      />
      <path
        fill="#4285F4"
        d="M12 6.02c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.02 14.7 2 12 2a9.99 9.99 0 0 0-8.91 5.43l3.41 2.64C7.28 7.75 9.44 6.02 12 6.02z"
      />
    </svg>
  );
}

export function AuthPages({
  mode,
  defaultNext,
}: {
  mode: 'login' | 'register' | 'forgot' | 'admin';
  defaultNext?: string;
}) {
  const { navigate, login, register, loginWithGoogle } = useAuth();
  const queryNext = new URLSearchParams(window.location.search).get('next');
  const activeNext = defaultNext || queryNext;
  const isCheckoutFlow = activeNext === 'checkout' && mode !== 'admin';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
    setError(null);
    setInfo(null);
    setGoogleBusy(true);
    try {
      await loginWithGoogle(activeNext);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setError(
          'O login com Google exige autorizar este domínio no Firebase Console. Use o cadastro/login por E-mail e Senha acima — funciona imediatamente!'
        );
      } else if (msg.includes('popup-closed-by-user')) {
        setError('A janela de login do Google foi fechada antes de concluir.');
      } else if (msg.includes('popup-blocked')) {
        setError('O navegador bloqueou o popup do Google. Use o formulário de E-mail e Senha acima.');
      } else {
        setError(msg || 'Não foi possível entrar com o Google agora. Use E-mail e Senha acima.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'admin') {
        const loggedProfile = await login(email, password, null);
        if (loggedProfile.role !== 'admin') {
          setInfo('Você entrou como aluno e foi redirecionado para o seu painel de estudos.');
        }
      } else if (mode === 'login') {
        await login(email, password, activeNext);
      } else if (mode === 'register') {
        await register(fullName, email, password, activeNext);
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: { email },
          token: null,
        });
        setInfo(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro. Verifique seus dados e tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const switchAuthTab = (target: 'register' | 'login' | 'admin') => {
    setError(null);
    setInfo(null);
    const suffix = isCheckoutFlow && target !== 'admin' ? '?next=checkout' : '';
    if (target === 'admin') navigate('/admin-login');
    else if (target === 'register') navigate(`/register${suffix}`);
    else navigate(`/login${suffix}`);
  };

  return (
    <div className="min-h-screen bg-[#0B0D2C] text-slate-100 flex flex-col relative overflow-hidden">
      <div className="pointer-events-none absolute -top-28 -right-24 w-[420px] h-[420px] rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-24 w-[380px] h-[380px] rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10 p-6 flex items-center justify-between max-w-6xl w-full mx-auto">
        <BrandLogo onClick={() => navigate('/')} />
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-sm text-indigo-200 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao início
        </button>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md rounded-3xl bg-[#15184B]/95 border border-indigo-400/25 p-6 sm:p-8 shadow-2xl">
          {/* Mode Switcher Tabs: Criar Conta | Entrar | Aba Admin */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B0D2C] border border-indigo-400/20 mb-6">
              <button
                type="button"
                onClick={() => switchAuthTab('register')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow'
                    : 'text-indigo-300 hover:text-white'
                }`}
              >
                Criar Conta
              </button>
              <button
                type="button"
                onClick={() => switchAuthTab('login')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow'
                    : 'text-indigo-300 hover:text-white'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => switchAuthTab('admin')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  mode === 'admin'
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'text-indigo-300 hover:text-cyan-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            </div>
          )}

          <div className="mb-5">
            <h1 className="font-display font-extrabold text-2xl text-white">
              {mode === 'login' && 'Entrar na sua escola'}
              {mode === 'register' && 'Criar sua conta por e-mail'}
              {mode === 'forgot' && 'Recuperar acesso'}
              {mode === 'admin' && 'Painel do Criador (Admin)'}
            </h1>
            <p className="text-sm text-indigo-200/80 mt-1.5">
              {mode === 'login' && 'Acesse suas aulas, progresso e certificados com e-mail e senha.'}
              {mode === 'register' &&
                (isCheckoutFlow
                  ? 'Crie sua conta em segundos para ir direto ao checkout seguro do Mercado Pago (R$ 29,90/mês).'
                  : 'Cadastre-se gratuitamente com seu e-mail e teste as 3 primeiras aulas do Nível A1 agora mesmo.')}
              {mode === 'forgot' && 'Informe seu e-mail cadastrado para receber instruções de recuperação.'}
              {mode === 'admin' &&
                'Acesso restrito ao criador do curso para gerenciar aulas, criação em massa, alunos e pagamentos.'}
            </p>
          </div>

          {mode === 'register' && !isCheckoutFlow && (
            <div className="mb-5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Amostra grátis liberada:</strong> você testa as <strong>3 primeiras aulas do Nível A1</strong>{' '}
                sem cartão e assina por <strong>R$ 29,90/mês</strong> quando quiser liberar tudo.
              </span>
            </div>
          )}

          {isCheckoutFlow && mode !== 'forgot' && (
            <div className="mb-5 rounded-xl bg-amber-400/15 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-100 flex items-start gap-2">
              <CreditCard className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                Após entrar ou criar sua conta, você será direcionado <strong>automaticamente ao Checkout</strong> do
                Plano Mensal (R$ 29,90/mês).
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-4 py-3 text-sm text-cyan-100">
              {info}
            </div>
          )}

          {/* Primary Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-indigo-100 mb-1.5">Nome completo</label>
                <div className="relative">
                  <User className="w-4 h-4 text-indigo-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome completo"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 focus:border-violet-400 focus:outline-none text-sm text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-indigo-100 mb-1.5">
                {mode === 'admin' ? 'E-mail do Criador' : 'E-mail'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-indigo-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'admin' ? 'seu-email-admin@dominio.com' : 'voce@exemplo.com.br'}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 focus:border-violet-400 focus:outline-none text-sm text-white"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-indigo-100">Senha</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => navigate('/forgot-password')}
                      className="text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-indigo-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'admin' ? 'Digite sua senha de acesso' : 'Mínimo 6 caracteres'}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 focus:border-violet-400 focus:outline-none text-sm text-white"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || googleBusy}
              className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all cursor-pointer shadow-lg disabled:opacity-60 ${
                mode === 'admin'
                  ? 'bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white shadow-cyan-900/35'
                  : isCheckoutFlow
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140F33] shadow-amber-500/25'
                    : 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white shadow-violet-900/40'
              }`}
            >
              {busy
                ? 'Processando...'
                : mode === 'admin'
                  ? 'Entrar no Painel Criador'
                  : mode === 'register'
                    ? isCheckoutFlow
                      ? 'Criar Conta e Ir para Checkout →'
                      : 'Criar Conta Grátis (3 Aulas A1)'
                    : mode === 'login'
                      ? isCheckoutFlow
                        ? 'Entrar e Ir para Checkout →'
                        : 'Entrar com E-mail'
                      : 'Enviar Instruções'}
            </button>
          </form>

          {/* Secondary Google Auth Option (non-admin only) */}
          {(mode === 'login' || mode === 'register') && (
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-indigo-400/20" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300/70">
                  ou acesse com Google
                </span>
                <div className="h-px flex-1 bg-indigo-400/20" />
              </div>
              <button
                type="button"
                disabled={googleBusy || busy}
                onClick={handleGoogleAuth}
                className="w-full py-3 px-4 rounded-xl bg-white/95 hover:bg-white disabled:opacity-60 text-slate-900 font-semibold text-sm flex items-center justify-center gap-2.5 shadow transition-colors cursor-pointer"
              >
                <GoogleGlyph />
                <span>{googleBusy ? 'Conectando...' : 'Continuar com Google'}</span>
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="mt-6 text-center text-xs text-indigo-200/80">
              Lembrou sua senha?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-amber-300 font-semibold hover:text-amber-200 cursor-pointer"
              >
                Voltar ao login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
