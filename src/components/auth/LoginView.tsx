import React, { useState, useEffect, useRef, startTransition } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  User,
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
  LogIn,
  Monitor,
  X,
  Download,
  CheckCircle2
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { dbService } from '../../services/db';
import { proyectosApi, resolveBackendApiUrl } from '../../services/proyectosApi';
import { SolicitudUsuarioGedipiModal, GoogleAccountPrefill } from '../etapa1/SolicitudUsuarioGedipiModal';
import { GoogleSignInButton } from './GoogleSignInButton';
import { MANUALES_OFICIALES_GEDIPI } from '../../data/undcCatalogos';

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
  { codigo: '001', nombre: 'Manual 001 Investigador Estudiante', audiencia: 'Estudiantes y Egresados de Pregrado' },
  { codigo: '002', nombre: 'Manual 002 Investigador Docente', audiencia: 'Docentes Ordinarios, Investigadores y Contratados' },
  { codigo: '003', nombre: 'Manual 003 Jurado', audiencia: 'Miembros de Jurado Evaluador (Presidente, Secretario, Vocal)' },
  { codigo: '004', nombre: 'Manual 004 Asesor', audiencia: 'Docentes Asesores y Coasesores de Investigación' },
  { codigo: '005', nombre: 'Manual 005 Jefe de Unidad', audiencia: 'Unidad de Investigación, Comité y Decanato' },
  { codigo: '006', nombre: 'Manual 006 Administrador', audiencia: 'Administrador OTI, Biblioteca Central y Mesa de Partes' }
];

const REMEMBER_USER_KEY = 'ingenia_remember_identifier';
const REMEMBERED_ACCOUNTS_KEY = 'ingenia_remembered_accounts';
const REMEMBER_PREF_KEY = 'ingenia_remember_enabled';

interface RememberedAccount {
  identifier: string;
  nombre: string;
  rol: string;
  portalMode: 'GEDIPI' | 'STD';
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [logoSrc, setLogoSrc] = useState('/logo-undc.png');
  const [serverOnline, setServerOnline] = useState<boolean>(false);
  const [isManualesOpen, setIsManualesOpen] = useState(false);
  const [selectedManualCode, setSelectedManualCode] = useState<string | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Login modal & credential state
  const [portalMode, setPortalMode] = useState<'GEDIPI' | 'STD'>('GEDIPI');
  const [rememberedAccounts, setRememberedAccounts] = useState<RememberedAccount[]>(() => {
    try {
      const raw = localStorage.getItem(REMEMBERED_ACCOUNTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((a: any) => a && a.identifier) : [];
    } catch {
      return [];
    }
  });
  const [email, setEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBER_USER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [rememberSession, setRememberSession] = useState<boolean>(() => {
    try {
      const savedPref = localStorage.getItem(REMEMBER_PREF_KEY);
      return savedPref === null ? true : savedPref === 'true';
    } catch {
      return true;
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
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

  const focusLoginCard = (mode: 'GEDIPI' | 'STD') => {
    setPortalMode(mode);
    setError('');
    setForgotMode(false);
    setPendingFirstLoginUser(null);
    usernameInputRef.current?.focus();
    usernameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const persistRememberPreference = async (identifier: string, user?: Usuario) => {
    const cleanId = identifier.trim();
    try {
      localStorage.setItem(REMEMBER_PREF_KEY, String(rememberSession));
      if (rememberSession && cleanId) {
        localStorage.setItem(REMEMBER_USER_KEY, cleanId);
        const nextEntry: RememberedAccount = {
          identifier: cleanId,
          nombre: user?.nombre || cleanId,
          rol: user?.rol || 'Usuario',
          portalMode
        };
        setRememberedAccounts(prev => {
          const filtered = prev.filter(
            item => item.identifier.toLowerCase() !== cleanId.toLowerCase()
          );
          const updated = [nextEntry, ...filtered].slice(0, 8);
          try {
            localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(updated));
          } catch {
            // ignore quota errors
          }
          return updated;
        });
      } else {
        localStorage.removeItem(REMEMBER_USER_KEY);
      }
    } catch {
      // ignore storage errors
    }

    // Notificar al gestor nativo de contraseñas del navegador (Chrome/Edge) en SPAs
    if (rememberSession && cleanId && password) {
      try {
        const CredCtor = (window as any).PasswordCredential;
        if (CredCtor && navigator.credentials?.store) {
          const cred = new CredCtor({
            id: cleanId,
            password,
            name: user?.nombre || cleanId
          });
          await navigator.credentials.store(cred);
        }
      } catch {
        // El navegador puede bloquear o no soportar PasswordCredential; ignorar sin fallar
      }
    }
  };

  const removeRememberedAccount = (identifierToRemove: string) => {
    setRememberedAccounts(prev => {
      const updated = prev.filter(
        item => item.identifier.toLowerCase() !== identifierToRemove.toLowerCase()
      );
      try {
        localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(updated));
        if (localStorage.getItem(REMEMBER_USER_KEY)?.toLowerCase() === identifierToRemove.toLowerCase()) {
          localStorage.removeItem(REMEMBER_USER_KEY);
        }
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowPassword(false);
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
        await dbService.syncFromPostgres().catch(() => { });
        const syncedUser: Usuario = {
          ...apiRes.user,
          nombre: apiRes.user.nombre || apiRes.user.nombres_apellidos || identifierToAuth
        };
        await persistRememberPreference(cleanInput, syncedUser);
        dbService.setCurrentUser(syncedUser, apiRes.token);
        if (syncedUser.debe_cambiar_password || syncedUser.debe_cambiar_clave) {
          setPendingFirstLoginUser(syncedUser);
          setFirstLoginError('');
          setIsSubmitting(false);
          return;
        }
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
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
      await persistRememberPreference(cleanInput, authResult.user);
      if (authResult.user.debe_cambiar_clave || authResult.user.debe_cambiar_password) {
        setPendingFirstLoginUser(authResult.user);
        setFirstLoginError('');
        setIsSubmitting(false);
        return;
      }
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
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
        await dbService.syncFromPostgres().catch(() => { });
        dbService.setCurrentUser(res.user, res.token);
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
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

  const activeManual = selectedManualCode
    ? MANUALES_PORTAL.find(m => m.codigo === selectedManualCode)
    : null;
  const manualMeta = selectedManualCode
    ? MANUALES_OFICIALES_GEDIPI.find(m => m.codigo === selectedManualCode) || MANUALES_OFICIALES_GEDIPI[0]
    : null;

  const descargarManualHTML = (codigo: string, nombre: string) => {
    const info = MANUALES_OFICIALES_GEDIPI.find(m => m.codigo === codigo);
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${nombre}</title><style>body{font-family:Arial,sans-serif;max-width:820px;margin:32px auto;color:#1e293b;line-height:1.6}h1{color:#0b5394;border-bottom:3px solid #ffc107;padding-bottom:8px}.tag{background:#e0f2fe;color:#0b5394;padding:4px 10px;border-radius:6px;font-weight:bold;font-size:12px}</style></head><body><span class="tag">UNDC — PLATAFORMA INGENIA UNDC</span><h1>${nombre}</h1><p><strong>Audiencia / Rol:</strong> ${info?.rol || ''}</p><p>${info?.descripcion || ''}</p><h3>Contenidos Clave del Manual Oficial</h3><ul>${(info?.capitulosClave || []).map(c => `<li>${c}</li>`).join('')}</ul></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nombre.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#083e70] text-slate-800 font-sans flex flex-col">
      {/* 1. BARRA SUPERIOR AZUL INSTITUCIONAL UNDC (#0b5394) */}
      <header className="bg-[#0b5394] border-b-2 border-[#083e70] shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-1 flex items-center justify-center shadow-sm border-2 border-amber-400/90 flex-shrink-0">
              <img
                src={logoSrc}
                onError={handleLogoError}
                alt="Escudo Universidad Nacional de Cañete"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                  INGENIA UNDC
                </h1>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    serverOnline
                      ? 'bg-emerald-500/20 border-emerald-300/60 text-emerald-100'
                      : 'bg-amber-500/20 border-amber-300/60 text-amber-100'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${serverOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-300'}`} />
                  {serverOnline ? 'En línea' : 'Modo Local'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-sky-100/90 truncate">
                Plataforma de Gestión de Investigación y Titulación
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => focusLoginCard('STD')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-all ${
                portalMode === 'STD'
                  ? 'text-white bg-teal-700/90 border-teal-300/70 shadow-xs'
                  : 'text-white/95 bg-white/10 hover:bg-white/20 border-white/25'
              }`}
              title="Acceso al Portal de Trámite Documentario — Mesa de Partes Virtual UNDC"
            >
              <FileText className="w-3.5 h-3.5 text-teal-200" />
              <span>Mesa de Partes Virtual (STD)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSolicitudGooglePrefill(null);
                setIsSolicitudModalOpen(true);
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white/95 bg-white/10 hover:bg-white/20 rounded-lg border border-white/25 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-sky-200" />
              <span>Solicitar acceso (FUT)</span>
            </button>
            <button
              type="button"
              onClick={() => focusLoginCard('GEDIPI')}
              className="px-4 py-2 bg-white hover:bg-sky-50 text-[#0b5394] text-xs sm:text-sm font-black rounded-lg shadow-sm inline-flex items-center gap-2 tracking-wide transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>INICIAR SESIÓN</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. PORTADA PRINCIPAL CON FOTO DE TITULADOS UNDC + VELO AZUL INSTITUCIONAL (#0b5394) */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-7 sm:py-10 overflow-hidden bg-[#083e70]">
        {/* Fondo panorámico con fotografía de titulados UNDC y velo azul institucional */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src="/titulados-undc.png"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-[center_20%] scale-[1.01]"
          />
          {/* Velo elegante en el tono exacto #0b5394 para armonizar y dar legibilidad sin blanquear */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b5394]/65 via-[#0b5394]/50 to-[#062b50]/80" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(8,62,112,0.35)_0%,rgba(6,43,80,0.65)_100%)]" />

          {/* Ondas sutiles en el mismo tono azul institucional #0b5394 / #083e70 */}
          <svg
            viewBox="0 0 600 320"
            className="absolute -top-6 -left-10 w-[320px] sm:w-[440px] opacity-80"
            fill="none"
          >
            <path
              d="M0,0 L480,0 C360,40 280,145 140,185 C65,206 20,245 0,295 Z"
              fill="#0b5394"
              fillOpacity="0.68"
            />
            <path
              d="M0,0 L560,0 C455,20 385,78 295,95 C190,115 115,65 0,130 Z"
              fill="#ffffff"
              fillOpacity="0.08"
            />
          </svg>

          <svg
            viewBox="0 0 600 380"
            className="absolute -bottom-8 -right-8 w-[340px] sm:w-[480px] opacity-85"
            fill="none"
          >
            <path
              d="M600,380 L110,380 C210,330 285,260 355,180 C430,95 495,35 600,15 Z"
              fill="#083e70"
              fillOpacity="0.72"
            />
            <path
              d="M600,380 L230,380 C340,325 405,245 485,155 C525,110 560,80 600,65 Z"
              fill="#ffffff"
              fillOpacity="0.07"
            />
          </svg>
        </div>

        {/* TARJETA CENTRAL DE INICIO DE SESIÓN */}
        <section
          aria-label="Inicio de sesión INGENIA UNDC"
          className="relative z-10 w-full max-w-[430px] bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_24px_60px_rgba(6,32,64,0.42)] border border-white/80 px-6 py-6 sm:px-7 sm:py-7"
        >
          {/* Cabecera institucional dentro de la tarjeta */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3">
              <img
                src={logoSrc}
                onError={handleLogoError}
                alt="Escudo UNDC"
                className="w-11 h-11 object-contain"
              />
              <div className="h-9 w-px bg-slate-200" />
              <div className="text-left leading-tight">
                <p className="text-xl font-black text-[#0b5394] tracking-tight leading-none">UNDC</p>
                <p className="text-[11px] font-medium text-slate-600 mt-0.5 leading-tight">
                  Universidad Nacional<br />de Cañete
                </p>
              </div>
            </div>

            <h2 className="mt-3 text-2xl font-black text-[#0b5394] tracking-tight">
              Ingenia UNDC
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Plataforma de Gestión de Investigación y Titulación
            </p>
          </div>

          {/* Selector de Modo: Portal INGENIA (UI) vs Mesa de Partes (STD) */}
          {!pendingFirstLoginUser && !forgotMode && (
            <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100/90 border border-slate-200/80 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPortalMode('GEDIPI')}
                className={`py-2 px-2 rounded-lg transition-all inline-flex items-center justify-center gap-1.5 ${
                  portalMode === 'GEDIPI'
                    ? 'bg-white text-[#0b5394] shadow-xs border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5 text-[#0b5394]" />
                <span>Portal INGENIA (UI)</span>
              </button>
              <button
                type="button"
                onClick={() => setPortalMode('STD')}
                className={`py-2 px-2 rounded-lg transition-all inline-flex items-center justify-center gap-1.5 ${
                  portalMode === 'STD'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-teal-600" />
                <span>Mesa de Partes (STD)</span>
              </button>
            </div>
          )}

          {/* Contenido del formulario / primer ingreso / recuperación */}
          <div className="mt-4">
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
                  dbService.setCurrentUser(updatedUser, sessionStorage.getItem('gedipi_auth_token') || undefined);
                  sessionStorage.setItem('gedipi_is_logged_in', 'true');
                  setPendingFirstLoginUser(null);
                  startTransition(() => onLoginSuccess(updatedUser));
                }}
                className="space-y-3"
              >
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <strong>Primer ingreso:</strong> Bienvenido(a) {pendingFirstLoginUser.nombre}. Por seguridad, defina su contraseña personal.
                </div>
                {firstLoginError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{firstLoginError}</div>
                )}
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass1}
                  onChange={e => setNewPass1(e.target.value)}
                  placeholder="Nueva contraseña (mín. 6 caracteres)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394] outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass2}
                  onChange={e => setNewPass2(e.target.value)}
                  placeholder="Confirmar nueva contraseña"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394] outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingFirstLoginUser(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-sm">
                    Guardar e ingresar
                  </button>
                </div>
              </form>
            ) : forgotMode ? (
              <form onSubmit={handleForgotSubmit} className="space-y-3.5 text-xs">
                <p className="text-slate-600 leading-relaxed">
                  Ingrese su usuario o correo electrónico para verificar su cuenta y recibir indicaciones de recuperación.
                </p>
                {forgotError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">{forgotError}</div>
                )}
                {forgotMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 leading-relaxed">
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
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394] outline-none"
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
                    className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold"
                  >
                    Consultar
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 text-xs">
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs"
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
                      Tu correo aún no tiene acceso en INGENIA UNDC
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      La cuenta <strong>{googleRequiereState.email}</strong> fue verificada con Google, pero requiere registrarse previamente por Mesa de Partes.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSolicitudGooglePrefill(googleRequiereState);
                        setIsSolicitudModalOpen(true);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Solicitar acceso por Mesa de Partes</span>
                    </button>
                  </div>
                )}

                {rememberedAccounts.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Cuentas recordadas en este navegador
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {rememberedAccounts.map(acc => {
                        const isSelected = email.trim().toLowerCase() === acc.identifier.toLowerCase();
                        return (
                          <div
                            key={acc.identifier}
                            className={`inline-flex items-center rounded-lg border text-[11px] transition-colors ${
                              isSelected
                                ? 'bg-[#0b5394] text-white border-[#0b5394]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-[#0b5394]/50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEmail(acc.identifier);
                                setPortalMode(acc.portalMode || 'GEDIPI');
                                setError('');
                                passwordInputRef.current?.focus();
                              }}
                              className="px-2.5 py-1 font-semibold flex items-center gap-1.5 text-left"
                              title={`${acc.nombre} (${acc.rol})`}
                            >
                              <span>{acc.identifier}</span>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded ${
                                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {acc.rol.split(' ')[0]}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRememberedAccount(acc.identifier)}
                              className={`pr-2 pl-0.5 py-1 opacity-70 hover:opacity-100 ${
                                isSelected ? 'text-white' : 'text-slate-400 hover:text-rose-600'
                              }`}
                              title="Quitar cuenta recordada"
                              aria-label={`Quitar ${acc.identifier}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <form method="post" onSubmit={handleFormLogin} autoComplete="on" className="space-y-3">
                  {error && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="gedipi-login-username" className="block font-bold text-slate-700 mb-1">
                      Usuario o Correo Institucional
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        ref={usernameInputRef}
                        id="gedipi-login-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        list="ingenia-saved-users"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Ingrese su usuario o correo"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white pl-9 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394] outline-none transition-colors"
                      />
                      <datalist id="ingenia-saved-users">
                        {rememberedAccounts.map(acc => (
                          <option key={acc.identifier} value={acc.identifier}>
                            {acc.nombre} ({acc.rol})
                          </option>
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="gedipi-login-password" className="block font-bold text-slate-700">
                        Contraseña
                      </label>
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
                        ref={passwordInputRef}
                        id="gedipi-login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Ingrese su contraseña"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white pl-9 pr-10 py-2.5 text-sm focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394] outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={rememberSession}
                      onChange={e => setRememberSession(e.target.checked)}
                      className="rounded border-slate-300 text-[#0b5394] focus:ring-[#0b5394]/30"
                    />
                    <span>Recordar sesión</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full py-2.5 rounded-xl text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors ${
                      portalMode === 'STD'
                        ? 'bg-teal-700 hover:bg-teal-800'
                        : 'bg-[#0b5394] hover:bg-[#083e70]'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isSubmitting ? 'Verificando...' : 'Ingresar'}</span>
                  </button>
                </form>

                {/* Separador limpio + Botón oficial Acceder con Google */}
                <div className="flex items-center gap-3 py-0.5">
                  <div className="flex-1 border-t border-slate-200" />
                  <span className="text-[11px] font-semibold text-slate-400">o</span>
                  <div className="flex-1 border-t border-slate-200" />
                </div>

                <GoogleSignInButton onCredential={handleGoogleCredential} disabled={isSubmitting} />

                <button
                  type="button"
                  onClick={() => {
                    setSolicitudGooglePrefill(null);
                    setIsSolicitudModalOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100/80 hover:bg-blue-50/80 border border-slate-200/80 text-xs text-slate-600 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#0b5394]" />
                  <span>¿No tienes usuario?</span>
                  <strong className="text-[#0b5394]">Solicitar acceso</strong>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* TARJETA COMPACTA INFERIOR: MANUALES OFICIALES DEL SISTEMA */}
        <section
          aria-label="Manuales oficiales del sistema"
          className="relative z-10 w-full max-w-[660px] mt-4 bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_14px_38px_rgba(6,32,64,0.28)] border border-white/80 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0b5394]/10 border border-[#0b5394]/20 text-[#0b5394] flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-800 leading-tight">
                Manuales Oficiales del Sistema
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consulta los 6 manuales de uso del sistema INGENIA UNDC.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedManualCode(null);
              setIsManualesOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-white hover:bg-[#0b5394]/5 text-slate-700 hover:text-[#0b5394] border border-slate-200 hover:border-[#0b5394]/40 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-all flex-shrink-0"
          >
            <span>Ver manuales</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </main>

      {/* FOOTER INSTITUCIONAL */}
      <footer className="bg-[#083e70] border-t border-[#0b5394]/70 py-2.5 px-4 text-center text-[11px] text-sky-100/90 relative z-10">
        Universidad Nacional de Cañete (UNDC) — Plataforma INGENIA UNDC • Gestión Digital de Procesos de Investigación (RCU N° 068-2026 & RCO N° 503-2025)
      </footer>

      {/* MODAL LISTADO DE LOS 6 MANUALES OFICIALES */}
      {isManualesOpen && !activeManual && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 flex flex-col max-h-[88vh]">
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-200" />
                <h4 className="font-black text-sm">Manuales Oficiales del Sistema — INGENIA UNDC</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsManualesOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded"
                aria-label="Cerrar manuales"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-200">
              {MANUALES_PORTAL.map(manual => (
                <div
                  key={manual.codigo}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-blue-50 text-[#0b5394] border border-blue-200">
                        {manual.codigo}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{manual.nombre}</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{manual.audiencia}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedManualCode(manual.codigo)}
                      className="px-3 py-1.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>Abrir</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL VISOR DEL MANUAL SELECCIONADO */}
      {activeManual && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <h4 className="font-black text-sm">{activeManual.nombre}</h4>
              <button
                type="button"
                onClick={() => setSelectedManualCode(null)}
                className="text-white/80 hover:text-white p-1 rounded"
                aria-label="Volver a manuales"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p>
                <strong>Público objetivo:</strong> {activeManual.audiencia}
              </p>
              <p>{manualMeta?.descripcion}</p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <p className="font-black text-[#0b5394] uppercase text-[11px]">Capítulos incluidos:</p>
                {(manualMeta?.capitulosClave || []).map(cap => (
                  <p key={cap} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{cap}</span>
                  </p>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedManualCode(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Volver al listado
                </button>
                <button
                  type="button"
                  onClick={() => descargarManualHTML(activeManual.codigo, activeManual.nombre)}
                  className="px-4 py-2 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded-lg inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Manual</span>
                </button>
              </div>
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
