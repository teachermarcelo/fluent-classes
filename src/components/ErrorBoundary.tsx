import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
  detailHint?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      friendlyMessage: 'Ocorreu um erro inesperado ao carregar a plataforma.',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendlyMessage = 'Ocorreu um erro inesperado ao sincronizar seus dados.';
    let detailHint: string | undefined;

    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed && parsed.operationType) {
          if (parsed.error?.toLowerCase().includes('permission')) {
            friendlyMessage =
              'Sua conta não tem permissão para esta operação no banco de dados Firebase.';
            detailHint = 'Faça login novamente com sua conta Google verificada para restaurar o acesso.';
          } else {
            friendlyMessage = 'Não foi possível sincronizar os dados com o Cloud Firestore.';
            detailHint = 'Verifique sua conexão com a internet e tente novamente.';
          }
        }
      } catch {
        friendlyMessage = 'Algo saiu do esperado nesta tela.';
        detailHint = 'Você pode recarregar a página ou voltar para a página inicial.';
      }
    }

    return {
      hasError: true,
      friendlyMessage,
      detailHint,
    };
  }

  componentDidCatch(error: Error) {
    console.error('FLUENT IMMERSION ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0D2C] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#15184B] border border-indigo-400/25 p-8 shadow-2xl text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-white">
                Ops! Precisamos recarregar esta tela
              </h1>
              <p className="text-sm text-indigo-100/80 mt-2">{this.state.friendlyMessage}</p>
              {this.state.detailHint && (
                <p className="text-xs text-indigo-300/80 mt-2">{this.state.detailHint}</p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Recarregar
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/';
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Início
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
