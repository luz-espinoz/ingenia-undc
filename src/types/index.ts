export type RolUsuario =
  | 'Tesista'
  | 'Unidad de Investigación'
  | 'Asesor / Coasesor'
  | 'Comité de Investigación'
  | 'Jurado Evaluador'
  | 'Decanato'
  | 'Mesa de Partes (STD)'
  | 'Biblioteca Central'
  | 'OPP / DGA / Logística'
  | 'OPP'
  | 'DGA'
  | 'Oficina de Abastecimiento'
  | 'Contabilidad / Tesorería';

export interface Usuario {
  id: string;
  username?: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  facultad: string;
  escuela_profesional?: string;
  codigo_universitario?: string;
  dni?: string;
  estado_gedipi: 'ACTIVO' | 'PENDIENTE' | 'SUSPENDIDO';
  cargo_especifico?: string; // e.g. "Presidente de Jurado", "Director de Unidad", "Jefe de OPP"
  avatar?: string;
  celular?: string;
  orcid?: string;
  google_sub?: string;
  debe_cambiar_clave?: boolean;
  debe_cambiar_password?: boolean;
  activo?: boolean;
  password_temporal?: string;
  password_personalizada?: string;
}

export type EtapaTitulacion = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface InfoEtapa {
  numero: EtapaTitulacion;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  documentosClave: string[];
  responsables: string[];
}

export interface ValidacionDuplicidad {
  similitud_porcentaje: number;
  estado: 'APROBADO_SIN_DUPLICIDAD' | 'EN_REVISION' | 'ALERTA_SIMILITUD';
  fuente_coincidencia?: string;
  fecha_analisis: string;
  palabras_totales?: number;
  hash_sha256?: string;
}

export interface FuenteDetectada {
  id: string;
  nombre_fuente: string;
  porcentaje: number;
  tipo_fuente: 'ALICIA_CONCYTEC' | 'TESIS_UNDC' | 'SCOPUS_SCIELO' | 'INTERNET_ACADEMICO';
  coincidencias_count: number;
}

export interface CoincidenciaTexto {
  fragmento: string;
  coincidencia_con: string;
  similitud: number;
  pagina: number;
}

export interface FormatoA1Data {
  expediente_id: string;
  codigo_std: string;
  tesista_nombre: string;
  tesista_dni: string;
  tesista_codigo: string;
  escuela_profesional: string;
  facultad: string;
  linea_investigacion: string;
  sublinea_investigacion: string;
  titulo_propuesto: string;
  asesor_propuesto_nombre: string;
  asesor_propuesto_dni: string;
  coasesor_propuesto_nombre?: string;
  descripcion_corta: string;
  fecha_solicitud: string;
  estado_tramite: 'ENVIADO_STD' | 'EN_REVISION_UI' | 'APROBADO_DECANATO';
}

export interface FUTData {
  codigo_std: string;
  solicitante_nombre: string;
  solicitante_dni: string;
  solicitante_codigo: string;
  facultad: string;
  escuela: string;
  telefono: string;
  email: string;
  fundamentacion_petitorio: string;
  documentos_adjuntos: string[];
  fecha_ingreso: string;
  sello_digital: string;
}

export interface InformeTecnicoData {
  numero_informe: string;
  fecha_emision: string;
  expediente_id: string;
  pronunciamiento: 'PROCEDENTE' | 'NO_PROCEDENTE' | 'OBSERVADO';
  analisis_viabilidad: string;
  verificacion_renacyt: boolean;
  linea_pertinencia: boolean;
  resolucion_propuesta: string;
  firma_directora: string;
}

export type TipoDocumentoOficial =
  | 'FUT'
  | 'FORMATO_A1'
  | 'INFORME_TECNICO'
  | 'RESOLUCION_ASESOR'
  | 'CERTIFICADO_ANTIPLAGIO'
  | 'RESOLUCION_JURADOS'
  | 'ACTA_COMITE'
  | 'FORMATO_DICTAMEN'
  | 'RESOLUCION_APROBACION_PROYECTO'
  | 'RESOLUCION_SUSTENTACION'
  | 'ACTA_SUSTENTACION'
  | 'HOJA_CONFORMIDAD'
  | 'CONSTANCIA_REPOSITORIO'
  | 'CONSTANCIA_ENTREGA_FINAL'
  | 'PLAN_TRABAJO_FINFO'
  | 'CERTIFICACION_CEPLAN_OPP'
  | 'RESOLUCION_FINFO'
  | 'TDR_LOGISTICO'
  | 'ORDEN_SERVICIO_FINFO'
  | 'CONFORMIDAD_LOGISTICA'
  | 'EXPEDIENTE_SIAF';

export interface ResolucionDecanalData {
  numero_resolucion: string;
  tipo: 'DESIGNACION_ASESOR' | 'OFICIALIZACION_JURADO' | 'APROBACION_PROYECTO' | 'SUSTENTACION' | 'FINFO';
  fecha_emision: string;
  visto: string;
  considerando: string[];
  se_resuelve: string[];
  firma_decano: string;
  firma_secretario_academico: string;
  qr_autenticacion: string;
  archivo_pdf_url?: string;
  archivo_pdf_nombre?: string;
  hash_pdf_sha256?: string;
  fecha_derivacion_ui?: string;
  codigo_cargo_derivacion_decano?: string;
  proveido_derivacion_decano?: string;
  derivado_a_ui_por?: string;
  recepcionada_ui?: boolean;
  fecha_recepcion_ui?: string;
  usuario_receptor_ui?: string;
  codigo_cargo_recepcion_ui?: string;
  proveido_recepcion_ui?: string;
}

export interface SolicitudJuradoFutData {
  codigo_fut: string;
  petitorio: string;
  fecha_ingreso: string;
  solicitante_id?: string;
  solicitante_nombre?: string;
  archivo_pdf_url: string;
  archivo_pdf_nombre?: string;
  hash_pdf_sha256?: string;
  cargo_recepcion_mp?: string;
  fecha_recepcion_mp?: string;
  receptor_mp?: string;
  proveido_derivacion_mp?: string;
  derivado_a_ui?: boolean;
}

export interface TernaJuradosData {
  expediente_id: string;
  presidente: { id: string; nombre: string; categoria: string; renacyt: boolean };
  secretario: { id: string; nombre: string; categoria: string; renacyt: boolean };
  vocal: { id: string; nombre: string; categoria: string; renacyt: boolean };
  accesitario: { id: string; nombre: string; categoria: string; renacyt: boolean };
  acta_sesion_numero: string;
  fecha_sesion: string;
  incompatibilidades_validadas: boolean;
}

export type TipoDocumentoRequisitoEtapa1 =
  | 'FUT_DESIGNACION_ASESOR'
  | 'FORMATO_01_FIRMADO'
  | 'BACHILLER_O_HISTORIAL'
  | 'DJ_ASESOR_EXTERNO';

export type EstadoVerificacionDocumento =
  | 'PENDIENTE_CARGA'
  | 'PENDIENTE'
  | 'PRESENTADO'
  | 'VERIFICADO'
  | 'OBSERVADO';

export type EstadoStdEtapa1 =
  | 'PENDIENTE_MESA_PARTES'
  | 'INGRESADO_STD'
  | 'DERIVADO_A_UI'
  | 'OBSERVADO_STD'
  | 'VERIFICADO_UI';

export type EstadoEleccionJurado =
  | 'NO_INICIADO'
  | 'EN_MESA_PARTES'
  | 'EN_UI'
  | 'EN_COMITE_INVESTIGACION'
  | 'EN_DECANATO_RD'
  | 'JURADO_DESIGNADO';

export type TipoTramiteMesaPartes =
  | 'FUT_DESIGNACION_ASESOR'
  | 'FUT_DESIGNACION_JURADO'
  | 'FUT_FECHA_SUSTENTACION';

export type EstadoTramiteMesaPartes =
  | 'INGRESADO'
  | 'EN_REVISION_STD'
  | 'OBSERVADO'
  | 'SUBSANADO'
  | 'DERIVADO_A_UI';

export interface ArchivoTramiteMesaPartes {
  tipo_documento: string;
  nombre_archivo: string;
  archivo_url: string;
  hash_sha256?: string;
  tamano_bytes?: number;
}

export interface TramiteMesaPartesItem {
  id: string;
  codigo_std: string;
  expediente_id: string;
  remitente_usuario_id: string;
  tipo_persona: string;
  dni_remitente: string;
  tipo_tramite: TipoTramiteMesaPartes;
  asunto: string;
  estado_std: EstadoTramiteMesaPartes;
  motivo_observacion?: string | null;
  tipos_observados?: string[];
  cargo_pdf_url?: string | null;
  cargo_hash_sha256?: string | null;
  archivos_json: ArchivoTramiteMesaPartes[];
  fecha_ingreso: string;
  fecha_derivacion?: string | null;
  atendido_por_usuario_id?: string | null;
  updated_at?: string;
  // Campos enriquecidos desde JOIN en /api/mesa-partes/bandeja
  codigo_proyecto?: string;
  titulo_proyecto?: string;
  escuela_profesional?: string;
  turno_rol?: string;
  estado_eleccion_jurado?: EstadoEleccionJurado;
  remitente_nombre?: string;
  remitente_email?: string;
  remitente_celular?: string;
}

export interface DocumentoExpediente {
  id: string;
  expediente_id?: string;
  solicitud_id?: string;
  tipo_documento: TipoDocumentoRequisitoEtapa1 | string;
  titulo_requisito?: string;
  nombre_archivo?: string;
  archivo_url?: string;
  hash_sha256?: string;
  tamano_bytes?: number;
  obligatorio: boolean;
  estado_verificacion: EstadoVerificacionDocumento;
  verificado_por?: string;
  fecha_verificacion?: string;
  observacion?: string;
  fecha_carga?: string;
}

export type SubactividadEtapa1 =
  | 'SOLICITUD_USUARIO'
  | 'REGISTRO_PROPUESTA'
  | 'VERIFICACION_BOT'
  | 'INGRESADO_STD'
  | 'PENDIENTE_DERIVACION_STD'
  | 'OBSERVADO_STD'
  | 'DERIVADO_UNIDAD'
  | 'EN_EVALUACION_ASESOR_UI'
  | 'OBSERVADO_UI'
  | 'INFORME_TECNICO_EMITIDO'
  | 'PENDIENTE_RD_ASESOR'
  | 'RESOLUCION_EMITIDA'
  | 'RD_ASESOR_DERIVADA_UI'
  | 'RD_ASESOR_RECEPCIONADA_UI'
  | 'NOTIFICADO_ETAPA2';

export type EstadoFlujoSolicitudUsuario =
  | 'EN_MESA_PARTES'
  | 'OBSERVADO_STD'
  | 'DERIVADO_A_UI'
  | 'APROBADO'
  | 'RECHAZADO';

export interface SolicitudUsuarioGEDIPI {
  id: string;
  codigo_std?: string;
  tesista_nombre: string;
  nombres?: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  tesista_email: string;
  tesista_dni: string;
  tesista_codigo: string;
  celular?: string;
  facultad: string;
  escuela_profesional: string;
  fecha_solicitud: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'RECHAZADO';
  estado_flujo?: EstadoFlujoSolicitudUsuario;
  google_verificado?: boolean;
  usuario_creado_id?: string;
  username_generado?: string;
  motivo_observacion?: string;
  documento_sustento_url?: string;
  documento_sustento_nombre?: string;
  documento_sustento_hash?: string;
  sustento_pdf_url?: string;
  sustento_nombre?: string;
  cargo_pdf_url?: string;
  fecha_derivacion?: string;
  fecha_aprobacion?: string;
  observaciones?: string;
  password_temporal?: string;
}

export interface SolicitudUsuarioApiItem {
  id: string;
  codigo_std: string | null;
  dni_codigo: string;
  nombres?: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  nombres_apellidos: string;
  email_institucional: string;
  celular?: string;
  escuela_profesional: string;
  facultad?: string;
  google_verificado: boolean;
  sustento_pdf_url: string | null;
  sustento_nombre?: string;
  cargo_pdf_url: string | null;
  estado: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'RECHAZADO';
  estado_flujo: EstadoFlujoSolicitudUsuario;
  motivo_observacion: string | null;
  usuario_creado_id: string | null;
  username_generado?: string | null;
  derivado_por_usuario_id?: string | null;
  fecha_solicitud: string | null;
  fecha_derivacion?: string | null;
  aprobado_por_usuario_id?: string | null;
  fecha_aprobacion?: string | null;
}

export type SubactividadEtapa2 =
  | 'SUBIDA_PROYECTO'
  | 'REVISION_VBO_ASESOR'
  | 'BOT_ANTIPLAGIO_COMPLETO'
  | 'FUT_INGRESADO_STD'
  | 'FUT_DERIVADO_UI'
  | 'DERIVACION_COMITE'
  | 'SESION_COMITE_TERNA'
  | 'RESOLUCION_DECANATO_JURADOS'
  | 'NOTIFICACION_JURADOS_ETAPA3';

export interface VboAsesorProyecto {
  emitido: boolean;
  fecha?: string;
  comentarios?: string;
  firma_digital?: string;
}

export interface ReporteAntiplagioCompleto {
  similitud_porcentaje: number;
  palabras_totales: number;
  fuentes_detectadas: FuenteDetectada[];
  coincidencias_texto: CoincidenciaTexto[];
  dictamen_bot: 'APROBADO_SIN_DUPLICIDAD' | 'EN_REVISION' | 'ALERTA_SIMILITUD';
  fecha_analisis: string;
  hash_sha256: string;
  certificado_url?: string;
}

export interface ActaComiteData {
  numero_acta: string;
  fecha_sesion: string;
  expediente_id: string;
  presidente: { id: string; nombre: string; categoria: string; renacyt: boolean };
  secretario: { id: string; nombre: string; categoria: string; renacyt: boolean };
  vocal: { id: string; nombre: string; categoria: string; renacyt: boolean };
  accesitario: { id: string; nombre: string; categoria: string; renacyt: boolean };
  acuerdo: string;
  firma_presidente_comite: string;
}

export type SubactividadEtapa3 =
  | 'NOTIFICACION_JURADOS'
  | 'DICTAMEN_INDIVIDUAL'
  | 'OBSERVACIONES_SUBSANACION'
  | 'RESOLUCION_APROBACION_PROYECTO'
  | 'PASE_ETAPA4';

export interface DictamenJuradoDetalle {
  jurado_id: string;
  jurado_nombre: string;
  cargo: 'Presidente' | 'Secretario' | 'Vocal';
  sentido: 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO' | 'PENDIENTE';
  fecha_dictamen?: string;
  observaciones?: string[];
  criterios: {
    coherencia_titulo_problema: boolean;
    metodologia_adecuada: boolean;
    viabilidad_recursos: boolean;
    referencias_actualizadas: boolean;
  };
}

export interface DeclaracionUsoIAData {
  uso_ia_declarado: boolean;
  modelo_ia?: string;
  prompts_principales?: string;
  seccion_aplicada?: string;
  declaracion_etica_aceptada: boolean;
  norma_referencia?: string;
  fecha_declaracion: string;
}

export interface AsesorExternoData {
  es_asesor_externo: boolean;
  nombre: string;
  dni: string;
  email: string;
  institucion_origen: string;
  orcid: string;
  grado_academico: string;
  declaracion_jurada_url?: string;
  declaracion_metodologica_aceptada: boolean;
}

export interface SelloDependenciaAnexo9 {
  dependencia_id:
    | 'oti_reniec'
    | 'escuela_laboratorio'
    | 'biblioteca_central'
    | 'abastecimiento_patrimonio'
    | 'tesoreria_tupa'
    | 'contabilidad_subvenciones';
  nombre_dependencia: string;
  responsable: string;
  validado: boolean;
  fecha_validacion?: string;
  sello_digital?: string;
  observacion?: string;
}

export interface Anexo9NoAdeudoData {
  oti_reniec: boolean;
  escuela_laboratorio: boolean;
  biblioteca_central: boolean;
  abastecimiento_patrimonio: boolean;
  tesoreria_tupa: boolean;
  contabilidad_subvenciones: boolean;
  sellos?: SelloDependenciaAnexo9[];
  fecha_actualizacion?: string;
}

export type ModalidadTitulacionUNDC =
  | 'Trabajo de Investigación (Bachiller)'
  | 'Tesis de Pregrado'
  | 'Tesis de Posgrado'
  | 'Trabajo de Suficiencia Profesional (TSP)'
  | 'Semillero de Investigación'
  | 'Patente / Modelo de Utilidad (INDECOPI)'
  | 'Publicación de Libro (INDECOPI/BNP)'
  | 'Artículo en Revista Indexada (Scopus/WoS)';

export type NivelAcademicoUNDC = 'PREGRADO' | 'POSGRADO' | 'SEGUNDA_ESPECIALIDAD';

export interface ExpedienteTitulacion {
  id: string;
  codigo_std: string;
  codigo_proyecto_institucional?: string;
  anteproyecto_bloqueado?: boolean;
  duracion_meses?: number;
  objetivo_general?: string;
  objetivos_especificos?: string;
  area_id?: string;
  linea_id?: string;
  sublinea_id?: string;
  tipo_proyecto_id?: string;
  tipo_diseno_id?: string;
  tipo_investigacion_id?: string;
  tipo_financiamiento_id?: string | null;
  monto_financiamiento?: number | null;
  nivel_academico?: NivelAcademicoUNDC;
  modalidad_titulacion?: ModalidadTitulacionUNDC;
  radar_codigo_publicacion?: string;
  tesista_id: string;
  tesista_nombre: string;
  coautor_nombre?: string;
  coautor_dni?: string;
  experiencia_laboral_anios?: number;
  paginas_informe_tsp?: number;
  fecha_aprobacion_proyecto?: string;
  fecha_vencimiento_2_anios?: string;
  prorroga_1_anio_solicitada?: boolean;
  fecha_prorroga_1_anio?: string;
  motivo_prorroga?: string;
  asesor_id: string;
  asesor_nombre: string;
  coasesor_id?: string;
  coasesor_nombre?: string;
  es_asesor_externo?: boolean;
  asesor_externo_data?: AsesorExternoData;
  excepcion_cupo_autorizada?: boolean;
  justificacion_excepcion_cupo?: string;
  uso_ia_declarado?: boolean;
  declaracion_uso_ia_data?: DeclaracionUsoIAData;
  anexo9_no_adeudo?: Anexo9NoAdeudoData;
  archivos_reales_subidos?: {
    nombre: string;
    url: string;
    categoria: string;
    fecha: string;
    hashSha256?: string;
    sizeBytes?: number;
    mimeType?: string;
    origen?: 'BACKEND' | 'LOCAL_OFFLINE';
  }[];
  titulo: string;
  resumen: string;
  objetivos: string;
  problema: string;
  linea_investigacion: string;
  sublinea_investigacion?: string;
  validacion_bot_duplicidad: ValidacionDuplicidad;
  etapa_actual: EtapaTitulacion;
  subactividad_etapa1?: SubactividadEtapa1;
  subactividad_etapa2?: SubactividadEtapa2;
  subactividad_etapa3?: SubactividadEtapa3;
  subactividad_etapa4?: SubactividadEtapa4;
  subactividad_etapa5?: SubactividadEtapa5;
  subactividad_etapa6?: SubactividadEtapa6;
  subactividad_etapa7?: SubactividadEtapa7;
  habilitado_informe_final?: boolean;
  fecha_habilitacion_informe_final?: string;
  estado_expediente: 'EN_TRAMITE' | 'APROBADO' | 'OBSERVADO' | 'SUSTENTADO' | 'CONCLUIDO';
  fecha_creacion: string;
  facultad: string;
  escuela_profesional: string;
  formato_a1_url?: string;
  formato_f1_url?: string;
  formato_f1_nombre?: string;
  formato_f1_hash_sha256?: string;
  fut_designacion_url?: string;
  fut_designacion_nombre?: string;
  cargo_std_etapa1_url?: string;
  codigo_tramite_std_externo?: string | null;
  fecha_ingreso_std_externo?: string | null;
  estado_std_etapa1?: EstadoStdEtapa1;
  observacion_std_etapa1?: string;
  requiere_checklist_etapa1?: boolean;
  turno_rol?: string;
  turno_descripcion?: string;
  estado_eleccion_jurado?: EstadoEleccionJurado;
  documentos_requisitos?: DocumentoExpediente[];
  fut_url?: string;
  fut_jurado_url?: string;
  fut_jurado_nombre?: string;
  fut_jurado_hash_sha256?: string;
  solicitud_jurado_fut_data?: SolicitudJuradoFutData;
  proyecto_url?: string;
  proyecto_nombre?: string;
  proyecto_hash_sha256?: string;
  proyecto_tamano_bytes?: number;
  proyecto_fecha_subida?: string;
  proyecto_subsanado_url?: string;
  proyecto_subsanado_nombre?: string;
  proyecto_subsanado_hash_sha256?: string;
  informe_final_url?: string;
  informe_final_nombre?: string;
  informe_final_hash_sha256?: string;
  comentarios_recientes?: string;
  informe_tecnico_data?: InformeTecnicoData;
  resolucion_asesor_data?: ResolucionDecanalData;
  resolucion_asesor_nro?: string;
  resolucion_jurado_nro?: string;
  resolucion_aprobacion_proyecto?: string;
  resolucion_sustentacion_nro?: string;
  similitud_validada_ui?: boolean;
  constancia_similitud_anexo2_emitida?: boolean;
  estado_turno_actual?: string;
  formato_a1_data?: FormatoA1Data;
  vbo_asesor_proyecto?: VboAsesorProyecto;
  vbo_asesor_informe_final?: {
    emitido: boolean;
    fecha?: string;
    comentarios?: string;
    firma_digital?: string;
  };
  reporte_antiplagio_data?: ReporteAntiplagioCompleto;
  acta_comite_data?: ActaComiteData;
  resolucion_jurados_data?: ResolucionDecanalData;
  resolucion_aprobacion_proyecto_data?: ResolucionDecanalData;
  resolucion_sustentacion_data?: ResolucionDecanalData;
  acta_sustentacion_data?: ActaSustentacionData;
  calificaciones_sustentacion_detalladas?: {
    presidente?: CalificacionSustentacionJurado;
    secretario?: CalificacionSustentacionJurado;
    vocal?: CalificacionSustentacionJurado;
  };
  hoja_conformidad_data?: {
    firmada: boolean;
    fecha?: string;
    comentarios?: string;
    presidente_firma?: string;
    secretario_firma?: string;
    vocal_firma?: string;
  };
  firmas_conformidad_detalladas?: {
    presidente?: FirmaConformidadJurado;
    secretario?: FirmaConformidadJurado;
    vocal?: FirmaConformidadJurado;
  };
  observacion_post_sustentacion?: {
    observador: string;
    motivo: string;
    fecha: string;
    plazo_limite?: string;
    subsanado?: boolean;
    archivo_corregido_url?: string;
    archivo_corregido_nombre?: string;
    fecha_subsanacion?: string;
  };
  dictamenes_detallados?: {
    presidente?: DictamenJuradoDetalle;
    secretario?: DictamenJuradoDetalle;
    vocal?: DictamenJuradoDetalle;
  };
  solicitud_repositorio_data?: SolicitudRepositorioData;
  constancia_repositorio_data?: ConstanciaRepositorioData;
  constancia_entrega_final_data?: ConstanciaEntregaFinalData;
}

export interface JuradosAsignados {
  id?: string;
  expediente_id: string;
  presidente_id: string;
  presidente_nombre: string;
  secretario_id: string;
  secretario_nombre: string;
  vocal_id: string;
  vocal_nombre: string;
  accesitario_1_id?: string;
  accesitario_1_nombre?: string;
  accesitario_2_id?: string;
  accesitario_2_nombre?: string;
  vocal_2_id?: string;
  vocal_2_nombre?: string;
  vocal_3_id?: string;
  vocal_3_nombre?: string;
  es_jurado_posgrado?: boolean;
  aprobacion_tacita_art25g?: boolean;
  fecha_aprobacion_tacita?: string;
  resolucion_jurado: string;
  dictamen_presidente: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO';
  dictamen_secretario: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO';
  dictamen_vocal: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO' | 'DESAPROBADO';
  observaciones?: string[];
  fecha_asignacion: string;
  fecha_limite_inhibicion_5_dias?: string;
  fecha_limite_15_dias?: string;
  inhibiciones_registradas?: {
    rol_inhibido: 'Presidente' | 'Secretario' | 'Vocal';
    docente_saliente_id: string;
    docente_saliente_nombre: string;
    accesitario_promovido_id: string;
    accesitario_promovido_nombre: string;
    motivo: string;
    fecha_inhibicion: string;
  }[];
  alerta_sla_15_dias?: {
    vencido: boolean;
    dias_transcurridos: number;
    memorandum_demerito_nro?: string;
    fecha_alerta?: string;
  };
}

export type SubactividadEtapa4 =
  | 'MONITOREO_INFORMES'
  | 'INFORME_1_APROBADO'
  | 'INFORME_2_APROBADO'
  | 'INFORME_3_APROBADO'
  | 'HABILITADO_INFORME_FINAL';

export interface InformeParcial {
  id: string;
  expediente_id: string;
  numero_informe: 1 | 2 | 3;
  plazo_dias: 90 | 180 | 270;
  archivo_url: string;
  nombre_archivo?: string;
  conformidad_asesor: 'PENDIENTE' | 'APROBADO' | 'OBSERVADO';
  fecha_aprobacion?: string;
  comentarios_asesor?: string;
  fecha_limite: string;
  fecha_subida?: string;
  avance_porcentaje: number;
  descripcion_actividades?: string;
  firma_digital_asesor?: string;
  estado_envio?: 'BORRADOR' | 'ENVIADO_REVISION' | 'CONFORMIDAD_EMITIDA' | 'OBSERVADO';
}

export type SubactividadEtapa5 =
  | 'CARGA_INFORME_FINAL'
  | 'VBO_ASESOR_INFORME_FINAL'
  | 'DICTAMEN_APTITUD_JURADO'
  | 'SUBSANACION_INFORME_FINAL'
  | 'APTO_SUSTENTACION'
  | 'VALIDACION_TASAS_STD'
  | 'RESOLUCION_PROGRAMACION_SUSTENTACION'
  | 'NOTIFICACION_PROTOCOLAR_ETAPA6';

export type SubactividadEtapa6 =
  | 'ACTO_SUSTENTACION_CALIFICACION'
  | 'ACTA_SUSTENTACION_GENERADA'
  | 'HOJA_CONFORMIDAD_FIRMADA'
  | 'PASE_ETAPA7_REPOSITORIO';

export interface CalificacionSustentacionJurado {
  cargo: 'Presidente' | 'Secretario' | 'Vocal';
  jurado_id?: string;
  jurado_nombre: string;
  nota: number;
  aprobado: boolean;
  observaciones?: string;
  fecha: string;
}

export interface FirmaConformidadJurado {
  cargo: 'Presidente' | 'Secretario' | 'Vocal';
  jurado_id?: string;
  jurado_nombre: string;
  estado: 'PENDIENTE' | 'FIRMADO' | 'OBSERVADO';
  comentarios?: string;
  fecha?: string;
}

export interface ActaSustentacionData {
  numero_acta: string;
  fecha_sustentacion: string;
  hora_inicio: string;
  hora_fin: string;
  lugar: string;
  modalidad: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
  nota_cuantitativa: number;
  calificacion_cualitativa: 'APROBADO_CON_EXCELENCIA' | 'APROBADO_POR_UNANIMIDAD' | 'APROBADO_POR_MAYORIA' | 'DESAPROBADO';
  presidente_nombre: string;
  secretario_nombre: string;
  vocal_nombre: string;
  asesor_nombre: string;
  tesista_nombre: string;
  titulo_tesis: string;
  facultad: string;
  escuela: string;
  grado_optado: string;
  acuerdos: string[];
  firma_presidente: string;
  firma_secretario: string;
  firma_vocal: string;
  qr_acta: string;
}

export type SubactividadEtapa7 =
  | 'SOLICITUD_INCLUSION_REPOSITORIO'
  | 'DERIVADO_BIBLIOTECA'
  | 'CONSTANCIA_REPOSITORIO_EMITIDA'
  | 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';

export interface SolicitudRepositorioData {
  canal: 'Correo Electrónico' | 'Mesa de Partes';
  orcid: string;
  palabras_clave: string[];
  resumen_es: string;
  abstract_en: string;
  autorizacion_acceso_abierto: boolean;
  tipo_publicacion_repositorio?: 'ACCESO_ABIERTO' | 'EMBARGO_TEMPORAL';
  embargo_meses?: 6 | 12 | 24;
  embargo_motivo?: string;
  fecha_fin_embargo?: string;
  licencia: string;
  archivo_tesis_final_url: string;
  fecha_solicitud: string;
}

export interface ConstanciaRepositorioData {
  numero_constancia: string; // e.g. "CR-2026-00451"
  fecha_emision: string;
  expediente_id: string;
  tesista_nombre: string;
  tesista_codigo: string;
  tesista_dni: string;
  orcid: string;
  facultad: string;
  escuela: string;
  titulo_tesis: string;
  asesor_nombre: string;
  url_repositorio: string; // e.g. "http://repositorio.undc.edu.pe/handle/undc/1052"
  handle_id: string; // e.g. "undc/1052"
  doi: string; // e.g. "10.5281/undc.2026.0451"
  alicia_renati_valido: boolean;
  licencia_creative_commons: string;
  director_biblioteca_nombre: string;
  qr_validacion: string;
  codigo_barras: string;
}

export interface ConstanciaEntregaFinalData {
  numero_constancia: string; // e.g. "CEIF-2026-01289"
  fecha_emision: string;
  expediente_id: string;
  codigo_std: string;
  tesista_nombre: string;
  tesista_codigo: string;
  tesista_dni: string;
  facultad: string;
  escuela: string;
  titulo_tesis: string;
  asesor_nombre: string;
  numero_constancia_repositorio: string;
  directora_unidad_nombre: string;
  resolucion_expediente_concluido: string;
  qr_validacion: string;
  codigo_barras: string;
  anexo9_no_adeudo?: Anexo9NoAdeudoData;
}

export interface SustentacionesYCierre {
  expediente_id: string;
  aptitud_jurado: 'PENDIENTE' | 'APTO' | 'NO_APTO';
  observaciones_aptitud?: string[];
  fecha_defensa?: string;
  hora_defensa?: string;
  fecha_hora_defensa?: string;
  lugar_defensa?: string;
  enlace_virtual?: string;
  modalidad_defensa?: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
  pago_tasas_validado: boolean;
  comprobante_pago?: {
    numero_operacion: string;
    monto: number;
    fecha_pago: string;
    archivo_voucher?: string;
    validado_por?: string;
  };
  resolucion_sustentacion?: string;
  resolucion_sustentacion_data?: ResolucionDecanalData;
  acta_sustentacion_data?: ActaSustentacionData;
  nota_acta?: number;
  calificacion_cualitativa?: 'APROBADO_CON_EXCELENCIA' | 'APROBADO_POR_UNANIMIDAD' | 'APROBADO_POR_MAYORIA' | 'DESAPROBADO';
  hoja_conformidad_firmada: boolean;
  constancia_repositorio_url?: string;
  constancia_repositorio_data?: ConstanciaRepositorioData;
  constancia_entrega_final_url?: string;
  constancia_entrega_final_data?: ConstanciaEntregaFinalData;
  constancia_no_adeudo_anexo9?: Anexo9NoAdeudoData;
}

export interface TramiteSTDNotificacion {
  id: string;
  expediente_id?: string;
  codigo_std: string;
  origen_rol: RolUsuario;
  origen_nombre: string;
  remitente_usuario_id?: string;
  destino_rol: RolUsuario;
  destinatario_usuario_id?: string;
  tipo_documento: 'OFICIO' | 'RESOLUCION' | 'SOLICITUD' | 'DICTAMEN' | 'INFORME_TECNICO' | 'NOTIFICACION' | 'CONSTANCIA' | 'FUT' | 'ACTA';
  canal: 'STD' | 'Correo Electrónico' | 'Ambos';
  asunto: string;
  mensaje: string;
  leido: boolean;
  fecha: string;
  documento_url?: string;
  documento_nombre?: string;
  prioridad: 'URGENTE' | 'ALTA' | 'NORMAL';
  // Campos explícitos para separación recibidos vs enviados y enrutamiento
  origenRol?: RolUsuario;
  destinoRol?: RolUsuario;
  leidoPorDestino?: boolean;
  moduloDestinoId?: string;
}

export interface FeriaFinfoLogistica {
  id: string;
  nombre_feria: string;
  edicion: string;
  ano: number;
  sede: string;
  actividad_actual_finfo?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  plan_trabajo_estado: 'BORRADOR' | 'EN_REVISION' | 'APROBADO_UNIDAD' | 'APROBADO_DECANATO';
  plan_trabajo_detalle?: PlanTrabajoFinfoData;
  presupuesto_ceplan_opp: {
    monto: number;
    estado: 'PENDIENTE' | 'EVALUADO' | 'APROBADO' | 'RECHAZADO';
    codigo_poi: string;
    observacion_opp?: string;
  };
  certificacion_opp_data?: CertificacionOppData;
  resolucion_decanato?: string;
  resolucion_finfo_data?: ResolucionDecanalData;
  requerimiento_tdr_poi: {
    codigo_tdr: string;
    meta_poi: string;
    items_requeridos: string[];
    estado: 'ELABORADO' | 'VALIDADO_DGA' | 'OBSERVADO';
  };
  tdr_detalle_data?: TdrFinfoData;
  orden_compra_servicio: {
    numero_orden: string;
    tipo: 'BIEN' | 'SERVICIO';
    proveedor: string;
    monto: number;
    estado: 'EMITIDA' | 'EN_ATENCION' | 'ATENDIDA';
  };
  orden_servicio_data?: OrdenServicioData;
  conformidad_unidad: {
    emitida: boolean;
    fecha?: string;
    informe_url?: string;
  };
  conformidad_ui_data?: ConformidadLogisticaData;
  estado_pago_siaf: 'REGISTRO_FASE_COMPROMISO' | 'DEVENGADO' | 'GIRADO' | 'PAGADO' | 'PENDIENTE';
  siaf_expediente_data?: SiafExpedienteData;
}

export interface PlanTrabajoFinfoData {
  codigo_plan: string;
  nombre_feria: string;
  edicion: string;
  ano: number;
  sede: string;
  fecha_inicio: string;
  fecha_fin: string;
  objetivos: string[];
  publico_objetivo: string;
  presupuesto_estimado_total: number;
  desglose_presupuesto: {
    rubro: string;
    monto: number;
    descripcion: string;
  }[];
  comision_organizadora: {
    cargo: string;
    responsable: string;
  }[];
  fecha_elaboracion: string;
}

export interface CertificacionOppData {
  numero_certificacion: string;
  fecha: string;
  meta_poi: string;
  codigo_poi: string;
  actividad_operativa: string;
  clasificador_gasto: string;
  fuente_financiamiento: string;
  monto_aprobado: number;
  observaciones: string;
  responsable_opp: string;
}

export interface TdrItemDetalle {
  id: string;
  item: string;
  unidad_medida: string;
  cantidad: number;
  especificaciones: string;
  precio_unitario_estimado: number;
}

export interface TdrFinfoData {
  codigo_tdr: string;
  fecha_elaboracion: string;
  area_usuaria: string;
  meta_poi: string;
  objeto_contratacion: string;
  plazo_ejecucion_dias: number;
  items: TdrItemDetalle[];
  lugar_entrega: string;
  forma_pago: string;
  responsable_requerimiento: string;
}

export interface OrdenServicioData {
  numero_orden: string;
  tipo: 'SERVICIO' | 'BIEN';
  fecha_emision: string;
  proveedor_razon_social: string;
  proveedor_ruc: string;
  proveedor_rnp: string;
  monto_total: number;
  referencia_tdr: string;
  certificacion_presupuestal: string;
  jefe_abastecimiento: string;
  condicion_pago: string;
}

export interface ConformidadLogisticaData {
  numero_informe: string;
  fecha_emision: string;
  orden_servicio_numero: string;
  proveedor: string;
  monto: number;
  detalles_verificados: string[];
  conclusiones: string;
  directora_unidad: string;
}

export interface SiafExpedienteData {
  numero_expediente_siaf: string;
  ano: number;
  unidad_ejecutora: string;
  fase_actual: 'COMPROMISO' | 'DEVENGADO' | 'GIRADO' | 'PAGADO';
  fase_compromiso: {
    fecha: string;
    monto: number;
    documento: string;
    estado: 'APROBADO' | 'PENDIENTE';
  };
  fase_devengado: {
    fecha: string;
    monto: number;
    documento: string;
    estado: 'APROBADO' | 'PENDIENTE';
  };
  fase_girado: {
    fecha: string;
    monto: number;
    comprobante_pago: string;
    banco: string;
    estado: 'APROBADO' | 'PENDIENTE';
  };
  fase_pagado: {
    fecha: string;
    monto: number;
    constancia_transferencia: string;
    estado: 'APROBADO' | 'PENDIENTE';
  };
}

// ============================================================================
// NUEVOS MÓDULOS GEDIPI & REGLAMENTOS RCU 068-2026 / RCO 503-2025
// ============================================================================

export interface RadarPertinenciaItem {
  id: string;
  codigo_publicacion: string; // ej. RAD-2026-001
  titulo_problema: string;
  linea_investigacion: string;
  escuela_profesional: string;
  descripcion: string;
  publicado_por: string;
  fecha_publicacion: string;
  estado: 'VIGENTE' | 'ASIGNADO' | 'CERRADO';
}

export type ModalidadProyectoDocente =
  | 'Proyecto Docente Ordinario'
  | 'Proyecto Docente Investigador'
  | 'Proyecto Docente Contratado';

export interface InformeTrimestralDocente {
  id: string;
  trimestre: 1 | 2 | 3 | 4;
  titulo_avance: string;
  resumen_actividades: string;
  porcentaje_avance: number;
  archivo_url?: string;
  fecha_entrega: string;
  estado_comite: 'PENDIENTE_COMITE' | 'APROBADO_COMITE' | 'OBSERVADO_COMITE';
  observacion_comite?: string;
  evaluado_por?: string;
  fecha_evaluacion?: string;
}

export interface ProyectoInvestigacionDocente {
  id: string;
  codigo_proyecto: string;
  docente_lider_id: string;
  docente_lider_nombre: string;
  modalidad: ModalidadProyectoDocente;
  tipo_financiamiento: 'Autofinanciado' | 'Financiamiento Interno';
  monto_soles: number;
  coautores: string[];
  escuela_profesional: string;
  linea_investigacion: string;
  titulo: string;
  resumen: string;
  fecha_inicio: string;
  estado: 'ACTIVO' | 'OBSERVADO' | 'CONCLUIDO';
  informes_trimestrales: InformeTrimestralDocente[];
}

export type TipoTramiteEspecialUNDC = 'CONVALIDACION_UNIV_DENEGADA' | 'DUPLICADO_DIPLOMA';

export interface TramiteEspecialUNDC {
  id: string;
  codigo_std: string;
  tipo_tramite: TipoTramiteEspecialUNDC;
  solicitante_nombre: string;
  solicitante_dni: string;
  escuela_profesional: string;
  universidad_origen?: string;
  codigo_licencia_denegada?: string;
  motivo_duplicado?: 'Pérdida' | 'Deterioro' | 'Rectificación Judicial';
  documento_sustento_url?: string;
  plazo_dias_habiles: 5 | 10;
  fecha_registro: string;
  estado: 'INGRESADO_STD' | 'EN_EVALUACION_UGT' | 'APROBADO' | 'OBSERVADO';
  observaciones?: string;
}

export interface ExcedenciaSimilitudRegistro {
  id: string;
  tipo_registro: 'EXCEDENCIA_ETICA' | 'ANEXO_1_OTI';
  expediente_id?: string;
  codigo_std?: string;
  titulo_documento?: string;
  solicitante_nombre: string;
  solicitante_email?: string;
  rol_solicitante?: string;
  orcid?: string;
  modalidad_evaluada?: string;
  porcentaje_similitud?: number;
  umbral_maximo?: number;
  ia_no_declarada_detectada?: boolean;
  descargo_autor?: string;
  evidencias_url?: string;
  fecha_descargo?: string;
  dictamen_comite_etica?: 'PENDIENTE' | 'ARCHIVADO_CONFORME' | 'CORRECCION_OBLIGATORIA' | 'SANCION_ANULACION_TEMA';
  observacion_comite_etica?: string;
  estado_anexo1?: 'PENDIENTE_OTI' | 'HABILITADO_OTI' | 'RECHAZADO';
  compromiso_confidencialidad_aceptado?: boolean;
  fecha_registro: string;
}

