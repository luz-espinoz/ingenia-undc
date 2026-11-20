import React from 'react';
import { Usuario } from '../../types';
import { DocenteGedipiPortal } from './DocenteGedipiPortal';

interface JuradoDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const JuradoDashboard: React.FC<JuradoDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  return (
    <DocenteGedipiPortal
      currentUser={currentUser}
      activeSection={activeStepId}
      onSelectSection={sec => onSelectStepId?.(sec)}
    />
  );
};
