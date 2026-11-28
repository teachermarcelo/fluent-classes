import React, { useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { AppLayout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CEFRLevel } from '../types/lms';

export function AccountSettingsPage() {
  const { dashboard, refreshDashboard } = useAuth();
  const profile = dashboard?.profile;

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState(profile?.weeklyGoalMinutes || 150);
  const [currentLevel, setCurrentLevel] = useState<CEFRLevel>(profile?.currentLevel || 'A1');
  const [saving, setSaving] = useState(false);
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
      setMessage('Configurações salvas com sucesso!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Configurações da Conta" subtitle="Gerencie seu perfil de estudante e suas metas semanais de estudo">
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

        <div className="rounded-3xl bg-[#15184B] border border-indigo-400/25 p-5 flex items-center gap-3 text-xs text-indigo-200/85">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            Seu progresso de aulas, vocabulário e certificados é salvo automaticamente na sua conta com privacidade protegida.
          </span>
        </div>
      </div>
    </AppLayout>
  );
}

