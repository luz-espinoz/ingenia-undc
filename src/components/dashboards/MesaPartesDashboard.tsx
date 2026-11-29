import React from 'react';
import { Usuario } from '../../types';
import { MesaPartesBandejaTabla } from '../gedipi/MesaPartesBandejaTabla';

interface MesaPartesDashboardProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const MesaPartesDashboard: React.FC<MesaPartesDashboardProps> = ({
  currentUser,
  activeStepId
}) => {
  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Mesa de Partes Virtual
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Revise los documentos adjuntos de cada solicitud y derívelos a la Unidad de Investigación o registre observaciones.
        </p>
      </div>

      <MesaPartesBandejaTabla
        currentUser={currentUser}
        activeSection={activeStepId}
      />
    </div>
  );
};
