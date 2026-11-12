import React, { useState } from 'react';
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
  Sparkles,
  AlertCircle,
  UserCheck,
  UserPlus
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { dbService } from '../../services/db';
import { SolicitudUsuarioGedipiModal } from '../etapa1/SolicitudUsuarioGedipiModal';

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

const MODULE_PILLS = ['Expedientes', 'Asesorías y Jurados', 'Sustentación'] as const;

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [accessMode, setAccessMode] = useState<'form' | 'quick'>('form');
  const [selectedRole, setSelectedRole] = useState<RolUsuario>('Tesista');
  const [email, setEmail] = useState('carlos.mendoza@undc.edu.pe');
  const [password, setPassword] = useState('undc.2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [quickTab, setQuickTab] = useState<'titulacion' | 'finfo'>('titulacion');
  const [isSolicitudModalOpen, setIsSolicitudModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoSrc, setLogoSrc] = useState('/logo-undc.png');

  // When dropdown role changes, auto-fill credentials
  const handleRoleSelectChange = (newRole: RolUsuario) => {
    setSelectedRole(newRole);
    const found = ROLES_CATALOG.find(r => r.rol === newRole);
    if (found) {
      setEmail(found.defaultEmail);
      setPassword('undc.2026');
      setError('');
    }
  };

  const handleFormLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    setTimeout(() => {
      const allUsers = dbService.getUsers();
      const cleanEmail = email.trim().toLowerCase();

      // Check if matches alias or direct email
      const roleMatch = ROLES_CATALOG.find(
        r =>
          r.defaultEmail.toLowerCase() === cleanEmail ||
          r.aliasEmail.toLowerCase() === cleanEmail ||
          (r.rol === selectedRole &&
            (cleanEmail.includes(r.aliasEmail.split('@')[0]) ||
              cleanEmail.includes(r.defaultEmail.split('@')[0])))
      );

      let targetUser: Usuario | undefined;

      if (roleMatch) {
        targetUser =
          allUsers.find(u => u.id === roleMatch.userId) ||
          allUsers.find(u => u.rol === roleMatch.rol);
      } else {
        targetUser = allUsers.find(u => u.email.toLowerCase() === cleanEmail);
      }

      if (targetUser) {
        dbService.setCurrentUser(targetUser);
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
        onLoginSuccess(targetUser);
      } else {
        // Fallback: switch to selectedRole directly
        dbService.switchRole(selectedRole);
        const currentUser = dbService.getCurrentUser();
        sessionStorage.setItem('gedipi_is_logged_in', 'true');
        onLoginSuccess(currentUser);
      }
      setIsSubmitting(false);
    }, 200);
  };

  const handleQuickLogin = (card: RoleQuickCard) => {
    const allUsers = dbService.getUsers();
    const targetUser =
      allUsers.find(u => u.id === card.userId) || allUsers.find(u => u.rol === card.rol);

    if (targetUser) {
      dbService.setCurrentUser(targetUser);
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
      onLoginSuccess(targetUser);
    } else {
      dbService.switchRole(card.rol);
      const currentUser = dbService.getCurrentUser();
      sessionStorage.setItem('gedipi_is_logged_in', 'true');
      onLoginSuccess(currentUser);
    }
  };

  const handleLogoError = () => {
    if (logoSrc === '/logo-undc.png') {
      setLogoSrc('/logo-undc.jpg');
    } else if (logoSrc === '/logo-undc.jpg') {
      setLogoSrc('/logo-undc.svg');
    }
  };

  const filteredCards = ROLES_CATALOG.filter(card => card.proceso === quickTab);
  const currentRoleInfo = ROLES_CATALOG.find(r => r.rol === selectedRole);
  const SelectedRoleIcon = currentRoleInfo?.icon || GraduationCap;

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto bg-[#071633] text-white font-sans selection:bg-amber-400 selection:text-slate-950 flex flex-col">
      {/* ================================================================== */}
      {/* A. FONDO GENERAL (CANVAS AZUL PROFUNDO + GLOWS + RED CONSTELACIÓN) */}
      {/* ================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 20% 18%, #0d2552 0%, rgba(13, 37, 82, 0.72) 38%, transparent 68%), radial-gradient(circle at 82% 85%, #050e24 0%, #071633 70%)'
        }}
      />

      {/* Iluminación ambiental dorada cálida en la esquina superior izquierda */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 z-0 h-80 w-80 sm:h-[430px] sm:w-[430px] rounded-full bg-amber-400/20 blur-[130px]"
      />

      {/* Resplandor sutil cian central en escritorio para profundidad */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 left-[28%] -translate-y-1/2 z-0 hidden lg:block h-72 w-72 rounded-full bg-sky-400/10 blur-[120px]"
      />

      {/* Constelación / red de nodos sutil en la esquina inferior izquierda */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none fixed bottom-0 left-0 z-0 w-64 h-44 sm:w-80 sm:h-56 lg:w-[420px] lg:h-[300px] opacity-65 select-none"
      >
        <defs>
          <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Conexiones de red */}
        <g strokeOpacity="0.32" strokeWidth="1.15">
          <line x1="22" y1="272" x2="88" y2="218" stroke="#38bdf8" />
          <line x1="88" y1="218" x2="156" y2="256" stroke="#eab308" />
          <line x1="88" y1="218" x2="64" y2="148" stroke="#38bdf8" />
          <line x1="64" y1="148" x2="144" y2="170" stroke="#eab308" />
          <line x1="144" y1="170" x2="156" y2="256" stroke="#38bdf8" />
          <line x1="144" y1="170" x2="232" y2="208" stroke="#38bdf8" />
          <line x1="232" y1="208" x2="156" y2="256" stroke="#eab308" />
          <line x1="232" y1="208" x2="312" y2="262" stroke="#38bdf8" />
          <line x1="232" y1="208" x2="268" y2="146" stroke="#eab308" />
          <line x1="144" y1="170" x2="196" y2="108" stroke="#38bdf8" />
          <line x1="64" y1="148" x2="18" y2="112" stroke="#eab308" />
          <line x1="156" y1="256" x2="238" y2="286" stroke="#38bdf8" />
          <line x1="312" y1="262" x2="378" y2="244" stroke="#eab308" />
        </g>
        {/* Nodos luminosos dorados y celestes */}
        <g filter="url(#nodeGlow)">
          <circle cx="22" cy="272" r="3.2" fill="#38bdf8" />
          <circle cx="88" cy="218" r="4.2" fill="#fde047" />
          <circle cx="156" cy="256" r="3.8" fill="#38bdf8" />
          <circle cx="64" cy="148" r="3.4" fill="#38bdf8" />
          <circle cx="144" cy="170" r="4.5" fill="#eab308" />
          <circle cx="232" cy="208" r="3.8" fill="#7dd3fc" />
          <circle cx="268" cy="146" r="2.8" fill="#fde047" />
          <circle cx="196" cy="108" r="2.6" fill="#38bdf8" />
          <circle cx="312" cy="262" r="3.6" fill="#eab308" />
          <circle cx="378" cy="244" r="2.6" fill="#38bdf8" />
          <circle cx="18" cy="112" r="2.4" fill="#fde047" />
          <circle cx="238" cy="286" r="2.5" fill="#7dd3fc" />
        </g>
      </svg>

      {/* ================================================================== */}
      {/* CONTENEDOR PRINCIPAL: COLUMNA ÚNICA MÓVIL / SPLIT 55%-45% DESKTOP  */}
      {/* ================================================================== */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row items-center justify-start lg:justify-between px-4 py-6 sm:px-6 lg:px-12 xl:px-16 gap-6 lg:gap-8">
        {/* ================================================================ */}
        {/* B. PANEL IZQUIERDO: IDENTIDAD INSTITUCIONAL (55% EN DESKTOP)     */}
        {/* ================================================================ */}
        <section className="w-full lg:w-[55%] flex flex-col items-center text-center lg:py-6">
          {/* 1. Escudo Institucional */}
          <div className="mb-3 lg:mb-5 flex justify-center">
            <div className="w-16 h-16 lg:w-28 lg:h-28 rounded-full bg-white p-1.5 lg:p-2 shadow-2xl border-2 border-amber-300/60 ring-4 ring-amber-200/15 flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105">
              <img
                src={logoSrc}
                alt="Escudo Oficial de la Universidad Nacional de Cañete"
                className="w-full h-full object-contain drop-shadow-sm select-none"
                onError={handleLogoError}
              />
            </div>
          </div>

          {/* 2. Nombre de la Universidad */}
          <h1 className="font-serif text-lg sm:text-xl lg:text-3xl font-bold uppercase tracking-wide text-white drop-shadow-sm">
            UNIVERSIDAD NACIONAL DE CAÑETE
          </h1>

          {/* 3. Insignia SUNEDU */}
          <div className="mt-2.5 lg:mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-500/10 px-4 py-1 text-xs font-semibold tracking-widest text-amber-200 uppercase shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>SUNEDU LICENCIADA</span>
          </div>

          {/* 4 & 5. Título Principal Hero + 4 Íconos Vectoriales Flotantes (Solo Desktop) */}
          <div className="relative mt-4 lg:mt-10 w-full max-w-2xl lg:px-20 lg:py-10">
            {/* Ícono 1: Arriba-izquierda (estructura molecular / red geométrica) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              fill="none"
              className="hidden lg:block absolute top-0 left-2 w-12 h-12 xl:w-14 xl:h-14 opacity-85 pointer-events-none"
            >
              <line x1="16" y1="20" x2="32" y2="12" stroke="#38bdf8" strokeWidth="1.6" />
              <line x1="32" y1="12" x2="48" y2="22" stroke="#eab308" strokeWidth="1.6" />
              <line x1="16" y1="20" x2="26" y2="42" stroke="#eab308" strokeWidth="1.6" />
              <line x1="26" y1="42" x2="48" y2="22" stroke="#38bdf8" strokeWidth="1.6" />
              <line x1="26" y1="42" x2="46" y2="48" stroke="#38bdf8" strokeWidth="1.6" />
              <circle cx="32" cy="12" r="4" stroke="#eab308" strokeWidth="1.8" fill="#071633" />
              <circle cx="16" cy="20" r="3.5" stroke="#38bdf8" strokeWidth="1.8" fill="#071633" />
              <circle cx="48" cy="22" r="3.5" stroke="#38bdf8" strokeWidth="1.8" fill="#071633" />
              <circle cx="26" cy="42" r="4.5" stroke="#eab308" strokeWidth="1.8" fill="#071633" />
              <circle cx="46" cy="48" r="3" stroke="#38bdf8" strokeWidth="1.8" fill="#071633" />
            </svg>

            {/* Ícono 2: Arriba-derecha (cubo / hexágono de innovación con nodos) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              fill="none"
              className="hidden lg:block absolute top-0 right-2 w-12 h-12 xl:w-14 xl:h-14 opacity-85 pointer-events-none"
            >
              <polygon
                points="32,8 52,19.5 52,44.5 32,56 12,44.5 12,19.5"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M12 19.5L32 31M52 19.5L32 31M32 31V56"
                stroke="#eab308"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="32" cy="8" r="3" fill="#eab308" />
              <circle cx="52" cy="19.5" r="2.8" fill="#38bdf8" />
              <circle cx="12" cy="19.5" r="2.8" fill="#38bdf8" />
              <circle cx="32" cy="31" r="3.2" fill="#eab308" />
              <circle cx="32" cy="56" r="2.8" fill="#38bdf8" />
            </svg>

            {/* Ícono 3: Abajo-izquierda (lupa analítica con gráfico de barras dentro) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              fill="none"
              className="hidden lg:block absolute bottom-0 left-2 w-12 h-12 xl:w-14 xl:h-14 opacity-85 pointer-events-none"
            >
              <circle cx="28" cy="27" r="16" stroke="#38bdf8" strokeWidth="1.8" />
              <line x1="39.5" y1="38.5" x2="53" y2="52" stroke="#eab308" strokeWidth="2.6" strokeLinecap="round" />
              <rect x="19" y="29" width="3.5" height="7" rx="1" stroke="#38bdf8" strokeWidth="1.4" />
              <rect x="26" y="24" width="3.5" height="12" rx="1" stroke="#eab308" strokeWidth="1.4" />
              <rect x="33" y="20" width="3.5" height="16" rx="1" stroke="#38bdf8" strokeWidth="1.4" />
            </svg>

            {/* Ícono 4: Abajo-derecha (red de conexiones / nodos ramificados) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              fill="none"
              className="hidden lg:block absolute bottom-0 right-2 w-12 h-12 xl:w-14 xl:h-14 opacity-85 pointer-events-none"
            >
              <path
                d="M14 48V34C14 29 18 26 23 26H41C46 26 50 23 50 18V14"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M32 26V14M32 26V48"
                stroke="#eab308"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="14" cy="48" r="3.5" stroke="#38bdf8" strokeWidth="1.7" fill="#071633" />
              <circle cx="32" cy="48" r="3.5" stroke="#eab308" strokeWidth="1.7" fill="#071633" />
              <circle cx="32" cy="14" r="3.5" stroke="#38bdf8" strokeWidth="1.7" fill="#071633" />
              <circle cx="50" cy="14" r="3.5" stroke="#eab308" strokeWidth="1.7" fill="#071633" />
              <circle cx="32" cy="26" r="3.5" fill="#eab308" />
            </svg>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold tracking-tight text-white drop-shadow-md">
              INGENIA UNDC
            </h2>

            <p className="mt-1.5 lg:mt-3 text-slate-300 text-xs sm:text-base lg:text-lg font-normal leading-relaxed">
              Sistema de Gestión de Investigación y Titulación
              <span className="block text-slate-300/90 mt-0.5">• Facultad de Ingeniería</span>
            </p>
          </div>

          {/* 6. Píldoras Inferiores de Módulos (Desktop: bajo el bloque izquierdo) */}
          <div className="hidden lg:flex flex-wrap items-center justify-center gap-2.5 mt-8">
            {MODULE_PILLS.map(pill => (
              <span
                key={pill}
                className="rounded-full border border-white/15 bg-white/5 backdrop-blur-sm px-4 py-1.5 text-xs sm:text-sm text-slate-300"
              >
                {pill}
              </span>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* C. PANEL DERECHO: TARJETA GLASSMORPHISM DE LOGIN (45% EN DESKTOP)*/}
        {/* ================================================================ */}
        <section className="relative w-full lg:w-[45%] flex flex-col items-center justify-center">
          {/* Destello dorado sutil detrás del borde derecho de la tarjeta */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 top-1/2 -translate-y-1/2 z-0 h-72 w-56 rounded-full bg-amber-400/20 blur-[110px]"
          />

          {/* Tarjeta Glassmorphism */}
          <div className="relative z-10 w-full max-w-md mx-auto backdrop-blur-xl bg-[#132342]/75 rounded-2xl sm:rounded-[28px] p-5 sm:p-8 shadow-2xl border border-white/20 ring-1 ring-amber-300/20">
            {/* 2. Cabecera del Formulario */}
            <div className="text-left">
              <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Bienvenido al Portal Institucional
              </h3>
              <p className="text-sm text-slate-300/80 mt-1">
                Seleccione su rol y acceda a su panel oficial
              </p>
            </div>

            {/* 3. Selector de Pestañas (Segmented Control tipo Píldora) */}
            <div className="rounded-full bg-slate-800/80 p-1.5 border border-white/10 grid grid-cols-2 gap-1 my-5">
              <button
                type="button"
                onClick={() => setAccessMode('form')}
                className={`min-h-[46px] rounded-full py-2.5 px-2.5 text-xs sm:text-sm text-center leading-tight transition-all flex items-center justify-center ${
                  accessMode === 'form'
                    ? 'bg-white text-slate-900 font-semibold shadow-md'
                    : 'text-slate-300 hover:text-white font-medium'
                }`}
              >
                Formulario de Credenciales
              </button>
              <button
                type="button"
                onClick={() => setAccessMode('quick')}
                className={`min-h-[46px] rounded-full py-2.5 px-2.5 text-xs sm:text-sm text-center leading-tight transition-all flex items-center justify-center ${
                  accessMode === 'quick'
                    ? 'bg-white text-slate-900 font-semibold shadow-md'
                    : 'text-slate-300 hover:text-white font-medium'
                }`}
              >
                Acceso Rápido
              </button>
            </div>

            {/* ============================================================ */}
            {/* MODO 1: FORMULARIO DE CREDENCIALES                           */}
            {/* ============================================================ */}
            {accessMode === 'form' && (
              <form onSubmit={handleFormLogin} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* 1. ROL INSTITUCIONAL */}
                <div>
                  <label
                    htmlFor="login-role-select"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"
                  >
                    1. ROL INSTITUCIONAL
                  </label>
                  <div className="relative">
                    <SelectedRoleIcon className="w-4 h-4 text-amber-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="login-role-select"
                      value={selectedRole}
                      onChange={e => handleRoleSelectChange(e.target.value as RolUsuario)}
                      className="w-full min-h-[46px] rounded-xl bg-slate-900/70 border border-white/15 pl-10 pr-10 py-3 text-white text-base sm:text-sm font-medium focus:outline-none focus:border-amber-300/60 focus:ring-2 focus:ring-blue-500/30 appearance-none cursor-pointer transition-all"
                    >
                      <optgroup label="PROCESO 1: TITULACIÓN (8 Roles)" className="bg-slate-950 text-amber-300">
                        <option value="Tesista" className="bg-slate-900 text-white">
                          Tesista — Egresado / Solicitud &amp; Tesis
                        </option>
                        <option value="Unidad de Investigación" className="bg-slate-900 text-white">
                          Unidad de Investigación — Dirección &amp; V°B°
                        </option>
                        <option value="Asesor / Coasesor" className="bg-slate-900 text-white">
                          Asesor / Coasesor — A1, Proyecto &amp; 90 Días
                        </option>
                        <option value="Jurado Evaluador" className="bg-slate-900 text-white">
                          Jurado Evaluador — Dictamen, Aptitud &amp; Acta
                        </option>
                        <option value="Comité de Investigación" className="bg-slate-900 text-white">
                          Comité de Investigación — Terna de Jurados
                        </option>
                        <option value="Decanato" className="bg-slate-900 text-white">
                          Decanato — Resoluciones Decanales (RD)
                        </option>
                        <option value="Mesa de Partes (STD)" className="bg-slate-900 text-white">
                          Mesa de Partes (STD) — Trámite Oficial
                        </option>
                        <option value="Biblioteca Central" className="bg-slate-900 text-white">
                          Biblioteca Central — ALICIA / RENATI
                        </option>
                      </optgroup>
                      <optgroup label="PROCESO 2: FERIAS FINFO &amp; LOGÍSTICA (4 Roles)" className="bg-slate-950 text-amber-300">
                        <option value="OPP" className="bg-slate-900 text-white">
                          OPP — Presupuesto &amp; Metas POI
                        </option>
                        <option value="DGA" className="bg-slate-900 text-white">
                          DGA — Dirección General de Administración
                        </option>
                        <option value="Oficina de Abastecimiento" className="bg-slate-900 text-white">
                          Oficina de Abastecimiento — Órdenes &amp; TDR
                        </option>
                        <option value="Contabilidad / Tesorería" className="bg-slate-900 text-white">
                          Contabilidad / Tesorería — SIAF &amp; Pagos
                        </option>
                      </optgroup>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* Tarjeta de Vista Previa del Usuario Seleccionado */}
                  {currentRoleInfo && (
                    <div className="rounded-xl bg-slate-800/55 border border-white/15 p-3 mt-2.5 flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-full bg-sky-100 text-slate-900 flex items-center justify-center shrink-0 shadow-sm">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="text-sm font-bold text-white truncate">{currentRoleInfo.nombre}</p>
                        <p className="text-xs text-slate-300 truncate">{currentRoleInfo.cargo}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. CORREO INSTITUCIONAL */}
                <div>
                  <label
                    htmlFor="login-email-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-300 mt-4 mb-1.5"
                  >
                    2. CORREO INSTITUCIONAL
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="usuario@undc.edu.pe"
                      className="w-full min-h-[46px] rounded-xl bg-slate-900/70 border border-white/15 pl-10 pr-4 py-3 text-white text-base sm:text-sm placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60 focus:ring-2 focus:ring-blue-500/30 transition-all"
                    />
                  </div>
                </div>

                {/* 3. CONTRASEÑA DE ACCESO */}
                <div>
                  <label
                    htmlFor="login-password-input"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-300 mt-4 mb-1.5"
                  >
                    3. CONTRASEÑA DE ACCESO
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Contraseña"
                      className="w-full min-h-[46px] rounded-xl bg-slate-900/70 border border-white/15 pl-10 pr-12 py-3 text-white text-base sm:text-sm placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60 focus:ring-2 focus:ring-blue-500/30 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[46px] min-h-[46px] flex items-center justify-center text-slate-400 hover:text-white transition-colors rounded-lg"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Botón Principal CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#1366d6] to-[#1d7dfa] hover:from-[#1870e8] hover:to-[#2b89ff] text-white font-semibold text-base sm:text-sm py-3.5 px-6 mt-6 shadow-lg shadow-blue-600/35 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-75 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Iniciando sesión...</span>
                    </span>
                  ) : (
                    <>
                      <span>Iniciar Sesión en mi Panel</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ============================================================ */}
            {/* MODO 2: ACCESO RÁPIDO POR ROL (1 CLIC - 12 ROLES)            */}
            {/* ============================================================ */}
            {accessMode === 'quick' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-900/65 p-1 border border-white/10 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setQuickTab('titulacion')}
                    className={`min-h-[46px] rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all ${
                      quickTab === 'titulacion'
                        ? 'bg-gradient-to-r from-[#1366d6] to-[#1d7dfa] text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Titulación (8)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickTab('finfo')}
                    className={`min-h-[46px] rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all ${
                      quickTab === 'finfo'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    FINFO &amp; Logística (4)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {filteredCards.map(card => {
                    const IconComponent = card.icon;
                    return (
                      <button
                        key={card.rol}
                        type="button"
                        onClick={() => handleQuickLogin(card)}
                        className="w-full min-h-[46px] p-3 rounded-xl bg-slate-800/55 hover:bg-slate-800/90 border border-white/15 hover:border-amber-300/60 transition-all text-left flex flex-col justify-between group cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-sky-100/15 border border-sky-300/30 text-amber-300 flex items-center justify-center shrink-0">
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-white leading-tight truncate">
                              {card.rol}
                            </h4>
                            <p className="text-[11px] text-slate-300 truncate mt-0.5">{card.nombre}</p>
                            <p className="text-[10px] text-slate-400 truncate">{card.cargo}</p>
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-semibold text-sky-300 group-hover:text-amber-300 transition-colors">
                          <span>Ingresar directo</span>
                          <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Acción secundaria: Solicitud de usuario para egresados */}
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-col items-center gap-2 text-center">
              <button
                type="button"
                onClick={() => setIsSolicitudModalOpen(true)}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-amber-200 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-amber-300 shrink-0" />
                <span>¿Egresado sin acceso? Solicitar creación de cuenta</span>
              </button>
            </div>
          </div>

          {/* 6. Píldoras Inferiores de Módulos (Celular / Tablet: debajo de la tarjeta) */}
          <div className="flex lg:hidden flex-wrap items-center justify-center gap-2 mt-6">
            {MODULE_PILLS.map(pill => (
              <span
                key={pill}
                className="rounded-full border border-white/15 bg-white/5 backdrop-blur-sm px-4 py-1.5 text-xs sm:text-sm text-slate-300"
              >
                {pill}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Modal para solicitud de usuario por nuevos egresados */}
      <SolicitudUsuarioGedipiModal
        isOpen={isSolicitudModalOpen}
        onClose={() => setIsSolicitudModalOpen(false)}
        onSuccess={() => {
          setIsSolicitudModalOpen(false);
          alert('Solicitud enviada a la Unidad de Investigación. Recibirá su confirmación por correo institucional.');
        }}
      />
    </div>
  );
};
