import React, { useState, useEffect, startTransition } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  User,
  ChevronDown,
  ArrowRight,
  GraduationCap,
  Building2,
  Scale,
  FileCheck2,
  Scroll,
  Inbox,
  BookOpen,
  BarChart3,
  Landmark,
  Package,
  CreditCard,
  AlertCircle,
  UserCheck,
  UserPlus,
  FileText,
  Pencil,
  Radar,
  Search,
  HelpCircle,
  LogIn,
  X,
  Download,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { dbService } from '../../services/db';
import { proyectosApi, resolveBackendApiUrl } from '../../services/proyectosApi';
import { SolicitudUsuarioGedipiModal, GoogleAccountPrefill } from '../etapa1/SolicitudUsuarioGedipiModal';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PublicPortalPanel, PublicPortalTab } from './PublicPortalPanel';
import { MANUALES_OFICIALES_GEDIPI, ESCUELAS_Y_PROGRAMAS_UNDC, CATALOGO_MODALIDADES_RCU068 } from '../../data/undcCatalogos';

interface LoginViewProps {
  onLoginSuccess: (user: Usuario) => void;
}

export interface RoleQuickCard {
  rol: RolUsuario;
  userId: string;
  defaultEmail: string;
  aliasEmail: string;
  nombre: string;
  cargo: string;
  icon: React.ComponentType<{ className?: string }>;
  proceso: 'titulacion' | 'finfo';
  color: string;
  bgLight: string;
  responsabilidades: string[];
}

export const ROLES_CATALOG: RoleQuickCard[] = [
  // --- PROCESO 1: TITULACIÓN (8 ROLES) ---
  {
    rol: 'Tesista',
    userId: 'user-tesista-1',
    defaultEmail: 'carlos.mendoza@undc.edu.pe',
    aliasEmail: 'tesista@undc.edu.pe',
    nombre: 'Bach. Carlos Alberto Mendoza Vega',
    cargo: 'Egresado Tesista (Sistemas e Informática)',
    icon: GraduationCap,
    proceso: 'titulacion',
    color: 'border-blue-500 text-blue-600',
    bgLight: 'bg-blue-50 hover:bg-blue-100/80',
    responsabilidades: ['Registro de Idea & Formato A1', 'Subida de Informes (90/180/270d)', 'Defensa & Repositorio']
  },
  {
    rol: 'Unidad de Investigación',
    userId: 'user-unidad-1',
    defaultEmail: 'unidad.investigacion@undc.edu.pe',
    aliasEmail: 'investigacion@undc.edu.pe',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    cargo: 'Directora de la Unidad de Investigación',
    icon: Building2,
    proceso: 'titulacion',
    color: 'border-indigo-600 text-indigo-700',
    bgLight: 'bg-indigo-50 hover:bg-indigo-100/80',
    responsabilidades: ['Informe Técnico de Asesor', 'Supervisión 7 Etapas', 'Gestión Integral Ferias FINFO']
  },
  {
    rol: 'Asesor / Coasesor',
    userId: 'user-asesor-1',
    defaultEmail: 'victor.sanchez@undc.edu.pe',
    aliasEmail: 'asesor@undc.edu.pe',
    nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    cargo: 'Docente Principal Renacyt - Asesor',
    icon: UserCheck,
    proceso: 'titulacion',
    color: 'border-emerald-500 text-emerald-600',
    bgLight: 'bg-emerald-50 hover:bg-emerald-100/80',
    responsabilidades: ['Firma y V°B° de Proyecto', 'Calificación Avances 90 días', 'Visto Bueno Informe Final']
  },
  {
    rol: 'Jurado Evaluador',
    userId: 'user-jurado-pres',
    defaultEmail: 'roberto.flores@undc.edu.pe',
    aliasEmail: 'jurado@undc.edu.pe',
    nombre: 'Dr. Roberto Carlos Flores Díaz',
    cargo: 'Presidente de Jurado Evaluador',
    icon: Scale,
    proceso: 'titulacion',
    color: 'border-purple-500 text-purple-600',
    bgLight: 'bg-purple-50 hover:bg-purple-100/80',
    responsabilidades: ['Dictamen de Proyecto (Etapa 3)', 'Declaración de Aptitud (Etapa 5)', 'Acta y V°B° de Sustentación']
  },
  {
    rol: 'Comité de Investigación',
    userId: 'user-comite-1',
    defaultEmail: 'comite.investigacion@undc.edu.pe',
    aliasEmail: 'comite@undc.edu.pe',
    nombre: 'Dr. Manuel Antonio Zegarra Cuya',
    cargo: 'Presidente Comité de Investigación FIA',
    icon: FileCheck2,
    proceso: 'titulacion',
    color: 'border-cyan-600 text-cyan-700',
    bgLight: 'bg-cyan-50 hover:bg-cyan-100/80',
    responsabilidades: ['Evaluación de Pertinencia Temática', 'Propuesta de Terna de Jurados', 'Trazabilidad y Líneas']
  },
  {
    rol: 'Decanato',
    userId: 'user-decanato-1',
    defaultEmail: 'decanato.ingenieria@undc.edu.pe',
    aliasEmail: 'decanato@undc.edu.pe',
    nombre: 'Dr. Fernando Morales Bustamante',
    cargo: 'Decano de la Facultad de Ingeniería',
    icon: Scroll,
    proceso: 'titulacion',
    color: 'border-amber-600 text-amber-700',
    bgLight: 'bg-amber-50 hover:bg-amber-100/80',
    responsabilidades: ['RD Designación de Asesor', 'RD Aprobación y Jurado', 'RD Programación de Sustentación']
  },
  {
    rol: 'Mesa de Partes (STD)',
    userId: 'user-std-1',
    defaultEmail: 'mesadepartes@undc.edu.pe',
    aliasEmail: 'mesadepartes@undc.edu.pe',
    nombre: 'Lic. Juana María Valdivia Cruz',
    cargo: 'Especialista Trámite Documentario STD',
    icon: Inbox,
    proceso: 'titulacion',
    color: 'border-teal-600 text-teal-700',
    bgLight: 'bg-teal-50 hover:bg-teal-100/80',
    responsabilidades: ['Recepción de FUT y Anexos', 'Generación de Registro STD', 'Derivación Interinstitucional']
  },
  {
    rol: 'Biblioteca Central',
    userId: 'user-biblioteca-1',
    defaultEmail: 'repositorio@undc.edu.pe',
    aliasEmail: 'biblioteca@undc.edu.pe',
    nombre: 'Lic. Miguel Ángel Chumpitaz Lara',
    cargo: 'Coordinador Repositorio ALICIA/UNDC',
    icon: BookOpen,
    proceso: 'titulacion',
    color: 'border-sky-600 text-sky-700',
    bgLight: 'bg-sky-50 hover:bg-sky-100/80',
    responsabilidades: ['Validación Metadatos SUNEDU/ALICIA', 'Generación de DOI Institucional', 'Constancia de Repositorio']
  },
  // --- PROCESO 2: FERIAS FINFO & LOGÍSTICA (4 ROLES) ---
  {
    rol: 'OPP',
    userId: 'user-opp-1',
    defaultEmail: 'opp.planificacion@undc.edu.pe',
    aliasEmail: 'opp@undc.edu.pe',
    nombre: 'Econ. Roberto Carlos Benavente',
    cargo: 'Jefe Oficina de Planificación y Presupuesto',
    icon: BarChart3,
    proceso: 'finfo',
    color: 'border-emerald-600 text-emerald-700',
    bgLight: 'bg-emerald-50 hover:bg-emerald-100/80',
    responsabilidades: ['Articulación Plan Operativo POI', 'Techo Presupuestal FINFO', 'Certificación Presupuestal (CCP)']
  },
  {
    rol: 'DGA',
    userId: 'user-dga-1',
    defaultEmail: 'dga.administracion@undc.edu.pe',
    aliasEmail: 'dga@undc.edu.pe',
    nombre: 'Mg. Carlos Alberto Yactayo',
    cargo: 'Director General de Administración',
    icon: Landmark,
    proceso: 'finfo',
    color: 'border-blue-700 text-blue-800',
    bgLight: 'bg-blue-50 hover:bg-blue-100/80',
    responsabilidades: ['Aprobación de Requerimiento Logístico', 'Autorización de Adquisiciones', 'Derivación a Abastecimiento']
  },
  {
    rol: 'Oficina de Abastecimiento',
    userId: 'user-abastecimiento-1',
    defaultEmail: 'abastecimiento@undc.edu.pe',
    aliasEmail: 'abastecimiento@undc.edu.pe',
    nombre: 'Lic. Javier Miranda Castro',
    cargo: 'Jefe Oficina de Abastecimiento y Servicios',
    icon: Package,
    proceso: 'finfo',
    color: 'border-amber-700 text-amber-800',
    bgLight: 'bg-amber-50 hover:bg-amber-100/80',
    responsabilidades: ['Estudio de Mercado y Cotizaciones', 'Emisión de Orden de Compra/Servicio', 'Control y Entrega de Bienes']
  },
  {
    rol: 'Contabilidad / Tesorería',
    userId: 'user-tesoreria-1',
    defaultEmail: 'tesoreria.siaf@undc.edu.pe',
    aliasEmail: 'tesoreria@undc.edu.pe',
    nombre: 'C.P.C. Patricia Mendoza Cuya',
    cargo: 'Especialista en Tesorería y SIAF-SP',
    icon: CreditCard,
    proceso: 'finfo',
    color: 'border-rose-600 text-rose-700',
    bgLight: 'bg-rose-50 hover:bg-rose-100/80',
    responsabilidades: ['Registro Fases SIAF (Compromiso)', 'Devengado y Emisión CUT Girado', 'Pago CCI a Proveedores']
  }
];

const MANUALES_PORTAL = [
  { codigo: '001', nombre: 'Manual 001 Investigador Estudiante', audiencia: 'Estudiantes y Egresados (Pregrado y Posgrado)' },
  { codigo: '002', nombre: 'Manual 002 Investigador Docente', audiencia: 'Docentes Ordinarios, Investigadores y Contratados' },
  { codigo: '003', nombre: 'Manual 003 Jurado', audiencia: 'Miembros de Jurado Evaluador (Presidente, Secretario, Vocal)' },
  { codigo: '004', nombre: 'Manual 004 Asesor', audiencia: 'Docentes Asesores y Coasesores de Investigación' },
  { codigo: '005', nombre: 'Manual 005 Jefe de Unidad', audiencia: 'Unidad de Investigación, Comité y Decanato' },
  { codigo: '006', nombre: 'Manual 006 Administrador', audiencia: 'Administrador OTI, Biblioteca Central y Mesa de Partes' }
];

type PortalSection = 'none' | 'como-hacer' | 'categorias' | PublicPortalTab;

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [logoSrc, setLogoSrc] = useState('/logo-undc.png');
  const [serverOnline, setServerOnline] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<PortalSection>('none');
  const [categoriasOpen, setCategoriasOpen] = useState(false);
  const [selectedCategoria, setSelectedCategoria] = useState<string>('TODAS');
  const [selectedManualCode, setSelectedManualCode] = useState<string | null>(null);

  // Login modal & credential state
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [accessMode, setAccessMode] = useState<'form' | 'quick'>('form');
  const [selectedRole, setSelectedRole] = useState<RolUsuario>('Tesista');
  const [email, setEmail] = useState('carlos.mendoza@undc.edu.pe');
  const [password, setPassword] = useState('undc.2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [quickTab, setQuickTab] = useState<'academico' | 'autoridades' | 'gestion'>('academico');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // First login password update
  const [pendingFirstLoginUser, setPendingFirstLoginUser] = useState<Usuario | null>(null);
  const [newPass1, setNewPass1] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [firstLoginError, setFirstLoginError] = useState('');

  // Olvidé mi contraseña
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  // Estados de Google Auth (SOLICITUD_EN_TRAMITE / REQUIERE_SOLICITUD)
  const [googleTramiteState, setGoogleTramiteState] = useState<{
    codigo_std: string | null;
    estado_flujo: string;
    motivo_observacion: string | null;
    cargo_pdf_url: string | null;
  } | null>(null);
  const [googleRequiereState, setGoogleRequiereState] = useState<GoogleAccountPrefill | null>(null);

  // Registro / Solicitud de acceso
  const [isSolicitudModalOpen, setIsSolicitudModalOpen] = useState(false);
  const [solicitudGooglePrefill, setSolicitudGooglePrefill] = useState<GoogleAccountPrefill | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch(`${resolveBackendApiUrl()}/health`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (mounted) setServerOnline(Boolean(d?.ok));
      })
      .catch(() => {
        if (mounted) setServerOnline(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogoError = () => {
    if (logoSrc === '/logo-undc.png') setLogoSrc('/logo-undc.jpg');
    else if (logoSrc === '/logo-undc.jpg') setLogoSrc('/logo-undc.svg');
  };

  const handleRoleSelectChange = (newRole: RolUsuario) => {
    setSelectedRole(newRole);
    const found = ROLES_CATALOG.find(r => r.rol === newRole);
    if (found) {
      setEmail(found.defaultEmail);
      setPassword('undc.2026');
      setError('');
    }
  };

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setGoogleTramiteState(null);
    setGoogleRequiereState(null);

    const allUsers = dbService.getUsers();
    const cleanInput = email.trim();
    const cleanLower = cleanInput.toLowerCase();
    const roleMatch = ROLES_CATALOG.find(
      r => r.defaultEmail.toLowerCase() === cleanLower || r.aliasEmail.toLowerCase() === cleanLower
    );
    let identifierToAuth = cleanInput;
    if (roleMatch) {
      const matchedUser =
        allUsers.find(u => u.id === roleMatch.userId) || allUsers.find(u => u.rol === roleMatch.rol);
      if (matchedUser) identifierToAuth = matchedUser.email;
    }

    try {
      const apiRes = await proyectosApi.loginBackend(identifierToAuth, password);
      if (apiRes?.token && apiRes?.user) {
        sessionStorage.setItem('gedipi_auth_token', apiRes.token);
        await dbService.syncFromPostgres().catch(() => {});
        const syncedUser: Usuario = {
          ...apiRes.user,
          nombre: apiRes.user.nombre || apiRes.user.nombres_apellidos || identifierToAuth
        };
        dbService.setCurrentUser(syncedUser);
        if (syncedUser.debe_cambiar_password || syncedUser.debe_cambiar_clave) {
          setPendingFirstLoginUser(syncedUser);
          setFirstLoginError('');
          setIsSubmitting(false);
          return;
        }
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
        setIsLoginOpen(false);
        startTransition(() => {
          onLoginSuccess(syncedUser);
        });
        setIsSubmitting(false);
        return;
      }
    } catch (apiErr: any) {
      // Si el servidor respondió error explícito de credenciales (y está en línea), mostrarlo o intentar caché local solo si offline
      if (serverOnline) {
        setError(apiErr?.message || 'Usuario o contraseña incorrectos.');
        setIsSubmitting(false);
        return;
      }
    }

    const authResult = dbService.loginByCredentials(identifierToAuth, password);
    if (authResult.user) {
      if (authResult.user.debe_cambiar_clave || authResult.user.debe_cambiar_password) {
        setPendingFirstLoginUser(authResult.user);
        setFirstLoginError('');
        setIsSubmitting(false);
        return;
      }
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
      setIsLoginOpen(false);
      startTransition(() => {
        onLoginSuccess(authResult.user!);
      });
    } else {
      setError(authResult.error || 'Usuario o contraseña incorrectos.');
    }
    setIsSubmitting(false);
  };

  const handleGoogleCredential = async (credential: string) => {
    setIsSubmitting(true);
    setError('');
    setGoogleTramiteState(null);
    setGoogleRequiereState(null);
    try {
      const res = await proyectosApi.loginGoogleBackend(credential);
      if (res.status === 'AUTHENTICATED') {
        sessionStorage.setItem('gedipi_auth_token', res.token);
        await dbService.syncFromPostgres().catch(() => {});
        dbService.setCurrentUser(res.user);
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
        setIsLoginOpen(false);
        startTransition(() => {
          onLoginSuccess(res.user);
        });
        return;
      }
      if (res.status === 'SOLICITUD_EN_TRAMITE') {
        setGoogleTramiteState({
          codigo_std: res.codigo_std,
          estado_flujo: res.estado_flujo,
          motivo_observacion: res.motivo_observacion,
          cargo_pdf_url: res.cargo_pdf_url
        });
        return;
      }
      if (res.status === 'REQUIERE_SOLICITUD') {
        setGoogleRequiereState({
          email: res.email,
          nombre_google: res.nombre_google,
          given_name: res.given_name,
          family_name: res.family_name,
          googlePrefillToken: res.googlePrefillToken
        });
      }
    } catch (err: any) {
      setError(err?.message || 'No se pudo autenticar con Google.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(null);
    setForgotError(null);
    try {
      const res = await proyectosApi.recuperarPasswordBackend(forgotIdentifier.trim());
      setForgotMsg(res.mensaje);
    } catch (err: any) {
      setForgotError(err?.message || 'No se encontró el usuario indicado.');
    }
  };

  const getPublicCargoHref = (rawUrl?: string | null) => {
    if (!rawUrl) return null;
    const base = rawUrl.startsWith('/api/') ? `${resolveBackendApiUrl()}${rawUrl.slice(4)}` : rawUrl;
    return `${base}${base.includes('?') ? '&' : '?'}download=1`;
  };

  const handleQuickLogin = (card: RoleQuickCard) => {
    const allUsers = dbService.getUsers();
    const targetUser = allUsers.find(u => u.id === card.userId) || allUsers.find(u => u.rol === card.rol);
    if (targetUser) {
      dbService.setCurrentUser(targetUser);
      dbService.authenticateSessionWithBackend(targetUser).catch(() => {});
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
      setIsLoginOpen(false);
      startTransition(() => {
        onLoginSuccess(targetUser);
      });
    } else {
      dbService.switchRole(card.rol);
      const currentUser = dbService.getCurrentUser();
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
      setIsLoginOpen(false);
      startTransition(() => {
        onLoginSuccess(currentUser);
      });
    }
  };

  const filteredCards = ROLES_CATALOG.filter(card => {
    if (quickTab === 'academico') return ['Tesista', 'Asesor / Coasesor', 'Biblioteca Central'].includes(card.rol);
    if (quickTab === 'autoridades')
      return [
        'Unidad de Investigación',
        'Comité de Investigación',
        'Jurado Evaluador',
        'Decanato',
        'Mesa de Partes (STD)'
      ].includes(card.rol);
    return ['OPP', 'DGA', 'Oficina de Abastecimiento', 'Contabilidad / Tesorería'].includes(card.rol);
  });

  const radarCount = dbService.getRadarPertinencia().filter(r => r.estado === 'VIGENTE').length;
  const activeManual = selectedManualCode
    ? MANUALES_PORTAL.find(m => m.codigo === selectedManualCode)
    : null;
  const manualMeta = selectedManualCode
    ? MANUALES_OFICIALES_GEDIPI.find(m => m.codigo === selectedManualCode) || MANUALES_OFICIALES_GEDIPI[0]
    : null;

  const descargarManualHTML = (codigo: string, nombre: string) => {
    const info = MANUALES_OFICIALES_GEDIPI.find(m => m.codigo === codigo);
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${nombre}</title><style>body{font-family:Arial,sans-serif;max-width:820px;margin:32px auto;color:#1e293b;line-height:1.6}h1{color:#0b5394;border-bottom:3px solid #ffc107;padding-bottom:8px}.tag{background:#e0f2fe;color:#0b5394;padding:4px 10px;border-radius:6px;font-weight:bold;font-size:12px}</style></head><body><span class="tag">UNDC — PLATAFORMA GEDIPI</span><h1>${nombre}</h1><p><strong>Audiencia / Rol:</strong> ${info?.rol || ''}</p><p>${info?.descripcion || ''}</p><h3>Contenidos Clave del Manual Oficial</h3><ul>${(info?.capitulosClave || []).map(c => `<li>${c}</li>`).join('')}</ul></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nombre.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 font-sans flex flex-col">
      {/* 1. BARRA SUPERIOR BLANCA OFICIAL GEDIPI UNDC */}
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoSrc}
              onError={handleLogoError}
              alt="Escudo Universidad Nacional de Cañete"
              className="w-11 h-11 object-contain flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-[#0b5394] tracking-tight truncate">
                  GEDIPI <span className="font-semibold text-slate-600">(Gestión Digital de Procesos de Investigación)</span>
                </h1>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span>Universidad Nacional de Cañete — Vicerrectorado de Investigación</span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                    serverOnline
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${serverOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {serverOnline ? 'En línea' : 'Modo Local'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                setSolicitudGooglePrefill(null);
                setIsSolicitudModalOpen(true);
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0b5394] hover:bg-blue-50 rounded-md border border-[#0b5394]/30 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Solicitar acceso</span>
            </button>
            <button
              type="button"
              onClick={() => setIsLoginOpen(true)}
              className="px-4 py-2 bg-[#0b5ed7] hover:bg-[#094db3] text-white text-xs sm:text-sm font-black rounded-md shadow-sm inline-flex items-center gap-2 tracking-wide transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>INICIAR SESIÓN</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. CONTENIDO CENTRAL PORTADA GEDIPI */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5 flex-1">
        {/* TRES GRANDES BLOQUES HORIZONTALES DE COLORES */}
        <section className="space-y-3" aria-label="Accesos principales GEDIPI">
          {/* Bloque 1: Verde Oscuro */}
          <button
            type="button"
            onClick={() => setActiveSection(prev => (prev === 'buscador' ? 'none' : 'buscador'))}
            className="w-full text-left bg-[#146c43] hover:bg-[#115c39] text-white rounded-md p-5 sm:p-6 shadow-sm transition-all flex items-center justify-between gap-4 border-l-8 border-[#0b3d26]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-md bg-white/15 flex items-center justify-center flex-shrink-0">
                <FileText className="w-7 h-7 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-black tracking-wide uppercase">
                  PROYECTOS DE INVESTIGACIÓN
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                  Explore tesis, proyectos docentes y líneas registradas en la Universidad Nacional de Cañete.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 flex-shrink-0 opacity-85" />
          </button>

          {/* Bloque 2: Celeste / Turquesa */}
          <button
            type="button"
            onClick={() => setActiveSection(prev => (prev === 'como-hacer' ? 'none' : 'como-hacer'))}
            className="w-full text-left bg-[#0aa2c0] hover:bg-[#088aa4] text-white rounded-md p-5 sm:p-6 shadow-sm transition-all flex items-center justify-between gap-4 border-l-8 border-[#06687c]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-md bg-white/20 flex items-center justify-center flex-shrink-0">
                <Pencil className="w-7 h-7 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-black tracking-wide uppercase">
                  CÓMO HACER UN PROYECTO
                </h2>
                <p className="text-xs sm:text-sm text-cyan-50 mt-0.5">
                  Guía paso a paso según RCU N° 068-2026 y RCO N° 503-2025 (Pregrado, Posgrado y TSP).
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 flex-shrink-0 opacity-85" />
          </button>

          {/* Bloque 3: Amarillo / Dorado */}
          <button
            type="button"
            onClick={() => setActiveSection(prev => (prev === 'radar' ? 'none' : 'radar'))}
            className="w-full text-left bg-[#ffc107] hover:bg-[#efb300] text-slate-900 rounded-md p-5 sm:p-6 shadow-sm transition-all flex items-center justify-between gap-4 border-l-8 border-[#b78800]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-md bg-slate-900/10 flex items-center justify-center flex-shrink-0">
                <Radar className="w-7 h-7 text-slate-900" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-black tracking-wide uppercase">
                  RADAR DE PERTINENCIA ({String(radarCount).padStart(2, '0')} - Si aún no tienes problema de investigación, puedes acceder al radar)
                </h2>
                <p className="text-xs sm:text-sm text-slate-800/85 mt-0.5 font-medium">
                  Banco oficial de problemas prioritarios publicados por la Unidad de Investigación UNDC.
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 flex-shrink-0 text-slate-900" />
          </button>
        </section>

        {/* BARRA AZUL INTERMEDIA */}
        <nav className="bg-[#0b5394] text-white rounded-md shadow-sm relative z-20" aria-label="Navegación pública GEDIPI">
          <div className="flex flex-wrap items-center divide-y sm:divide-y-0 sm:divide-x divide-white/20 text-xs font-black tracking-wide uppercase">
            <div className="relative">
              <button
                type="button"
                onClick={() => setCategoriasOpen(prev => !prev)}
                className={`px-5 py-3.5 inline-flex items-center gap-2 hover:bg-white/10 transition-colors ${
                  activeSection === 'categorias' ? 'bg-white/15' : ''
                }`}
              >
                <span>CATEGORÍAS</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {categoriasOpen && (
                <div className="absolute left-0 top-full mt-1 w-64 bg-white text-slate-800 rounded-md shadow-xl border border-slate-200 py-1 z-30 normal-case">
                  {['TODAS', 'PREGRADO', 'POSGRADO', 'SEGUNDA_ESPECIALIDAD', 'PROYECTOS DOCENTES'].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategoria(cat);
                        setCategoriasOpen(false);
                        setActiveSection('categorias');
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-blue-50 text-slate-700"
                    >
                      {cat.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('buscador')}
              className={`px-5 py-3.5 inline-flex items-center gap-2 hover:bg-white/10 transition-colors ${
                activeSection === 'buscador' ? 'bg-white/15' : ''
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>BUSCAR INVESTIGADOR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('buscador')}
              className="px-5 py-3.5 inline-flex items-center gap-2 hover:bg-white/10 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>BUSCAR PROYECTO</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('verificar')}
              className={`px-5 py-3.5 inline-flex items-center gap-2 hover:bg-white/10 transition-colors ${
                activeSection === 'verificar' ? 'bg-white/15' : ''
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>AYUDA / VERIFICACIÓN QR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('cartelera')}
              className={`px-5 py-3.5 inline-flex items-center gap-2 hover:bg-white/10 transition-colors ${
                activeSection === 'cartelera' ? 'bg-white/15' : ''
              }`}
            >
              <span>SUSTENTACIONES 72H</span>
            </button>
          </div>
        </nav>

        {/* PANEL INTERACTIVO SEGÚN BLOQUE O OPCIÓN SELECCIONADA */}
        {activeSection !== 'none' && (
          <section className="bg-white rounded-md border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-black text-[#0b5394] uppercase">
                {activeSection === 'como-hacer'
                  ? 'Cómo Hacer un Proyecto de Investigación — Reglamento RCU N° 068-2026'
                  : activeSection === 'categorias'
                  ? `Catálogo de Modalidades y Escuelas UNDC (${selectedCategoria})`
                  : activeSection === 'radar'
                  ? 'Radar de Pertinencia UNDC — Problemas Prioritarios'
                  : activeSection === 'verificar'
                  ? 'Mesa de Ayuda y Verificación de Autenticidad (QR / Hash)'
                  : activeSection === 'cartelera'
                  ? 'Cartelera Pública de Sustentaciones (72h)'
                  : 'Buscador Público de Investigadores y Proyectos UNDC'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveSection('none')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Cerrar
              </button>
            </div>

            {activeSection === 'como-hacer' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {[
                  {
                    paso: '1. Registro e Idea',
                    desc: 'Inicie sesión o elija un tema del Radar de Pertinencia, seleccione su modalidad y genere el Formato N° 01.'
                  },
                  {
                    paso: '2. Anteproyecto, Jurado y Avances',
                    desc: 'Suba su anteproyecto para V°B° del Asesor, obtenga terna de 3 jurados y presente sus 3 informes parciales (90/180/270 días).'
                  },
                  {
                    paso: '3. Informe Final, Defensa y Repositorio',
                    desc: 'Valide similitud (RCO 503-2025), sustente ante jurado, obtenga Anexo 9 y publique en ALICIA / RENATI.'
                  }
                ].map(item => (
                  <div key={item.paso} className="p-4 rounded-md bg-cyan-50 border border-cyan-200">
                    <p className="font-black text-cyan-900">{item.paso}</p>
                    <p className="text-slate-700 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'categorias' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <p className="font-black text-[#0b5394] uppercase">Modalidades Permitidas</p>
                  {CATALOGO_MODALIDADES_RCU068.filter(
                    m =>
                      selectedCategoria === 'TODAS' ||
                      m.nivelPermitido.includes(selectedCategoria as any)
                  ).map(m => (
                    <div key={m.modalidad} className="p-2.5 rounded border border-slate-200 bg-slate-50">
                      <p className="font-bold text-slate-900">{m.modalidad}</p>
                      <p className="text-slate-600 text-[11px]">
                        Max. autores: {m.maxAutores} • Similitud {'<='} {m.umbralSimilitudMaximo}% • Jurados: {m.juradosTitulares}+{m.juradosAccesitarios}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <p className="font-black text-[#0b5394] uppercase">Escuelas y Programas UNDC</p>
                  {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                    <div key={ep.id} className="p-2.5 rounded border border-slate-200 bg-slate-50 flex items-center justify-between">
                      <span className="font-bold">{ep.nombre}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#0b5394]">{ep.nivel}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(activeSection === 'radar' ||
              activeSection === 'buscador' ||
              activeSection === 'verificar' ||
              activeSection === 'cartelera' ||
              activeSection === 'guias') && (
              <div className="rounded-md bg-[#0b1b36] p-4 text-white">
                <PublicPortalPanel
                  activeTab={activeSection as PublicPortalTab}
                  onSelectRadarCode={code => {
                    try {
                      localStorage.setItem('gedipi_radar_code_selected', code);
                    } catch {
                      // ignore
                    }
                    setIsLoginOpen(true);
                  }}
                />
              </div>
            )}
          </section>
        )}

        {/* TABLA INFERIOR CON LOS 6 MANUALES OFICIALES */}
        <section className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-4 py-2.5 flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wide flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>Manuales Oficiales del Sistema GEDIPI — UNDC</span>
            </h3>
            <span className="text-[11px] font-semibold text-sky-100">6 Documentos Normativos</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                  <th className="py-2.5 px-4 font-black w-20">Código</th>
                  <th className="py-2.5 px-4 font-black">Manual Oficial</th>
                  <th className="py-2.5 px-4 font-black hidden sm:table-cell">Dirigido a</th>
                  <th className="py-2.5 px-4 font-black text-right w-28">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {MANUALES_PORTAL.map(manual => (
                  <tr key={manual.codigo} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-bold text-[#0b5394]">{manual.codigo}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{manual.nombre}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 hidden sm:table-cell">{manual.audiencia}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedManualCode(manual.codigo)}
                        className="px-4 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white text-xs font-black rounded shadow-xs inline-flex items-center gap-1.5"
                      >
                        <span>IR</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="bg-white border-t border-slate-200 py-3 px-4 text-center text-[11px] text-slate-500">
        Universidad Nacional de Cañete (UNDC) — Plataforma GEDIPI • Gestión Digital de Procesos de Investigación (RCU N° 068-2026 & RCO N° 503-2025)
      </footer>

      {/* MODAL VISOR DEL MANUAL SELECCIONADO */}
      {activeManual && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <h4 className="font-black text-sm">{activeManual.nombre}</h4>
              <button type="button" onClick={() => setSelectedManualCode(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                <strong>Público objetivo:</strong> {activeManual.audiencia}
              </p>
              <p>{manualMeta?.descripcion}</p>
              <div className="bg-slate-50 p-3 rounded border border-slate-200 space-y-1.5">
                <p className="font-black text-[#0b5394] uppercase text-[11px]">Capítulos incluidos:</p>
                {(manualMeta?.capitulosClave || []).map(cap => (
                  <p key={cap} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{cap}</span>
                  </p>
                ))}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => descargarManualHTML(activeManual.codigo, activeManual.nombre)}
                  className="px-4 py-2 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Manual</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL INICIAR SESIÓN (ESTILO INSTITUCIONAL GEDIPI + GOOGLE + SELECTOR RÁPIDO) */}
      {isLoginOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-slate-800 rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
            <div className="bg-[#0b5394] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={logoSrc} onError={handleLogoError} alt="UNDC" className="w-8 h-8 rounded-full bg-white p-0.5 object-contain" />
                <div>
                  <h3 className="font-black text-sm tracking-wide">INICIAR SESIÓN</h3>
                  <p className="text-[11px] text-sky-100">Plataforma GEDIPI — UNDC</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLoginOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {pendingFirstLoginUser ? (
                <form
                  onSubmit={async e => {
                    e.preventDefault();
                    setFirstLoginError('');
                    if (newPass1.trim().length < 6) {
                      setFirstLoginError('La nueva contraseña debe tener al menos 6 caracteres.');
                      return;
                    }
                    if (newPass1 !== newPass2) {
                      setFirstLoginError('Las contraseñas ingresadas no coinciden.');
                      return;
                    }
                    try {
                      await fetch(`${resolveBackendApiUrl()}/auth/change-password`, {
                        method: 'POST',
                        headers: dbService.getAuthHeaders(),
                        body: JSON.stringify({
                          userId: pendingFirstLoginUser.id,
                          email: pendingFirstLoginUser.email,
                          username: pendingFirstLoginUser.username,
                          newPassword: newPass1.trim()
                        })
                      });
                    } catch {
                      // fallback local
                    }
                    dbService.cambiarPasswordPrimerAcceso(pendingFirstLoginUser.id, newPass1.trim());
                    const updatedUser: Usuario = {
                      ...pendingFirstLoginUser,
                      debe_cambiar_clave: false,
                      debe_cambiar_password: false
                    };
                    dbService.setCurrentUser(updatedUser);
                    sessionStorage.setItem('gedipi_is_logged_in', 'true');
                    setPendingFirstLoginUser(null);
                    setIsLoginOpen(false);
                    startTransition(() => onLoginSuccess(updatedUser));
                  }}
                  className="space-y-3"
                >
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Primer ingreso:</strong> Bienvenido(a) {pendingFirstLoginUser.nombre}. Por seguridad, defina su contraseña personal.
                  </div>
                  {firstLoginError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">{firstLoginError}</div>
                  )}
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass1}
                    onChange={e => setNewPass1(e.target.value)}
                    placeholder="Nueva contraseña (mín. 6 caracteres)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass2}
                    onChange={e => setNewPass2(e.target.value)}
                    placeholder="Confirmar nueva contraseña"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-sm">
                    Guardar e ingresar
                  </button>
                </form>
              ) : forgotMode ? (
                <form onSubmit={handleForgotSubmit} className="space-y-3.5 text-xs">
                  <p className="text-slate-600 leading-relaxed">
                    Ingrese su usuario o correo electrónico para verificar su cuenta y recibir indicaciones de recuperación.
                  </p>
                  {forgotError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{forgotError}</div>
                  )}
                  {forgotMsg && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 leading-relaxed">
                      {forgotMsg}
                    </div>
                  )}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Usuario o Correo</label>
                    <input
                      type="text"
                      required
                      value={forgotIdentifier}
                      onChange={e => setForgotIdentifier(e.target.value)}
                      placeholder="Ej. MBARRIENTOSF o correo@undc.edu.pe"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(false);
                        setForgotMsg(null);
                        setForgotError(null);
                      }}
                      className="flex-1 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                    >
                      Volver
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold"
                    >
                      Consultar
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setAccessMode('form')}
                      className={`py-2 rounded-md transition-colors ${
                        accessMode === 'form' ? 'bg-white text-[#0b5394] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Acceso Institucional
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccessMode('quick')}
                      className={`py-2 rounded-md transition-colors ${
                        accessMode === 'quick' ? 'bg-white text-[#0b5394] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Acceso Rápido (12 Roles)
                    </button>
                  </div>

                  {accessMode === 'form' ? (
                    <div className="space-y-3.5 text-xs">
                      {/* Tarjeta de estado si intentó Acceder con Google y su solicitud está en trámite */}
                      {googleTramiteState && (
                        <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-black text-xs text-[#0b5394]">
                              {googleTramiteState.codigo_std || 'Solicitud registrada'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-blue-200 text-[#0b5394]">
                              {googleTramiteState.estado_flujo === 'DERIVADO_A_UI'
                                ? 'En Unidad de Investigación'
                                : googleTramiteState.estado_flujo === 'OBSERVADO_STD'
                                ? 'Observado en Mesa de Partes'
                                : 'En Mesa de Partes'}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">
                            Tu solicitud de acceso se encuentra en revisión. Podrás ingresar en cuanto sea aprobada por la Unidad de Investigación.
                          </p>
                          {googleTramiteState.motivo_observacion && (
                            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded p-2">
                              <strong>Observación:</strong> {googleTramiteState.motivo_observacion}
                            </p>
                          )}
                          {getPublicCargoHref(googleTramiteState.cargo_pdf_url) && (
                            <a
                              href={getPublicCargoHref(googleTramiteState.cargo_pdf_url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-xs"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Descargar Cargo PDF</span>
                            </a>
                          )}
                        </div>
                      )}

                      {/* Tarjeta amigable si su correo Google aún no tiene cuenta */}
                      {googleRequiereState && (
                        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5">
                          <p className="font-bold text-slate-900">
                            Tu correo aún no tiene acceso en GEDIPI
                          </p>
                          <p className="text-slate-700 leading-relaxed">
                            La cuenta <strong>{googleRequiereState.email}</strong> fue verificada con Google, pero requiere registrarse previamente por Mesa de Partes.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSolicitudGooglePrefill(googleRequiereState);
                              setIsLoginOpen(false);
                              setIsSolicitudModalOpen(true);
                            }}
                            className="w-full py-2 px-3 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Solicitar acceso por Mesa de Partes</span>
                          </button>
                        </div>
                      )}

                      <form onSubmit={handleFormLogin} className="space-y-3">
                        {error && (
                          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                          </div>
                        )}

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Usuario o Correo</label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={email}
                              onChange={e => setEmail(e.target.value)}
                              placeholder="Ej. MBARRIENTOSF o usuario@gmail.com"
                              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block font-bold text-slate-700">Contraseña</label>
                            <button
                              type="button"
                              onClick={() => {
                                setForgotIdentifier(email);
                                setForgotMode(true);
                              }}
                              className="text-[11px] font-semibold text-[#0b5394] hover:underline"
                            >
                              Olvidé mi contraseña
                            </button>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={password}
                              onChange={e => setPassword(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 py-2.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition-colors"
                          >
                            <span>{isSubmitting ? 'Verificando...' : 'Ingresar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsLoginOpen(false)}
                            className="px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
                          >
                            Cerrar
                          </button>
                        </div>
                      </form>

                      {/* Separador limpio + Botón oficial Acceder con Google */}
                      <div className="relative flex items-center justify-center py-1">
                        <div className="border-t border-slate-200 w-full" />
                        <span className="bg-white px-2.5 text-[11px] font-semibold text-slate-400">o</span>
                      </div>

                      <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isSubmitting} />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Prellenar credenciales por rol</label>
                        <select
                          value={selectedRole}
                          onChange={e => {
                            handleRoleSelectChange(e.target.value as RolUsuario);
                            setAccessMode('form');
                          }}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                        >
                          <optgroup label="Titulación (8 Roles)">
                            <option value="Tesista">Tesista / Estudiante</option>
                            <option value="Unidad de Investigación">Unidad de Investigación</option>
                            <option value="Asesor / Coasesor">Docente Asesor / Coasesor</option>
                            <option value="Jurado Evaluador">Jurado Evaluador</option>
                            <option value="Comité de Investigación">Comité de Investigación</option>
                            <option value="Decanato">Decanato</option>
                            <option value="Mesa de Partes (STD)">Mesa de Partes (STD)</option>
                            <option value="Biblioteca Central">Biblioteca Central</option>
                          </optgroup>
                          <optgroup label="Ferias FINFO y Logística (4 Roles)">
                            <option value="OPP">OPP</option>
                            <option value="DGA">DGA</option>
                            <option value="Oficina de Abastecimiento">Oficina de Abastecimiento</option>
                            <option value="Contabilidad / Tesorería">Contabilidad / Tesorería</option>
                          </optgroup>
                        </select>
                      </div>

                      <div className="grid grid-cols-3 gap-1 p-1 rounded bg-slate-100 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setQuickTab('academico')}
                          className={`py-1.5 rounded ${quickTab === 'academico' ? 'bg-[#0b5394] text-white' : 'text-slate-600'}`}
                        >
                          Académico (3)
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickTab('autoridades')}
                          className={`py-1.5 rounded ${quickTab === 'autoridades' ? 'bg-[#146c43] text-white' : 'text-slate-600'}`}
                        >
                          Autoridades (5)
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickTab('gestion')}
                          className={`py-1.5 rounded ${quickTab === 'gestion' ? 'bg-[#ffc107] text-slate-900' : 'text-slate-600'}`}
                        >
                          Logística (4)
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                        {filteredCards.map(card => {
                          const IconComp = card.icon;
                          return (
                            <button
                              key={card.rol}
                              type="button"
                              onClick={() => handleQuickLogin(card)}
                              className="p-2.5 rounded-lg border border-slate-200 hover:border-[#0b5394] hover:bg-blue-50/40 text-left flex items-center gap-2.5 transition-all"
                            >
                              <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0b5394] flex items-center justify-center shrink-0">
                                <IconComp className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-black text-slate-900 truncate">{card.rol}</p>
                                <p className="text-[11px] text-slate-500 truncate">{card.nombre}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-200 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSolicitudGooglePrefill(null);
                        setIsLoginOpen(false);
                        setIsSolicitudModalOpen(true);
                      }}
                      className="text-xs font-bold text-[#0b5394] hover:underline inline-flex items-center gap-1"
                    >
                      <span>¿No tienes usuario? Solicitar acceso</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PÚBLICO: SOLICITAR ACCESO (MESA DE PARTES VIRTUAL) */}
      <SolicitudUsuarioGedipiModal
        isOpen={isSolicitudModalOpen}
        onClose={() => {
          setIsSolicitudModalOpen(false);
          setSolicitudGooglePrefill(null);
        }}
        googlePrefill={solicitudGooglePrefill}
      />
    </div>
  );
};
