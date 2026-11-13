import React, { useState, useEffect } from 'react';
import {
  Users,
  ChevronDown,
  Award,
  Mail,
  FolderOpen,
  LogOut
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { NotificationDropdown } from '../notifications/NotificationDropdown';
import { dbService } from '../../services/db';

interface HeaderProps {
  currentUser: Usuario;
  onRoleChange: (newRole: RolUsuario) => void;
  onOpenLoginModal: () => void;
  onOpenSTDBandeja: () => void;
  onOpenBuzonCorreo?: () => void;
  onOpenGestionExpedientes?: () => void;
  onOpenCentroDocumentos?: () => void;
  onResetFactoryData?: () => void;
  codigoStdActivo?: string;
  onSelectExpediente?: (expedienteId: string) => void;
  onSelectStepId?: (stepId: string | null) => void;
  onLogout?: () => void;
}

const ROLES_DISPONIBLES: { rol: RolUsuario; desc: string; icon: string }[] = [
  { rol: 'Tesista', desc: 'Egresado solicitante de titulación y carga de avances', icon: '🎓' },
  { rol: 'Unidad de Investigación', desc: 'Dirección, supervisión reglamentaria y libros', icon: '🏛️' },
  { rol: 'Asesor / Coasesor', desc: 'Dirección metodológica y V°B° trimestral', icon: '👨‍🏫' },
  { rol: 'Jurado Evaluador', desc: 'Dictamen de proyecto, aptitud y defensa oral', icon: '⚖️' },
  { rol: 'Comité de Investigación', desc: 'Evaluación temática y propuesta de jurados', icon: '📑' },
  { rol: 'Decanato', desc: 'Resoluciones Decanales oficiales (5 R.D.)', icon: '📜' },
  { rol: 'Mesa de Partes (STD)', desc: 'Recepción FUT y derivación oficial', icon: '📥' },
  { rol: 'Biblioteca Central', desc: 'Validación metadatos y Constancia ALICIA/RENATI', icon: '📚' },
  { rol: 'OPP', desc: 'Presupuesto POI / CEPLAN y certificación CCP', icon: '📊' },
  { rol: 'DGA', desc: 'Aprobación de gasto y proveído de ferias FINFO', icon: '🏢' },
  { rol: 'Oficina de Abastecimiento', desc: 'Cotizaciones, OCS y fiscalización logística', icon: '📦' },
  { rol: 'Contabilidad / Tesorería', desc: 'Fases SIAF-SP: Compromiso, Devengado, Girado y Pago', icon: '💳' }
];

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onRoleChange,
  onOpenLoginModal,
  onOpenSTDBandeja,
  onOpenBuzonCorreo,
  onOpenCentroDocumentos,
  onSelectExpediente,
  onSelectStepId,
  onLogout
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [docsCount, setDocsCount] = useState<number>(() => dbService.getContadorTotalDocumentos());

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setDocsCount(dbService.getContadorTotalDocumentos());
    });
    return () => unsub();
  }, []);

  // Short name for user pill
  const shortName = currentUser.nombre.split(' ').slice(0, 3).join(' ');

  return (
    <header className="fixed top-0 left-0 right-0 min-h-[72px] py-2 px-4 flex items-center justify-between gap-3 border-b-4 border-[#d4af37] bg-[#0b3d91] z-50 shadow-xl select-none">
      {/* Left: UNDC Institutional Branding */}
      <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
        {/* Contenedor del logo con tamaño fijo y limpio (48px) */}
        <div className="w-12 h-12 min-w-[48px] rounded-full bg-white p-1 flex items-center justify-center shadow-sm overflow-hidden border-2 border-[#d4af37] flex-shrink-0">
          <img
            src="/logo-undc.png"
            alt="Escudo UNDC"
            className="w-full h-full object-contain filter drop-shadow-sm select-none"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/logo-undc.jpg';
            }}
          />
        </div>

        {/* Textos institucionales agrupados en columna compacta */}
        <div className="flex flex-col justify-center leading-tight">
          {/* Línea 1 (Título + Badge) */}
          <div className="flex items-center gap-2">
            <h1 className="text-base font-extrabold tracking-wide text-white whitespace-nowrap font-serif uppercase">
              UNIVERSIDAD NACIONAL DE CAÑETE
            </h1>
            <span className="text-[10px] px-2 py-0.5 rounded-full border border-[#d4af37] text-[#d4af37] font-semibold whitespace-nowrap bg-undc-accent/10">
              SUNEDU LICENCIADA
            </span>
          </div>

          {/* Línea 2 (Subtítulo en una sola fila limpia) */}
          <p className="text-xs text-amber-300 font-medium whitespace-nowrap mt-0.5 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block flex-shrink-0"></span>
            <span>Unidad de Investigación</span>
            <span className="text-white/40">•</span>
            <span>Gestión de Titulación y Ferias de Investigación (FINFO)</span>
          </p>
        </div>
      </div>

      {/* Right Controls: Exactly 4 Compact Elements (NO overflow scrollbar) */}
      <div className="flex items-center gap-2.5 flex-shrink-0">
        {/* 1. Selector Compacto de Rol: Rol: [Tesista v] (h-9 px-3 text-xs) */}
        <div className="relative flex-shrink-0">
          <button
            type="button"
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="h-9 px-3 text-xs font-semibold flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-undc-accent/60 text-white shadow-sm transition-all whitespace-nowrap"
            title="Cambiar rol activo para pruebas dinámicas"
          >
            <Users className="w-3.5 h-3.5 text-undc-accent flex-shrink-0" />
            <span className="text-slate-300 font-normal">Rol:</span>
            <span className="text-undc-accent font-black max-w-[130px] truncate">{currentUser.rol}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-undc-accent flex-shrink-0 transition-transform duration-200 ${roleMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown de 12 Roles */}
          {roleMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white text-slate-800 rounded-xl shadow-2xl border-2 border-undc-accent/60 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                    Selector de Roles
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Cambie de actor para explorar su panel exclusivo
                  </p>
                </div>
                <span className="text-[9px] bg-undc-primary text-white font-mono px-1.5 py-0.5 rounded font-bold">
                  12 Roles
                </span>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                {ROLES_DISPONIBLES.map(({ rol, desc, icon }) => {
                  const isActive = currentUser.rol === rol;
                  return (
                    <button
                      key={rol}
                      type="button"
                      onClick={() => {
                        onRoleChange(rol);
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 hover:bg-blue-50/80 transition-colors ${
                        isActive ? 'bg-undc-primary/10 border-l-4 border-l-undc-primary' : ''
                      }`}
                    >
                      <span className="text-base select-none mt-0.5">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs font-bold leading-tight ${isActive ? 'text-undc-primary font-black' : 'text-slate-800'}`}>
                            {rol}
                          </p>
                          {isActive && (
                            <span className="text-[9px] bg-undc-primary text-white font-extrabold px-1.5 py-0.2 rounded">
                              ACTIVO
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2. Botón Compacto Docs con Ícono de Certificado (h-9 px-2.5 text-xs) */}
        {onOpenCentroDocumentos && (
          <button
            type="button"
            onClick={onOpenCentroDocumentos}
            className="h-9 px-2.5 text-xs font-bold flex items-center gap-1.5 rounded-lg bg-undc-accent hover:bg-undc-accentHover text-slate-950 shadow-sm transition-all hover:scale-105 whitespace-nowrap flex-shrink-0"
            title={`Generador y Visor de los ${docsCount} Documentos Oficiales Imprimibles (PDF)`}
          >
            <Award className="w-3.5 h-3.5 text-slate-950 flex-shrink-0" />
            <span>Docs ({docsCount})</span>
          </button>
        )}

        {/* 3. Barra de 3 Íconos Circulares con Tooltip */}
        <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-xl bg-white/5 border border-white/10 flex-shrink-0">
          {/* Ícono 1: Campana de Notificaciones con Globo Dinámico */}
          <NotificationDropdown
            onOpenSTDBandeja={onOpenSTDBandeja}
            onSelectExpediente={onSelectExpediente}
            currentUserRole={currentUser.rol}
            onSelectStepId={onSelectStepId}
          />

          {/* Ícono 2: Sobre (UNDC Mail) */}
          {onOpenBuzonCorreo && (
            <button
              type="button"
              onClick={onOpenBuzonCorreo}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all hover:scale-105 border border-white/15 flex-shrink-0"
              title="Buzón de Correo Institucional (@undc.edu.pe)"
              aria-label="UNDC Mail"
            >
              <Mail className="w-4 h-4 text-undc-accent" />
            </button>
          )}

          {/* Ícono 3: Carpeta/Trámite (Bandeja STD) */}
          <button
            type="button"
            onClick={onOpenSTDBandeja}
            className="w-9 h-9 rounded-full bg-undc-secondary hover:bg-undc-secondary/90 text-white flex items-center justify-center transition-all hover:scale-105 border border-undc-accent/40 shadow-sm flex-shrink-0"
            title="Bandeja del Sistema de Trámite Documentario (STD) / Mesa de Partes"
            aria-label="Bandeja STD"
          >
            <FolderOpen className="w-4 h-4 text-undc-accent" />
          </button>
        </div>

        {/* 4. Píldora Compacta de Perfil con Botón Cerrar Sesión Integrado */}
        <div className="flex items-center gap-2 pl-2 border-l border-white/20 flex-shrink-0">
          <button
            type="button"
            onClick={onOpenLoginModal}
            className="h-9 px-2 flex items-center gap-2 hover:bg-white/10 rounded-lg transition-colors text-left"
            title="Ver perfil o cambiar usuario"
          >
            <div className="w-7 h-7 rounded-full bg-undc-accent/20 border border-undc-accent flex items-center justify-center text-undc-accent font-bold text-xs shadow flex-shrink-0 overflow-hidden">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.nombre}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                currentUser.nombre.substring(0, 2).toUpperCase()
              )}
            </div>
            <span className="text-xs font-bold text-white max-w-[130px] truncate hidden md:inline">
              {shortName}
            </span>
          </button>

          {/* Botón Salir Integrado */}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="h-8 px-2 bg-rose-600/80 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 border border-rose-400/40 shadow-sm transition-all hover:scale-105"
              title="Cerrar Sesión (Volver a la pantalla de Login Institucional)"
            >
              <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="hidden sm:inline text-[11px]">Salir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
