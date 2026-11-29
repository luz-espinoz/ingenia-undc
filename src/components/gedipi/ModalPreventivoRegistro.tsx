import React, { useEffect, useState } from 'react';
import { Info, Phone, Mail, UserCog, ArrowRight, X, ShieldCheck } from 'lucide-react';
import { Usuario } from '../../types';
import { proyectosApi, PerfilUsuarioDetalle } from '../../services/proyectosApi';

interface ModalPreventivoRegistroProps {
  isOpen: boolean;
  currentUser: Usuario;
  originalidadPct?: number;
  similitudPct?: number;
  onActualizarDatos: () => void;
  onAceptar: () => void;
  onCancelar?: () => void;
  refreshTrigger?: number;
}

export const ModalPreventivoRegistro: React.FC<ModalPreventivoRegistroProps> = ({
  isOpen,
  currentUser,
  originalidadPct,
  similitudPct,
  onActualizarDatos,
  onAceptar,
  onCancelar,
  refreshTrigger = 0
}) => {
  const [perfil, setPerfil] = useState<PerfilUsuarioDetalle | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    proyectosApi
      .fetchPerfil()
      .then(res => {
        if (mounted && res?.perfil) setPerfil(res.perfil);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isOpen, refreshTrigger]);

  if (!isOpen) return null;

  const emailActual = perfil?.email || currentUser.email || 'Sin correo registrado';
  const celularActual = perfil?.celular || (currentUser as any).celular || 'Sin celular registrado';

  return (
    <div className="fixed inset-0 z-[9995] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Cabecera */}
        <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Info className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-wide uppercase">INFORMACIÓN</h3>
              <p className="text-[11px] font-medium text-blue-100">Requisitos previos al envío</p>
            </div>
          </div>
          {onCancelar && (
            <button
              type="button"
              onClick={onCancelar}
              aria-label="Cerrar aviso"
              className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-200">
          {/* Badge verde */}
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>✓ Título aprobado</span>
            </span>
            {originalidadPct !== undefined && (
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-emerald-700 border border-emerald-200">
                {originalidadPct}% Original ({similitudPct ?? 0}% Sim.)
              </span>
            )}
          </div>

          {/* Texto central de 2 líneas claras */}
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[13px]">
            Para solicitar su asesor, deberá presentar en <strong>Mesa de Partes Virtual</strong>: 1) F.U.T. firmado, 2) Formato 01 firmado y 3) Grado de Bachiller o Historial Académico en PDF.
          </p>

          {/* Bloque de correo y celular */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
            <div className="space-y-1">
              <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#0b5394] dark:text-sky-400" />
                <span>{emailActual}</span>
              </p>
              <p className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{celularActual}</span>
              </p>
            </div>
            {!perfil?.celular && (
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[10px] self-start sm:self-center">
                Verificar celular
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onActualizarDatos}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold inline-flex items-center gap-1.5 transition-colors text-xs"
            >
              <UserCog className="w-4 h-4" />
              <span>Actualizar datos</span>
            </button>

            <button
              type="button"
              onClick={onAceptar}
              className="px-5 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors text-xs"
            >
              <span>Aceptar y continuar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
