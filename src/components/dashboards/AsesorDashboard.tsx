import React from 'react';
import { Usuario } from '../../types';
import { DocentePortalView } from './DocentePortalView';

interface AsesorDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const AsesorDashboard: React.FC<AsesorDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  return (
    <DocentePortalView
      currentUser={currentUser}
      activeSection={activeStepId}
      onSelectSection={sec => onSelectStepId?.(sec)}
    />
  );
};
