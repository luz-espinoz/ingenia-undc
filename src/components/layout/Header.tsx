import React, { useState, useEffect, useMemo, startTransition } from 'react';
import {
  Users,
  ChevronDown,
  Award,
  Mail,
  FolderOpen,
  LogOut,
  Search,
  Sun,
  Moon,
  X,
  ArrowRight,
  FileText,
  UserCog
} from 'lucide-react';
import { Usuario, RolUsuario, ExpedienteTitulacion } from '../../types';
import { NotificationDropdown } from '../notifications/NotificationDropdown';
import { dbService } from '../../services/db';
import { buildApiUrl } from '../../services/apiConfig';
import { proyectosApi } from '../../services/proyectosApi';
import { emitAppToast } from '../common/ToastContainer';
import { PerfilUsuarioModal } from '../common/PerfilUsuarioModal';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';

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

const THEME_STORAGE_KEY = 'gedipi_theme_mode';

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
  const [dbOnline, setDbOnline] = useState<boolean>(false);

  // Modo Claro / Modo Oscuro persistido en localStorage
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Búsqueda Rápida Global (Ctrl + K) + Barra GEDIPI (Divisiones / Investigador / Avance)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [divisionesOpen, setDivisionesOpen] = useState(false);
  const [investigadorModalOpen, setInvestigadorModalOpen] = useState(false);
  const [investigadorQuery, setInvestigadorQuery] = useState('');
  const [avanceModalOpen, setAvanceModalOpen] = useState(false);
  const [perfilModalOpen, setPerfilModalOpen] = useState(false);
  const [divisionesApi, setDivisionesApi] = useState<any[]>([]);
  const [investigadoresApi, setInvestigadoresApi] = useState<any[] | null>(null);
  const [proyectosSearchApi, setProyectosSearchApi] = useState<any[] | null>(null);
  const [avanceApi, setAvanceApi] = useState<any[] | null>(null);
  const [selectedEscuelaFilter, setSelectedEscuelaFilter] = useState('');
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() =>
    dbService.getExpedientes()
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setRoleMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const checkDbHealth = async () => {
      try {
        const res = await fetch(buildApiUrl('/api/health'));
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setDbOnline(Boolean(data?.ok));
        } else {
          if (isMounted) setDbOnline(false);
        }
      } catch {
        if (isMounted) setDbOnline(false);
      }
    };

    checkDbHealth();
    const interval = setInterval(checkDbHealth, 12000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setDocsCount(dbService.getContadorTotalDocumentos());
      setExpedientes(dbService.getExpedientes());
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    Promise.all([
      proyectosApi.fetchCatalogos().catch(() => null),
      proyectosApi.fetchDivisiones().catch(() => null)
    ]).then(([catRes, divRes]) => {
      const escuelasCat = catRes?.escuelas_profesionales || [];
      const divStats = new Map<string, any>(
        (divRes?.escuelas || []).map((d: any) => [d.id, d])
      );
      if (escuelasCat.length > 0) {
        setDivisionesApi(
          escuelasCat.map((e: any) => {
            const st = divStats.get(e.id);
            return {
              ...e,
              proyectos_activos: st?.proyectos_activos ?? 0,
              proyectos_totales: st?.proyectos_totales ?? 0
            };
          })
        );
      } else if (divRes?.escuelas) {
        setDivisionesApi(divRes.escuelas);
      }
    });
  }, []);

  useEffect(() => {
    if (!investigadorModalOpen) return;
    let active = true;
    const t = setTimeout(() => {
      proyectosApi
        .fetchDocentes(investigadorQuery)
        .then(res => {
          if (active && Array.isArray(res?.docentes)) {
            setInvestigadoresApi(res.docentes);
          }
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [investigadorModalOpen, investigadorQuery]);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const t = setTimeout(() => {
      proyectosApi
        .buscarProyectos(searchQuery, selectedEscuelaFilter)
        .then(res => {
          if (active && Array.isArray(res?.proyectos)) {
            setProyectosSearchApi(res.proyectos);
          }
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [searchOpen, searchQuery, selectedEscuelaFilter]);

  useEffect(() => {
    if (!avanceModalOpen) return;
    let active = true;
    proyectosApi
      .fetchAvanceProyectos()
      .then(res => {
        if (active && Array.isArray(res?.proyectos)) {
          setAvanceApi(res.proyectos);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [avanceModalOpen]);

  const searchResults = useMemo(() => {
    if (proyectosSearchApi) {
      return proyectosSearchApi.map(p => ({
        id: p.id,
        codigo_std: p.codigo || p.codigo_std,
        titulo: p.titulo,
        etapa_actual: p.etapa_actual || 1,
        estado_actual: p.estado_actual,
        tesista_nombre: p.autores_resumen || 'Tesista UNDC',
        asesor_nombre: p.escuela_nombre || '',
        validacion_bot_duplicidad: { similitud_porcentaje: 0 }
      })) as any[];
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expedientes;
    return expedientes.filter(
      exp =>
        exp.id.toLowerCase().includes(q) ||
        exp.codigo_std.toLowerCase().includes(q) ||
        exp.titulo.toLowerCase().includes(q) ||
        exp.tesista_nombre.toLowerCase().includes(q) ||
        exp.asesor_nombre.toLowerCase().includes(q)
    );
  }, [expedientes, searchQuery, proyectosSearchApi]);

  const handleSelectSearchResult = (exp: ExpedienteTitulacion) => {
    startTransition(() => {
      if (onSelectExpediente) {
        onSelectExpediente(exp.id);
      }
      setSearchOpen(false);
      setSearchQuery('');
    });
    emitAppToast({
      title: 'Expediente Seleccionado',
      message: `Navegando a ${exp.codigo_std} (Etapa ${exp.etapa_actual} de 7).`,
      variant: 'info'
    });
  };

  const handleToggleDark = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    emitAppToast({
      message: next ? 'Modo Oscuro Institucional activado.' : 'Modo Claro Institucional activado.',
      variant: 'info',
      durationMs: 2200
    });
  };

  const shortName = currentUser.nombre.split(' ').slice(0, 3).join(' ');
  const isAcademicManualLayout =
    currentUser.rol === 'Tesista' ||
    currentUser.rol === 'Asesor / Coasesor' ||
    currentUser.rol === 'Jurado Evaluador';

  const docenteResults = useMemo(() => {
    if (investigadoresApi) return investigadoresApi;
    const q = investigadorQuery.trim().toLowerCase();
    if (!q) return CATALOGO_DOCENTES_UNDC;
    return CATALOGO_DOCENTES_UNDC.filter(
      d =>
        d.nombre.toLowerCase().includes(q) ||
        d.escuela.toLowerCase().includes(q) ||
        d.lineas_especialidad.some(l => l.toLowerCase().includes(q))
    );
  }, [investigadorQuery, investigadoresApi]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 w-full max-w-full min-h-[72px] py-2 px-4 flex items-center justify-between gap-2 sm:gap-3 z-50 shadow-md select-none transition-colors duration-200 ${
          isAcademicManualLayout
            ? 'bg-[#0b5394] dark:bg-slate-950 border-b-2 border-[#083e70]'
            : 'border-b-[3px] border-[#D97706] bg-[#0B2545]/95 dark:bg-slate-950/95 backdrop-blur-md shadow-xl'
        }`}
      >
        {/* Left: UNDC Institutional Branding */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 sm:w-11 sm:h-11 min-w-[40px] rounded-full bg-white p-1 flex items-center justify-center shadow-sm overflow-hidden border-2 border-[#D97706] flex-shrink-0">
            <img
              src="/logo-undc.png"
              alt="Escudo UNDC"
              className="w-full h-full object-contain filter drop-shadow-sm select-none"
              onError={e => {
                (e.currentTarget as HTMLImageElement).src = '/logo-undc.jpg';
              }}
            />
          </div>

          <div className="flex flex-col justify-center leading-tight min-w-0 flex-shrink">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xs sm:text-sm xl:text-base font-extrabold tracking-wide text-white truncate min-w-0 flex-shrink font-serif uppercase">
                {isAcademicManualLayout ? 'GEDIPI UNDC' : 'UNIVERSIDAD NACIONAL DE CAÑETE'}
              </h1>
              <span
                className={`hidden md:inline-flex items-center gap-1.5 text-[10px] px-2.5 py-0.5 rounded-full border font-mono font-semibold whitespace-nowrap flex-shrink-0 transition-colors ${
                  dbOnline
                    ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                }`}
                title={
                  dbOnline
                    ? 'Servicio institucional en línea'
                    : 'Modo sin conexión temporal'
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dbOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {dbOnline ? 'En línea' : 'Sin conexión'}
                </span>
              </span>
            </div>

            {!isAcademicManualLayout && (
              <p className="text-[11px] text-amber-300/95 font-medium truncate min-w-0 flex-shrink mt-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block flex-shrink-0" />
                <span className="truncate">INGENIA UNDC • GEDIPI</span>
              </p>
            )}
          </div>

          {/* Barra Azul Manual GEDIPI: DIVISIONES ▾, BUSCAR INVESTIGADOR, BUSCAR PROYECTO, AVANCE */}
          {isAcademicManualLayout && (
            <nav className="hidden lg:flex items-center gap-1 ml-4 text-xs font-black tracking-wide text-white/95 uppercase">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDivisionesOpen(prev => !prev)}
                  className="px-3 py-2 rounded hover:bg-white/10 inline-flex items-center gap-1 transition-colors"
                >
                  <span>DIVISIONES</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {divisionesOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setDivisionesOpen(false)} />
                    <div className="absolute left-0 top-full mt-1 w-72 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-md shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 normal-case">
                      <div className="px-3 py-1 text-[10px] font-black uppercase text-[#0b5394] dark:text-sky-400 border-b border-slate-100 dark:border-slate-800">
                        Facultades y Programas UNDC
                      </div>
                      {(divisionesApi.length > 0 ? divisionesApi : ESCUELAS_Y_PROGRAMAS_UNDC).map(ep => (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => {
                            setDivisionesOpen(false);
                            setSelectedEscuelaFilter(ep.id);
                            setSearchQuery('');
                            setSearchOpen(true);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold truncate">{ep.nombre}</span>
                          <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                            {ep.prefijo || ep.codigo}
                            {typeof ep.proyectos_activos === 'number' ? ` (${ep.proyectos_activos})` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInvestigadorModalOpen(true)}
                className="px-3 py-2 rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                BUSCAR INVESTIGADOR
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="px-3 py-2 rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                BUSCAR PROYECTO
              </button>

              <button
                type="button"
                onClick={() => setAvanceModalOpen(true)}
                className="px-3 py-2 rounded hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                AVANCE
              </button>
            </nav>
          )}
        </div>

        {/* Center: Barra de Búsqueda Rápida Compacta (roles admin) */}
        {!isAcademicManualLayout && (
          <div className="hidden lg:flex w-48 lg:w-64 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="w-full h-9 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-amber-400/50 text-slate-300 hover:text-white flex items-center justify-between gap-2 text-xs transition-all"
              title="Buscar expedientes por código STD, título o tesista (Ctrl + K)"
            >
              <span className="flex items-center gap-1.5 min-w-0 truncate">
                <Search className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span className="truncate">Buscar expediente...</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-900/70 text-slate-300 rounded border border-white/15 flex-shrink-0">
                Ctrl+K
              </kbd>
            </button>
          </div>
        )}

        {/* Right Controls: 1) Notificaciones/STD, 2) Modo Oscuro/Claro, 3) Menú Unificado Usuario y Rol */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Botón Búsqueda Móvil/Tablet */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="lg:hidden w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/15 flex-shrink-0"
            title="Búsqueda Rápida Global (Ctrl + K)"
            aria-label="Buscar expediente"
          >
            <Search className="w-4 h-4 text-amber-400" />
          </button>

          {/* 1. Notificaciones / Bandeja STD (campana con badge numérico rojo/ámbar visible) */}
          <NotificationDropdown
            onOpenSTDBandeja={() => startTransition(() => onOpenSTDBandeja())}
            onSelectExpediente={expId =>
              onSelectExpediente && startTransition(() => onSelectExpediente(expId))
            }
            currentUserRole={currentUser.rol}
            currentUserId={currentUser.id}
            onSelectStepId={stepId =>
              onSelectStepId && startTransition(() => onSelectStepId(stepId))
            }
          />

          {/* 2. Botón Modo Oscuro / Claro (solo icono compacto) */}
          <button
            type="button"
            onClick={handleToggleDark}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/15 transition-all hover:scale-105 flex-shrink-0"
            title={isDarkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            aria-label="Alternar tema visual"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-sky-200" />
            )}
          </button>

          {/* 3. Menú Desplegable Unificado de Usuario y Rol */}
          <div className="relative flex-shrink-0">
            <button
              type="button"
              onClick={() => setRoleMenuOpen(prev => !prev)}
              className="h-9 px-2 sm:px-2.5 text-xs font-semibold flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-[#D97706]/70 text-white shadow-sm transition-all max-w-[200px]"
              title={`${currentUser.nombre} • Rol: ${currentUser.rol}`}
              aria-expanded={roleMenuOpen}
            >
              <div className="w-6 h-6 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B] flex items-center justify-center text-[#F59E0B] font-bold text-[10px] flex-shrink-0 overflow-hidden">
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
              <div className="hidden sm:flex flex-col items-start leading-none min-w-0 text-left">
                <span className="text-[11px] font-bold text-white truncate max-w-[110px]">
                  {shortName}
                </span>
                <span className="text-[10px] font-black text-[#F59E0B] truncate max-w-[110px]">
                  {currentUser.rol}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#F59E0B] flex-shrink-0 transition-transform duration-200 ${
                  roleMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {roleMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-[9998]"
                  onClick={() => setRoleMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-[9999] animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* Perfil del Usuario Activo */}
                  <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {currentUser.nombre}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {currentUser.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRoleMenuOpen(false);
                            setPerfilModalOpen(true);
                          }}
                          className="px-2 py-1 text-[10px] font-bold rounded-lg bg-[#0b5394] text-white hover:bg-[#083e70] flex items-center gap-1 flex-shrink-0"
                          title="Actualizar Datos (Celular / Correo)"
                        >
                          <UserCog className="w-3 h-3" />
                          <span>Actualizar Datos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRoleMenuOpen(false);
                            startTransition(() => onOpenLoginModal());
                          }}
                          className="px-2 py-1 text-[10px] font-bold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0B2545] dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex-shrink-0"
                        >
                          Cambiar cuenta
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Accesos Unificados: Documentos Oficiales y Bandejas */}
                  <div className="p-2 border-b border-slate-100 dark:border-slate-800 space-y-1">
                    {onOpenCentroDocumentos && (
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          startTransition(() => onOpenCentroDocumentos());
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 text-slate-900 dark:text-amber-200 border border-amber-200/70 dark:border-amber-800/50 transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-[#D97706]" />
                          <span>Documentos Oficiales</span>
                        </span>
                        <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-[#D97706] text-white">
                          {docsCount}
                        </span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          startTransition(() => onOpenSTDBandeja());
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#0B2545] dark:text-amber-400" />
                        <span>Bandeja STD</span>
                      </button>

                      {onOpenBuzonCorreo && (
                        <button
                          type="button"
                          onClick={() => {
                            setRoleMenuOpen(false);
                            startTransition(() => onOpenBuzonCorreo());
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#0B2545] dark:text-amber-400" />
                          <span>Buzón UNDC</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cambio Rápido de Rol (12 Roles) */}
                  <div className="px-3.5 py-1.5 bg-slate-50/70 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3 h-3 text-[#D97706]" />
                      <span>Cambio Rápido de Rol</span>
                    </span>
                    <span className="text-[9px] bg-[#0B2545] text-white font-mono px-1.5 py-0.5 rounded font-bold">
                      12 Roles
                    </span>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800">
                    {ROLES_DISPONIBLES.map(({ rol, desc, icon }) => {
                      const isActive = currentUser.rol === rol;
                      return (
                        <button
                          key={rol}
                          type="button"
                          onClick={() => {
                            startTransition(() => {
                              onRoleChange(rol);
                              setRoleMenuOpen(false);
                            });
                          }}
                          className={`w-full text-left px-3.5 py-2 flex items-start gap-2.5 hover:bg-blue-50/80 dark:hover:bg-slate-800 transition-colors ${
                            isActive
                              ? 'bg-blue-50/90 dark:bg-slate-800/90 border-l-4 border-l-[#0B2545] dark:border-l-amber-400'
                              : ''
                          }`}
                        >
                          <span className="text-sm select-none mt-0.5">{icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <p
                                className={`text-xs font-bold leading-tight truncate ${
                                  isActive
                                    ? 'text-[#0B2545] dark:text-amber-300 font-black'
                                    : 'text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {rol}
                              </p>
                              {isActive && (
                                <span className="text-[9px] bg-[#0B2545] text-white font-extrabold px-1.5 py-0.2 rounded flex-shrink-0">
                                  ACTIVO
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                              {desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Cerrar Sesión */}
                  {onLogout && (
                    <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Modal Command Palette de Búsqueda Rápida Global (Ctrl + K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-20 px-4 animate-in fade-in duration-150 no-print"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <Search className="w-5 h-5 text-[#0B2545] dark:text-amber-400 flex-shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar expediente por código STD-2026-XXXXX, título de tesis o nombre del tesista..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSelectedEscuelaFilter('');
                }}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedEscuelaFilter && (
              <div className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-800 flex items-center justify-between text-xs">
                <span className="font-bold text-[#0b5394] dark:text-sky-300">
                  Filtrado por división / escuela seleccionada
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEscuelaFilter('')}
                  className="text-[11px] font-bold text-slate-600 hover:underline"
                >
                  Quitar filtro
                </button>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {searchResults.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  No se encontraron expedientes que coincidan con &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map(exp => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => handleSelectSearchResult(exp)}
                    className="w-full text-left p-3.5 hover:bg-blue-50/70 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="p-2 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#0B2545] dark:text-amber-400 flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-[#0B2545] dark:text-amber-300">
                            {exp.codigo_std}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                            Etapa {exp.etapa_actual} / 7
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Similitud: {exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}%
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate mt-1">
                          {exp.titulo}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Tesista: {exp.tesista_nombre} • Asesor: {exp.asesor_nombre}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0B2545] dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Buscar Investigador UNDC */}
      {investigadorModalOpen && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setInvestigadorModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-4 py-3 flex items-center justify-between">
              <h4 className="font-black text-xs uppercase tracking-wider">Directorio de Investigadores y Asesores UNDC</h4>
              <button type="button" onClick={() => setInvestigadorModalOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
              <input
                type="text"
                autoFocus
                value={investigadorQuery}
                onChange={e => setInvestigadorQuery(e.target.value)}
                placeholder="Buscar por nombre del docente, escuela o línea de investigación..."
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {docenteResults.map(doc => (
                <div key={doc.id} className="p-3.5 text-xs flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{doc.nombre}</p>
                    <p className="text-[11px] text-slate-500">
                      {doc.categoria} • {doc.escuela} {doc.renacyt ? `• RENACYT ${doc.renacyt_nivel}` : ''}
                    </p>
                    <p className="text-[11px] text-[#0b5394] dark:text-sky-300 mt-1">
                      Líneas: {doc.lineas_especialidad.join(' • ')}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-[10px] shrink-0 ${
                      doc.asesorias_activas <= 3 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {doc.asesorias_activas}/3 Asesorías
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Avance Global de Expedientes */}
      {avanceModalOpen && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setAvanceModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-4 py-3 flex items-center justify-between">
              <h4 className="font-black text-xs uppercase tracking-wider">Resumen de Avance de Proyectos</h4>
              <button type="button" onClick={() => setAvanceModalOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto space-y-3">
              {(avanceApi && avanceApi.length > 0 ? avanceApi : expedientes).map((item: any) => {
                const pct =
                  typeof item.porcentaje_avance === 'number'
                    ? item.porcentaje_avance
                    : Math.min(100, Math.round(((item.etapa_actual || 1) / 7) * 100));
                const codigoShow = item.codigo || item.codigo_std;
                const labelEstado = item.fase_activa_nombre || item.estado_actual || `Etapa ${item.etapa_actual || 1} / 7`;
                return (
                  <div key={item.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">{codigoShow}</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        {labelEstado} ({pct}%)
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white">{item.titulo}</p>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-[#0b5ed7] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <PerfilUsuarioModal
        isOpen={perfilModalOpen}
        onClose={() => setPerfilModalOpen(false)}
        currentUser={currentUser}
      />
    </>
  );
};
