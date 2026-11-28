import React, { useState } from 'react';
import { CheckCircle2, Database, Save, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import {
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  isFirebaseConfigured,
} from '../lib/firebase';
import type { CEFRLevel } from '../types/lms';

export function AccountSettingsPage() {
  const { dashboard, refreshDashboard, firebaseUser, isFirebaseSynced, loginWithGoogle } = useAuth();
  const profile = dashboard?.profile;

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState(profile?.weeklyGoalMinutes || 150);
  const [currentLevel, setCurrentLevel] = useState<CEFRLevel>(profile?.currentLevel || 'A1');
  const [saving, setSaving] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: { fullName, weeklyGoalMinutes, currentLevel },
      });
      await refreshDashboard();
      setMessage('Configurações salvas e sincronizadas com sucesso!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectGoogle = async () => {
    setLinkingGoogle(true);
    setMessage(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Não foi possível conectar com Google/Firebase.');
    } finally {
      setLinkingGoogle(false);
    }
  };

  return (
    <AppLayout title="Configurações da Conta" subtitle="Gerencie seu perfil de estudante, metas semanais e sincronização Firebase">
      <div className="max-w-3xl space-y-6">
        <form onSubmit={handleSave} className="rounded-3xl bg-[#15184B] border border-indigo-400/25 p-6 sm:p-8 space-y-5">
          <h2 className="font-display font-bold text-xl text-white">Perfil & Metas de Estudo</h2>

          {message && (
            <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 p-3.5 text-sm text-cyan-100">
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-indigo-100 mb-1.5">Nome completo (usado nos certificados)</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-indigo-100 mb-1.5">E-mail da conta</label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B0D2C]/60 border border-indigo-400/20 text-sm text-indigo-300/70"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-indigo-100 mb-1.5">Meta semanal de estudo (minutos)</label>
              <input
                type="number"
                min={30}
                max={1200}
                value={weeklyGoalMinutes}
                onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 text-sm text-white tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-indigo-100 mb-1.5">Nível CEFR em foco</label>
              <select
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value as CEFRLevel)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#0B0D2C] border border-indigo-400/30 text-sm text-white"
              >
                {profile.unlockedLevels.map((lv) => (
                  <option key={lv} value={lv}>
                    Nível {lv} (Desbloqueado)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
          </button>
        </form>

        <div className="rounded-3xl bg-[#15184B] border border-indigo-400/25 p-6 space-y-3 text-xs text-indigo-200/85">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Database className="w-4 h-4 text-amber-300" />
              <span>Banco de Dados em Nuvem (Firebase Cloud Firestore + LGPD)</span>
            </div>
            {isFirebaseSynced && firebaseUser && (
              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Sincronizado em tempo real
              </span>
            )}
          </div>
          <p>
            Projeto Firebase ativo:{' '}
            <strong className="text-white">{isFirebaseConfigured ? FIREBASE_PROJECT_ID : 'Não configurado'}</strong>
            {' · '}Banco Firestore:{' '}
            <code className="text-amber-300">{FIREBASE_DATABASE_ID}</code>.
          </p>
          {!firebaseUser && (
            <div className="pt-1">
              <button
                type="button"
                disabled={linkingGoogle}
                onClick={handleConnectGoogle}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition-colors cursor-pointer"
              >
                {linkingGoogle ? 'Conectando...' : 'Conectar conta Google para sincronizar no Cloud Firestore'}
              </button>
            </div>
          )}
          <div className="flex items-center gap-2 text-emerald-300 pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Isolamento rigoroso por estudante via Regras de Segurança do Firestore e conformidade LGPD.</span>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
