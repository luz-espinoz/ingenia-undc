import React, { useState, useEffect } from 'react';
import {
  Mail,
  Inbox,
  Send,
  Star,
  Clock,
  Paperclip,
  CheckCircle,
  AlertCircle,
  Eye,
  X,
  Search,
  Filter,
  Building,
  Calendar,
  ShieldCheck,
  CheckCheck,
  Check,
  History
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { UndcLogo } from '../common/UndcLogo';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { matchesRol, dbService } from '../../services/db';

interface BuzonCorreoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Usuario;
}

interface CorreoInstitucional {
  id: string;
  de: string;
  deEmail: string;
  para: string;
  paraEmail: string;
  origenRol: RolUsuario;
  destinoRol: RolUsuario;
  asunto: string;
  cuerpo: string;
  fecha: string;
  leido: boolean;
  prioridad: 'URGENTE' | 'ALTA' | 'NORMAL';
  categoria: 'USUARIOS' | 'ASESOR' | 'JURADO' | 'SUSTENTACION' | 'REPOSITORIO' | 'FINFO' | 'STD';
  documentoAdjunto?: {
    nombre: string;
    tipo: TipoDocumentoOficial;
    data?: any;
  };
}

export const BuzonCorreoModal: React.FC<BuzonCorreoModalProps> = ({
  isOpen,
  onClose,
  currentUser
}) => {
  const [mainTab, setMainTab] = useState<'RECIBIDOS' | 'ENVIADOS'>('RECIBIDOS');
  const [correos, setCorreos] = useState<CorreoInstitucional[]>([]);
  const [selectedCorreo, setSelectedCorreo] = useState<CorreoInstitucional | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('TODOS');
  const [filtroNoLeidos, setFiltroNoLeidos] = useState(false);

  // Document Viewer Modal
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerTipo, setViewerTipo] = useState<TipoDocumentoOficial>('RESOLUCION_ASESOR');
  const [viewerData, setViewerData] = useState<any>(null);

  // Construir la lista completa de correos oficiales institucionales
  useEffect(() => {
    const listaCorreos: CorreoInstitucional[] = [
      // 1. Solicitud y confirmación de creación de usuario GEDIPI
      {
        id: 'email-001-req',
        de: `${currentUser.nombre}`,
        deEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        para: 'Mesa de Ayuda GEDIPI — Unidad de Investigación',
        paraEmail: 'gedipi.soporte@undc.edu.pe',
        origenRol: 'Tesista',
        destinoRol: 'Unidad de Investigación',
        asunto: 'Solicitud de Creación de Usuario en la Plataforma GEDIPI — UNDC',
        cuerpo: `Estimada Unidad de Investigación,\n\nPor medio del presente solicito la creación de mis credenciales de acceso a la Plataforma GEDIPI para dar inicio formal al proceso de titulación profesional para la carrera de Agronomía.\n\nDatos del postulante:\n• Nombres: ${currentUser.nombre}\n• Código: 2019120412\n• Escuela: Ingeniería Agrónoma`,
        fecha: '2026-09-08 09:15:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'USUARIOS'
      },
      {
        id: 'email-001',
        de: 'Mesa de Ayuda GEDIPI — Unidad de Investigación',
        deEmail: 'gedipi.soporte@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Unidad de Investigación',
        destinoRol: 'Tesista',
        asunto: 'Confirmación y Credenciales de Acceso a la Plataforma GEDIPI — UNDC',
        cuerpo: `Estimado(a) ${currentUser.nombre},\n\nNos complace informarle que su solicitud de creación de usuario en la Plataforma GEDIPI ha sido APROBADA satisfactoriamente por la Unidad de Investigación de la Universidad Nacional de Cañete.\n\nSus credenciales oficiales de acceso son:\n• Usuario / Correo: ${currentUser.email || 'carlos.mendoza@undc.edu.pe'}\n• Rol Asignado: ${currentUser.rol}\n• Perfil Institucional: Habilitado para tramitación académica y de titulación.\n\nPuede acceder ingresando al portal institucional https://gedipi.undc.edu.pe con su contraseña temporal. Por motivos de seguridad, se le solicitará actualizar su clave en el primer inicio de sesión.`,
        fecha: '2026-09-10 08:30:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'USUARIOS'
      },

      // 2. Notificación de Resolución de Designación de Asesor
      {
        id: 'email-002',
        de: 'Decanato de la Facultad de Ingeniería Agraria',
        deEmail: 'decanato.fia@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Decanato',
        destinoRol: 'Tesista',
        asunto: 'NOTIFICACIÓN OFICIAL: Resolución de Decanato N° RD-0142-2026-UNDC/FIA (Designación de Asesor)',
        cuerpo: `Por disposición del señor Decano de la Facultad de Ingeniería Agraria de la Universidad Nacional de Cañete, se le notifica formalmente la emisión de la Resolución de Decanato N° RD-0142-2026-UNDC/FIA.\n\nMediante el citado acto administrativo se oficializa la designación del Dr. Víctor Raúl Sánchez Paredes (Docente RENACYT N° P0018420) como su Asesor Principal de Tesis.\n\nSe le instruye a coordinar con su asesor las sesiones de tutoría y registrar el proyecto formal formalmente en el módulo Etapa 2 de GEDIPI.`,
        fecha: '2026-09-20 09:30:00',
        leido: true,
        prioridad: 'URGENTE',
        categoria: 'ASESOR',
        documentoAdjunto: {
          nombre: 'RD_0142_2026_Designacion_Asesor.pdf',
          tipo: 'RESOLUCION_ASESOR',
          data: { numero_resolucion: 'RD-N°-0142-2026-UNDC/FIA' }
        }
      },
      {
        id: 'email-002-asesor',
        de: 'Decanato de la Facultad de Ingeniería Agraria',
        deEmail: 'decanato.fia@undc.edu.pe',
        para: 'Dr. Víctor Raúl Sánchez Paredes',
        paraEmail: 'victor.sanchez@undc.edu.pe',
        origenRol: 'Decanato',
        destinoRol: 'Asesor / Coasesor',
        asunto: 'NOTIFICACIÓN OFICIAL: RD-N°-0142-2026-UNDC/FIA — Designación como Asesor de Tesis',
        cuerpo: `Estimado Dr. Sánchez Paredes,\n\nSe le notifica que mediante RD-0142-2026 ha sido designado formalmente como Asesor Principal de la tesis del Bach. Carlos Mendoza. Puede ingresar a GEDIPI para revisar el proyecto.`,
        fecha: '2026-09-20 09:35:00',
        leido: true,
        prioridad: 'URGENTE',
        categoria: 'ASESOR',
        documentoAdjunto: {
          nombre: 'RD_0142_2026_Designacion_Asesor.pdf',
          tipo: 'RESOLUCION_ASESOR',
          data: { numero_resolucion: 'RD-N°-0142-2026-UNDC/FIA' }
        }
      },

      // 3. Remisión de oficio del proyecto de tesis a los 3 Jurados Evaluadores
      {
        id: 'email-003',
        de: 'Unidad de Investigación — Mesa de Partes',
        deEmail: 'investigacion@undc.edu.pe',
        para: 'Dr. Roberto Flores, Mg. Carlos Solano, Dr. Manuel Carrión',
        paraEmail: 'jurados.evaluadores@undc.edu.pe',
        origenRol: 'Unidad de Investigación',
        destinoRol: 'Jurado Evaluador',
        asunto: 'Oficio Múltiple N° 045-2026-UI: Remisión de Proyecto de Tesis para Dictamen Individual (15 días)',
        cuerpo: `Estimados miembros del Jurado Evaluador,\n\nDe conformidad con la Resolución Decanal RD-N°-0384-2026-UNDC/FIA, se les remite en formato digital el Proyecto de Tesis titulado:\n"OPTIMIZACIÓN DEL RENDIMIENTO EN CULTIVO DE VID MEDIANTE RIEGO POR GOTEO EN EL VALLE DE CAÑETE"\nPresentado por el Bach. Carlos Alberto Mendoza Vega.\n\nSe les recuerda que disponen del plazo perentorio de quince (15) días hábiles para emitir su dictamen individual en la Plataforma GEDIPI conforme a la rúbrica oficial institucional.`,
        fecha: '2026-09-28 09:15:00',
        leido: true,
        prioridad: 'URGENTE',
        categoria: 'JURADO',
        documentoAdjunto: {
          nombre: 'RD_0384_2026_Jurados.pdf',
          tipo: 'RESOLUCION_JURADOS',
          data: { numero_resolucion: 'RD-N°-0384-2026-UNDC/FIA' }
        }
      },
      {
        id: 'email-003-tesista',
        de: 'Decanato de la Facultad de Ingeniería Agraria',
        deEmail: 'decanato.fia@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Decanato',
        destinoRol: 'Tesista',
        asunto: 'Notificación de RD-N°-0384-2026: Nombramiento de Jurado Evaluador',
        cuerpo: `Se le informa que la Facultad ha emitido la Resolución Decanal que oficializa la terna de jurados evaluadores para su dictamen de proyecto.`,
        fecha: '2026-09-28 09:20:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'JURADO',
        documentoAdjunto: {
          nombre: 'RD_0384_2026_Jurados.pdf',
          tipo: 'RESOLUCION_JURADOS',
          data: { numero_resolucion: 'RD-N°-0384-2026-UNDC/FIA' }
        }
      },

      // 4. Dictamen de aptitud y fecha de defensa / Notificación al tesista para pagos
      {
        id: 'email-004',
        de: 'Coordinación de Grados y Títulos — Unidad de Investigación',
        deEmail: 'gradosytitulos@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Unidad de Investigación',
        destinoRol: 'Tesista',
        asunto: 'Dictamen Favorable de Aptitud y Requerimiento de Abono de Tasa de Sustentación',
        cuerpo: `Estimado(a) graduando,\n\nSe le comunica que el Jurado Evaluador ha emitido el DICTAMEN DE APTITUD FAVORABLE para la sustentación pública de su tesis.\n\nA fin de proceder con la programación de la fecha y expedición de la Resolución Decanal respectiva, deberá registrar en el módulo de la Etapa 5 de GEDIPI:\n1. Voucher de pago por Derecho de Sustentación (Tasa TUPA UNDC: S/ 380.00 al Banco de la Nación).\n2. Constancia de no adeudo de biblioteca y laboratorios.\n3. Ejemplar completo en PDF del informe final con visto bueno de su asesor.`,
        fecha: '2026-10-22 14:00:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'SUSTENTACION',
        documentoAdjunto: {
          nombre: 'Dictamen_Aptitud_Jurado.pdf',
          tipo: 'FORMATO_DICTAMEN',
          data: {}
        }
      },

      // 5. Solicitud formal de sustentación y RD de Sustentación
      {
        id: 'email-005',
        de: 'Decanato de la Facultad de Ingeniería Agraria',
        deEmail: 'decanato.fia@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Decanato',
        destinoRol: 'Tesista',
        asunto: 'NOTIFICACIÓN OFICIAL: RD-N°-0512-2026-UNDC/FIA — Programación de Sustentación Pública',
        cuerpo: `Se notifica formalmente la Resolución de Decanato N° RD-0512-2026-UNDC/FIA, mediante la cual se AUTORIZA la sustentación pública de la tesis para optar el Título Profesional de Ingeniero Agrónomo.\n\nDatos de la convocatoria:\n• Fecha: 28 de noviembre de 2026\n• Hora: 10:00 horas (tolerancia máxima 10 minutos)\n• Lugar: Paraninfo Institucional, Campus San Luis (San Vicente de Cañete)\n• Modalidad: Presencial con transmisión institucional\n• Jurado: Dr. Roberto Flores (Pres.), Mg. Carlos Solano (Sec.), Dr. Manuel Carrión (Voc.)`,
        fecha: '2026-10-28 14:25:00',
        leido: false,
        prioridad: 'URGENTE',
        categoria: 'SUSTENTACION',
        documentoAdjunto: {
          nombre: 'RD_0512_2026_Autorizacion_Sustentacion.pdf',
          tipo: 'RESOLUCION_SUSTENTACION',
          data: { numero_resolucion: 'RD-N°-0512-2026-UNDC/FIA' }
        }
      },

      // 6. Constancia de Repositorio Institucional
      {
        id: 'email-006',
        de: 'Biblioteca Central — Repositorio Institucional ALICIA / RENATI',
        deEmail: 'repositorio@undc.edu.pe',
        para: `${currentUser.nombre}`,
        paraEmail: currentUser.email || 'carlos.mendoza@undc.edu.pe',
        origenRol: 'Biblioteca Central',
        destinoRol: 'Tesista',
        asunto: 'Constancia Oficial de Repositorio Institucional N° CR-2026-0142 — Publicación en ALICIA/SUNEDU',
        cuerpo: `Estimado(a) Bach. ${currentUser.nombre},\n\nLa Dirección de Biblioteca Central de la Universidad Nacional de Cañete certifica que su trabajo de investigación ha superado satisfactoriamente el control bibliométrico, validación de metadatos Dublin Core y verificación de la Hoja de Conformidad firmada por el Jurado Evaluador.\n\nSu tesis ha quedado depositada y publicada en acceso abierto en el Repositorio Institucional:\n• Handle URI: http://repositorio.undc.edu.pe/handle/undc/2026/0412\n• Identificador ALICIA CONCYTEC: PE-UNDC-AGR-2026-00412\n• Código ORCID vinculado: 0000-0002-1845-9874\n\nSe adjunta la Constancia Oficial de Repositorio Institucional con firma digital y código de validación QR.`,
        fecha: '2026-11-06 16:30:00',
        leido: false,
        prioridad: 'ALTA',
        categoria: 'REPOSITORIO',
        documentoAdjunto: {
          nombre: 'Constancia_Repositorio_CR_2026_0142.pdf',
          tipo: 'CONSTANCIA_REPOSITORIO',
          data: { numero_constancia: 'CR-2026-0142' }
        }
      },

      // 7. Proceso 2: FINFO y Adquisición Logística SIAF
      {
        id: 'email-007',
        de: 'Dirección General de Administración — Oficina de Tesorería',
        deEmail: 'tesoreria.siaf@undc.edu.pe',
        para: 'Dra. Elizabeth Ramos Huamán (Unidad de Investigación)',
        paraEmail: 'investigacion@undc.edu.pe',
        origenRol: 'Contabilidad / Tesorería',
        destinoRol: 'Unidad de Investigación',
        asunto: 'Liquidación Financiera y Notificación de Pago SIAF N° 00004589 — VII Feria FINFO 2026',
        cuerpo: `Se comunica que la Oficina de Tesorería ha culminado la fase de GIRO y PAGO del expediente de contratación logística para la VII Feria FINFO 2026 (Orden de Servicio OCS-2026-001842).\n\nDetalle de la transacción SIAF-SP:\n• Expediente SIAF: 00004589-2026 (Pliego 542 UNDC)\n• Monto Liquidado: S/ 8,500.00\n• Comprobante de Pago CUT: CP-2026-00389\n• Abono Confirmado: CCI Banco de la Nación N° 018-000-0000458912-45\n• Estado: PAGADO Y ARCHIVADO AL 100%`,
        fecha: '2026-11-09 11:35:00',
        leido: false,
        prioridad: 'ALTA',
        categoria: 'FINFO',
        documentoAdjunto: {
          nombre: 'Expediente_SIAF_00004589_2026.pdf',
          tipo: 'EXPEDIENTE_SIAF',
          data: { numero_expediente_siaf: '00004589-2026' }
        }
      },

      // 8. FINFO: Derivación de Plan de Trabajo por UI hacia OPP
      {
        id: 'email-008',
        de: 'Dra. Elizabeth Ramos Huamán (Unidad de Investigación)',
        deEmail: 'investigacion@undc.edu.pe',
        para: 'Oficina de Planificación y Presupuesto (OPP)',
        paraEmail: 'opp@undc.edu.pe',
        origenRol: 'Unidad de Investigación',
        destinoRol: 'OPP',
        asunto: 'Remisión de Plan de Trabajo Anual Feria FINFO 2026 para Certificación CEPLAN',
        cuerpo: `Estimado Director de Planificación y Presupuesto,\n\nSe eleva formalmente el Plan de Trabajo Institucional de la VII Feria FINFO 2026 con un presupuesto estimado de S/ 45,200.00 para la expedición de la Certificación de Crédito Presupuestario (CCP) y su vinculación con la Meta POI AOI00014500028.`,
        fecha: '2026-11-02 10:05:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'FINFO'
      },

      // 9. Mesa de Partes: Ingreso de Expediente STD
      {
        id: 'email-009',
        de: 'Mesa de Partes General (STD)',
        deEmail: 'mesadepartes@undc.edu.pe',
        para: 'Comité de Ética e Investigación - FIA',
        paraEmail: 'comite.investigacion@undc.edu.pe',
        origenRol: 'Mesa de Partes (STD)',
        destinoRol: 'Comité de Investigación',
        asunto: 'Derivación de Expediente STD-2026-00412 con FUT para Nombramiento de Jurado',
        cuerpo: `Se deriva el expediente documentario presentado por el Bach. Carlos Mendoza con FUT N° 00412 para la evaluación de requisitos y propuesta de la terna de jurados evaluadores.`,
        fecha: '2026-09-22 10:20:00',
        leido: true,
        prioridad: 'ALTA',
        categoria: 'STD'
      }
    ];

    setCorreos(listaCorreos);
  }, [currentUser]);

  if (!isOpen) return null;

  // Filtrado estricto: Recibidos (destino === currentUser.rol && origen !== currentUser.rol)
  // vs Enviados (origen === currentUser.rol)
  const correosRecibidos = correos.filter(
    c => matchesRol(c.destinoRol, currentUser.rol) && !matchesRol(c.origenRol, currentUser.rol)
  );

  const correosEnviados = correos.filter(
    c => matchesRol(c.origenRol, currentUser.rol)
  );

  const currentList = mainTab === 'RECIBIDOS' ? correosRecibidos : correosEnviados;

  const filteredCorreos = currentList.filter(c => {
    const matchesSearch =
      c.asunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.de.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.para.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.cuerpo.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = filtroCategoria === 'TODOS' || c.categoria === filtroCategoria;
    const matchesNoLeido = !filtroNoLeidos || !c.leido;

    return matchesSearch && matchesCat && matchesNoLeido;
  });

  const unreadReceivedCount = correosRecibidos.filter(c => !c.leido).length;

  const handleSelectEmail = (c: CorreoInstitucional) => {
    setSelectedCorreo(c);
    c.leido = true;
  };

  const handleOpenAttachment = (c: CorreoInstitucional) => {
    if (c.documentoAdjunto) {
      setViewerTipo(c.documentoAdjunto.tipo);
      setViewerData(c.documentoAdjunto.data || {});
      setViewerOpen(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden border-2 border-undc-accent font-sans">
        {/* Top Header Webmail UNDC */}
        <div className="bg-undc-primary px-6 py-3 text-white flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <UndcLogo size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm tracking-wide">UNDC Webmail</span>
                <span className="bg-undc-accent text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                  @undc.edu.pe
                </span>
                <span className="bg-white/10 text-white text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/20">
                  Rol: {currentUser.rol}
                </span>
              </div>
              <p className="text-[10px] text-slate-200">
                Buzón Institucional Separado: Recibidos de Otros Roles vs Mi Historial de Enviados
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-slate-200">{currentUser.email || 'carlos.mendoza@undc.edu.pe'}</span>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              title="Cerrar Webmail"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Webmail Layout: Sidebar + List + Reader */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sub-Sidebar de Carpetas y Filtros */}
          <div className="w-60 bg-slate-50 border-r border-slate-200 p-3 space-y-4 flex flex-col justify-between text-xs flex-shrink-0 hidden md:flex">
            <div className="space-y-3">
              {/* Selector de Pestañas: Recibidos vs Enviados */}
              <div className="bg-slate-200/80 p-1 rounded-xl flex flex-col gap-1">
                <button
                  onClick={() => {
                    setMainTab('RECIBIDOS');
                    setSelectedCorreo(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-bold transition-all ${
                    mainTab === 'RECIBIDOS'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-undc-accent" />
                    <span>Bandeja de Entrada</span>
                  </div>
                  {unreadReceivedCount > 0 ? (
                    <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                      {unreadReceivedCount}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">({correosRecibidos.length})</span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setMainTab('ENVIADOS');
                    setSelectedCorreo(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-bold transition-all ${
                    mainTab === 'ENVIADOS'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-sky-400" />
                    <span>Mi Historial / Enviados</span>
                  </div>
                  <span className="text-[10px] text-slate-400">({correosEnviados.length})</span>
                </button>
              </div>

              {/* Categorías institucionales */}
              <div className="space-y-1 pt-2 border-t border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-2">
                  Filtros Temáticos
                </p>

                <button
                  onClick={() => setFiltroCategoria('TODOS')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'TODOS' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <span>Todos los correos</span>
                </button>

                <button
                  onClick={() => setFiltroCategoria('ASESOR')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'ASESOR' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  <span>R.D. de Asesor</span>
                </button>

                <button
                  onClick={() => setFiltroCategoria('JURADO')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'JURADO' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <Building className="w-3.5 h-3.5 text-purple-600" />
                  <span>R.D. de Jurados</span>
                </button>

                <button
                  onClick={() => setFiltroCategoria('SUSTENTACION')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'SUSTENTACION' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>Sustentación</span>
                </button>

                <button
                  onClick={() => setFiltroCategoria('REPOSITORIO')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'REPOSITORIO' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ALICIA / Repositorio</span>
                </button>

                <button
                  onClick={() => setFiltroCategoria('FINFO')}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    filtroCategoria === 'FINFO' ? 'bg-undc-primary/10 text-undc-primary font-bold' : 'text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <Paperclip className="w-3.5 h-3.5 text-rose-600" />
                  <span>Ferias FINFO & SIAF</span>
                </button>
              </div>
            </div>

            {/* Banner inferior de validez legal */}
            <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl text-[10px] text-blue-900 leading-tight space-y-1">
              <p className="font-bold flex items-center gap-1 text-undc-primary">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                <span>Notificación Oficial</span>
              </p>
              <p className="text-slate-600">
                Los correos emitidos en GEDIPI tienen valor de notificación formal conforme al TUO de la Ley N° 27444.
              </p>
            </div>
          </div>

          {/* Columna Central: Lista de Mensajes */}
          <div className="w-full md:w-80 lg:w-96 border-r border-slate-200 flex flex-col bg-slate-50/50 flex-shrink-0">
            {/* Buscador de Correos */}
            <div className="p-3 border-b border-slate-200 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder={mainTab === 'RECIBIDOS' ? 'Buscar en recibidos...' : 'Buscar en enviados...'}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-100 rounded-xl border-none focus:ring-2 focus:ring-undc-accent focus:bg-white transition-all placeholder:text-slate-400"
                />
              </div>

              {mainTab === 'RECIBIDOS' && (
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={filtroNoLeidos}
                      onChange={e => setFiltroNoLeidos(e.target.checked)}
                      className="rounded border-slate-300 text-undc-primary focus:ring-undc-accent"
                    />
                    <span>Solo no leídos</span>
                  </label>
                  <span>{filteredCorreos.length} mensaje(s)</span>
                </div>
              )}
            </div>

            {/* Lista Scrollable */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredCorreos.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <Mail className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold">
                    {mainTab === 'RECIBIDOS'
                      ? 'No hay correos recibidos para este filtro'
                      : 'No hay correos enviados registrados'}
                  </p>
                </div>
              ) : (
                filteredCorreos.map(correo => {
                  const isSelected = selectedCorreo?.id === correo.id;
                  return (
                    <div
                      key={correo.id}
                      onClick={() => handleSelectEmail(correo)}
                      className={`p-3.5 cursor-pointer transition-all border-l-4 ${
                        isSelected
                          ? 'bg-blue-50/80 border-undc-primary'
                          : !correo.leido && mainTab === 'RECIBIDOS'
                          ? 'bg-white border-undc-accent shadow-xs'
                          : 'bg-white/60 border-transparent hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className={`text-xs truncate ${
                            !correo.leido && mainTab === 'RECIBIDOS' ? 'font-black text-slate-900' : 'font-semibold text-slate-700'
                          }`}
                        >
                          {mainTab === 'RECIBIDOS' ? correo.de : `Para: ${correo.para}`}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono flex-shrink-0">
                          {correo.fecha.split(' ')[0].substring(5)}
                        </span>
                      </div>

                      <div className="text-xs text-slate-800 font-semibold truncate leading-tight">
                        {correo.asunto}
                      </div>

                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-snug">
                        {correo.cuerpo}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <div className="flex items-center gap-1.5">
                          {correo.documentoAdjunto && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-undc-primary bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-semibold">
                              <Paperclip className="w-3 h-3" />
                              <span>Adjunto Oficial</span>
                            </span>
                          )}
                          {correo.prioridad === 'URGENTE' && (
                            <span className="text-[9px] bg-rose-100 text-rose-800 font-black px-1.5 py-0.2 rounded uppercase">
                              Urgente
                            </span>
                          )}
                        </div>

                        {mainTab === 'ENVIADOS' && (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-emerald-200">
                            <Check className="w-2.5 h-2.5" />
                            <span>Entregado</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Panel Derecho: Lector de Correo Detallado */}
          <div className="flex-1 flex flex-col bg-white overflow-y-auto p-6">
            {selectedCorreo ? (
              <div className="max-w-3xl w-full mx-auto space-y-6 animate-in fade-in">
                {/* Encabezado del Mensaje */}
                <div className="border-b pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 bg-undc-primary/10 text-undc-primary font-mono text-xs font-bold rounded-md">
                      GEDIPI NOTIFICACIÓN ELECTRÓNICA
                    </span>
                    <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {selectedCorreo.fecha}
                    </span>
                  </div>

                  <h2 className="text-lg font-black text-slate-900 leading-snug">
                    {selectedCorreo.asunto}
                  </h2>

                  <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">De:</span>
                      <span className="font-bold text-slate-900">
                        {selectedCorreo.de} &lt;{selectedCorreo.deEmail}&gt; ({selectedCorreo.origenRol})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Para:</span>
                      <span className="font-semibold text-undc-primary">
                        {selectedCorreo.para} &lt;{selectedCorreo.paraEmail}&gt; ({selectedCorreo.destinoRol})
                      </span>
                    </div>
                    {mainTab === 'ENVIADOS' && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                        <span className="text-slate-500">Estado de Entrega:</span>
                        <span className="font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          Entregado con acuse de recibo en servidor institucional
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cuerpo del Mensaje con Plantilla Institucional */}
                <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-200 text-xs text-slate-800 leading-relaxed font-sans space-y-4">
                  <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UndcLogo size="sm" />
                      <span className="font-bold text-undc-primary tracking-wide uppercase text-[11px]">
                        UNIVERSIDAD NACIONAL DE CAÑETE
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Validez Legal Ley N° 27269</span>
                  </div>

                  <div className="whitespace-pre-line text-[12.5px] leading-relaxed text-slate-800">
                    {selectedCorreo.cuerpo}
                  </div>

                  {/* Documento Adjunto Oficial si existe */}
                  {selectedCorreo.documentoAdjunto && (
                    <div className="mt-4 p-3.5 bg-white rounded-xl border-2 border-undc-primary/30 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs border border-red-200">
                          PDF
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-xs">
                            {selectedCorreo.documentoAdjunto.nombre}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Documento Oficial Institucional con Firma Digital y Código QR
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenAttachment(selectedCorreo)}
                        className="px-3 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg text-xs shadow flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-undc-accent" />
                        <span>Visualizar Doc</span>
                      </button>
                    </div>
                  )}

                  {/* Firma de correo institucional */}
                  <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500 space-y-1">
                    <p className="font-bold text-slate-800">Plataforma GEDIPI — Unidad de Investigación</p>
                    <p>Universidad Nacional de Cañete • Licenciada por SUNEDU</p>
                    <p>Campus San Luis: Km 158 Panamericana Sur, San Vicente de Cañete, Lima - Perú</p>
                    <p className="text-[10px] text-slate-400 italic pt-1">
                      Este mensaje y sus anexos son confidenciales y para uso exclusivo del destinatario registrado en GEDIPI.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs">
                <Mail className="w-12 h-12 text-slate-300 mb-2" />
                <p>Seleccione un correo electrónico para leer su contenido oficial.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Visor Oficial de Documentos */}
      {viewerOpen && viewerData && (
        <DocumentViewerModal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          tipo={viewerTipo}
          data={viewerData}
        />
      )}
    </div>
  );
};
