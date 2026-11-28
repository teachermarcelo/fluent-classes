import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Download, GraduationCap, Printer, Search, ShieldCheck, XCircle } from 'lucide-react';
import { AppLayout, BrandLogo } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CertificateRecord } from '../types/lms';
import { downloadCertificatePdf } from '../utils/certificatePdf';

function CertificateSheet({ cert }: { cert: CertificateRecord }) {
  return (
    <div className="certificate-print-sheet rounded-3xl bg-gradient-to-br from-[#0E1630] via-[#0A1024] to-[#070B19] border-2 border-violet-500/45 p-8 sm:p-12 text-center space-y-6 shadow-2xl">
      <div className="flex items-center justify-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-[0.25em]">
        <GraduationCap className="w-5 h-5" />
        <span>FLUENT IMMERSION • DIGITAL COMPLETION CERTIFICATE</span>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-slate-400">Certificamos que</p>
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white">{cert.studentName}</h2>
        <p className="text-sm text-slate-300 max-w-xl mx-auto">
          concluiu com êxito o programa <strong className="text-white">{cert.courseName}</strong> (Nível CEFR{' '}
          <strong className="text-cyan-300">{cert.cefrLevel}</strong>), cumprindo carga horária de{' '}
          <strong className="text-white">{cert.workloadHours} horas</strong> e aprovação na avaliação final de 40
          questões com aproveitamento de <strong className="text-emerald-300">{cert.examScore}%</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto pt-4 border-t border-slate-800 text-xs">
        <div>
          <div className="text-slate-500 uppercase">Data de Emissão</div>
          <div className="font-mono text-slate-200 mt-1">
            {new Date(cert.issuedAt).toLocaleDateString('pt-BR')}
          </div>
        </div>
        <div>
          <div className="text-slate-500 uppercase">Código Verificador</div>
          <div className="font-mono text-cyan-300 font-bold mt-1">{cert.verificationCode}</div>
        </div>
        <div>
          <div className="text-slate-500 uppercase">Carga Horária</div>
          <div className="font-mono text-slate-200 mt-1">{cert.workloadHours} horas</div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 max-w-xl mx-auto pt-4 border-t border-slate-800/80">
        Aviso de transparência: este documento é um certificado interno de conclusão de nível emitido pela escola
        digital FLUENT IMMERSION. Não substitui certificações internacionais oficiais externas (como Cambridge, TOEFL ou
        IELTS).
      </p>
    </div>
  );
}

export function CertificatesPage({ publicMode = false, initialCode = '' }: { publicMode?: boolean; initialCode?: string }) {
  const { dashboard, navigate } = useAuth();
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);
  const [codeInput, setCodeInput] = useState(initialCode);
  const [verifiedCert, setVerifiedCert] = useState<CertificateRecord | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const runVerification = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setVerifying(true);
    setVerifyError(null);
    setVerifiedCert(null);
    try {
      const res = await apiRequest<{ valid: boolean; certificate: CertificateRecord }>(
        `/api/certificates/verify/${encodeURIComponent(clean)}`,
        { token: null }
      );
      setVerifiedCert(res.certificate);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Código não encontrado.');
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (initialCode) runVerification(initialCode);
  }, [initialCode]);

  const verifierBlock = (
    <div className="rounded-3xl bg-[#0D1429] border border-slate-800 p-6 sm:p-8 space-y-5">
      <div>
        <div className="font-mono text-xs uppercase text-cyan-400">VALIDAÇÃO PÚBLICA DE AUTENTICIDADE</div>
        <h2 className="font-display font-bold text-2xl text-white mt-1">Verificar Certificado Fluent Immersion</h2>
        <p className="text-sm text-slate-400 mt-1">
          Insira o código único impresso no certificado (ex: FI-A1-XXXXXXXX) para confirmar autenticidade em tempo real.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runVerification(codeInput);
        }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Digite o código de verificação..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#070B19] border border-slate-700 focus:border-violet-500 focus:outline-none text-sm font-mono text-white uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={verifying}
          className="px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
        >
          {verifying ? 'Consultando...' : 'Validar Código'}
        </button>
      </form>

      {verifyError && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex items-center gap-3 text-sm text-rose-200">
          <XCircle className="w-5 h-5 shrink-0" />
          <span>{verifyError}</span>
        </div>
      )}

      {verifiedCert && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex items-center gap-3 text-sm text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Certificado autêntico e válido na base oficial da Fluent Immersion.</span>
          </div>
          <CertificateSheet cert={verifiedCert} />
        </div>
      )}
    </div>
  );

  if (publicMode) {
    return (
      <div className="min-h-screen bg-[#070B19] text-slate-100">
        <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 flex items-center justify-between max-w-6xl mx-auto">
          <BrandLogo onClick={() => navigate('/')} />
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm text-slate-400 hover:text-white cursor-pointer"
          >
            Voltar ao início
          </button>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-10">{verifierBlock}</main>
      </div>
    );
  }

  const certs = dashboard?.certificates || [];

  const passScore = dashboard?.adminSettings.minExamPassScore || 60;

  return (
    <AppLayout
      title="Meus Certificados"
      subtitle={`Certificados em PDF emitidos automaticamente ao atingir nota mínima de ${passScore}% no Exame Final de cada nível CEFR`}
    >
      <div className="space-y-6">
        {selectedCert && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="text-sm text-indigo-300 hover:text-white cursor-pointer"
              >
                Fechar visualização
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadCertificatePdf(selectedCert)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Baixar PDF Oficial
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
              </div>
            </div>
            <CertificateSheet cert={selectedCert} />
          </div>
        )}

        <div className="rounded-3xl bg-[#131645] border border-indigo-400/25 p-6 no-print">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-400" />
            Certificados Conquistados ({certs.length})
          </h2>

          {certs.length === 0 ? (
            <div className="rounded-2xl bg-[#0D1036] border border-indigo-400/20 p-8 text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-indigo-400/60 mx-auto" />
              <p className="text-sm text-indigo-200/85">
                Você ainda não emitiu certificados. Conclua o Exame Final de qualquer nível (40 questões) com nota igual
                ou superior a <strong>{passScore}%</strong> para gerar e baixar seu certificado em PDF na hora.
              </p>
              <button
                type="button"
                onClick={() => navigate('/exams')}
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
              >
                Ir para Avaliações
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certs.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-[#0D1036] border border-violet-400/35 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="font-mono text-xs text-cyan-300">
                      NÍVEL {c.cefrLevel} • {c.verificationCode}
                    </div>
                    <h3 className="font-display font-bold text-lg text-white mt-1">{c.courseName}</h3>
                    <p className="text-xs text-indigo-300 mt-1">
                      Nota: {c.examScore}% • Carga horária: {c.workloadHours}h • Emitido em{' '}
                      {new Date(c.issuedAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => downloadCertificatePdf(c)}
                      className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-105 text-[#140D33] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Baixar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCert(c)}
                      className="py-2.5 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Visualizar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="no-print">{verifierBlock}</div>
      </div>
    </AppLayout>
  );
}
