import React from 'react';
import { RolUsuario, Usuario } from '../../types';
import { LogisticaDashboard } from '../dashboards/LogisticaDashboard';

interface ProcesoFinfoViewProps {
  initialSubseccion?: 'ceplan' | 'siaf' | 'trazabilidad';
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onSwitchUserRole?: (rol: RolUsuario) => void;
}

export const ProcesoFinfoView: React.FC<ProcesoFinfoViewProps> = ({
  currentUser,
  onOpenSTDBandeja
}) => {
  return (
    <LogisticaDashboard
      currentUser={currentUser}
      onOpenFinfo={() => {}}
      onOpenSTDBandeja={onOpenSTDBandeja}
    />
  );
};
