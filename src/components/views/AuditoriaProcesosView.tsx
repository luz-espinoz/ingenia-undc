import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Download,
  Printer,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  FileText,
  Eye,
  CheckCircle2,
  Clock,
  CircleDot,
  Building,
  Award,
  DollarSign,
  Truck,
  Search,
  Filter,
  Database
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, FeriaFinfoLogistica } from '../../types';
import { dbService } from '../../services/db';
import { buildApiUrl } from '../../services/apiConfig';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { BottleneckBarChartSVG, DashboardKpiGrid } from '../common/AnalyticsCharts';

interface AuditoriaProcesosViewProps {
  currentUser: Usuario;
  onRefreshData?: () => void;
}

interface FilaMatrizAuditoria {
  id: string;
  procesoId: 'PROCESO_1' | 'PROCESO_2';
  procesoTitulo: string;
  etapaNumero?: number;
  tipo: 'Gestión' | 'Operativa' | 'Validación' | 'Financiera' | 'Logística';
  fase: string;
  actividad: string;
  descripcion: string;
  responsable: string;
  recursoRegla: string;
  estado: 'COMPLETADO' | 'EN_PROCESO' | 'PENDIENTE';
  documentoTipo?: TipoDocumentoOficial;
  documentoData?: any;
}

export const AuditoriaProcesosView: React.FC<AuditoriaProcesosViewProps> = ({
  currentUser,
  onRefreshData
}) => {
  const [activeTab, setActiveTab] = useState<'PROCESO_1' | 'PROCESO_2' | 'TODOS' | 'BITACORA_OTI'>('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Bitácora Forense OTI (PostgreSQL bitacora_auditoria_oti)
  const [otiLogs, setOtiLogs] = useState<any[]>([]);
  const [otiLoading, setOtiLoading] = useState(false);
  const [otiFiltroUsuario, setOtiFiltroUsuario] = useState('');
  const [otiFiltroRol, setOtiFiltroRol] = useState('');
  const [otiFiltroEntidad, setOtiFiltroEntidad] = useState('');
  const [otiFiltroFecha, setOtiFiltroFecha] = useState('');

  useEffect(() => {
    if (activeTab !== 'BITACORA_OTI') return;
    setOtiLoading(true);
    fetch(buildApiUrl('/api/auditoria-oti'))
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.ok && Array.isArray(data.eventos)) {
          setOtiLogs(data.eventos);
        }
      })
      .catch(() => {})
      .finally(() => setOtiLoading(false));
  }, [activeTab]);

  const otiLogsFiltrados = useMemo(() => {
    return otiLogs.filter(ev => {
      if (otiFiltroUsuario && !String(ev.usuario_id || '').toLowerCase().includes(otiFiltroUsuario.toLowerCase())) {
        return false;
      }
      if (otiFiltroRol && !String(ev.rol_activo || '').toLowerCase().includes(otiFiltroRol.toLowerCase())) {
        return false;
      }
      if (otiFiltroEntidad && !String(ev.entidad_afectada || '').toLowerCase().includes(otiFiltroEntidad.toLowerCase())) {
        return false;
      }
      if (otiFiltroFecha && !String(ev.fecha_evento || '').startsWith(otiFiltroFecha)) {
        return false;
      }
      return true;
    });
  }, [otiLogs, otiFiltroUsuario, otiFiltroRol, otiFiltroEntidad, otiFiltroFecha]);

  const handleExportOtiJSON = () => {
    const blob = new Blob([JSON.stringify(otiLogsFiltrados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bitacora_Forense_OTI_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportOtiCSV = () => {
    const headers = ['ID', 'FECHA_EVENTO', 'USUARIO_ID', 'ROL_ACTIVO', 'ACCION', 'ENTIDAD', 'REGISTRO_ID', 'HASH_SHA256'];
    const rows = otiLogsFiltrados.map(ev => [
      ev.id,
      ev.fecha_evento,
      ev.usuario_id || 'sistema',
      `"${String(ev.rol_activo || '').replace(/"/g, '""')}"`,
      ev.accion,
      ev.entidad_afectada,
      ev.registro_id || '',
      ev.hash_integridad || ''
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bitacora_Forense_OTI_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Document Viewer Modal State
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerTipo, setViewerTipo] = useState<TipoDocumentoOficial>('INFORME_TECNICO');
  const [viewerData, setViewerData] = useState<any>(null);

  const expedientes = dbService.getExpedientes();
  const exp = expedientes[0];
  const ferias = dbService.getFeriasFinfo();
  const finfo = ferias[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (onRefreshData) onRefreshData();
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Construir la matriz oficial de actividades
  const matrizAuditoria: FilaMatrizAuditoria[] = [
    // --- PROCESO 1: GESTIÓN DE TITULACIÓN (ETAPAS 1 A 7) ---
    {
      id: 'e1-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Gestión',
      fase: 'Solicitud',
      actividad: 'Solicitud de Creación de Usuario en INGENIA UNDC',
      descripcion: 'El tesista solicita sus credenciales institucionales de acceso a la plataforma INGENIA UNDC vía correo.',
      responsable: 'Tesista / Unidad de Investigación',
      recursoRegla: 'Correo Electrónico / Plataforma INGENIA UNDC',
      estado: 'COMPLETADO',
      documentoTipo: 'FORMATO_A1',
      documentoData: { codigo_std: exp?.codigo_std }
    },
    {
      id: 'e1-act2',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Gestión',
      fase: 'Registro',
      actividad: 'Registro del Tesista y Propuesta de Tema (Formato A1)',
      descripcion: 'Ingreso de datos personales, título preliminar, línea de investigación y propuesta formal en Formato A1.',
      responsable: 'Tesista',
      recursoRegla: 'Formato A1 Institucional UNDC',
      estado: 'COMPLETADO',
      documentoTipo: 'FORMATO_A1',
      documentoData: { codigo_std: exp?.codigo_std }
    },
    {
      id: 'e1-act3',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Validación',
      fase: 'Verificación',
      actividad: 'Verificación de Requisitos por Mesa de Partes',
      descripcion: 'Control formal de constancia de egresado, idioma extranjero y pago de tasas TUPA con asignación de código STD.',
      responsable: 'Mesa de Partes (STD)',
      recursoRegla: 'Reglamento de Grados y Títulos / TUPA UNDC',
      estado: 'COMPLETADO'
    },
    {
      id: 'e1-act4',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Operativa',
      fase: 'Antiplagio',
      actividad: 'Validación del BOT INGENIA UNDC (Antiplagio y Duplicidad)',
      descripcion: 'Análisis automatizado contra el repositorio institucional. Dictamen de 0% duplicidad emitido por el BOT.',
      responsable: 'BOT INGENIA UNDC (IA Antiplagio)',
      recursoRegla: 'Directiva de Integridad Científica y Turnitin UNDC',
      estado: 'COMPLETADO',
      documentoTipo: 'CERTIFICADO_ANTIPLAGIO',
      documentoData: { similitud_porcentaje: 0 }
    },
    {
      id: 'e1-act5',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Gestión',
      fase: 'Designación',
      actividad: 'Selección de Terna de Asesores RENACYT',
      descripcion: 'Asignación de docente asesor con registro RENACYT calificado en la línea de investigación correspondiente.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Padrón de Docentes Investigadores RENACYT / UNDC',
      estado: 'COMPLETADO',
      documentoTipo: 'INFORME_TECNICO',
      documentoData: { codigo_informe: 'INF-082-2026-UI' }
    },
    {
      id: 'e1-act6',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 1: Solicitud y Designación de Asesor)',
      etapaNumero: 1,
      tipo: 'Gestión',
      fase: 'Aprobación',
      actividad: 'Emisión de Resolución Decanal de Designación de Asesor',
      descripcion: 'Oficialización de la designación del asesor de tesis mediante resolución de decanato.',
      responsable: 'Decanato de Facultad',
      recursoRegla: 'Resolución de Decanato (RD-N°-0142-2026-UNDC/FIA)',
      estado: 'COMPLETADO',
      documentoTipo: 'RESOLUCION_ASESOR',
      documentoData: { numero_resolucion: 'RD-N°-0142-2026-UNDC/FIA' }
    },
    {
      id: 'e2-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 2 & 3: Solicitud, Nombramiento de Jurado y Dictamen)',
      etapaNumero: 2,
      tipo: 'Gestión',
      fase: 'Solicitud',
      actividad: 'Solicitud de Jurado con FUT y Visto Bueno del Asesor',
      descripcion: 'Ingreso por Mesa de Partes del FUT formal y proyecto de tesis visado por el asesor.',
      responsable: 'Tesista / Mesa de Partes',
      recursoRegla: 'FUT Institucional / STD N° 00412',
      estado: 'COMPLETADO',
      documentoTipo: 'FUT',
      documentoData: {}
    },
    {
      id: 'e2-act2',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 2 & 3: Solicitud, Nombramiento de Jurado y Dictamen)',
      etapaNumero: 2,
      tipo: 'Gestión',
      fase: 'Designación',
      actividad: 'Sesión del Comité y Resolución Decanal de Jurados',
      descripcion: 'El Comité de Ética propone terna y Decanato emite la RD de designación de 3 jurados evaluadores.',
      responsable: 'Comité de Ética / Decanato',
      recursoRegla: 'RD-N°-0384-2026-UNDC/FIA / Acta N° 003',
      estado: 'COMPLETADO',
      documentoTipo: 'RESOLUCION_JURADOS',
      documentoData: { numero_resolucion: 'RD-N°-0384-2026-UNDC/FIA' }
    },
    {
      id: 'e3-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 2 & 3: Solicitud, Nombramiento de Jurado y Dictamen)',
      etapaNumero: 3,
      tipo: 'Operativa',
      fase: 'Evaluación',
      actividad: 'Dictámenes Individuales y Aprobación de Proyecto',
      descripcion: 'Emisión de dictámenes favorables por los 3 jurados y expedición de la RD de Aprobación de Proyecto.',
      responsable: 'Jurado Evaluador / Decanato',
      recursoRegla: 'RD-N°-0445-2026-UNDC/FIA / Formato Dictamen',
      estado: 'COMPLETADO',
      documentoTipo: 'RESOLUCION_APROBACION_PROYECTO',
      documentoData: { numero_resolucion: 'RD-N°-0445-2026-UNDC/FIA' }
    },
    {
      id: 'e4-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 4: Ejecución e Informes Parciales de Avance)',
      etapaNumero: 4,
      tipo: 'Operativa',
      fase: 'Ejecución',
      actividad: 'Línea de Tiempo de Informes Parciales (Mes 3, 6 y 9)',
      descripcion: 'Registro secuencial de los 3 informes trimestrales con V°B° del asesor para habilitación del informe final.',
      responsable: 'Tesista / Asesor',
      recursoRegla: 'Plazos 90, 180 y 270 días / Reglamento UNDC',
      estado: exp?.habilitado_informe_final ? 'COMPLETADO' : 'EN_PROCESO'
    },
    {
      id: 'e5-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 5 & 6: Sustentación Pública y Levantamiento)',
      etapaNumero: 5,
      tipo: 'Gestión',
      fase: 'Programación',
      actividad: 'Emisión de Resolución Decanal de Sustentación Pública',
      descripcion: 'Autorización formal de la fecha, hora y modalidad de defensa pública de tesis por Decanato.',
      responsable: 'Decanato de Facultad',
      recursoRegla: 'RD-N°-0512-2026-UNDC/FIA',
      estado: (exp?.etapa_actual || 1) >= 6 ? 'COMPLETADO' : 'EN_PROCESO',
      documentoTipo: 'RESOLUCION_SUSTENTACION',
      documentoData: { numero_resolucion: 'RD-N°-0512-2026-UNDC/FIA' }
    },
    {
      id: 'e6-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 5 & 6: Sustentación Pública y Levantamiento)',
      etapaNumero: 6,
      tipo: 'Operativa',
      fase: 'Sustentación',
      actividad: 'Acto Público, Deliberación y Hoja de Conformidad',
      descripcion: 'Sustentación pública, calificación aprobatoria (19/20) y suscripción de la Hoja de Conformidad de Levantamiento.',
      responsable: 'Jurado Evaluador',
      recursoRegla: 'Acta Oficial N° 019-2026 / Hoja de Conformidad',
      estado: (exp?.etapa_actual || 1) >= 7 ? 'COMPLETADO' : 'EN_PROCESO',
      documentoTipo: 'ACTA_SUSTENTACION',
      documentoData: { calificacion: 19, mencion: 'EXCELENCIA' }
    },
    {
      id: 'e7-act1',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 7: Publicación en Repositorio y Cierre del Trámite)',
      etapaNumero: 7,
      tipo: 'Gestión',
      fase: 'Publicación',
      actividad: 'Constancia de Repositorio Institucional (ALICIA / RENATI)',
      descripcion: 'Control bibliométrico, validación de metadatos Dublin Core y emisión de Constancia Oficial de Repositorio.',
      responsable: 'Biblioteca Central',
      recursoRegla: 'Constancia N° CR-2026-0142 / Directiva CONCYTEC',
      estado: (exp?.etapa_actual || 1) === 7 ? 'COMPLETADO' : 'PENDIENTE',
      documentoTipo: 'CONSTANCIA_REPOSITORIO',
      documentoData: { numero_constancia: 'CR-2026-0142' }
    },
    {
      id: 'e7-act2',
      procesoId: 'PROCESO_1',
      procesoTitulo: 'Proceso 1: Gestión de Titulación (Etapa 7: Publicación en Repositorio y Cierre del Trámite)',
      etapaNumero: 7,
      tipo: 'Gestión',
      fase: 'Cierre',
      actividad: 'Constancia de Entrega Final y Habilitación de Diploma',
      descripcion: 'Emisión de Constancia de Entrega Final por la Unidad de Investigación y cierre oficial del expediente STD.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Constancia N° CEF-0124-2026-UI / Título Profesional',
      estado: (exp?.etapa_actual || 1) === 7 ? 'COMPLETADO' : 'PENDIENTE',
      documentoTipo: 'CONSTANCIA_ENTREGA_FINAL',
      documentoData: { numero_constancia: 'CEF-0124-2026-UI' }
    },

    // --- PROCESO 2: FERIAS FINFO Y LOGÍSTICA SIAF (10 ACTIVIDADES) ---
    {
      id: 'finfo-act1',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.1: Planificación y Presupuesto CEPLAN)',
      tipo: 'Gestión',
      fase: 'Planificación',
      actividad: 'Elaborar Plan de Trabajo de la Feria',
      descripcion: 'Diseño del Plan Anual FINFO 2026 con cronograma, comisiones y presupuesto estimativo desagregado.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Plan de Trabajo FINFO / Guía Metodológica UNDC',
      estado: 'COMPLETADO',
      documentoTipo: 'PLAN_TRABAJO_FINFO',
      documentoData: finfo?.plan_trabajo_detalle
    },
    {
      id: 'finfo-act2',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.1: Planificación y Presupuesto CEPLAN)',
      tipo: 'Gestión',
      fase: 'Tramitación',
      actividad: 'Derivar Expediente a Decanato vía STD',
      descripcion: 'Elevación oficial del expediente mediante Oficio formal registrado en el Sistema de Trámite Documentario.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'STD / Oficio N° 0128-2026-UI',
      estado: 'COMPLETADO',
      documentoTipo: 'PLAN_TRABAJO_FINFO',
      documentoData: finfo?.plan_trabajo_detalle
    },
    {
      id: 'finfo-act3',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.1: Planificación y Presupuesto CEPLAN)',
      tipo: 'Financiera',
      fase: 'Evaluación',
      actividad: 'Evaluar Disponibilidad Presupuestal en CEPLAN',
      descripcion: 'Validación en CEPLAN, asignación presupuestal en clasificador 2.3.2 7.11 99 y vinculación a Meta POI AOI00014500028.',
      responsable: 'Oficina de Planificación y Presupuesto (OPP)',
      recursoRegla: 'Plataforma CEPLAN / Certificación N° CERT-OPP-2026-001248',
      estado: 'COMPLETADO',
      documentoTipo: 'CERTIFICACION_CEPLAN_OPP',
      documentoData: finfo?.certificacion_opp_data
    },
    {
      id: 'finfo-act4',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.1: Planificación y Presupuesto CEPLAN)',
      tipo: 'Gestión',
      fase: 'Aprobación',
      actividad: 'Emitir Resolución Decanal de la Feria FINFO',
      descripcion: 'Emisión de la Resolución Decanal que aprueba el Plan Anual y autoriza contrataciones.',
      responsable: 'Decanato de Facultad',
      recursoRegla: 'RD-N°-0440-2026-UNDC/D',
      estado: 'COMPLETADO',
      documentoTipo: 'RESOLUCION_FINFO',
      documentoData: finfo?.resolucion_finfo_data || { numero_resolucion: 'RD-N°-0440-2026-UNDC/D' }
    },
    {
      id: 'finfo-act5',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.1: Planificación y Presupuesto CEPLAN)',
      tipo: 'Operativa',
      fase: 'Ejecución',
      actividad: 'Desarrollar la Feria FINFO en Campus San Luis',
      descripcion: 'Acreditación de asistentes, montaje de stands, evaluación de jurados y ceremonia de premiación.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Plan Aprobado / Campus Universitario UNDC',
      estado: (finfo?.actividad_actual_finfo || 1) >= 5 ? 'COMPLETADO' : 'EN_PROCESO'
    },
    {
      id: 'finfo-act6',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.2: Adquisición Logística y SIAF)',
      tipo: 'Logística',
      fase: 'Solicitud',
      actividad: 'Formular Requerimiento Logístico (TDR Oficial)',
      descripcion: 'Elaboración de Términos de Referencia para stands, sonido, difusión y premiación por S/ 8,500.00.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Cuadro de Necesidades / TDR-LOG-FINFO-2026-001',
      estado: 'COMPLETADO',
      documentoTipo: 'TDR_LOGISTICO',
      documentoData: finfo?.tdr_detalle_data
    },
    {
      id: 'finfo-act7',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.2: Adquisición Logística y SIAF)',
      tipo: 'Gestión',
      fase: 'Tramitación',
      actividad: 'Tramitar Aprobación Logística hacia Abastecimiento',
      descripcion: 'Proveído y autorización de la Dirección General de Administración (DGA) vía STD hacia Abastecimiento.',
      responsable: 'Decanato / DGA',
      recursoRegla: 'STD / Proveído de Autorización DGA',
      estado: 'COMPLETADO'
    },
    {
      id: 'finfo-act8',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.2: Adquisición Logística y SIAF)',
      tipo: 'Logística',
      fase: 'Selección',
      actividad: 'Cotizar y Generar Orden de Servicio Oficial',
      descripcion: 'Estudio de mercado con 3 postores RNP y emisión formal de la Orden de Servicio OCS-2026-001842.',
      responsable: 'Oficina de Abastecimiento',
      recursoRegla: 'Cuadro Comparativo / OCS-2026-001842',
      estado: 'COMPLETADO',
      documentoTipo: 'ORDEN_SERVICIO_FINFO',
      documentoData: finfo?.orden_servicio_data
    },
    {
      id: 'finfo-act9',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.2: Adquisición Logística y SIAF)',
      tipo: 'Validación',
      fase: 'Recepción',
      actividad: 'Emitir Informe de Conformidad Técnica de Recepción',
      descripcion: 'Inspección técnica in situ y suscripción del Informe de Conformidad que habilita la fase de Devengado.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Informe de Conformidad N° INF-CONF-015-2026-UI/UNDC',
      estado: finfo?.conformidad_unidad?.emitida ? 'COMPLETADO' : 'EN_PROCESO',
      documentoTipo: 'CONFORMIDAD_LOGISTICA',
      documentoData: finfo?.conformidad_ui_data
    },
    {
      id: 'finfo-act10',
      procesoId: 'PROCESO_2',
      procesoTitulo: 'Proceso 2: Gestión de Ferias FINFO (Subproceso 2.2: Adquisición Logística y SIAF)',
      tipo: 'Financiera',
      fase: 'Liquidación',
      actividad: 'Procesar Pago al Proveedor en Fases SIAF-SP',
      descripcion: 'Ejecución de Compromiso, Devengado, Girado (Comprobante CUT) y Pagado con abono interbancario CCI.',
      responsable: 'Contabilidad / Tesorería',
      recursoRegla: 'Comprobante de Pago CUT / SIAF N° 00004589-2026',
      estado: finfo?.estado_pago_siaf === 'PAGADO' ? 'COMPLETADO' : 'EN_PROCESO',
      documentoTipo: 'EXPEDIENTE_SIAF',
      documentoData: finfo?.siaf_expediente_data
    }
  ];

  // Filtrar matriz
  const filasFiltradas = matrizAuditoria.filter(f => {
    if (activeTab === 'PROCESO_1' && f.procesoId !== 'PROCESO_1') return false;
    if (activeTab === 'PROCESO_2' && f.procesoId !== 'PROCESO_2') return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        f.actividad.toLowerCase().includes(term) ||
        f.descripcion.toLowerCase().includes(term) ||
        f.responsable.toLowerCase().includes(term) ||
        f.recursoRegla.toLowerCase().includes(term) ||
        f.fase.toLowerCase().includes(term)
      );
    }

    return true;
  });

  // Acciones de los botones
  const handleExportarCSV = () => {
    const headers = ['TIPO', 'FASE', 'PROCESO', 'ACTIVIDAD', 'DESCRIPCION', 'RESPONSABLE', 'RECURSO_REGLA', 'ESTADO'];
    const rows = matrizAuditoria.map(f => [
      `"${f.tipo}"`,
      `"${f.fase}"`,
      `"${f.procesoTitulo}"`,
      `"${f.actividad}"`,
      `"${f.descripcion.replace(/"/g, '""')}"`,
      `"${f.responsable}"`,
      `"${f.recursoRegla}"`,
      `"${f.estado}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Matriz_Maestra_Auditoria_GEDIPI_UNDC_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Reporte de Auditoría y Trazabilidad exportado en formato CSV exitosamente.');
  };

  const handleImprimirPDF = () => {
    window.print();
  };

  const handleAutocompletarE2E = () => {
    dbService.autocompletarFlujoE2E();
    showToast('¡Flujo E2E autocompletado al 100%! Titulación sustentada y publicada en ALICIA, y Feria FINFO pagada en SIAF.');
  };

  const handleReiniciarDatos = () => {
    if (confirm('¿Está seguro de reiniciar los datos a su estado original de fábrica?')) {
      dbService.reiniciarDatosPrueba();
      showToast('Base de datos restaurada al estado original de prueba.');
    }
  };

  const getTipoBadgeColor = (tipo: string) => {
    switch (tipo) {
      case 'Gestión':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Operativa':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Validación':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Financiera':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'Logística':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const completadasCount = matrizAuditoria.filter(m => m.estado === 'COMPLETADO').length;
  const porcentaje = Math.round((completadasCount / matrizAuditoria.length) * 100);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner de Auditoría Institucional */}
      <div className="bg-gradient-to-r from-slate-900 via-undc-primary to-slate-900 rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow">
                <ShieldCheck className="w-3.5 h-3.5" />
                AUDITORÍA DE PROCESOS INSTITUCIONALES
              </span>
              <span className="text-xs text-amber-200 font-medium">
                Matriz Maestra de Trazabilidad Regulatoria • Ley Universitaria N° 30220
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Centro de Auditoría, Control de Calidad y Trazabilidad Global
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
              Supervisión de extremo a extremo: Proceso 1 (Gestión de Titulación en 7 Etapas) y Proceso 2 (Gestión de Ferias FINFO, CEPLAN y SIAF).
            </p>
          </div>

          {/* Botones de Acción Global */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              onClick={handleAutocompletarE2E}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow flex items-center gap-1.5"
              title="Autocompletar ambos procesos al 100% para demostración en vivo"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Simulador E2E (100%)</span>
            </button>

            <button
              onClick={handleReiniciarDatos}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
              title="Restaurar datos de prueba iniciales"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
              <span>Reiniciar Datos</span>
            </button>

            <button
              onClick={handleExportarCSV}
              className="px-3.5 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-bold rounded-xl text-xs transition-all shadow flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>

            <button
              onClick={handleImprimirPDF}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {/* Barra de métricas de conformidad */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-xs">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Total Actividades</span>
            <span className="text-xl font-black text-white">{matrizAuditoria.length} Hitos Oficiales</span>
            <span className="text-[10px] text-slate-300 block">Proceso 1 y Proceso 2</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Hitos Concluidos</span>
            <span className="text-xl font-black text-emerald-300">{completadasCount} Verificados</span>
            <span className="text-[10px] text-slate-300 block">Con respaldo oficial</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Nivel de Avance</span>
            <span className="text-xl font-black text-amber-300">{porcentaje}% Completo</span>
            <span className="text-[10px] text-slate-300 block">Trazabilidad en tiempo real</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Documentos con Firma</span>
            <span className="text-xl font-black text-cyan-300">100% Cifrados</span>
            <span className="text-[10px] text-slate-300 block">QR & Hash SHA-256</span>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-2 shadow animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Gráfico Analítico de Cuellos de Botella en las 7 Etapas */}
      <DashboardKpiGrid
        items={[
          { label: 'Actividades Auditadas', value: matrizAuditoria.length, sublabel: 'Procesos 1 y 2 UNDC', tone: 'primary' },
          { label: 'Trazabilidad Cumplida', value: `${porcentaje}%`, sublabel: `${completadasCount} hitos cerrados`, tone: 'emerald' },
          {
            label: 'Expedientes Observados',
            value: expedientes.filter(e => e.estado_expediente === 'OBSERVADO').length,
            sublabel: 'En bucle de subsanación',
            tone: 'amber'
          },
          { label: 'Estado SIAF FINFO', value: finfo?.estado_pago_siaf || 'DEVENGADO', sublabel: 'Ejecución presupuestal', tone: 'emerald' }
        ]}
      />
      <BottleneckBarChartSVG
        expedientes={expedientes}
        titulo="Mapa de Cuellos de Botella — Auditoría OTI y Unidad de Investigación"
      />

      {/* 2. Pestañas de Filtrado y Buscador */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab('TODOS')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-colors ${
              activeTab === 'TODOS'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Matriz Consolidada Completa
          </button>

          <button
            onClick={() => setActiveTab('PROCESO_1')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'PROCESO_1'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-undc-accent" />
            <span>Proceso 1: Titulación (Etapas 1 a 7)</span>
          </button>

          <button
            onClick={() => setActiveTab('PROCESO_2')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'PROCESO_2'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Proceso 2: Ferias FINFO (2.1 & 2.2)</span>
          </button>

          <button
            onClick={() => setActiveTab('BITACORA_OTI')}
            className={`px-3.5 py-2 rounded-xl font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'BITACORA_OTI'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span>Bitácora Forense OTI (SHA-256)</span>
          </button>
        </div>

        {/* Buscador */}
        <div className="relative min-w-[260px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por actividad, responsable o recurso..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-undc-primary"
          />
        </div>
      </div>

      {/* 3. Visor Forense OTI o Tabla de Matriz de Auditoría */}
      {activeTab === 'BITACORA_OTI' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-md p-5 space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                Bitácora Forense Inmutable OTI (`GET /api/auditoria-oti`)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Registro criptográfico SHA-256 en PostgreSQL (`ingenia_undc`) filtrable por usuario, rol, entidad y fecha.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportOtiJSON}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Exportar JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportOtiCSV}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={otiFiltroUsuario}
              onChange={e => setOtiFiltroUsuario(e.target.value)}
              placeholder="Filtrar por usuario_id..."
              className="p-2 rounded-lg border border-slate-300 bg-slate-50"
            />
            <input
              type="text"
              value={otiFiltroRol}
              onChange={e => setOtiFiltroRol(e.target.value)}
              placeholder="Filtrar por rol..."
              className="p-2 rounded-lg border border-slate-300 bg-slate-50"
            />
            <input
              type="text"
              value={otiFiltroEntidad}
              onChange={e => setOtiFiltroEntidad(e.target.value)}
              placeholder="Filtrar por entidad (ej. expedientes)..."
              className="p-2 rounded-lg border border-slate-300 bg-slate-50"
            />
            <input
              type="date"
              value={otiFiltroFecha}
              onChange={e => setOtiFiltroFecha(e.target.value)}
              className="p-2 rounded-lg border border-slate-300 bg-slate-50 font-mono"
            />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 uppercase font-bold">
                  <th className="py-2.5 px-3">Fecha / Hora</th>
                  <th className="py-2.5 px-3">Usuario</th>
                  <th className="py-2.5 px-3">Rol Activo</th>
                  <th className="py-2.5 px-3">Acción / Entidad</th>
                  <th className="py-2.5 px-3">Registro ID</th>
                  <th className="py-2.5 px-3">Hash Inmutable SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {otiLoading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Consultando bitácora forense en PostgreSQL...
                    </td>
                  </tr>
                ) : otiLogsFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No se encontraron eventos en `bitacora_auditoria_oti` con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  otiLogsFiltrados.map(ev => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {String(ev.fecha_evento || '').substring(0, 19).replace('T', ' ')}
                      </td>
                      <td className="py-2 px-3 font-mono font-bold text-slate-800">{ev.usuario_id || 'sistema'}</td>
                      <td className="py-2 px-3 font-semibold text-undc-primary">{ev.rol_activo}</td>
                      <td className="py-2 px-3">
                        <span className="font-bold text-slate-900 block">{ev.accion}</span>
                        <span className="text-[10px] text-slate-500">{ev.entidad_afectada}</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">{ev.registro_id || '—'}</td>
                      <td className="py-2 px-3 font-mono text-[10px] text-emerald-700 break-all max-w-[260px]">
                        {ev.hash_integridad || 'SIN_HASH'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/80 text-slate-700 uppercase tracking-wider text-[11px] font-bold border-b border-slate-200">
                <th className="py-3.5 px-3 text-center w-12">#</th>
                <th className="py-3.5 px-3 w-28">TIPO</th>
                <th className="py-3.5 px-3 w-28">FASE</th>
                <th className="py-3.5 px-4 min-w-[220px]">ACTIVIDAD</th>
                <th className="py-3.5 px-4 min-w-[260px]">DESCRIPCIÓN</th>
                <th className="py-3.5 px-4 min-w-[190px]">RESPONSABLE</th>
                <th className="py-3.5 px-4 min-w-[220px]">RECURSO / REGLA</th>
                <th className="py-3.5 px-3 text-center w-28">ESTADO</th>
                <th className="py-3.5 px-3 text-center w-28">DOC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filasFiltradas.map((fila, idx) => {
                return (
                  <tr
                    key={fila.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      fila.estado === 'COMPLETADO'
                        ? 'bg-emerald-50/15'
                        : fila.estado === 'EN_PROCESO'
                        ? 'bg-amber-50/25'
                        : 'bg-white'
                    }`}
                  >
                    {/* Número */}
                    <td className="py-3 px-3 text-center font-bold text-slate-500 font-mono text-[11px]">
                      {idx + 1}
                    </td>

                    {/* 1. TIPO */}
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getTipoBadgeColor(fila.tipo)}`}>
                        {fila.tipo}
                      </span>
                    </td>

                    {/* 2. FASE */}
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-800 text-[11px]">
                        {fila.fase}
                      </span>
                    </td>

                    {/* 3. ACTIVIDAD */}
                    <td className="py-3 px-4 font-bold text-slate-900 leading-snug">
                      <div className="flex items-start gap-1.5">
                        {fila.estado === 'COMPLETADO' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        ) : fila.estado === 'EN_PROCESO' ? (
                          <CircleDot className="w-4 h-4 text-amber-500 animate-pulse flex-shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
                        )}
                        <span>{fila.actividad}</span>
                      </div>
                    </td>

                    {/* 4. DESCRIPCIÓN */}
                    <td className="py-3 px-4 text-slate-600 leading-relaxed text-[11.5px]">
                      {fila.descripcion}
                    </td>

                    {/* 5. RESPONSABLE */}
                    <td className="py-3 px-4 font-semibold text-slate-800 text-[11.5px]">
                      {fila.responsable}
                    </td>

                    {/* 6. RECURSO / REGLA */}
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700 bg-slate-50/80 p-1.5 rounded border border-slate-200">
                      {fila.recursoRegla}
                    </td>

                    {/* ESTADO */}
                    <td className="py-3 px-3 text-center">
                      {fila.estado === 'COMPLETADO' ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Concluido
                        </span>
                      ) : fila.estado === 'EN_PROCESO' ? (
                        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full text-[10px] border border-amber-300">
                          <CircleDot className="w-3 h-3 text-amber-600 animate-spin" />
                          En Trámite
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full text-[10px] border border-slate-200">
                          <Clock className="w-2.5 h-2.5" />
                          Pendiente
                        </span>
                      )}
                    </td>

                    {/* ACCIÓN / DOCUMENTO */}
                    <td className="py-3 px-3 text-center">
                      {fila.documentoTipo ? (
                        <button
                          onClick={() => {
                            setViewerTipo(fila.documentoTipo!);
                            setViewerData(fila.documentoData || {});
                            setViewerOpen(true);
                          }}
                          className="px-2.5 py-1 bg-undc-primary/10 hover:bg-undc-primary text-undc-primary hover:text-white font-bold rounded-lg text-[10px] transition-colors border border-undc-primary/30 flex items-center justify-center gap-1 mx-auto shadow-sm"
                          title="Inspeccionar documento oficial"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-[10px] italic">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pie con metadatos oficiales de auditoría */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-slate-500 text-[11px] gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              Certificación de Auditoría INGENIA UNDC • Conforme a <strong>SUNEDU</strong> y <strong>SINEACE</strong>
            </span>
          </div>
          <div className="font-mono text-slate-700">
            Hash SHA-256 de Trazabilidad: <span className="font-bold text-slate-900">e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</span>
          </div>
        </div>
      </div>
      )}

      {/* Visor de Documentos Oficiales */}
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

