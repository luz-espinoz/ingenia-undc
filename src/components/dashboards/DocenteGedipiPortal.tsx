import React from 'react';
import { Usuario } from '../../types';
import { DocentePortalView } from './DocentePortalView';

export interface DocenteGedipiPortalProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

export const DocenteGedipiPortal: React.FC<DocenteGedipiPortalProps> = props => {
  return <DocentePortalView {...props} />;
};
