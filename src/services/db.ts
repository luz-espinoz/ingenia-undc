import {
  Usuario,
  ExpedienteTitulacion,
  JuradosAsignados,
  InformeParcial,
  SustentacionesYCierre,
  TramiteSTDNotificacion,
  FeriaFinfoLogistica,
  RolUsuario,
  SolicitudUsuarioGEDIPI,
  SubactividadEtapa1,
  SubactividadEtapa2,
  SubactividadEtapa3,
  InformeTecnicoData,
  ResolucionDecanalData,
  FormatoA1Data,
  ActaComiteData,
  DictamenJuradoDetalle,
  ActaSustentacionData,
  SubactividadEtapa7,
  SolicitudRepositorioData,
  ConstanciaRepositorioData,
  ConstanciaEntregaFinalData,
  PlanTrabajoFinfoData,
  CertificacionOppData,
  TdrFinfoData,
  OrdenServicioData,
  ConformidadLogisticaData,
  SiafExpedienteData,
  TipoDocumentoOficial,
  DeclaracionUsoIAData,
  AsesorExternoData,
  Anexo9NoAdeudoData,
  SelloDependenciaAnexo9,
  RadarPertinenciaItem,
  ProyectoInvestigacionDocente,
  InformeTrimestralDocente,
  TramiteEspecialUNDC,
  ExcedenciaSimilitudRegistro,
  ModalidadTitulacionUNDC,
  NivelAcademicoUNDC,
  DocumentoExpediente,
  TipoDocumentoRequisitoEtapa1,
  EstadoVerificacionDocumento
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_EXPEDIENTES,
  INITIAL_JURADOS,
  INITIAL_INFORMES_PARCIALES,
  INITIAL_SUSTENTACIONES,
  INITIAL_STD_NOTIFICACIONES,
  INITIAL_FERIAS_FINFO,
  INITIAL_SOLICITUDES_USUARIO,
  TESIS_REPOSITORIO_UNDC,
  TesisRepositorioReferencia
} from '../data/initialData';
import { CATALOGO_DOCENTES_UNDC, DocenteInvestigador } from '../data/docentesCatalog';
import {
  CATALOGO_MODALIDADES_RCU068,
  INITIAL_RADAR_PERTINENCIA,
  INITIAL_PROYECTOS_DOCENTES,
  INITIAL_TRAMITES_ESPECIALES,
  INITIAL_EXCEDENCIAS_SIMILITUD
} from '../data/undcCatalogos';
import { calcularSimilitudPropuesta } from '../utils/similitud';
import { buildMinimalInstitutionalPdfDataUrl } from '../utils/pdfViewer';

const STORAGE_KEYS = {
  USERS: 'gedipi_undc_users_v1',
  CURRENT_USER: 'gedipi_undc_current_user_v1',
  EXPEDIENTES: 'gedipi_undc_expedientes_v1',
  JURADOS: 'gedipi_undc_jurados_v1',
  INFORMES: 'gedipi_undc_informes_v1',
  SUSTENTACIONES: 'gedipi_undc_sustentaciones_v1',
  NOTIFICACIONES: 'gedipi_undc_notificaciones_v1',
  FERIAS: 'gedipi_undc_ferias_v1',
  SOLICITUDES_USUARIO: 'gedipi_undc_solicitudes_usuario_v1',
  DECANATO_RESOLUCIONES_FIRMADAS: 'undc_decanato_resoluciones_firmadas_v1',
  RADAR_PERTINENCIA: 'gedipi_undc_radar_pertinencia_v1',
  PROYECTOS_DOCENTES: 'gedipi_undc_proyectos_docentes_v1',
  TRAMITES_ESPECIALES: 'gedipi_undc_tramites_especiales_v1',
  GOBERNANZA_SIMILITUD: 'gedipi_undc_gobernanza_similitud_v1',
  DOCENTES: 'gedipi_undc_docentes_v1',
  DOCUMENTOS_EXPEDIENTE: 'gedipi_undc_documentos_expediente_v1',
  TRAMITES_MESA_PARTES: 'gedipi_undc_tramites_mesa_partes_v1',
  SYNC_OUTBOX: 'gedipi_sync_outbox'
};

export interface SyncOutboxItem {
  id: string;
  method: 'PATCH' | 'POST';
  endpoint: string;
  collection: string;
  recordId?: string;
  payload: unknown;
  createdAt: string;
  attempts: number;
}

export function resolveBackendApiUrl(): string {
  const customOverride = (globalThis as any).__GEDIPI_API_URL__;
  if (typeof customOverride === 'string' && customOverride.trim()) {
    return customOverride.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location) {
    const { hostname, port } = window.location;
    if (
      (hostname === 'localhost' || hostname === '127.0.0.1') &&
      (port === '3000' || port === '5173' || port === '4173' || port === '4000')
    ) {
      return '/api';
    }
  }
  return 'http://localhost:4000/api';
}

const BACKEND_API_URL = resolveBackendApiUrl();

export interface ResolucionFirmadaRegistro {
  stepId: string; // 'paso-d1' | 'paso-d2' | 'paso-d3' | 'paso-d4' | 'paso-d5'
  codigoResolucion: string; // e.g. 'RD-N°-0589-2026-UNDC/FIA'
  tipo: TipoDocumentoOficial;
  tipoResolucion: 'DESIGNACION_ASESOR' | 'OFICIALIZACION_JURADO' | 'APROBACION_PROYECTO' | 'SUSTENTACION' | 'FINFO';
  titulo: string;
  subtitulo: string;
  descripcion: string;
  proceso: 'TITULACION' | 'FINFO';
  fechaEmision: string; // "13 de noviembre de 2026"
  fechaHoraFirma: string; // "13/11/2026 11:30 hrs"
  firmadoPor: string; // "Dr. Fernando Morales Bustamante"
  cargo: string; // "Decano de la Facultad de Ingeniería"
  pinUtilizado?: string; // Omitido en persistencia localStorage por seguridad (SEC-03)
  hashDigital: string; // "SHA256:7f8a9b..."
  qrAutenticacion: string;
  tesistaNombre: string;
  docentesAsignados: string;
  fundamentoTecnico: string;
  codigoStd: string;
  expedienteId?: string;
  feriaId?: string;
  id?: string;
  archivoPdfUrl?: string;
  archivoPdfNombre?: string;
  hashPdfSha256?: string;
  recepcionadoUi?: boolean;
  fechaRecepcionUi?: string;
  usuarioReceptorUi?: string;
  proveidoRecepcionUi?: string;
  codigoCargoStd?: string;
}

export const matchesRol = (targetRol?: string, userRol?: string): boolean => {
  if (!targetRol || !userRol) return false;
  if (targetRol === userRol) return true;
  const normTarget = targetRol.toLowerCase().trim();
  const normUser = userRol.toLowerCase().trim();
  if (normTarget === normUser) return true;
  if (normTarget.includes(normUser) || normUser.includes(normTarget)) return true;
  if (normUser.includes('logística') && (normTarget.includes('opp') || normTarget.includes('dga') || normTarget.includes('abastecimiento') || normTarget.includes('tesorería'))) return true;
  if (normTarget.includes('logística') && (normUser.includes('opp') || normUser.includes('dga') || normUser.includes('abastecimiento') || normUser.includes('tesorería'))) return true;
  return false;
};

// ============================================================================
// MOTOR DE PERMISOS ESTRICTOS POR ROL Y PRECONDICIONES ("CANDADOS DE FLUJO")
// RCU N° 068-2026-UNDC y RCO N° 503-2025-UNDC
// ============================================================================

export type AccionFlujoGEDIPI =
  | 'E1_REGISTRAR_PROPUESTA'
  | 'E1_ENVIAR_SOLICITUD_STD'
  | 'E1_DERIVAR_STD'
  | 'E1_INFORME_TECNICO_ASESOR'
  | 'E1_EMITIR_RD_ASESOR'
  | 'E1_DERIVAR_RD_UI'
  | 'E1_RECEPCIONAR_RD_UI'
  | 'E1_NOTIFICAR_PASE_ETAPA2'
  | 'E2_SUBIR_PROYECTO'
  | 'E2_VBO_ASESOR'
  | 'E2_VALIDAR_SIMILITUD_UI'
  | 'E2_SOLICITAR_JURADO_STD'
  | 'E2_RECEPCIONAR_DERIVAR_FUT_MP'
  | 'E2_DERIVAR_COMITE'
  | 'E2_PROPONER_TERNA_COMITE'
  | 'E2_EMITIR_RD_JURADOS'
  | 'E2_NOTIFICAR_PASE_ETAPA3'
  | 'E3_EMITIR_DICTAMEN_JURADO'
  | 'E3_SUBSANAR_PROYECTO'
  | 'E3_EMITIR_RD_APROBACION_PROYECTO'
  | 'E3_PASAR_ETAPA4'
  | 'E4_SUBIR_INFORME_PARCIAL'
  | 'E4_EVALUAR_INFORME_PARCIAL'
  | 'E4_DESBLOQUEAR_ETAPA5'
  | 'E5_VBO_ASESOR_INFORME_FINAL'
  | 'E5_SUBIR_INFORME_FINAL'
  | 'E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2'
  | 'E5_DICTAMINAR_APTITUD_JURADO'
  | 'E5_SUBSANAR_INFORME_FINAL'
  | 'E5_VALIDAR_TASAS_TUPA'
  | 'E5_EMITIR_RD_SUSTENTACION'
  | 'E5_NOTIFICAR_PASE_ETAPA6'
  | 'E6_CALIFICAR_SUSTENTACION'
  | 'E6_FIRMAR_HOJA_CONFORMIDAD'
  | 'E6_PASAR_ETAPA7'
  | 'E7_SOLICITAR_INCLUSION_REPOSITORIO'
  | 'E7_DERIVAR_BIBLIOTECA'
  | 'E7_PUBLICAR_REPOSITORIO_BIBLIOTECA'
  | 'E7_FIRMAR_ANEXO9_DEPENDENCIA'
  | 'E7_EMITIR_CONSTANCIA_FINAL';

export type AccionFinfoGEDIPI =
  | 'FINFO_ELABORAR_PLAN'
  | 'FINFO_DERIVAR_DECANATO'
  | 'FINFO_EVALUAR_OPP'
  | 'FINFO_EMITIR_RD'
  | 'FINFO_NOTIFICAR_DGA'
  | 'FINFO_ELABORAR_TDR'
  | 'FINFO_REMITIR_DGA'
  | 'FINFO_ORDEN_SERVICIO'
  | 'FINFO_CONFORMIDAD_UI'
  | 'FINFO_SIAF_PAGO';

export interface ResultadoPermisoPrecondicion {
  permitido: boolean;
  motivo?: string;
  rolEsperado?: string;
}

export interface EstadoTurnoExpediente {
  etapa: number;
  rolEnTurno: string;
  accionPendiente: string;
  esTurnoUsuario: boolean;
  concluido: boolean;
  mensajeBanner: string;
}

export const ANEXO9_DEPENDENCIA_ROLES: Record<SelloDependenciaAnexo9['dependencia_id'], RolUsuario[]> = {
  oti_reniec: ['Unidad de Investigación', 'Mesa de Partes (STD)'],
  escuela_laboratorio: ['Decanato'],
  biblioteca_central: ['Biblioteca Central'],
  abastecimiento_patrimonio: ['Oficina de Abastecimiento', 'DGA', 'OPP / DGA / Logística'],
  tesoreria_tupa: ['Contabilidad / Tesorería', 'OPP / DGA / Logística'],
  contabilidad_subvenciones: ['Contabilidad / Tesorería', 'OPP', 'OPP / DGA / Logística']
};

const normalizePersonName = (val?: string) =>
  (val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(dr\.|dra\.|mg\.|msc\.|ing\.|lic\.|bach\.|cpc\.)\s*/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export interface RequisitoEtapa1Definicion {
  tipo: TipoDocumentoRequisitoEtapa1;
  titulo: string;
  descripcion: string;
  obligatorioBase: boolean;
  soloAsesorExterno?: boolean;
}

export const REQUISITOS_OBLIGATORIOS_ETAPA1: RequisitoEtapa1Definicion[] = [
  {
    tipo: 'FUT_DESIGNACION_ASESOR',
    titulo: '1. F.U.T. firmado',
    descripcion: 'Formulario Único de Trámite firmado solicitando designación de asesor y coasesor.',
    obligatorioBase: true
  },
  {
    tipo: 'FORMATO_01_FIRMADO',
    titulo: '2. Formato 01 firmado por Asesor y Tesista',
    descripcion: 'Formato 01 firmado por el Asesor, Coasesor (si aplica) y Tesista(s).',
    obligatorioBase: true
  },
  {
    tipo: 'BACHILLER_O_HISTORIAL',
    titulo: '3. Bachiller o Historial Académico',
    descripcion: 'Copia en PDF del Grado de Bachiller o Historial Académico vigente.',
    obligatorioBase: true
  },
  {
    tipo: 'DJ_ASESOR_EXTERNO',
    titulo: 'Declaración Jurada de Asesor Externo (Art. 7)',
    descripcion: 'Requerido únicamente cuando el asesor propuesto pertenece a otra institución.',
    obligatorioBase: false,
    soloAsesorExterno: true
  }
];

export function verificarChecklistEtapa1(
  documentos: DocumentoExpediente[] | undefined,
  esAsesorExterno?: boolean
): {
  completoYVerificado: boolean;
  todosPresentados: boolean;
  faltantes: string[];
  observados: string[];
  pendientesVerificacion: string[];
  motivo?: string;
} {
  const docs = documentos || [];
  const aplicables = REQUISITOS_OBLIGATORIOS_ETAPA1.filter(
    r => r.obligatorioBase || (r.soloAsesorExterno && esAsesorExterno)
  );
  const faltantes: string[] = [];
  const observados: string[] = [];
  const pendientesVerificacion: string[] = [];

  for (const req of aplicables) {
    const found = docs.find(d => d.tipo_documento === req.tipo);
    if (
      !found ||
      !found.archivo_url ||
      found.estado_verificacion === 'PENDIENTE_CARGA' ||
      found.estado_verificacion === 'PENDIENTE'
    ) {
      faltantes.push(req.tipo);
    } else if (found.estado_verificacion === 'OBSERVADO') {
      observados.push(req.tipo);
    } else if (found.estado_verificacion !== 'VERIFICADO') {
      pendientesVerificacion.push(req.tipo);
    }
  }

  let motivo: string | undefined;
  if (faltantes.length > 0) {
    motivo = `Faltan adjuntar documentos obligatorios en PDF: ${faltantes.join(', ')}.`;
  } else if (observados.length > 0) {
    motivo = `Existen requisitos OBSERVADOS que el tesista debe subsanar en Mesa de Partes Virtual: ${observados.join(', ')}.`;
  } else if (pendientesVerificacion.length > 0) {
    motivo = `La Unidad de Investigación debe verificar la conformidad de los ${aplicables.length} documentos PDF obligatorios (${pendientesVerificacion.join(', ')}).`;
  }

  return {
    completoYVerificado: faltantes.length === 0 && observados.length === 0 && pendientesVerificacion.length === 0,
    todosPresentados: faltantes.length === 0 && observados.length === 0,
    faltantes,
    observados,
    pendientesVerificacion,
    motivo
  };
}

export const getUmbralSimilitudPorModalidad = (modalidad?: string): number => {
  if (!modalidad) return 20;
  if (modalidad.includes('Artículo')) return 15;
  if (modalidad.includes('TSP') || modalidad.includes('Suficiencia')) return 30;
  return 20;
};

const hasRoleAllowed = (rolActual: RolUsuario | string | undefined, allowed: (RolUsuario | string)[]): boolean => {
  if (!rolActual) return false;
  if (rolActual === 'SISTEMA') return true;
  return allowed.some(r => matchesRol(r, rolActual));
};

const denyRole = (rolActual: string | undefined, allowed: string[], accionDesc: string): ResultadoPermisoPrecondicion => ({
  permitido: false,
  rolEsperado: allowed.join(' / '),
  motivo: `Permiso denegado (${rolActual || 'Sin rol'}): Solo [${allowed.join(' o ')}] puede ${accionDesc}.`
});

const denyLock = (motivo: string, rolEsperado?: string): ResultadoPermisoPrecondicion => ({
  permitido: false,
  rolEsperado,
  motivo: `Candado de flujo normativo UNDC: ${motivo}`
});

export function validarPermisoYPrecondicion(
  accion: AccionFlujoGEDIPI,
  rolActual: RolUsuario | string,
  exp: ExpedienteTitulacion,
  extra?: {
    jurado?: JuradosAsignados;
    informes?: InformeParcial[];
    sust?: SustentacionesYCierre;
    documentos?: DocumentoExpediente[];
    catalogoDocentes?: DocenteInvestigador[];
    numeroInforme?: 1 | 2 | 3;
    actaData?: ActaComiteData;
    dependenciaId?: SelloDependenciaAnexo9['dependencia_id'];
    porcentajeSimilitud?: number;
  }
): ResultadoPermisoPrecondicion {
  const pctSimilitud =
    extra?.porcentajeSimilitud ??
    exp.validacion_bot_duplicidad?.similitud_porcentaje ??
    exp.reporte_antiplagio_data?.similitud_porcentaje ??
    0;
  const umbralSim = getUmbralSimilitudPorModalidad(exp.modalidad_titulacion);
  const rdAsesor = exp.resolucion_asesor_nro || exp.resolucion_asesor_data?.numero_resolucion;
  const rdJurado = exp.resolucion_jurado_nro || exp.resolucion_jurados_data?.numero_resolucion || extra?.jurado?.resolucion_jurado;
  const rdProyecto = exp.resolucion_aprobacion_proyecto || exp.resolucion_aprobacion_proyecto_data?.numero_resolucion;
  const rdSust = exp.resolucion_sustentacion_nro || exp.resolucion_sustentacion_data?.numero_resolucion || extra?.sust?.resolucion_sustentacion;
  const docsChecklist = extra?.documentos ?? exp.documentos_requisitos;

  switch (accion) {
    // --- ETAPA 1 ---
    case 'E1_REGISTRAR_PROPUESTA': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'registrar la propuesta y Formato A1');
      return { permitido: true };
    }
    case 'E1_ENVIAR_SOLICITUD_STD': {
      const allowed: RolUsuario[] = ['Tesista', 'Mesa de Partes (STD)'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'enviar el Formato A1 a Mesa de Partes (STD)');
      const estadoBot = String(exp.validacion_bot_duplicidad?.estado || '');
      if (estadoBot === 'ALERTA_SIMILITUD' || estadoBot === 'OBSERVADO_DUPLICIDAD') {
        return denyLock('El título presenta alerta de duplicidad en el BOT INGENIA UNDC. Reformule el tema antes de enviar a STD.', 'Tesista');
      }
      return { permitido: true };
    }
    case 'E1_DERIVAR_STD': {
      const allowed: RolUsuario[] = ['Mesa de Partes (STD)', 'Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el expediente en Mesa de Partes (STD)');
      if (exp.requiere_checklist_etapa1) {
        const realStd = String(exp.codigo_tramite_std_externo || exp.codigo_std || '').trim();
        if (!realStd) {
          return denyLock('El Tesista debe ingresar primero el N° de Trámite STD real emitido por Mesa de Partes Virtual.', 'Tesista');
        }
        if (exp.estado_std_etapa1 && !['INGRESADO_STD', 'DERIVADO_A_UI', 'VERIFICADO_UI'].includes(exp.estado_std_etapa1)) {
          return denyLock(`El trámite debe estar en estado INGRESADO_STD para derivarse (estado actual: ${exp.estado_std_etapa1}).`, 'Tesista');
        }
      } else {
        const s1 = exp.subactividad_etapa1;
        const submitted =
          s1 === 'INGRESADO_STD' ||
          s1 === 'PENDIENTE_DERIVACION_STD' ||
          s1 === 'DERIVADO_UNIDAD' ||
          s1 === 'EN_EVALUACION_ASESOR_UI' ||
          Boolean(exp.fut_url || exp.formato_a1_data || exp.formato_a1_url || exp.formato_f1_url);
        if (!submitted) {
          return denyLock('El Tesista debe enviar primero el trámite a Mesa de Partes (STD) antes de derivarlo.', 'Tesista');
        }
      }
      if (Array.isArray(docsChecklist) || exp.requiere_checklist_etapa1) {
        const chk = verificarChecklistEtapa1(docsChecklist || [], exp.es_asesor_externo);
        if (!chk.todosPresentados) {
          return denyLock(chk.motivo || 'Faltan cargar los 4 PDFs obligatorios en Etapa 1.', 'Tesista');
        }
      }
      return { permitido: true };
    }
    case 'E1_INFORME_TECNICO_ASESOR': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir el Informe Técnico de Designación de Asesor');
      const s1 = exp.subactividad_etapa1;
      const derived = exp.estado_std_etapa1
        ? ['DERIVADO_A_UI', 'VERIFICADO_UI'].includes(exp.estado_std_etapa1)
        : s1 === 'DERIVADO_UNIDAD' ||
          s1 === 'EN_EVALUACION_ASESOR_UI' ||
          s1 === 'INFORME_TECNICO_EMITIDO' ||
          s1 === 'PENDIENTE_RD_ASESOR' ||
          s1 === 'RESOLUCION_EMITIDA' ||
          Boolean(exp.informe_tecnico_data);
      if (!derived) {
        return denyLock('Requiere recepción y derivación previa desde Mesa de Partes (STD) hacia la Unidad de Investigación.', 'Mesa de Partes (STD)');
      }
      if (Array.isArray(docsChecklist) || exp.requiere_checklist_etapa1) {
        const chk = verificarChecklistEtapa1(docsChecklist || [], exp.es_asesor_externo);
        if (!chk.completoYVerificado) {
          return denyLock(chk.motivo || 'La Unidad de Investigación debe verificar los 4 PDFs obligatorios de Etapa 1.', 'Unidad de Investigación');
        }
      }
      return { permitido: true };
    }
    case 'E1_EMITIR_RD_ASESOR': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Designación de Asesor');
      const s1 = exp.subactividad_etapa1;
      const hasInforme =
        Boolean(exp.informe_tecnico_data) ||
        exp.estado_std_etapa1 === 'VERIFICADO_UI' ||
        s1 === 'INFORME_TECNICO_EMITIDO' ||
        s1 === 'PENDIENTE_RD_ASESOR' ||
        Boolean(rdAsesor);
      if (!hasInforme) {
        return denyLock('Decanato solo puede firmar la RD de Asesor después de que la Unidad de Investigación emita el Informe Técnico.', 'Unidad de Investigación');
      }
      if (exp.informe_tecnico_data?.pronunciamiento && exp.informe_tecnico_data.pronunciamiento !== 'PROCEDENTE') {
        return denyLock(
          `El Informe Técnico registra pronunciamiento "${exp.informe_tecnico_data.pronunciamiento}". Solo un informe PROCEDENTE habilita la emisión de Resolución Decanal.`,
          'Unidad de Investigación'
        );
      }
      return { permitido: true };
    }
    case 'E1_DERIVAR_RD_UI': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar formalmente la RD de Asesor a la Unidad de Investigación');
      if (!rdAsesor || !exp.resolucion_asesor_data?.archivo_pdf_url) {
        return denyLock('Debe emitir la Resolución Decanal con su PDF oficial antes de derivarla a la Unidad de Investigación.', 'Decanato');
      }
      return { permitido: true };
    }
    case 'E1_RECEPCIONAR_RD_UI': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'registrar la recepción formal de la RD de Asesor');
      const derivada =
        exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
        Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por || exp.resolucion_asesor_data?.fecha_derivacion_ui);
      if (!rdAsesor || !derivada) {
        return denyLock('Decanato debe ejecutar primero la derivación administrativa de la RD hacia la Unidad de Investigación.', 'Decanato');
      }
      return { permitido: true };
    }
    case 'E1_NOTIFICAR_PASE_ETAPA2': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'notificar la RD de Asesor al tesista/asesor y habilitar la Etapa 2');
      const recepcionada =
        exp.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
        Boolean(exp.resolucion_asesor_data?.recepcionada_ui);
      if (!rdAsesor || !recepcionada) {
        return denyLock('La Unidad de Investigación debe recibir y registrar formalmente la RD de Asesor antes de enviarla al tesista/asesor y habilitar la Etapa 2.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }

    // --- ETAPA 2 ---
    case 'E2_SUBIR_PROYECTO': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'subir el PDF del Proyecto de Tesis');
      const rdNotificada =
        Boolean(rdAsesor) &&
        (Boolean(exp.resolucion_asesor_data?.recepcionada_ui) ||
          exp.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
          exp.etapa_actual >= 3);
      if (!rdNotificada && !exp.proyecto_url) {
        return denyLock(
          'El expediente debe contar con la Resolución Decanal de Asesor notificada por la Unidad de Investigación para habilitar la Presentación de Anteproyecto.',
          'Unidad de Investigación'
        );
      }
      return { permitido: true };
    }
    case 'E2_VBO_ASESOR': {
      const allowed: RolUsuario[] = ['Asesor / Coasesor'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const esDocenteAsesorAsignado =
        rolActual === 'Jurado Evaluador' && Boolean(currentUsr) && dbService.esAsesorDelExpediente(currentUsr!, exp);
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteAsesorAsignado) {
        return denyRole(rolActual, allowed, 'otorgar Visto Bueno (V°B°) al Proyecto de Tesis');
      }
      if (!exp.proyecto_url) {
        return denyLock('El Tesista debe subir primero el borrador PDF del Proyecto de Tesis.', 'Tesista');
      }
      return { permitido: true };
    }
    case 'E2_VALIDAR_SIMILITUD_UI': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'validar el Reporte de Similitud Turnitin en Etapa 2');
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('Requiere V°B° previo del Asesor al Proyecto de Tesis.', 'Asesor / Coasesor');
      }
      if (pctSimilitud > umbralSim) {
        return denyLock(`Similitud (${pctSimilitud}%) excede el máximo reglamentario (${umbralSim}% - RCO N° 503-2025).`, 'Tesista');
      }
      return { permitido: true };
    }
    case 'E2_SOLICITAR_JURADO_STD': {
      const allowed: RolUsuario[] = ['Tesista', 'Mesa de Partes (STD)'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'ingresar el FUT de Solicitud de Jurado en Mesa de Partes (STD)');
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('Requiere Visto Bueno (V°B°) del Asesor antes de presentar el FUT solicitando Jurado Evaluador.', 'Asesor / Coasesor');
      }
      if (pctSimilitud > umbralSim) {
        return denyLock(`El proyecto supera el ${umbralSim}% de similitud permitido (${pctSimilitud}%).`, 'Tesista');
      }
      return { permitido: true };
    }
    case 'E2_RECEPCIONAR_DERIVAR_FUT_MP': {
      const allowed: RolUsuario[] = ['Mesa de Partes (STD)'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'recepcionar y derivar el FUT de solicitud de jurados en Mesa de Partes');
      const tieneFut = Boolean(
        exp.fut_jurado_url ||
        exp.solicitud_jurado_fut_data?.archivo_pdf_url ||
        exp.subactividad_etapa2 === 'FUT_INGRESADO_STD'
      );
      if (!exp.vbo_asesor_proyecto?.emitido || !tieneFut) {
        return denyLock('El Tesista debe presentar primero su FUT con V°B° del Asesor ante Mesa de Partes (STD).', 'Tesista');
      }
      return { permitido: true };
    }
    case 'E2_DERIVAR_COMITE': {
      const allowed: RolUsuario[] = ['Unidad de Investigación', 'Mesa de Partes (STD)'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el proyecto al Comité de Investigación');
      const futDerivadoMP = Boolean(
        exp.solicitud_jurado_fut_data?.derivado_a_ui ||
        exp.subactividad_etapa2 === 'FUT_DERIVADO_UI'
      );
      if (!exp.vbo_asesor_proyecto?.emitido || !futDerivadoMP) {
        return denyLock('Requiere FUT de solicitud de jurados recepcionado y derivado por Mesa de Partes (STD).', 'Mesa de Partes (STD)');
      }
      return { permitido: true };
    }
    case 'E2_PROPONER_TERNA_COMITE': {
      const allowed: RolUsuario[] = ['Unidad de Investigación', 'Comité de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'proponer la terna de Jurados Evaluadores');
      if (exp.estado_eleccion_jurado === 'EN_MESA_PARTES') {
        return denyLock('Mesa de Partes (STD) debe validar y derivar primero el FUT de Designación de Jurado a la Unidad de Investigación.', 'Mesa de Partes (STD)');
      }
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('El proyecto requiere V°B° previo del Asesor antes de proponer Jurado.', 'Asesor / Coasesor');
      }
      const tieneFut = Boolean(exp.fut_jurado_url || exp.solicitud_jurado_fut_data?.archivo_pdf_url);
      if (!tieneFut) {
        return denyLock('El Tesista debe presentar su FUT solicitando designación de jurados por Mesa de Partes (STD) antes de proponer terna.', 'Tesista');
      }
      if (!exp.solicitud_jurado_fut_data?.derivado_a_ui) {
        return denyLock('Mesa de Partes (STD) debe recepcionar y derivar el FUT antes de que se asigne la terna de jurados.', 'Mesa de Partes (STD)');
      }
      if (!exp.similitud_validada_ui && pctSimilitud > umbralSim) {
        return denyLock(`La Unidad de Investigación debe validar similitud <= ${umbralSim}% antes de proponer terna.`, 'Unidad de Investigación');
      }
      if (extra?.actaData) {
        const catalogo = extra.catalogoDocentes || CATALOGO_DOCENTES_UNDC;
        const aNorm = normalizePersonName(exp.asesor_nombre);
        const cNorm = normalizePersonName(exp.coasesor_nombre);
        const slots = [
          { cargo: 'Presidente', m: extra.actaData.presidente },
          { cargo: 'Secretario', m: extra.actaData.secretario },
          { cargo: 'Vocal', m: extra.actaData.vocal },
          { cargo: 'Accesitario', m: extra.actaData.accesitario }
        ].filter(s => s.m && (s.m.id || s.m.nombre));

        const seenIds = new Set<string>();
        for (const s of slots) {
          const doc = catalogo.find(
            d => d.id === s.m.id || d.usuario_id === s.m.id || normalizePersonName(d.nombre) === normalizePersonName(s.m.nombre)
          );
          const canonicalKey = doc?.id || s.m.id || normalizePersonName(s.m.nombre);
          if (seenIds.has(canonicalKey)) {
            return denyLock(`Terna inválida: El docente "${s.m.nombre}" se encuentra repetido en más de un cargo.`, 'Comité de Investigación');
          }
          seenIds.add(canonicalKey);

          const mNorm = normalizePersonName(s.m.nombre || doc?.nombre);
          if (
            (exp.asesor_id && (s.m.id === exp.asesor_id || doc?.id === exp.asesor_id || doc?.usuario_id === exp.asesor_id)) ||
            (exp.coasesor_id && (s.m.id === exp.coasesor_id || doc?.id === exp.coasesor_id || doc?.usuario_id === exp.coasesor_id)) ||
            (mNorm && (mNorm === aNorm || (cNorm && mNorm === cNorm)))
          ) {
            return denyLock('Art. 42 RCU 068-2026: El Asesor o Coasesor no puede integrar la terna de Jurados Evaluadores.', 'Comité de Investigación');
          }

          if (s.cargo === 'Presidente' && (s.m.categoria === 'Auxiliar' || doc?.categoria === 'Auxiliar')) {
            return denyLock('Art. 25 Reglamento UNDC: Un docente de categoría Auxiliar no puede presidir el Jurado Evaluador.', 'Comité de Investigación');
          }

          if (doc && doc.disponible === false) {
            return denyLock(
              `Docente NO DISPONIBLE: "${doc.nombre}" no puede ser designado (${doc.motivo_indisponibilidad || 'No disponible'}).`,
              'Comité de Investigación'
            );
          }
        }
      }
      return { permitido: true };
    }
    case 'E2_EMITIR_RD_JURADOS': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Oficialización de Jurados');
      if (
        exp.estado_eleccion_jurado &&
        exp.estado_eleccion_jurado !== 'NO_INICIADO' &&
        exp.estado_eleccion_jurado !== 'EN_DECANATO_RD' &&
        exp.estado_eleccion_jurado !== 'JURADO_DESIGNADO'
      ) {
        const owner =
          exp.estado_eleccion_jurado === 'EN_MESA_PARTES'
            ? 'Mesa de Partes (STD)'
            : exp.estado_eleccion_jurado === 'EN_UI'
              ? 'Unidad de Investigación'
              : 'Comité de Investigación';
        return denyLock(
          `La elección de jurados se encuentra en estado "${exp.estado_eleccion_jurado}". El Comité de Investigación debe elegir primero la terna y elevarla a Decanato.`,
          owner
        );
      }
      if (!exp.acta_comite_data && exp.subactividad_etapa2 !== 'RESOLUCION_DECANATO_JURADOS' && !rdJurado) {
        return denyLock('Requiere propuesta previa de terna aprobada por el Comité de Investigación.', 'Comité de Investigación');
      }
      return { permitido: true };
    }
    case 'E2_NOTIFICAR_PASE_ETAPA3': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'notificar al Jurado y formalizar pase a Etapa 3');
      if (!rdJurado) {
        return denyLock('La Etapa 3 está bloqueada hasta que Decanato emita la Resolución Decanal de Jurados.', 'Decanato');
      }
      return { permitido: true };
    }

    // --- ETAPA 3 ---
    case 'E3_EMITIR_DICTAMEN_JURADO': {
      const allowed: RolUsuario[] = ['Jurado Evaluador'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const jurRec = extra?.jurado || (typeof window !== 'undefined' ? dbService?.getJuradoByExpedienteId?.(exp.id) : undefined);
      const esDocenteJuradoAsignado =
        rolActual === 'Asesor / Coasesor' &&
        Boolean(currentUsr) &&
        !dbService.esAsesorDelExpediente(currentUsr!, exp) &&
        Boolean(dbService.obtenerCargoJuradoUsuario(currentUsr!, exp, jurRec));
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteJuradoAsignado) {
        return denyRole(rolActual, allowed, 'emitir dictamen de evaluación de proyecto');
      }
      if (exp.etapa_actual < 3 || !rdJurado) {
        return denyLock('Requiere Resolución Decanal de Jurados y pase oficial a Etapa 3.', 'Decanato / Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E3_SUBSANAR_PROYECTO': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'presentar el proyecto subsanado y matriz de absolución');
      const d = exp.dictamenes_detallados;
      const j = extra?.jurado;
      const observado =
        exp.estado_expediente === 'OBSERVADO' ||
        exp.subactividad_etapa3 === 'OBSERVACIONES_SUBSANACION' ||
        [d?.presidente?.sentido, d?.secretario?.sentido, d?.vocal?.sentido, j?.dictamen_presidente, j?.dictamen_secretario, j?.dictamen_vocal].includes('OBSERVADO');
      if (!observado) {
        return denyLock('La subsanación solo se habilita cuando el Jurado Evaluador registra observaciones al proyecto.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }
    case 'E3_EMITIR_RD_APROBACION_PROYECTO': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Aprobación de Proyecto');
      const d = exp.dictamenes_detallados;
      const j = extra?.jurado;
      const votos = [
        d?.presidente?.sentido || j?.dictamen_presidente || 'PENDIENTE',
        d?.secretario?.sentido || j?.dictamen_secretario || 'PENDIENTE',
        d?.vocal?.sentido || j?.dictamen_vocal || 'PENDIENTE'
      ];
      const todosVotaron = votos.every(v => v !== 'PENDIENTE');
      const aprobados = votos.filter(v => v === 'APROBADO').length;
      const observados = votos.filter(v => v === 'OBSERVADO').length;
      if (!todosVotaron || aprobados < 2 || observados > 0) {
        return denyLock('Requiere que los 3 jurados hayan votado sin observaciones pendientes y con al menos 2/3 votos APROBADO.', 'Jurado Evaluador');
      }
      if (!(exp as any).elevado_decanato_aprobacion_proyecto) {
        return denyLock('La Unidad de Investigación debe verificar los dictámenes aprobados y elevar el expediente a Decanato primero.', 'Unidad de Investigación');
      }
      if (pctSimilitud > 20) {
        return denyLock(`Similitud (${pctSimilitud}%) excede el límite de 20% requerido para aprobar proyecto.`, 'Tesista');
      }
      return { permitido: true };
    }
    case 'E3_PASAR_ETAPA4': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'asentar la aprobación y habilitar la Etapa 4');
      if (!rdProyecto) {
        return denyLock('La Etapa 4 está bloqueada hasta que Decanato emita la RD de Aprobación de Proyecto.', 'Decanato');
      }
      return { permitido: true };
    }

    // --- ETAPA 4 ---
    case 'E4_SUBIR_INFORME_PARCIAL': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'registrar un Informe Parcial de avance');
      if (exp.etapa_actual < 4) {
        return denyLock('Requiere haber culminado la Etapa 3 y estar en Etapa 4 (Ejecución).', 'Unidad de Investigación');
      }
      const infs = extra?.informes || [];
      if (extra?.numeroInforme === 2) {
        const inf1 = infs.find(i => i.numero_informe === 1);
        if (!inf1 || inf1.conformidad_asesor !== 'APROBADO') {
          return denyLock('No puede registrar el Informe Parcial 2 (180d) hasta que el Informe Parcial 1 (90d) cuente con conformidad aprobada.', 'Asesor / Coasesor');
        }
      }
      if (extra?.numeroInforme === 3) {
        const inf2 = infs.find(i => i.numero_informe === 2);
        if (!inf2 || inf2.conformidad_asesor !== 'APROBADO') {
          return denyLock('No puede registrar el Informe Parcial 3 (270d) hasta que el Informe Parcial 2 (180d) cuente con conformidad aprobada.', 'Asesor / Coasesor');
        }
      }
      return { permitido: true };
    }
    case 'E4_EVALUAR_INFORME_PARCIAL': {
      const allowed: RolUsuario[] = ['Asesor / Coasesor', 'Comité de Investigación'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const esDocenteAsesorAsignado =
        rolActual === 'Jurado Evaluador' && Boolean(currentUsr) && dbService.esAsesorDelExpediente(currentUsr!, exp);
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteAsesorAsignado) {
        return denyRole(rolActual, allowed, 'evaluar y dar conformidad a un Informe Parcial');
      }
      if (exp.etapa_actual < 4) {
        return denyLock('El expediente debe estar en Etapa 4 (Ejecución).', 'Unidad de Investigación');
      }
      if (extra?.numeroInforme && extra.informes) {
        const inf = extra.informes.find(i => i.numero_informe === extra.numeroInforme);
        if (!inf || (!inf.archivo_url && inf.estado_envio === 'BORRADOR')) {
          return denyLock(`El Tesista debe subir el Informe Parcial ${extra.numeroInforme} antes de evaluarlo.`, 'Tesista');
        }
      }
      return { permitido: true };
    }
    case 'E4_DESBLOQUEAR_ETAPA5': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'habilitar el pase a Etapa 5 (Informe Final)');
      const infs = extra?.informes || [];
      const todosAprobados = infs.length >= 3 && infs.every(i => i.conformidad_asesor === 'APROBADO');
      if (!todosAprobados && !exp.habilitado_informe_final) {
        return denyLock('La Etapa 5 está bloqueada hasta que los 3 Informes Parciales (90/180/270d) cuenten con aprobación del Asesor.', 'Asesor / Coasesor');
      }
      return { permitido: true };
    }

    // --- ETAPA 5 ---
    case 'E5_VBO_ASESOR_INFORME_FINAL': {
      const allowed: RolUsuario[] = ['Asesor / Coasesor'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const esDocenteAsesorAsignado =
        rolActual === 'Jurado Evaluador' && Boolean(currentUsr) && dbService.esAsesorDelExpediente(currentUsr!, exp);
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteAsesorAsignado) {
        return denyRole(rolActual, allowed, 'otorgar V°B° al Informe Final de Tesis');
      }
      if (exp.etapa_actual < 5 && !exp.habilitado_informe_final) {
        return denyLock('Requiere culminar los 3 Informes Parciales y habilitar Etapa 5.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E5_SUBIR_INFORME_FINAL': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'subir el Informe Final de Tesis');
      if (exp.etapa_actual < 5 && !exp.habilitado_informe_final) {
        return denyLock('Debe aprobar los 3 informes parciales de Etapa 4 antes de subir el Informe Final.', 'Asesor / Coasesor');
      }
      const dictsApt = (exp as any).dictamenes_aptitud_detallados;
      const tieneObsJurado =
        extra?.sust?.aptitud_jurado === 'NO_APTO' ||
        exp.subactividad_etapa5 === 'SUBSANACION_INFORME_FINAL' ||
        dictsApt?.presidente?.sentido === 'OBSERVADO' ||
        dictsApt?.secretario?.sentido === 'OBSERVADO' ||
        dictsApt?.vocal?.sentido === 'OBSERVADO';
      if (exp.informe_final_url && exp.vbo_asesor_informe_final?.emitido && !tieneObsJurado) {
        if (extra?.sust?.aptitud_jurado === 'APTO') {
          return denyLock('El Informe Final ya fue aprobado (APTO) por el Jurado Evaluador y es inmutable.', 'Unidad de Investigación');
        }
        return denyLock('El Informe Final ya cuenta con firma del Asesor y se encuentra en evaluación inmutable del Jurado Evaluador.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }
    case 'E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Constancia de Similitud Anexo 2');
      if (!exp.informe_final_url) {
        return denyLock('El Tesista debe subir el Informe Final de Tesis antes de emitir la Constancia de Similitud Anexo 2.', 'Tesista');
      }
      if (pctSimilitud > umbralSim) {
        return denyLock(`Similitud (${pctSimilitud}%) excede el máximo permitido (${umbralSim}%) según RCO N° 503-2025.`, 'Tesista');
      }
      return { permitido: true };
    }
    case 'E5_DICTAMINAR_APTITUD_JURADO': {
      const allowed: RolUsuario[] = ['Jurado Evaluador'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const jurRec = extra?.jurado || (typeof window !== 'undefined' ? dbService?.getJuradoByExpedienteId?.(exp.id) : undefined);
      const esDocenteJuradoAsignado =
        rolActual === 'Asesor / Coasesor' &&
        Boolean(currentUsr) &&
        !dbService.esAsesorDelExpediente(currentUsr!, exp) &&
        Boolean(dbService.obtenerCargoJuradoUsuario(currentUsr!, exp, jurRec));
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteJuradoAsignado) {
        return denyRole(rolActual, allowed, 'emitir el Dictamen de Aptitud para Sustentación');
      }
      if (!exp.informe_final_url) {
        return denyLock('El Tesista debe cargar el Informe Final de Tesis primero.', 'Tesista');
      }
      if (!exp.constancia_similitud_anexo2_emitida && pctSimilitud > umbralSim) {
        return denyLock(`La Unidad de Investigación debe validar y emitir la Constancia Anexo 2 de Similitud (<= ${umbralSim}%).`, 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E5_SUBSANAR_INFORME_FINAL': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'subsanar observaciones del Informe Final');
      if (extra?.sust?.aptitud_jurado !== 'NO_APTO' && exp.subactividad_etapa5 !== 'SUBSANACION_INFORME_FINAL') {
        return denyLock('Solo disponible cuando el Jurado Evaluador ha declarado observaciones al Informe Final.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }
    case 'E5_VALIDAR_TASAS_TUPA': {
      const allowed: RolUsuario[] = ['Tesista', 'Mesa de Partes (STD)', 'Contabilidad / Tesorería', 'Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'registrar o validar el comprobante TUPA de Sustentación');
      if (extra?.sust?.aptitud_jurado !== 'APTO') {
        return denyLock('El registro de tasas TUPA requiere Dictamen de Aptitud APTO emitido por el Jurado Evaluador.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }
    case 'E5_EMITIR_RD_SUSTENTACION': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Programación de Sustentación');
      const pagoOTra =
        Boolean(extra?.sust?.pago_tasas_validado) ||
        Boolean((extra?.sust as any)?.solicitud_sustentacion_enviada) ||
        Boolean((extra?.sust as any)?.fecha_confirmada_ui);
      if (extra?.sust?.aptitud_jurado !== 'APTO' || !pagoOTra) {
        return denyLock('Requiere Dictamen APTO del Jurado y expediente de sustentación derivado/elevado por Unidad de Investigación antes de emitir la RD de Sustentación.', 'Jurado Evaluador / Mesa de Partes (STD)');
      }
      return { permitido: true };
    }
    case 'E5_NOTIFICAR_PASE_ETAPA6': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'notificar cédulas de citación y pasar a Etapa 6');
      if (!rdSust) {
        return denyLock('La Etapa 6 está bloqueada hasta que Decanato emita la Resolución Decanal de Sustentación.', 'Decanato');
      }
      return { permitido: true };
    }

    // --- ETAPA 6 ---
    case 'E6_CALIFICAR_SUSTENTACION': {
      const allowed: RolUsuario[] = ['Jurado Evaluador'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const jurRec = extra?.jurado || (typeof window !== 'undefined' ? dbService?.getJuradoByExpedienteId?.(exp.id) : undefined);
      const esDocenteJuradoAsignado =
        rolActual === 'Asesor / Coasesor' &&
        Boolean(currentUsr) &&
        !dbService.esAsesorDelExpediente(currentUsr!, exp) &&
        Boolean(dbService.obtenerCargoJuradoUsuario(currentUsr!, exp, jurRec));
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteJuradoAsignado) {
        return denyRole(rolActual, allowed, 'calificar el Acto de Sustentación y suscribir el Acta');
      }
      if (exp.etapa_actual < 6 || !rdSust) {
        return denyLock('El Acto de Sustentación requiere Resolución Decanal de Sustentación y pase a Etapa 6.', 'Decanato / Unidad de Investigación');
      }
      const rdSustNotificada =
        Boolean(exp.resolucion_sustentacion_data?.recepcionada_ui) ||
        Boolean((extra?.sust as any)?.resolucion_sustentacion_data?.recepcionada_ui);
      if (!rdSustNotificada) {
        return denyLock('La Unidad de Investigación debe notificar oficialmente la Resolución Decanal de Sustentación antes de iniciar la calificación.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E6_FIRMAR_HOJA_CONFORMIDAD': {
      const allowed: RolUsuario[] = ['Jurado Evaluador'];
      const currentUsr = typeof window !== 'undefined' ? dbService?.getCurrentUser?.() : null;
      const jurRec = extra?.jurado || (typeof window !== 'undefined' ? dbService?.getJuradoByExpedienteId?.(exp.id) : undefined);
      const esDocenteJuradoAsignado =
        rolActual === 'Asesor / Coasesor' &&
        Boolean(currentUsr) &&
        !dbService.esAsesorDelExpediente(currentUsr!, exp) &&
        Boolean(dbService.obtenerCargoJuradoUsuario(currentUsr!, exp, jurRec));
      if (!hasRoleAllowed(rolActual, allowed) && !esDocenteJuradoAsignado) {
        return denyRole(rolActual, allowed, 'firmar la Hoja de Conformidad post-sustentación');
      }
      if (!exp.acta_sustentacion_data && !extra?.sust?.acta_sustentacion_data) {
        return denyLock('Debe emitirse primero el Acta de Sustentación con la calificación del Jurado.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }
    case 'E6_PASAR_ETAPA7': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'formalizar el pase a Etapa 7 (Repositorio)');
      if (!exp.hoja_conformidad_data?.firmada && !extra?.sust?.hoja_conformidad_firmada) {
        return denyLock('Requiere Hoja de Conformidad firmada por el Jurado Evaluador antes de pasar a Etapa 7.', 'Jurado Evaluador');
      }
      return { permitido: true };
    }

    // --- ETAPA 7 & ANEXO 9 ---
    case 'E7_SOLICITAR_INCLUSION_REPOSITORIO': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'solicitar inclusión de tesis en Repositorio ALICIA/UNDC');
      if (exp.etapa_actual < 7) {
        return denyLock('Requiere haber culminado la Etapa 6 (Sustentación y Hoja de Conformidad).', 'Jurado Evaluador / Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E7_DERIVAR_BIBLIOTECA': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el expediente sustentado a Biblioteca Central');
      if (exp.etapa_actual < 7) {
        return denyLock('El expediente debe encontrarse en Etapa 7 para derivarse a Biblioteca Central.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E7_PUBLICAR_REPOSITORIO_BIBLIOTECA': {
      const allowed: RolUsuario[] = ['Biblioteca Central'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'catalogar en ALICIA/RENATI y emitir la Constancia de Repositorio');
      if (exp.etapa_actual < 7) {
        return denyLock('El expediente debe encontrarse en Etapa 7 para su depósito en Repositorio.', 'Unidad de Investigación');
      }
      if (exp.subactividad_etapa7 === 'SOLICITUD_INCLUSION_REPOSITORIO' && !exp.solicitud_repositorio_data) {
        return denyLock('El Tesista y/o la Unidad de Investigación debe registrar la solicitud y derivación a Biblioteca Central primero.', 'Tesista / Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E7_FIRMAR_ANEXO9_DEPENDENCIA': {
      const depId = extra?.dependenciaId;
      if (!depId) return denyLock('Debe especificar la dependencia de Anexo 9 a validar.');
      const allowed = ANEXO9_DEPENDENCIA_ROLES[depId] || [];
      if (!hasRoleAllowed(rolActual, allowed)) {
        return denyRole(rolActual, allowed, `firmar la conformidad Anexo 9 de la dependencia "${depId}"`);
      }
      return { permitido: true };
    }
    case 'E7_EMITIR_CONSTANCIA_FINAL': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Constancia de Entrega Final y concluir el proceso');
      if (!exp.constancia_repositorio_data && !extra?.sust?.constancia_repositorio_url) {
        return denyLock('Biblioteca Central debe emitir previamente la Constancia de Repositorio ALICIA/RENATI.', 'Biblioteca Central');
      }
      if (exp.anexo9_no_adeudo) {
        const a9 = exp.anexo9_no_adeudo;
        const completo =
          a9.oti_reniec &&
          a9.escuela_laboratorio &&
          a9.biblioteca_central &&
          a9.abastecimiento_patrimonio &&
          a9.tesoreria_tupa &&
          a9.contabilidad_subvenciones;
        if (!completo) {
          return denyLock('Faltan firmas de dependencias en el Anexo 9 (Constancia de No Adeudo). Deben estar las 6 validadas.', 'Dependencias UNDC');
        }
      }
      return { permitido: true };
    }
    default:
      return { permitido: true };
  }
}

export function obtenerEstadoTurnoExpediente(
  exp: ExpedienteTitulacion,
  rolActual?: RolUsuario | string,
  extra?: { jurado?: JuradosAsignados; informes?: InformeParcial[]; sust?: SustentacionesYCierre }
): EstadoTurnoExpediente {
  const matchesRolTurno = (actual: string | undefined, enTurno: string): boolean => {
    const a = String(actual || '').toLowerCase().trim();
    const b = String(enTurno || '').toLowerCase().trim();
    if (!a || !b) return false;
    if (a === 'sistema' || a === b) return true;
    const partes = b
      .split(/[\/,]/)
      .map(s => s.trim())
      .filter(s => s.length >= 3);
    return partes.some(p => p === a || (p.length >= 6 && a.includes(p)) || (a.length >= 6 && p.includes(a)));
  };

  const estadoUpper = String(exp.estado_expediente || '').toUpperCase();
  const enCierre =
    ['CONCLUIDO', 'COMPLETADO', 'RECHAZADO', 'DESISTIDO'].includes(estadoUpper) ||
    (exp.etapa_actual || 1) >= 8;

  if (!enCierre) {
    if (exp.estado_std_etapa1 === 'OBSERVADO_STD' && (exp.etapa_actual || 1) === 1) {
      const acc = exp.observacion_std_etapa1
        ? `Subsanar observación en Mesa de Partes Virtual: ${exp.observacion_std_etapa1}`
        : 'Subsanar requisitos observados en Mesa de Partes Virtual Interna manteniendo su mismo N° STD.';
      return {
        etapa: 1,
        rolEnTurno: 'Tesista',
        accionPendiente: acc,
        esTurnoUsuario: matchesRolTurno(rolActual, 'Tesista'),
        concluido: false,
        mensajeBanner: `Turno actual: Tesista — ${acc}`
      };
    }

    if (
      (exp.etapa_actual || 1) === 2 &&
      exp.estado_eleccion_jurado &&
      exp.estado_eleccion_jurado !== 'NO_INICIADO' &&
      !exp.resolucion_jurado_nro &&
      !(exp.turno_rol === 'Tesista' && /observad|subsanar/i.test(exp.turno_descripcion || ''))
    ) {
      let rolJur = '';
      let accJur = '';
      switch (exp.estado_eleccion_jurado) {
        case 'EN_MESA_PARTES':
          rolJur = 'Mesa de Partes (STD)';
          accJur = exp.turno_descripcion || 'Validar FUT de Designación de Jurados y derivar a la Unidad de Investigación.';
          break;
        case 'EN_UI':
          rolJur = 'Unidad de Investigación';
          accJur = exp.turno_descripcion || 'Recepcionar FUT de Jurado y elevar al Comité de Investigación.';
          break;
        case 'EN_COMITE_INVESTIGACION':
          rolJur = 'Comité de Investigación';
          accJur = exp.turno_descripcion || 'Elegir terna oficial de 3 jurados (y accesitarios) y elevar a Decanato.';
          break;
        case 'EN_DECANATO_RD':
          rolJur = 'Decanato';
          accJur = exp.turno_descripcion || 'Emitir y firmar Resolución Decanal de designación de Jurado Evaluador.';
          break;
        case 'JURADO_DESIGNADO':
          rolJur = 'Jurado Evaluador';
          accJur = exp.turno_descripcion || 'Evaluar proyecto de tesis y emitir dictamen individual.';
          break;
      }
      if (rolJur) {
        return {
          etapa: 2,
          rolEnTurno: rolJur,
          accionPendiente: accJur,
          esTurnoUsuario: matchesRolTurno(rolActual, rolJur),
          concluido: false,
          mensajeBanner: `Turno actual: ${rolJur} — ${accJur}`
        };
      }
    }

    if (exp.turno_rol && exp.turno_descripcion) {
      return {
        etapa: exp.etapa_actual || 1,
        rolEnTurno: exp.turno_rol,
        accionPendiente: exp.turno_descripcion,
        esTurnoUsuario: matchesRolTurno(rolActual, exp.turno_rol),
        concluido: false,
        mensajeBanner: `Turno actual: ${exp.turno_rol} — ${exp.turno_descripcion}`
      };
    }
  }
  if (exp.estado_expediente === 'CONCLUIDO' || exp.subactividad_etapa7 === 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO') {
    return {
      etapa: 7,
      rolEnTurno: 'Concluido',
      accionPendiente: 'Trámite de Titulación culminado al 100% (listo para emisión de Diploma)',
      esTurnoUsuario: false,
      concluido: true,
      mensajeBanner: 'PROCESO CONCLUIDO AL 100%: Expediente cerrado conforme al Reglamento RCU N° 068-2026-UNDC.'
    };
  }

  let rolEnTurno = 'Unidad de Investigación';
  let accionPendiente = 'Revisión en bandeja institucional';

  if (exp.etapa_actual === 1) {
    const s1 = exp.subactividad_etapa1 || 'REGISTRO_PROPUESTA';
    if (s1 === 'OBSERVADO_STD' || s1 === 'OBSERVADO_UI') {
      rolEnTurno = 'Tesista';
      accionPendiente =
        s1 === 'OBSERVADO_STD'
          ? 'Subsanar requisitos documentales observados por Mesa de Partes (STD)'
          : 'Subsanar observaciones de la Unidad de Investigación sobre requisitos o asesor propuesto';
    } else if (s1 === 'SOLICITUD_USUARIO' || s1 === 'REGISTRO_PROPUESTA' || s1 === 'VERIFICACION_BOT') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Registrar Formato F1, cargar requisitos y enviar solicitud vía STD';
    } else if (s1 === 'INGRESADO_STD' || s1 === 'PENDIENTE_DERIVACION_STD') {
      rolEnTurno = 'Mesa de Partes (STD)';
      accionPendiente = 'Verificar requisitos documentales y derivar expediente STD a la Unidad de Investigación';
    } else if (s1 === 'DERIVADO_UNIDAD' || s1 === 'EN_EVALUACION_ASESOR_UI') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Emitir Informe Técnico de procedencia del Asesor';
    } else if (s1 === 'INFORME_TECNICO_EMITIDO' || s1 === 'PENDIENTE_RD_ASESOR') {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Emitir, firmar y adjuntar/generar PDF de la RD de Designación de Asesor';
    } else if (s1 === 'RESOLUCION_EMITIDA' && !exp.resolucion_asesor_data?.derivado_a_ui_por) {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Derivar formalmente la RD de Asesor hacia la Unidad de Investigación';
    } else if (s1 === 'RD_ASESOR_DERIVADA_UI' || (exp.resolucion_asesor_data?.derivado_a_ui_por && !exp.resolucion_asesor_data?.recepcionada_ui)) {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Registrar recepción formal de la RD de Asesor emitida por Decanato';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Enviar RD original al Tesista y Asesor designado y habilitar Etapa 2';
    }
  } else if (exp.etapa_actual === 2) {
    const s2 = exp.subactividad_etapa2;
    if (!exp.proyecto_url || s2 === 'SUBIDA_PROYECTO') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subir PDF del Proyecto de Tesis para revisión del Asesor';
    } else if (!exp.vbo_asesor_proyecto?.emitido) {
      rolEnTurno = 'Asesor / Coasesor';
      accionPendiente = 'Revisar Anteproyecto PDF y otorgar Visto Bueno (V°B°)';
    } else if (!exp.fut_jurado_url && !exp.solicitud_jurado_fut_data?.archivo_pdf_url && s2 !== 'FUT_INGRESADO_STD' && s2 !== 'FUT_DERIVADO_UI') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Presentar FUT por Mesa de Partes (STD) solicitando designación de jurados';
    } else if (s2 === 'FUT_INGRESADO_STD' || !exp.solicitud_jurado_fut_data?.derivado_a_ui) {
      rolEnTurno = 'Mesa de Partes (STD)';
      accionPendiente = 'Recepcionar FUT de solicitud de jurados y derivar a la Unidad de Investigación';
    } else if (!exp.similitud_validada_ui && s2 === 'FUT_DERIVADO_UI') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Validar reporte de Similitud Turnitin (<= 20%) y derivar al Comité';
    } else if (s2 === 'BOT_ANTIPLAGIO_COMPLETO' || s2 === 'DERIVACION_COMITE') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Derivar expediente al Comité de Investigación vía STD';
    } else if (!exp.acta_comite_data && s2 !== 'RESOLUCION_DECANATO_JURADOS' && !exp.resolucion_jurado_nro) {
      rolEnTurno = 'Comité de Investigación';
      accionPendiente = 'Sesionar y proponer Terna de Jurados Evaluadores (Art. 42)';
    } else if (!exp.resolucion_jurado_nro && !exp.resolucion_jurados_data?.numero_resolucion) {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Firmar Resolución Decanal de Oficialización de Jurado Evaluador';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Recepcionar RD de Jurados y formalizar pase a Etapa 3';
    }
  } else if (exp.etapa_actual === 3) {
    const d = exp.dictamenes_detallados;
    const j = extra?.jurado;
    const votos = [
      d?.presidente?.sentido || j?.dictamen_presidente || 'PENDIENTE',
      d?.secretario?.sentido || j?.dictamen_secretario || 'PENDIENTE',
      d?.vocal?.sentido || j?.dictamen_vocal || 'PENDIENTE'
    ];
    const tieneObs = exp.estado_expediente === 'OBSERVADO' || exp.subactividad_etapa3 === 'OBSERVACIONES_SUBSANACION' || votos.includes('OBSERVADO');
    const todosVotaron = votos.every(v => v !== 'PENDIENTE');
    const aprobados = votos.filter(v => v === 'APROBADO').length;
    if (tieneObs) {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subsanar observaciones del Jurado y cargar Matriz de Absolución';
    } else if (!todosVotaron || aprobados < 2) {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Emitir Dictámenes Individuales de evaluación de proyecto';
    } else if (!exp.resolucion_aprobacion_proyecto && !exp.resolucion_aprobacion_proyecto_data?.numero_resolucion) {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Firmar Resolución Decanal de Aprobación de Proyecto de Tesis';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Asentar Resolución de Aprobación y habilitar Etapa 4';
    }
  } else if (exp.etapa_actual === 4) {
    const infs = extra?.informes || [];
    const inf1 = infs.find(i => i.numero_informe === 1);
    const inf2 = infs.find(i => i.numero_informe === 2);
    const inf3 = infs.find(i => i.numero_informe === 3);
    const todosAprobados = infs.length >= 3 && infs.every(i => i.conformidad_asesor === 'APROBADO');
    if (todosAprobados || exp.habilitado_informe_final) {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Habilitar pase formal a Etapa 5 (Informe Final)';
    } else {
      const pendienteAsesor = [inf1, inf2, inf3].find(i => i && (i.estado_envio === 'ENVIADO_REVISION' || i.archivo_url) && i.conformidad_asesor !== 'APROBADO');
      if (pendienteAsesor) {
        rolEnTurno = 'Asesor / Coasesor';
        accionPendiente = `Evaluar y dar conformidad al Informe Parcial ${pendienteAsesor.numero_informe} (${pendienteAsesor.plazo_dias} días)`;
      } else {
        const nextNum = !inf1 || inf1.conformidad_asesor !== 'APROBADO' ? 1 : !inf2 || inf2.conformidad_asesor !== 'APROBADO' ? 2 : 3;
        rolEnTurno = 'Tesista';
        accionPendiente = `Subir Informe Parcial ${nextNum} (${nextNum * 90} días)`;
      }
    }
  } else if (exp.etapa_actual === 5) {
    const sust = extra?.sust;
    if (!exp.vbo_asesor_informe_final?.emitido) {
      rolEnTurno = 'Asesor / Coasesor';
      accionPendiente = 'Revisar Informe Final de Tesis y emitir Visto Bueno (V°B°) con firma digital';
    } else if (!exp.informe_final_url) {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subir Informe Final de Tesis oficial con el V°B° y firma del Asesor';
    } else if (sust?.aptitud_jurado === 'NO_APTO' || exp.subactividad_etapa5 === 'SUBSANACION_INFORME_FINAL') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subsanar observaciones del Jurado Evaluador al Informe Final';
    } else if (sust?.aptitud_jurado !== 'APTO') {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Evaluar Informe Final de Tesis y dictaminar Declaración de Aptitud (Art. 42)';
    } else {
      const futSustDerivado5 =
        typeof window !== 'undefined' &&
        dbService
          .getTramitesMesaPartes()
          .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION' && t.estado_std === 'DERIVADO_A_UI');
      const futSustPresentado5 =
        typeof window !== 'undefined' &&
        dbService
          .getTramitesMesaPartes()
          .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION');
      if (futSustDerivado5 || (exp as any).fut_sustentacion_derivado_ui) {
        rolEnTurno = 'Unidad de Investigación';
        accionPendiente = 'Programar fecha, hora y lugar de sustentación y elevar Informe a Decanato';
      } else if (futSustPresentado5) {
        rolEnTurno = 'Mesa de Partes (STD)';
        accionPendiente = 'Validar F.U.T., Comprobante TUPA N° 401 y Constancia de Similitud y derivar a UI';
      } else {
        rolEnTurno = 'Tesista';
        accionPendiente = 'Presentar F.U.T. de Sustentación, Voucher TUPA N° 401 y Constancia de Similitud en Mesa de Partes (STD)';
      }
    }
  } else if (exp.etapa_actual === 6) {
    const sust = extra?.sust;
    const solSustEnviada =
      Boolean((sust as any)?.solicitud_sustentacion_enviada) ||
      exp.subactividad_etapa5 === 'RESOLUCION_PROGRAMACION_SUSTENTACION';
    const futSustDerivado =
      typeof window !== 'undefined' &&
      dbService
        .getTramitesMesaPartes()
        .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION' && t.estado_std === 'DERIVADO_A_UI');
    const futSustPresentado =
      typeof window !== 'undefined' &&
      dbService
        .getTramitesMesaPartes()
        .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION');

    if (!solSustEnviada) {
      if (futSustDerivado || (exp as any).fut_sustentacion_derivado_ui) {
        rolEnTurno = 'Unidad de Investigación';
        accionPendiente = 'Programar fecha, hora y lugar de sustentación y elevar Informe a Decanato';
      } else if (futSustPresentado) {
        rolEnTurno = 'Mesa de Partes (STD)';
        accionPendiente = 'Validar F.U.T., Comprobante TUPA N° 401 y Constancia de Similitud y derivar a UI';
      } else {
        rolEnTurno = 'Tesista';
        accionPendiente = 'Presentar F.U.T., Voucher TUPA N° 401 y Constancia de Similitud en Mesa de Partes (STD)';
      }
    } else if (!exp.resolucion_sustentacion_nro && !exp.resolucion_sustentacion_data?.numero_resolucion && !sust?.resolucion_sustentacion) {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Emitir Resolución Decanal de Autorización y Programación de Sustentación';
    } else if (!exp.resolucion_sustentacion_data?.recepcionada_ui) {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Recepcionar RD de Sustentación y notificar a Tesista, Asesor y Jurados';
    } else if (!exp.acta_sustentacion_data && !sust?.acta_sustentacion_data) {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Calificar acto de sustentación pública (3 jurados) y suscribir Acta';
    } else if (exp.observacion_post_sustentacion && !exp.observacion_post_sustentacion.subsanado) {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subsanar observaciones post-sustentación del Jurado (plazo máx. 15 días calendario)';
    } else if (!exp.hoja_conformidad_data?.firmada && !sust?.hoja_conformidad_firmada) {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Firmar Hoja de Conformidad y levantamiento de observaciones finales (3 jurados)';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Formalizar pase a Etapa 7: Repositorio Institucional';
    }
  } else if (exp.etapa_actual === 7) {
    const s7 = exp.subactividad_etapa7 || 'SOLICITUD_INCLUSION_REPOSITORIO';
    if (s7 === 'SOLICITUD_INCLUSION_REPOSITORIO' && !exp.solicitud_repositorio_data) {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Enviar Solicitud de Inclusión en Repositorio Institucional con ORCID y metadatos';
    } else if (s7 === 'DERIVADO_BIBLIOTECA' || (!exp.constancia_repositorio_data && !extra?.sust?.constancia_repositorio_url)) {
      rolEnTurno = s7 === 'SOLICITUD_INCLUSION_REPOSITORIO' ? 'Unidad de Investigación' : 'Biblioteca Central';
      accionPendiente =
        s7 === 'SOLICITUD_INCLUSION_REPOSITORIO'
          ? 'Derivar expediente a Biblioteca Central vía STD'
          : 'Catalogar tesis en ALICIA/RENATI y emitir Constancia de Repositorio';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Verificar 6 sellos de No Adeudo (Anexo 9) y emitir Constancia de Entrega Final';
    }
  }

  const esTurnoUsuario = Boolean(rolActual && (matchesRol(rolEnTurno, rolActual) || rolActual === 'SISTEMA'));
  const mensajeBanner = esTurnoUsuario
    ? `TU TURNO (${rolActual}): Completa y envía "${accionPendiente}".`
    : `EN ESPERA DE APROBACIÓN: Actualmente en bandeja de [${rolEnTurno}] — ${accionPendiente}.`;

  return {
    etapa: exp.etapa_actual,
    rolEnTurno,
    accionPendiente,
    esTurnoUsuario,
    concluido: false,
    mensajeBanner
  };
}

export function validarPermisoFinfo(
  accion: AccionFinfoGEDIPI,
  rolActual: RolUsuario | string,
  feria: FeriaFinfoLogistica
): ResultadoPermisoPrecondicion {
  const act = feria.actividad_actual_finfo || 0;
  switch (accion) {
    case 'FINFO_ELABORAR_PLAN': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      return hasRoleAllowed(rolActual, allowed) ? { permitido: true } : denyRole(rolActual, allowed, 'elaborar el Plan de Trabajo FINFO');
    }
    case 'FINFO_DERIVAR_DECANATO': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el Plan FINFO a Decanato y OPP');
      const estadoPlan = String(feria.plan_trabajo_estado || '');
      if ((estadoPlan === 'BORRADOR' || estadoPlan === 'PENDIENTE') && act < 1) {
        return denyLock('Debe elaborar y aprobar primero el Plan de Trabajo FINFO.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'FINFO_EVALUAR_OPP': {
      const allowed: RolUsuario[] = ['OPP', 'OPP / DGA / Logística'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la certificación presupuestal CEPLAN / POI');
      const estadoPlan = String(feria.plan_trabajo_estado || '');
      if (act < 2 && (estadoPlan === 'BORRADOR' || estadoPlan === 'PENDIENTE')) {
        return denyLock('El Plan FINFO debe ser derivado por la Unidad de Investigación antes de certificar presupuesto en OPP.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'FINFO_EMITIR_RD': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Aprobación FINFO');
      if (feria.presupuesto_ceplan_opp?.estado !== 'APROBADO') {
        return denyLock('Decanato requiere Certificación Presupuestal CEPLAN/POI aprobada por OPP.', 'OPP');
      }
      return { permitido: true };
    }
    case 'FINFO_NOTIFICAR_DGA': {
      const allowed: RolUsuario[] = ['Decanato', 'Mesa de Partes (STD)', 'Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'notificar la Resolución FINFO a la Unidad y DGA');
      if (!feria.resolucion_decanato) {
        return denyLock('Debe emitirse primero la Resolución Decanal de Aprobación FINFO.', 'Decanato');
      }
      return { permitido: true };
    }
    case 'FINFO_ELABORAR_TDR': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'elaborar los Términos de Referencia (TDR)');
      if (!feria.resolucion_decanato) {
        return denyLock('Requiere Resolución Decanal aprobando el Plan FINFO antes de elaborar TDR.', 'Decanato');
      }
      return { permitido: true };
    }
    case 'FINFO_REMITIR_DGA': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'remitir los TDR a Abastecimiento / DGA');
      if (!feria.requerimiento_tdr_poi?.codigo_tdr && act < 6) {
        return denyLock('Debe elaborar primero los Términos de Referencia (TDR) antes de remitir a DGA.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'FINFO_ORDEN_SERVICIO': {
      const allowed: RolUsuario[] = ['Oficina de Abastecimiento', 'DGA', 'OPP / DGA / Logística'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Orden de Servicio / Compra');
      if (feria.requerimiento_tdr_poi?.estado !== 'VALIDADO_DGA' && act < 7) {
        return denyLock('La Unidad de Investigación debe remitir formalmente los TDR a Abastecimiento / DGA.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'FINFO_CONFORMIDAD_UI': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Conformidad Técnica de bienes/servicios FINFO');
      if (!feria.orden_compra_servicio?.numero_orden && act < 8) {
        return denyLock('Requiere Orden de Compra/Servicio emitida por Abastecimiento antes de otorgar conformidad.', 'Oficina de Abastecimiento');
      }
      return { permitido: true };
    }
    case 'FINFO_SIAF_PAGO': {
      const allowed: RolUsuario[] = ['Contabilidad / Tesorería', 'DGA', 'OPP / DGA / Logística'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'procesar las fases presupuestales/financieras en el SIAF-SP');
      if (!feria.orden_compra_servicio?.numero_orden) {
        return denyLock('Requiere Orden de Servicio emitida para operar en el SIAF-SP.', 'Oficina de Abastecimiento');
      }
      return { permitido: true };
    }
    default:
      return { permitido: true };
  }
}

export function obtenerEstadoTurnoFinfo(feria: FeriaFinfoLogistica, rolActual?: RolUsuario | string): EstadoTurnoExpediente {
  const act = feria.actividad_actual_finfo || 0;
  if (feria.estado_pago_siaf === 'PAGADO' && act >= 10) {
    return {
      etapa: 10,
      rolEnTurno: 'Concluido',
      accionPendiente: 'Liquidación SIAF FINFO culminada al 100%',
      esTurnoUsuario: false,
      concluido: true,
      mensajeBanner: 'PROCESO 2 FINFO CONCLUIDO AL 100%: Devengado, Girado y Pagado en SIAF-SP completados.'
    };
  }
  let rolEnTurno = 'Unidad de Investigación';
  let accionPendiente = 'Elaborar Plan de Trabajo FINFO';
  const estadoPlan = String(feria.plan_trabajo_estado || '');
  if (act <= 1 && (estadoPlan === 'BORRADOR' || estadoPlan === 'PENDIENTE')) {
    rolEnTurno = 'Unidad de Investigación';
    accionPendiente = 'Elaborar y aprobar Plan de Trabajo FINFO (Paso 1)';
  } else if (act === 1) {
    rolEnTurno = 'Unidad de Investigación';
    accionPendiente = 'Derivar Plan FINFO a Decanato y OPP vía STD (Paso 2)';
  } else if (act === 2) {
    rolEnTurno = 'OPP';
    accionPendiente = 'Evaluar disponibilidad presupuestal CEPLAN / POI y emitir CCP (Paso 3)';
  } else if (act === 3) {
    rolEnTurno = 'Decanato';
    accionPendiente = 'Emitir Resolución Decanal de Aprobación FINFO (Paso 4)';
  } else if (act === 4) {
    rolEnTurno = 'Decanato';
    accionPendiente = 'Notificar Resolución FINFO a Unidad de Investigación y DGA (Paso 5)';
  } else if (act === 5) {
    rolEnTurno = 'Unidad de Investigación';
    accionPendiente = 'Formular Términos de Referencia (TDR) vinculados al POI (Paso 6)';
  } else if (act === 6) {
    rolEnTurno = 'Unidad de Investigación';
    accionPendiente = 'Remitir TDR formalmente a Abastecimiento / DGA (Paso 7)';
  } else if (act === 7) {
    rolEnTurno = 'Oficina de Abastecimiento';
    accionPendiente = 'Realizar estudio de mercado y emitir Orden de Compra/Servicio (Paso 8)';
  } else if (act === 8) {
    rolEnTurno = 'Unidad de Investigación';
    accionPendiente = 'Inspeccionar entrega y emitir Informe de Conformidad Técnica (Paso 9)';
  } else {
    rolEnTurno = 'Contabilidad / Tesorería';
    accionPendiente = 'Procesar fases SIAF (Compromiso, Devengado, Girado y Pagado) (Paso 10)';
  }
  const esTurnoUsuario = Boolean(rolActual && (matchesRol(rolEnTurno, rolActual) || rolActual === 'SISTEMA'));
  return {
    etapa: act,
    rolEnTurno,
    accionPendiente,
    esTurnoUsuario,
    concluido: false,
    mensajeBanner: esTurnoUsuario
      ? `TU TURNO (${rolActual}): Completa "${accionPendiente}".`
      : `EN ESPERA DE APROBACIÓN: Actualmente en bandeja de [${rolEnTurno}] — ${accionPendiente}.`
  };
}

class DBService {
  private listeners: (() => void)[] = [];
  private isHydratingFromPostgres = false;
  private isFlushingOutbox = false;

  constructor() {
    this.initDatabase();
    // Hidratación inicial asíncrona desde PostgreSQL (si el servidor está online)
    this.syncFromPostgres().catch(() => {});
    this.iniciarAutoReintentoOutbox();
  }

  private safeParse<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch (err) {
      console.warn(`[DBService] Datos corruptos detectados en localStorage para "${key}". Restaurando estado seguro por defecto.`, err);
      this.safeSetItem(key, fallback);
      return fallback;
    }
  }

  private safeSetItem(key: string, value: unknown): boolean {
    try {
      const prevRaw = localStorage.getItem(key);
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      localStorage.setItem(key, serialized);
      if (!this.isHydratingFromPostgres) {
        let parsed = value;
        if (typeof value === 'string') {
          try {
            parsed = JSON.parse(value);
          } catch {
            parsed = value;
          }
        }
        this.syncKeyToPostgres(key, parsed, prevRaw);
      }
      return true;
    } catch (err) {
      console.warn(`[DBService] Error al escribir en localStorage para "${key}" (posible QuotaExceededError).`, err);
      return false;
    }
  }

  private pendingAuthPromise: Promise<string | null> | null = null;

  public async authenticateSessionWithBackend(user?: Usuario, passwordInput?: string): Promise<string | null> {
    const targetUser = user || this.getCurrentUser();
    if (!targetUser?.email && !targetUser?.id) return null;
    if (this.pendingAuthPromise) return this.pendingAuthPromise;

    this.pendingAuthPromise = (async () => {
      const candidates = passwordInput
        ? [passwordInput]
        : Array.from(new Set([(targetUser as any).password_temporal, 'undc.2026', '123456'].filter(Boolean)));
      try {
        for (const pwd of candidates) {
          const res = await fetch(`${BACKEND_API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              identifier: targetUser.email || targetUser.id,
              password: pwd
            })
          });
          if (!res.ok) continue;
          const data = await res.json().catch(() => null);
          if (data?.token) {
            try {
              if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('gedipi_auth_token', data.token);
              if (typeof localStorage !== 'undefined') localStorage.setItem('gedipi_auth_token', data.token);
            } catch { /* ignore */ }
            return String(data.token);
          }
        }
        return null;
      } catch {
        return null;
      } finally {
        this.pendingAuthPromise = null;
      }
    })();

    return this.pendingAuthPromise;
  }

  public async ensureBackendAuthToken(): Promise<void> {
    const existing =
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('gedipi_auth_token') : null) ||
      (typeof localStorage !== 'undefined' ? localStorage.getItem('gedipi_auth_token') : null);
    if (existing) {
      if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem('gedipi_auth_token')) {
        try { sessionStorage.setItem('gedipi_auth_token', existing); } catch { /* ignore */ }
      }
      return;
    }
    await this.authenticateSessionWithBackend();
  }

  public getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    try {
      const token =
        (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('gedipi_auth_token') : null) ||
        (typeof localStorage !== 'undefined' ? localStorage.getItem('gedipi_auth_token') : null);
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const rawUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (rawUser) {
        const u = JSON.parse(rawUser);
        if (u?.id) headers['X-GEDIPI-User-Id'] = String(u.id);
        if (u?.rol) headers['X-GEDIPI-User-Role'] = String(u.rol);
      }
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
    return headers;
  }

  private getItemIdentifier(item: any): string | null {
    if (!item || typeof item !== 'object') return null;
    return item.id || item.expediente_id || item.stepId || item.paso_id || null;
  }

  private syncKeyToPostgres(key: string, data: unknown, prevRaw?: string | null) {
    const keyMap: Record<string, string> = {
      [STORAGE_KEYS.EXPEDIENTES]: 'expedientes',
      [STORAGE_KEYS.JURADOS]: 'jurados',
      [STORAGE_KEYS.INFORMES]: 'informes',
      [STORAGE_KEYS.SUSTENTACIONES]: 'sustentaciones',
      [STORAGE_KEYS.NOTIFICACIONES]: 'notificaciones',
      [STORAGE_KEYS.FERIAS]: 'ferias',
      [STORAGE_KEYS.SOLICITUDES_USUARIO]: 'solicitudes',
      [STORAGE_KEYS.USERS]: 'users',
      [STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS]: 'resoluciones',
      [STORAGE_KEYS.RADAR_PERTINENCIA]: 'radar',
      [STORAGE_KEYS.PROYECTOS_DOCENTES]: 'proyectosDocentes',
      [STORAGE_KEYS.TRAMITES_ESPECIALES]: 'tramitesEspeciales',
      [STORAGE_KEYS.GOBERNANZA_SIMILITUD]: 'gobernanzaSimilitud',
      [STORAGE_KEYS.DOCENTES]: 'docentes',
      [STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE]: 'documentosExpediente'
    };
    const collection = keyMap[key];
    if (!collection) return;

    // Detectar si cambió únicamente 1 registro para usar Sincronización Delta O(1) (PATCH /api/sync/:collection/:id)
    if (prevRaw) {
      try {
        const prevParsed = JSON.parse(prevRaw);
        if (Array.isArray(data) && Array.isArray(prevParsed)) {
          const prevMap = new Map<string, string>();
          for (const p of prevParsed) {
            const pid = this.getItemIdentifier(p);
            if (pid) prevMap.set(pid, JSON.stringify(p));
          }
          const changedItems: { id: string; item: any }[] = [];
          for (const curr of data) {
            const cid = this.getItemIdentifier(curr);
            if (!cid) continue;
            const currStr = JSON.stringify(curr);
            if (prevMap.get(cid) !== currStr) {
              changedItems.push({ id: cid, item: curr });
            }
          }
          if (changedItems.length === 1) {
            this.syncDeltaItemToPostgres(collection, changedItems[0].id, changedItems[0].item).catch(() => {});
            return;
          }
        } else if (
          collection === 'resoluciones' &&
          data &&
          typeof data === 'object' &&
          !Array.isArray(data) &&
          prevParsed &&
          typeof prevParsed === 'object'
        ) {
          const entries = Object.entries(data as Record<string, any>);
          const changedEntries = entries.filter(
            ([k, v]) => JSON.stringify((prevParsed as any)[k]) !== JSON.stringify(v)
          );
          if (changedEntries.length === 1) {
            const [stepId, record] = changedEntries[0];
            this.syncDeltaItemToPostgres('resoluciones', stepId, record).catch(() => {});
            return;
          }
        }
      } catch {
        // Si falla la comparación delta, usar sincronización por lote como respaldo
      }
    }

    this.syncCollectionToPostgres(collection, data).catch(() => {});
  }

  public getSyncOutbox(): SyncOutboxItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SYNC_OUTBOX);
      return raw ? (JSON.parse(raw) as SyncOutboxItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveSyncOutbox(items: SyncOutboxItem[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.SYNC_OUTBOX, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }

  private enqueueSyncOutbox(entry: Omit<SyncOutboxItem, 'id' | 'createdAt' | 'attempts'>) {
    const queue = this.getSyncOutbox();
    // Evitar duplicar exactamente el mismo item pendiente en la cola
    const idx = queue.findIndex(
      q => q.method === entry.method && q.endpoint === entry.endpoint
    );
    const nextItem: SyncOutboxItem = {
      ...entry,
      id: `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      attempts: idx >= 0 ? queue[idx].attempts + 1 : 1
    };
    if (idx >= 0) {
      queue[idx] = nextItem;
    } else {
      queue.push(nextItem);
    }
    this.saveSyncOutbox(queue);
  }

  public async flushSyncOutbox(): Promise<{ flushed: number; remaining: number }> {
    const queue = this.getSyncOutbox();
    if (queue.length === 0 || this.isFlushingOutbox) {
      return { flushed: 0, remaining: queue.length };
    }
    this.isFlushingOutbox = true;
    let flushed = 0;
    try {
      const healthRes = await fetch(`${BACKEND_API_URL}/health`);
      if (!healthRes.ok) {
        return { flushed: 0, remaining: queue.length };
      }

      const remaining: SyncOutboxItem[] = [];
      await this.ensureBackendAuthToken();
      for (const item of queue) {
        try {
          const res = await fetch(`${BACKEND_API_URL}${item.endpoint}`, {
            method: item.method,
            headers: this.getAuthHeaders(),
            body: JSON.stringify(item.payload)
          });
          if (res.ok) {
            flushed++;
          } else if (res.status >= 400 && res.status < 500) {
            // Descartar rechazos definitivos (400/401/403/404/409) para evitar bucles infinitos de reintento
          } else {
            remaining.push({ ...item, attempts: item.attempts + 1 });
          }
        } catch {
          remaining.push({ ...item, attempts: item.attempts + 1 });
        }
      }
      this.saveSyncOutbox(remaining);
      if (flushed > 0 && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('gedipi:toast', {
            detail: {
              title: 'Outbox Offline Sincronizado',
              message: `Se reintentaron y guardaron ${flushed} cambios pendientes en ingenia_undc.`,
              variant: 'sync'
            }
          })
        );
      }
      return { flushed, remaining: remaining.length };
    } catch {
      return { flushed: 0, remaining: queue.length };
    } finally {
      this.isFlushingOutbox = false;
    }
  }

  private iniciarAutoReintentoOutbox() {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => {
      this.flushSyncOutbox().catch(() => {});
    });
    setTimeout(() => {
      this.flushSyncOutbox().catch(() => {});
    }, 3000);
    setInterval(() => {
      if (this.getSyncOutbox().length > 0) {
        this.flushSyncOutbox().catch(() => {});
      }
    }, 15000);
  }

  public async syncDeltaItemToPostgres(collection: string, id: string, item: unknown): Promise<void> {
    const endpoint = `/sync/${collection}/${encodeURIComponent(id)}`;
    const currentUser = this.getCurrentUser();
    const payload = {
      item,
      usuarioId: currentUser?.id || 'sistema',
      rol: currentUser?.rol || 'SISTEMA'
    };
    try {
      await this.ensureBackendAuthToken();
      const res = await fetch(`${BACKEND_API_URL}${endpoint}`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gedipi:toast', {
              detail: {
                title: 'Cambios guardados',
                message: 'La información del expediente se actualizó correctamente.',
                variant: 'sync'
              }
            })
          );
        }
      } else if (res.status === 403 || res.status === 401) {
        const errBody = await res.json().catch(() => null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gedipi:toast', {
              detail: {
                title: 'Acción no disponible',
                message: errBody?.error || 'La acción no corresponde al rol o turno actual.',
                variant: 'warning'
              }
            })
          );
        }
      } else if (res.status >= 500) {
        this.enqueueSyncOutbox({ method: 'PATCH', endpoint, collection, recordId: id, payload });
      }
    } catch {
      this.enqueueSyncOutbox({ method: 'PATCH', endpoint, collection, recordId: id, payload });
    }
  }

  private async syncCollectionToPostgres(collection: string, data: unknown): Promise<void> {
    const endpoint = `/sync/${collection}`;
    const currentUser = this.getCurrentUser();
    const payload = {
      data,
      usuarioId: currentUser?.id || 'sistema',
      rol: currentUser?.rol || 'SISTEMA'
    };
    try {
      await this.ensureBackendAuthToken();
      const res = await fetch(`${BACKEND_API_URL}${endpoint}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gedipi:toast', {
              detail: {
                title: 'Cambios guardados',
                message: 'Los registros se actualizaron correctamente.',
                variant: 'sync'
              }
            })
          );
        }
      } else if (res.status === 403 || res.status === 401) {
        const errBody = await res.json().catch(() => null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('gedipi:toast', {
              detail: {
                title: 'Acción no disponible',
                message: errBody?.error || 'La acción no corresponde al rol o turno actual.',
                variant: 'warning'
              }
            })
          );
        }
      } else if (res.status >= 500) {
        this.enqueueSyncOutbox({ method: 'POST', endpoint, collection, payload });
      }
    } catch {
      // Backend offline / corte temporal de red: encolar en gedipi_sync_outbox
      this.enqueueSyncOutbox({ method: 'POST', endpoint, collection, payload });
    }
  }

  private readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF seleccionado.'));
      reader.readAsDataURL(file);
    });
  }

  private async computeFileSha256Hex(file: File): Promise<string> {
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof file.arrayBuffer === 'function') {
        const buf = await file.arrayBuffer();
        const digest = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
      }
    } catch {
      // Fallback determinista si WebCrypto no está disponible (ej. contexto HTTP no seguro)
    }
    const seed = `${file.name}-${file.size}-${file.lastModified}`;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `localsha256${(h >>> 0).toString(16).padStart(8, '0')}${file.size.toString(16)}`;
  }

  public async subirArchivoRealServidor(params: {
    file?: File;
    filename: string;
    contentBase64?: string;
    expedienteId?: string;
    categoria?: string;
    skipExpedienteUpdate?: boolean;
  }): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    originalName?: string;
    sizeBytes?: number;
    hashSha256?: string;
    storedInBackend?: boolean;
    warning?: string;
    error?: string;
  }> {
    const MAX_PDF_BYTES = 25 * 1024 * 1024;
    const targetName = (params.filename || params.file?.name || '').trim();
    if (!targetName) {
      return { ok: false, url: '', filename: '', error: 'Debe seleccionar un archivo PDF válido.' };
    }

    if (params.file) {
      const isPdfExt = params.file.name.toLowerCase().endsWith('.pdf') || targetName.toLowerCase().endsWith('.pdf');
      const isPdfMime =
        !params.file.type ||
        params.file.type === 'application/pdf' ||
        params.file.type === 'application/x-pdf';
      if (!isPdfExt || !isPdfMime) {
        return {
          ok: false,
          url: '',
          filename: targetName,
          error: 'Formato inválido: solo se permiten archivos en formato PDF (.pdf / application/pdf).'
        };
      }
      if (params.file.size <= 0) {
        return {
          ok: false,
          url: '',
          filename: targetName,
          error: 'El archivo PDF seleccionado está vacío (0 bytes).'
        };
      }
      if (params.file.size > MAX_PDF_BYTES) {
        return {
          ok: false,
          url: '',
          filename: targetName,
          error: `El archivo excede el tamaño máximo permitido de 25 MB (${(params.file.size / (1024 * 1024)).toFixed(2)} MB).`
        };
      }
    }

    if (!params.file && !params.contentBase64) {
      return {
        ok: false,
        url: '',
        filename: targetName,
        error: 'Debe seleccionar un archivo PDF real antes de confirmar la subida.'
      };
    }

    await this.ensureBackendAuthToken();
    const authHeaders = this.getAuthHeaders();

    try {
      let response: Response;
      if (params.file && typeof FormData !== 'undefined') {
        const formData = new FormData();
        formData.append('file', params.file, targetName);
        formData.append('filename', targetName);
        if (params.expedienteId) formData.append('expedienteId', params.expedienteId);
        if (params.categoria) formData.append('categoria', params.categoria);

        const multipartHeaders: Record<string, string> = {};
        if (authHeaders['Authorization']) multipartHeaders['Authorization'] = authHeaders['Authorization'];
        if (authHeaders['X-GEDIPI-User-Id']) multipartHeaders['X-GEDIPI-User-Id'] = authHeaders['X-GEDIPI-User-Id'];
        if (authHeaders['X-GEDIPI-User-Role']) multipartHeaders['X-GEDIPI-User-Role'] = authHeaders['X-GEDIPI-User-Role'];

        response = await fetch(`${BACKEND_API_URL}/files/upload`, {
          method: 'POST',
          headers: multipartHeaders,
          body: formData
        });
      } else {
        response = await fetch(`${BACKEND_API_URL}/files/upload`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            filename: targetName,
            contentBase64: params.contentBase64,
            expedienteId: params.expedienteId,
            categoria: params.categoria
          })
        });
      }

      const resData = await response.json().catch(() => null);

      if (response.ok && resData?.ok && resData?.url) {
        if (!params.skipExpedienteUpdate && params.expedienteId) {
          const exp = this.getExpedienteById(params.expedienteId);
          if (exp) {
            exp.archivos_reales_subidos = [
              ...(exp.archivos_reales_subidos || []),
              {
                nombre: targetName,
                url: resData.url,
                categoria: params.categoria || 'PROYECTO_PDF',
                fecha: new Date().toISOString(),
                hashSha256: resData.hashSha256,
                sizeBytes: resData.size,
                mimeType: resData.mimeType || 'application/pdf',
                origen: 'BACKEND'
              }
            ];
            this.updateExpediente(exp);
          }
        }
        return {
          ok: true,
          url: resData.url,
          filename: resData.filename || targetName,
          originalName: resData.originalName || targetName,
          sizeBytes: resData.size ?? params.file?.size,
          hashSha256: resData.hashSha256,
          storedInBackend: true
        };
      }

      // Error de validación o autorización devuelto por el backend (4xx): NO ocultar ni simular éxito
      if (response.status >= 400 && response.status < 500) {
        return {
          ok: false,
          url: '',
          filename: targetName,
          error: resData?.error || `El servidor rechazó el archivo (HTTP ${response.status}).`
        };
      }
    } catch {
      // Backend offline / error de red: activar respaldo resiliente local + outbox
    }

    // Modo resiliente offline: generar URL descargable real y encolar subida física si es viable
    let fallbackUrl = `/uploads/${encodeURIComponent(targetName)}`;
    let fallbackHash: string | undefined;
    let sizeBytes = params.file?.size;

    if (params.file) {
      fallbackHash = await this.computeFileSha256Hex(params.file);
      if (params.file.size <= 1.5 * 1024 * 1024) {
        try {
          const dataUrl = await this.readFileAsDataUrl(params.file);
          fallbackUrl = dataUrl;
          this.enqueueSyncOutbox({
            method: 'POST',
            endpoint: '/files/upload',
            collection: 'archivos',
            recordId: params.expedienteId || targetName,
            payload: {
              filename: targetName,
              contentBase64: dataUrl,
              expedienteId: params.expedienteId,
              categoria: params.categoria || 'PROYECTO_PDF',
              mimeType: params.file.type || 'application/pdf'
            }
          });
        } catch {
          fallbackUrl = URL.createObjectURL(params.file);
        }
      } else {
        fallbackUrl = URL.createObjectURL(params.file);
      }
    } else if (params.contentBase64) {
      fallbackUrl = params.contentBase64.startsWith('data:')
        ? params.contentBase64
        : `data:application/pdf;base64,${params.contentBase64}`;
    }

    if (!params.skipExpedienteUpdate && params.expedienteId) {
      const exp = this.getExpedienteById(params.expedienteId);
      if (exp) {
        exp.archivos_reales_subidos = [
          ...(exp.archivos_reales_subidos || []),
          {
            nombre: targetName,
            url: fallbackUrl,
            categoria: params.categoria || 'PROYECTO_PDF',
            fecha: new Date().toISOString(),
            hashSha256: fallbackHash,
            sizeBytes,
            mimeType: 'application/pdf',
            origen: 'LOCAL_OFFLINE'
          }
        ];
        this.updateExpediente(exp);
      }
    }

    return {
      ok: true,
      url: fallbackUrl,
      filename: targetName,
      originalName: params.file?.name || targetName,
      sizeBytes,
      hashSha256: fallbackHash,
      storedInBackend: false,
      warning:
        'Servidor Backend (puerto 4000) temporalmente inaccesible. Archivo guardado en modo resiliente local y sincronización encolada en gedipi_sync_outbox.'
    };
  }

  /**
   * Genera un PDF binario real (Resoluciones Decanales) en el servidor o un PDF mínimo válido en modo offline.
   */
  public async generarPdfResolucionBackend(params: Record<string, any>): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    hashSha256?: string;
    sizeBytes?: number;
    error?: string;
  }> {
    await this.ensureBackendAuthToken();
    const nro = String(params.numero_resolucion || params.codigoResolucion || 'RD-2026-UNDC').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `RD_${nro}.pdf`;
    try {
      const res = await fetch(`${BACKEND_API_URL}/resoluciones/generar-pdf`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.url) {
        return {
          ok: true,
          url: data.url,
          filename: data.filename || filename,
          hashSha256: data.hashSha256,
          sizeBytes: data.size
        };
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, url: '', filename, error: data?.error || `Error HTTP ${res.status}` };
      }
    } catch {
      // Backend offline fallback below
    }
    return { ok: false, url: '', filename, error: 'Servidor Backend no disponible para generar el PDF binario oficial de Resolución.' };
  }

  public async generarPdfFutAsesorBackend(params: Record<string, any>): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    hashSha256?: string;
    sizeBytes?: number;
    error?: string;
  }> {
    await this.ensureBackendAuthToken();
    const cod = String(
      params.codigoProyecto || params.codigo_proyecto_institucional || params.expedienteId || 'UNDC-2026'
    ).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `FUT_Designacion_Asesor_${cod}.pdf`;
    try {
      const res = await fetch(`${BACKEND_API_URL}/fut-asesor/generar-pdf`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.url) {
        return {
          ok: true,
          url: data.url,
          filename: data.filename || filename,
          hashSha256: data.hashSha256,
          sizeBytes: data.size
        };
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, url: '', filename, error: data?.error || `Error HTTP ${res.status}` };
      }
    } catch {
      // Offline fallback below
    }
    return { ok: false, url: '', filename, error: 'Servidor Backend no disponible para generar el FUT de Designación de Asesor.' };
  }

  public async generarPdfFutBackend(params: Record<string, any>): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    hashSha256?: string;
    sizeBytes?: number;
    error?: string;
  }> {
    await this.ensureBackendAuthToken();
    const std = String(params.codigoStd || params.codigo_std || 'STD-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `FUT_Jurado_${std}.pdf`;
    try {
      const res = await fetch(`${BACKEND_API_URL}/fut/generar-pdf`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.url) {
        return {
          ok: true,
          url: data.url,
          filename: data.filename || filename,
          hashSha256: data.hashSha256,
          sizeBytes: data.size
        };
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, url: '', filename, error: data?.error || `Error HTTP ${res.status}` };
      }
    } catch {
      // Offline fallback below
    }
    return { ok: false, url: '', filename, error: 'Servidor Backend no disponible para generar el FUT en PDF.' };
  }

  public async generarPdfFormatoF1Backend(params: Record<string, any>): Promise<{
    ok: boolean;
    url: string;
    filename: string;
    hashSha256?: string;
    sizeBytes?: number;
    error?: string;
  }> {
    await this.ensureBackendAuthToken();
    const std = String(params.codigoStd || params.codigo_std || 'STD-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Formato_F1_${std}.pdf`;
    try {
      const res = await fetch(`${BACKEND_API_URL}/formato-f1/generar-pdf`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(params)
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.url) {
        return {
          ok: true,
          url: data.url,
          filename: data.filename || filename,
          hashSha256: data.hashSha256,
          sizeBytes: data.size
        };
      }
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, url: '', filename, error: data?.error || `Error HTTP ${res.status}` };
      }
    } catch {
      // Offline fallback below
    }
    return { ok: false, url: '', filename, error: 'Servidor Backend no disponible para generar el Formato F1 en PDF.' };
  }

  public async verificarConexionBaseDatos(): Promise<any> {
    try {
      const response = await fetch(`${BACKEND_API_URL}/health/db`);
      return await response.json();
    } catch (err: any) {
      return {
        ok: false,
        databaseName: 'ingenia_undc',
        error: err?.message || 'Servidor Backend offline'
      };
    }
  }

  public async syncFromPostgres(): Promise<boolean> {
    try {
      const response = await fetch(`${BACKEND_API_URL}/state`);
      if (!response.ok) return false;
      const raw = await response.json();
      if (!raw) return false;
      const state = raw.data || raw;

      this.isHydratingFromPostgres = true;
      let changed = false;

      if (Array.isArray(state.users) && state.users.length > 0) {
        this.safeSetItem(STORAGE_KEYS.USERS, JSON.stringify(state.users));
        const cur = this.safeParse<Usuario | null>(STORAGE_KEYS.CURRENT_USER, null);
        if (!cur || !state.users.some((u: Usuario) => u.id === cur.id)) {
          const sameRole = cur ? state.users.find((u: Usuario) => u.rol === cur.rol) : null;
          this.safeSetItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(sameRole || state.users[0]));
        }
        changed = true;
      }
      if (Array.isArray(state.expedientes)) {
        this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(state.expedientes));
        changed = true;
      }
      if (Array.isArray(state.jurados)) {
        this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(state.jurados));
        changed = true;
      }
      if (Array.isArray(state.informes)) {
        this.safeSetItem(STORAGE_KEYS.INFORMES, JSON.stringify(state.informes));
        changed = true;
      }
      if (Array.isArray(state.sustentaciones)) {
        this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(state.sustentaciones));
        changed = true;
      }
      if (Array.isArray(state.notificaciones)) {
        this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(state.notificaciones));
        changed = true;
      }
      if (Array.isArray(state.ferias)) {
        this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(state.ferias));
        changed = true;
      }
      if (Array.isArray(state.solicitudes)) {
        this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(state.solicitudes));
        changed = true;
      }
      if (state.resoluciones && typeof state.resoluciones === 'object') {
        this.safeSetItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, JSON.stringify(state.resoluciones));
        changed = true;
      }
      if (Array.isArray(state.radar)) {
        this.safeSetItem(STORAGE_KEYS.RADAR_PERTINENCIA, JSON.stringify(state.radar));
        changed = true;
      }
      if (Array.isArray(state.proyectosDocentes)) {
        this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, JSON.stringify(state.proyectosDocentes));
        changed = true;
      }
      if (Array.isArray(state.tramitesEspeciales)) {
        this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, JSON.stringify(state.tramitesEspeciales));
        changed = true;
      }
      if (Array.isArray(state.gobernanzaSimilitud)) {
        this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, JSON.stringify(state.gobernanzaSimilitud));
        changed = true;
      }
      if (Array.isArray(state.docentes) && state.docentes.length > 0) {
        this.safeSetItem(STORAGE_KEYS.DOCENTES, JSON.stringify(state.docentes));
        changed = true;
      }
      if (Array.isArray(state.documentosExpediente)) {
        this.safeSetItem(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE, JSON.stringify(state.documentosExpediente));
        changed = true;
      }
      if (Array.isArray(state.tramitesMesaPartes)) {
        this.safeSetItem(STORAGE_KEYS.TRAMITES_MESA_PARTES, JSON.stringify(state.tramitesMesaPartes));
        changed = true;
      }

      this.isHydratingFromPostgres = false;
      if (changed) {
        this.notify();
      }
      return true;
    } catch {
      this.isHydratingFromPostgres = false;
      return false;
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(cb => cb());
  }

  public initDatabase(forceReset = false) {
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.USERS)) {
      this.safeSetItem(STORAGE_KEYS.USERS, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.EXPEDIENTES)) {
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.JURADOS)) {
      this.safeSetItem(STORAGE_KEYS.JURADOS, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.INFORMES)) {
      this.safeSetItem(STORAGE_KEYS.INFORMES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SUSTENTACIONES)) {
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.NOTIFICACIONES)) {
      this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.FERIAS)) {
      this.safeSetItem(STORAGE_KEYS.FERIAS, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SOLICITUDES_USUARIO)) {
      this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.RADAR_PERTINENCIA)) {
      this.safeSetItem(STORAGE_KEYS.RADAR_PERTINENCIA, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.PROYECTOS_DOCENTES)) {
      this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.TRAMITES_ESPECIALES)) {
      this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD)) {
      this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, []);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.DOCENTES)) {
      this.safeSetItem(STORAGE_KEYS.DOCENTES, []);
    }
    if (forceReset) {
      localStorage.removeItem(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE);
      localStorage.removeItem(STORAGE_KEYS.TRAMITES_MESA_PARTES);
      localStorage.removeItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS);
    }
    this.notify();
  }

  public resetToInitialData() {
    this.initDatabase(true);
    this.ensureBackendAuthToken()
      .then(() =>
        fetch(`${BACKEND_API_URL}/reset`, {
          method: 'POST',
          headers: this.getAuthHeaders()
        })
      )
      .catch(() => {});
  }

  // --- Resoluciones Decanales Firmadas (Decanato) ---
  public getResolucionesFirmadasDecanato(): Record<string, ResolucionFirmadaRegistro> {
    return this.safeParse<Record<string, ResolucionFirmadaRegistro>>(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, {});
  }

  public getResolucionFirmadaPorExpediente(expedienteId: string | undefined, stepId: string): ResolucionFirmadaRegistro | undefined {
    const all = this.getResolucionesFirmadasDecanato();
    if (expedienteId && all[`${expedienteId}__${stepId}`]) {
      return all[`${expedienteId}__${stepId}`];
    }
    const matching = Object.values(all).find(
      r => r.stepId === stepId && (!expedienteId || r.expedienteId === expedienteId)
    );
    if (matching) return matching;
    const legacy = all[stepId];
    if (legacy && (!expedienteId || !legacy.expedienteId || legacy.expedienteId === expedienteId)) {
      return legacy;
    }
    return undefined;
  }

  public guardarResolucionFirmadaDecanato(registro: ResolucionFirmadaRegistro) {
    const actuales = this.getResolucionesFirmadasDecanato();
    const { pinUtilizado: _omitPin, ...registroSeguro } = registro;
    const resKey =
      registroSeguro.id ||
      (registroSeguro.expedienteId
        ? `${registroSeguro.expedienteId}__${registroSeguro.stepId}`
        : registroSeguro.stepId);
    actuales[resKey] = { ...registroSeguro, id: resKey };
    this.safeSetItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, actuales);
    this.notify();
  }

  public getContadorTotalDocumentos(): number {
    const firmadas = Object.keys(this.getResolucionesFirmadasDecanato()).length;
    return 18 + firmadas;
  }

  // --- Users & Current Auth ---
  public getUsers(): Usuario[] {
    return this.safeParse<Usuario[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  }

  // --- Catálogo Vivo de Docentes UNDC & Identidad Canónica (P1) ---
  public getCatalogoDocentes(): DocenteInvestigador[] {
    const stored = this.safeParse<DocenteInvestigador[]>(STORAGE_KEYS.DOCENTES, CATALOGO_DOCENTES_UNDC);
    const mergedMap = new Map<string, DocenteInvestigador>();
    for (const base of CATALOGO_DOCENTES_UNDC) {
      mergedMap.set(base.id, { ...base });
    }
    for (const item of stored) {
      if (!item?.id) continue;
      const base = mergedMap.get(item.id);
      mergedMap.set(item.id, {
        ...(base || ({} as DocenteInvestigador)),
        ...item,
        lineas_especialidad:
          Array.isArray(item.lineas_especialidad) && item.lineas_especialidad.length > 0
            ? item.lineas_especialidad
            : base?.lineas_especialidad || (item.especialidad ? [item.especialidad] : []),
        renacyt: Boolean(item.renacyt ?? item.es_renacyt ?? base?.renacyt),
        renacyt_codigo: item.renacyt_codigo || item.codigo_renacyt || base?.renacyt_codigo,
        orcid: item.orcid || base?.orcid,
        usuario_id: item.usuario_id || base?.usuario_id,
        disponible: item.disponible !== undefined ? Boolean(item.disponible) : base?.disponible !== false,
        motivo_indisponibilidad: item.motivo_indisponibilidad ?? base?.motivo_indisponibilidad,
        tope_asesorias: Number(item.tope_asesorias ?? base?.tope_asesorias ?? 3),
        tope_jurados: Number(item.tope_jurados ?? base?.tope_jurados ?? 5)
      });
    }

    const expedientesActivos = this.getExpedientes().filter(e => e.estado_expediente !== 'CONCLUIDO');
    const juradosList = this.getJurados();
    const activeExpIds = new Set(expedientesActivos.map(e => e.id));

    return Array.from(mergedMap.values()).map(doc => {
      const normDoc = normalizePersonName(doc.nombre);
      const asesoriasActivas = expedientesActivos.filter(e => {
        if (e.asesor_id === doc.id || (doc.usuario_id && e.asesor_id === doc.usuario_id)) return true;
        return Boolean(normDoc && normalizePersonName(e.asesor_nombre) === normDoc);
      }).length;

      const juradosActivos = juradosList.filter(j => {
        if (!activeExpIds.has(j.expediente_id)) return false;
        const ids = [j.presidente_id, j.secretario_id, j.vocal_id, j.vocal_2_id, j.vocal_3_id].filter(Boolean);
        if (ids.includes(doc.id) || (doc.usuario_id && ids.includes(doc.usuario_id))) return true;
        const names = [j.presidente_nombre, j.secretario_nombre, j.vocal_nombre, j.vocal_2_nombre, j.vocal_3_nombre]
          .map(normalizePersonName)
          .filter(Boolean);
        return Boolean(normDoc && names.includes(normDoc));
      }).length;

      const topeJurados = doc.tope_jurados ?? 5;
      const topeAsesorias = doc.tope_asesorias ?? 3;
      return {
        ...doc,
        asesorias_activas: asesoriasActivas,
        jurados_activos: juradosActivos,
        tope_asesorias: topeAsesorias,
        tope_jurados: topeJurados,
        motivo_indisponibilidad:
          doc.disponible === false
            ? doc.motivo_indisponibilidad || 'No disponible en periodo académico vigente'
            : juradosActivos >= topeJurados
            ? `Tope máximo de ${topeJurados} jurados activos alcanzado`
            : undefined
      };
    });
  }

  public actualizarDisponibilidadDocente(
    docenteId: string,
    disponible: boolean,
    motivoIndisponibilidad?: string
  ): DocenteInvestigador | null {
    const catalogo = this.getCatalogoDocentes();
    const target = catalogo.find(d => d.id === docenteId || d.usuario_id === docenteId);
    if (!target) return null;
    target.disponible = disponible;
    target.motivo_indisponibilidad = disponible
      ? undefined
      : motivoIndisponibilidad || 'Licencia o carga académica no disponible';
    this.safeSetItem(STORAGE_KEYS.DOCENTES, catalogo);
    this.notify();
    return target;
  }

  public resolverIdentidadDocente(
    idOrUser?: string | Usuario,
    nombreFallback?: string
  ): {
    docente?: DocenteInvestigador;
    usuario?: Usuario;
    canonicalUserId?: string;
    canonicalDocId?: string;
    normNombre: string;
  } {
    const catalogo = this.getCatalogoDocentes();
    const users = this.getUsers();
    const rawId = typeof idOrUser === 'string' ? idOrUser : idOrUser?.id;
    const rawEmail = typeof idOrUser === 'object' ? idOrUser?.email?.toLowerCase().trim() : undefined;
    const rawDni = typeof idOrUser === 'object' ? idOrUser?.dni : undefined;
    const rawNombre = typeof idOrUser === 'object' ? idOrUser?.nombre : nombreFallback;
    const norm = normalizePersonName(rawNombre);

    const docente = catalogo.find(
      d =>
        (rawId && (d.id === rawId || d.usuario_id === rawId)) ||
        (rawDni && d.dni === rawDni) ||
        (rawEmail && d.email.toLowerCase().trim() === rawEmail) ||
        (norm && normalizePersonName(d.nombre) === norm)
    );

    const usuario = users.find(
      u =>
        (rawId && u.id === rawId) ||
        (docente?.usuario_id && u.id === docente.usuario_id) ||
        (rawDni && u.dni === rawDni) ||
        (docente?.dni && u.dni === docente.dni) ||
        (rawEmail && u.email.toLowerCase().trim() === rawEmail) ||
        (docente?.email && u.email.toLowerCase().trim() === docente.email.toLowerCase().trim()) ||
        (norm && normalizePersonName(u.nombre) === norm)
    );

    return {
      docente,
      usuario,
      canonicalUserId: usuario?.id || docente?.usuario_id || (rawId?.startsWith('user-') ? rawId : undefined),
      canonicalDocId: docente?.id || (rawId?.startsWith('doc-') ? rawId : undefined),
      normNombre: norm || normalizePersonName(docente?.nombre || usuario?.nombre)
    };
  }

  public esAsesorDelExpediente(user: Usuario, exp: ExpedienteTitulacion): boolean {
    if (!user || !exp) return false;
    const expAny = exp as any;
    // Un docente solo propuesto por el tesista (aún no autorizado por Unidad de Investigación ni con RD)
    // no figura todavía como asesor oficial del proyecto.
    if (
      expAny.estado_asesor === 'PROPUESTO_TESISTA' &&
      !expAny.asesor_autorizado_ui &&
      !expAny.asesor_asignado_ui &&
      !exp.resolucion_asesor_nro
    ) {
      return false;
    }
    const ident = this.resolverIdentidadDocente(user);
    const candidateIds = [user.id, ident.canonicalUserId, ident.canonicalDocId].filter(Boolean) as string[];
    if (exp.asesor_id && candidateIds.includes(exp.asesor_id)) return true;
    if (exp.coasesor_id && candidateIds.includes(exp.coasesor_id)) return true;
    if (ident.normNombre) {
      if (normalizePersonName(exp.asesor_nombre) === ident.normNombre) return true;
      if (exp.coasesor_nombre && normalizePersonName(exp.coasesor_nombre) === ident.normNombre) return true;
    }
    return false;
  }

  public obtenerCargoJuradoUsuario(
    user: Usuario,
    exp: ExpedienteTitulacion,
    jur?: JuradosAsignados
  ): 'Presidente' | 'Secretario' | 'Vocal' | 'Accesitario' | null {
    if (!user || !exp) return null;
    const j = jur || this.getJuradoByExpedienteId(exp.id);
    const ac = exp.acta_comite_data;
    const ident = this.resolverIdentidadDocente(user);
    const candidateIds = [user.id, ident.canonicalUserId, ident.canonicalDocId].filter(Boolean) as string[];

    const matchesSlot = (slotId?: string, slotNombre?: string) => {
      if (slotId && candidateIds.includes(slotId)) return true;
      if (ident.normNombre && slotNombre && normalizePersonName(slotNombre) === ident.normNombre) return true;
      return false;
    };

    if (matchesSlot(j?.presidente_id || ac?.presidente?.id, j?.presidente_nombre || ac?.presidente?.nombre)) {
      return 'Presidente';
    }
    if (matchesSlot(j?.secretario_id || ac?.secretario?.id, j?.secretario_nombre || ac?.secretario?.nombre)) {
      return 'Secretario';
    }
    if (
      matchesSlot(j?.vocal_id || ac?.vocal?.id, j?.vocal_nombre || ac?.vocal?.nombre) ||
      matchesSlot(j?.vocal_2_id, j?.vocal_2_nombre) ||
      matchesSlot(j?.vocal_3_id, j?.vocal_3_nombre)
    ) {
      return 'Vocal';
    }
    if (
      matchesSlot(j?.accesitario_1_id || ac?.accesitario?.id, j?.accesitario_1_nombre || ac?.accesitario?.nombre) ||
      matchesSlot(j?.accesitario_2_id, j?.accesitario_2_nombre)
    ) {
      return 'Accesitario';
    }
    return null;
  }

  // --- Documentos y Checklist de Requisitos Etapa 1 (Tabla documentos_expediente) ---
  public getDocumentosExpedienteAll(): DocumentoExpediente[] {
    return this.safeParse<DocumentoExpediente[]>(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE, []);
  }

  public getTramitesMesaPartes(): import('../types').TramiteMesaPartesItem[] {
    return this.safeParse<import('../types').TramiteMesaPartesItem[]>(STORAGE_KEYS.TRAMITES_MESA_PARTES, []);
  }

  public getTramitesMesaPartesPorExpediente(expedienteId: string): import('../types').TramiteMesaPartesItem[] {
    if (!expedienteId) return [];
    return this.getTramitesMesaPartes().filter(
      t => t.expediente_id === expedienteId || t.codigo_proyecto === expedienteId
    );
  }

  public getDocumentosPorExpediente(expedienteId: string): DocumentoExpediente[] {
    if (!expedienteId) return [];
    const exp = this.getExpedienteById(expedienteId);
    const all = this.getDocumentosExpedienteAll().filter(d => d.expediente_id === expedienteId);
    if (all.length > 0) return all;
    if (exp?.documentos_requisitos && exp.documentos_requisitos.length > 0) {
      return exp.documentos_requisitos;
    }
    return [];
  }

  public ensureChecklistEtapa1(expedienteId: string): DocumentoExpediente[] {
    const exp = this.getExpedienteById(expedienteId);
    const all = this.getDocumentosExpedienteAll();
    const existing = all.filter(d => d.expediente_id === expedienteId);
    const aplicables = REQUISITOS_OBLIGATORIOS_ETAPA1.filter(
      r => r.obligatorioBase || (r.soloAsesorExterno && exp?.es_asesor_externo)
    );

    let mutated = false;
    for (const req of aplicables) {
      const found = existing.find(d => d.tipo_documento === req.tipo);
      if (!found) {
        const newDoc: DocumentoExpediente = {
          id: `doc-req-${expedienteId}-${req.tipo.toLowerCase()}`,
          expediente_id: expedienteId,
          tipo_documento: req.tipo,
          titulo_requisito: req.titulo,
          obligatorio: true,
          estado_verificacion: 'PENDIENTE_CARGA'
        };
        all.push(newDoc);
        existing.push(newDoc);
        mutated = true;
      }
    }

    if (mutated) {
      this.safeSetItem(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE, all);
    }
    return existing;
  }

  public registrarDocumentoRequisitoEtapa1(params: {
    expedienteId: string;
    tipoDocumento: TipoDocumentoRequisitoEtapa1;
    nombreArchivo: string;
    archivoUrl: string;
    hashSha256?: string;
    tamanoBytes?: number;
  }): DocumentoExpediente {
    if (!params.archivoUrl) {
      throw new Error('Debe adjuntar o generar un archivo PDF real antes de registrar el requisito.');
    }
    const all = this.getDocumentosExpedienteAll();
    const def = REQUISITOS_OBLIGATORIOS_ETAPA1.find(r => r.tipo === params.tipoDocumento);
    const id = `doc-req-${params.expedienteId}-${params.tipoDocumento.toLowerCase()}`;
    const idx = all.findIndex(
      d => d.id === id || (d.expediente_id === params.expedienteId && d.tipo_documento === params.tipoDocumento)
    );

    const record: DocumentoExpediente = {
      ...(idx >= 0 ? all[idx] : {}),
      id: idx >= 0 ? all[idx].id : id,
      expediente_id: params.expedienteId,
      tipo_documento: params.tipoDocumento,
      titulo_requisito: def?.titulo || params.tipoDocumento,
      nombre_archivo: params.nombreArchivo,
      archivo_url: params.archivoUrl,
      hash_sha256: params.hashSha256,
      tamano_bytes: params.tamanoBytes,
      obligatorio: true,
      estado_verificacion: 'PRESENTADO',
      observacion: undefined,
      fecha_carga: new Date().toISOString()
    };

    if (idx >= 0) {
      all[idx] = record;
    } else {
      all.push(record);
    }
    this.safeSetItem(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE, all);

    // Sincronizar referencia en el expediente y activar candado documental E1
    const expList = this.getExpedientes();
    const exp = expList.find(e => e.id === params.expedienteId);
    if (exp) {
      exp.requiere_checklist_etapa1 = true;
      exp.documentos_requisitos = all.filter(d => d.expediente_id === params.expedienteId);
      if (exp.subactividad_etapa1 === 'OBSERVADO_STD' || exp.subactividad_etapa1 === 'OBSERVADO_UI') {
        const remainingObs = exp.documentos_requisitos.some(d => d.estado_verificacion === 'OBSERVADO');
        if (!remainingObs) {
          exp.estado_expediente = 'EN_TRAMITE';
          if (exp.estado_std_etapa1 === 'OBSERVADO_STD') {
            exp.estado_std_etapa1 = 'PENDIENTE_MESA_PARTES';
          }
          exp.subactividad_etapa1 = 'PENDIENTE_DERIVACION_STD';
        }
      }
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, expList);
    }

    this.notify();
    return record;
  }

  public verificarDocumentoRequisitoEtapa1(
    docId: string,
    estado: 'VERIFICADO' | 'OBSERVADO',
    observacion?: string
  ): DocumentoExpediente | null {
    const currentUser = this.getCurrentUser();
    if (!hasRoleAllowed(currentUser.rol, ['Mesa de Partes (STD)', 'Unidad de Investigación'])) {
      throw new Error('Permiso denegado: Solo Mesa de Partes (STD) o la Unidad de Investigación pueden verificar u observar requisitos.');
    }
    if (estado === 'OBSERVADO' && (!observacion || !observacion.trim())) {
      throw new Error('Debe indicar el motivo específico de la observación documental.');
    }

    const all = this.getDocumentosExpedienteAll();
    const idx = all.findIndex(d => d.id === docId);
    if (idx < 0) return null;

    const updated: DocumentoExpediente = {
      ...all[idx],
      estado_verificacion: estado,
      verificado_por: `${currentUser.nombre} (${currentUser.rol})`,
      fecha_verificacion: new Date().toISOString(),
      observacion: estado === 'OBSERVADO' ? observacion?.trim() : undefined
    };
    all[idx] = updated;
    this.safeSetItem(STORAGE_KEYS.DOCUMENTOS_EXPEDIENTE, all);

    if (updated.expediente_id) {
      const expList = this.getExpedientes();
      const exp = expList.find(e => e.id === updated.expediente_id);
      if (exp) {
        exp.requiere_checklist_etapa1 = true;
        exp.documentos_requisitos = all.filter(d => d.expediente_id === exp.id);
        if (estado === 'OBSERVADO') {
          exp.estado_expediente = 'OBSERVADO';
          exp.subactividad_etapa1 = currentUser.rol === 'Unidad de Investigación' ? 'OBSERVADO_UI' : 'OBSERVADO_STD';
          exp.comentarios_recientes = `Requisito ${updated.tipo_documento} OBSERVADO por ${currentUser.rol}: "${observacion?.trim()}".`;
          this.agregarNotificacion({
            expediente_id: exp.id,
            codigo_std: exp.codigo_std,
            origen_rol: currentUser.rol,
            origen_nombre: currentUser.nombre,
            destino_rol: 'Tesista',
            destinatario_usuario_id: exp.tesista_id,
            tipo_documento: 'NOTIFICACION',
            canal: 'Ambos',
            asunto: `Requisito Documental Observado (${updated.tipo_documento}) — ${exp.codigo_std}`,
            mensaje: `Se observó el documento "${updated.titulo_requisito || updated.tipo_documento}": ${observacion?.trim()}. Ingrese a INGENIA UNDC para cargar el PDF subsanado.`,
            leido: false,
            prioridad: 'ALTA'
          });
        }
        this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, expList);
      }
    }

    this.notify();
    return updated;
  }

  public getEstadoChecklistEtapa1(expedienteId: string) {
    const exp = this.getExpedienteById(expedienteId);
    const docs = this.getDocumentosPorExpediente(expedienteId);
    return verificarChecklistEtapa1(docs, exp?.es_asesor_externo);
  }

  public getCurrentUser(): Usuario {
    const u = this.safeParse<Usuario>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    if (!u || typeof u !== 'object') return INITIAL_USERS[0];
    return {
      ...INITIAL_USERS[0],
      ...u,
      nombre: String(u.nombre || (u as any).nombres_apellidos || u.email || 'Usuario UNDC'),
      rol: u.rol || INITIAL_USERS[0].rol
    };
  }

  public setCurrentUser(user: Usuario, authToken?: string) {
    try {
      if (authToken) {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('gedipi_auth_token', authToken);
        if (typeof localStorage !== 'undefined') localStorage.setItem('gedipi_auth_token', authToken);
      } else {
        const prev = this.getCurrentUser();
        if (prev?.id !== user.id || prev?.rol !== user.rol) {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('gedipi_auth_token');
          if (typeof localStorage !== 'undefined') localStorage.removeItem('gedipi_auth_token');
        }
      }
    } catch {
      // ignore in non-browser contexts (Node tests)
    }
    this.safeSetItem(STORAGE_KEYS.CURRENT_USER, user);
    this.notify();
  }

  public loginByCredentials(identifier: string, passwordInput?: string): { user: Usuario | null; error?: string } {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId) {
      return { user: null, error: 'Por favor ingrese su correo institucional, DNI o código universitario.' };
    }

    const users = this.getUsers();
    const solicitudes = this.getSolicitudesUsuario();

    const foundUser = users.find(
      u =>
        u.email.toLowerCase() === cleanId ||
        (u.username && u.username.toLowerCase() === cleanId) ||
        (u.dni && u.dni.toLowerCase() === cleanId) ||
        (u.codigo_universitario && u.codigo_universitario.toLowerCase() === cleanId) ||
        ((u as any).codigo_dni && String((u as any).codigo_dni).toLowerCase() === cleanId)
    );

    if (!foundUser) {
      return {
        user: null,
        error: 'Las credenciales ingresadas no pertenecen a ningún usuario registrado en el padrón INGENIA UNDC.'
      };
    }

    if (passwordInput !== undefined) {
      const cleanPass = passwordInput.trim();
      const solicitudAprobada = solicitudes.find(
        s =>
          s.estado === 'APROBADO' &&
          (s.tesista_email.toLowerCase() === foundUser.email.toLowerCase() ||
            s.tesista_dni === foundUser.dni ||
            s.tesista_codigo === foundUser.codigo_universitario)
      );
      const userTempPass = (foundUser as any).password_temporal || solicitudAprobada?.password_temporal;
      const customPass = (foundUser as any).password_personalizada;
      const validInstitutionalPasses = ['undc.2026', 'undc2026', '123456'];

      const isPassValid =
        cleanPass.length >= 4 &&
        (validInstitutionalPasses.includes(cleanPass.toLowerCase()) ||
          (userTempPass && cleanPass === userTempPass) ||
          (customPass && cleanPass === customPass));

      if (!isPassValid) {
        return {
          user: null,
          error: userTempPass
            ? 'Contraseña incorrecta. Ingrese su contraseña temporal asignada por la Unidad de Investigación o la clave institucional.'
            : 'Contraseña institucional inválida. Verifique su clave de acceso.'
        };
      }
    }

    this.setCurrentUser(foundUser);
    this.authenticateSessionWithBackend(foundUser, passwordInput || '123456').catch(() => {});

    return { user: foundUser };
  }

  public switchRole(rol: RolUsuario) {
    const users = [...this.getUsers()].sort((a, b) => a.id.localeCompare(b.id));
    const match = users.find(u => u.rol === rol);
    if (match) {
      this.setCurrentUser(match);
      this.authenticateSessionWithBackend(match).catch(() => {});
    } else {
      // Create a temporary profile for that role if not found
      const fallback: Usuario = {
        id: `user-${Date.now()}`,
        nombre: `Usuario ${rol}`,
        email: `${rol.toLowerCase().replace(/[^a-z0-9]/g, '')}@undc.edu.pe`,
        rol: rol,
        facultad: 'Facultad de Ingeniería',
        estado_gedipi: 'ACTIVO'
      };
      this.setCurrentUser(fallback);
    }
  }

  // --- Expedientes ---
  public getExpedientes(): ExpedienteTitulacion[] {
    return this.safeParse<ExpedienteTitulacion[]>(STORAGE_KEYS.EXPEDIENTES, []);
  }

  public getExpedienteById(id: string): ExpedienteTitulacion | undefined {
    return this.getExpedientes().find(e => e.id === id);
  }

  public updateExpediente(expediente: ExpedienteTitulacion) {
    const list = this.getExpedientes();
    const index = list.findIndex(e => e.id === expediente.id);
    if (index >= 0) {
      list[index] = expediente;
    } else {
      list.push(expediente);
    }
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);
    this.notify();
  }

  public crearNuevoExpediente(params: {
    tesista_id?: string;
    tesista_nombre: string;
    tesista_dni: string;
    tesista_codigo: string;
    facultad: string;
    escuela_profesional: string;
    titulo: string;
    linea_investigacion?: string;
    asesor_id?: string;
    asesor_nombre?: string;
    nivel_academico?: NivelAcademicoUNDC;
    modalidad_titulacion?: ModalidadTitulacionUNDC;
    coautor_nombre?: string;
    coautor_dni?: string;
    radar_codigo_publicacion?: string;
    experiencia_laboral_anios?: number;
    paginas_informe_tsp?: number;
  }): ExpedienteTitulacion {
    const list = this.getExpedientes();
    const currentUser = this.getCurrentUser();
    const newId = `exp-undc-2026-${String(list.length + 1).padStart(3, '0')}`;
    const codigoProyecto = `IS-2026-${String(list.length + 1).padStart(4, '0')}`;

    const matchedTesista = this.getUsers().find(
      u =>
        (params.tesista_id && u.id === params.tesista_id) ||
        (params.tesista_dni && u.dni === params.tesista_dni) ||
        (params.tesista_codigo && u.codigo_universitario === params.tesista_codigo) ||
        u.nombre.toLowerCase() === params.tesista_nombre.toLowerCase()
    );
    const resolvedTesistaId =
      params.tesista_id ||
      matchedTesista?.id ||
      (currentUser?.rol === 'Tesista' ? currentUser.id : `user-tesista-${Date.now()}`);

    const targetAsesorName = params.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes';
    const matchedAsesor = this.getUsers().find(
      u =>
        (params.asesor_id && u.id === params.asesor_id) ||
        (u.rol === 'Asesor / Coasesor' && u.nombre.toLowerCase() === targetAsesorName.toLowerCase())
    );
    const resolvedAsesorId = params.asesor_id || matchedAsesor?.id || 'user-asesor-1';

    const newExp: ExpedienteTitulacion = {
      id: newId,
      codigo_std: '',
      codigo_proyecto_institucional: codigoProyecto,
      codigo_tramite_std_externo: null,
      fecha_ingreso_std_externo: null,
      estado_std_etapa1: 'PENDIENTE_MESA_PARTES',
      requiere_checklist_etapa1: true,
      nivel_academico: params.nivel_academico || 'PREGRADO',
      modalidad_titulacion: params.modalidad_titulacion || 'Tesis de Pregrado',
      radar_codigo_publicacion: params.radar_codigo_publicacion,
      tesista_id: resolvedTesistaId,
      tesista_nombre: params.tesista_nombre,
      coautor_nombre: params.coautor_nombre,
      coautor_dni: params.coautor_dni,
      experiencia_laboral_anios: params.experiencia_laboral_anios,
      paginas_informe_tsp: params.paginas_informe_tsp,
      asesor_id: resolvedAsesorId,
      asesor_nombre: targetAsesorName,
      titulo: params.titulo,
      resumen: 'Investigación académica desarrollada en el marco del Reglamento de Grados y Títulos de la UNDC.',
      objetivos: 'Desarrollar la investigación científica aplicando rigor metodológico institucional.',
      problema: '¿De qué manera la propuesta planteada contribuye al desarrollo de la provincia de Cañete?',
      linea_investigacion: params.linea_investigacion || 'Innovación Tecnológica y Desarrollo Sostenible',
      validacion_bot_duplicidad: {
        similitud_porcentaje: 0.0,
        estado: 'APROBADO_SIN_DUPLICIDAD',
        fecha_analisis: new Date().toISOString()
      },
      etapa_actual: 1,
      subactividad_etapa1: 'SOLICITUD_USUARIO',
      estado_expediente: 'EN_TRAMITE',
      fecha_creacion: new Date().toISOString().substring(0, 10),
      facultad: params.facultad || 'Facultad de Ingeniería',
      escuela_profesional: params.escuela_profesional || 'Ingeniería de Sistemas e Informática',
      comentarios_recientes: 'Nuevo expediente aperturado formalmente en la plataforma INGENIA UNDC (Etapa 1 — Sin jurados preasignados).'
    };

    list.push(newExp);
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
    this.ensureChecklistEtapa1(newId);

    // Crear sus 3 Informes Parciales iniciales (desbloqueados recién al aprobar Etapa 3)
    const informesList = this.getInformes();
    informesList.push(
      {
        id: `inf-${newId}-1`,
        expediente_id: newId,
        numero_informe: 1,
        plazo_dias: 90,
        archivo_url: '',
        fecha_limite: new Date(Date.now() + 90 * 86400000).toISOString().substring(0, 10),
        estado_envio: 'BORRADOR',
        conformidad_asesor: 'PENDIENTE',
        avance_porcentaje: 0
      },
      {
        id: `inf-${newId}-2`,
        expediente_id: newId,
        numero_informe: 2,
        plazo_dias: 180,
        archivo_url: '',
        fecha_limite: new Date(Date.now() + 180 * 86400000).toISOString().substring(0, 10),
        estado_envio: 'BORRADOR',
        conformidad_asesor: 'PENDIENTE',
        avance_porcentaje: 0
      },
      {
        id: `inf-${newId}-3`,
        expediente_id: newId,
        numero_informe: 3,
        plazo_dias: 270,
        archivo_url: '',
        fecha_limite: new Date(Date.now() + 270 * 86400000).toISOString().substring(0, 10),
        estado_envio: 'BORRADOR',
        conformidad_asesor: 'PENDIENTE',
        avance_porcentaje: 0
      }
    );
    this.safeSetItem(STORAGE_KEYS.INFORMES, JSON.stringify(informesList));

    // Nota P0: Prohibido insertar jurados fantasma o resolucion_jurado en Etapa 1.
    // La fila en jurados_asignados se crea únicamente cuando el Comité propone la terna en Etapa 2.

    // Registrar notificación interna de apertura de proyecto (sin inventar código STD externo)
    this.agregarNotificacion({
      expediente_id: newId,
      codigo_std: codigoProyecto,
      origen_rol: 'Tesista',
      origen_nombre: params.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: 'Ambos',
      asunto: `Registro de Proyecto ${codigoProyecto} - ${params.tesista_nombre}`,
      mensaje: `Proyecto ${codigoProyecto} registrado. Pendiente de envío de requisitos en Mesa de Partes Virtual.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
    return newExp;
  }

  public reiniciarExpedienteNuevoTema(expedienteId: string, nuevoTitulo?: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    exp.etapa_actual = 1;
    exp.subactividad_etapa1 = 'REGISTRO_PROPUESTA';
    exp.estado_expediente = 'EN_TRAMITE';
    if (nuevoTitulo) {
      exp.titulo = nuevoTitulo;
    }
    exp.proyecto_url = undefined;
    exp.proyecto_subsanado_url = undefined;
    exp.comentarios_recientes = 'Expediente reiniciado desde el Paso 1 para registro de nuevo tema de tesis tras veredicto desaprobatorio previo.';
    exp.validacion_bot_duplicidad = {
      similitud_porcentaje: 0.0,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: new Date().toISOString(),
      fuente_coincidencia: 'Tema reiniciado para nueva validación algorítmica.'
    };

    // Resetear dictámenes del jurado
    const jurados = this.getJurados();
    const j = jurados.find(jur => jur.expediente_id === expedienteId);
    if (j) {
      j.dictamen_presidente = 'PENDIENTE';
      j.dictamen_secretario = 'PENDIENTE';
      j.dictamen_vocal = 'PENDIENTE';
      j.observaciones = [];
      this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(jurados));
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
    this.notify();
  }

  public reajustarPresupuestoFinfo(feriaId: string, nuevoMonto: number, observacionRespuesta: string) {
    const ferias = this.getFeriasFinfo();
    const feria = ferias.find(f => f.id === feriaId);
    if (feria) {
      feria.presupuesto_ceplan_opp.monto = nuevoMonto;
      feria.presupuesto_ceplan_opp.estado = 'PENDIENTE';
      feria.presupuesto_ceplan_opp.observacion_opp = `Ajuste presupuestal de la Unidad: ${observacionRespuesta}. Reenviado a OPP para Certificación CCP.`;
      if (feria.plan_trabajo_detalle) {
        feria.plan_trabajo_detalle.presupuesto_estimado_total = nuevoMonto;
      }
      this.updateFeriaFinfo(feria);
    }
  }

  public getFerias(): FeriaFinfoLogistica[] {
    return this.getFeriasFinfo();
  }

  public updateFeria(feria: FeriaFinfoLogistica) {
    this.updateFeriaFinfo(feria);
  }

  // --- Jurados ---
  public getJurados(): JuradosAsignados[] {
    return this.safeParse<JuradosAsignados[]>(STORAGE_KEYS.JURADOS, []);
  }

  public getJuradoByExpedienteId(expedienteId: string): JuradosAsignados | undefined {
    return this.getJurados().find(j => j.expediente_id === expedienteId);
  }

  public updateJurado(jurado: JuradosAsignados) {
    const list = this.getJurados();
    const index = list.findIndex(j => j.expediente_id === jurado.expediente_id);
    if (index >= 0) {
      list[index] = jurado;
    } else {
      list.push(jurado);
    }
    this.safeSetItem(STORAGE_KEYS.JURADOS, list);
    this.notify();
  }

  // --- Informes Parciales ---
  public getInformes(): InformeParcial[] {
    return this.safeParse<InformeParcial[]>(STORAGE_KEYS.INFORMES, []);
  }

  public getInformesByExpediente(expedienteId: string): InformeParcial[] {
    const list = this.getInformes();
    const existing = list.filter(i => i.expediente_id === expedienteId);
    if (existing.length > 0) {
      return existing.sort((a, b) => a.numero_informe - b.numero_informe);
    }

    // Auto-inicializar los 3 informes secuenciales si no existen (sin disparar notify() para evitar re-renders recursivos)
    const hoy = new Date();
    const l1 = new Date(hoy.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const l2 = new Date(hoy.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const l3 = new Date(hoy.getTime() + 270 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const defaults: InformeParcial[] = [
      {
        id: `inf-${expedienteId}-1`,
        expediente_id: expedienteId,
        numero_informe: 1,
        plazo_dias: 90,
        archivo_url: '',
        conformidad_asesor: 'PENDIENTE',
        fecha_limite: l1,
        avance_porcentaje: 0,
        estado_envio: 'BORRADOR'
      },
      {
        id: `inf-${expedienteId}-2`,
        expediente_id: expedienteId,
        numero_informe: 2,
        plazo_dias: 180,
        archivo_url: '',
        conformidad_asesor: 'PENDIENTE',
        fecha_limite: l2,
        avance_porcentaje: 0,
        estado_envio: 'BORRADOR'
      },
      {
        id: `inf-${expedienteId}-3`,
        expediente_id: expedienteId,
        numero_informe: 3,
        plazo_dias: 270,
        archivo_url: '',
        conformidad_asesor: 'PENDIENTE',
        fecha_limite: l3,
        avance_porcentaje: 0,
        estado_envio: 'BORRADOR'
      }
    ];

    list.push(...defaults);
    this.safeSetItem(STORAGE_KEYS.INFORMES, list);
    return defaults;
  }

  public updateInformeParcial(informe: InformeParcial) {
    const list = this.getInformes();
    const index = list.findIndex(i => i.id === informe.id);
    if (index >= 0) {
      list[index] = informe;
    } else {
      list.push(informe);
    }
    this.safeSetItem(STORAGE_KEYS.INFORMES, list);
    this.notify();
  }

  // --- Sustentaciones & Cierre ---
  public getSustentaciones(): SustentacionesYCierre[] {
    return this.safeParse<SustentacionesYCierre[]>(STORAGE_KEYS.SUSTENTACIONES, []);
  }

  public getSustentacionByExpediente(expedienteId: string): SustentacionesYCierre | undefined {
    return this.getSustentaciones().find(s => s.expediente_id === expedienteId);
  }

  public updateSustentacion(sustentacion: SustentacionesYCierre) {
    const list = this.getSustentaciones();
    const index = list.findIndex(s => s.expediente_id === sustentacion.expediente_id);
    if (index >= 0) {
      list[index] = sustentacion;
    } else {
      list.push(sustentacion);
    }
    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, list);
    this.notify();
  }

  // --- Notificaciones & STD ---
  public getNotificaciones(): TramiteSTDNotificacion[] {
    const list = this.safeParse<TramiteSTDNotificacion[]>(STORAGE_KEYS.NOTIFICACIONES, INITIAL_STD_NOTIFICACIONES);
    return list.map(n => ({
      ...n,
      origenRol: n.origenRol || n.origen_rol,
      destinoRol: n.destinoRol || n.destino_rol,
      leidoPorDestino: n.leidoPorDestino ?? n.leido
    }));
  }

  private esRolPersonalAislado(rol: RolUsuario | string): boolean {
    return rol === 'Tesista' || rol === 'Asesor / Coasesor' || rol === 'Jurado Evaluador';
  }

  private usuarioPerteneceAExpedienteSegunRol(
    expedienteId: string,
    rol: RolUsuario | string,
    usuarioId: string
  ): boolean {
    const exp = this.getExpedientes().find(e => e.id === expedienteId);
    if (!exp) return false;
    if (rol === 'Tesista') {
      return exp.tesista_id === usuarioId;
    }
    if (rol === 'Asesor / Coasesor') {
      return exp.asesor_id === usuarioId || exp.coasesor_id === usuarioId;
    }
    if (rol === 'Jurado Evaluador') {
      const jur = this.getJuradoByExpedienteId(expedienteId);
      const userObj =
        this.getUsers().find(u => u.id === usuarioId) ||
        (this.getCurrentUser()?.id === usuarioId ? this.getCurrentUser() : null);
      return Boolean(userObj && this.obtenerCargoJuradoUsuario(userObj, exp, jur));
    }
    return true;
  }

  public getNotificacionesRecibidas(rolActual: RolUsuario, usuarioId?: string): TramiteSTDNotificacion[] {
    const activeUserId = usuarioId || this.getCurrentUser()?.id;
    return this.getNotificaciones()
      .filter(n => {
        // Si la notificación va dirigida explícitamente a este usuario (p. ej. docente con rol base
        // Jurado Evaluador designado como Asesor en un proyecto), siempre mostrarla al destinatario real.
        if (n.destinatario_usuario_id && activeUserId) {
          if (n.remitente_usuario_id && n.remitente_usuario_id === activeUserId) return false;
          return n.destinatario_usuario_id === activeUserId;
        }
        const roleMatch =
          matchesRol(n.destinoRol || n.destino_rol, rolActual) &&
          !matchesRol(n.origenRol || n.origen_rol, rolActual);
        if (!roleMatch) return false;
        if (n.destinatario_usuario_id) {
          return false;
        }
        if (activeUserId && this.esRolPersonalAislado(rolActual) && n.expediente_id) {
          return this.usuarioPerteneceAExpedienteSegunRol(n.expediente_id, rolActual, activeUserId);
        }
        return true;
      })
      .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  }

  public getNotificacionesEnviadas(rolActual: RolUsuario, usuarioId?: string): TramiteSTDNotificacion[] {
    const activeUserId = usuarioId || this.getCurrentUser()?.id;
    return this.getNotificaciones().filter(n => {
      if (!matchesRol(n.origenRol || n.origen_rol, rolActual)) return false;
      if (activeUserId && this.esRolPersonalAislado(rolActual)) {
        if (n.remitente_usuario_id) {
          return n.remitente_usuario_id === activeUserId;
        }
        if (n.expediente_id) {
          return this.usuarioPerteneceAExpedienteSegunRol(n.expediente_id, rolActual, activeUserId);
        }
        const activeUser =
          this.getUsers().find(u => u.id === activeUserId) ||
          (this.getCurrentUser()?.id === activeUserId ? this.getCurrentUser() : null);
        if (activeUser?.nombre) {
          return String(n.origen_nombre || '').toLowerCase().includes(activeUser.nombre.toLowerCase());
        }
        return false;
      }
      return true;
    });
  }

  public getNotificacionesVisiblesUsuario(rolActual: RolUsuario, usuarioId?: string): TramiteSTDNotificacion[] {
    // Estricto aislamiento por rol: cada rol solo ve las notificaciones recibidas o enviadas por su propio rol
    const recibidas = this.getNotificacionesRecibidas(rolActual, usuarioId);
    const enviadas = this.getNotificacionesEnviadas(rolActual, usuarioId);
    const seen = new Set<string>();
    const combined: TramiteSTDNotificacion[] = [];
    for (const item of [...recibidas, ...enviadas]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined.sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
  }

  public getAlertasPendientesParaRol(
    rolActual: RolUsuario,
    usuarioId?: string
  ): Array<{
    id: string;
    expediente_id?: string;
    codigo: string;
    titulo: string;
    detalle: string;
    etapaLabel: string;
  }> {
    const activeUserId = usuarioId || this.getCurrentUser()?.id;
    const alertas: Array<{
      id: string;
      expediente_id?: string;
      codigo: string;
      titulo: string;
      detalle: string;
      etapaLabel: string;
    }> = [];

    // 1. Expedientes cuyo turno actual corresponde estrictamente a este rol
    for (const exp of this.getExpedientes()) {
      if (activeUserId && this.esRolPersonalAislado(rolActual)) {
        if (!this.usuarioPerteneceAExpedienteSegunRol(exp.id, rolActual, activeUserId)) {
          continue;
        }
      }
      const jurado = this.getJuradoByExpedienteId(exp.id);
      const informes = this.getInformesByExpediente(exp.id);
      const sust = this.getSustentacionByExpediente(exp.id);
      const turno = obtenerEstadoTurnoExpediente(exp, rolActual, { jurado, informes, sust });
      if (!turno.concluido && turno.esTurnoUsuario) {
        alertas.push({
          id: `alerta-exp-${exp.id}`,
          expediente_id: exp.id,
          codigo: exp.codigo_proyecto_institucional || exp.codigo_tramite_std_externo || exp.codigo_std || exp.id,
          titulo: `Trámite pendiente: ${exp.titulo}`,
          detalle: turno.accionPendiente,
          etapaLabel: `Etapa ${turno.etapa}`
        });
      }
    }

    // 2. Solicitudes de acceso INGENIA UNDC pendientes para Mesa de Partes o Unidad de Investigación
    const sols = this.getSolicitudesUsuario();
    for (const s of sols) {
      const fl = String((s as any).estado_flujo || s.estado || '').toUpperCase();
      if (matchesRol('Mesa de Partes (STD)', rolActual) && fl === 'EN_MESA_PARTES') {
        alertas.push({
          id: `alerta-sol-${s.id}`,
          codigo: (s as any).codigo_std || s.id,
          titulo: `Solicitud de usuario pendiente: ${s.tesista_nombre}`,
          detalle: 'Verificar sustento de acceso INGENIA UNDC y derivar a la Unidad de Investigación.',
          etapaLabel: 'Acceso INGENIA UNDC'
        });
      } else if (matchesRol('Unidad de Investigación', rolActual) && ['DERIVADO_A_UI', 'PENDIENTE'].includes(fl)) {
        alertas.push({
          id: `alerta-sol-${s.id}`,
          codigo: (s as any).codigo_std || s.id,
          titulo: `Cuenta por aprobar: ${s.tesista_nombre}`,
          detalle: 'Revisar solicitud derivada por Mesa de Partes y crear credenciales de acceso.',
          etapaLabel: 'Acceso INGENIA UNDC'
        });
      }
    }

    // 3. Ferias FINFO pendientes según rol
    for (const f of this.getFeriasFinfo()) {
      const fAny = f as any;
      const oppOk = Boolean(fAny.certificacion_presupuestal_opp) || fAny.ceplan_data?.estado_evaluacion === 'APROBADO';
      const hasRd = Boolean(fAny.resolucion_aprobacion_data?.numero_resolucion || fAny.resolucion_decanato_finfo);
      const cod = String(fAny.codigo_feria || f.id);
      if (matchesRol('OPP', rolActual) && !oppOk) {
        alertas.push({
          id: `alerta-finfo-${f.id}`,
          codigo: cod,
          titulo: `Feria FINFO pendiente de evaluación presupuestal`,
          detalle: 'Evaluar disponibilidad presupuestal en CEPLAN / POI.',
          etapaLabel: 'FINFO 2.1'
        });
      } else if (matchesRol('Decanato', rolActual) && oppOk && !hasRd) {
        alertas.push({
          id: `alerta-finfo-${f.id}`,
          codigo: cod,
          titulo: `Resolución de Feria FINFO pendiente de firma`,
          detalle: 'Presupuesto confirmado por OPP. Emitir Resolución Decanal de la Feria.',
          etapaLabel: 'FINFO 2.1'
        });
      }
    }

    return alertas;
  }

  public getContadorNoLeidas(rolActual: RolUsuario, usuarioId?: string): number {
    return this.getNotificacionesRecibidas(rolActual, usuarioId).filter(
      n => !(n.leidoPorDestino ?? n.leido)
    ).length;
  }

  public marcarNotificacionLeida(id: string) {
    const list = this.getNotificaciones();
    const item = list.find(n => n.id === id);
    if (item) {
      item.leido = true;
      item.leidoPorDestino = true;
      this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(list));
      this.notify();
    }
  }

  public marcarTodasLeidas(rolActual?: RolUsuario, usuarioId?: string) {
    const targetIds = rolActual
      ? new Set(this.getNotificacionesRecibidas(rolActual, usuarioId).map(n => n.id))
      : null;
    const list = this.getNotificaciones().map(n => {
      if (!targetIds || targetIds.has(n.id)) {
        return { ...n, leido: true, leidoPorDestino: true };
      }
      return n;
    });
    this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(list));
    this.notify();
  }

  public agregarNotificacion(notif: Omit<TramiteSTDNotificacion, 'id' | 'fecha'>) {
    const list = this.getNotificaciones();
    const origenRol = notif.origenRol || notif.origen_rol;
    const destinoRol = notif.destinoRol || notif.destino_rol;
    const leido = notif.leido ?? notif.leidoPorDestino ?? false;
    const currentUser = this.getCurrentUser();

    let destinatarioUsuarioId = notif.destinatario_usuario_id;
    if (!destinatarioUsuarioId && notif.expediente_id) {
      const exp = this.getExpedientes().find(e => e.id === notif.expediente_id);
      if (exp) {
        if (destinoRol === 'Tesista') {
          destinatarioUsuarioId = exp.tesista_id;
        } else if (destinoRol === 'Asesor / Coasesor') {
          destinatarioUsuarioId = exp.asesor_id;
        }
      }
    }

    const remitenteUsuarioId =
      notif.remitente_usuario_id ||
      (currentUser && matchesRol(origenRol, currentUser.rol) ? currentUser.id : undefined);

    // Auto-infer moduloDestinoId if not provided
    let moduloDestinoId = notif.moduloDestinoId;
    if (!moduloDestinoId) {
      if (destinoRol === 'Tesista') {
        if (notif.tipo_documento === 'CONSTANCIA') moduloDestinoId = 'paso-t10';
        else if (notif.asunto.toLowerCase().includes('sustentación') || notif.asunto.toLowerCase().includes('tasas')) moduloDestinoId = 'paso-t8';
        else if (notif.asunto.toLowerCase().includes('informe final') || notif.asunto.toLowerCase().includes('apto') || notif.asunto.toLowerCase().includes('observaciones')) moduloDestinoId = 'paso-t7';
        else if (notif.asunto.toLowerCase().includes('informe parcial') || notif.asunto.toLowerCase().includes('90')) moduloDestinoId = 'paso-t6';
        else if (notif.asunto.toLowerCase().includes('jurado')) moduloDestinoId = 'paso-t5';
        else if (notif.asunto.toLowerCase().includes('proyecto')) moduloDestinoId = 'paso-t4';
        else if (notif.asunto.toLowerCase().includes('asesor')) moduloDestinoId = 'paso-t3';
        else if (notif.asunto.toLowerCase().includes('duplicidad') || notif.asunto.toLowerCase().includes('bot')) moduloDestinoId = 'paso-t2';
        else moduloDestinoId = 'paso-t1';
      } else if (destinoRol === 'Unidad de Investigación') {
        if (notif.asunto.toLowerCase().includes('finfo') || notif.asunto.toLowerCase().includes('feria')) moduloDestinoId = 'actividad-f1';
        else if (notif.asunto.toLowerCase().includes('constancia') || notif.asunto.toLowerCase().includes('repositorio')) moduloDestinoId = 'actividad-ui-10';
        else if (notif.asunto.toLowerCase().includes('levantamiento') || notif.asunto.toLowerCase().includes('conformidad')) moduloDestinoId = 'actividad-ui-9';
        else if (notif.asunto.toLowerCase().includes('acta')) moduloDestinoId = 'actividad-ui-8';
        else if (notif.asunto.toLowerCase().includes('sustentación') || notif.asunto.toLowerCase().includes('apto')) moduloDestinoId = 'actividad-ui-7';
        else if (notif.asunto.toLowerCase().includes('informe parcial') || notif.asunto.toLowerCase().includes('90')) moduloDestinoId = 'actividad-ui-6';
        else if (notif.asunto.toLowerCase().includes('proyecto')) moduloDestinoId = 'actividad-ui-5';
        else if (notif.asunto.toLowerCase().includes('jurado')) moduloDestinoId = 'actividad-ui-3';
        else moduloDestinoId = 'actividad-ui-1';
      } else if (destinoRol === 'Asesor / Coasesor') {
        if (notif.asunto.toLowerCase().includes('informe final')) moduloDestinoId = 'paso-a4';
        else if (notif.asunto.toLowerCase().includes('informe parcial') || notif.asunto.toLowerCase().includes('90')) moduloDestinoId = 'paso-a3';
        else if (notif.asunto.toLowerCase().includes('proyecto')) moduloDestinoId = 'paso-a2';
        else moduloDestinoId = 'paso-a1';
      } else if (destinoRol === 'Jurado Evaluador') {
        if (notif.asunto.toLowerCase().includes('conformidad') || notif.asunto.toLowerCase().includes('levantamiento')) moduloDestinoId = 'paso-j4';
        else if (notif.asunto.toLowerCase().includes('acta') || notif.asunto.toLowerCase().includes('defensa')) moduloDestinoId = 'paso-j3';
        else if (notif.asunto.toLowerCase().includes('apto') || notif.asunto.toLowerCase().includes('informe final')) moduloDestinoId = 'paso-j2';
        else moduloDestinoId = 'paso-j1';
      } else if (destinoRol === 'Decanato') {
        if (notif.asunto.toLowerCase().includes('finfo')) moduloDestinoId = 'paso-d5';
        else if (notif.asunto.toLowerCase().includes('sustentación')) moduloDestinoId = 'paso-d4';
        else if (notif.asunto.toLowerCase().includes('proyecto')) moduloDestinoId = 'paso-d3';
        else if (notif.asunto.toLowerCase().includes('jurado')) moduloDestinoId = 'paso-d2';
        else moduloDestinoId = 'paso-d1';
      } else if (destinoRol === 'Comité de Investigación') {
        moduloDestinoId = 'paso-c1';
      } else if (destinoRol === 'Mesa de Partes (STD)') {
        moduloDestinoId = 'actividad-mp1';
      } else if (destinoRol === 'Biblioteca Central') {
        moduloDestinoId = 'paso-b1';
      } else if (destinoRol === 'OPP') {
        moduloDestinoId = 'paso-opp1';
      } else if (destinoRol === 'DGA') {
        moduloDestinoId = 'paso-dga1';
      } else if (destinoRol === 'Oficina de Abastecimiento') {
        moduloDestinoId = 'paso-ab1';
      } else if (destinoRol === 'Contabilidad / Tesorería') {
        moduloDestinoId = 'paso-tes1';
      }
    }

    const nueva: TramiteSTDNotificacion = {
      ...notif,
      origen_rol: origenRol,
      origenRol: origenRol,
      remitente_usuario_id: remitenteUsuarioId,
      destino_rol: destinoRol,
      destinoRol: destinoRol,
      destinatario_usuario_id: destinatarioUsuarioId,
      leido: leido,
      leidoPorDestino: leido,
      moduloDestinoId,
      id: `std-notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fecha: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };
    list.unshift(nueva);
    this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, list);
    this.notify();
  }

  // --- Ferias FINFO ---
  public getFeriasFinfo(): FeriaFinfoLogistica[] {
    return this.safeParse<FeriaFinfoLogistica[]>(STORAGE_KEYS.FERIAS, []);
  }

  public updateFeriaFinfo(feria: FeriaFinfoLogistica) {
    const list = this.getFeriasFinfo();
    const index = list.findIndex(f => f.id === feria.id);
    if (index >= 0) {
      list[index] = feria;
    } else {
      list.push(feria);
    }
    this.safeSetItem(STORAGE_KEYS.FERIAS, list);
    this.notify();
  }

  private assertPermiso(
    accion: AccionFlujoGEDIPI,
    exp: ExpedienteTitulacion,
    extra?: {
      numeroInforme?: 1 | 2 | 3;
      actaData?: ActaComiteData;
      dependenciaId?: SelloDependenciaAnexo9['dependencia_id'];
      porcentajeSimilitud?: number;
      documentos?: DocumentoExpediente[];
      catalogoDocentes?: DocenteInvestigador[];
    }
  ): void {
    const rol = this.getCurrentUser()?.rol;
    if (!rol) return;
    const res = validarPermisoYPrecondicion(accion, rol, exp, {
      ...extra,
      jurado: this.getJuradoByExpedienteId(exp.id),
      informes: this.getInformesByExpediente(exp.id),
      sust: this.getSustentacionByExpediente(exp.id)
    });
    if (!res.permitido) {
      throw new Error(res.motivo || 'Operación bloqueada por las reglas de permisos y flujo de la UNDC.');
    }
  }

  private assertPermisoFinfo(accion: AccionFinfoGEDIPI, feria: FeriaFinfoLogistica): void {
    const rol = this.getCurrentUser()?.rol;
    if (!rol) return;
    const res = validarPermisoFinfo(accion, rol, feria);
    if (!res.permitido) {
      throw new Error(res.motivo || 'Operación FINFO bloqueada por las reglas de permisos y flujo de la UNDC.');
    }
  }

  /**
   * Consulta pública de permisos + precondiciones usando la sesión activa
   */
  public checkPermisoAccion(
    accion: AccionFlujoGEDIPI,
    exp: ExpedienteTitulacion,
    extra?: {
      numeroInforme?: 1 | 2 | 3;
      actaData?: ActaComiteData;
      dependenciaId?: SelloDependenciaAnexo9['dependencia_id'];
      porcentajeSimilitud?: number;
      documentos?: DocumentoExpediente[];
      catalogoDocentes?: DocenteInvestigador[];
    }
  ): ResultadoPermisoPrecondicion {
    const rol = this.getCurrentUser()?.rol || 'Tesista';
    return validarPermisoYPrecondicion(accion, rol, exp, {
      ...extra,
      jurado: this.getJuradoByExpedienteId(exp.id),
      informes: this.getInformesByExpediente(exp.id),
      sust: this.getSustentacionByExpediente(exp.id)
    });
  }

  /**
   * Actividad 2.1.1 - Elaborar Plan de Trabajo FINFO (Unidad de Investigación)
   */
  public elaborarPlanTrabajoFinfo(feriaId: string, plan: PlanTrabajoFinfoData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_ELABORAR_PLAN', feria);

    feria.plan_trabajo_detalle = plan;
    feria.nombre_feria = plan.nombre_feria;
    feria.sede = plan.sede;
    feria.ano = plan.ano;
    feria.plan_trabajo_estado = 'APROBADO_UNIDAD';
    feria.actividad_actual_finfo = 1;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.1.2 - Derivar Expediente FINFO a Decanato vía STD (Unidad de Investigación)
   */
  public derivarPlanFinfoADecanato(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_DERIVAR_DECANATO', feria);

    feria.plan_trabajo_estado = 'EN_REVISION';
    feria.actividad_actual_finfo = 2;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'STD',
      asunto: `Oficio N° 095-2026-UI: Elevación de Plan de Trabajo ${feria.nombre_feria}`,
      mensaje: `Se eleva el Plan de Trabajo y requerimiento estimado para su revisión presupuestal en OPP y emisión de la Resolución Decanal de Aprobación.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.1.3 - Evaluar Disponibilidad Presupuestal en CEPLAN / POI (OPP)
   */
  public evaluarPresupuestoCeplanOpp(feriaId: string, cert: CertificacionOppData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_EVALUAR_OPP', feria);

    feria.certificacion_opp_data = cert;
    feria.presupuesto_ceplan_opp = {
      monto: cert.monto_aprobado,
      estado: 'APROBADO',
      codigo_poi: cert.codigo_poi,
      observacion_opp: cert.observaciones
    };
    feria.actividad_actual_finfo = 3;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'OPP / DGA / Logística',
      origen_nombre: 'Oficina de Planificación y Presupuesto (OPP)',
      destino_rol: 'Decanato',
      tipo_documento: 'INFORME_TECNICO',
      canal: 'Ambos',
      asunto: `Informe de Disponibilidad Presupuestal N° ${cert.numero_certificacion} - FINFO 2026`,
      mensaje: `OPP emite OPINIÓN FAVORABLE articulada a la Meta ${cert.meta_poi} por S/ ${cert.monto_aprobado.toLocaleString()}. Se habilita la emisión de la Resolución Decanal.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 2.1.4 - Emitir Resolución Decanal de Aprobación del Plan FINFO (Decanato)
   */
  public emitirResolucionAprobacionFinfo(feriaId: string, resolucion: ResolucionDecanalData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_EMITIR_RD', feria);

    feria.resolucion_decanato = resolucion.numero_resolucion;
    feria.resolucion_finfo_data = resolucion;
    feria.plan_trabajo_estado = 'APROBADO_DECANATO';
    feria.actividad_actual_finfo = 4;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.1.5 - Notificar Resolución a la Unidad y a Logística DGA (Decanato / STD)
   */
  public notificarResolucionFinfoDGA(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_NOTIFICAR_DGA', feria);

    feria.actividad_actual_finfo = 5;
    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'Decanato',
      origen_nombre: 'Dr. Fernando Morales Bustamante (Decano)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Notificación ${feria.resolucion_decanato}: Aprobación del Plan de Trabajo FINFO 2026`,
      mensaje: `Se notifica la aprobación del Plan de Trabajo de la Feria FINFO 2026 y la asignación presupuestal. Se autoriza a la Unidad de Investigación a formular los TDR logísticos.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'Decanato',
      origen_nombre: 'Dr. Fernando Morales Bustamante (Decano)',
      destino_rol: 'OPP / DGA / Logística',
      tipo_documento: 'RESOLUCION',
      canal: 'STD',
      asunto: `Disposición de Contratación Logística FINFO 2026: ${feria.resolucion_decanato}`,
      mensaje: `Se remite la Resolución Decanal para que la Dirección de Abastecimiento programe la adquisición de bienes y servicios según los TDR que remitirá la Unidad.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.2.6 - Elaborar Términos de Referencia (TDR) y Especificaciones Técnicas (Unidad de Investigación)
   */
  public elaborarTdrFinfo(feriaId: string, tdr: TdrFinfoData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_ELABORAR_TDR', feria);

    feria.tdr_detalle_data = tdr;
    feria.requerimiento_tdr_poi = {
      codigo_tdr: tdr.codigo_tdr,
      meta_poi: tdr.meta_poi,
      items_requeridos: tdr.items.map(i => `${i.item} (${i.cantidad} ${i.unidad_medida})`),
      estado: 'ELABORADO'
    };
    feria.actividad_actual_finfo = 6;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.2.7 - Remitir Requerimiento a Abastecimiento / DGA (Unidad de Investigación)
   */
  public remitirTdrFinfoADGA(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_REMITIR_DGA', feria);

    feria.requerimiento_tdr_poi.estado = 'VALIDADO_DGA';
    feria.actividad_actual_finfo = 7;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'OPP / DGA / Logística',
      tipo_documento: 'SOLICITUD',
      canal: 'STD',
      asunto: `Requerimiento de Adquisición Logística con TDR: ${feria.requerimiento_tdr_poi.codigo_tdr}`,
      mensaje: `Se remiten los Términos de Referencia formalmente visados para la contratación de stands, equipos audiovisuales, publicidad y premiación para la Feria FINFO 2026.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 2.2.8 - Generar Orden de Compra / Orden de Servicio Oficial (DGA / Logística)
   */
  public generarOrdenServicioFinfo(feriaId: string, orden: OrdenServicioData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_ORDEN_SERVICIO', feria);

    feria.orden_servicio_data = orden;
    feria.orden_compra_servicio = {
      numero_orden: orden.numero_orden,
      tipo: orden.tipo,
      proveedor: orden.proveedor_razon_social,
      monto: orden.monto_total,
      estado: 'EMITIDA'
    };
    feria.actividad_actual_finfo = 8;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'OPP / DGA / Logística',
      origen_nombre: 'Lic. Javier Miranda Castro (Jefe Abastecimiento DGA)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Orden de Servicio Notificada: ${orden.numero_orden} - Proveedor Adjudicado`,
      mensaje: `Se adjudicó la contratación a ${orden.proveedor_razon_social} por el monto de S/ ${orden.monto_total.toLocaleString()}. El proveedor iniciará la instalación según cronograma.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.2.9 - Inspección de Ejecución y Emisión de Conformidad Técnica (Unidad de Investigación)
   */
  public emitirConformidadTecnicaFinfo(feriaId: string, conformidad: ConformidadLogisticaData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_CONFORMIDAD_UI', feria);

    feria.conformidad_ui_data = conformidad;
    feria.conformidad_unidad = {
      emitida: true,
      fecha: conformidad.fecha_emision,
      informe_url: buildMinimalInstitutionalPdfDataUrl(
        `Informe de Conformidad Tecnica ${conformidad.numero_informe}`,
        'Feria FINFO 2026 - Unidad de Investigacion UNDC'
      )
    };
    feria.orden_compra_servicio.estado = 'ATENDIDA';
    feria.estado_pago_siaf = 'DEVENGADO';
    feria.actividad_actual_finfo = 9;

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    this.agregarNotificacion({
      codigo_std: 'STD-2026-FINFO-01',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'OPP / DGA / Logística',
      tipo_documento: 'INFORME_TECNICO',
      canal: 'Ambos',
      asunto: `Informe de Conformidad Técnica N° ${conformidad.numero_informe} - FINFO 2026`,
      mensaje: `La Unidad otorga la CONFORMIDAD PLENA de la prestación logística para FINFO 2026. Se habilita el procesamiento de las fases de Devengado y Giro en el SIAF.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.2.10 - Procesar Fases de Pago en el SIAF-SP (DGA / Contabilidad / Tesorería)
   */
  public procesarFaseSiafFinfo(
    feriaId: string,
    fase: 'COMPROMISO' | 'DEVENGADO' | 'GIRADO' | 'PAGADO',
    siafData?: Partial<SiafExpedienteData>
  ) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;
    this.assertPermisoFinfo('FINFO_SIAF_PAGO', feria);
    if ((fase === 'DEVENGADO' || fase === 'GIRADO' || fase === 'PAGADO') && !feria.conformidad_unidad?.emitida) {
      throw new Error('Candado SIAF UNDC: La Unidad de Investigación debe emitir primero el Informe de Conformidad Técnica antes de Devengar o Pagar.');
    }

    feria.estado_pago_siaf = fase === 'COMPROMISO' ? 'REGISTRO_FASE_COMPROMISO' : fase;
    feria.actividad_actual_finfo = 10;

    if (siafData && feria.siaf_expediente_data) {
      feria.siaf_expediente_data = {
        ...feria.siaf_expediente_data,
        ...siafData,
        fase_actual: fase
      };
    }

    this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

    if (fase === 'PAGADO') {
      this.agregarNotificacion({
        codigo_std: 'STD-2026-FINFO-01',
        origen_rol: 'OPP / DGA / Logística',
        origen_nombre: 'Dirección General de Administración (DGA - Tesorería)',
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'CONSTANCIA',
        canal: 'Ambos',
        asunto: `¡Liquidación Financiera Final SIAF Culminada al 100%! FINFO 2026`,
        mensaje: `Se ha completado el pago total vía transferencia electrónica CCI Banco de la Nación bajo el Expediente SIAF N° 00004589-2026. Proceso 2 cerrado al 100%.`,
        leido: false,
        prioridad: 'ALTA'
      });
    }

    this.notify();
  }
  // --- Solicitudes de Usuario INGENIA UNDC (Actividad 1) ---
  public getSolicitudesUsuario(): SolicitudUsuarioGEDIPI[] {
    return this.safeParse<SolicitudUsuarioGEDIPI[]>(STORAGE_KEYS.SOLICITUDES_USUARIO, []);
  }

  public crearSolicitudUsuario(solicitud: Omit<SolicitudUsuarioGEDIPI, 'id' | 'fecha_solicitud' | 'estado'>): SolicitudUsuarioGEDIPI {
    const list = this.getSolicitudesUsuario();
    const nueva: SolicitudUsuarioGEDIPI = {
      ...solicitud,
      id: `sol-gedipi-${Date.now()}`,
      fecha_solicitud: new Date().toISOString().replace('T', ' ').substring(0, 19),
      estado: 'PENDIENTE'
    };
    list.unshift(nueva);
    const hasToken = typeof sessionStorage !== 'undefined' && Boolean(sessionStorage.getItem('gedipi_auth_token'));
    if (hasToken) {
      this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, list);
    } else {
      try {
        localStorage.setItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));
      } catch {
        // ignore quota errors
      }
      fetch(`${BACKEND_API_URL}/auth/solicitar-cuenta`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nueva)
      }).catch(() => {});
    }

    // Notificar por correo institucional a la Unidad de Investigación
    this.agregarNotificacion({
      codigo_std: 'GEDIPI-AUTH-REQ',
      origen_rol: 'Tesista',
      origen_nombre: solicitud.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: 'Correo Electrónico',
      asunto: `Solicitud de Creación de Usuario INGENIA UNDC - ${solicitud.tesista_nombre}`,
      mensaje: `El egresado ${solicitud.tesista_nombre} (DNI: ${solicitud.tesista_dni}, Cód: ${solicitud.tesista_codigo}) de ${solicitud.escuela_profesional} solicita la habilitación de su cuenta de usuario en INGENIA UNDC para iniciar la Etapa 1 de Titulación.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
    return nueva;
  }

  public aprobarSolicitudUsuario(id: string): { user: Usuario; pass: string } | null {
    const list = this.getSolicitudesUsuario();
    const item = list.find(s => s.id === id);
    if (!item) return null;

    item.estado = 'APROBADO';
    item.motivo_observacion = undefined;
    const tempPass = `Undc${Math.floor(1000 + Math.random() * 9000)}!`;
    item.password_temporal = tempPass;

    // Crear o activar el usuario en la lista de usuarios antes de persistir la solicitud con usuario_creado_id
    const users = this.getUsers();
    let existingUser = users.find(u => u.email.toLowerCase() === item.tesista_email.toLowerCase());
    if (!existingUser) {
      existingUser = {
        id: `user-tesista-${Date.now()}`,
        nombre: item.tesista_nombre,
        email: item.tesista_email,
        rol: 'Tesista',
        facultad: item.facultad,
        escuela_profesional: item.escuela_profesional,
        codigo_universitario: item.tesista_codigo,
        dni: item.tesista_dni,
        estado_gedipi: 'ACTIVO',
        cargo_especifico: 'Tesista Acreditado',
        debe_cambiar_clave: true,
        password_temporal: tempPass
      };
      users.push(existingUser);
    } else {
      existingUser.estado_gedipi = 'ACTIVO';
      existingUser.debe_cambiar_clave = true;
      existingUser.password_temporal = tempPass;
    }
    this.safeSetItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    item.usuario_creado_id = existingUser.id;
    this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));

    // Enviar correo de confirmación de acceso al tesista
    this.agregarNotificacion({
      codigo_std: 'GEDIPI-CREDENCIALES',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Tesista',
      destinatario_usuario_id: existingUser.id,
      tipo_documento: 'NOTIFICACION',
      canal: 'Correo Electrónico',
      asunto: '¡Tu cuenta en INGENIA UNDC ha sido creada y activada con éxito! — UNDC',
      mensaje: `Estimado(a) ${item.tesista_nombre}, la Unidad de Investigación ha verificado tus datos académicos y aprobado tu acceso oficial a la Plataforma INGENIA UNDC. Ya puedes iniciar sesión con tu correo institucional ${item.tesista_email} y contraseña temporal: ${tempPass}. Ahora puedes registrar tu propuesta de tesis en la Etapa 1.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
    return { user: existingUser, pass: tempPass };
  }

  public observarSolicitudUsuario(
    id: string,
    motivo: string,
    rechazarDefinitivo = false
  ): SolicitudUsuarioGEDIPI | null {
    const currentUser = this.getCurrentUser();
    if (!hasRoleAllowed(currentUser.rol, ['Unidad de Investigación', 'Mesa de Partes (STD)'])) {
      throw new Error('Permiso denegado: Solo la Unidad de Investigación puede observar o rechazar solicitudes de usuario INGENIA UNDC.');
    }
    if (!motivo || !motivo.trim()) {
      throw new Error('Debe consignar el motivo de la observación o rechazo de la solicitud.');
    }
    const list = this.getSolicitudesUsuario();
    const item = list.find(s => s.id === id);
    if (!item) return null;

    item.estado = rechazarDefinitivo ? 'RECHAZADO' : 'OBSERVADO';
    item.motivo_observacion = motivo.trim();
    item.observaciones = `${rechazarDefinitivo ? 'RECHAZADO' : 'OBSERVADO'} (${new Date().toISOString().slice(0, 10)}): ${motivo.trim()}`;
    this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));

    const targetSolUser = this.getUsers().find(
      u => u.email.toLowerCase() === (item.tesista_email || '').toLowerCase()
    );
    this.agregarNotificacion({
      codigo_std: 'GEDIPI-SOLICITUD-OBS',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre || 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Tesista',
      destinatario_usuario_id: item.usuario_creado_id || targetSolUser?.id || `solicitud:${item.id}`,
      tipo_documento: 'NOTIFICACION',
      canal: 'Correo Electrónico',
      asunto: `Solicitud de acceso INGENIA UNDC ${item.estado} — ${item.tesista_nombre}`,
      mensaje: `Estimado(a) ${item.tesista_nombre}, su solicitud de creación de cuenta INGENIA UNDC presenta estado ${item.estado}. Motivo: "${motivo.trim()}".`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
    return item;
  }

  // --- Motor de Duplicidad BOT INGENIA UNDC (Actividad 3 — Unificado en src/utils/similitud.ts) ---
  public verificarDuplicidadTitulo(titulo: string): {
    similitud: number;
    tesisCoincidente?: TesisRepositorioReferencia;
    palabrasCoincidentes: string[];
    esDuplicado: boolean;
    mensaje: string;
  } {
    return calcularSimilitudPropuesta(titulo, TESIS_REPOSITORIO_UNDC);
  }

  // --- Transiciones y Flujo Etapa 1 (Actividades 2 a 8) ---
  public actualizarSubactividadEtapa1(expedienteId: string, subactividad: SubactividadEtapa1, comentarios?: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      if (subactividad === 'INGRESADO_STD' || subactividad === 'PENDIENTE_DERIVACION_STD') {
        this.assertPermiso('E1_ENVIAR_SOLICITUD_STD', exp);
      }
      exp.subactividad_etapa1 = subactividad === 'INGRESADO_STD' ? 'PENDIENTE_DERIVACION_STD' : subactividad;
      if (comentarios) exp.comentarios_recientes = comentarios;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
      this.notify();
    }
  }

  public vincularTramiteStdEtapa1Local(expedienteId: string, codigoStdReal: string, fechaIngreso?: string): ExpedienteTitulacion | null {
    const cleanStd = String(codigoStdReal || '').trim();
    if (!cleanStd) {
      throw new Error('Debe ingresar el N° de Trámite STD real emitido por Mesa de Partes Virtual.');
    }
    const list = this.getExpedientes();
    const dup = list.find(
      e =>
        e.id !== expedienteId &&
        String(e.codigo_tramite_std_externo || '').trim().toLowerCase() === cleanStd.toLowerCase()
    );
    if (dup) {
      throw new Error(`El N° de Trámite STD "${cleanStd}" ya se encuentra vinculado a otro expediente.`);
    }
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return null;

    const docs = this.ensureChecklistEtapa1(expedienteId);
    const chk = verificarChecklistEtapa1(docs, exp.es_asesor_externo);
    if (!chk.todosPresentados) {
      throw new Error(chk.motivo || 'Debe cargar los 4 PDFs obligatorios antes de vincular el Trámite STD.');
    }

    const fechaIso = fechaIngreso ? new Date(fechaIngreso).toISOString() : new Date().toISOString();
    exp.codigo_tramite_std_externo = cleanStd;
    exp.codigo_std = cleanStd;
    exp.fecha_ingreso_std_externo = fechaIso;
    exp.estado_std_etapa1 = 'INGRESADO_STD';
    exp.subactividad_etapa1 = 'INGRESADO_STD';
    exp.estado_expediente = 'EN_TRAMITE';
    exp.observacion_std_etapa1 = undefined;
    exp.comentarios_recientes = `Trámite STD N° ${cleanStd} vinculado por el tesista con los 4 PDFs adjuntos. Pendiente de derivación en Mesa de Partes (STD).`;
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: cleanStd,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Mesa de Partes (STD)',
      tipo_documento: 'SOLICITUD',
      canal: 'STD',
      asunto: `Recepción Trámite STD ${cleanStd} — Proyecto ${exp.codigo_proyecto_institucional || exp.id}`,
      mensaje: `El tesista ${exp.tesista_nombre} vinculó el N° de Trámite STD ${cleanStd} con el Cargo de Mesa de Partes Virtual y los 3 requisitos firmados.`,
      leido: false,
      prioridad: 'ALTA'
    });
    this.notify();
    return exp;
  }

  public observarTramiteStdEtapa1Local(expedienteId: string, motivo: string): ExpedienteTitulacion | null {
    const currentUser = this.getCurrentUser();
    if (!hasRoleAllowed(currentUser.rol, ['Mesa de Partes (STD)'])) {
      throw new Error('Permiso denegado: Solo Mesa de Partes (STD) puede observar la recepción del Trámite STD.');
    }
    const cleanMotivo = String(motivo || '').trim();
    if (!cleanMotivo) {
      throw new Error('Debe indicar el motivo de la observación de Mesa de Partes.');
    }
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return null;

    exp.estado_std_etapa1 = 'OBSERVADO_STD';
    exp.subactividad_etapa1 = 'OBSERVADO_STD';
    exp.estado_expediente = 'OBSERVADO';
    exp.observacion_std_etapa1 = cleanMotivo;
    exp.comentarios_recientes = `Observado por Mesa de Partes (STD): ${cleanMotivo}`;
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_tramite_std_externo || exp.codigo_proyecto_institucional || exp.id,
      origen_rol: 'Mesa de Partes (STD)',
      origen_nombre: currentUser.nombre || 'Mesa de Partes (STD)',
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `Trámite STD Observado — ${exp.codigo_proyecto_institucional || exp.id}`,
      mensaje: `Mesa de Partes (STD) observó el trámite: ${cleanMotivo}. Corrija el N° STD o reemplace el PDF y vuelva a enviar.`,
      leido: false,
      prioridad: 'ALTA'
    });
    this.notify();
    return exp;
  }

  public derivarExpedienteSTD(expedienteId: string, origenRol: RolUsuario, destinoRol: RolUsuario, mensaje: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      const docs = this.getDocumentosPorExpediente(expedienteId);
      const extraDocs = docs.length > 0 || exp.requiere_checklist_etapa1 ? docs : undefined;
      this.assertPermiso('E1_DERIVAR_STD', exp, { documentos: extraDocs });
      exp.estado_expediente = 'EN_TRAMITE';
      exp.estado_std_etapa1 = 'DERIVADO_A_UI';
      exp.subactividad_etapa1 = 'DERIVADO_UNIDAD';
      exp.comentarios_recientes = `Derivado por Mesa de Partes (STD) a la Unidad de Investigación. Proveído: ${mensaje}`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_tramite_std_externo || exp.codigo_std || exp.codigo_proyecto_institucional || exp.id,
        origen_rol: origenRol,
        origen_nombre: 'Especialista Mesa de Partes STD',
        destino_rol: destinoRol,
        tipo_documento: 'OFICIO',
        canal: 'STD',
        asunto: `Derivación de Expediente ${exp.codigo_tramite_std_externo || exp.codigo_std} para verificación y designación de asesor`,
        mensaje: mensaje,
        leido: false,
        prioridad: 'ALTA'
      });
      this.notify();
    }
  }

  public emitirInformeTecnico(expedienteId: string, informe: InformeTecnicoData) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      const docs = this.getDocumentosPorExpediente(expedienteId);
      const extraDocs = docs.length > 0 || exp.requiere_checklist_etapa1 ? docs : undefined;
      this.assertPermiso('E1_INFORME_TECNICO_ASESOR', exp, { documentos: extraDocs });
      exp.informe_tecnico_data = informe;

      if (informe.pronunciamiento !== 'PROCEDENTE') {
        exp.estado_expediente = 'OBSERVADO';
        exp.subactividad_etapa1 = 'OBSERVADO_UI';
        exp.comentarios_recientes = `Informe Técnico N° ${informe.numero_informe} emitido con pronunciamiento ${informe.pronunciamiento}. Devuelto al Tesista para subsanar observaciones antes de elevar a Decanato.`;
        this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Unidad de Investigación',
          origen_nombre: 'Dra. Elizabeth Ramos Huamán',
          destino_rol: 'Tesista',
          destinatario_usuario_id: exp.tesista_id,
          tipo_documento: 'INFORME_TECNICO',
          canal: 'Ambos',
          asunto: `Informe Técnico N° ${informe.numero_informe} (${informe.pronunciamiento}) — Subsanación Requerida (${exp.codigo_std})`,
          mensaje: `La Unidad de Investigación emitió el Informe Técnico N° ${informe.numero_informe} con pronunciamiento ${informe.pronunciamiento}: "${informe.analisis_viabilidad}". Subsane las observaciones en INGENIA UNDC para continuar el trámite.`,
          leido: false,
          prioridad: 'URGENTE'
        });
        this.notify();
        return;
      }

      exp.estado_expediente = 'EN_TRAMITE';
      exp.subactividad_etapa1 = 'PENDIENTE_RD_ASESOR';
      exp.comentarios_recientes = `Informe Técnico N° ${informe.numero_informe} emitido con pronunciamiento ${informe.pronunciamiento}. Elevado a Decanato para emisión de Resolución.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Decanato',
        tipo_documento: 'INFORME_TECNICO',
        canal: 'Ambos',
        asunto: `Informe Técnico N° ${informe.numero_informe}: Procedencia de Asesoría de Tesis - ${exp.codigo_std}`,
        mensaje: `La Unidad concluye favorablemente sobre la designación del docente asesor y eleva el expediente al Despacho Decanal para la emisión de la Resolución Decanal correspondiente.`,
        leido: false,
        prioridad: 'ALTA'
      });
      this.notify();
    }
  }

  public emitirResolucionAsesor(expedienteId: string, resolucion: ResolucionDecanalData) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      this.assertPermiso('E1_EMITIR_RD_ASESOR', exp);
      exp.resolucion_asesor_data = resolucion;
      exp.resolucion_asesor_nro = resolucion.numero_resolucion;
      exp.subactividad_etapa1 = 'RESOLUCION_EMITIDA';
      exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida y firmada digitalmente por el Decano. Pendiente de derivación administrativa a la Unidad de Investigación.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
      this.notify();
    }
  }

  /**
   * Actividad 1.7b - Decanato deriva administrativamente la RD de Asesor hacia la Unidad de Investigación
   */
  public derivarResolucionAsesorAUnidad(
    expedienteId: string,
    payload?: { cargoStd?: string; proveido?: string }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp || !exp.resolucion_asesor_data) return;
    this.assertPermiso('E1_DERIVAR_RD_UI', exp);

    const currentUser = this.getCurrentUser();
    const ahoraIso = new Date().toISOString();
    const cargoStd = payload?.cargoStd || `CARGO-DEC-${exp.codigo_std}`;
    const proveido =
      payload?.proveido ||
      `Pase a la Unidad de Investigación adjuntando la Resolución Decanal original (${exp.resolucion_asesor_data.numero_resolucion}) firmada para su registro de recepción y notificación al tesista y asesor designado.`;

    exp.resolucion_asesor_data = {
      ...exp.resolucion_asesor_data,
      fecha_derivacion_ui: ahoraIso,
      codigo_cargo_derivacion_decano: cargoStd,
      proveido_derivacion_decano: proveido,
      derivado_a_ui_por: currentUser?.nombre || 'Decano FIA'
    };
    exp.subactividad_etapa1 = 'RD_ASESOR_DERIVADA_UI';
    exp.comentarios_recientes = `Decanato derivó la ${exp.resolucion_asesor_data.numero_resolucion} a la Unidad de Investigación (Cargo: ${cargoStd}). Pendiente de recepción formal.`;
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Decanato',
      origen_nombre: currentUser?.nombre || 'Dr. Fernando Morales Bustamante',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Derivación de ${exp.resolucion_asesor_data.numero_resolucion}: Designación Oficial de Asesor (${cargoStd})`,
      mensaje: `${proveido} (Expediente ${exp.codigo_std})`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: exp.resolucion_asesor_data.archivo_pdf_url
    });
    this.notify();
  }

  /**
   * Actividad 1.8a - La Unidad de Investigación recibe la RD de Asesor y registra formalmente su recepción
   */
  public recepcionarResolucionAsesorUnidad(
    expedienteId: string,
    payload?: { cargoStd?: string; proveido?: string }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp || !exp.resolucion_asesor_data) return;
    this.assertPermiso('E1_RECEPCIONAR_RD_UI', exp);

    const currentUser = this.getCurrentUser();
    const ahoraIso = new Date().toISOString();
    const cargoRecepcion = payload?.cargoStd || `REC-UI-${exp.codigo_std}`;
    const proveido =
      payload?.proveido ||
      `Recepcionada la Resolución Decanal ${exp.resolucion_asesor_data.numero_resolucion} en la Unidad de Investigación. Lista para notificación individual al tesista y asesor.`;

    exp.resolucion_asesor_data = {
      ...exp.resolucion_asesor_data,
      recepcionada_ui: true,
      fecha_recepcion_ui: ahoraIso,
      usuario_receptor_ui: currentUser?.nombre || 'Directora de Unidad de Investigación',
      codigo_cargo_recepcion_ui: cargoRecepcion,
      proveido_recepcion_ui: proveido
    };
    exp.subactividad_etapa1 = 'RD_ASESOR_RECEPCIONADA_UI';
    exp.comentarios_recientes = `Unidad de Investigación registró recepción formal (${cargoRecepcion}) de ${exp.resolucion_asesor_data.numero_resolucion}. Lista para envío al tesista y asesor.`;
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    const reg = this.getResolucionFirmadaPorExpediente(exp.id, 'paso-d1');
    if (reg) {
      this.guardarResolucionFirmadaDecanato({
        ...reg,
        recepcionadoUi: true,
        fechaRecepcionUi: ahoraIso,
        usuarioReceptorUi: currentUser?.nombre || 'Unidad de Investigación',
        proveidoRecepcionUi: proveido,
        codigoCargoStd: cargoRecepcion
      });
    }

    this.notify();
  }

  public notificarResolucionYPasarEtapa2(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      this.assertPermiso('E1_NOTIFICAR_PASE_ETAPA2', exp);
      const nroRd = exp.resolucion_asesor_nro || exp.resolucion_asesor_data?.numero_resolucion || 'RD de Designación de Asesor';
      const pdfUrl = exp.resolucion_asesor_data?.archivo_pdf_url;

      exp.subactividad_etapa1 = 'NOTIFICADO_ETAPA2';
      exp.etapa_actual = 2; // Transición reglamentaria a Etapa 2
      exp.subactividad_etapa2 = exp.subactividad_etapa2 || 'SUBIDA_PROYECTO';
      exp.turno_rol = 'Tesista';
      exp.turno_descripcion = 'Subir el Proyecto de Tesis (Anteproyecto PDF) en Etapa 2 para revisión y Visto Bueno (V°B°) del Asesor.';
      exp.comentarios_recientes = `Resolución de Asesor (${nroRd}) notificada oficialmente al tesista y asesor designado. El expediente avanza a Etapa 2: Anteproyecto y Solicitud de Jurado.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      // Notificación individualizada al Tesista titular adjuntando PDF original de la RD
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Tesista',
        destinatario_usuario_id: exp.tesista_id,
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `Resolución Decanal ${nroRd}: Designación de Asesor (${exp.codigo_std})`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, la Unidad de Investigación le remite oficialmente la ${nroRd} que designa a ${exp.asesor_nombre} como su Asesor Principal. Ya puede visualizar/descargar el PDF original e iniciar la Etapa 2 subiendo su anteproyecto.`,
        leido: false,
        prioridad: 'URGENTE',
        documento_url: pdfUrl
      });

      // Notificación individualizada al Asesor designado adjuntando PDF original de la RD
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Asesor / Coasesor',
        destinatario_usuario_id: exp.asesor_id,
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `Designación Oficial como Asesor (${nroRd}) - ${exp.tesista_nombre}`,
        mensaje: `Estimado(a) ${exp.asesor_nombre}, mediante ${nroRd} ha sido oficializado como Asesor Principal de la tesis de ${exp.tesista_nombre}. Puede descargar el PDF original de su resolución en su portal INGENIA UNDC.`,
        leido: false,
        prioridad: 'ALTA',
        documento_url: pdfUrl
      });

      this.notify();
    }
  }

  // =========================================================================
  // --- METODOS ETAPA 2: REGISTRO DE PROYECTO Y SOLICITUD DE JURADO ---
  // =========================================================================

  /**
   * Actividad 2.1 - Visto Bueno (V°B°) del Asesor al Proyecto de Tesis
   */
  public emitirVboAsesorProyecto(
    expedienteId: string,
    comentarios: string,
    aprobado: boolean = true
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_VBO_ASESOR', exp);

    const currentUser = this.getCurrentUser();
    if (
      currentUser?.rol === 'Asesor / Coasesor' &&
      exp.asesor_id &&
      exp.asesor_id !== currentUser.id &&
      exp.coasesor_id !== currentUser.id &&
      exp.asesor_nombre.toLowerCase() !== currentUser.nombre.toLowerCase()
    ) {
      throw new Error(
        `Acceso denegado: Solo el asesor titular designado (${exp.asesor_nombre}) puede emitir el Visto Bueno sobre este anteproyecto.`
      );
    }

    const fechaHoy = new Date().toISOString();
    exp.vbo_asesor_proyecto = {
      emitido: aprobado,
      fecha: fechaHoy,
      comentarios: comentarios,
      firma_digital: `Firma Digital Oficial: ${exp.asesor_nombre} (UNDC)`
    };

    exp.subactividad_etapa2 = 'REVISION_VBO_ASESOR';
    exp.turno_rol = 'Tesista';
    exp.turno_descripcion = aprobado
      ? 'Descargar el FUT de Solicitud de Jurado e ingresarlo por Mesa de Partes Virtual.'
      : 'Subsanar observaciones del Asesor y volver a subir el Anteproyecto PDF.';
    exp.comentarios_recientes = aprobado
      ? `El Asesor ${exp.asesor_nombre} otorgó el Visto Bueno (V°B°) formal al Proyecto de Tesis. El tesista debe presentar ahora el FUT por Mesa de Partes (STD) solicitando Jurado Evaluador.`
      : `El Asesor ${exp.asesor_nombre} formuló observaciones al borrador de Proyecto. Se requiere nueva versión corregida y V°B° antes de tramitar el FUT.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD y correo al Tesista titular
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Asesor / Coasesor',
      origen_nombre: exp.asesor_nombre,
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: aprobado
        ? `¡Visto Bueno Otorgado al Proyecto! (${exp.codigo_std})`
        : `Observaciones al Proyecto de Tesis (${exp.codigo_std})`,
      mensaje: aprobado
        ? `Estimado(a) ${exp.tesista_nombre}, he revisado su Proyecto de Tesis y confirmo mi V°B° formal. Proceda a presentar su FUT por Mesa de Partes (STD) solicitando designación de Jurado Evaluador.`
        : `Estimado(a) ${exp.tesista_nombre}, he registrado las siguientes observaciones a su proyecto: ${comentarios}.`,
      leido: false,
      prioridad: aprobado ? 'ALTA' : 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 2.1b - Validación de Similitud Turnitin por Unidad de Investigación (<= 20% RCO 503-2025)
   */
  public validarSimilitudEtapa2UI(
    expedienteId: string,
    porcentajeSimilitud?: number,
    observaciones?: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    const pct =
      porcentajeSimilitud ??
      exp.validacion_bot_duplicidad?.similitud_porcentaje ??
      exp.reporte_antiplagio_data?.similitud_porcentaje ??
      8.5;
    this.assertPermiso('E2_VALIDAR_SIMILITUD_UI', exp, { porcentajeSimilitud: pct });

    exp.similitud_validada_ui = true;
    exp.validacion_bot_duplicidad = {
      similitud_porcentaje: pct,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: new Date().toISOString()
    };
    exp.subactividad_etapa2 = 'BOT_ANTIPLAGIO_COMPLETO';
    exp.comentarios_recientes = `Unidad de Investigación validó conformidad de similitud (${pct}% <= ${getUmbralSimilitudPorModalidad(exp.modalidad_titulacion)}%). ${observaciones || 'Habilitado para solicitud de Jurado Evaluador.'}`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: `Similitud Turnitin Conforme (${pct}%) - Habilitada Solicitud de Jurado`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, la Unidad de Investigación validó su porcentaje de similitud (${pct}%). Ya puede registrar el FUT de Solicitud de Jurado Evaluador en Mesa de Partes (STD).`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.1 (Tesista) - Subir archivo PDF del Proyecto con V°B° del Asesor
   */
  public subirProyectoTesista(
    expedienteId: string,
    archivoNombre: string,
    tamanoMb: number = 3.4,
    metadata?: {
      url?: string;
      hashSha256?: string;
      sizeBytes?: number;
      storedInBackend?: boolean;
      notificarAsesor?: boolean;
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) {
      throw new Error(`No se encontró el expediente (${expedienteId}) para asociar el archivo.`);
    }
    this.assertPermiso('E2_SUBIR_PROYECTO', exp);

    const ahoraIso = new Date().toISOString();
    const resolvedUrl = metadata?.url || '';
    if (!resolvedUrl) {
      throw new Error('No se recibió una URL real del archivo PDF cargado.');
    }

    // Si existía un V°B° o FUT de una versión anterior del anteproyecto, invalidar para exigir nueva revisión
    if (exp.proyecto_url && exp.proyecto_url !== resolvedUrl && exp.vbo_asesor_proyecto?.emitido) {
      exp.vbo_asesor_proyecto = undefined;
    }

    exp.proyecto_url = resolvedUrl;
    exp.proyecto_nombre = archivoNombre;
    exp.proyecto_fecha_subida = ahoraIso;
    if (metadata?.hashSha256) exp.proyecto_hash_sha256 = metadata.hashSha256;
    if (metadata?.sizeBytes !== undefined) exp.proyecto_tamano_bytes = metadata.sizeBytes;
    if (exp.etapa_actual === 2) {
      exp.turno_rol = 'Asesor / Coasesor';
      exp.turno_descripcion = 'Revisar el Anteproyecto PDF cargado por el tesista y otorgar Visto Bueno (V°B°).';
      exp.subactividad_etapa2 = 'REVISION_VBO_ASESOR';
    }

    const prevArchivos = (exp.archivos_reales_subidos || []).filter(
      a => !(a.categoria === 'PROYECTO_TESIS_ETAPA2' && a.nombre === archivoNombre)
    );
    exp.archivos_reales_subidos = [
      ...prevArchivos,
      {
        nombre: archivoNombre,
        url: resolvedUrl,
        categoria: 'PROYECTO_TESIS_ETAPA2',
        fecha: ahoraIso,
        hashSha256: metadata?.hashSha256,
        sizeBytes: metadata?.sizeBytes,
        mimeType: 'application/pdf',
        origen: metadata?.storedInBackend === false ? 'LOCAL_OFFLINE' : 'BACKEND'
      }
    ];

    exp.comentarios_recientes = `Archivo PDF del proyecto registrado (${archivoNombre}, ${tamanoMb} MB${
      metadata?.hashSha256 ? `, SHA-256: ${metadata.hashSha256.slice(0, 12)}...` : ''
    }).`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    if (metadata?.notificarAsesor) {
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Tesista',
        origen_nombre: exp.tesista_nombre,
        destino_rol: 'Asesor / Coasesor',
        tipo_documento: 'SOLICITUD',
        canal: 'Ambos',
        asunto: `Anteproyecto cargado para V°B° (${exp.codigo_std})`,
        mensaje: `El tesista cargó ${archivoNombre} (${tamanoMb} MB) para revisión y V°B° metodológico.`,
        leido: false,
        prioridad: 'ALTA'
      });
    }

    this.notify();
  }

  /**
   * Actividad 2.2 - Tesista ingresa Solicitud de Designación de Jurado con FUT ante Mesa de Partes (STD)
   */
  public solicitarJuradoMesaPartesSTD(
    expedienteId: string,
    petitorio: string = 'Solicito conformación y designación oficial de Jurado Evaluador para el Proyecto de Tesis aprobado por mi Asesor.',
    futMetadata?: {
      url: string;
      filename: string;
      hashSha256?: string;
      codigoFut?: string;
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_SOLICITAR_JURADO_STD', exp);

    if (!futMetadata?.url) {
      throw new Error('Debe adjuntar o generar el documento PDF oficial del FUT antes de enviarlo a Mesa de Partes.');
    }

    const ahoraIso = new Date().toISOString();
    const codigoFut = futMetadata.codigoFut || `FUT-${exp.codigo_std}`;
    exp.fut_jurado_url = futMetadata.url;
    exp.fut_jurado_nombre = futMetadata.filename;
    exp.fut_jurado_hash_sha256 = futMetadata.hashSha256;
    exp.solicitud_jurado_fut_data = {
      codigo_fut: codigoFut,
      petitorio: petitorio.trim(),
      fecha_ingreso: ahoraIso,
      solicitante_id: exp.tesista_id,
      solicitante_nombre: exp.tesista_nombre,
      archivo_pdf_url: futMetadata.url,
      archivo_pdf_nombre: futMetadata.filename,
      hash_pdf_sha256: futMetadata.hashSha256,
      derivado_a_ui: false
    };
    exp.subactividad_etapa2 = 'FUT_INGRESADO_STD';
    exp.comentarios_recientes = `FUT (${codigoFut}) registrado formalmente por el tesista en Mesa de Partes (STD). En espera de recepción y derivación por Mesa de Partes.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD únicamente hacia Mesa de Partes (STD) adjuntando PDF real del FUT
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Mesa de Partes (STD)',
      tipo_documento: 'FUT',
      canal: 'STD',
      asunto: `Ingreso FUT (${codigoFut}): Solicitud de Jurado Evaluador - ${exp.codigo_std}`,
      mensaje: `El tesista ${exp.tesista_nombre} presenta FUT solicitando designación de Jurado Evaluador con V°B° previo de su Asesor (${exp.asesor_nombre}). Petitorio: ${petitorio.trim()}`,
      leido: false,
      prioridad: 'ALTA',
      documento_url: futMetadata.url
    });

    this.notify();
  }

  /**
   * Actividad 2.2b - Mesa de Partes (STD) recepciona el FUT de Solicitud de Jurados y lo deriva a la Unidad/Comité
   */
  public recepcionarDerivarFutJuradoMesaPartes(
    expedienteId: string,
    payload?: { cargoRecepcion?: string; proveido?: string }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp || !exp.solicitud_jurado_fut_data) return;
    this.assertPermiso('E2_RECEPCIONAR_DERIVAR_FUT_MP', exp);

    const currentUser = this.getCurrentUser();
    const ahoraIso = new Date().toISOString();
    const cargo = payload?.cargoRecepcion || `MP-STD-JUR-${exp.codigo_std}`;
    const proveido =
      payload?.proveido ||
      `FUT recepcionado en Mesa de Partes Virtual con V°B° de Asesor verificado. Se deriva el expediente ${exp.codigo_std} para validación de similitud y designación de terna de jurados.`;

    exp.solicitud_jurado_fut_data = {
      ...exp.solicitud_jurado_fut_data,
      cargo_recepcion_mp: cargo,
      fecha_recepcion_mp: ahoraIso,
      receptor_mp: currentUser?.nombre || 'Especialista Mesa de Partes STD',
      proveido_derivacion_mp: proveido,
      derivado_a_ui: true
    };
    exp.subactividad_etapa2 = 'FUT_DERIVADO_UI';
    exp.comentarios_recientes = `Mesa de Partes (STD) recepcionó y derivó el FUT (${cargo}) para trámite de designación de jurados.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Mesa de Partes (STD)',
      origen_nombre: currentUser?.nombre || 'Mesa de Partes UNDC',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'FUT',
      canal: 'Ambos',
      asunto: `Derivación FUT de Jurado Evaluador (${cargo}) - ${exp.codigo_std}`,
      mensaje: proveido,
      leido: false,
      prioridad: 'ALTA',
      documento_url: exp.solicitud_jurado_fut_data.archivo_pdf_url
    });

    this.notify();
  }

  /**
   * Actividad 2.3 - Unidad de Investigación deriva expediente al Comité de Investigación vía STD
   */
  public derivarComiteInvestigacionSTD(
    expedienteId: string,
    proveido: string = 'Pase al Comité de Investigación de la Facultad para propuesta reglamentaria de terna de Jurados Evaluadores (Presidente, Secretario, Vocal).'
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_DERIVAR_COMITE', exp);

    exp.subactividad_etapa2 = 'SESION_COMITE_TERNA';
    exp.comentarios_recientes = `Derivado por la Unidad de Investigación al Comité de Investigación mediante Proveído STD: "${proveido}".`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Comité de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'STD',
      asunto: `Proveído STD ${exp.codigo_std}: Solicitud de Terna de Jurado Evaluador`,
      mensaje: proveido,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 2.4 - Comité de Investigación sesiona y propone Terna de Jurados Evaluadores
   * (Valida incompatibilidades reglamentarias: Asesor/Coasesor no pueden ser jurados — Art. 42)
   */
  public proponerTernaComite(
    expedienteId: string,
    actaData: ActaComiteData,
    posgradoExtra?: {
      esPosgrado?: boolean;
      vocal2?: { id: string; nombre: string };
      vocal3?: { id: string; nombre: string };
      accesitario2?: { id: string; nombre: string };
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    const catalogoVivo = this.getCatalogoDocentes();
    this.assertPermiso('E2_PROPONER_TERNA_COMITE', exp, { actaData, catalogoDocentes: catalogoVivo });

    const normalizeStr = (val?: string) => normalizePersonName(val);
    const users = this.getUsers();
    const asesorUser = users.find(u => u.id === exp.asesor_id);
    const coasesorUser = exp.coasesor_id ? users.find(u => u.id === exp.coasesor_id) : undefined;
    const prevJurado = this.getJuradoByExpedienteId(expedienteId);
    const existingIdsInThisExp = new Set<string>(
      [
        prevJurado?.presidente_id,
        prevJurado?.secretario_id,
        prevJurado?.vocal_id,
        prevJurado?.vocal_2_id,
        prevJurado?.vocal_3_id
      ].filter(Boolean) as string[]
    );

    const allSlots = [
      { cargo: 'Presidente', miembro: actaData.presidente },
      { cargo: 'Secretario', miembro: actaData.secretario },
      { cargo: 'Vocal', miembro: actaData.vocal },
      { cargo: 'Accesitario 1', miembro: actaData.accesitario },
      ...(posgradoExtra?.esPosgrado
        ? [
            { cargo: 'Vocal 2', miembro: posgradoExtra.vocal2 },
            { cargo: 'Vocal 3', miembro: posgradoExtra.vocal3 },
            { cargo: 'Accesitario 2', miembro: posgradoExtra.accesitario2 }
          ]
        : [])
    ].filter(s => s.miembro && (s.miembro.id || s.miembro.nombre)) as {
      cargo: string;
      miembro: { id: string; nombre: string; categoria?: string; renacyt?: boolean };
    }[];

    const seenCanonical = new Map<string, string>();
    const docentesSeleccionados = allSlots.map(({ cargo, miembro }) => {
      const catalogo = catalogoVivo.find(
        d => d.id === miembro.id || d.usuario_id === miembro.id || normalizeStr(d.nombre) === normalizeStr(miembro.nombre)
      );
      const usuario = users.find(
        u =>
          u.id === miembro.id ||
          (catalogo?.usuario_id && u.id === catalogo.usuario_id) ||
          normalizeStr(u.nombre) === normalizeStr(miembro.nombre)
      );
      const canonicalKey = catalogo?.id || usuario?.id || miembro.id || normalizeStr(miembro.nombre);

      if (seenCanonical.has(canonicalKey)) {
        throw new Error(
          `Terna inválida: El docente "${miembro.nombre}" se encuentra repetido entre ${seenCanonical.get(canonicalKey)} y ${cargo}.`
        );
      }
      seenCanonical.set(canonicalKey, cargo);

      if (cargo === 'Presidente' && (miembro.categoria === 'Auxiliar' || catalogo?.categoria === 'Auxiliar')) {
        throw new Error(
          `Art. 25 Reglamento UNDC: El docente "${miembro.nombre}" posee categoría Auxiliar y no puede presidir el Jurado Evaluador.`
        );
      }

      if (catalogo) {
        if (catalogo.disponible === false) {
          throw new Error(
            `Docente NO DISPONIBLE: "${catalogo.nombre}" no puede ser asignado (${catalogo.motivo_indisponibilidad || 'No disponible en catálogo vigente'}).`
          );
        }
        const alreadyInExp =
          existingIdsInThisExp.has(catalogo.id) ||
          Boolean(catalogo.usuario_id && existingIdsInThisExp.has(catalogo.usuario_id));
        const effectiveCount = alreadyInExp ? Math.max(0, catalogo.jurados_activos - 1) : catalogo.jurados_activos;
        const tope = catalogo.tope_jurados ?? 5;
        if (!cargo.startsWith('Accesitario') && effectiveCount >= tope) {
          throw new Error(
            `Tope de carga superado: "${catalogo.nombre}" ya registra ${catalogo.jurados_activos}/${tope} jurados activos.`
          );
        }
      }

      return { cargo, miembro, catalogo, usuario };
    });

    const esIncompatibleConDocente = (
      targetId?: string,
      targetNombre?: string,
      targetUser?: Usuario
    ): boolean => {
      if (!targetId && !targetNombre && !targetUser) return false;
      const normTargetNombre = normalizeStr(targetNombre || targetUser?.nombre);
      const targetDni = targetUser?.dni || (targetUser as any)?.codigo_dni;
      const targetEmail = targetUser?.email?.toLowerCase().trim();

      return docentesSeleccionados.some(({ miembro, catalogo, usuario }) => {
        if (
          targetId &&
          (miembro.id === targetId || catalogo?.id === targetId || catalogo?.usuario_id === targetId || usuario?.id === targetId)
        ) {
          return true;
        }
        if (targetDni && (catalogo?.dni === targetDni || usuario?.dni === targetDni || (usuario as any)?.codigo_dni === targetDni)) {
          return true;
        }
        if (targetEmail && (catalogo?.email.toLowerCase().trim() === targetEmail || usuario?.email.toLowerCase().trim() === targetEmail)) {
          return true;
        }
        const normMiembro = normalizeStr(miembro.nombre);
        const normCatalogo = normalizeStr(catalogo?.nombre);
        const normUsuario = normalizeStr(usuario?.nombre);
        if (normTargetNombre && (normMiembro === normTargetNombre || normCatalogo === normTargetNombre || normUsuario === normTargetNombre)) {
          return true;
        }
        return false;
      });
    };

    const idsSeleccionados = allSlots.map(s => s.miembro.id);
    if (
      idsSeleccionados.includes(exp.asesor_id) ||
      (exp.coasesor_id && idsSeleccionados.includes(exp.coasesor_id)) ||
      esIncompatibleConDocente(exp.asesor_id, exp.asesor_nombre, asesorUser) ||
      (exp.coasesor_id || exp.coasesor_nombre
        ? esIncompatibleConDocente(exp.coasesor_id, exp.coasesor_nombre, coasesorUser)
        : false)
    ) {
      throw new Error(
        `Incompatibilidad detectada: El Asesor o Coasesor del proyecto no puede formar parte del Jurado Evaluador (Art. 42 Reglamento de Grados y Títulos UNDC).`
      );
    }

    const resolveCanonicalId = (m?: { id: string; nombre: string }) => {
      if (!m) return undefined;
      const ident = this.resolverIdentidadDocente(m.id, m.nombre);
      return ident.canonicalUserId || ident.canonicalDocId || m.id;
    };

    const canonicalActa: ActaComiteData = {
      ...actaData,
      presidente: {
        ...actaData.presidente,
        id: resolveCanonicalId(actaData.presidente) || actaData.presidente.id
      },
      secretario: {
        ...actaData.secretario,
        id: resolveCanonicalId(actaData.secretario) || actaData.secretario.id
      },
      vocal: {
        ...actaData.vocal,
        id: resolveCanonicalId(actaData.vocal) || actaData.vocal.id
      },
      accesitario: {
        ...actaData.accesitario,
        id: resolveCanonicalId(actaData.accesitario) || actaData.accesitario.id
      }
    };

    exp.acta_comite_data = canonicalActa;
    exp.subactividad_etapa2 = 'RESOLUCION_DECANATO_JURADOS';
    exp.comentarios_recientes = `Acta de Sesión N° ${canonicalActa.numero_acta} aprobada. Terna propuesta: Pres. ${canonicalActa.presidente.nombre}, Sec. ${canonicalActa.secretario.nombre}, Voc. ${canonicalActa.vocal.nombre} (Acc. ${canonicalActa.accesitario.nombre}). Elevado a Decanato para emisión de Resolución.`;

    // Sincronizar también en jurados_asignados con identidad canónica y accesitario
    const juradosList = this.getJurados();
    const jurIdx = juradosList.findIndex(j => j.expediente_id === exp.id);
    const baseJur: JuradosAsignados = {
      ...(jurIdx >= 0 ? juradosList[jurIdx] : {}),
      id: jurIdx >= 0 ? juradosList[jurIdx].id || `jur-${exp.id}` : `jur-${exp.id}`,
      expediente_id: exp.id,
      presidente_id: canonicalActa.presidente.id,
      presidente_nombre: canonicalActa.presidente.nombre,
      secretario_id: canonicalActa.secretario.id,
      secretario_nombre: canonicalActa.secretario.nombre,
      vocal_id: canonicalActa.vocal.id,
      vocal_nombre: canonicalActa.vocal.nombre,
      accesitario_1_id: canonicalActa.accesitario.id,
      accesitario_1_nombre: canonicalActa.accesitario.nombre,
      es_jurado_posgrado: Boolean(posgradoExtra?.esPosgrado),
      vocal_2_id: posgradoExtra?.esPosgrado ? resolveCanonicalId(posgradoExtra.vocal2) : undefined,
      vocal_2_nombre: posgradoExtra?.esPosgrado ? posgradoExtra.vocal2?.nombre : undefined,
      vocal_3_id: posgradoExtra?.esPosgrado ? resolveCanonicalId(posgradoExtra.vocal3) : undefined,
      vocal_3_nombre: posgradoExtra?.esPosgrado ? posgradoExtra.vocal3?.nombre : undefined,
      accesitario_2_id: posgradoExtra?.esPosgrado ? resolveCanonicalId(posgradoExtra.accesitario2) : undefined,
      accesitario_2_nombre: posgradoExtra?.esPosgrado ? posgradoExtra.accesitario2?.nombre : undefined,
      resolucion_jurado: jurIdx >= 0 ? juradosList[jurIdx].resolucion_jurado || `PROPUESTA-${canonicalActa.numero_acta}` : `PROPUESTA-${canonicalActa.numero_acta}`,
      dictamen_presidente: jurIdx >= 0 ? juradosList[jurIdx].dictamen_presidente || 'PENDIENTE' : 'PENDIENTE',
      dictamen_secretario: jurIdx >= 0 ? juradosList[jurIdx].dictamen_secretario || 'PENDIENTE' : 'PENDIENTE',
      dictamen_vocal: jurIdx >= 0 ? juradosList[jurIdx].dictamen_vocal || 'PENDIENTE' : 'PENDIENTE',
      fecha_asignacion: new Date().toISOString()
    };
    if (jurIdx >= 0) {
      juradosList[jurIdx] = baseJur;
    } else {
      juradosList.push(baseJur);
    }

    this.safeSetItem(STORAGE_KEYS.JURADOS, juradosList);
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    // Notificación a Decanato
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Comité de Investigación',
      origen_nombre: canonicalActa.firma_presidente_comite || 'Dr. Manuel Antonio Zegarra Cuya (Presidente CI)',
      destino_rol: 'Decanato',
      tipo_documento: 'ACTA',
      canal: 'Ambos',
      asunto: `Elevación de Acta N° ${canonicalActa.numero_acta}: Terna de Jurados Evaluadores (${exp.codigo_std})`,
      mensaje: `El Comité de Investigación remite el Acta de Sesión con la designación de los docentes evaluadores conforme a categorías reglamentarias y verificación de disponibilidad en catálogo. Se solicita expedir la Resolución Decanal correspondiente.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  public proponerTernaJuradosComite(expedienteId: string, actaData: ActaComiteData) {
    return this.proponerTernaComite(expedienteId, actaData);
  }

  /**
   * Actividad 2.5 - Decanato oficializa Jurado Evaluador mediante Resolución Decanal
   */
  public emitirResolucionJuradosDecanato(
    expedienteId: string,
    resolucion: ResolucionDecanalData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_EMITIR_RD_JURADOS', exp);

    exp.resolucion_jurados_data = resolucion;
    exp.resolucion_jurado_nro = resolucion.numero_resolucion;
    exp.subactividad_etapa2 = 'NOTIFICACION_JURADOS_ETAPA3';
    exp.turno_rol = 'Unidad de Investigación';
    exp.turno_descripcion = `Recepcionar la ${resolucion.numero_resolucion} emitida por Decanato y remitir de oficio el proyecto a los 3 Jurados Evaluadores (Etapa 3).`;
    exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida y firmada digitalmente, oficializando la comisión de Jurados Evaluadores.`;

    // Sincronizar o crear registro en INITIAL_JURADOS
    const juradosList = this.getJurados();
    let juradoReg = juradosList.find(j => j.expediente_id === expedienteId);

    const presidenteInfo = exp.acta_comite_data?.presidente || {
      id: 'user-jurado-pres',
      nombre: 'Dr. Roberto Carlos Flores Díaz'
    };
    const secretarioInfo = exp.acta_comite_data?.secretario || {
      id: 'user-jurado-sec',
      nombre: 'Mg. Ana Belén Solano Vera'
    };
    const vocalInfo = exp.acta_comite_data?.vocal || {
      id: 'user-jurado-voc',
      nombre: 'Dr. Jorge Luis Carrión Prado'
    };
    const accesitarioInfo = exp.acta_comite_data?.accesitario || {
      id: 'user-jurado-acc1',
      nombre: 'Mg. Carmen Rosa Quispe Flores'
    };

    const resolveJurId = (m: { id: string; nombre: string }) => {
      const ident = this.resolverIdentidadDocente(m.id, m.nombre);
      return ident.canonicalUserId || ident.canonicalDocId || m.id;
    };

    const presId = resolveJurId(presidenteInfo);
    const secId = resolveJurId(secretarioInfo);
    const vocId = resolveJurId(vocalInfo);
    const accId = resolveJurId(accesitarioInfo);

    if (juradoReg) {
      juradoReg.resolucion_jurado = resolucion.numero_resolucion;
      juradoReg.presidente_id = presId;
      juradoReg.presidente_nombre = presidenteInfo.nombre;
      juradoReg.secretario_id = secId;
      juradoReg.secretario_nombre = secretarioInfo.nombre;
      juradoReg.vocal_id = vocId;
      juradoReg.vocal_nombre = vocalInfo.nombre;
      juradoReg.accesitario_1_id = juradoReg.accesitario_1_id || accId;
      juradoReg.accesitario_1_nombre = juradoReg.accesitario_1_nombre || accesitarioInfo.nombre;
      juradoReg.dictamen_presidente = 'PENDIENTE';
      juradoReg.dictamen_secretario = 'PENDIENTE';
      juradoReg.dictamen_vocal = 'PENDIENTE';
    } else {
      juradosList.push({
        id: `jur-${exp.id}`,
        expediente_id: exp.id,
        presidente_id: presId,
        presidente_nombre: presidenteInfo.nombre,
        secretario_id: secId,
        secretario_nombre: secretarioInfo.nombre,
        vocal_id: vocId,
        vocal_nombre: vocalInfo.nombre,
        accesitario_1_id: accId,
        accesitario_1_nombre: accesitarioInfo.nombre,
        resolucion_jurado: resolucion.numero_resolucion,
        dictamen_presidente: 'PENDIENTE',
        dictamen_secretario: 'PENDIENTE',
        dictamen_vocal: 'PENDIENTE',
        fecha_asignacion: new Date().toISOString()
      });
    }

    this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD para Unidad de Investigación (solo con URL PDF real si existe)
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Decanato',
      origen_nombre: 'Dr. Fernando Morales Bustamante (Decano)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Resolución Decanal Oficial N° ${resolucion.numero_resolucion}: Oficialización de Jurado Evaluador`,
      mensaje: `Se remite la Resolución Decanal para su recepción y notificación a los miembros de la comisión evaluadora en la plataforma INGENIA UNDC.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: resolucion.archivo_pdf_url || undefined,
      documento_nombre: resolucion.archivo_pdf_nombre || undefined
    });

    this.notify();
  }

  /**
   * Actividad 2.6 - Unidad de Investigación recepciona la Resolución y formaliza el pase a la Etapa 3
   */
  public recepcionarResolucionJuradoYPasarEtapa3(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_NOTIFICAR_PASE_ETAPA3', exp);

    exp.etapa_actual = 3; // Transición reglamentaria a Etapa 3
    exp.subactividad_etapa2 = 'NOTIFICACION_JURADOS_ETAPA3';
    exp.subactividad_etapa3 = 'NOTIFICACION_JURADOS';
    exp.turno_rol = 'Jurado Evaluador';
    exp.turno_descripcion = 'Revisar y emitir dictamen individual del Proyecto de Tesis (Presidente, Secretario y Vocal).';
    exp.comentarios_recientes = `Resolución de Jurado recepcionada. El expediente pasa a Etapa 3: Dictamen de Proyecto. Plazo de 5 días hábiles para inhibición y 15 días hábiles iniciado para el Jurado Evaluador.`;

    const addBusinessDaysIso = (start: Date, businessDays: number): string => {
      const cur = new Date(start.getTime());
      let added = 0;
      while (added < businessDays) {
        cur.setDate(cur.getDate() + 1);
        const day = cur.getDay();
        if (day !== 0 && day !== 6) added++;
      }
      return cur.toISOString().slice(0, 10);
    };

    const ahora = new Date();
    const limiteInhibicion5 = addBusinessDaysIso(ahora, 5);
    const limiteDictamen15 = addBusinessDaysIso(ahora, 15);

    const juradosList = this.getJurados();
    const juradoReg = juradosList.find(j => j.expediente_id === expedienteId);

    const presNombre = juradoReg?.presidente_nombre || exp.acta_comite_data?.presidente.nombre || 'Dr. Roberto Carlos Flores Díaz';
    const secNombre = juradoReg?.secretario_nombre || exp.acta_comite_data?.secretario.nombre || 'Mg. Ana Belén Solano Vera';
    const vocNombre = juradoReg?.vocal_nombre || exp.acta_comite_data?.vocal.nombre || 'Dr. Jorge Luis Carrión Prado';
    const accNombre = juradoReg?.accesitario_1_nombre || exp.acta_comite_data?.accesitario?.nombre;

    const presIdent = this.resolverIdentidadDocente(juradoReg?.presidente_id || exp.acta_comite_data?.presidente?.id, presNombre);
    const secIdent = this.resolverIdentidadDocente(juradoReg?.secretario_id || exp.acta_comite_data?.secretario?.id, secNombre);
    const vocIdent = this.resolverIdentidadDocente(juradoReg?.vocal_id || exp.acta_comite_data?.vocal?.id, vocNombre);
    const accIdent = accNombre
      ? this.resolverIdentidadDocente(juradoReg?.accesitario_1_id || exp.acta_comite_data?.accesitario?.id, accNombre)
      : undefined;

    if (juradoReg) {
      juradoReg.fecha_asignacion = ahora.toISOString();
      juradoReg.fecha_limite_inhibicion_5_dias = limiteInhibicion5;
      juradoReg.fecha_limite_15_dias = limiteDictamen15;
      if (presIdent.canonicalUserId) juradoReg.presidente_id = presIdent.canonicalUserId;
      if (secIdent.canonicalUserId) juradoReg.secretario_id = secIdent.canonicalUserId;
      if (vocIdent.canonicalUserId) juradoReg.vocal_id = vocIdent.canonicalUserId;
      if (accIdent?.canonicalUserId) juradoReg.accesitario_1_id = accIdent.canonicalUserId;
      this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    }

    // Inicializar dictámenes individuales en estado PENDIENTE si aún no existen
    if (!exp.dictamenes_detallados) {
      exp.dictamenes_detallados = {
        presidente: {
          jurado_id: presIdent.canonicalUserId || juradoReg?.presidente_id || 'user-jurado-pres',
          jurado_nombre: presNombre,
          cargo: 'Presidente',
          sentido: 'PENDIENTE',
          criterios: {
            coherencia_titulo_problema: true,
            metodologia_adecuada: true,
            viabilidad_recursos: true,
            referencias_actualizadas: true
          }
        },
        secretario: {
          jurado_id: secIdent.canonicalUserId || juradoReg?.secretario_id || 'user-jurado-sec',
          jurado_nombre: secNombre,
          cargo: 'Secretario',
          sentido: 'PENDIENTE',
          criterios: {
            coherencia_titulo_problema: true,
            metodologia_adecuada: true,
            viabilidad_recursos: true,
            referencias_actualizadas: true
          }
        },
        vocal: {
          jurado_id: vocIdent.canonicalUserId || juradoReg?.vocal_id || 'user-jurado-voc',
          jurado_nombre: vocNombre,
          cargo: 'Vocal',
          sentido: 'PENDIENTE',
          criterios: {
            coherencia_titulo_problema: true,
            metodologia_adecuada: true,
            viabilidad_recursos: true,
            referencias_actualizadas: true
          }
        }
      };
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    const rdPdfUrl = exp.resolucion_jurados_data?.archivo_pdf_url || exp.proyecto_url || undefined;
    const rdPdfNombre =
      exp.resolucion_jurados_data?.archivo_pdf_nombre ||
      (exp.resolucion_jurado_nro ? `${exp.resolucion_jurado_nro}.pdf` : undefined);

    // Notificaciones individuales dirigidas a cada miembro designado del Jurado Evaluador
    const destinatariosJurado = [
      { cargo: 'Presidente', nombre: presNombre, userId: presIdent.canonicalUserId },
      { cargo: 'Secretario', nombre: secNombre, userId: secIdent.canonicalUserId },
      { cargo: 'Vocal', nombre: vocNombre, userId: vocIdent.canonicalUserId },
      ...(accNombre ? [{ cargo: 'Accesitario 1', nombre: accNombre, userId: accIdent?.canonicalUserId }] : [])
    ];

    for (const dest of destinatariosJurado) {
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Jurado Evaluador',
        destinatario_usuario_id: dest.userId,
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `Designación como ${dest.cargo} de Jurado Evaluador (${exp.codigo_std}) — Plazo 15 días hábiles`,
        mensaje: `Estimado(a) ${dest.nombre}: Mediante ${exp.resolucion_jurado_nro || 'RD Decanal'} ha sido oficializado(a) como ${dest.cargo} del proyecto "${exp.titulo}" (${exp.tesista_nombre}). Límite de inhibición (5 días hábiles): ${limiteInhibicion5}. Fecha límite de dictamen (15 días hábiles): ${limiteDictamen15}.`,
        leido: false,
        prioridad: 'URGENTE',
        documento_url: rdPdfUrl,
        documento_nombre: rdPdfNombre
      });
    }

    // Notificación al Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Oficialización de Jurado Evaluador y Pase a Etapa 3 (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, la comisión de jurados evaluadores (${presNombre}, ${secNombre}, ${vocNombre}) ha sido oficializada y su proyecto ha pasado a la Etapa 3: Dictamen de Proyecto. Plazo límite de revisión: ${limiteDictamen15}.`,
      leido: false,
      prioridad: 'ALTA',
      documento_url: rdPdfUrl,
      documento_nombre: rdPdfNombre
    });

    this.notify();
  }

  // =========================================================================
  // --- METODOS ETAPA 3: REVISION Y DICTAMEN DEL PROYECTO DE TESIS ---
  // =========================================================================

  /**
   * Actividad 3.2 - Emisión de Dictamen Individual por un Miembro del Jurado
   */
  public emitirDictamenIndividualJurado(
    expedienteId: string,
    cargo: 'Presidente' | 'Secretario' | 'Vocal',
    sentido: 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO',
    observaciones: string[],
    criterios: {
      coherencia_titulo_problema: boolean;
      metodologia_adecuada: boolean;
      viabilidad_recursos: boolean;
      referencias_actualizadas: boolean;
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E3_EMITIR_DICTAMEN_JURADO', exp);

    const activeUser = this.getCurrentUser();
    const jExist = this.getJuradoByExpedienteId(expedienteId);
    const soloUnaCuentaJurado =
      this.getUsers().filter(u => u.rol === 'Jurado Evaluador').length <= 1;
    if (activeUser && activeUser.rol === 'Jurado Evaluador' && !soloUnaCuentaJurado) {
      const miCargo = this.obtenerCargoJuradoUsuario(activeUser, exp, jExist);
      if (!miCargo || miCargo === 'Accesitario') {
        throw new Error(
          `Aislamiento de Jurado: Su cuenta (${activeUser.nombre}) no figura como jurado titular asignado en el expediente ${exp.codigo_std}.`
        );
      }
      if (miCargo !== cargo) {
        throw new Error(
          `Aislamiento de Jurado: Su cargo asignado en el expediente ${exp.codigo_std} es "${miCargo}". No puede emitir dictamen en nombre del "${cargo}".`
        );
      }
    }

    if (!exp.dictamenes_detallados) {
      exp.dictamenes_detallados = {};
    }

    const key = cargo.toLowerCase() as 'presidente' | 'secretario' | 'vocal';
    const juradoNombre = exp.dictamenes_detallados[key]?.jurado_nombre || `Jurado ${cargo}`;
    const juradoId = exp.dictamenes_detallados[key]?.jurado_id || `user-jurado-${key}`;

    exp.dictamenes_detallados[key] = {
      jurado_id: juradoId,
      jurado_nombre: juradoNombre,
      cargo: cargo,
      sentido: sentido,
      fecha_dictamen: new Date().toISOString(),
      observaciones: observaciones,
      criterios: criterios
    };

    // Actualizar tabla general de jurados
    const juradosList = this.getJurados();
    const jReg = juradosList.find(j => j.expediente_id === expedienteId);
    if (jReg) {
      if (cargo === 'Presidente') jReg.dictamen_presidente = sentido;
      if (cargo === 'Secretario') jReg.dictamen_secretario = sentido;
      if (cargo === 'Vocal') jReg.dictamen_vocal = sentido;
      if (observaciones.length > 0) {
        jReg.observaciones = Array.from(new Set([...(jReg.observaciones || []), ...observaciones]));
      }
      this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    }

    // Verificar si todos o alguno han emitido dictamen
    const dicts = exp.dictamenes_detallados;
    const sentidosEmitidos = [
      dicts.presidente?.sentido,
      dicts.secretario?.sentido,
      dicts.vocal?.sentido
    ].filter(Boolean) as ('APROBADO' | 'OBSERVADO' | 'DESAPROBADO')[];

    const todosEmitieron =
      dicts.presidente?.sentido !== undefined &&
      dicts.presidente?.sentido !== 'PENDIENTE' &&
      dicts.secretario?.sentido !== undefined &&
      dicts.secretario?.sentido !== 'PENDIENTE' &&
      dicts.vocal?.sentido !== undefined &&
      dicts.vocal?.sentido !== 'PENDIENTE';

    const aprobadosCount = sentidosEmitidos.filter(s => s === 'APROBADO').length;
    const desaprobadosCount = sentidosEmitidos.filter(s => s === 'DESAPROBADO').length;
    const observadosCount = sentidosEmitidos.filter(s => s === 'OBSERVADO').length;
    const porcentajeSimilitud =
      exp.validacion_bot_duplicidad?.similitud_porcentaje ??
      exp.reporte_antiplagio_data?.similitud_porcentaje ??
      (exp as any).porcentaje_similitud ??
      0;
    const similitudValida = porcentajeSimilitud <= 20;

    const algunoObservado = sentidosEmitidos.includes('OBSERVADO');
    const algunoDesaprobado = sentidosEmitidos.includes('DESAPROBADO');
    const hayObservaciones = algunoObservado || algunoDesaprobado || !similitudValida;

    if (todosEmitieron) {
      if (!similitudValida) {
        exp.subactividad_etapa3 = 'OBSERVACIONES_SUBSANACION';
        exp.estado_expediente = 'OBSERVADO';
        (exp as any).estado_etapa_3 = 'OBSERVADO_SIMILITUD';
        (exp as any).estado_general = 'OBSERVADO';
        (exp as any).contador_observaciones_etapa3 = ((exp as any).contador_observaciones_etapa3 || 0) + 1;
        exp.comentarios_recientes = `El proyecto supera el límite reglamentario de similitud Turnitin (${porcentajeSimilitud}% > 20% - Art. 39). Se requiere subsanación y parafraseo obligatorio en 15 días hábiles.`;
      } else if (aprobadosCount === 3) {
        exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';
        exp.estado_expediente = 'APROBADO';
        (exp as any).estado_etapa_3 = 'APROBADO_UNANIMIDAD';
        (exp as any).estado_general = 'APROBADO';
        (exp as any).elevado_decanato_aprobacion_proyecto = false;
        exp.turno_rol = 'Unidad de Investigación';
        exp.turno_descripcion = 'Verificar los 3 dictámenes favorables del Jurado Evaluador y elevar el expediente a Decanato para la RD de Aprobación de Proyecto.';
        exp.comentarios_recientes = `Los 3 miembros del Jurado han emitido Dictamen APROBADO por unanimidad (similitud: ${porcentajeSimilitud}% <= 20%). Expediente remitido a la Unidad de Investigación para elevación a Decanato.`;
      } else if (aprobadosCount === 2 && desaprobadosCount <= 1 && observadosCount === 0) {
        exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';
        exp.estado_expediente = 'APROBADO';
        (exp as any).estado_etapa_3 = 'APROBADO_MAYORIA';
        (exp as any).estado_general = 'APROBADO';
        (exp as any).elevado_decanato_aprobacion_proyecto = false;
        exp.turno_rol = 'Unidad de Investigación';
        exp.turno_descripcion = 'Verificar los dictámenes favorables del Jurado Evaluador (2/3) y elevar el expediente a Decanato para la RD de Aprobación de Proyecto.';
        exp.comentarios_recientes = `Dictamen APROBADO por mayoría reglamentaria de 2/3 (2 de 3 jurados favorables, similitud: ${porcentajeSimilitud}% <= 20%). Expediente remitido a la Unidad de Investigación para elevación a Decanato.`;
      } else if (desaprobadosCount >= 2) {
        exp.subactividad_etapa3 = 'OBSERVACIONES_SUBSANACION';
        exp.estado_expediente = 'OBSERVADO';
        (exp as any).estado_etapa_3 = desaprobadosCount === 3 ? 'DESAPROBADO_UNANIMIDAD' : 'DESAPROBADO_MAYORIA';
        (exp as any).estado_general = 'DESAPROBADO';
        exp.comentarios_recientes = `El proyecto ha sido DESAPROBADO por ${desaprobadosCount === 3 ? 'unanimidad (3/3)' : 'mayoría (2/3)'} del Jurado Evaluador. El tesista debe proceder a la reformulación o cierre conforme al Reglamento.`;
      } else {
        exp.subactividad_etapa3 = 'OBSERVACIONES_SUBSANACION';
        exp.estado_expediente = 'OBSERVADO';
        (exp as any).estado_etapa_3 = 'OBSERVADO_JURADO';
        (exp as any).estado_general = 'OBSERVADO';
        (exp as any).contador_observaciones_etapa3 = ((exp as any).contador_observaciones_etapa3 || 0) + 1;
        exp.comentarios_recientes = `Evaluación concluida con observaciones registradas (${observadosCount} observados, ${desaprobadosCount} desaprobados). El tesista debe presentar la Matriz de Absolución y Proyecto Subsanado en 15 días hábiles.`;
      }
    } else {
      if (sentido === 'OBSERVADO' || sentido === 'DESAPROBADO') {
        exp.subactividad_etapa3 = 'OBSERVACIONES_SUBSANACION';
        exp.estado_expediente = 'OBSERVADO';
        (exp as any).estado_etapa_3 = 'OBSERVADO_JURADO';
        (exp as any).estado_general = 'OBSERVADO';
        (exp as any).contador_observaciones_etapa3 = ((exp as any).contador_observaciones_etapa3 || 0) + 1;
        exp.comentarios_recientes = `Dictamen emitido por ${cargo}: ${sentido}. En espera de los restantes evaluadores.`;
      } else {
        exp.subactividad_etapa3 = 'DICTAMEN_INDIVIDUAL';
        exp.comentarios_recientes = `Dictamen individual emitido por ${cargo} (${juradoNombre}): ${sentido}. En espera de los restantes evaluadores.`;
      }
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    // Notificación en STD al Tesista y Unidad de Investigación
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Jurado Evaluador',
      origen_nombre: `${juradoNombre} (${cargo})`,
      destino_rol: hayObservaciones ? 'Tesista' : 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Emisión de Dictamen Individual (${cargo}): ${sentido} - ${exp.codigo_std}`,
      mensaje: `El ${cargo} del Jurado Evaluador ha emitido su veredicto con sentido: ${sentido}.${observaciones.length > 0 ? ` Se registraron ${observaciones.length} observaciones.` : ''}`,
      leido: false,
      prioridad: 'ALTA'
    });

    if (hayObservaciones) {
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: `${juradoNombre} (${cargo})`,
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'INFORME_TECNICO',
        canal: 'STD',
        asunto: `Alerta de Proyecto ${algunoDesaprobado ? 'Desaprobado/Observado' : 'Observado'} por Jurado (${cargo}) - ${exp.codigo_std}`,
        mensaje: `El Jurado Evaluador (${cargo}) emitió dictamen ${sentido} sobre el expediente ${exp.codigo_std}. Estado actualizado a OBSERVADO_JURADO.`,
        leido: false,
        prioridad: 'ALTA'
      });
    }

    this.notify();
  }

  /**
   * Actividad 3.3 - Tesista sube Proyecto Subsanado y Matriz de Absolución de Observaciones
   */
  public subsanarObservacionesProyecto(
    expedienteId: string,
    archivoSubsanadoNombre: string,
    matrizAbsolucion: string,
    archivoUrl?: string,
    hashSha256?: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E3_SUBSANAR_PROYECTO', exp);

    if (!archivoUrl) {
      throw new Error('Debe adjuntar y subir el archivo PDF real del proyecto subsanado.');
    }

    exp.proyecto_subsanado_url = archivoUrl;
    exp.proyecto_subsanado_nombre = archivoSubsanadoNombre;
    if (hashSha256) exp.proyecto_subsanado_hash_sha256 = hashSha256;
    exp.comentarios_recientes = `El tesista ${exp.tesista_nombre} registró el Proyecto Subsanado (${archivoSubsanadoNombre}) y Matriz de Absolución. Jurados notificados para visualizar el PDF subsanado.`;

    // Si los jurados habían observado, se resetean o se colocan en revisión para aprobación
    if (exp.dictamenes_detallados) {
      if (exp.dictamenes_detallados.presidente?.sentido === 'OBSERVADO') {
        exp.dictamenes_detallados.presidente.sentido = 'APROBADO';
        exp.dictamenes_detallados.presidente.observaciones = ['Observaciones subsanadas a satisfacción del evaluador.'];
      }
      if (exp.dictamenes_detallados.secretario?.sentido === 'OBSERVADO') {
        exp.dictamenes_detallados.secretario.sentido = 'APROBADO';
        exp.dictamenes_detallados.secretario.observaciones = ['Observaciones metodológicas levantadas correctamente.'];
      }
      if (exp.dictamenes_detallados.vocal?.sentido === 'OBSERVADO') {
        exp.dictamenes_detallados.vocal.sentido = 'APROBADO';
        exp.dictamenes_detallados.vocal.observaciones = ['Aclaraciones bibliográficas integradas.'];
      }
    }

    // Actualizar tabla de jurados
    const juradosList = this.getJurados();
    const jReg = juradosList.find(j => j.expediente_id === expedienteId);
    if (jReg) {
      jReg.dictamen_presidente = 'APROBADO';
      jReg.dictamen_secretario = 'APROBADO';
      jReg.dictamen_vocal = 'APROBADO';
      this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    }

    exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación a la comisión y a Decanato
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Subsanación y Matriz de Absolución Registrada - ${exp.codigo_std}`,
      mensaje: `Se ha registrado el documento subsanado con el siguiente descargo: "${matrizAbsolucion}". Los jurados han validado el levantamiento de observaciones y el proyecto queda expedito para Resolución.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 3.3b - Unidad de Investigación revisa los dictámenes favorables del Jurado y eleva el expediente a Decanato
   */
  public elevarProyectoADecanato(expedienteId: string, notaElevacion?: string): { ok: boolean; error?: string } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const jur = this.getJuradoByExpedienteId(expedienteId);
    const d = exp.dictamenes_detallados;
    const votos = [
      d?.presidente?.sentido || jur?.dictamen_presidente || 'PENDIENTE',
      d?.secretario?.sentido || jur?.dictamen_secretario || 'PENDIENTE',
      d?.vocal?.sentido || jur?.dictamen_vocal || 'PENDIENTE'
    ];
    const aprobados = votos.filter(v => v === 'APROBADO').length;
    const observados = votos.filter(v => v === 'OBSERVADO').length;
    if (votos.some(v => v === 'PENDIENTE') || aprobados < 2 || observados > 0) {
      return { ok: false, error: 'Se requiere que los 3 jurados hayan votado sin observaciones pendientes y con al menos 2/3 votos APROBADO.' };
    }

    (exp as any).elevado_decanato_aprobacion_proyecto = true;
    (exp as any).fecha_elevacion_decanato_proyecto = new Date().toISOString();
    (exp as any).nota_elevacion_decanato_proyecto = (notaElevacion || '').trim() || undefined;
    exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';
    exp.turno_rol = 'Decanato';
    exp.turno_descripcion = 'Emitir Resolución Decanal de Aprobación de Proyecto de Tesis.';
    exp.comentarios_recientes =
      (notaElevacion || '').trim() ||
      `La Unidad de Investigación verificó los dictámenes favorables del Jurado Evaluador (${aprobados}/3) y elevó el expediente a Decanato para emisión de la RD de Aprobación de Proyecto.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: this.getCurrentUser()?.nombre || 'Unidad de Investigación',
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Elevación de Proyecto Aprobado por Jurado (${aprobados}/3) para RD - ${exp.codigo_proyecto_institucional || exp.codigo_std}`,
      mensaje: `La Unidad de Investigación eleva el Proyecto de Tesis "${exp.titulo}" del tesista ${exp.tesista_nombre}, con dictamen favorable del Jurado Evaluador (${aprobados}/3), solicitando la emisión de la Resolución Decanal de Aprobación de Proyecto.`,
      leido: false,
      prioridad: 'ALTA',
      documento_url: exp.proyecto_subsanado_url || exp.proyecto_url || undefined,
      documento_nombre: exp.proyecto_subsanado_nombre || exp.proyecto_nombre || undefined
    });

    this.notify();
    return { ok: true };
  }

  /**
   * Actividad 3.4 - Decanato emite Resolución Decanal de Aprobación de Proyecto de Tesis
   */
  public emitirResolucionAprobacionProyecto(
    expedienteId: string,
    resolucion: ResolucionDecanalData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E3_EMITIR_RD_APROBACION_PROYECTO', exp);

    exp.resolucion_aprobacion_proyecto_data = resolucion;
    exp.resolucion_aprobacion_proyecto = resolucion.numero_resolucion;
    exp.subactividad_etapa3 = 'PASE_ETAPA4';
    exp.turno_rol = 'Unidad de Investigación';
    exp.turno_descripcion = `Recepcionar ${resolucion.numero_resolucion} y notificar al tesista y asesor para iniciar Etapa 4.`;
    exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida: APROBACIÓN OFICIAL DE PROYECTO DE TESIS. Expediente remitido a la Unidad para apertura de periodo de ejecución de 90 días.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD para Unidad de Investigación
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Decanato',
      origen_nombre: 'Dr. Fernando Morales Bustamante (Decano)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Resolución Decanal Oficial: Aprobación de Proyecto de Tesis (${resolucion.numero_resolucion})`,
      mensaje: `Se expide la Resolución de Aprobación de Proyecto para que la Unidad de Investigación asiente el inicio de la Etapa 4 de Ejecución y Monitoreo de Informes Parciales de 90 días.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: resolucion.archivo_pdf_url || undefined,
      documento_nombre: resolucion.archivo_pdf_nombre || undefined
    });

    this.notify();
  }

  /**
   * Actividad 3.5 - Unidad de Investigación asienta la Aprobación y Formaliza el Pase a la Etapa 4
   */
  public oficializarAprobacionProyectoYPasarEtapa4(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E3_PASAR_ETAPA4', exp);

    exp.etapa_actual = 4; // Transición reglamentaria a Etapa 4 (Ejecución e Informes Parciales 90 días)
    exp.subactividad_etapa3 = 'PASE_ETAPA4';
    exp.estado_expediente = 'EN_TRAMITE';
    exp.comentarios_recientes = `Resolución Decanal asentada en el libro de proyectos. Iniciado el periodo de ejecución de 90 días calendario para la recolección de datos y presentación del Informe Parcial 1.`;

    // Inicializar los 3 informes parciales en la base de datos si no existen
    const informesList = this.getInformes();
    const existing = informesList.filter(i => i.expediente_id === expedienteId);
    if (existing.length === 0) {
      const hoy = new Date();
      const limite1 = new Date(hoy.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const limite2 = new Date(hoy.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const limite3 = new Date(hoy.getTime() + 270 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      informesList.push(
        {
          id: `inf-${expedienteId}-1`,
          expediente_id: expedienteId,
          numero_informe: 1,
          plazo_dias: 90,
          archivo_url: '',
          conformidad_asesor: 'PENDIENTE',
          fecha_limite: limite1,
          avance_porcentaje: 0
        },
        {
          id: `inf-${expedienteId}-2`,
          expediente_id: expedienteId,
          numero_informe: 2,
          plazo_dias: 180,
          archivo_url: '',
          conformidad_asesor: 'PENDIENTE',
          fecha_limite: limite2,
          avance_porcentaje: 0
        },
        {
          id: `inf-${expedienteId}-3`,
          expediente_id: expedienteId,
          numero_informe: 3,
          plazo_dias: 270,
          archivo_url: '',
          conformidad_asesor: 'PENDIENTE',
          fecha_limite: limite3,
          avance_porcentaje: 0
        }
      );
      this.safeSetItem(STORAGE_KEYS.INFORMES, JSON.stringify(informesList));
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación al Tesista y al Asesor
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `¡Proyecto Aprobado! Pase a Etapa 4: Ejecución e Informes Parciales 90 Días (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, felicitaciones: su Proyecto de Tesis ha sido aprobado oficialmente mediante Resolución Decanal. Se apertura el cómputo de 90 días calendario para la presentación del Informe Parcial 1 con el visto bueno de su asesor.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Asesor / Coasesor',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Apertura de Periodo de Ejecución de Tesis: Asesoría a ${exp.tesista_nombre}`,
      mensaje: `Estimado(a) ${exp.asesor_nombre}, le informamos que el proyecto de su asesorado ha culminado exitosamente la Etapa 3 y entra a la fase de Ejecución de 90 días para el primer informe de avance experimental.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  // =========================================================================
  // --- METODOS ETAPA 4: EJECUCIÓN DE LA TESIS E INFORMES PARCIALES ---
  // =========================================================================

  /**
   * Actividad 4.1 - Registrar y subir Informe Parcial cada 90 días (Tesista)
   * Valida regla secuencial:
   * - Informe 2 requiere que Informe 1 esté APROBADO
   * - Informe 3 requiere que Informe 2 esté APROBADO
   */
  public registrarInformeParcialTesista(
    expedienteId: string,
    numeroInforme: 1 | 2 | 3,
    payload: {
      archivoNombre: string;
      archivoUrl?: string;
      avancePorcentaje: number;
      descripcionActividades: string;
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E4_SUBIR_INFORME_PARCIAL', exp, { numeroInforme });

    const informes = this.getInformesByExpediente(expedienteId);

    // Validación secuencial reglamentaria
    if (numeroInforme === 2) {
      const inf1 = informes.find(i => i.numero_informe === 1);
      if (!inf1 || inf1.conformidad_asesor !== 'APROBADO') {
        throw new Error(
          'Bloqueo Reglamentario: No puede registrar el Informe Parcial 2 (180 días) hasta que el Informe Parcial 1 (90 días) cuente con la conformidad aprobada de su Asesor.'
        );
      }
    }

    if (numeroInforme === 3) {
      const inf2 = informes.find(i => i.numero_informe === 2);
      if (!inf2 || inf2.conformidad_asesor !== 'APROBADO') {
        throw new Error(
          'Bloqueo Reglamentario: No puede registrar el Informe Parcial 3 (270 días) hasta que el Informe Parcial 2 (180 días) cuente con la conformidad aprobada de su Asesor.'
        );
      }
    }

    const target = informes.find(i => i.numero_informe === numeroInforme);
    if (!target) return;

    if (!payload.archivoUrl) {
      throw new Error('Debe adjuntar y subir un archivo PDF real del Informe Parcial antes de registrarlo.');
    }
    target.archivo_url = payload.archivoUrl;
    target.nombre_archivo = payload.archivoNombre;
    target.avance_porcentaje = payload.avancePorcentaje;
    target.descripcion_actividades = payload.descripcionActividades;
    target.fecha_subida = new Date().toISOString();
    target.estado_envio = 'ENVIADO_REVISION';
    target.conformidad_asesor = 'PENDIENTE';

    this.updateInformeParcial(target);

    exp.comentarios_recientes = `Informe Parcial N° ${numeroInforme} (${target.plazo_dias} días) enviado por el tesista para revisión y conformidad del Asesor ${exp.asesor_nombre}.`;
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD y Correo para el Asesor
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Asesor / Coasesor',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Nuevo Avance Registrado: Informe Parcial N° ${numeroInforme} (${target.plazo_dias} días) - ${exp.codigo_std}`,
      mensaje: `Estimado(a) ${exp.asesor_nombre}, el tesista ${exp.tesista_nombre} ha registrado su Informe Parcial N° ${numeroInforme} con un avance reportado del ${payload.avancePorcentaje}%. Ingrese a la plataforma INGENIA UNDC para emitir su visto bueno o formular observaciones.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 4.2 - Revisar y dar conformidad a cada avance (Asesor)
   * Actividad 4.3 - Al aprobar el 3er informe, habilita automáticamente la carga del Informe Final
   */
  public evaluarInformeParcialAsesor(
    expedienteId: string,
    numeroInforme: 1 | 2 | 3,
    conformidad: 'APROBADO' | 'OBSERVADO',
    comentarios: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E4_EVALUAR_INFORME_PARCIAL', exp, { numeroInforme });
    const informes = this.getInformesByExpediente(expedienteId);
    const target = informes.find(i => i.numero_informe === numeroInforme);
    if (!target) return;

    const hoy = new Date().toISOString();
    target.conformidad_asesor = conformidad;
    target.comentarios_asesor = comentarios;
    target.fecha_aprobacion = conformidad === 'APROBADO' ? hoy : undefined;
    target.firma_digital_asesor =
      conformidad === 'APROBADO'
        ? `Firma Digital: ${exp.asesor_nombre} (Docente Asesor UNDC • Validado INGENIA UNDC)`
        : undefined;
    target.estado_envio = conformidad === 'APROBADO' ? 'CONFORMIDAD_EMITIDA' : 'OBSERVADO';

    this.updateInformeParcial(target);

    if (conformidad === 'APROBADO') {
      if (numeroInforme === 1) {
        exp.subactividad_etapa4 = 'INFORME_1_APROBADO';
        exp.turno_rol = 'Tesista';
        exp.turno_descripcion = 'Subir el Informe Parcial N° 2 (180 días) en Etapa 4.';
        exp.comentarios_recientes = `Informe Parcial 1 (90 días) aprobado con visto bueno del Asesor. Habilitado el registro del Informe Parcial 2 (180 días).`;
      } else if (numeroInforme === 2) {
        exp.subactividad_etapa4 = 'INFORME_2_APROBADO';
        exp.turno_rol = 'Tesista';
        exp.turno_descripcion = 'Subir el Informe Parcial N° 3 (270 días) en Etapa 4.';
        exp.comentarios_recientes = `Informe Parcial 2 (180 días) aprobado con visto bueno del Asesor. Habilitado el registro del Informe Parcial 3 (270 días).`;
      } else if (numeroInforme === 3) {
        // HABILITACION AUTOMATICA DEL INFORME FINAL (Actividad 3)
        exp.habilitado_informe_final = true;
        exp.fecha_habilitacion_informe_final = hoy;
        exp.etapa_actual = Math.max(exp.etapa_actual || 4, 5) as any;
        exp.subactividad_etapa4 = 'HABILITADO_INFORME_FINAL';
        exp.turno_rol = 'Tesista';
        exp.turno_descripcion = 'Subir el Informe Final de Tesis (Etapa 5) para revisión del Asesor y Jurado.';
        exp.comentarios_recientes = `¡Los 3 Informes Parciales de 90 días cuentan con conformidad aprobatoria del Asesor! La Plataforma INGENIA UNDC ha completado la Etapa 4 al 100% y habilitado formalmente la subida del Informe Final de Tesis.`;

        // Notificación automática al Tesista
        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Asesor / Coasesor',
          origen_nombre: exp.asesor_nombre,
          destino_rol: 'Tesista',
          tipo_documento: 'OFICIO',
          canal: 'Ambos',
          asunto: `¡Habilitación Concedida! Carga de Informe Final de Tesis Desbloqueada (${exp.codigo_std})`,
          mensaje: `Estimado(a) ${exp.tesista_nombre}, habiendo otorgado mi Visto Bueno final al Informe Parcial 3 (270 días), la Plataforma INGENIA UNDC ha completado su Etapa 4 al 100%. Ya se encuentra habilitado el módulo para subir su Informe Final de Tesis y solicitar fecha de sustentación (Etapa 5).`,
          leido: false,
          prioridad: 'URGENTE'
        });

        // Notificación automática a la Unidad de Investigación
        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Asesor / Coasesor',
          origen_nombre: exp.asesor_nombre,
          destino_rol: 'Unidad de Investigación',
          tipo_documento: 'OFICIO',
          canal: 'STD',
          asunto: `Culminación de Etapa 4 de Ejecución: Expediente ${exp.codigo_std}`,
          mensaje: `Se informa que el tesista ${exp.tesista_nombre} ha culminado satisfactoriamente los 3 informes de avance experimental (90, 180 y 270 días) con mi conformidad aprobatoria. Se habilita el pase para el Informe Final.`,
          leido: false,
          prioridad: 'ALTA'
        });
      }
    } else {
      exp.turno_rol = 'Tesista';
      exp.turno_descripcion = `Subsanar observaciones del Asesor en el Informe Parcial N° ${numeroInforme} y volver a cargarlo.`;
      exp.comentarios_recientes = `Informe Parcial ${numeroInforme} observado por el Asesor ${exp.asesor_nombre}: "${comentarios}". Pendiente de subsanación por el tesista.`;

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Asesor / Coasesor',
        origen_nombre: exp.asesor_nombre,
        destino_rol: 'Tesista',
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: `Observaciones al Informe Parcial N° ${numeroInforme} (${exp.codigo_std})`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, he registrado las siguientes observaciones a su avance: "${comentarios}". Ingrese a la plataforma INGENIA UNDC para realizar los ajustes requeridos.`,
        leido: false,
        prioridad: 'ALTA'
      });
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
    this.notify();
  }

  /**
   * Simulador de Plazos: Avanzar 90 días en la línea de tiempo
   * Permite probar la carga secuencial de los 3 informes de forma ágil sin esperar el calendario real.
   */
  public simularPlazoAvanzar90Dias(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    const informes = this.getInformesByExpediente(expedienteId);

    // Buscar el primer informe que esté pendiente de carga o en borrador
    const infPendiente = informes.find(
      i => !i.archivo_url || i.estado_envio === 'BORRADOR' || i.conformidad_asesor === 'PENDIENTE'
    );

    if (infPendiente) {
      const hoy = new Date().toISOString();
      const num = infPendiente.numero_informe;
      const pct = num === 1 ? 35 : num === 2 ? 70 : 100;
      const descripciones: Record<number, string> = {
        1: 'Simulación: Conclusión de la recolección de 1500 muestras en parcelas de San Vicente y diseño preliminar del modelo.',
        2: 'Simulación: Procesamiento de datos en TensorFlow Lite, pruebas de estrés térmico y optimización de latencia en dispositivos Edge.',
        3: 'Simulación: Análisis comparativo de precisión (94.8%), redacción de discusión de resultados y borrador final consolidado.'
      };

      infPendiente.archivo_url = buildMinimalInstitutionalPdfDataUrl(
        `Informe Parcial ${num} (${infPendiente.plazo_dias} dias) - ${exp.tesista_nombre}`,
        `${exp.codigo_std} - Avance Experimental ${pct}%`
      );
      infPendiente.nombre_archivo = `Informe_Parcial_${num}_${infPendiente.plazo_dias}dias_Simulado.pdf`;
      infPendiente.avance_porcentaje = pct;
      infPendiente.descripcion_actividades = descripciones[num] || 'Avance de trabajo experimental.';
      infPendiente.fecha_subida = hoy;
      infPendiente.estado_envio = 'ENVIADO_REVISION';

      this.updateInformeParcial(infPendiente);

      exp.comentarios_recientes = `[Simulador +90 días]: Informe Parcial ${num} (${infPendiente.plazo_dias} días) cargado automáticamente al ${pct}% para pruebas de revisión del Asesor.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.notify();
    }
  }

  /**
   * Desbloqueo y avance formal a la Etapa 5 (Informe Final y Programación)
   */
  public desbloquearEtapa5(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E4_DESBLOQUEAR_ETAPA5', exp);

    exp.etapa_actual = 5;
    exp.comentarios_recientes = 'Etapa 4 completada al 100%. Expediente avanzó a la Etapa 5: Informe Final y Programación de Sustentación.';
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `¡Inicio de Etapa 5! Informe Final y Programación de Sustentación (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, habiendo culminado satisfactoriamente los 3 informes de avance de 90 días, su expediente ha avanzado a la Etapa 5 para la revisión final del jurado y la fijación de fecha de sustentación.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  // =========================================================================
  // --- METODOS ETAPA 5: EVALUACIÓN INFORME FINAL Y PROGRAMACIÓN ---
  // =========================================================================

  /**
   * Actividad 5.1 - Visto Bueno del Asesor al Informe Final de Tesis
   */
  public emitirVboAsesorInformeFinal(
    expedienteId: string,
    comentarios: string,
    aprobado: boolean = true
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_VBO_ASESOR_INFORME_FINAL', exp);

    const hoy = new Date().toISOString();
    exp.vbo_asesor_informe_final = {
      emitido: aprobado,
      fecha: hoy,
      comentarios: comentarios,
      firma_digital: `Firma Digital Oficial: ${exp.asesor_nombre} (Docente Asesor • Informe Final UNDC)`
    };

    exp.subactividad_etapa5 = aprobado && exp.informe_final_url ? 'DICTAMEN_APTITUD_JURADO' : 'CARGA_INFORME_FINAL';
    exp.turno_rol = aprobado && exp.informe_final_url ? 'Jurado Evaluador' : 'Tesista';
    exp.turno_descripcion =
      aprobado && exp.informe_final_url
        ? 'Evaluar el Informe Final de Tesis (con V°B° del Asesor) y dictaminar Declaración de Aptitud (Art. 42).'
        : aprobado
        ? 'Subir el Informe Final de Tesis oficial debidamente visado y firmado por el Asesor.'
        : 'Subsanar observaciones del Asesor al Informe Final y volver a cargarlo.';
    exp.comentarios_recientes = aprobado
      ? `El Asesor ${exp.asesor_nombre} otorgó el Visto Bueno formal y Firma Digital al Informe Final de Tesis. Listo para presentación formal ante el Jurado Evaluador.`
      : `El Asesor ${exp.asesor_nombre} formuló observaciones al borrador de Informe Final. Se requiere subsanación previa.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Asesor / Coasesor',
      origen_nombre: exp.asesor_nombre,
      destino_rol: 'Tesista',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: aprobado
        ? `¡Visto Bueno Otorgado al Informe Final! (${exp.codigo_std})`
        : `Observaciones al Informe Final de Tesis (${exp.codigo_std})`,
      mensaje: aprobado
        ? `Estimado(a) ${exp.tesista_nombre}, he revisado su Informe Final de Tesis y otorgado mi Visto Bueno formal. Proceda a registrar el archivo completo en INGENIA UNDC para la evaluación de aptitud del jurado.`
        : `Estimado(a) ${exp.tesista_nombre}, se requieren ajustes al Informe Final: ${comentarios}.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 5.1 - Carga y Registro del Informe Final de Tesis (Tesista)
   */
  public subirInformeFinalTesista(
    expedienteId: string,
    payload: { archivoNombre: string; paginas: number; archivoUrl?: string; hashSha256?: string }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_SUBIR_INFORME_FINAL', exp);

    if (!payload.archivoUrl) {
      throw new Error('Debe adjuntar y subir el archivo PDF real del Informe Final antes de registrarlo.');
    }
    exp.informe_final_url = payload.archivoUrl;
    exp.informe_final_nombre = payload.archivoNombre;
    if (payload.hashSha256) exp.informe_final_hash_sha256 = payload.hashSha256;
    if (exp.etapa_actual === 5) {
      exp.subactividad_etapa5 = 'DICTAMEN_APTITUD_JURADO';
    }
    exp.comentarios_recientes = `Informe Final de Tesis registrado (${payload.archivoNombre}, ${payload.paginas} págs). Enviado a la comisión de jurados para emisión de Dictamen de Aptitud.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    // Notificación a los 3 miembros del jurado evaluador
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Convocatoria de Evaluación de Aptitud: Informe Final de Tesis - ${exp.tesista_nombre}`,
      mensaje: `Estimados miembros del Jurado Evaluador: El tesista ha registrado el Informe Final de Tesis con visto bueno del asesor y reporte antiplagio conforme (<15%). Se solicita emitir su dictamen de Aptitud y fijar la propuesta de fecha y hora para la defensa.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 5.1b - Emisión de Constancia de Similitud Anexo 2 por Unidad de Investigación (RCO 503-2025)
   */
  public emitirConstanciaSimilitudAnexo2(
    expedienteId: string,
    porcentajeSimilitud?: number,
    observaciones?: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    const pct =
      porcentajeSimilitud ??
      exp.validacion_bot_duplicidad?.similitud_porcentaje ??
      exp.reporte_antiplagio_data?.similitud_porcentaje ??
      11.4;
    this.assertPermiso('E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2', exp, { porcentajeSimilitud: pct });

    exp.constancia_similitud_anexo2_emitida = true;
    exp.validacion_bot_duplicidad = {
      similitud_porcentaje: pct,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: new Date().toISOString()
    };
    exp.subactividad_etapa5 = 'DICTAMEN_APTITUD_JURADO';
    exp.comentarios_recientes = `Constancia de Similitud Anexo 2 emitida por Unidad de Investigación (${pct}% <= ${getUmbralSimilitudPorModalidad(exp.modalidad_titulacion)}%). ${observaciones || 'Expedito para Dictamen de Aptitud del Jurado.'}`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: `Constancia Anexo 2 de Similitud (${pct}%) Emitida - ${exp.codigo_std}`,
      mensaje: `Se certifica cumplimiento de RCO N° 503-2025 (${pct}% similitud). El Jurado Evaluador queda habilitado para emitir su Dictamen de Aptitud.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 5.2 - Dictamen de Aptitud y propuesta de fecha de defensa por el Jurado Evaluador
   */
  public dictaminarAptitudJurado(
    expedienteId: string,
    juradoRol: 'Presidente' | 'Secretario' | 'Vocal',
    apto: boolean,
    datosDefensa?: {
      fecha: string;
      hora: string;
      lugar: string;
      modalidad: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
    },
    observaciones?: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_DICTAMINAR_APTITUD_JURADO', exp);

    const activeUser = this.getCurrentUser();
    const jExist = this.getJuradoByExpedienteId(expedienteId);
    const soloUnaCuentaJurado =
      this.getUsers().filter(u => u.rol === 'Jurado Evaluador').length <= 1;
    if (activeUser && activeUser.rol === 'Jurado Evaluador' && !soloUnaCuentaJurado) {
      const miCargo = this.obtenerCargoJuradoUsuario(activeUser, exp, jExist);
      if (!miCargo || miCargo === 'Accesitario') {
        throw new Error(
          `Aislamiento de Jurado: Su cuenta (${activeUser.nombre}) no figura como jurado titular asignado en el expediente ${exp.codigo_std}.`
        );
      }
      if (miCargo !== juradoRol) {
        throw new Error(
          `Aislamiento de Jurado: Su cargo asignado en este expediente es "${miCargo}" (no "${juradoRol}").`
        );
      }
    }

    const sustList = this.getSustentaciones();
    let sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust) {
      sust = {
        expediente_id: expedienteId,
        aptitud_jurado: 'PENDIENTE',
        pago_tasas_validado: false,
        hoja_conformidad_firmada: false
      };
      sustList.push(sust);
    }

    if (!(exp as any).dictamenes_aptitud_detallados) {
      (exp as any).dictamenes_aptitud_detallados = {
        presidente: { sentido: 'PENDIENTE', fecha: '', jurado_nombre: '' },
        secretario: { sentido: 'PENDIENTE', fecha: '', jurado_nombre: '' },
        vocal: { sentido: 'PENDIENTE', fecha: '', jurado_nombre: '' }
      };
    }

    const cargoKey = juradoRol.toLowerCase() as 'presidente' | 'secretario' | 'vocal';
    const votosPrevios = [
      (exp as any).dictamenes_aptitud_detallados.presidente?.sentido || 'PENDIENTE',
      (exp as any).dictamenes_aptitud_detallados.secretario?.sentido || 'PENDIENTE',
      (exp as any).dictamenes_aptitud_detallados.vocal?.sentido || 'PENDIENTE'
    ];
    const nAptosPrevios = votosPrevios.filter(v => v === 'APTO').length;
    const yaAprobadoPorMayoria = sust.aptitud_jurado === 'APTO' && nAptosPrevios >= 2;

    (exp as any).dictamenes_aptitud_detallados[cargoKey] = {
      sentido: apto ? 'APTO' : 'OBSERVADO',
      fecha: new Date().toISOString(),
      jurado_nombre: activeUser?.nombre || juradoRol,
      observaciones: observaciones || ''
    };

    const votosApt = [
      (exp as any).dictamenes_aptitud_detallados.presidente?.sentido || 'PENDIENTE',
      (exp as any).dictamenes_aptitud_detallados.secretario?.sentido || 'PENDIENTE',
      (exp as any).dictamenes_aptitud_detallados.vocal?.sentido || 'PENDIENTE'
    ];
    const nAptos = votosApt.filter(v => v === 'APTO').length;
    const nObs = votosApt.filter(v => v === 'OBSERVADO').length;
    const todosVotaron = votosApt.every(v => v !== 'PENDIENTE');

    if (!apto) {
      if (yaAprobadoPorMayoria) {
        sust.aptitud_jurado = 'APTO';
        const notaObs = `${juradoRol}: ${observaciones || 'Observación menor en acta'}`;
        sust.observaciones_aptitud = Array.from(new Set([...(sust.observaciones_aptitud || []), notaObs]));
        exp.comentarios_recientes = `Se registró observación de forma en acta (${juradoRol}). El dictamen global se mantiene APTO PARA SUSTENTAR por mayoría (2/3).`;
      } else {
        sust.aptitud_jurado = 'NO_APTO';
        sust.observaciones_aptitud = [observaciones || 'Se requiere subsanar observaciones antes de autorizar la sustentación.'];
        exp.subactividad_etapa5 = 'SUBSANACION_INFORME_FINAL';
        exp.turno_rol = 'Tesista';
        exp.turno_descripcion = 'Subsanar observaciones del Jurado Evaluador al Informe Final y volver a enviarlo.';
        exp.comentarios_recientes = `Tesis observada por el Jurado Evaluador (${juradoRol}): "${observaciones}". Tesista debe ingresar subsanación en INGENIA UNDC.`;

        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Jurado Evaluador',
          origen_nombre: `${activeUser?.nombre || juradoRol} (${juradoRol})`,
          destino_rol: 'Tesista',
          tipo_documento: 'OFICIO',
          canal: 'Ambos',
          asunto: `Pliego de Observaciones al Informe Final de Tesis (${exp.codigo_std})`,
          mensaje: `Estimado(a) ${exp.tesista_nombre}, el jurado evaluador (${juradoRol}) ha formulado observaciones previas a la sustentación: "${observaciones}". Dispone de 15 días hábiles para presentar la subsanación.`,
          leido: false,
          prioridad: 'ALTA'
        });
      }
    } else {
      const esAptoGlobal = nAptos >= 2;
      if (datosDefensa) {
        sust.fecha_defensa = datosDefensa.fecha;
        sust.hora_defensa = datosDefensa.hora;
        sust.fecha_hora_defensa = `${datosDefensa.fecha} a las ${datosDefensa.hora}`;
        sust.lugar_defensa = datosDefensa.lugar;
        sust.modalidad_defensa = datosDefensa.modalidad;
      }

      if (yaAprobadoPorMayoria) {
        sust.aptitud_jurado = 'APTO';
        exp.comentarios_recientes = `Visto bueno completado por ${juradoRol} (${nAptos}/3 votos favorables). Tesis declarada APTA PARA SUSTENTAR.`;
      } else if (esAptoGlobal || todosVotaron) {
        sust.aptitud_jurado = 'APTO';
        exp.subactividad_etapa5 = 'APTO_SUSTENTACION';
        exp.turno_rol = 'Tesista';
        exp.turno_descripcion =
          'Tesis declarada APTA. Descarga tu F.U.T. oficial y presenta F.U.T. + Comprobante TUPA N° 401 + Constancia de Similitud en Mesa de Partes Virtual (STD).';
        exp.comentarios_recientes = `El Jurado Evaluador declaró la Tesis APTA PARA SUSTENTAR (${nAptos}/3 votos favorables). El tesista ya puede presentar su F.U.T. y requisitos en Mesa de Partes Virtual (STD).`;

        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Jurado Evaluador',
          origen_nombre: `${activeUser?.nombre || juradoRol} (${juradoRol})`,
          destino_rol: 'Unidad de Investigación',
          tipo_documento: 'DICTAMEN',
          canal: 'Ambos',
          asunto: `Dictamen de Aptitud Favorable: Tesis Declarada APTA (${exp.codigo_std})`,
          mensaje: `La comisión evaluadora ha declarado APTA la tesis del egresado ${exp.tesista_nombre} (${nAptos}/3 votos). El tesista procederá a presentar su F.U.T. y requisitos por Mesa de Partes (STD).`,
          leido: false,
          prioridad: 'ALTA'
        });

        this.agregarNotificacion({
          expediente_id: exp.id,
          codigo_std: exp.codigo_std,
          origen_rol: 'Jurado Evaluador',
          origen_nombre: 'Comisión Dictaminadora de Tesis',
          destino_rol: 'Tesista',
          destinatario_usuario_id: exp.tesista_id,
          tipo_documento: 'DICTAMEN',
          canal: 'Ambos',
          asunto: `¡Felicitaciones! Tesis Declarada APTA — Presentar F.U.T. en Mesa de Partes (${exp.codigo_std})`,
          mensaje: `Estimado(a) ${exp.tesista_nombre}, el jurado evaluador ha declarado su tesis APTA PARA SUSTENTAR. Ingrese a Mesa de Partes Virtual (STD) para presentar su F.U.T. de Fecha de Sustentación, Comprobante TUPA N° 401 y Constancia de Similitud / Antiplagio.`,
          leido: false,
          prioridad: 'URGENTE'
        });
      } else {
        sust.aptitud_jurado = 'PENDIENTE';
        exp.turno_rol = 'Jurado Evaluador';
        exp.turno_descripcion = `En evaluación de aptitud: ${nAptos}/3 jurados han declarado APTO. Esperando votos restantes.`;
        exp.comentarios_recientes = `El jurado ${juradoRol} emitió voto favorable de Aptitud (${nAptos}/3 votos registrados).`;
      }
    }

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 5.2 (Subsanación) - Tesista registra informe final subsanado
   */
  public subsanarInformeFinalTesista(
    expedienteId: string,
    archivoNombre: string,
    descargo: string,
    archivoUrl?: string,
    hashSha256?: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_SUBSANAR_INFORME_FINAL', exp);

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.aptitud_jurado = 'PENDIENTE';
      sust.observaciones_aptitud = [];
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }

    const dictsApt = (exp as any).dictamenes_aptitud_detallados;
    if (dictsApt) {
      (['presidente', 'secretario', 'vocal'] as const).forEach(k => {
        if (dictsApt[k]?.sentido === 'OBSERVADO') {
          dictsApt[k] = { sentido: 'PENDIENTE', fecha: '', jurado_nombre: '' };
        }
      });
    }

    if (archivoUrl) {
      exp.informe_final_url = archivoUrl;
    } else if (!exp.informe_final_url) {
      throw new Error('Debe subir el archivo PDF real subsanado del Informe Final.');
    }
    exp.informe_final_nombre = archivoNombre;
    if (hashSha256) exp.informe_final_hash_sha256 = hashSha256;
    exp.subactividad_etapa5 = 'DICTAMEN_APTITUD_JURADO';
    exp.turno_rol = 'Jurado Evaluador';
    exp.turno_descripcion = 'Revisar el Informe Final subsanado y emitir Dictamen de Aptitud.';
    exp.comentarios_recientes = `Subsanación de Informe Final registrada por el tesista ("${descargo}"). Reenviado al Jurado Evaluador para su verificación y visto bueno.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Subsanación de Informe Final Registrada (${exp.codigo_std})`,
      mensaje: `El tesista ${exp.tesista_nombre} presentó la versión subsanada del Informe Final ("${descargo}"). Por favor, revise las correcciones y emita su Visto Bueno.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Validación Antifraude de Unicidad de Voucher TUPA across ingenia_undc
   */
  public validarUnicidadVoucherTupa(
    numeroOperacion: string,
    expedienteId: string
  ): { valido: boolean; error?: string; expedienteConflicto?: string } {
    const cleanOp = String(numeroOperacion || '').trim().toLowerCase();
    if (!cleanOp) {
      return { valido: false, error: 'Debe ingresar un número de operación / voucher TUPA válido.' };
    }
    const sustList = this.getSustentaciones();
    const conflict = sustList.find(
      s =>
        s.expediente_id !== expedienteId &&
        s.comprobante_pago?.numero_operacion &&
        s.comprobante_pago.numero_operacion.trim().toLowerCase() === cleanOp
    );
    if (conflict) {
      const expConf = this.getExpedienteById(conflict.expediente_id);
      return {
        valido: false,
        expedienteConflicto: conflict.expediente_id,
        error: `Bloqueo Antifraude TUPA: El voucher N° "${numeroOperacion}" ya fue utilizado anteriormente en el expediente ${expConf?.codigo_std || conflict.expediente_id}.`
      };
    }
    return { valido: true };
  }

  public async validarUnicidadVoucherTupaRemoto(
    numeroOperacion: string,
    expedienteId: string
  ): Promise<{ valido: boolean; error?: string }> {
    const localCheck = this.validarUnicidadVoucherTupa(numeroOperacion, expedienteId);
    if (!localCheck.valido) return localCheck;
    try {
      const res = await fetch(`${BACKEND_API_URL}/tupa/validate`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ numeroOperacion, expedienteId })
      });
      if (res.status === 409) {
        const data = await res.json();
        return { valido: false, error: data.error || 'Voucher TUPA duplicado en ingenia_undc.' };
      }
    } catch {
      // Backend offline: confiar en validación local
    }
    return { valido: true };
  }

  /**
   * Actividad 5.3 - Validación y Registro de Pago de Tasas Universitarias de Sustentación
   */
  public registrarYValidarPagoTasasSTD(
    expedienteId: string,
    payload: {
      numeroOperacion: string;
      monto: number;
      fechaPago: string;
      archivoVoucher: string;
    }
  ): { ok: boolean; error?: string } {
    const voucherCheck = this.validarUnicidadVoucherTupa(payload.numeroOperacion, expedienteId);
    if (!voucherCheck.valido) {
      return { ok: false, error: voucherCheck.error };
    }

    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };
    this.assertPermiso('E5_VALIDAR_TASAS_TUPA', exp);

    const sustList = this.getSustentaciones();
    let sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust) {
      sust = {
        expediente_id: expedienteId,
        aptitud_jurado: 'APTO',
        pago_tasas_validado: true,
        hoja_conformidad_firmada: false
      };
      sustList.push(sust);
    }

    sust.pago_tasas_validado = true;
    sust.comprobante_pago = {
      numero_operacion: payload.numeroOperacion.trim(),
      monto: payload.monto,
      fecha_pago: payload.fechaPago,
      archivo_voucher: payload.archivoVoucher,
      validado_por: 'Mesa de Partes STD / Especialista en Recaudación UNDC'
    };

    exp.subactividad_etapa5 = 'RESOLUCION_PROGRAMACION_SUSTENTACION';
    exp.turno_rol = 'Decanato';
    exp.turno_descripcion = 'Emitir y firmar la Resolución Decanal que aprueba el Informe Final y autoriza la Sustentación Pública.';
    exp.comentarios_recientes = `Comprobante de pago validado (Op. N° ${payload.numeroOperacion}, S/. ${payload.monto}). Expediente elevado al Decanato para emisión de Resolución de Sustentación.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación al Decanato
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Expediente Expedito para Resolución de Sustentación - ${exp.codigo_std}`,
      mensaje: `Se remite el expediente de ${exp.tesista_nombre} con Dictamen de Aptitud favorable de los 3 jurados y pago de tasas TUPA acreditado. Se solicita expedir la Resolución Decanal de Autorización y Fijación de Sustentación.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
    return { ok: true };
  }

  /**
   * Etapa 5 (Paso 1): El Tesista registra el comprobante de pago TUPA N° 401
   * y lo envía a Contabilidad / Tesorería para su validación previa.
   */
  public registrarComprobantePagoTesista(
    expedienteId: string,
    payload: {
      numeroOperacion: string;
      monto: number;
      fechaPago: string;
      archivoVoucher: string;
    }
  ): { ok: boolean; error?: string } {
    const voucherCheck = this.validarUnicidadVoucherTupa(payload.numeroOperacion, expedienteId);
    if (!voucherCheck.valido) {
      return { ok: false, error: voucherCheck.error };
    }

    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const sustList = this.getSustentaciones();
    let sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust) {
      sust = {
        expediente_id: expedienteId,
        aptitud_jurado: 'APTO',
        pago_tasas_validado: false,
        hoja_conformidad_firmada: false
      };
      sustList.push(sust);
    }

    sust.pago_tasas_validado = false;
    sust.comprobante_pago = {
      numero_operacion: payload.numeroOperacion.trim(),
      monto: payload.monto,
      fecha_pago: payload.fechaPago,
      archivo_voucher: payload.archivoVoucher,
      validado_por: 'PENDIENTE_TESORERIA'
    };

    exp.subactividad_etapa5 = 'VALIDACION_TASAS_STD';
    exp.turno_rol = 'Contabilidad / Tesorería';
    exp.turno_descripcion = `Validar voucher TUPA N° 401 (Op. ${payload.numeroOperacion.trim()}, S/. ${payload.monto}) del tesista ${exp.tesista_nombre}.`;
    exp.comentarios_recientes = `El tesista registró el voucher de pago TUPA N° 401 (Op. N° ${payload.numeroOperacion.trim()}). Pendiente de aprobación por Contabilidad / Tesorería.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Contabilidad / Tesorería',
      tipo_documento: 'SOLICITUD',
      canal: 'STD',
      asunto: `Validación de Pago TUPA N° 401 (${exp.codigo_proyecto_institucional || exp.codigo_std})`,
      mensaje: `El tesista ${exp.tesista_nombre} registró el comprobante de pago Op. N° ${payload.numeroOperacion.trim()} (S/. ${payload.monto}). Por favor valide el pago para habilitar su solicitud de sustentación.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
    return { ok: true };
  }

  /**
   * Etapa 5 (Paso 2): Contabilidad / Tesorería aprueba u observa el voucher TUPA N° 401.
   */
  public aprobarPagoTasasTesoreria(
    expedienteId: string,
    aprobado: boolean = true,
    observacion?: string
  ): { ok: boolean; error?: string } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust || !sust.comprobante_pago) {
      return { ok: false, error: 'No existe un comprobante de pago registrado para este expediente.' };
    }

    if (aprobado) {
      sust.pago_tasas_validado = true;
      sust.comprobante_pago = {
        ...sust.comprobante_pago,
        validado_por: 'Contabilidad / Tesorería UNDC (Aprobado)'
      };
      exp.turno_rol = 'Tesista';
      exp.turno_descripcion = 'Pago TUPA N° 401 aprobado por Tesorería. Presenta tu F.U.T. + Constancia de Aptitud + Voucher en Mesa de Partes Virtual (STD).';
      exp.comentarios_recientes = `Contabilidad / Tesorería aprobó el pago TUPA N° 401 (Op. ${sust.comprobante_pago.numero_operacion}). El tesista ya puede presentar su F.U.T. y requisitos en Mesa de Partes (STD).`;

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Contabilidad / Tesorería',
        origen_nombre: 'C.P.C. Patricia Mendoza Cuya (Tesorería)',
        destino_rol: 'Tesista',
        destinatario_usuario_id: exp.tesista_id,
        tipo_documento: 'CONSTANCIA',
        canal: 'Ambos',
        asunto: `Pago TUPA N° 401 Aprobado — Presentar F.U.T. en Mesa de Partes (${exp.codigo_proyecto_institucional || exp.codigo_std})`,
        mensaje: `Tu comprobante de pago Op. N° ${sust.comprobante_pago.numero_operacion} fue aprobado por Contabilidad / Tesorería. Ingresa a Mesa de Partes Virtual y adjunta: 1) F.U.T., 2) Constancia de Aptitud emitida por UI y 3) Voucher TUPA N° 401.`,
        leido: false,
        prioridad: 'URGENTE'
      });
    } else {
      const nroOp = sust.comprobante_pago.numero_operacion;
      sust.pago_tasas_validado = false;
      sust.comprobante_pago = undefined;
      exp.turno_rol = 'Tesista';
      exp.turno_descripcion = `Voucher Op. ${nroOp} observado por Tesorería: ${observacion || 'Verifique el comprobante y vuelva a registrarlo.'}`;
      exp.comentarios_recientes = exp.turno_descripcion;

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Contabilidad / Tesorería',
        origen_nombre: 'C.P.C. Patricia Mendoza Cuya (Tesorería)',
        destino_rol: 'Tesista',
        destinatario_usuario_id: exp.tesista_id,
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: `Voucher TUPA Observado (${exp.codigo_proyecto_institucional || exp.codigo_std})`,
        mensaje: `El comprobante Op. N° ${nroOp} fue observado: ${observacion || 'Registre un voucher válido.'}`,
        leido: false,
        prioridad: 'ALTA'
      });
    }

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
    this.notify();
    return { ok: true };
  }

  /**
   * Etapa 5 (Paso 3): Con el pago aprobado por Tesorería y el FUT de sustentación adjuntado,
   * el Tesista envía la Solicitud de Sustentación.
   */
  public enviarSolicitudSustentacionTesista(
    expedienteId: string,
    tieneDocumentoFut: boolean = false
  ): { ok: boolean; error?: string } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust || !sust.pago_tasas_validado) {
      return {
        ok: false,
        error: 'El pago de tasas TUPA N° 401 debe ser aprobado primero por Contabilidad / Tesorería antes de solicitar sustentación.'
      };
    }

    const tieneFutMp = this.getTramitesMesaPartes().some(
      t => t.expediente_id === expedienteId && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION'
    );
    if (!tieneFutMp && !tieneDocumentoFut) {
      return {
        ok: false,
        error: 'Debe adjuntar primero el F.U.T. firmado de Solicitud de Sustentación (PDF) en Mesa de Partes Virtual antes de enviar la solicitud.'
      };
    }

    (sust as any).solicitud_sustentacion_enviada = true;
    exp.subactividad_etapa5 = 'RESOLUCION_PROGRAMACION_SUSTENTACION';
    exp.turno_rol = 'Decanato';
    exp.turno_descripcion = 'Emitir y firmar la Resolución Decanal que aprueba el Informe Final y autoriza la Sustentación Pública.';
    exp.comentarios_recientes = `Solicitud formal de sustentación registrada por ${exp.tesista_nombre} con pago TUPA aprobado por Tesorería. Elevado a Decanato para RD de Sustentación.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Decanato',
      tipo_documento: 'SOLICITUD',
      canal: 'Ambos',
      asunto: `Solicitud de Sustentación Expedita para RD (${exp.codigo_proyecto_institucional || exp.codigo_std})`,
      mensaje: `El tesista ${exp.tesista_nombre} presentó su Solicitud de Sustentación con Dictamen de Aptitud favorable y pago TUPA N° 401 validado por Contabilidad / Tesorería. Listo para emisión de RD de Sustentación.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
    return { ok: true };
  }

  /**
   * Paso 2 (Etapa 5 -> Etapa 6): Tras Dictamen APTO del Jurado (>= 2/3), la Unidad de Investigación
   * emite la Constancia / Documento de Aptitud y notifica los requisitos al Tesista para tramitar
   * pago TUPA N° 401 y F.U.T. en Mesa de Partes (STD).
   */
  public emitirDocumentoAptoYNofificarTesista(
    expedienteId: string,
    numeroConstancia?: string
  ): { ok: boolean; error?: string; numeroConstancia?: string; urlPdf?: string } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const activeUser = this.getCurrentUser();
    const rol: string = activeUser?.rol || '';
    if (rol !== 'Unidad de Investigación' && rol !== 'SISTEMA') {
      return {
        ok: false,
        error: 'Solo la Unidad de Investigación puede emitir el Documento de Aptitud y notificar al tesista.'
      };
    }

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust || sust.aptitud_jurado !== 'APTO') {
      return {
        ok: false,
        error: 'El Jurado Evaluador debe declarar APTA la tesis antes de emitir el Documento de Aptitud.'
      };
    }

    const codProy = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
    const corrSeed = String(codProy).replace(/\D/g, '').slice(-3).padStart(3, '0') || '001';
    const nroConst = numeroConstancia?.trim() || `CA-${new Date().getFullYear()}-${corrSeed}`;
    const urlPdf = `/api/plantillas/constancia-aptitud?expedienteId=${encodeURIComponent(exp.id)}&inline=1`;

    (sust as any).documento_apto_emitido = true;
    (sust as any).numero_constancia_aptitud = nroConst;
    (sust as any).constancia_aptitud_url = urlPdf;
    (sust as any).fecha_emision_apto = new Date().toISOString().slice(0, 10);

    exp.etapa_actual = (Math.max(exp.etapa_actual || 5, 6) as any);
    exp.subactividad_etapa5 = 'APTO_SUSTENTACION';
    exp.subactividad_etapa6 = 'ACTO_SUSTENTACION_CALIFICACION';
    exp.turno_rol = 'Tesista';
    exp.turno_descripcion =
      'Descargar Constancia de Aptitud, pagar TUPA N° 401 (S/. 450) y presentar F.U.T. + Documento de Aptitud + Voucher en Mesa de Partes (STD).';
    exp.comentarios_recientes = `Unidad de Investigación emitió la Constancia de Aptitud (${nroConst}) y notificó requisitos al tesista para iniciar trámite de sustentación en Mesa de Partes.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: activeUser?.nombre || 'Unidad de Investigación FIA',
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: `Tesis APTA (${nroConst}) — Requisitos para Solicitar Fecha de Sustentación`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, su Informe Final fue declarado APTO. Descargue su Constancia de Aptitud (${nroConst}) en Fase 6 y presente por Mesa de Partes Virtual (STD): 1) F.U.T. de Fecha y Hora de Sustentación, 2) Constancia de Aptitud y 3) Comprobante de Pago TUPA N° 401 (S/. 450.00) validado por Tesorería.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: urlPdf,
      documento_nombre: `Constancia_Aptitud_${codProy}.pdf`
    });

    this.notify();
    return { ok: true, numeroConstancia: nroConst, urlPdf };
  }

  /**
   * Paso 5 (Etapa 6): Tras recibir el expediente completo derivado por Mesa de Partes (F.U.T. + Doc. Apto + Pago TUPA validado),
   * la Unidad de Investigación asigna Fecha, Hora y Auditorio y eleva el Informe a Decanato para la RD de Sustentación.
   */
  public confirmarFechaSustentacionYElevarDecanatoUI(
    expedienteId: string,
    datos: {
      fecha: string;
      hora: string;
      lugar: string;
      modalidad: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
    }
  ): { ok: boolean; error?: string } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { ok: false, error: 'Expediente no encontrado.' };

    const activeUser = this.getCurrentUser();
    const rol: string = activeUser?.rol || '';
    if (rol !== 'Unidad de Investigación' && rol !== 'SISTEMA') {
      return {
        ok: false,
        error: 'Solo la Unidad de Investigación puede programar la fecha de sustentación y elevar el expediente a Decanato.'
      };
    }

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust || sust.aptitud_jurado !== 'APTO') {
      return {
        ok: false,
        error: 'El Informe Final debe contar con Dictamen APTO del Jurado Evaluador.'
      };
    }

    const tieneFutMpDerivado =
      this.getTramitesMesaPartes().some(
        t => t.expediente_id === expedienteId && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION' && t.estado_std === 'DERIVADO_A_UI'
      ) || Boolean((exp as any).fut_sustentacion_derivado_ui);
    if (!tieneFutMpDerivado) {
      return {
        ok: false,
        error: 'Mesa de Partes (STD) debe haber derivado previamente el F.U.T., Voucher TUPA N° 401 y Constancia de Similitud a la Unidad de Investigación.'
      };
    }

    const codProy = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
    const corrSeed = String(codProy).replace(/\D/g, '').slice(-3).padStart(3, '0') || '001';
    const numeroInforme = `INFORME N° ${corrSeed}-${new Date().getFullYear()}-UNDC/VRA/DFI/UIFI`;
    const informeUrl = `/api/plantillas/informe-sustentacion?expedienteId=${encodeURIComponent(exp.id)}&inline=1`;

    sust.fecha_defensa = datos.fecha;
    sust.hora_defensa = datos.hora;
    sust.fecha_hora_defensa = `${datos.fecha} a las ${datos.hora}`;
    sust.lugar_defensa = datos.lugar;
    sust.modalidad_defensa = datos.modalidad;
    sust.pago_tasas_validado = true;
    (sust as any).fecha_confirmada_ui = true;
    (sust as any).solicitud_sustentacion_enviada = true;
    (sust as any).informe_sustentacion_nro = numeroInforme;
    (sust as any).informe_sustentacion_url = informeUrl;

    exp.etapa_actual = (Math.max(exp.etapa_actual || 5, 6) as any);
    exp.subactividad_etapa5 = 'RESOLUCION_PROGRAMACION_SUSTENTACION';
    exp.subactividad_etapa6 = 'ACTO_SUSTENTACION_CALIFICACION';
    (exp as any).informe_sustentacion_nro = numeroInforme;
    (exp as any).informe_sustentacion_url = informeUrl;
    exp.turno_rol = 'Decanato';
    exp.turno_descripcion = `Emitir Resolución Decanal de Sustentación (${datos.fecha} ${datos.hora} — ${datos.lugar}).`;
    exp.comentarios_recientes = `Unidad de Investigación programó la sustentación (${datos.fecha}, ${datos.hora} en ${datos.lugar}, modalidad ${datos.modalidad}) y elevó el ${numeroInforme} a Decanato.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: activeUser?.nombre || 'Unidad de Investigación FIA',
      destino_rol: 'Decanato',
      tipo_documento: 'INFORME_TECNICO',
      canal: 'Ambos',
      asunto: `Informe de Sustentación (${numeroInforme}) — ${exp.codigo_proyecto_institucional || exp.codigo_std}`,
      mensaje: `La Unidad de Investigación verificó F.U.T., Voucher TUPA N° 401 y Constancia de Similitud derivados por Mesa de Partes; programó la defensa para el ${datos.fecha} a las ${datos.hora} (${datos.lugar}) y eleva el ${numeroInforme} para emisión de la Resolución Decanal.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: informeUrl,
      documento_nombre: `Informe_Sustentacion_${codProy}.pdf`
    });

    this.notify();
    return { ok: true };
  }

  public confirmarFechaSustentacionUI(
    expedienteId: string,
    datos: {
      fecha: string;
      hora: string;
      lugar: string;
      modalidad: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
    }
  ): { ok: boolean; error?: string } {
    return this.confirmarFechaSustentacionYElevarDecanatoUI(expedienteId, datos);
  }

  /**
   * Actividad 5.4 - Emisión de Resolución Decanal de Autorización y Programación de Sustentación (Decanato)
   */
  public emitirResolucionSustentacionDecanato(
    expedienteId: string,
    resolucion: ResolucionDecanalData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_EMITIR_RD_SUSTENTACION', exp);

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.resolucion_sustentacion = resolucion.numero_resolucion;
      sust.resolucion_sustentacion_data = resolucion;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }

    exp.resolucion_sustentacion_data = resolucion;
    exp.resolucion_sustentacion_nro = resolucion.numero_resolucion;
    exp.subactividad_etapa5 = 'NOTIFICACION_PROTOCOLAR_ETAPA6';
    exp.turno_rol = 'Unidad de Investigación';
    exp.turno_descripcion = `Recepcionar la Resolución Decanal (${resolucion.numero_resolucion}) y notificar formalmente al Tesista, Asesor y Jurados.`;
    exp.comentarios_recientes = `Resolución Decanal ${resolucion.numero_resolucion} emitida y firmada digitalmente, autorizando el solemne acto de sustentación pública.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Decanato',
      origen_nombre: 'Dr. Fernando Morales Bustamante (Decano)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Resolución Decanal Oficial: Autorización de Sustentación (${resolucion.numero_resolucion})`,
      mensaje: `Se expide la Resolución autorizando la defensa pública de la tesis de ${exp.tesista_nombre}. Proceder con la citación protocolar formal al tesista, asesor y jurados.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: resolucion.archivo_pdf_url || undefined,
      documento_nombre: resolucion.archivo_pdf_nombre || undefined
    });

    this.notify();
  }

  /**
   * Paso 7 (Etapa 6) - Notificación Protocolar de la RD de Sustentación a Tesista, Asesor y Jurados
   */
  public notificarCitacionProtocolarYPasarEtapa6(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_NOTIFICAR_PASE_ETAPA6', exp);

    exp.etapa_actual = 6;
    exp.subactividad_etapa5 = 'NOTIFICACION_PROTOCOLAR_ETAPA6';
    exp.subactividad_etapa6 = 'ACTO_SUSTENTACION_CALIFICACION';
    if (!exp.resolucion_sustentacion_data) {
      const sustRd = this.getSustentacionByExpediente(expedienteId)?.resolucion_sustentacion_data;
      if (sustRd) {
        exp.resolucion_sustentacion_data = { ...sustRd, recepcionada_ui: true };
      } else {
        exp.resolucion_sustentacion_data = {
          numero_resolucion: exp.resolucion_sustentacion_nro || 'RD-SUST',
          fecha_emision: new Date().toISOString().substring(0, 10),
          emitida_por: 'Decanato',
          recepcionada_ui: true
        } as any;
      }
    } else {
      exp.resolucion_sustentacion_data.recepcionada_ui = true;
    }
    const sustListNotif = this.getSustentaciones();
    const sustItemNotif = sustListNotif.find(s => s.expediente_id === expedienteId);
    if (sustItemNotif?.resolucion_sustentacion_data) {
      sustItemNotif.resolucion_sustentacion_data.recepcionada_ui = true;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustListNotif));
    }
    exp.turno_rol = 'Jurado Evaluador';
    exp.turno_descripcion = 'Calificar acto de sustentación pública y suscribir el Acta Oficial.';
    exp.comentarios_recientes = `Resolución Decanal y cédulas de citación notificadas al Tesista, Asesor y Jurados. Mesa evaluadora convocada.`;

    const sust = this.getSustentacionByExpediente(expedienteId);
    const rdNro = sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro || 'RD-SUST';
    const fechaDefensa = sust?.fecha_defensa || 'Fecha programada';
    const horaDefensa = sust?.hora_defensa || 'Hora programada';
    const lugarDefensa = sust?.lugar_defensa || 'Auditorio de la Facultad de Ingeniería';
    const docUrl = exp.resolucion_sustentacion_data?.archivo_pdf_url || sust?.resolucion_sustentacion_data?.archivo_pdf_url;
    const docNom = exp.resolucion_sustentacion_data?.archivo_pdf_nombre || `${rdNro}.pdf`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // 1. Cédula al Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `CÉDULA DE CITACIÓN OFICIAL (${rdNro}): Defensa Pública (${exp.codigo_proyecto_institucional || exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, se notifica la ${rdNro} y se le cita al acto de sustentación pública fijado para el ${fechaDefensa} a las ${horaDefensa} en ${lugarDefensa}. Presentarse con 30 minutos de anticipación.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: docUrl,
      documento_nombre: docNom
    });

    // 2. Notificación al Asesor (y Coasesor si hubiera)
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Asesor / Coasesor',
      destinatario_usuario_id: exp.asesor_id || undefined,
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Notificación de Sustentación (${rdNro}): Tesista ${exp.tesista_nombre}`,
      mensaje: `Estimado(a) ${exp.asesor_nombre || 'Asesor(a)'}, se notifica la ${rdNro} que programa la sustentación pública de su asesorado(a) ${exp.tesista_nombre} para el ${fechaDefensa} a las ${horaDefensa} en ${lugarDefensa}.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: docUrl,
      documento_nombre: docNom
    });

    // 3. Cédula al Jurado Evaluador
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Cédula de Citación a Jurado (${rdNro}): Sustentación de ${exp.tesista_nombre}`,
      mensaje: `Estimados miembros del Jurado Evaluador: Se notifica la ${rdNro} y se les convoca al acto de sustentación pública el día ${fechaDefensa} a las ${horaDefensa} en ${lugarDefensa}.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: docUrl,
      documento_nombre: docNom
    });

    this.notify();
  }

  // =========================================================================
  // --- METODOS ETAPA 6: SUSTENTACIÓN PÚBLICA Y CIERRE ---
  // =========================================================================

  private validarAislamientoJuradoTitular(
    exp: ExpedienteTitulacion,
    juradoRol: 'Presidente' | 'Secretario' | 'Vocal'
  ) {
    const activeUser = this.getCurrentUser();
    const jExist = this.getJuradoByExpedienteId(exp.id);
    const soloUnaCuentaJurado =
      this.getUsers().filter(u => u.rol === 'Jurado Evaluador').length <= 1;
    if (activeUser && activeUser.rol === 'Jurado Evaluador' && !soloUnaCuentaJurado) {
      const miCargo = this.obtenerCargoJuradoUsuario(activeUser, exp, jExist);
      if (!miCargo || miCargo === 'Accesitario') {
        throw new Error(
          `Aislamiento de Jurado: Su cuenta (${activeUser.nombre}) no figura como jurado titular asignado en el expediente ${exp.codigo_std}.`
        );
      }
      if (miCargo !== juradoRol) {
        throw new Error(
          `Aislamiento de Jurado: Su cargo asignado en este expediente es "${miCargo}" (no "${juradoRol}").`
        );
      }
    }
    return { activeUser, jExist };
  }

  /**
   * Actividad 6.1a - Registro individual de calificación de sustentación por cada jurado (Presidente, Secretario, Vocal).
   * Cuando los 3 jurados registran su nota, calcula automáticamente el promedio redondeado y emite el Acta Oficial.
   */
  public registrarCalificacionJuradoSustentacion(
    expedienteId: string,
    juradoRol: 'Presidente' | 'Secretario' | 'Vocal',
    nota: number,
    observaciones?: string
  ): { completado: boolean; registradas: number; promedio?: number } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { completado: false, registradas: 0 };
    this.assertPermiso('E6_CALIFICAR_SUSTENTACION', exp);

    const { activeUser, jExist } = this.validarAislamientoJuradoTitular(exp, juradoRol);
    const notaNum = Math.max(0, Math.min(20, Math.round(Number(nota))));
    const cargoKey = juradoRol.toLowerCase() as 'presidente' | 'secretario' | 'vocal';
    const nombreJurado =
      juradoRol === 'Presidente'
        ? jExist?.presidente_nombre || activeUser?.nombre || 'Presidente'
        : juradoRol === 'Secretario'
        ? jExist?.secretario_nombre || activeUser?.nombre || 'Secretario'
        : jExist?.vocal_nombre || activeUser?.nombre || 'Vocal';

    if (!exp.calificaciones_sustentacion_detalladas) {
      exp.calificaciones_sustentacion_detalladas = {};
    }
    exp.calificaciones_sustentacion_detalladas[cargoKey] = {
      cargo: juradoRol,
      jurado_id: activeUser?.id,
      jurado_nombre: nombreJurado,
      nota: notaNum,
      aprobado: notaNum >= 11,
      observaciones: (observaciones || '').trim() || undefined,
      fecha: new Date().toISOString()
    };

    const cPres = exp.calificaciones_sustentacion_detalladas.presidente;
    const cSec = exp.calificaciones_sustentacion_detalladas.secretario;
    const cVoc = exp.calificaciones_sustentacion_detalladas.vocal;
    const registradasList = [cPres, cSec, cVoc].filter(Boolean);
    const registradas = registradasList.length;

    if (registradas < 3 || !cPres || !cSec || !cVoc) {
      exp.comentarios_recientes = `Calificación de sustentación registrada por ${juradoRol}: ${notaNum}/20 (${registradas}/3 jurados). Pendiente calificación de los demás miembros.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
      this.notify();
      return { completado: false, registradas };
    }

    const promedio = Math.round((cPres.nota + cSec.nota + cVoc.nota) / 3);
    const aprobadosCount = [cPres, cSec, cVoc].filter(c => c.nota >= 11).length;
    const calificacionCualitativa: ActaSustentacionData['calificacion_cualitativa'] =
      promedio < 11 || aprobadosCount < 2
        ? 'DESAPROBADO'
        : promedio >= 18 && aprobadosCount === 3
        ? 'APROBADO_CON_EXCELENCIA'
        : aprobadosCount === 3
        ? 'APROBADO_POR_UNANIMIDAD'
        : 'APROBADO_POR_MAYORIA';

    const acuerdos = [cPres, cSec, cVoc]
      .filter(c => c.observaciones)
      .map(c => `${c.cargo}: ${c.observaciones}`);
    if (acuerdos.length === 0) {
      acuerdos.push(
        calificacionCualitativa === 'DESAPROBADO'
          ? 'Acto de sustentación desaprobado por el Jurado Evaluador.'
          : 'Acto de sustentación aprobado. El sustentante procederá a suscribir/recabar la Hoja de Conformidad.'
      );
    }

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.calificarActoSustentacion(expedienteId, {
      notaCuantitativa: promedio,
      calificacionCualitativa,
      numeroActa: `ACTA-SUST-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
      acuerdos
    });

    return { completado: true, registradas: 3, promedio };
  }

  /**
   * Actividad 6.1 - Calificación del Acto de Sustentación y Generación de Acta Oficial
   */
  public calificarActoSustentacion(
    expedienteId: string,
    payload: {
      notaCuantitativa: number;
      calificacionCualitativa: 'APROBADO_CON_EXCELENCIA' | 'APROBADO_POR_UNANIMIDAD' | 'APROBADO_POR_MAYORIA' | 'DESAPROBADO';
      numeroActa: string;
      acuerdos: string[];
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E6_CALIFICAR_SUSTENTACION', exp);

    const sustList = this.getSustentaciones();
    let sust = sustList.find(s => s.expediente_id === expedienteId);
    if (!sust) {
      sust = {
        expediente_id: expedienteId,
        aptitud_jurado: 'APTO',
        pago_tasas_validado: true,
        hoja_conformidad_firmada: false
      };
      sustList.push(sust);
    }

    const jur = this.getJuradoByExpedienteId(expedienteId);
    const terna = {
      presidente: { nombre: jur?.presidente_nombre || exp.acta_comite_data?.presidente?.nombre || 'Dr. Roberto Carlos Flores Díaz' },
      secretario: { nombre: jur?.secretario_nombre || exp.acta_comite_data?.secretario?.nombre || 'Mg. Ana Belén Solano Vera' },
      vocal: { nombre: jur?.vocal_nombre || exp.acta_comite_data?.vocal?.nombre || 'Dr. Jorge Luis Carrión Prado' }
    };

    const actaData: ActaSustentacionData = {
      numero_acta: payload.numeroActa,
      fecha_sustentacion: sust.fecha_defensa || new Date().toLocaleDateString('es-PE'),
      hora_inicio: sust.hora_defensa || '10:00 AM',
      hora_fin: '11:30 AM',
      lugar: sust.lugar_defensa || 'Auditorio de la Facultad de Ingeniería',
      modalidad: sust.modalidad_defensa || 'PRESENCIAL',
      nota_cuantitativa: payload.notaCuantitativa,
      calificacion_cualitativa: payload.calificacionCualitativa,
      presidente_nombre: terna.presidente.nombre,
      secretario_nombre: terna.secretario.nombre,
      vocal_nombre: terna.vocal.nombre,
      asesor_nombre: exp.asesor_nombre,
      tesista_nombre: exp.tesista_nombre,
      titulo_tesis: exp.titulo,
      facultad: exp.facultad,
      escuela: exp.escuela_profesional,
      grado_optado:
        exp.modalidad_titulacion === 'Trabajo de Investigación (Bachiller)'
          ? `Grado Académico de Bachiller (${exp.escuela_profesional})`
          : `Título Profesional (${exp.escuela_profesional})`,
      acuerdos: payload.acuerdos,
      firma_presidente: `Firma Digital: ${terna.presidente.nombre} (Presidente de Jurado)`,
      firma_secretario: `Firma Digital: ${terna.secretario.nombre} (Secretario de Jurado)`,
      firma_vocal: `Firma Digital: ${terna.vocal.nombre} (Vocal de Jurado)`,
      qr_acta: `QR-UNDC-ACTA-SUST-${payload.numeroActa}`
    };

    sust.nota_acta = payload.notaCuantitativa;
    sust.calificacion_cualitativa = payload.calificacionCualitativa;
    sust.acta_sustentacion_data = actaData;

    exp.acta_sustentacion_data = actaData;
    const esDesaprobado = payload.calificacionCualitativa === 'DESAPROBADO' || payload.notaCuantitativa < 11;
    exp.estado_expediente = esDesaprobado ? 'OBSERVADO' : 'SUSTENTADO';
    exp.subactividad_etapa6 = 'ACTA_SUSTENTACION_GENERADA';
    exp.turno_rol = esDesaprobado ? 'Unidad de Investigación' : 'Jurado Evaluador';
    exp.turno_descripcion = esDesaprobado
      ? 'Sustentación desaprobada: gestionar nueva fecha según Reglamento de Grados y Títulos.'
      : 'Suscribir Hoja de Conformidad (Post-Sustentación) por los 3 miembros del jurado.';
    exp.comentarios_recientes = esDesaprobado
      ? `Acta de Sustentación N° ${payload.numeroActa} suscrita con nota ${payload.notaCuantitativa}/20 (DESAPROBADO).`
      : `Acta de Sustentación N° ${payload.numeroActa} suscrita. Calificación promedio: ${payload.notaCuantitativa}/20 (${payload.calificacionCualitativa.replace(/_/g, ' ')}). Jurados convocados para Hoja de Conformidad.`;

    this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación oficial
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Jurado Evaluador',
      origen_nombre: terna.presidente.nombre,
      destino_rol: 'Tesista',
      tipo_documento: 'ACTA',
      canal: 'Ambos',
      asunto: esDesaprobado
        ? `Resultado de Sustentación: Acta N° ${payload.numeroActa} (${exp.codigo_std})`
        : `¡Defensa Aprobada! Acta de Sustentación N° ${payload.numeroActa} (${exp.codigo_std})`,
      mensaje: esDesaprobado
        ? `Estimado(a) ${exp.tesista_nombre}, el jurado registró el Acta N° ${payload.numeroActa} con calificación ${payload.notaCuantitativa}/20 (DESAPROBADO). Consulte con la Unidad de Investigación para nueva programación.`
        : `Estimado(a) ${exp.tesista_nombre}, felicitaciones: su sustentación ha concluido con la calificación promedio de ${payload.notaCuantitativa}/20 (${payload.calificacionCualitativa.replace(/_/g, ' ')}). El jurado procederá con la Hoja de Conformidad final.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 6.2a - Firma o solicitud de corrección individual por cada jurado en la Hoja de Conformidad (Art. 31° RCU 068-2026).
   */
  public registrarFirmaConformidadJurado(
    expedienteId: string,
    juradoRol: 'Presidente' | 'Secretario' | 'Vocal',
    aprobado: boolean,
    comentarios: string = 'Versión definitiva verificada a satisfacción del Jurado Evaluador.'
  ): { completado: boolean; observado?: boolean; firmas?: number } {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return { completado: false };
    this.assertPermiso('E6_FIRMAR_HOJA_CONFORMIDAD', exp);

    const { activeUser, jExist } = this.validarAislamientoJuradoTitular(exp, juradoRol);
    const cargoKey = juradoRol.toLowerCase() as 'presidente' | 'secretario' | 'vocal';
    const nombreJurado =
      juradoRol === 'Presidente'
        ? jExist?.presidente_nombre || activeUser?.nombre || 'Presidente'
        : juradoRol === 'Secretario'
        ? jExist?.secretario_nombre || activeUser?.nombre || 'Secretario'
        : jExist?.vocal_nombre || activeUser?.nombre || 'Vocal';

    if (!exp.firmas_conformidad_detalladas) {
      exp.firmas_conformidad_detalladas = {};
    }

    if (!aprobado) {
      const motivoTxt = (comentarios || '').trim() || 'Subsanar observaciones de forma/fondo en el documento final.';
      const plazoLimite = new Date(Date.now() + 15 * 86400000).toISOString().substring(0, 10);
      exp.firmas_conformidad_detalladas[cargoKey] = {
        cargo: juradoRol,
        jurado_id: activeUser?.id,
        jurado_nombre: nombreJurado,
        estado: 'OBSERVADO',
        comentarios: motivoTxt,
        fecha: new Date().toISOString()
      };
      exp.observacion_post_sustentacion = {
        observador: `${nombreJurado} (${juradoRol})`,
        motivo: motivoTxt,
        fecha: new Date().toISOString(),
        plazo_limite: plazoLimite,
        subsanado: false
      };
      exp.turno_rol = 'Tesista';
      exp.turno_descripcion = `Subsanar observaciones post-sustentación (plazo máx. 15 días calendario hasta ${plazoLimite}, Art. 31° RCU 068-2026) y subir versión corregida.`;
      exp.comentarios_recientes = `Correcciones post-sustentación solicitadas por ${juradoRol}: "${motivoTxt}". Plazo hasta ${plazoLimite}.`;

      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: `${nombreJurado} (${juradoRol})`,
        destino_rol: 'Tesista',
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: `Correcciones Post-Sustentación (Art. 31°) - ${exp.codigo_std}`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, el jurado (${juradoRol}) solicita subsanar observaciones en el documento final: "${motivoTxt}". Dispone hasta ${plazoLimite} (15 días calendario) para subir la versión corregida.`,
        leido: false,
        prioridad: 'ALTA'
      });

      this.notify();
      return { completado: false, observado: true };
    }

    exp.firmas_conformidad_detalladas[cargoKey] = {
      cargo: juradoRol,
      jurado_id: activeUser?.id,
      jurado_nombre: nombreJurado,
      estado: 'FIRMADO',
      comentarios: (comentarios || '').trim() || 'Conforme.',
      fecha: new Date().toISOString()
    };

    const estados = [
      exp.firmas_conformidad_detalladas.presidente?.estado,
      exp.firmas_conformidad_detalladas.secretario?.estado,
      exp.firmas_conformidad_detalladas.vocal?.estado
    ];
    const nFirmas = estados.filter(e => e === 'FIRMADO').length;

    if (nFirmas < 3) {
      exp.comentarios_recientes = `Hoja de Conformidad firmada por ${juradoRol} (${nFirmas}/3 firmas). Pendiente conformidad de los demás miembros del jurado.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
      this.notify();
      return { completado: false, firmas: nFirmas };
    }

    if (exp.observacion_post_sustentacion) {
      exp.observacion_post_sustentacion.subsanado = true;
    }
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    const resumenComentarios = [
      exp.firmas_conformidad_detalladas.presidente,
      exp.firmas_conformidad_detalladas.secretario,
      exp.firmas_conformidad_detalladas.vocal
    ]
      .filter(f => f?.comentarios)
      .map(f => `${f!.cargo}: ${f!.comentarios}`)
      .join(' | ');

    this.firmarHojaConformidadJurados(expedienteId, resumenComentarios || comentarios);
    return { completado: true, firmas: 3 };
  }

  /**
   * Actividad 6.2b - Subsanación por el Tesista del documento final tras observaciones post-sustentación (Art. 31°).
   */
  public subsanarObservacionPostSustentacion(
    expedienteId: string,
    archivoUrl: string,
    archivoNombre: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    exp.informe_final_url = archivoUrl;
    exp.informe_final_nombre = archivoNombre;
    if (exp.observacion_post_sustentacion) {
      exp.observacion_post_sustentacion.subsanado = true;
      exp.observacion_post_sustentacion.archivo_corregido_url = archivoUrl;
      exp.observacion_post_sustentacion.archivo_corregido_nombre = archivoNombre;
      exp.observacion_post_sustentacion.fecha_subsanacion = new Date().toISOString();
    }
    if (exp.firmas_conformidad_detalladas) {
      for (const k of ['presidente', 'secretario', 'vocal'] as const) {
        if (exp.firmas_conformidad_detalladas[k]?.estado === 'OBSERVADO') {
          exp.firmas_conformidad_detalladas[k] = {
            ...exp.firmas_conformidad_detalladas[k]!,
            estado: 'PENDIENTE'
          };
        }
      }
    }
    exp.turno_rol = 'Jurado Evaluador';
    exp.turno_descripcion = 'Revisar subsanación post-sustentación y firmar Hoja de Conformidad.';
    exp.comentarios_recientes = `Tesista subsanó observaciones post-sustentación con el archivo "${archivoNombre}". Habilitado para firma de Hoja de Conformidad.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `Subsanación Post-Sustentación Cargada (${exp.codigo_std})`,
      mensaje: `El tesista ${exp.tesista_nombre} subió la versión final corregida (${archivoNombre}). Proceder con la revisión y firma de la Hoja de Conformidad.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 6.2 - Firma de Hoja de Conformidad y Levantamiento de Observaciones Finales
   */
  public firmarHojaConformidadJurados(
    expedienteId: string,
    comentarios: string = 'Versión definitiva empastada y digital verificada a satisfacción del Jurado Evaluador.'
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E6_FIRMAR_HOJA_CONFORMIDAD', exp);

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.hoja_conformidad_firmada = true;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }
    exp.etapa_actual = Math.max(exp.etapa_actual || 6, 7) as any;
    exp.turno_rol = 'Tesista';
    exp.turno_descripcion = 'Ingresar ORCID y solicitar publicación de tesis en el Repositorio Institucional (Fase 7).';

    const jur = this.getJuradoByExpedienteId(expedienteId);
    const terna = {
      presidente: { nombre: jur?.presidente_nombre || exp.acta_comite_data?.presidente?.nombre || 'Dr. Roberto Carlos Flores Díaz' },
      secretario: { nombre: jur?.secretario_nombre || exp.acta_comite_data?.secretario?.nombre || 'Mg. Ana Belén Solano Vera' },
      vocal: { nombre: jur?.vocal_nombre || exp.acta_comite_data?.vocal?.nombre || 'Dr. Jorge Luis Carrión Prado' }
    };

    exp.hoja_conformidad_data = {
      firmada: true,
      fecha: new Date().toISOString(),
      comentarios: comentarios,
      presidente_firma: terna.presidente.nombre,
      secretario_firma: terna.secretario.nombre,
      vocal_firma: terna.vocal.nombre
    };

    exp.subactividad_etapa6 = 'PASE_ETAPA7_REPOSITORIO';
    exp.comentarios_recientes = `Hoja de Conformidad y Levantamiento de Observaciones firmada digitalmente por el Jurado Evaluador (3/3). Expediente expedito para depósito en Biblioteca Central (Etapa 7).`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Jurado Evaluador',
      origen_nombre: terna.presidente.nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: `Hoja de Conformidad de Sustentación Suscrita - ${exp.codigo_std}`,
      mensaje: `Los jurados confirman el levantamiento absoluto de observaciones post-defensa. Se eleva a la Unidad para pase a Biblioteca Central.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 6.3 - Formalizar Pase a Etapa 7: Repositorio y Cierre (Biblioteca Central)
   */
  public formalizarPaseEtapa7Repositorio(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E6_PASAR_ETAPA7', exp);

    exp.etapa_actual = 7;
    exp.subactividad_etapa7 = 'SOLICITUD_INCLUSION_REPOSITORIO';
    exp.comentarios_recientes = 'Etapa 6 concluida con éxito. Expediente habilitado para que el tesista solicite inclusión en Repositorio Institucional.';

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Biblioteca Central',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Expediente Sustentado para Depósito en Repositorio ALICIA: ${exp.tesista_nombre}`,
      mensaje: `Estimado Coordinador de Repositorio, se remite la tesis sustentada y aprobada con Acta y Hoja de Conformidad para su validación de metadatos SUNEDU/ALICIA y emisión de la Constancia de Repositorio institucional.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 7.1 - Solicitar Inclusión en Repositorio Institucional (Tesista)
   */
  public solicitarInclusionRepositorioTesista(
    expedienteId: string,
    data: SolicitudRepositorioData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E7_SOLICITAR_INCLUSION_REPOSITORIO', exp);

    exp.subactividad_etapa7 = 'DERIVADO_BIBLIOTECA';
    exp.solicitud_repositorio_data = data;
    exp.turno_rol = 'Biblioteca Central';
    exp.turno_descripcion = 'Publicar la tesis en el Repositorio Institucional (ALICIA / RENATI) y emitir la Constancia de Repositorio.';
    exp.comentarios_recientes = `Solicitud de Inclusión en Repositorio enviada vía ${data.canal}. Metadatos y autorización Open Access registrados. Remitido a Biblioteca Central.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: data.canal === 'Correo Electrónico' ? 'Correo Electrónico' : 'STD',
      asunto: `Solicitud de Inclusión en Repositorio Institucional - ${exp.codigo_std}`,
      mensaje: `El tesista ${exp.tesista_nombre} ha remitido la versión final de su tesis con la Hoja de Conformidad visada, ORCID (${data.orcid}), resumen bilingüe y autorización de acceso abierto. Se solicita derivación a Biblioteca Central.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 7.2a - Derivar a Biblioteca Central (Unidad de Investigación)
   */
  public derivarABibliotecaCentral(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E7_DERIVAR_BIBLIOTECA', exp);

    exp.subactividad_etapa7 = 'DERIVADO_BIBLIOTECA';
    exp.comentarios_recientes = 'Expediente derivado formalmente a la Dirección de Biblioteca Central mediante Oficio STD para catalogación y asignación de identificadores.';

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Biblioteca Central',
      tipo_documento: 'OFICIO',
      canal: 'STD',
      asunto: `Derivación de Tesis para Repositorio ALICIA/RENATI: ${exp.tesista_nombre}`,
      mensaje: `Se remite el expediente ${exp.codigo_std} debidamente sustentado y con Hoja de Conformidad suscrita para catalogación, validación ALICIA y emisión de la Constancia de Repositorio.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  /**
   * Actividad 7.2b - Publicar Tesis y Emitir Constancia de Repositorio (Biblioteca Central)
   */
  public publicarTesisYRemitirConstanciaBiblioteca(
    expedienteId: string,
    constancia: ConstanciaRepositorioData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E7_PUBLICAR_REPOSITORIO_BIBLIOTECA', exp);

    exp.subactividad_etapa7 = 'CONSTANCIA_REPOSITORIO_EMITIDA';
    exp.constancia_repositorio_data = constancia;
    exp.comentarios_recientes = `Tesis publicada con éxito en el Repositorio Institucional UNDC (${constancia.handle_id} / ${constancia.doi}). Constancia oficial ${constancia.numero_constancia} emitida por Biblioteca Central.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Actualizar sustentaciones
    const sustentaciones = this.getSustentaciones();
    const sust = sustentaciones.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.constancia_repositorio_url = constancia.url_repositorio;
      sust.constancia_repositorio_data = constancia;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
    }

    // Notificar a Unidad de Investigación y a Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Biblioteca Central',
      origen_nombre: 'Lic. Miguel Ángel Chumpitaz Lara (Coordinador Repositorio)',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: `Constancia de Repositorio Emitida: ${constancia.numero_constancia} - ${exp.tesista_nombre}`,
      mensaje: `La tesis ha sido catalogada y publicada satisfactoriamente conforme a las directrices de ALICIA CONCYTEC y SUNEDU. Handle: ${constancia.url_repositorio}. Se adjunta Constancia ${constancia.numero_constancia}.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Biblioteca Central',
      origen_nombre: 'Lic. Miguel Ángel Chumpitaz Lara (Coordinador Repositorio)',
      destino_rol: 'Tesista',
      tipo_documento: 'CONSTANCIA',
      canal: 'Correo Electrónico',
      asunto: `¡Tu Tesis ha sido publicada en el Repositorio UNDC! Constancia N° ${constancia.numero_constancia}`,
      mensaje: `Felicitaciones ${exp.tesista_nombre}, tu trabajo de investigación ya está en acceso abierto en el Repositorio UNDC. Puedes acceder con tu Handle: ${constancia.url_repositorio}.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  /**
   * Actividad 7.3 - Emitir Constancia de Entrega de Informe Final y Cierre Definitivo (Unidad de Investigación)
   */
  public emitirConstanciaEntregaFinalYConcluir(
    expedienteId: string,
    constanciaEntrega: ConstanciaEntregaFinalData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E7_EMITIR_CONSTANCIA_FINAL', exp);

    exp.subactividad_etapa7 = 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';
    exp.estado_expediente = 'CONCLUIDO';
    exp.constancia_entrega_final_data = constanciaEntrega;
    exp.comentarios_recientes = `¡PROCESO 1: GESTIÓN DE TITULACIÓN CONCLUIDO AL 100%! Constancia de Entrega de Informe Final ${constanciaEntrega.numero_constancia} emitida por la Unidad de Investigación. Expediente derivado a Decanato para expedición de Diploma.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Actualizar sustentaciones
    const sustentaciones = this.getSustentaciones();
    const sust = sustentaciones.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.constancia_entrega_final_url = buildMinimalInstitutionalPdfDataUrl(
        `Constancia de Entrega Final ${constanciaEntrega.numero_constancia}`,
        `${exp.codigo_std} - ${exp.tesista_nombre}`
      );
      sust.constancia_entrega_final_data = constanciaEntrega;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
    }

    // Notificar a Decanato (Emisión de Diploma)
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'STD',
      asunto: `Oficio N° ${exp.codigo_std}-UI: Expediente de Titulación Culminado al 100% - Pase para Diploma`,
      mensaje: `Se remite el Expediente Digital Completo de Titulación N° ${exp.codigo_std} perteneciente al graduando ${exp.tesista_nombre}, debidamente sustentado, aprobado con mención y con depósito formal en Repositorio Institucional (Constancia ${constanciaEntrega.numero_constancia_repositorio}). Se solicita elevar al Consejo de Facultad para la expedición de la Resolución de Grado y Título.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    // Notificar a Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `¡Felicidades! Trámite de Titulación Culminado Exitosamente - Constancia ${constanciaEntrega.numero_constancia}`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, la Unidad de Investigación de la Universidad Nacional de Cañete te felicita por haber completado al 100% las 7 etapas del Proceso de Titulación. Tu expediente ha sido derivado a Decanato y Secretaría General para la confección de tu Diploma Oficial de Título Profesional.`,
      leido: false,
      prioridad: 'ALTA'
    });

    this.notify();
  }

  // =========================================================================
  // POTENCIACIÓN NORMATIVA UNDC (ETAPAS 1, 2, 3, 5 Y 7)
  // =========================================================================

  /**
   * Etapa 1 — Art. 7 RCU N° 068-2026-UNDC:
   * Control de cupo máximo de 3 asesorías activas por docente ordinario
   * (salvo excepción expresa autorizada por la Unidad de Investigación).
   */
  public validarCupoAsesorUNDC(
    asesorId: string,
    excepcionAutorizada = false,
    expedienteIdActual?: string
  ): {
    permitido: boolean;
    asesoriasActivas: number;
    maximoPermitido: number;
    requiereExcepcion: boolean;
    disponibleCatalogo: boolean;
    mensaje: string;
  } {
    const catalogo = this.getCatalogoDocentes();
    const docente = catalogo.find(d => d.id === asesorId || d.usuario_id === asesorId);
    const MAX_ASESORIAS = docente?.tope_asesorias ?? 3;

    let cargaReal = docente ? docente.asesorias_activas : 0;
    if (docente && expedienteIdActual) {
      const expActual = this.getExpedienteById(expedienteIdActual);
      if (
        expActual &&
        expActual.estado_expediente !== 'CONCLUIDO' &&
        (expActual.asesor_id === docente.id ||
          (docente.usuario_id && expActual.asesor_id === docente.usuario_id) ||
          normalizePersonName(expActual.asesor_nombre) === normalizePersonName(docente.nombre))
      ) {
        // Si ya está asignado a este mismo expediente, evaluar con la carga incluyendo esta asesoría (máx 3)
        cargaReal = Math.max(0, cargaReal - 1);
      }
    }

    if (docente && docente.disponible === false) {
      return {
        permitido: false,
        asesoriasActivas: docente.asesorias_activas,
        maximoPermitido: MAX_ASESORIAS,
        requiereExcepcion: false,
        disponibleCatalogo: false,
        mensaje: `Docente NO DISPONIBLE: ${docente.nombre} no se encuentra habilitado en el catálogo vigente (${docente.motivo_indisponibilidad || 'Licencia académica'}).`
      };
    }

    if (cargaReal >= MAX_ASESORIAS && !excepcionAutorizada) {
      return {
        permitido: false,
        asesoriasActivas: docente?.asesorias_activas ?? cargaReal,
        maximoPermitido: MAX_ASESORIAS,
        requiereExcepcion: true,
        disponibleCatalogo: true,
        mensaje: `Art. 7 RCU N° 068-2026-UNDC: El docente ${docente?.nombre || asesorId} registra ${docente?.asesorias_activas ?? cargaReal}/${MAX_ASESORIAS} asesorías activas (cupo máximo cubierto). Seleccione otro docente disponible o active la Excepción Justificada por la Unidad de Investigación.`
      };
    }

    const displayCount = docente?.asesorias_activas ?? cargaReal;
    return {
      permitido: true,
      asesoriasActivas: displayCount,
      maximoPermitido: MAX_ASESORIAS,
      requiereExcepcion: cargaReal >= MAX_ASESORIAS,
      disponibleCatalogo: true,
      mensaje:
        cargaReal >= MAX_ASESORIAS
          ? `Asesoría habilitada con Excepción Justificada (Art. 7 RCU 068-2026) autorizada por la Unidad de Investigación (${displayCount}/${MAX_ASESORIAS}).`
          : `Cupo reglamentario conforme (${displayCount}/${MAX_ASESORIAS} asesorías activas).`
    };
  }

  /**
   * Etapa 1 — Art. 7 RCU N° 068-2026-UNDC:
   * Registro de Asesor Externo con Declaración Jurada de Estándares Metodológicos.
   */
  public registrarAsesorExternoEtapa1(expedienteId: string, asesorExterno: AsesorExternoData) {
    const exp = this.getExpedienteById(expedienteId);
    if (!exp) return undefined;

    exp.es_asesor_externo = true;
    exp.asesor_externo_data = asesorExterno;
    exp.asesor_id = `ext-${asesorExterno.dni || Date.now()}`;
    exp.asesor_nombre = `${asesorExterno.grado_academico} ${asesorExterno.nombre} (Asesor Externo - ${asesorExterno.institucion_origen})`;
    exp.comentarios_recientes = `Asesor Externo registrado conforme al Art. 7 RCU 068-2026 (${asesorExterno.nombre} — ${asesorExterno.institucion_origen}) con Declaración Jurada Metodológica adjunta.`;

    this.updateExpediente(exp);
    return exp;
  }

  /**
   * Etapas 2 y 5 — RCO N° 503-2025-UNDC y Ley N° 31814:
   * Registro de Declaración Jurada de Uso de Inteligencia Artificial.
   */
  public registrarDeclaracionUsoIA(expedienteId: string, declaracion: DeclaracionUsoIAData) {
    const exp = this.getExpedienteById(expedienteId);
    if (!exp) return undefined;

    exp.uso_ia_declarado = declaracion.uso_ia_declarado;
    exp.declaracion_uso_ia_data = {
      ...declaracion,
      norma_referencia: 'Ley N° 31814 y RCO N° 503-2025-UNDC',
      fecha_declaracion: declaracion.fecha_declaracion || new Date().toISOString()
    };
    exp.comentarios_recientes = declaracion.uso_ia_declarado
      ? `Declaración Jurada de Uso de IA registrada (${declaracion.modelo_ia} en sección: ${declaracion.seccion_aplicada}).`
      : 'Declaración Jurada registrada: El tesista declara NO haber utilizado herramientas de IA generativa.';

    this.updateExpediente(exp);
    return exp;
  }

  /**
   * Etapas 2 y 3 — Art. 25 Reglamento UNDC:
   * Declaración de Incompatibilidad / Inhibición de Jurado Titular (primeros 5 días hábiles)
   * y promoción automática del Accesitario 1 a Titular.
   */
  public declararInhibicionJuradoTitular(
    expedienteId: string,
    rolMiembro: 'Presidente' | 'Secretario' | 'Vocal',
    motivoInhibicion: string
  ): { ok: boolean; mensaje: string; nuevoTitular?: string } {
    const juradosList = this.getJurados();
    const jurado = juradosList.find(j => j.expediente_id === expedienteId);
    const exp = this.getExpedienteById(expedienteId);

    if (!jurado || !exp) {
      return { ok: false, mensaje: 'No se encontró registro de jurado para este expediente.' };
    }

    const accesitarioId = jurado.accesitario_1_id || exp.acta_comite_data?.accesitario?.id || 'doc-005';
    const accesitarioNombre =
      jurado.accesitario_1_nombre ||
      exp.acta_comite_data?.accesitario?.nombre ||
      'Mg. Carmen Rosa Quispe Flores';

    let salienteId = '';
    let salienteNombre = '';

    if (rolMiembro === 'Presidente') {
      salienteId = jurado.presidente_id;
      salienteNombre = jurado.presidente_nombre;
      jurado.presidente_id = accesitarioId;
      jurado.presidente_nombre = `${accesitarioNombre} (Promovido de Accesitario 1)`;
      jurado.dictamen_presidente = 'PENDIENTE';
    } else if (rolMiembro === 'Secretario') {
      salienteId = jurado.secretario_id;
      salienteNombre = jurado.secretario_nombre;
      jurado.secretario_id = accesitarioId;
      jurado.secretario_nombre = `${accesitarioNombre} (Promovido de Accesitario 1)`;
      jurado.dictamen_secretario = 'PENDIENTE';
    } else {
      salienteId = jurado.vocal_id;
      salienteNombre = jurado.vocal_nombre;
      jurado.vocal_id = accesitarioId;
      jurado.vocal_nombre = `${accesitarioNombre} (Promovido de Accesitario 1)`;
      jurado.dictamen_vocal = 'PENDIENTE';
    }

    jurado.inhibiciones_registradas = [
      ...(jurado.inhibiciones_registradas || []),
      {
        rol_inhibido: rolMiembro,
        docente_saliente_id: salienteId,
        docente_saliente_nombre: salienteNombre,
        accesitario_promovido_id: accesitarioId,
        accesitario_promovido_nombre: accesitarioNombre,
        motivo: motivoInhibicion || 'Inhibición por incompatibilidad sobreviniente dentro de los 5 días hábiles (Art. 25).',
        fecha_inhibicion: new Date().toISOString()
      }
    ];

    this.safeSetItem(STORAGE_KEYS.JURADOS, juradosList);

    exp.comentarios_recientes = `Art. 25 UNDC: Inhibición aceptada de ${salienteNombre} (${rolMiembro}). Promovido automáticamente el Accesitario 1: ${accesitarioNombre}.`;
    this.updateExpediente(exp);

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Jurado Evaluador',
      origen_nombre: salienteNombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `PROMOCIÓN AUTOMÁTICA DE ACCESITARIO POR INHIBICIÓN DE JURADO (${rolMiembro.toUpperCase()})`,
      mensaje: `En cumplimiento del Art. 25 del Reglamento UNDC (plazo de 5 días hábiles), ante la inhibición de ${salienteNombre} (${rolMiembro}) por motivo: "${motivoInhibicion}", el sistema INGENIA UNDC ha promovido automáticamente al Accesitario 1 (${accesitarioNombre}) como nuevo ${rolMiembro} titular.`,
      leido: false,
      prioridad: 'ALTA'
    });

    return {
      ok: true,
      nuevoTitular: accesitarioNombre,
      mensaje: `Inhibición procesada (Art. 25). El Accesitario 1 (${accesitarioNombre}) asumió automáticamente el cargo de ${rolMiembro} Titular.`
    };
  }

  /**
   * Etapa 3 — Art. 25 Reglamento UNDC:
   * Detector de vencimiento del plazo de 15 días hábiles de revisión del Jurado Evaluador
   * con emisión de Alerta de Memorándum de Demérito en Escalafón.
   */
  public verificarYAlertarVencimientoSLAJurado15Dias(
    expedienteId: string,
    forzarSimulacionVencimiento = false
  ): {
    vencido: boolean;
    diasTranscurridos: number;
    memorandumNro?: string;
    mensaje: string;
  } {
    const juradosList = this.getJurados();
    const jurado = juradosList.find(j => j.expediente_id === expedienteId);
    const exp = this.getExpedienteById(expedienteId);

    if (!jurado || !exp) {
      return { vencido: false, diasTranscurridos: 0, mensaje: 'Sin jurado asignado.' };
    }

    const fechaBase = jurado.fecha_asignacion ? new Date(jurado.fecha_asignacion).getTime() : Date.now();
    const diasReales = Math.max(1, Math.floor((Date.now() - fechaBase) / (1000 * 60 * 60 * 24)));
    const diasTranscurridos = forzarSimulacionVencimiento ? Math.max(16, diasReales) : diasReales;
    const vencido = diasTranscurridos > 15;

    if (vencido) {
      const memoNro = jurado.alerta_sla_15_dias?.memorandum_demerito_nro || `MEMO-DEMERITO-2026-UI-FIA-${String(Math.floor(10 + Math.random() * 89))}`;
      jurado.alerta_sla_15_dias = {
        vencido: true,
        dias_transcurridos: diasTranscurridos,
        memorandum_demerito_nro: memoNro,
        fecha_alerta: new Date().toISOString()
      };
      this.safeSetItem(STORAGE_KEYS.JURADOS, juradosList);

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Detector Automático SLA INGENIA UNDC (Art. 25)',
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'NOTIFICACION',
        canal: 'Ambos',
        asunto: `ALERTA SLA VENCIDO (${diasTranscurridos} DÍAS HÁBILES) — MEMORÁNDUM DE DEMÉRITO EN ESCALAFÓN (${memoNro})`,
        mensaje: `El Jurado Evaluador del expediente ${exp.codigo_std} (${exp.tesista_nombre}) ha excedido el plazo perentorio de 15 días hábiles (${diasTranscurridos} días transcurridos). Se ha generado la alerta de ${memoNro} con copia a Escalafón Docente conforme al Art. 25 del Reglamento UNDC.`,
        leido: false,
        prioridad: 'URGENTE'
      });

      return {
        vencido: true,
        diasTranscurridos,
        memorandumNro: memoNro,
        mensaje: `Plazo SLA de 15 días hábiles vencido (${diasTranscurridos} días). Se emitió alerta de Memorándum de Demérito en Escalafón (${memoNro}) para la Unidad de Investigación.`
      };
    }

    return {
      vencido: false,
      diasTranscurridos,
      mensaje: `Dentro del plazo reglamentario (${diasTranscurridos} de 15 días hábiles transcurridos).`
    };
  }

  /**
   * Etapa 7 — Semáforo Digital de 6 Firmas Institucionales para el Anexo 9 (Constancia de No Adeudo)
   */
  public getAnexo9NoAdeudo(expedienteId: string): Anexo9NoAdeudoData {
    const exp = this.getExpedienteById(expedienteId);
    const defaultSellos: SelloDependenciaAnexo9[] = [
      {
        dependencia_id: 'oti_reniec',
        nombre_dependencia: '1. OTI — Validación Identidad RENIEC y Cuenta Institucional',
        responsable: 'Ing. Marcos Valdivia (Jefe OTI)',
        validado: true,
        fecha_validacion: '08/11/2026 09:15',
        sello_digital: 'SHA256-OTI-RENIEC-OK'
      },
      {
        dependencia_id: 'escuela_laboratorio',
        nombre_dependencia: '2. Escuela Profesional — Laboratorios de Cómputo y Redes',
        responsable: 'Mg. Luis Alberto Pachas (Coord. Laboratorios)',
        validado: true,
        fecha_validacion: '08/11/2026 10:20',
        sello_digital: 'SHA256-LAB-FIA-OK'
      },
      {
        dependencia_id: 'biblioteca_central',
        nombre_dependencia: '3. Biblioteca Central — Material Bibliográfico y Hemeroteca',
        responsable: 'Lic. Miguel Ángel Chumpitaz Lara',
        validado: true,
        fecha_validacion: '08/11/2026 11:05',
        sello_digital: 'SHA256-BIB-UNDC-OK'
      },
      {
        dependencia_id: 'abastecimiento_patrimonio',
        nombre_dependencia: '4. Abastecimiento — Control Patrimonial y Bienes Asignados',
        responsable: 'Lic. Javier Miranda Castro',
        validado: true,
        fecha_validacion: '08/11/2026 12:30',
        sello_digital: 'SHA256-PATRIMONIO-OK'
      },
      {
        dependencia_id: 'tesoreria_tupa',
        nombre_dependencia: '5. Tesorería — Derechos de Titulación y Tasas TUPA',
        responsable: 'C.P.C. Patricia Mendoza Cuya',
        validado: true,
        fecha_validacion: '08/11/2026 14:10',
        sello_digital: 'SHA256-TESORERIA-TUPA-OK'
      },
      {
        dependencia_id: 'contabilidad_subvenciones',
        nombre_dependencia: '6. Contabilidad — Liquidación de Subvenciones / Fondos FINFO',
        responsable: 'C.P.C. Rosa María Huapaya (Contabilidad)',
        validado: true,
        fecha_validacion: '08/11/2026 15:40',
        sello_digital: 'SHA256-CONTABILIDAD-OK'
      }
    ];

    if (exp?.anexo9_no_adeudo && exp.anexo9_no_adeudo.sellos && exp.anexo9_no_adeudo.sellos.length === 6) {
      return exp.anexo9_no_adeudo;
    }

    return {
      oti_reniec: true,
      escuela_laboratorio: true,
      biblioteca_central: true,
      abastecimiento_patrimonio: true,
      tesoreria_tupa: true,
      contabilidad_subvenciones: true,
      sellos: defaultSellos,
      fecha_actualizacion: new Date().toISOString()
    };
  }

  public actualizarFirmaDependenciaAnexo9(
    expedienteId: string,
    dependenciaId: SelloDependenciaAnexo9['dependencia_id'],
    validado: boolean
  ): Anexo9NoAdeudoData {
    const exp = this.getExpedienteById(expedienteId);
    if (exp) {
      this.assertPermiso('E7_FIRMAR_ANEXO9_DEPENDENCIA', exp, { dependenciaId });
    }
    const actual = this.getAnexo9NoAdeudo(expedienteId);
    const nuevosSellos = (actual.sellos || []).map(s => {
      if (s.dependencia_id === dependenciaId) {
        return {
          ...s,
          validado,
          fecha_validacion: validado ? new Date().toLocaleString('es-PE') : undefined,
          sello_digital: validado ? `SHA256-${dependenciaId.toUpperCase()}-${Date.now().toString().slice(-5)}` : undefined
        };
      }
      return s;
    });

    const actualizado: Anexo9NoAdeudoData = {
      oti_reniec: nuevosSellos.find(s => s.dependencia_id === 'oti_reniec')?.validado ?? true,
      escuela_laboratorio: nuevosSellos.find(s => s.dependencia_id === 'escuela_laboratorio')?.validado ?? true,
      biblioteca_central: nuevosSellos.find(s => s.dependencia_id === 'biblioteca_central')?.validado ?? true,
      abastecimiento_patrimonio: nuevosSellos.find(s => s.dependencia_id === 'abastecimiento_patrimonio')?.validado ?? true,
      tesoreria_tupa: nuevosSellos.find(s => s.dependencia_id === 'tesoreria_tupa')?.validado ?? true,
      contabilidad_subvenciones: nuevosSellos.find(s => s.dependencia_id === 'contabilidad_subvenciones')?.validado ?? true,
      sellos: nuevosSellos,
      fecha_actualizacion: new Date().toISOString()
    };

    if (exp) {
      exp.anexo9_no_adeudo = actualizado;
      if (exp.constancia_entrega_final_data) {
        exp.constancia_entrega_final_data.anexo9_no_adeudo = actualizado;
      }
      this.updateExpediente(exp);
    }

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.constancia_no_adeudo_anexo9 = actualizado;
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, sustList);
    }

    return actualizado;
  }

  /**
   * Simulador E2E - Autocompletar el Flujo al 100% para demostración y sustentación
   */
  public autocompletarFlujoE2E() {
    // 1. Completar Titulación al 100% (Etapa 7)
    const expedientes = this.getExpedientes();
    const exp = expedientes.find(e => e.id === 'exp-undc-2026-001') || expedientes[0];
    if (exp) {
      exp.etapa_actual = 7;
      exp.subactividad_etapa7 = 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';
      exp.estado_expediente = 'CONCLUIDO';
      exp.habilitado_informe_final = true;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(expedientes));
    }

    // 2. Completar Sustentación y Constancias
    const sustentaciones = this.getSustentaciones();
    const sust = sustentaciones.find(s => s.expediente_id === exp?.id) || sustentaciones[0];
    if (sust) {
      sust.nota_acta = 19;
      sust.calificacion_cualitativa = 'APROBADO_CON_EXCELENCIA';
      sust.hoja_conformidad_firmada = true;
      sust.constancia_repositorio_url = buildMinimalInstitutionalPdfDataUrl(
        'Constancia Oficial de Repositorio ALICIA-RENATI',
        `${exp?.codigo_std || 'STD-2026-00412'} - Biblioteca Central UNDC`
      );
      sust.constancia_entrega_final_url = buildMinimalInstitutionalPdfDataUrl(
        'Constancia de Entrega Final CONST-0124-2026',
        `${exp?.codigo_std || 'STD-2026-00412'} - Unidad de Investigacion UNDC`
      );
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
    }

    // 3. Completar Informes Parciales (1, 2 y 3)
    const informes = this.getInformes();
    informes.forEach(inf => {
      if (inf.expediente_id === exp?.id) {
        inf.conformidad_asesor = 'APROBADO';
        inf.fecha_aprobacion = '2026-10-18';
      }
    });
    this.safeSetItem(STORAGE_KEYS.INFORMES, JSON.stringify(informes));

    // 4. Completar Proceso 2: Feria FINFO y Pago SIAF al 100%
    const ferias = this.getFeriasFinfo();
    const feria = ferias[0];
    if (feria) {
      feria.actividad_actual_finfo = 10;
      feria.plan_trabajo_estado = 'APROBADO_DECANATO';
      feria.estado_pago_siaf = 'PAGADO';
      feria.conformidad_unidad = {
        emitida: true,
        fecha: '2026-11-08',
        informe_url: buildMinimalInstitutionalPdfDataUrl(
          'Informe de Conformidad Tecnica FINFO 2026',
          'STD-2026-FINFO-01 - Unidad de Investigacion UNDC'
        )
      };
      if (feria.orden_compra_servicio) {
        feria.orden_compra_servicio.estado = 'ATENDIDA';
      }
      if (feria.siaf_expediente_data) {
        feria.siaf_expediente_data.fase_actual = 'PAGADO';
      }
      this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(ferias));
    }

    this.agregarNotificacion({
      codigo_std: 'STD-2026-DEMO-E2E',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Simulador E2E INGENIA UNDC — UNDC',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'CONSTANCIA',
      canal: 'Ambos',
      asunto: '¡Flujo E2E Autocompletado con Éxito para Demostración Institucional!',
      mensaje: 'El Proceso 1 (Titulación en 7 Etapas) y el Proceso 2 (FINFO y Liquidación SIAF) han sido completados al 100% con todos sus entregables y resoluciones validadas.',
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  // =========================================================================
  // MÓDULOS AMPLIADOS GEDIPI & NORMATIVA RCU N° 068-2026 / RCO N° 503-2025
  // =========================================================================

  /** Primer Acceso: Cambio obligatorio de clave temporal por clave personal */
  public cambiarPasswordPrimerAcceso(
    userId: string,
    newPassword: string
  ): { ok: boolean; user?: Usuario; error?: string } {
    const clean = (newPassword || '').trim();
    if (clean.length < 6) {
      return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }
    const users = this.getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) {
      return { ok: false, error: 'Usuario no encontrado.' };
    }
    if (target.password_temporal && clean === target.password_temporal) {
      return { ok: false, error: 'La nueva contraseña no puede ser igual a la clave temporal.' };
    }

    target.debe_cambiar_clave = false;
    delete target.password_temporal;
    target.password_personalizada = clean;
    this.safeSetItem(STORAGE_KEYS.USERS, users);
    this.setCurrentUser(target);

    fetch(`${BACKEND_API_URL}/auth/change-password`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ userId: target.id, email: target.email, newPassword: clean })
    }).catch(() => {});

    this.notify();
    return { ok: true, user: target };
  }

  /** Radar de Pertinencia UNDC */
  public getRadarPertinencia(): RadarPertinenciaItem[] {
    return this.safeParse<RadarPertinenciaItem[]>(STORAGE_KEYS.RADAR_PERTINENCIA, INITIAL_RADAR_PERTINENCIA);
  }

  public publicarRadarPertinencia(
    item: Omit<RadarPertinenciaItem, 'id' | 'fecha_publicacion' | 'estado'>
  ): RadarPertinenciaItem {
    const list = this.getRadarPertinencia();
    const nuevo: RadarPertinenciaItem = {
      ...item,
      id: `rad-${Date.now()}`,
      fecha_publicacion: new Date().toISOString().substring(0, 10),
      estado: 'VIGENTE'
    };
    list.unshift(nuevo);
    this.safeSetItem(STORAGE_KEYS.RADAR_PERTINENCIA, list);
    this.notify();
    return nuevo;
  }

  /** Módulo de Proyectos de Investigación Docente e Informes Trimestrales */
  public getProyectosDocentes(): ProyectoInvestigacionDocente[] {
    return this.safeParse<ProyectoInvestigacionDocente[]>(
      STORAGE_KEYS.PROYECTOS_DOCENTES,
      INITIAL_PROYECTOS_DOCENTES
    );
  }

  public crearProyectoDocente(
    payload: Omit<ProyectoInvestigacionDocente, 'id' | 'codigo_proyecto' | 'fecha_inicio' | 'estado' | 'informes_trimestrales'>
  ): ProyectoInvestigacionDocente {
    const list = this.getProyectosDocentes();
    const nuevo: ProyectoInvestigacionDocente = {
      ...payload,
      id: `pdoc-${Date.now()}`,
      codigo_proyecto: `PINV-DOC-2026-${String(list.length + 1).padStart(2, '0')}`,
      fecha_inicio: new Date().toISOString().substring(0, 10),
      estado: 'ACTIVO',
      informes_trimestrales: []
    };
    list.unshift(nuevo);
    this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, list);
    this.notify();
    return nuevo;
  }

  public entregarInformeTrimestralDocente(
    proyectoId: string,
    informe: Omit<InformeTrimestralDocente, 'id' | 'fecha_entrega' | 'estado_comite'>
  ): ProyectoInvestigacionDocente | null {
    const list = this.getProyectosDocentes();
    const p = list.find(x => x.id === proyectoId);
    if (!p) return null;
    p.informes_trimestrales = [
      ...(p.informes_trimestrales || []),
      {
        ...informe,
        id: `infdoc-${Date.now()}`,
        fecha_entrega: new Date().toISOString().substring(0, 10),
        estado_comite: 'PENDIENTE_COMITE'
      }
    ];
    this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, list);
    this.agregarNotificacion({
      codigo_std: p.codigo_proyecto,
      origen_rol: 'Asesor / Coasesor',
      origen_nombre: p.docente_lider_nombre,
      destino_rol: 'Comité de Investigación',
      tipo_documento: 'INFORME_TECNICO',
      canal: 'Ambos',
      asunto: `Informe Trimestral T${informe.trimestre} entregado — ${p.codigo_proyecto}`,
      mensaje: `El docente investigador ${p.docente_lider_nombre} ha entregado su Informe Trimestral ${informe.trimestre} (${informe.porcentaje_avance}% de avance) para revisión del Comité.`,
      leido: false,
      prioridad: 'NORMAL'
    });
    this.notify();
    return p;
  }

  public evaluarInformeTrimestralComite(
    proyectoId: string,
    informeId: string,
    estado: 'APROBADO_COMITE' | 'OBSERVADO_COMITE',
    observacion: string,
    evaluador: string
  ): ProyectoInvestigacionDocente | null {
    const list = this.getProyectosDocentes();
    const p = list.find(x => x.id === proyectoId);
    if (!p) return null;
    p.informes_trimestrales = (p.informes_trimestrales || []).map(inf =>
      inf.id === informeId
        ? {
            ...inf,
            estado_comite: estado,
            observacion_comite: observacion,
            evaluado_por: evaluador,
            fecha_evaluacion: new Date().toISOString().substring(0, 10)
          }
        : inf
    );
    if (estado === 'OBSERVADO_COMITE') {
      p.estado = 'OBSERVADO';
    } else if (p.informes_trimestrales.some(i => i.trimestre === 4 && i.estado_comite === 'APROBADO_COMITE')) {
      p.estado = 'CONCLUIDO';
    } else {
      p.estado = 'ACTIVO';
    }
    this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, list);
    this.notify();
    return p;
  }

  /** Reglas RCU N° 068-2026 por Modalidad (Pregrado, Posgrado 5+2, TSP >=3 años / >=50 pág / <=30%, Artículos <=15%) */
  public validarReglasModalidadUNDC(params: {
    modalidad: ModalidadTitulacionUNDC;
    nivel?: NivelAcademicoUNDC;
    tieneCoautor?: boolean;
    experienciaAniosTSP?: number;
    paginasInformeTSP?: number;
    similitudPorcentaje?: number;
  }): { valido: boolean; umbralSimilitud: number; juradosTitulares: number; juradosAccesitarios: number; errores: string[] } {
    const regla = CATALOGO_MODALIDADES_RCU068.find(m => m.modalidad === params.modalidad) || CATALOGO_MODALIDADES_RCU068[1];
    const errores: string[] = [];

    if (params.tieneCoautor && regla.maxAutores < 2) {
      errores.push(`La modalidad "${params.modalidad}" es estrictamente individual (máx. 1 autor).`);
    }
    if (params.modalidad === 'Trabajo de Suficiencia Profesional (TSP)') {
      if ((params.experienciaAniosTSP ?? 0) < 3) {
        errores.push('TSP exige >= 3 años de experiencia laboral profesional post-bachiller.');
      }
      if ((params.paginasInformeTSP ?? 0) < 50) {
        errores.push('TSP exige informe técnico de al menos 50 páginas (Anexos 7 y 8).');
      }
    }
    if ((params.similitudPorcentaje ?? 0) > regla.umbralSimilitudMaximo) {
      errores.push(
        `El porcentaje de similitud (${params.similitudPorcentaje}%) excede el tope máximo permitido (${regla.umbralSimilitudMaximo}%) para "${params.modalidad}".`
      );
    }

    return {
      valido: errores.length === 0,
      umbralSimilitud: regla.umbralSimilitudMaximo,
      juradosTitulares: regla.juradosTitulares,
      juradosAccesitarios: regla.juradosAccesitarios,
      errores
    };
  }

  /** Art. 26 RCU N° 068-2026: Control de Vigencia de 2 Años desde Aprobación del Proyecto + Prórroga 1 Año */
  public obtenerVigencia2AniosArt26(exp: ExpedienteTitulacion): {
    fechaAprobacion: string;
    fechaLimite: string;
    diasRestantes: number;
    estadoVigencia: 'VIGENTE' | 'POR_VENCER' | 'PRORROGADO' | 'CADUCADO';
    puedeSolicitarProrroga: boolean;
  } {
    const fechaBase =
      exp.fecha_aprobacion_proyecto ||
      exp.resolucion_aprobacion_proyecto_data?.fecha_emision ||
      exp.fecha_creacion ||
      '2026-06-15';
    const baseDate = new Date(String(fechaBase || '2026-06-15').substring(0, 10));
    const safeBase = Number.isNaN(baseDate.getTime()) ? new Date('2026-06-15') : baseDate;

    const limiteDate = new Date(safeBase);
    limiteDate.setFullYear(limiteDate.getFullYear() + (exp.prorroga_1_anio_solicitada ? 3 : 2));

    const fechaLimiteStr = exp.fecha_vencimiento_2_anios || limiteDate.toISOString().substring(0, 10);
    const diffMs = new Date(fechaLimiteStr).getTime() - Date.now();
    const diasRestantes = Math.ceil(diffMs / 86400000);

    let estadoVigencia: 'VIGENTE' | 'POR_VENCER' | 'PRORROGADO' | 'CADUCADO' = 'VIGENTE';
    if (diasRestantes < 0) estadoVigencia = 'CADUCADO';
    else if (exp.prorroga_1_anio_solicitada) estadoVigencia = 'PRORROGADO';
    else if (diasRestantes <= 90) estadoVigencia = 'POR_VENCER';

    return {
      fechaAprobacion: safeBase.toISOString().substring(0, 10),
      fechaLimite: fechaLimiteStr,
      diasRestantes,
      estadoVigencia,
      puedeSolicitarProrroga: !exp.prorroga_1_anio_solicitada && diasRestantes >= 0
    };
  }

  public solicitarProrroga2AniosArt26(expedienteId: string, motivo: string): ExpedienteTitulacion | null {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return null;
    const vigencia = this.obtenerVigencia2AniosArt26(exp);
    const newLimit = new Date(vigencia.fechaAprobacion);
    newLimit.setFullYear(newLimit.getFullYear() + 3);

    exp.fecha_aprobacion_proyecto = vigencia.fechaAprobacion;
    exp.prorroga_1_anio_solicitada = true;
    exp.fecha_prorroga_1_anio = new Date().toISOString().substring(0, 10);
    exp.fecha_vencimiento_2_anios = newLimit.toISOString().substring(0, 10);
    exp.motivo_prorroga = motivo || 'Ampliación excepcional de ejecución por 1 año (Art. 26 RCU N° 068-2026).';
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: 'Ambos',
      asunto: `Solicitud de Prórroga de 1 Año (Art. 26 RCU 068-2026) — ${exp.codigo_std}`,
      mensaje: `Se concedió la prórroga reglamentaria de 1 año adicional. Nueva fecha límite de vigencia: ${exp.fecha_vencimiento_2_anios}.`,
      leido: false,
      prioridad: 'ALTA'
    });
    this.notify();
    return exp;
  }

  /** Art. 25 inc. g: Avance automático por aprobación tácita en el último día (15d) + aviso de demérito */
  public aplicarAprobacionTacitaUltimoDiaArt25g(expedienteId: string): {
    ok: boolean;
    memorandumNro: string;
    mensaje: string;
  } {
    const jurados = this.getJurados();
    const jurado = jurados.find(j => j.expediente_id === expedienteId);
    const memoNro = `MEMO-DEM-ART25G-${Math.floor(100 + Math.random() * 900)}-2026-UNDC`;

    if (jurado) {
      if (jurado.dictamen_presidente === 'PENDIENTE') jurado.dictamen_presidente = 'APROBADO';
      if (jurado.dictamen_secretario === 'PENDIENTE') jurado.dictamen_secretario = 'APROBADO';
      if (jurado.dictamen_vocal === 'PENDIENTE') jurado.dictamen_vocal = 'APROBADO';
      jurado.aprobacion_tacita_art25g = true;
      jurado.fecha_aprobacion_tacita = new Date().toISOString().substring(0, 10);
      jurado.alerta_sla_15_dias = {
        vencido: true,
        dias_transcurridos: 15,
        memorandum_demerito_nro: memoNro,
        fecha_alerta: new Date().toISOString().substring(0, 10)
      };
      this.safeSetItem(STORAGE_KEYS.JURADOS, jurados);
    }

    const exp = this.getExpedienteById(expedienteId);
    if (exp && exp.etapa_actual < 4) {
      exp.etapa_actual = 4;
      exp.estado_expediente = 'APROBADO';
      exp.comentarios_recientes = `Avance automático por Aprobación Tácita (Art. 25 inc. g) tras 15 días hábiles sin observaciones. Demérito: ${memoNro}.`;
      this.updateExpediente(exp);
    }

    this.agregarNotificacion({
      expediente_id: expedienteId,
      codigo_std: exp?.codigo_std || 'STD-2026',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Control SLA Normativo UNDC',
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `Avance Tácito Art. 25 inc. g y Demérito en Escalafón (${memoNro})`,
      mensaje: `Al cumplirse el día 15 sin observaciones registradas, el expediente avanza automáticamente por aprobación tácita y se registra aviso de demérito (${memoNro}).`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
    return {
      ok: true,
      memorandumNro: memoNro,
      mensaje: `Aprobación tácita (Art. 25 inc. g) aplicada y demérito ${memoNro} registrado en escalafón.`
    };
  }

  /** Trámites Especiales Caps. IX y X RCU N° 068-2026 */
  public getTramitesEspeciales(): TramiteEspecialUNDC[] {
    return this.safeParse<TramiteEspecialUNDC[]>(STORAGE_KEYS.TRAMITES_ESPECIALES, INITIAL_TRAMITES_ESPECIALES);
  }

  public registrarTramiteEspecial(
    payload: Omit<TramiteEspecialUNDC, 'id' | 'codigo_std' | 'fecha_registro' | 'estado'>
  ): TramiteEspecialUNDC {
    const list = this.getTramitesEspeciales();
    const nuevo: TramiteEspecialUNDC = {
      ...payload,
      id: `tesp-${Date.now()}`,
      codigo_std: `STD-ESP-2026-${String(list.length + 1).padStart(3, '0')}`,
      fecha_registro: new Date().toISOString().substring(0, 10),
      estado: 'INGRESADO_STD'
    };
    list.unshift(nuevo);
    this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, list);
    this.agregarNotificacion({
      codigo_std: nuevo.codigo_std,
      origen_rol: 'Mesa de Partes (STD)',
      origen_nombre: nuevo.solicitante_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'FUT',
      canal: 'STD',
      asunto: `Nuevo Trámite Especial (${nuevo.tipo_tramite}) — Plazo ${nuevo.plazo_dias_habiles} días hábiles`,
      mensaje: `Ingreso de trámite especial de ${nuevo.solicitante_nombre} (${nuevo.escuela_profesional}).`,
      leido: false,
      prioridad: 'ALTA'
    });
    this.notify();
    return nuevo;
  }

  public actualizarEstadoTramiteEspecial(
    id: string,
    estado: TramiteEspecialUNDC['estado'],
    observaciones?: string
  ): TramiteEspecialUNDC | null {
    const list = this.getTramitesEspeciales();
    const item = list.find(t => t.id === id);
    if (!item) return null;
    item.estado = estado;
    if (observaciones) item.observaciones = observaciones;
    this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, list);
    this.notify();
    return item;
  }

  /** Gobernanza de Excedencias de Similitud/IA y Anexo 1 Digital (RCO N° 503-2025) */
  public getRegistrosGobernanzaSimilitud(): ExcedenciaSimilitudRegistro[] {
    return this.safeParse<ExcedenciaSimilitudRegistro[]>(
      STORAGE_KEYS.GOBERNANZA_SIMILITUD,
      INITIAL_EXCEDENCIAS_SIMILITUD
    );
  }

  public registrarExcedenciaSimilitud(params: {
    expediente_id?: string;
    codigo_std?: string;
    titulo_documento: string;
    solicitante_nombre: string;
    modalidad_evaluada: string;
    porcentaje_similitud: number;
    umbral_maximo: number;
    ia_no_declarada_detectada?: boolean;
  }): ExcedenciaSimilitudRegistro {
    const list = this.getRegistrosGobernanzaSimilitud();
    const nuevo: ExcedenciaSimilitudRegistro = {
      id: `exc-${Date.now()}`,
      tipo_registro: 'EXCEDENCIA_ETICA',
      ...params,
      dictamen_comite_etica: 'PENDIENTE',
      fecha_registro: new Date().toISOString().substring(0, 10)
    };
    list.unshift(nuevo);
    this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, list);
    this.agregarNotificacion({
      expediente_id: params.expediente_id,
      codigo_std: params.codigo_std || 'RCO-503-ALERT',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Control RCO N° 503-2025',
      destino_rol: 'Comité de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Alerta de Excedencia (${params.porcentaje_similitud}% > ${params.umbral_maximo}%) / IA`,
      mensaje: `El documento "${params.titulo_documento}" superó el umbral permitido o presenta IA no declarada. Autor habilitado para presentar descargos ante el Comité de Ética.`,
      leido: false,
      prioridad: 'URGENTE'
    });
    this.notify();
    return nuevo;
  }

  public presentarDescargoExcedencia(
    id: string,
    descargo: string,
    evidenciasUrl: string
  ): ExcedenciaSimilitudRegistro | null {
    const list = this.getRegistrosGobernanzaSimilitud();
    const item = list.find(x => x.id === id);
    if (!item) return null;
    item.descargo_autor = descargo;
    item.evidencias_url = evidenciasUrl || '/uploads/Descargo_Evidencias_Datos_Primarios.pdf';
    item.fecha_descargo = new Date().toISOString().substring(0, 10);
    this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, list);
    this.notify();
    return item;
  }

  public emitirDictamenComiteEtica(
    id: string,
    dictamen: 'ARCHIVADO_CONFORME' | 'CORRECCION_OBLIGATORIA' | 'SANCION_ANULACION_TEMA',
    observacion: string
  ): ExcedenciaSimilitudRegistro | null {
    const list = this.getRegistrosGobernanzaSimilitud();
    const item = list.find(x => x.id === id);
    if (!item) return null;
    item.dictamen_comite_etica = dictamen;
    item.observacion_comite_etica = observacion;
    this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, list);
    this.notify();
    return item;
  }

  public registrarAnexo1OTI(params: {
    solicitante_nombre: string;
    solicitante_email: string;
    rol_solicitante: string;
    orcid: string;
    compromiso_confidencialidad_aceptado: boolean;
  }): ExcedenciaSimilitudRegistro {
    const list = this.getRegistrosGobernanzaSimilitud();
    const nuevo: ExcedenciaSimilitudRegistro = {
      id: `anx1-${Date.now()}`,
      tipo_registro: 'ANEXO_1_OTI',
      ...params,
      estado_anexo1: 'PENDIENTE_OTI',
      fecha_registro: new Date().toISOString().substring(0, 10)
    };
    list.unshift(nuevo);
    this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, list);
    this.notify();
    return nuevo;
  }

  public evaluarAnexo1OTI(
    id: string,
    estado: 'HABILITADO_OTI' | 'RECHAZADO'
  ): ExcedenciaSimilitudRegistro | null {
    const list = this.getRegistrosGobernanzaSimilitud();
    const item = list.find(x => x.id === id);
    if (!item) return null;
    item.estado_anexo1 = estado;
    this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, list);
    this.notify();
    return item;
  }

  /**
   * Simulador E2E - Reiniciar la base de datos a su estado original de fábrica
   */
  public reiniciarDatosPrueba() {
    this.initDatabase(true);
    fetch(`${BACKEND_API_URL}/reset`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    }).catch(() => {});
    this.notify();
  }
}

export const dbService = new DBService();

