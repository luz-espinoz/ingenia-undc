import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, ShieldAlert } from 'lucide-react';
import { dbService } from '../../services/db';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: ''
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado durante el renderizado de la interfaz.'
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary INGENIA UNDC] Excepción capturada:', error, errorInfo);
  }

  private handleRestoreAndReload = () => {
    try {
      dbService.resetToInitialData();
    } catch {
      localStorage.clear();
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#06162e] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white text-slate-900 rounded-2xl shadow-2xl border-2 border-[#d4af37] overflow-hidden">
            <div className="bg-gradient-to-r from-[#0b3d91] to-[#072459] px-6 py-5 border-b-2 border-[#d4af37] flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#d4af37]/20 border border-[#d4af37] flex items-center justify-center text-[#d4af37]">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#d4af37]">
                  Universidad Nacional de Cañete • Protección SRE
                </p>
                <h1 className="text-base font-extrabold text-white">
                  Modo de Recuperación Automática del Sistema
                </h1>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 space-y-1">
                  <p className="font-bold">
                    Se detectó una inconsistencia temporal en los datos locales del navegador.
                  </p>
                  <p className="text-amber-700 font-mono text-[11px] break-all">
                    Detalle técnico: {this.state.errorMessage}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Para proteger la integridad de los expedientes de Titulación y Ferias FINFO, puede restaurar el almacén de datos a su estado institucional verificado y recargar la plataforma.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors"
                >
                  Reintentar Carga
                </button>
                <button
                  type="button"
                  onClick={this.handleRestoreAndReload}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0b3d91] hover:bg-[#072459] text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <RotateCcw className="w-4 h-4 text-[#d4af37]" />
                  <span>Restaurar Sistema y Recargar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

