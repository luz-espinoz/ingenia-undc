import React from 'react';
import { Usuario } from '../../types';
import { EstudianteGedipiPortal } from './EstudianteGedipiPortal';

interface TesistaDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const STEPS_TESISTA = [
  { id: 'est-mis-proyectos', codigo: '01', titulo: 'MIS PROYECTOS', fase: 'Seguimiento' },
  { id: 'est-nuevo-proyecto', codigo: '02', titulo: 'INICIAR UN NUEVO PROYECTO', fase: 'Registro' },
  { id: 'est-presentar-proyecto', codigo: '03', titulo: 'PRESENTAR PROYECTO', fase: 'Anteproyecto' },
  { id: 'est-presentar-parcial', codigo: '04', titulo: 'PRESENTAR INFORME PARCIAL', fase: 'Avances' },
  { id: 'est-presentar-final', codigo: '05', titulo: 'PRESENTAR INFORME FINAL', fase: 'Sustentación' }
];

export const TesistaDashboard: React.FC<TesistaDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  return (
    <EstudianteGedipiPortal
      currentUser={currentUser}
      activeSection={activeStepId}
      onSelectSection={sec => onSelectStepId?.(sec)}
    />
  );
};
