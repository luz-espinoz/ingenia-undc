import React from 'react';
import { X, UserCheck } from 'lucide-react';
import { SolicitudesUsuarioUiPanel } from './SolicitudesUsuarioUiPanel';

interface AprobacionUsuarioGedipiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AprobacionUsuarioGedipiModal: React.FC<AprobacionUsuarioGedipiModalProps> = ({
  isOpen,
  onClose
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh]">
        <div className="bg-[#0b5394] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold tracking-wide">
                Solicitudes de Usuario — Unidad de Investigación
              </h3>
              <p className="text-xs text-sky-100">
                Revisión de solicitudes derivadas por Mesa de Partes y emisión de credenciales
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          <SolicitudesUsuarioUiPanel />
        </div>
      </div>
    </div>
  );
};
