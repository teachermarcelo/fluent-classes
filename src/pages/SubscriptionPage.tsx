import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { PaymentTransaction } from '../types/lms';

interface MpConfigStatus {
  configured: boolean;
  webhookConfigured: boolean;
  planLinked: boolean;
  env: 'sandbox' | 'production';
  priceBrl: number;
  billingCycle: string;
  acceptedMethods?: string[];
}

export function SubscriptionPage({
  returnState,
  autoCheckout = false,
}: {
  returnState?: 'success' | 'pending';
  autoCheckout?: boolean;
}) {
  const { dashboard, profile, refreshDashboard } = useAuth();
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [mpStatus, setMpStatus] = useState<MpConfigStatus | null>(null);
  const [payerEmail, setPayerEmail] = useState<string>(profile?.email || '');
  const [paymentMode, setPaymentMode] = useState<'checkout_pro' | 'recurring'>('checkout_pro');
  const [checkoutLink, setCheckoutLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [autoTriggered, setAutoTriggered] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('checkoutError');
  });
  const [notice, setNotice] = useState<string | null>(null);

  const sub = dashboard?.subscription;
  const price = mpStatus?.priceBrl || dashboard?.adminSettings.membershipPriceBrl || 29.9;
  const isSubscribed = sub?.status === 'active' || sub?.status === 'authorized';

  useEffect(() => {
    if (profile?.email && !payerEmail) {
      setPayerEmail(profile.email);
    }
  }, [profile?.email]);

  const loadSubscriptionData = async () => {
    const [hist, cfg] = await Promise.all([
      apiRequest<{ transactions: PaymentTransaction[] }>('/api/subscriptions/history').catch(() => ({
        transactions: [],
      })),
      apiRequest<MpConfigStatus>('/api/subscriptions/config-status').catch(() => null),
    ]);
    setTransactions(hist.transactions || []);
    if (cfg) setMpStatus(cfg);
  };

  useEffect(() => {
    loadSubscriptionData();
  }, [dashboard?.subscription?.status]);

  // Automatically verify real payment status on server when returning from Mercado Pago (PIX, Boleto, Card or Preapproval)
  useEffect(() => {
    if (!returnState) return;
    const params = new URLSearchParams(window.location.search);
    const returnedPaymentId = params.get('payment_id') || params.get('collection_id') || undefined;
    if (returnedPaymentId || sub?.mpPreapprovalId) {
      void handleSyncStatus(true, returnedPaymentId);
    }
  }, [returnState, sub?.mpPreapprovalId]);

  const handleCheckout = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setCheckoutLink(null);
    try {
      const res = await apiRequest<{
        configured: boolean;
        checkoutUrl?: string;
        preapprovalId?: string;
        env?: string;
      }>('/api/subscriptions/checkout', {
        method: 'POST',
        body: {
          payerEmail: payerEmail.trim() || profile?.email,
          paymentMode,
        },
      });

      if (res.checkoutUrl && /^https:\/\//i.test(res.checkoutUrl)) {
        setCheckoutLink(res.checkoutUrl);
        setNotice(
          paymentMode === 'checkout_pro'
            ? 'Checkout Mercado Pago (PIX, Boleto, Cartão e Saldo) gerado! Redirecionando...'
            : 'Link de assinatura mensal recorrente criado no Mercado Pago! Redirecionando...'
        );
        await refreshDashboard();
        try {
          if (window.top && window.top !== window) {
            window.top.location.href = res.checkoutUrl;
          } else {
            window.location.href = res.checkoutUrl;
          }
        } catch {
          // Explicit anchor button remains visible below
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar checkout do Mercado Pago.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (autoCheckout && !autoTriggered && !isSubscribed && profile?.email) {
      setAutoTriggered(true);
      void handleCheckout();
    }
  }, [autoCheckout, autoTriggered, isSubscribed, profile?.email]);

  const handleSyncStatus = async (silent = false, paymentIdOverride?: string) => {
    setSyncing(true);
    if (!silent) {
      setError(null);
      setNotice(null);
    }
    try {
      const res = await apiRequest<{ synced: boolean; status: string; message?: string }>(
        '/api/subscriptions/sync',
        {
          method: 'POST',
          body: paymentIdOverride ? { paymentId: paymentIdOverride } : {},
        }
      );
      await Promise.all([refreshDashboard(), loadSubscriptionData()]);
      if (!silent) {
        if (res.status === 'active' || res.status === 'authorized') {
          setNotice('Pagamento confirmado pelo Mercado Pago! Seu acesso total está ativo.');
        } else if (res.message) {
          setNotice(res.message);
        } else {
          setNotice(`Status consultado no Mercado Pago: ${res.status.toUpperCase()}.`);
        }
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Não foi possível verificar o status no Mercado Pago.');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiRequest('/api/subscriptions/cancel', { method: 'POST' });
      setNotice('Assinatura cancelada com sucesso. Não haverá novas cobranças.');
      await Promise.all([refreshDashboard(), loadSubscriptionData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cancelar assinatura.');
    } finally {
      setBusy(false);
    }
  };

  const statusLabels: Record<string, { label: string; tone: string }> = {
    active: { label: 'Ativa • Acesso Total', tone: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/45' },
    authorized: { label: 'Autorizada • Mensal', tone: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/45' },
    pending: { label: 'Aguardando Confirmação', tone: 'text-amber-200 bg-amber-500/20 border-amber-400/45' },
    past_due: { label: 'Pagamento Pendente (Carência)', tone: 'text-orange-200 bg-orange-500/20 border-orange-400/45' },
    cancelled: { label: 'Cancelada', tone: 'text-rose-200 bg-rose-500/20 border-rose-400/45' },
    paused: { label: 'Pausada', tone: 'text-indigo-200 bg-indigo-500/20 border-indigo-400/40' },
    none: { label: 'Sem Assinatura Ativa', tone: 'text-indigo-200 bg-[#1F2466] border-indigo-400/30' },
  };
  const currentStatus = statusLabels[sub?.status || 'none'] || statusLabels.none;

  return (
    <AppLayout
      title="Minha Assinatura"
      subtitle={`FLUENT IMMERSION MEMBERSHIP • R$ ${price.toFixed(2).replace('.', ',')}/mês via PIX, Boleto, Cartão ou Saldo Mercado Pago`}
    >
      <div className="space-y-6 max-w-4xl">
        {returnState === 'success' && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-5 flex items-start gap-3 text-sm text-emerald-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong>Retorno do Mercado Pago recebido!</strong> Consultamos automaticamente o servidor do Mercado Pago
              para confirmar seu pagamento (PIX, Boleto ou Cartão). Caso ainda apareça pendente, clique em "Verificar Status Agora".
            </div>
          </div>
        )}

        {returnState === 'pending' && (
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-5 flex items-start gap-3 text-sm text-amber-100">
            <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Pagamento em processamento (PIX ou Boleto).</strong> Assim que o Mercado Pago compensar o pagamento,
              sua conta será liberada automaticamente ou ao clicar em "Verificar Status Agora".
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 p-4 flex items-start gap-3 text-sm text-rose-100">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="rounded-2xl bg-cyan-500/15 border border-cyan-400/40 p-4 text-sm text-cyan-100">
            {notice}
          </div>
        )}

        {checkoutLink && (
          <div className="rounded-2xl bg-amber-400/15 border border-amber-400/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-amber-100">
              <strong>Checkout pronto!</strong> Se o redirecionamento não abriu automaticamente, clique no botão ao lado
              para pagar R$ {price.toFixed(2).replace('.', ',')} no Mercado Pago.
            </div>
            <a
              href={checkoutLink}
              target="_top"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-[#120F33] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
            >
              <span>Abrir Checkout Mercado Pago</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* Current Membership Card */}
        <div className="rounded-3xl bg-gradient-to-b from-[#201C64] to-[#141748] border border-violet-400/40 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-indigo-400/20">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-amber-300">
                <Crown className="w-4 h-4 fill-amber-400/30" />
                <span>PIX • BOLETO • CARTÃO DE CRÉDITO/DÉBITO • SALDO MP</span>
              </div>
              <h2 className="font-display font-extrabold text-2xl text-white mt-1.5">
                {sub?.planName || 'FLUENT IMMERSION MEMBERSHIP'}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${currentStatus.tone}`}>
                  Status: {currentStatus.label}
                </span>
                {mpStatus && (
                  <span className="text-xs font-mono text-indigo-300">
                    Ambiente: {mpStatus.env === 'sandbox' ? 'Sandbox (Teste)' : 'Produção'}
                  </span>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <div className="font-display font-extrabold text-4xl sm:text-5xl text-white tabular-nums">
                R$ {price.toFixed(2).replace('.', ',')}
                <span className="text-sm font-normal text-indigo-200">/mês</span>
              </div>
              <p className="text-xs text-emerald-300 font-semibold mt-1">
                Aprovação instantânea via PIX ou Cartão • Cancele quando quiser
              </p>
            </div>
          </div>

          {sub?.currentPeriodEnd && isSubscribed && (
            <div className="rounded-2xl bg-[#101340] border border-emerald-400/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-indigo-100">
              <span className="inline-flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-emerald-400" />
                <span>
                  Acesso válido até:{' '}
                  <strong className="text-white">
                    {new Date(sub.currentPeriodEnd).toLocaleDateString('pt-BR')}
                  </strong>
                </span>
              </span>
              {sub.mpPreapprovalId && (
                <span className="font-mono text-indigo-300">Ref MP: {sub.mpPreapprovalId}</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-indigo-50">
            {[
              'Todos os 6 níveis CEFR (A1 ao C2 — 360 aulas)',
              'Business English, Biblical English e Kids English (90 aulas)',
              'Exames finais de 40 questões e certificados verificáveis em PDF',
              'Assistente de IA, Flashcards SRS, Listening e Speaking Lab',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          {!isSubscribed ? (
            <form onSubmit={handleCheckout} className="space-y-5 pt-2">
              {/* Payment Mode Choice: Checkout Pro (PIX, Boleto, Card, Balance) vs Recurring Card */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-indigo-200">Escolha como prefere pagar:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('checkout_pro')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentMode === 'checkout_pro'
                        ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-lg shadow-emerald-950/30'
                        : 'bg-[#0F123B] border-indigo-400/25 text-indigo-200 hover:border-indigo-300/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-white">
                        PIX, Boleto, Cartão ou Saldo
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-200 text-[10px] font-bold uppercase">
                        Recomendado
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-200/85 mt-1.5 leading-relaxed">
                      Acesso completo por 30 dias com todos os meios liberados no Mercado Pago (PIX instantâneo, Boleto
                      bancário, Crédito, Débito e Saldo).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMode('recurring')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentMode === 'recurring'
                        ? 'bg-violet-500/20 border-violet-400 text-white shadow-lg shadow-violet-950/30'
                        : 'bg-[#0F123B] border-indigo-400/25 text-indigo-200 hover:border-indigo-300/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-white">
                        Cartão Recorrente Automático
                      </span>
                      <span className="px-2 py-0.5 rounded bg-violet-400/20 text-violet-200 text-[10px] font-bold uppercase">
                        Mensal
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-200/85 mt-1.5 leading-relaxed">
                      Cobrança automática todo mês no cartão de crédito via assinatura Mercado Pago (cancele em 1 clique).
                    </p>
                  </button>
                </div>
              </div>

              <div className="max-w-md">
                <label className="block text-xs font-semibold text-indigo-200 mb-1.5">
                  E-mail do pagador no Mercado Pago
                </label>
                <input
                  type="email"
                  required
                  value={payerEmail}
                  onChange={(e) => setPayerEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0F123B] border border-indigo-400/30 focus:border-amber-400 focus:outline-none text-sm text-white"
                />
                <p className="text-[11px] text-indigo-300/85 mt-1">
                  Use o e-mail para receber o comprovante e liberar seu acesso automaticamente.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-50 text-[#120F33] font-display font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/25"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {busy
                      ? 'Conectando ao Mercado Pago...'
                      : paymentMode === 'checkout_pro'
                        ? `Pagar com PIX, Boleto ou Cartão (R$ ${price.toFixed(2).replace('.', ',')})`
                        : `Assinar no Cartão Recorrente (R$ ${price.toFixed(2).replace('.', ',')}/mês)`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => handleSyncStatus(false)}
                  className="px-4 py-3.5 rounded-xl bg-[#20266A] hover:bg-[#2A3184] border border-indigo-400/35 text-indigo-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Verificando...' : 'Já Paguei — Verificar Status Agora'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={syncing}
                onClick={() => handleSyncStatus(false)}
                className="px-4 py-3 rounded-xl bg-[#20266A] hover:bg-[#2A3184] border border-indigo-400/35 text-indigo-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>Atualizar Status</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleCancel}
                className="px-5 py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-sm font-semibold cursor-pointer"
              >
                {busy ? 'Cancelando...' : 'Cancelar Assinatura'}
              </button>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-indigo-200/85">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              Pagamento oficial Mercado Pago (PIX, Boleto, Cartão e Saldo) com verificação segura no servidor
            </span>
          </div>
        </div>

        {/* Payment History */}
        <div className="rounded-3xl bg-[#15184B] border border-indigo-400/20 p-6 shadow-xl">
          <h3 className="font-display font-bold text-lg text-white mb-4">Histórico de Pagamentos</h3>
          {transactions.length === 0 ? (
            <p className="text-sm text-indigo-200/80">
              Nenhum pagamento confirmado registrado ainda. Quando seu pagamento via PIX, Boleto ou Cartão for aprovado
              pelo Mercado Pago, cada recibo aparecerá aqui automaticamente.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-indigo-400/20 text-indigo-300">
                    <th className="py-2.5 pr-4">ID Mercado Pago</th>
                    <th className="py-2.5 pr-4">Valor</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-400/15">
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 pr-4 font-mono text-indigo-100">{t.mpPaymentId}</td>
                      <td className="py-3 pr-4 font-mono text-white tabular-nums">
                        R$ {t.amountBrl.toFixed(2).replace('.', ',')}
                      </td>
                      <td className="py-3 pr-4 uppercase font-bold text-emerald-300">{t.status}</td>
                      <td className="py-3 text-indigo-300">
                        {new Date(t.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
