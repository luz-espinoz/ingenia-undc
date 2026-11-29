import React from 'react';
import { ArrowRightLeft, Inbox } from 'lucide-react';
import { Usuario } from '../../types';
import { MesaPartesBandejaTabla } from '../gedipi/MesaPartesBandejaTabla';
import { STDBandejaView } from '../views/STDBandejaView';

interface MesaPartesDashboardProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
  onSelectExpediente?: (expedienteId: string, etapaOverride?: number) => void;
}

export const MesaPartesDashboard: React.FC<MesaPartesDashboardProps> = ({
  currentUser,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId,
  onSelectExpediente
}) => {
  const isDerivacionView = activeStepId === 'mp-derivacion-std';

  const handleOpenDerivacion = () => {
    if (onSelectStepId) {
      onSelectStepId('mp-derivacion-std');
    } else {
      onOpenSTDBandeja();
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isDerivacionView ? 'Módulo de Derivación (STD)' : 'Mesa de Partes Virtual'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isDerivacionView
              ? 'Gestione proveídos, derivaciones entre áreas (Unidad de Investigación, Decanato, Biblioteca) y hojas de ruta STD.'
              : 'Revise los documentos adjuntos de cada solicitud y derívelos a la Unidad de Investigación o registre observaciones.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDerivacionView ? (
            <button
              type="button"
              onClick={() => onSelectStepId?.('mp-ingresos')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Inbox className="w-3.5 h-3.5" />
              Volver a Bandeja de Ingresos
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenDerivacion}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0b5394] text-white hover:bg-[#094378] transition-colors shadow-xs"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Ir a Módulo de Derivación
            </button>
          )}
        </div>
      </div>

      {isDerivacionView ? (
        <STDBandejaView
          currentUser={currentUser}
          onSelectExpediente={onSelectExpediente}
          onOpenBandejaIngresos={() => onSelectStepId?.('mp-ingresos')}
        />
      ) : (
        <MesaPartesBandejaTabla
          currentUser={currentUser}
          activeSection={activeStepId}
        />
      )}
    </div>
  );
};
