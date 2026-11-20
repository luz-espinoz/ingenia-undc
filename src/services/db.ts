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
  NivelAcademicoUNDC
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
import { CATALOGO_DOCENTES_UNDC } from '../data/docentesCatalog';
import {
  CATALOGO_MODALIDADES_RCU068,
  INITIAL_RADAR_PERTINENCIA,
  INITIAL_PROYECTOS_DOCENTES,
  INITIAL_TRAMITES_ESPECIALES,
  INITIAL_EXCEDENCIAS_SIMILITUD
} from '../data/undcCatalogos';
import { calcularSimilitudPropuesta } from '../utils/similitud';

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

const BACKEND_API_URL = 'http://localhost:4000/api';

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
  | 'E1_NOTIFICAR_PASE_ETAPA2'
  | 'E2_SUBIR_PROYECTO'
  | 'E2_VBO_ASESOR'
  | 'E2_VALIDAR_SIMILITUD_UI'
  | 'E2_SOLICITAR_JURADO_STD'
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
    .replace(/^(dr\.|dra\.|mg\.|ing\.|lic\.)\s*/i, '')
    .trim();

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
        return denyLock('El título presenta alerta de duplicidad en el BOT GEDIPI. Reformule el tema antes de enviar a STD.', 'Tesista');
      }
      return { permitido: true };
    }
    case 'E1_DERIVAR_STD': {
      const allowed: RolUsuario[] = ['Mesa de Partes (STD)', 'Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el expediente en Mesa de Partes (STD)');
      const s1 = exp.subactividad_etapa1;
      const submitted =
        s1 === 'INGRESADO_STD' ||
        s1 === 'PENDIENTE_DERIVACION_STD' ||
        s1 === 'DERIVADO_UNIDAD' ||
        s1 === 'EN_EVALUACION_ASESOR_UI' ||
        Boolean(exp.fut_url || exp.formato_a1_data || exp.formato_a1_url);
      if (!submitted) {
        return denyLock('El Tesista debe registrar el Formato A1 y enviarlo a Mesa de Partes (STD) antes de derivarlo.', 'Tesista');
      }
      return { permitido: true };
    }
    case 'E1_INFORME_TECNICO_ASESOR': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir el Informe Técnico de Designación de Asesor');
      const s1 = exp.subactividad_etapa1;
      const derived =
        s1 === 'DERIVADO_UNIDAD' ||
        s1 === 'EN_EVALUACION_ASESOR_UI' ||
        s1 === 'INFORME_TECNICO_EMITIDO' ||
        s1 === 'PENDIENTE_RD_ASESOR' ||
        s1 === 'RESOLUCION_EMITIDA' ||
        Boolean(exp.informe_tecnico_data);
      if (!derived) {
        return denyLock('Requiere derivación previa desde Mesa de Partes (STD) hacia la Unidad de Investigación.', 'Mesa de Partes (STD)');
      }
      return { permitido: true };
    }
    case 'E1_EMITIR_RD_ASESOR': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Designación de Asesor');
      const s1 = exp.subactividad_etapa1;
      const hasInforme =
        Boolean(exp.informe_tecnico_data) ||
        s1 === 'INFORME_TECNICO_EMITIDO' ||
        s1 === 'PENDIENTE_RD_ASESOR' ||
        Boolean(rdAsesor);
      if (!hasInforme) {
        return denyLock('Decanato solo puede firmar la RD de Asesor después de que la Unidad de Investigación emita el Informe Técnico.', 'Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E1_NOTIFICAR_PASE_ETAPA2': {
      const allowed: RolUsuario[] = ['Unidad de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'notificar la RD de Asesor y habilitar la Etapa 2');
      if (!rdAsesor) {
        return denyLock('La Etapa 2 está bloqueada hasta que Decanato firme y emita la Resolución Decanal de Asesor.', 'Decanato');
      }
      return { permitido: true };
    }

    // --- ETAPA 2 ---
    case 'E2_SUBIR_PROYECTO': {
      const allowed: RolUsuario[] = ['Tesista'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'subir el PDF del Proyecto de Tesis');
      if (exp.etapa_actual < 2 && !rdAsesor) {
        return denyLock('El expediente debe contar con Resolución Decanal de Asesor y haber pasado a Etapa 2.', 'Decanato / Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E2_VBO_ASESOR': {
      const allowed: RolUsuario[] = ['Asesor / Coasesor'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'otorgar Visto Bueno (V°B°) al Proyecto de Tesis');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'ingresar el FUT de Solicitud de Jurado en STD');
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('Requiere Visto Bueno (V°B°) del Asesor antes de solicitar Jurado Evaluador.', 'Asesor / Coasesor');
      }
      if (pctSimilitud > umbralSim) {
        return denyLock(`El proyecto supera el ${umbralSim}% de similitud permitido (${pctSimilitud}%).`, 'Tesista');
      }
      return { permitido: true };
    }
    case 'E2_DERIVAR_COMITE': {
      const allowed: RolUsuario[] = ['Unidad de Investigación', 'Mesa de Partes (STD)'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'derivar el proyecto al Comité de Investigación');
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('Requiere V°B° previo del Asesor para derivar al Comité de Investigación.', 'Asesor / Coasesor');
      }
      return { permitido: true };
    }
    case 'E2_PROPONER_TERNA_COMITE': {
      const allowed: RolUsuario[] = ['Comité de Investigación'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'proponer la terna de Jurados Evaluadores');
      if (!exp.vbo_asesor_proyecto?.emitido) {
        return denyLock('El proyecto requiere V°B° previo del Asesor antes de proponer Jurado.', 'Asesor / Coasesor');
      }
      if (!exp.similitud_validada_ui && pctSimilitud > umbralSim) {
        return denyLock(`La Unidad de Investigación debe validar similitud <= ${umbralSim}% antes de proponer terna.`, 'Unidad de Investigación');
      }
      if (extra?.actaData) {
        const aNorm = normalizePersonName(exp.asesor_nombre);
        const cNorm = normalizePersonName(exp.coasesor_nombre);
        const candidates = [
          extra.actaData.presidente?.nombre,
          extra.actaData.secretario?.nombre,
          extra.actaData.vocal?.nombre,
          extra.actaData.accesitario?.nombre
        ].map(normalizePersonName);
        if (candidates.some(n => n && (n === aNorm || (cNorm && n === cNorm)))) {
          return denyLock('Art. 42 RCU 068-2026: El Asesor o Coasesor no puede integrar la terna de Jurados Evaluadores.', 'Comité de Investigación');
        }
      }
      return { permitido: true };
    }
    case 'E2_EMITIR_RD_JURADOS': {
      const allowed: RolUsuario[] = ['Decanato'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir la Resolución Decanal de Oficialización de Jurados');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir dictamen de evaluación de proyecto');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'evaluar y dar conformidad a un Informe Parcial');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'otorgar V°B° al Informe Final de Tesis');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'emitir el Dictamen de Aptitud para Sustentación');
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
      if (extra?.sust?.aptitud_jurado !== 'APTO' || !extra?.sust?.pago_tasas_validado) {
        return denyLock('Requiere Dictamen APTO del Jurado y Voucher TUPA validado antes de emitir la RD de Sustentación.', 'Jurado Evaluador / Mesa de Partes (STD)');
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
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'calificar el Acto de Sustentación y suscribir el Acta');
      if (exp.etapa_actual < 6 || !rdSust) {
        return denyLock('El Acto de Sustentación requiere Resolución Decanal de Sustentación y pase a Etapa 6.', 'Decanato / Unidad de Investigación');
      }
      return { permitido: true };
    }
    case 'E6_FIRMAR_HOJA_CONFORMIDAD': {
      const allowed: RolUsuario[] = ['Jurado Evaluador'];
      if (!hasRoleAllowed(rolActual, allowed)) return denyRole(rolActual, allowed, 'firmar la Hoja de Conformidad post-sustentación');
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
    if (s1 === 'SOLICITUD_USUARIO' || s1 === 'REGISTRO_PROPUESTA' || s1 === 'VERIFICACION_BOT') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Registrar Formato A1, seleccionar Asesor y enviar solicitud vía STD';
    } else if (s1 === 'INGRESADO_STD' || s1 === 'PENDIENTE_DERIVACION_STD') {
      rolEnTurno = 'Mesa de Partes (STD)';
      accionPendiente = 'Derivar expediente STD a la Unidad de Investigación';
    } else if (s1 === 'DERIVADO_UNIDAD' || s1 === 'EN_EVALUACION_ASESOR_UI') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Emitir Informe Técnico de procedencia del Asesor';
    } else if (s1 === 'INFORME_TECNICO_EMITIDO' || s1 === 'PENDIENTE_RD_ASESOR') {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Emitir y firmar Resolución Decanal de Designación de Asesor';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Notificar Resolución Decanal y habilitar Etapa 2';
    }
  } else if (exp.etapa_actual === 2) {
    const s2 = exp.subactividad_etapa2;
    if (!exp.proyecto_url || s2 === 'SUBIDA_PROYECTO') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subir PDF del Proyecto de Tesis para revisión del Asesor';
    } else if (!exp.vbo_asesor_proyecto?.emitido) {
      rolEnTurno = 'Asesor / Coasesor';
      accionPendiente = 'Otorgar Visto Bueno (V°B°) al Proyecto de Tesis';
    } else if (!exp.similitud_validada_ui && s2 === 'REVISION_VBO_ASESOR') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Validar reporte de Similitud Turnitin (<= 20%)';
    } else if (s2 === 'BOT_ANTIPLAGIO_COMPLETO') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Presentar FUT de Solicitud de Jurado vía Mesa de Partes (STD)';
    } else if (s2 === 'DERIVACION_COMITE') {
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
    if (!exp.vbo_asesor_informe_final?.emitido && !exp.informe_final_url) {
      rolEnTurno = 'Asesor / Coasesor';
      accionPendiente = 'Otorgar Visto Bueno (V°B°) al Informe Final de Tesis';
    } else if (!exp.informe_final_url) {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subir Informe Final de Tesis y Declaración de Uso de IA';
    } else if (!exp.constancia_similitud_anexo2_emitida && (exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 0) > getUmbralSimilitudPorModalidad(exp.modalidad_titulacion)) {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Emitir Constancia de Similitud Anexo 2 (RCO N° 503-2025)';
    } else if (sust?.aptitud_jurado === 'NO_APTO' || exp.subactividad_etapa5 === 'SUBSANACION_INFORME_FINAL') {
      rolEnTurno = 'Tesista';
      accionPendiente = 'Subsanar observaciones del Jurado al Informe Final';
    } else if (!exp.constancia_similitud_anexo2_emitida && sust?.aptitud_jurado !== 'APTO') {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Validar similitud y emitir Constancia Anexo 2 previa al dictamen del Jurado';
    } else if (sust?.aptitud_jurado !== 'APTO') {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Evaluar Informe Final y emitir Dictamen de Aptitud (APTO)';
    } else if (!sust?.pago_tasas_validado) {
      rolEnTurno = 'Mesa de Partes (STD)';
      accionPendiente = 'Registrar y validar voucher único de pago de tasas TUPA (S/ 450)';
    } else if (!exp.resolucion_sustentacion_nro && !exp.resolucion_sustentacion_data?.numero_resolucion && !sust?.resolucion_sustentacion) {
      rolEnTurno = 'Decanato';
      accionPendiente = 'Emitir Resolución Decanal de Programación de Sustentación';
    } else {
      rolEnTurno = 'Unidad de Investigación';
      accionPendiente = 'Notificar Cédulas de Citación Protocolar y pasar a Etapa 6';
    }
  } else if (exp.etapa_actual === 6) {
    const sust = extra?.sust;
    if (!exp.acta_sustentacion_data && !sust?.acta_sustentacion_data) {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Calificar acto de sustentación pública y suscribir Acta';
    } else if (!exp.hoja_conformidad_data?.firmada && !sust?.hoja_conformidad_firmada) {
      rolEnTurno = 'Jurado Evaluador';
      accionPendiente = 'Firmar Hoja de Conformidad y levantamiento de observaciones finales';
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

  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    try {
      const token = sessionStorage.getItem('gedipi_auth_token');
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
      [STORAGE_KEYS.GOBERNANZA_SIMILITUD]: 'gobernanzaSimilitud'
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
      for (const item of queue) {
        try {
          const res = await fetch(`${BACKEND_API_URL}${item.endpoint}`, {
            method: item.method,
            headers: this.getAuthHeaders(),
            body: JSON.stringify(item.payload)
          });
          if (res.ok || res.status === 409) {
            flushed++;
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
                title: 'PostgreSQL Sincronizado (Delta O(1))',
                message: `Cambio persistido en ingenia_undc (${collection}/${id}).`,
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
                title: 'Validación Backend (ingenia_undc)',
                message: errBody?.error || 'Transición rechazada por regla de permisos en PostgreSQL.',
                variant: 'warning'
              }
            })
          );
        }
      } else if (res.status >= 500) {
        this.enqueueSyncOutbox({ method: 'PATCH', endpoint, collection, recordId: id, payload });
      }
    } catch {
      // Backend offline / corte temporal de red: encolar en gedipi_sync_outbox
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
                title: 'PostgreSQL Sincronizado',
                message: `Colección "${collection}" actualizada en ingenia_undc.`,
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
                title: 'Validación Backend (ingenia_undc)',
                message: errBody?.error || 'Transición rechazada por regla de permisos en PostgreSQL.',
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
        changed = true;
      }
      if (Array.isArray(state.expedientes) && state.expedientes.length > 0) {
        this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(state.expedientes));
        changed = true;
      }
      if (Array.isArray(state.jurados) && state.jurados.length > 0) {
        this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(state.jurados));
        changed = true;
      }
      if (Array.isArray(state.informes) && state.informes.length > 0) {
        this.safeSetItem(STORAGE_KEYS.INFORMES, JSON.stringify(state.informes));
        changed = true;
      }
      if (Array.isArray(state.sustentaciones) && state.sustentaciones.length > 0) {
        this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(state.sustentaciones));
        changed = true;
      }
      if (Array.isArray(state.notificaciones) && state.notificaciones.length > 0) {
        this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(state.notificaciones));
        changed = true;
      }
      if (Array.isArray(state.ferias) && state.ferias.length > 0) {
        this.safeSetItem(STORAGE_KEYS.FERIAS, JSON.stringify(state.ferias));
        changed = true;
      }
      if (Array.isArray(state.solicitudes) && state.solicitudes.length > 0) {
        this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(state.solicitudes));
        changed = true;
      }
      if (state.resoluciones && typeof state.resoluciones === 'object') {
        this.safeSetItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, JSON.stringify(state.resoluciones));
        changed = true;
      }
      if (Array.isArray(state.radar) && state.radar.length > 0) {
        this.safeSetItem(STORAGE_KEYS.RADAR_PERTINENCIA, JSON.stringify(state.radar));
        changed = true;
      }
      if (Array.isArray(state.proyectosDocentes) && state.proyectosDocentes.length > 0) {
        this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, JSON.stringify(state.proyectosDocentes));
        changed = true;
      }
      if (Array.isArray(state.tramitesEspeciales) && state.tramitesEspeciales.length > 0) {
        this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, JSON.stringify(state.tramitesEspeciales));
        changed = true;
      }
      if (Array.isArray(state.gobernanzaSimilitud) && state.gobernanzaSimilitud.length > 0) {
        this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, JSON.stringify(state.gobernanzaSimilitud));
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
      this.safeSetItem(STORAGE_KEYS.USERS, INITIAL_USERS);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
      // Default initial role: Tesista
      this.safeSetItem(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.EXPEDIENTES)) {
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, INITIAL_EXPEDIENTES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.JURADOS)) {
      this.safeSetItem(STORAGE_KEYS.JURADOS, INITIAL_JURADOS);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.INFORMES)) {
      this.safeSetItem(STORAGE_KEYS.INFORMES, INITIAL_INFORMES_PARCIALES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SUSTENTACIONES)) {
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, INITIAL_SUSTENTACIONES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.NOTIFICACIONES)) {
      this.safeSetItem(STORAGE_KEYS.NOTIFICACIONES, INITIAL_STD_NOTIFICACIONES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.FERIAS)) {
      this.safeSetItem(STORAGE_KEYS.FERIAS, INITIAL_FERIAS_FINFO);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SOLICITUDES_USUARIO)) {
      this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, INITIAL_SOLICITUDES_USUARIO);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.RADAR_PERTINENCIA)) {
      this.safeSetItem(STORAGE_KEYS.RADAR_PERTINENCIA, INITIAL_RADAR_PERTINENCIA);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.PROYECTOS_DOCENTES)) {
      this.safeSetItem(STORAGE_KEYS.PROYECTOS_DOCENTES, INITIAL_PROYECTOS_DOCENTES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.TRAMITES_ESPECIALES)) {
      this.safeSetItem(STORAGE_KEYS.TRAMITES_ESPECIALES, INITIAL_TRAMITES_ESPECIALES);
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD)) {
      this.safeSetItem(STORAGE_KEYS.GOBERNANZA_SIMILITUD, INITIAL_EXCEDENCIAS_SIMILITUD);
    }
    if (forceReset) {
      localStorage.removeItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS);
    }
    this.notify();
  }

  public resetToInitialData() {
    this.initDatabase(true);
    fetch(`${BACKEND_API_URL}/reset`, { method: 'POST' }).catch(() => {});
  }

  // --- Resoluciones Decanales Firmadas (Decanato) ---
  public getResolucionesFirmadasDecanato(): Record<string, ResolucionFirmadaRegistro> {
    return this.safeParse<Record<string, ResolucionFirmadaRegistro>>(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, {});
  }

  public guardarResolucionFirmadaDecanato(registro: ResolucionFirmadaRegistro) {
    const actuales = this.getResolucionesFirmadasDecanato();
    const { pinUtilizado: _omitPin, ...registroSeguro } = registro;
    actuales[registro.stepId] = registroSeguro;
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

  public getCurrentUser(): Usuario {
    return this.safeParse<Usuario>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
  }

  public setCurrentUser(user: Usuario) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        const prev = this.getCurrentUser();
        if (prev?.id !== user.id || prev?.rol !== user.rol) {
          sessionStorage.removeItem('gedipi_auth_token');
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
        (u.dni && u.dni.toLowerCase() === cleanId) ||
        (u.codigo_universitario && u.codigo_universitario.toLowerCase() === cleanId) ||
        ((u as any).codigo_dni && String((u as any).codigo_dni).toLowerCase() === cleanId)
    );

    if (!foundUser) {
      return {
        user: null,
        error: 'Las credenciales ingresadas no pertenecen a ningún usuario registrado en el padrón GEDIPI-UNDC.'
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

    // Autenticar asíncronamente contra POST /api/auth/login en PostgreSQL para obtener token JWT firmado (SEC-A1)
    fetch(`${BACKEND_API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: foundUser.email || identifier,
        password: passwordInput || '123456'
      })
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.token) {
          sessionStorage.setItem('gedipi_auth_token', data.token);
        }
      })
      .catch(() => {});

    return { user: foundUser };
  }

  public switchRole(rol: RolUsuario) {
    const users = this.getUsers();
    const match = users.find(u => u.rol === rol);
    if (match) {
      this.setCurrentUser(match);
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
    return this.safeParse<ExpedienteTitulacion[]>(STORAGE_KEYS.EXPEDIENTES, INITIAL_EXPEDIENTES);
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
    tesista_nombre: string;
    tesista_dni: string;
    tesista_codigo: string;
    facultad: string;
    escuela_profesional: string;
    titulo: string;
    linea_investigacion?: string;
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
    const newId = `exp-undc-2026-${String(list.length + 1).padStart(3, '0')}`;
    const newStd = `STD-2026-${String(450 + list.length).padStart(5, '0')}`;
    const newTesistaId = `user-tesista-${Date.now()}`;

    const newExp: ExpedienteTitulacion = {
      id: newId,
      codigo_std: newStd,
      nivel_academico: params.nivel_academico || 'PREGRADO',
      modalidad_titulacion: params.modalidad_titulacion || 'Tesis de Pregrado',
      radar_codigo_publicacion: params.radar_codigo_publicacion,
      tesista_id: newTesistaId,
      tesista_nombre: params.tesista_nombre,
      coautor_nombre: params.coautor_nombre,
      coautor_dni: params.coautor_dni,
      experiencia_laboral_anios: params.experiencia_laboral_anios,
      paginas_informe_tsp: params.paginas_informe_tsp,
      asesor_id: 'user-asesor-1',
      asesor_nombre: params.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes',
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
      comentarios_recientes: 'Nuevo expediente aperturado formalmente en la plataforma GEDIPI.'
    };

    list.push(newExp);
    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Crear sus 3 Informes Parciales iniciales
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

    // Crear registro de Jurados
    const juradosList = this.getJurados();
    juradosList.push({
      expediente_id: newId,
      presidente_id: 'user-jurado-1',
      presidente_nombre: 'Dr. Carlos Alberto Flores Quispe',
      secretario_id: 'user-jurado-2',
      secretario_nombre: 'Dra. María Elena Ramos Candela',
      vocal_id: 'user-jurado-3',
      vocal_nombre: 'Mg. Jorge Luis Chumpitaz Cárdenas',
      resolucion_jurado: `RD-N°-0${220 + list.length}-2026-D-FII-UNDC`,
      fecha_asignacion: new Date().toISOString().substring(0, 10),
      dictamen_presidente: 'PENDIENTE',
      dictamen_secretario: 'PENDIENTE',
      dictamen_vocal: 'PENDIENTE'
    });
    this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));

    // Agregar trámite STD en Mesa de Partes
    this.agregarNotificacion({
      expediente_id: newId,
      codigo_std: newStd,
      origen_rol: 'Mesa de Partes (STD)',
      origen_nombre: 'Ventanilla Única UNDC',
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: 'Ambos',
      asunto: `Apertura de Expediente STD ${newStd} - ${params.tesista_nombre}`,
      mensaje: `Se ha generado un nuevo expediente para el graduando ${params.tesista_nombre} con código STD ${newStd}.`,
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
    return this.safeParse<JuradosAsignados[]>(STORAGE_KEYS.JURADOS, INITIAL_JURADOS);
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
    return this.safeParse<InformeParcial[]>(STORAGE_KEYS.INFORMES, INITIAL_INFORMES_PARCIALES);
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
    return this.safeParse<SustentacionesYCierre[]>(STORAGE_KEYS.SUSTENTACIONES, INITIAL_SUSTENTACIONES);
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

  public getNotificacionesRecibidas(rolActual: RolUsuario): TramiteSTDNotificacion[] {
    return this.getNotificaciones().filter(
      n => matchesRol(n.destinoRol || n.destino_rol, rolActual) && !matchesRol(n.origenRol || n.origen_rol, rolActual)
    );
  }

  public getNotificacionesEnviadas(rolActual: RolUsuario): TramiteSTDNotificacion[] {
    return this.getNotificaciones().filter(
      n => matchesRol(n.origenRol || n.origen_rol, rolActual)
    );
  }

  public getContadorNoLeidas(rolActual: RolUsuario): number {
    return this.getNotificacionesRecibidas(rolActual).filter(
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

  public marcarTodasLeidas(rolActual?: RolUsuario) {
    const list = this.getNotificaciones().map(n => {
      if (!rolActual || matchesRol(n.destinoRol || n.destino_rol, rolActual)) {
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
      destino_rol: destinoRol,
      destinoRol: destinoRol,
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
    return this.safeParse<FeriaFinfoLogistica[]>(STORAGE_KEYS.FERIAS, INITIAL_FERIAS_FINFO);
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
      informe_url: `/docs/finfo/${conformidad.numero_informe}.pdf`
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
  // --- Solicitudes de Usuario GEDIPI (Actividad 1) ---
  public getSolicitudesUsuario(): SolicitudUsuarioGEDIPI[] {
    return this.safeParse<SolicitudUsuarioGEDIPI[]>(STORAGE_KEYS.SOLICITUDES_USUARIO, INITIAL_SOLICITUDES_USUARIO);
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
    this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, list);

    // Notificar por correo institucional a la Unidad de Investigación
    this.agregarNotificacion({
      codigo_std: 'GEDIPI-AUTH-REQ',
      origen_rol: 'Tesista',
      origen_nombre: solicitud.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'SOLICITUD',
      canal: 'Correo Electrónico',
      asunto: `Solicitud de Creación de Usuario GEDIPI - ${solicitud.tesista_nombre}`,
      mensaje: `El egresado ${solicitud.tesista_nombre} (DNI: ${solicitud.tesista_dni}, Cód: ${solicitud.tesista_codigo}) de ${solicitud.escuela_profesional} solicita la habilitación de su cuenta de usuario en GEDIPI para iniciar la Etapa 1 de Titulación.`,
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
    const tempPass = `Undc${Math.floor(1000 + Math.random() * 9000)}!`;
    item.password_temporal = tempPass;
    this.safeSetItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));

    // Crear o activar el usuario en la lista de usuarios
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

    // Enviar correo de confirmación de acceso al tesista
    this.agregarNotificacion({
      codigo_std: 'GEDIPI-CREDENCIALES',
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Tesista',
      tipo_documento: 'NOTIFICACION',
      canal: 'Correo Electrónico',
      asunto: '¡Tu cuenta en GEDIPI ha sido creada y activada con éxito! — UNDC',
      mensaje: `Estimado(a) ${item.tesista_nombre}, la Unidad de Investigación ha verificado tus datos académicos y aprobado tu acceso oficial a la Plataforma GEDIPI. Ya puedes iniciar sesión con tu correo institucional ${item.tesista_email} y contraseña temporal: ${tempPass}. Ahora puedes registrar tu propuesta de tesis en la Etapa 1.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
    return { user: existingUser, pass: tempPass };
  }

  // --- Motor de Duplicidad BOT GEDIPI (Actividad 3 — Unificado en src/utils/similitud.ts) ---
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

  public derivarExpedienteSTD(expedienteId: string, origenRol: RolUsuario, destinoRol: RolUsuario, mensaje: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      this.assertPermiso('E1_DERIVAR_STD', exp);
      exp.subactividad_etapa1 = 'EN_EVALUACION_ASESOR_UI';
      exp.comentarios_recientes = `Derivado por Mesa de Partes (STD) a la Unidad de Investigación. Proveído: ${mensaje}`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: origenRol,
        origen_nombre: 'Especialista Mesa de Partes STD',
        destino_rol: destinoRol,
        tipo_documento: 'OFICIO',
        canal: 'STD',
        asunto: `Derivación de Expediente ${exp.codigo_std} para emisión de Informe Técnico de Asesor`,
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
      this.assertPermiso('E1_INFORME_TECNICO_ASESOR', exp);
      exp.informe_tecnico_data = informe;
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
      exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida y firmada digitalmente por el Decano.`;
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Decanato',
        origen_nombre: 'Dr. Fernando Morales Bustamante',
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `Notificación de ${resolucion.numero_resolucion}: Designación Oficial de Asesor`,
        mensaje: `Se remite la Resolución Decanal para conocimiento y notificación simultánea al tesista y al docente asesor designado.`,
        leido: false,
        prioridad: 'URGENTE',
        documento_url: `/docs/resoluciones/${resolucion.numero_resolucion.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
      });
      this.notify();
    }
  }

  public notificarResolucionYPasarEtapa2(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      this.assertPermiso('E1_NOTIFICAR_PASE_ETAPA2', exp);
      exp.subactividad_etapa1 = 'NOTIFICADO_ETAPA2';
      exp.etapa_actual = 2; // Transición reglamentaria a Etapa 2
      exp.subactividad_etapa2 = exp.subactividad_etapa2 || 'SUBIDA_PROYECTO';
      exp.comentarios_recientes = 'Resolución de Asesor notificada con éxito. El expediente pasa a Etapa 2: Proyecto y Jurado.';
      this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

      // Notificación multicanal (STD + Correo) al Tesista
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Tesista',
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `¡Notificación Oficial! Resolución Decanal de Designación de Asesor (${exp.codigo_std})`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, se le notifica que mediante Resolución Decanal se ha oficializado al ${exp.asesor_nombre} como su Asesor Principal. Su expediente ha avanzado a la Etapa 2: Proyecto y Jurado. Ya puede registrar su proyecto en GEDIPI para la validación del Comité de Investigación.`,
        leido: false,
        prioridad: 'URGENTE'
      });

      // Notificación al Asesor
      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Unidad de Investigación',
        origen_nombre: 'Dra. Elizabeth Ramos Huamán',
        destino_rol: 'Asesor / Coasesor',
        tipo_documento: 'RESOLUCION',
        canal: 'Ambos',
        asunto: `Designación Oficial como Asesor de Tesis - ${exp.tesista_nombre}`,
        mensaje: `Estimado(a) ${exp.asesor_nombre}, mediante Resolución Decanal ha sido oficializado como Asesor Principal de la tesis del bachiller ${exp.tesista_nombre}. Puede acceder a GEDIPI para emitir su visto bueno al proyecto de investigación.`,
        leido: false,
        prioridad: 'ALTA'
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

    const fechaHoy = new Date().toISOString();
    exp.vbo_asesor_proyecto = {
      emitido: aprobado,
      fecha: fechaHoy,
      comentarios: comentarios,
      firma_digital: `Firma Digital Oficial: ${exp.asesor_nombre} (DNI ${exp.asesor_id === 'user-asesor-1' ? '21854963' : '31456987'} - UNDC)`
    };

    exp.subactividad_etapa2 = 'REVISION_VBO_ASESOR';
    exp.comentarios_recientes = aprobado
      ? `El Asesor ${exp.asesor_nombre} otorgó el Visto Bueno (V°B°) formal al Proyecto de Tesis. El tesista puede ahora tramitar la Solicitud de Jurado vía STD.`
      : `El Asesor ${exp.asesor_nombre} formuló observaciones al borrador de Proyecto. Se requiere subsanación previa a la elevación a Jurado.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD y correo al Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Asesor / Coasesor',
      origen_nombre: exp.asesor_nombre,
      destino_rol: 'Tesista',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: aprobado
        ? `¡Visto Bueno Otorgado al Proyecto! (${exp.codigo_std})`
        : `Observaciones al Proyecto de Tesis (${exp.codigo_std})`,
      mensaje: aprobado
        ? `Estimado(a) ${exp.tesista_nombre}, he revisado su Proyecto de Tesis y confirmo mi V°B° formal. Proceda a generar su FUT para solicitar la designación de Jurado Evaluador ante Mesa de Partes.`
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
    const resolvedUrl = metadata?.url || `/docs/proyectos/${archivoNombre}`;

    exp.proyecto_url = resolvedUrl;
    exp.proyecto_nombre = archivoNombre;
    exp.proyecto_fecha_subida = ahoraIso;
    if (metadata?.hashSha256) exp.proyecto_hash_sha256 = metadata.hashSha256;
    if (metadata?.sizeBytes !== undefined) exp.proyecto_tamano_bytes = metadata.sizeBytes;
    if (exp.etapa_actual === 2) {
      exp.subactividad_etapa2 = 'SUBIDA_PROYECTO';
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
    petitorio: string = 'Solicito conformación y designación oficial de Jurado Evaluador para el Proyecto de Tesis aprobado por mi Asesor.'
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_SOLICITAR_JURADO_STD', exp);

    exp.subactividad_etapa2 = 'DERIVACION_COMITE';
    exp.comentarios_recientes = `Solicitud de Jurado registrada formalmente en Mesa de Partes (STD-${exp.codigo_std}). En espera de proveído y derivación a la Unidad de Investigación.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD para Mesa de Partes y Unidad de Investigación
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Mesa de Partes (STD)',
      tipo_documento: 'FUT',
      canal: 'STD',
      asunto: `Ingreso de Trámite: Solicitud de Jurado Evaluador - ${exp.codigo_std}`,
      mensaje: `El tesista ${exp.tesista_nombre} adjunta FUT formal, Proyecto de Tesis con V°B° de su Asesor (${exp.asesor_nombre}) solicitando la conformación de la comisión dictaminadora.`,
      leido: false,
      prioridad: 'ALTA'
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
    actaData: ActaComiteData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E2_PROPONER_TERNA_COMITE', exp, { actaData });

    const normalizeStr = (val?: string) =>
      (val || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^(dr\.|dra\.|mg\.|ing\.|lic\.)\s*/i, '')
        .trim();

    const users = this.getUsers();
    const asesorUser = users.find(u => u.id === exp.asesor_id);
    const coasesorUser = exp.coasesor_id ? users.find(u => u.id === exp.coasesor_id) : undefined;

    const miembrosTerna = [
      actaData.presidente,
      actaData.secretario,
      actaData.vocal,
      actaData.accesitario
    ].filter(Boolean) as { id: string; nombre: string }[];

    const idsSeleccionados = miembrosTerna.map(m => m.id);
    const docentesSeleccionados = miembrosTerna.map(m => ({
      miembro: m,
      catalogo: CATALOGO_DOCENTES_UNDC.find(
        d => d.id === m.id || normalizeStr(d.nombre) === normalizeStr(m.nombre)
      ),
      usuario: users.find(
        u => u.id === m.id || normalizeStr(u.nombre) === normalizeStr(m.nombre)
      )
    }));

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
        if (targetId && (miembro.id === targetId || catalogo?.id === targetId || usuario?.id === targetId)) {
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

    exp.acta_comite_data = actaData;
    exp.subactividad_etapa2 = 'RESOLUCION_DECANATO_JURADOS';
    exp.comentarios_recientes = `Acta de Sesión N° ${actaData.numero_acta} aprobada. Terna propuesta: Pres. ${actaData.presidente.nombre}, Sec. ${actaData.secretario.nombre}, Voc. ${actaData.vocal.nombre}. Elevado a Decanato para emisión de Resolución.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, list);

    // Notificación a Decanato
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Comité de Investigación',
      origen_nombre: 'Dr. Jorge Luis Carrión Prado (Presidente CI)',
      destino_rol: 'Decanato',
      tipo_documento: 'ACTA',
      canal: 'Ambos',
      asunto: `Elevación de Acta N° ${actaData.numero_acta}: Terna de Jurados Evaluadores (${exp.codigo_std})`,
      mensaje: `El Comité de Investigación remite el Acta de Sesión con la designación de los 3 docentes evaluadores conforme a categorías reglamentarias. Se solicita expedir la Resolución Decanal correspondiente.`,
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
    exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida y firmada digitalmente, oficializando la comisión de Jurados Evaluadores.`;

    // Sincronizar o crear registro en INITIAL_JURADOS
    const juradosList = this.getJurados();
    let juradoReg = juradosList.find(j => j.expediente_id === expedienteId);

    const presidenteInfo = exp.acta_comite_data?.presidente || {
      id: 'doc-002',
      nombre: 'Dr. Roberto Carlos Flores Díaz'
    };
    const secretarioInfo = exp.acta_comite_data?.secretario || {
      id: 'doc-003',
      nombre: 'Mg. Ana Belén Solano Vera'
    };
    const vocalInfo = exp.acta_comite_data?.vocal || {
      id: 'doc-004',
      nombre: 'Dr. Jorge Luis Carrión Prado'
    };

    if (juradoReg) {
      juradoReg.resolucion_jurado = resolucion.numero_resolucion;
      juradoReg.presidente_id = presidenteInfo.id;
      juradoReg.presidente_nombre = presidenteInfo.nombre;
      juradoReg.secretario_id = secretarioInfo.id;
      juradoReg.secretario_nombre = secretarioInfo.nombre;
      juradoReg.vocal_id = vocalInfo.id;
      juradoReg.vocal_nombre = vocalInfo.nombre;
      juradoReg.dictamen_presidente = 'PENDIENTE';
      juradoReg.dictamen_secretario = 'PENDIENTE';
      juradoReg.dictamen_vocal = 'PENDIENTE';
    } else {
      juradosList.push({
        expediente_id: exp.id,
        presidente_id: presidenteInfo.id,
        presidente_nombre: presidenteInfo.nombre,
        secretario_id: secretarioInfo.id,
        secretario_nombre: secretarioInfo.nombre,
        vocal_id: vocalInfo.id,
        vocal_nombre: vocalInfo.nombre,
        resolucion_jurado: resolucion.numero_resolucion,
        dictamen_presidente: 'PENDIENTE',
        dictamen_secretario: 'PENDIENTE',
        dictamen_vocal: 'PENDIENTE',
        fecha_asignacion: new Date().toISOString()
      });
    }

    this.safeSetItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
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
      asunto: `Resolución Decanal Oficial N° ${resolucion.numero_resolucion}: Oficialización de Jurado Evaluador`,
      mensaje: `Se remite la Resolución Decanal para su recepción y notificación a los miembros de la comisión evaluadora en la plataforma GEDIPI.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: `/docs/resoluciones/${resolucion.numero_resolucion.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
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
    exp.comentarios_recientes = `Resolución de Jurado recepcionada. El expediente pasa a Etapa 3: Dictamen de Proyecto. Plazo de 15 días hábiles iniciado para el Jurado Evaluador.`;

    const juradosList = this.getJurados();
    const juradoReg = juradosList.find(j => j.expediente_id === expedienteId);

    const presNombre = juradoReg?.presidente_nombre || exp.acta_comite_data?.presidente.nombre || 'Dr. Roberto Carlos Flores Díaz';
    const secNombre = juradoReg?.secretario_nombre || exp.acta_comite_data?.secretario.nombre || 'Mg. Ana Belén Solano Vera';
    const vocNombre = juradoReg?.vocal_nombre || exp.acta_comite_data?.vocal.nombre || 'Dr. Jorge Luis Carrión Prado';

    // Inicializar dictámenes individuales en estado PENDIENTE si aún no existen
    if (!exp.dictamenes_detallados) {
      exp.dictamenes_detallados = {
        presidente: {
          jurado_id: juradoReg?.presidente_id || 'doc-002',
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
          jurado_id: juradoReg?.secretario_id || 'doc-003',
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
          jurado_id: juradoReg?.vocal_id || 'doc-004',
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

    // Notificación multicanal a los 3 jurados
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Designación y Plazo de 15 Días Hábiles: Dictamen de Proyecto de Tesis - ${exp.tesista_nombre}`,
      mensaje: `Estimados miembros del Jurado (${presNombre}, ${secNombre}, ${vocNombre}): Se les notifica la asignación reglamentaria para emitir dictamen sobre el proyecto de tesis "${exp.titulo}". Cuentan con un plazo de quince (15) días hábiles en GEDIPI.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    // Notificación al Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán',
      destino_rol: 'Tesista',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Oficialización de Jurado Evaluador y Pase a Etapa 3 (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, la comisión de jurados evaluadores ha sido oficializada y su proyecto ha pasado a la Etapa 3: Dictamen de Proyecto. Los docentes evaluadores disponen de 15 días hábiles para emitir su veredicto.`,
      leido: false,
      prioridad: 'ALTA'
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
        exp.comentarios_recientes = `Los 3 miembros del Jurado han emitido Dictamen APROBADO por unanimidad (similitud: ${porcentajeSimilitud}% <= 20%). Expediente apto para emisión de Resolución Decanal de Aprobación de Proyecto.`;
      } else if (aprobadosCount === 2 && desaprobadosCount <= 1 && observadosCount === 0) {
        exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';
        exp.estado_expediente = 'APROBADO';
        (exp as any).estado_etapa_3 = 'APROBADO_MAYORIA';
        (exp as any).estado_general = 'APROBADO';
        exp.comentarios_recientes = `Dictamen APROBADO por mayoría reglamentaria de 2/3 (2 de 3 jurados favorables, similitud: ${porcentajeSimilitud}% <= 20%). Expediente apto para emisión de Resolución Decanal de Aprobación de Proyecto.`;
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
    matrizAbsolucion: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E3_SUBSANAR_PROYECTO', exp);

    exp.proyecto_subsanado_url = `/docs/subsanaciones/${archivoSubsanadoNombre}`;
    exp.comentarios_recientes = `El tesista ${exp.tesista_nombre} registró el Proyecto Subsanado (${archivoSubsanadoNombre}) y Matriz de Absolución. Jurados notificados para su conformidad final.`;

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
      documento_url: `/docs/resoluciones/${resolucion.numero_resolucion.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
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

    target.archivo_url = payload.archivoUrl || `/docs/informes/${payload.archivoNombre}`;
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
      mensaje: `Estimado(a) ${exp.asesor_nombre}, el tesista ${exp.tesista_nombre} ha registrado su Informe Parcial N° ${numeroInforme} con un avance reportado del ${payload.avancePorcentaje}%. Ingrese a la plataforma GEDIPI para emitir su visto bueno o formular observaciones.`,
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
        ? `Firma Digital: ${exp.asesor_nombre} (Docente Asesor UNDC • Validado GEDIPI)`
        : undefined;
    target.estado_envio = conformidad === 'APROBADO' ? 'CONFORMIDAD_EMITIDA' : 'OBSERVADO';

    this.updateInformeParcial(target);

    if (conformidad === 'APROBADO') {
      if (numeroInforme === 1) {
        exp.subactividad_etapa4 = 'INFORME_1_APROBADO';
        exp.comentarios_recientes = `Informe Parcial 1 (90 días) aprobado con visto bueno del Asesor. Habilitado el registro del Informe Parcial 2 (180 días).`;
      } else if (numeroInforme === 2) {
        exp.subactividad_etapa4 = 'INFORME_2_APROBADO';
        exp.comentarios_recientes = `Informe Parcial 2 (180 días) aprobado con visto bueno del Asesor. Habilitado el registro del Informe Parcial 3 (270 días).`;
      } else if (numeroInforme === 3) {
        // HABILITACION AUTOMATICA DEL INFORME FINAL (Actividad 3)
        exp.habilitado_informe_final = true;
        exp.fecha_habilitacion_informe_final = hoy;
        exp.subactividad_etapa4 = 'HABILITADO_INFORME_FINAL';
        exp.comentarios_recientes = `¡Los 3 Informes Parciales de 90 días cuentan con conformidad aprobatoria del Asesor! La Plataforma GEDIPI ha completado la Etapa 4 al 100% y habilitado formalmente la subida del Informe Final de Tesis.`;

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
          mensaje: `Estimado(a) ${exp.tesista_nombre}, habiendo otorgado mi Visto Bueno final al Informe Parcial 3 (270 días), la Plataforma GEDIPI ha completado su Etapa 4 al 100%. Ya se encuentra habilitado el módulo para subir su Informe Final de Tesis y solicitar fecha de sustentación (Etapa 5).`,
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
        mensaje: `Estimado(a) ${exp.tesista_nombre}, he registrado las siguientes observaciones a su avance: "${comentarios}". Ingrese a la plataforma GEDIPI para realizar los ajustes requeridos.`,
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

      infPendiente.archivo_url = `/docs/informes/Inf_Parcial_${num}_${exp.tesista_nombre.replace(/[^a-zA-Z]/g, '_')}_${infPendiente.plazo_dias}d.pdf`;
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

    exp.subactividad_etapa5 = 'CARGA_INFORME_FINAL';
    exp.comentarios_recientes = aprobado
      ? `El Asesor ${exp.asesor_nombre} otorgó el Visto Bueno formal al Informe Final de Tesis. El tesista puede subir el documento definitivo a GEDIPI.`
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
        ? `Estimado(a) ${exp.tesista_nombre}, he revisado su Informe Final de Tesis y otorgado mi Visto Bueno formal. Proceda a registrar el archivo completo en GEDIPI para la evaluación de aptitud del jurado.`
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

    exp.informe_final_url = payload.archivoUrl || `/docs/informe_final/${payload.archivoNombre}`;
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

    if (apto) {
      sust.aptitud_jurado = 'APTO';
      if (datosDefensa) {
        sust.fecha_defensa = datosDefensa.fecha;
        sust.hora_defensa = datosDefensa.hora;
        sust.fecha_hora_defensa = `${datosDefensa.fecha} a las ${datosDefensa.hora}`;
        sust.lugar_defensa = datosDefensa.lugar;
        sust.modalidad_defensa = datosDefensa.modalidad;
      }

      exp.subactividad_etapa5 = 'VALIDACION_TASAS_STD';
      exp.comentarios_recientes = `El Jurado Evaluador declaró la Tesis APTA PARA SUSTENTAR. Propuesta de defensa: ${datosDefensa?.fecha || 'Próxima'} ${datosDefensa?.hora || '10:00 AM'}. Habilitado el registro de pago de tasas universitarias.`;

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: `${exp.acta_comite_data?.presidente.nombre || 'Dr. Roberto Carlos Flores Díaz'} (Presidente)`,
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'DICTAMEN',
        canal: 'Ambos',
        asunto: `Dictamen de Aptitud Favorable: Tesis Declarada APTA (${exp.codigo_std})`,
        mensaje: `La comisión evaluadora ha declarado unánimemente APTA la tesis del egresado ${exp.tesista_nombre}. Se remite la propuesta de fecha (${datosDefensa?.fecha}) y lugar (${datosDefensa?.lugar}) para la emisión de la Resolución Decanal.`,
        leido: false,
        prioridad: 'ALTA'
      });

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: 'Comisión Dictaminadora de Tesis',
        destino_rol: 'Tesista',
        tipo_documento: 'DICTAMEN',
        canal: 'Ambos',
        asunto: `¡Felicitaciones! Tesis Declarada APTA para Sustentación (${exp.codigo_std})`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, el jurado evaluador ha declarado APTA su tesis. Proceda a adjuntar el comprobante de pago de derechos de sustentación (TUPA UNDC N° 401: S/. 450.00) en GEDIPI.`,
        leido: false,
        prioridad: 'URGENTE'
      });
    } else {
      sust.aptitud_jurado = 'NO_APTO';
      sust.observaciones_aptitud = [observaciones || 'Se requiere subsanar observaciones antes de autorizar la sustentación.'];
      exp.subactividad_etapa5 = 'SUBSANACION_INFORME_FINAL';
      exp.comentarios_recientes = `Tesis observada por el Jurado Evaluador: "${observaciones}". Tesista debe ingresar subsanación en GEDIPI.`;

      this.agregarNotificacion({
        expediente_id: exp.id,
        codigo_std: exp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: 'Comisión Dictaminadora de Tesis',
        destino_rol: 'Tesista',
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: `Pliego de Observaciones al Informe Final de Tesis (${exp.codigo_std})`,
        mensaje: `Estimado(a) ${exp.tesista_nombre}, el jurado evaluador ha formulado observaciones previas a la sustentación: "${observaciones}". Dispone de 15 días hábiles para presentar la subsanación.`,
        leido: false,
        prioridad: 'ALTA'
      });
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
    descargo: string
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_SUBSANAR_INFORME_FINAL', exp);

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.aptitud_jurado = 'APTO';
      sust.observaciones_aptitud = [];
      this.safeSetItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }

    exp.informe_final_url = `/docs/informe_final/${archivoNombre}`;
    exp.subactividad_etapa5 = 'VALIDACION_TASAS_STD';
    exp.comentarios_recientes = `Subsanación de Informe Final registrada por el tesista ("${descargo}"). Conformidad final otorgada por los evaluadores. Habilitado el pago de tasas.`;

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Tesista',
      origen_nombre: exp.tesista_nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Subsanación de Observaciones de Tesis Registrada (${exp.codigo_std})`,
      mensaje: `Se ha registrado el documento subsanado con el siguiente descargo: "${descargo}". Jurados validan la conformidad para pase a liquidación.`,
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
      mensaje: `Se expide la Resolución autorizando la defensa pública de la tesis de ${exp.tesista_nombre}. Proceder con la citación protocolar formal a los evaluadores y al tesista.`,
      leido: false,
      prioridad: 'URGENTE',
      documento_url: `/docs/resoluciones/${resolucion.numero_resolucion.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`
    });

    this.notify();
  }

  /**
   * Actividad 5.5 - Notificación Protocolar y Pase a Etapa 6 (Sustentación)
   */
  public notificarCitacionProtocolarYPasarEtapa6(expedienteId: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;
    this.assertPermiso('E5_NOTIFICAR_PASE_ETAPA6', exp);

    exp.etapa_actual = 6; // Transición reglamentaria a Etapa 6
    exp.subactividad_etapa5 = 'NOTIFICACION_PROTOCOLAR_ETAPA6';
    exp.subactividad_etapa6 = 'ACTO_SUSTENTACION_CALIFICACION';
    exp.comentarios_recientes = `Cédulas de citación protocolar notificadas. El expediente avanzó a la Etapa 6: Sustentación y Observaciones. Mesa de jurados convocada.`;

    const sust = this.getSustentacionByExpediente(expedienteId);
    const fechaDefensa = sust?.fecha_defensa || '28 de Noviembre de 2026';
    const horaDefensa = sust?.hora_defensa || '10:00 AM';
    const lugarDefensa = sust?.lugar_defensa || 'Auditorio de la Facultad de Ingeniería';

    this.safeSetItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Cédula al Tesista
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Tesista',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `CÉDULA DE CITACIÓN OFICIAL: Defensa Pública de Tesis (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, se le cita al solemne acto de sustentación pública de su tesis fijado para el día ${fechaDefensa} a las ${horaDefensa} en el ${lugarDefensa}. Deberá presentarse con vestimenta protocolar formal con 30 minutos de anticipación.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    // Cédula al Jurado
    this.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: exp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: 'Dra. Elizabeth Ramos Huamán (Directora UI)',
      destino_rol: 'Jurado Evaluador',
      tipo_documento: 'NOTIFICACION',
      canal: 'Ambos',
      asunto: `Cédula de Citación a Mesa de Jurado: Sustentación de ${exp.tesista_nombre}`,
      mensaje: `Estimados miembros del Jurado: Se les convoca formalmente para la conformación de la mesa evaluadora el día ${fechaDefensa} a las ${horaDefensa} en el ${lugarDefensa}.`,
      leido: false,
      prioridad: 'URGENTE'
    });

    this.notify();
  }

  // =========================================================================
  // --- METODOS ETAPA 6: SUSTENTACIÓN PÚBLICA Y CIERRE ---
  // =========================================================================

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

    const terna = exp.acta_comite_data || {
      presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
      secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
      vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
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
      grado_optado: 'Título Profesional de Ingeniero de Sistemas e Informática',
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
    exp.estado_expediente = 'SUSTENTADO';
    exp.subactividad_etapa6 = 'HOJA_CONFORMIDAD_FIRMADA';
    exp.comentarios_recientes = `Acta de Sustentación N° ${payload.numeroActa} suscrita. Calificación: ${payload.notaCuantitativa}/20 (${payload.calificacionCualitativa}). Jurados convocados para firma de Hoja de Conformidad.`;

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
      asunto: `¡Defensa Aprobada! Acta de Sustentación N° ${payload.numeroActa} (${exp.codigo_std})`,
      mensaje: `Estimado(a) ${exp.tesista_nombre}, felicitaciones: su sustentación ha concluido con la calificación de ${payload.notaCuantitativa} (${payload.calificacionCualitativa}). Proceda a recabar las firmas en la Hoja de Conformidad final.`,
      leido: false,
      prioridad: 'URGENTE'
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

    const terna = exp.acta_comite_data || {
      presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
      secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
      vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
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
    exp.comentarios_recientes = `Hoja de Conformidad y Levantamiento de Observaciones firmada digitalmente por el Jurado Evaluador. Expediente expedito para depósito en Biblioteca Central (Etapa 7).`;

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
    exp.comentarios_recientes = `Solicitud de Inclusión en Repositorio enviada vía ${data.canal}. Metadatos y autorización Open Access registrados. Notificado a la Unidad de Investigación.`;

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
      sust.constancia_entrega_final_url = `/docs/constancias/${constanciaEntrega.numero_constancia}.pdf`;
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
    excepcionAutorizada = false
  ): {
    permitido: boolean;
    asesoriasActivas: number;
    maximoPermitido: number;
    requiereExcepcion: boolean;
    mensaje: string;
  } {
    const MAX_ASESORIAS = 3;
    const docente = CATALOGO_DOCENTES_UNDC.find(d => d.id === asesorId);
    const cargaCatalogo = docente ? docente.asesorias_activas : 1;

    if (cargaCatalogo > MAX_ASESORIAS && !excepcionAutorizada) {
      return {
        permitido: false,
        asesoriasActivas: cargaCatalogo,
        maximoPermitido: MAX_ASESORIAS,
        requiereExcepcion: true,
        mensaje: `Art. 7 RCU N° 068-2026-UNDC: El docente ${docente?.nombre || asesorId} registra ${cargaCatalogo} asesorías activas, superando el tope reglamentario de ${MAX_ASESORIAS} asesorías simultáneas. Seleccione otro docente o active la Excepción Justificada por la Unidad de Investigación.`
      };
    }

    return {
      permitido: true,
      asesoriasActivas: cargaCatalogo,
      maximoPermitido: MAX_ASESORIAS,
      requiereExcepcion: cargaCatalogo > MAX_ASESORIAS,
      mensaje:
        cargaCatalogo > MAX_ASESORIAS
          ? `Asesoría habilitada con Excepción Justificada (Art. 7 RCU 068-2026) autorizada por la Unidad de Investigación (${cargaCatalogo}/${MAX_ASESORIAS}).`
          : `Cupo reglamentario conforme (${cargaCatalogo}/${MAX_ASESORIAS} asesorías activas).`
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
      mensaje: `En cumplimiento del Art. 25 del Reglamento UNDC (plazo de 5 días hábiles), ante la inhibición de ${salienteNombre} (${rolMiembro}) por motivo: "${motivoInhibicion}", el sistema GEDIPI ha promovido automáticamente al Accesitario 1 (${accesitarioNombre}) como nuevo ${rolMiembro} titular.`,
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
        origen_nombre: 'Detector Automático SLA GEDIPI (Art. 25)',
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
      sust.constancia_repositorio_url = 'https://repositorio.undc.edu.pe/handle/undc/2026/0412';
      sust.constancia_entrega_final_url = '/docs/constancias/CONST_ENTREGA_FINAL_0124_2026.pdf';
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
        informe_url: '/docs/finfo/Informe_Conformidad_UI_FINFO_2026.pdf'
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
      origen_nombre: 'Simulador E2E GEDIPI — UNDC',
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
    const baseDate = new Date(fechaBase.substring(0, 10));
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

