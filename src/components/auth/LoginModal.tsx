import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  ChevronRight,
  GraduationCap,
  Building,
  KeyRound
} from 'lucide-react';
import { UndcLogo } from '../common/UndcLogo';
import { Usuario, RolUsuario } from '../../types';
import { dbService } from '../../services/db';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: Usuario) => void;
  currentUser: Usuario;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  currentUser
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const allUsers = dbService.getUsers();

  if (!isOpen) return null;

  const handleStandardLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const found = allUsers.find(
      u => u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (found) {
      dbService.setCurrentUser(found);
      onLoginSuccess(found);
      setError('');
      onClose();
    } else {
      setError('Credenciales inválidas. Seleccione uno de los roles rápidos abajo.');
    }
  };

  const handleQuickRoleLogin = (user: Usuario) => {
    dbService.setCurrentUser(user);
    onLoginSuccess(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border-2 border-undc-accent/80 flex flex-col max-h-[90vh]">
        {/* Modal Top Header */}
        <div className="bg-undc-primary text-white p-6 relative flex flex-col items-center justify-center text-center border-b-4 border-undc-accent">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <UndcLogo size="lg" className="mb-2 ring-4 ring-undc-accent/50" />
          <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-wider font-serif">
            UNIVERSIDAD NACIONAL DE CAÑETE
          </h2>
          <p className="text-xs text-undc-accent font-semibold tracking-wide">
            Plataforma GEDIPI — Unidad de Investigación
          </p>
          <p className="text-[11px] text-white/70 max-w-md mt-1">
            Sistema Oficial de Gestión de Titulación y Ferias de Investigación FINFO
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Quick Access Grid (For evaluation and testing) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-undc-primary" />
                Acceso Rápido por Rol Institucional (1 Clic)
              </h4>
              <span className="text-[10px] text-undc-secondary font-bold bg-blue-50 px-2 py-0.5 rounded">
                9 Roles Disponibles
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {allUsers.map(user => {
                const isActive = currentUser.id === user.id;
                return (
                  <button
                    key={user.id}
                    onClick={() => handleQuickRoleLogin(user)}
                    className={`p-2.5 rounded-xl text-left border transition-all flex items-center justify-between group ${
                      isActive
                        ? 'border-undc-accent bg-amber-50/50 ring-2 ring-undc-accent'
                        : 'border-slate-200 hover:border-undc-primary hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {user.rol}
                        </span>
                        {isActive && (
                          <span className="text-[9px] bg-undc-primary text-white font-extrabold px-1.5 py-0.2 rounded">
                            ACTIVO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-undc-secondary font-medium truncate">
                        {user.nombre}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-undc-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Institutional Login Form Separator */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider absolute">
              O ingresar con credenciales UNDC
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleStandardLogin} className="space-y-3.5 text-xs">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Correo Institucional (@undc.edu.pe):
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  placeholder="usuario@undc.edu.pe"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-undc-primary/40 focus:border-undc-primary outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Contraseña Institucional:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-undc-primary/40 focus:border-undc-primary outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow"
            >
              <KeyRound className="w-4 h-4 text-undc-accent" />
              <span>Iniciar Sesión en GEDIPI</span>
            </button>
          </form>

          {/* Footer Security Note */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>
              Acceso protegido bajo la Política de Seguridad de la Información y Trámite Documentario de la UNDC.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

