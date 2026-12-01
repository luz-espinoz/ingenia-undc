import { dbService, resolveBackendApiUrl } from './db';
import type { EstadoEleccionJurado, TipoTramiteMesaPartes, TramiteMesaPartesItem } from '../types';

export { resolveBackendApiUrl };

export interface EscuelaProfesionalItem {
  id: string;
  prefijo: string;
  nombre: string;
  facultad: string;
  nivel: string;
}

export interface AreaInvestigacionItem {
  id: string;
  codigo: string;
  nombre: string;
}

export interface LineaInvestigacionItem {
  id: string;
  area_id: string;
  codigo: string;
  nombre: string;
  escuela_prefijo?: string;
}

export interface SublineaInvestigacionItem {
  id: string;
  linea_id: string;
  codigo: string;
  nombre: string;
}

export interface TipoProyectoItem {
  id: string;
  codigo: string;
  nombre: string;
  nivel_academico: string;
}

export interface TipoConAyudaItem {
  id: string;
  codigo?: string;
  nombre: string;
  descripcion_ayuda: string;
}

export interface TipoFinanciamientoItem {
  id: string;
  codigo?: string;
  nombre: string;
  requiere_monto: boolean;
}

export interface CatalogosAcademicosResponse {
  ok: boolean;
  escuelas_profesionales: EscuelaProfesionalItem[];
  areas_investigacion: AreaInvestigacionItem[];
  lineas_investigacion: LineaInvestigacionItem[];
  sublineas_investigacion: SublineaInvestigacionItem[];
  tipos_proyecto: TipoProyectoItem[];
  tipos_diseno: TipoConAyudaItem[];
  tipos_investigacion: TipoConAyudaItem[];
  tipos_financiamiento: TipoFinanciamientoItem[];
}

export interface CoincidenciaDuplicidadItem {
  codigo: string;
  titulo: string;
  autor: string;
  anio: number;
  origen: 'REPOSITORIO_HISTORICO' | 'EXPEDIENTE_ACTIVO' | 'EXPEDIENTE_CONCLUIDO';
  similitud: number;
  palabras_coincidentes?: string[];
}

export interface ValidacionDuplicidadResponse {
  ok: boolean;
  porcentaje_maximo: number;
  originalidad: number;
  nivel: 'APROBADO' | 'ADVERTENCIA' | 'BLOQUEADO';
  bloqueado: boolean;
  mensaje: string;
  umbral_bloqueo: number;
  umbral_advertencia: number;
  coincidencias: CoincidenciaDuplicidadItem[];
}

export interface ContadoresTesistaResponse {
  ok: boolean;
  mis_proyectos: number;
  activos: number;
  concluidos: number;
  presentar_proyecto: number;
  presentar_informe_parcial: number;
  presentar_informe_final: number;
  por_estado: Record<string, number>;
}

export interface ProyectoResumenRow {
  id: string;
  expediente_id?: string;
  codigo: string;
  codigo_std?: string;
  codigo_tramite_std_externo?: string | null;
  fecha_ingreso_std_externo?: string | null;
  estado_std_etapa1?: string;
  titulo: string;
  nivel_academico?: string;
  modalidad?: string;
  submodalidad?: string;
  tipo_proyecto_nombre: string;
  escuela_nombre?: string;
  escuela_prefijo?: string;
  estado_actual: string;
  activo: boolean;
  fecha_inicio: string;
  etapa_actual?: number;
  archivo_bloqueado_anteproyecto?: boolean;
  similitud_porcentaje?: number | null;
  formato_f1_url?: string | null;
  fut_designacion_url?: string | null;
}

export interface AutorDetalleItem {
  id: string;
  usuario_id?: string | null;
  orden: number;
  rol_autor: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  email?: string | null;
  celular?: string | null;
  codigo_universitario?: string | null;
  dni?: string | null;
  orcid?: string | null;
  escuela_nombre?: string | null;
}

export interface AsesorDetalleItem {
  id: string;
  usuario_id?: string | null;
  docente_id?: string | null;
  rol_asesor: string;
  estado_designacion: string;
  resolucion_nro?: string | null;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  email?: string | null;
  celular?: string | null;
  especialidad?: string | null;
  orcid?: string | null;
  categoria_docente?: string | null;
  es_renacyt?: boolean;
  codigo_renacyt?: string | null;
  dni?: string | null;
}

export interface FaseDocumentoItem {
  id: string;
  fase_id?: string;
  proyecto_id?: string;
  tipo_documento: string;
  nombre_archivo: string;
  archivo_url: string;
  hash_sha256?: string | null;
  tamano_bytes?: number | null;
  subido_por_nombre?: string | null;
  estado_documento: 'PENDIENTE' | 'PRESENTADO' | 'VERIFICADO' | 'OBSERVADO';
  observacion?: string | null;
  bloqueado: boolean;
  created_at?: string;
}

export interface ProyectoFaseItem {
  id: string;
  proyecto_id: string;
  expediente_id?: string;
  codigo_fase: string;
  orden: number;
  nombre_fase: string;
  descripcion_institucional: string;
  advertencia_critica?: string | null;
  plazo_dias_habiles: number;
  fecha_registro?: string | null;
  fecha_inicio?: string | null;
  fecha_limite?: string | null;
  fecha_cierre?: string | null;
  fecha_bloqueo?: string | null;
  estado_fase: 'PENDIENTE' | 'EN_PROCESO' | 'OBSERVADO' | 'APROBADO';
  archivo_bloqueado: boolean;
  observaciones?: string | null;
  detalles_json?: Record<string, any>;
  documentos: FaseDocumentoItem[];
}

export interface ProyectoExpedienteDetalle {
  ok: boolean;
  tramites_mesa_partes?: TramiteMesaPartesItem[];
  jurado_asignado?: any;
  ficha_tecnica: {
    id: string;
    codigo: string;
    codigo_std: string;
    turno_rol?: string;
    turno_descripcion?: string;
    estado_eleccion_jurado?: EstadoEleccionJurado;
    cargo_std_etapa1_url?: string | null;
    titulo: string;
    resumen: string;
    objetivo_general: string;
    objetivos_especificos: string;
    duracion_meses: number;
    codigo_publicacion?: string | null;
    escuela_profesional_id: string;
    escuela_prefijo?: string;
    escuela_profesional: string;
    facultad?: string;
    nivel_academico?: string;
    tipo_proyecto_id?: string;
    tipo_proyecto: string;
    tipo_diseno_id?: string | null;
    tipo_diseno: string;
    tipo_diseno_ayuda?: string;
    tipo_investigacion_id?: string | null;
    tipo_investigacion: string;
    tipo_investigacion_ayuda?: string;
    area_id?: string | null;
    area_codigo?: string;
    area_nombre: string;
    linea_id?: string | null;
    linea_codigo?: string;
    linea_nombre: string;
    sublinea_id?: string | null;
    sublinea_codigo?: string;
    sublinea_nombre: string;
    tipo_financiamiento_id?: string | null;
    tipo_financiamiento?: string | null;
    monto_financiamiento?: number | null;
    similitud_porcentaje?: number;
    originalidad_porcentaje?: number;
    duplicidad_validada_en?: string | null;
    formato_f1_url?: string | null;
    fut_designacion_url?: string | null;
    codigo_tramite_std_externo?: string | null;
    fecha_ingreso_std_externo?: string | null;
    estado_std_etapa1?: string;
    estado_actual: string;
    activo: boolean;
    fecha_inicio: string;
    etapa_actual: number;
  };
  datos_tramite: {
    archivo_final_url?: string | null;
    calificacion_final?: number | null;
    calificacion_cualitativa?: string | null;
    tramite_expuesto: boolean;
    fecha_exposicion?: string | null;
    codigo_std?: string;
    codigo_tramite_std_externo?: string | null;
    fecha_ingreso_std_externo?: string | null;
    estado_std_etapa1?: string;
    formato_f1_url?: string | null;
    fut_designacion_url?: string | null;
    rd_asesor_url?: string | null;
    rd_jurado_url?: string | null;
    estado_general?: string;
    resolucion_asesor_nro?: string | null;
    resolucion_jurado_nro?: string | null;
    resolucion_aprobacion_proyecto?: string | null;
    resolucion_sustentacion_nro?: string | null;
  };
  autores: AutorDetalleItem[];
  asesores: AsesorDetalleItem[];
  fases: ProyectoFaseItem[];
  documentos_checklist?: any[];
  expediente_legacy?: any;
}

export interface PerfilUsuarioDetalle {
  id: string;
  nombre?: string;
  nombres_apellidos: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
  email: string;
  celular: string;
  dni: string;
  codigo_universitario: string;
  rol: string;
  escuela_profesional: string;
  escuela_profesional_id: string | null;
  orcid: string;
}

export function notifyProyectosUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gedipi:proyectos-updated'));
  }
}

async function apiFetchJson<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = resolveBackendApiUrl();
  await dbService.ensureBackendAuthToken();
  const baseHeaders = dbService.getAuthHeaders();
  const mergedHeaders: Record<string, string> = {
    ...baseHeaders,
    ...(init.headers as Record<string, string> | undefined)
  };
  if (init.body instanceof FormData) {
    delete mergedHeaders['Content-Type'];
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: mergedHeaders
  });
  const data = await res.json().catch(() => ({ ok: false, error: `Error HTTP ${res.status}` }));
  if (!res.ok) {
    const err: any = new Error(data?.error || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}

export const proyectosApi = {
  fetchCatalogos: () => apiFetchJson<CatalogosAcademicosResponse>('/catalogos'),

  fetchDivisiones: () => apiFetchJson<{ ok: boolean; escuelas: any[]; areas: any[] }>('/divisiones'),

  fetchDocentes: async (q = '') => {
    const res = await apiFetchJson<{ ok: boolean; count: number; docentes: any[] }>('/docentes');
    const cleanQ = String(q || '').trim().toLowerCase();
    const filtered = cleanQ
      ? (res.docentes || []).filter((d: any) =>
        [d.nombre, d.especialidad, d.escuela, d.codigo_renacyt, d.orcid, d.email]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(cleanQ))
      )
      : res.docentes || [];
    return { ok: true, count: filtered.length, docentes: filtered };
  },

  buscarInvestigadores: async (q = '') => {
    const res = await proyectosApi.fetchDocentes(q);
    return { ok: res.ok, count: res.count, investigadores: res.docentes };
  },

  buscarProyectos: (q = '', escuelaId = '') =>
    apiFetchJson<{ ok: boolean; count: number; proyectos: ProyectoResumenRow[]; expedientes: any[] }>(
      `/expedientes?q=${encodeURIComponent(q)}&escuela_id=${encodeURIComponent(escuelaId)}`
    ),

  fetchAvanceProyectos: async () => {
    const res = await apiFetchJson<{ ok: boolean; proyectos: ProyectoResumenRow[]; expedientes: any[] }>(
      '/expedientes?solo_activos=false'
    );
    return { ok: true, proyectos: res.proyectos || [], expedientes: res.expedientes || [] };
  },

  fetchPerfil: () => apiFetchJson<{ ok: boolean; perfil: PerfilUsuarioDetalle }>('/usuarios/perfil'),

  actualizarPerfil: async (payload: Partial<PerfilUsuarioDetalle>) => {
    const res = await apiFetchJson<{ ok: boolean; perfil: PerfilUsuarioDetalle }>('/usuarios/perfil', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  fetchContadoresTesista: () => apiFetchJson<ContadoresTesistaResponse>('/expedientes/contadores'),

  fetchMisProyectos: (soloActivos: boolean) =>
    apiFetchJson<{ ok: boolean; count: number; proyectos: ProyectoResumenRow[]; expedientes: any[] }>(
      `/expedientes?solo_mios=true&solo_activos=${soloActivos ? 'true' : 'false'}`
    ),

  validarDuplicidad: (payload: {
    titulo: string;
    resumen?: string;
    objetivo_general?: string;
    objetivos_especificos?: string;
    expediente_id_excluir?: string;
  }) =>
    apiFetchJson<ValidacionDuplicidadResponse>('/expedientes/validar-duplicidad', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  crearProyecto: async (payload: {
    titulo: string;
    resumen: string;
    objetivo_general: string;
    objetivos_especificos: string;
    duracion_meses: number;
    codigo_publicacion?: string;
    escuela_id?: string;
    escuela_profesional_id: string;
    nivel_academico?: string;
    modalidad?: string;
    modalidad_titulacion?: string;
    submodalidad?: string;
    tipo_proyecto?: string;
    tipo_proyecto_id: string;
    tipo_diseno_id: string;
    tipo_investigacion_id: string;
    area_id: string;
    linea_id: string;
    sublinea_id: string;
    tipo_financiamiento_id?: string | null;
    monto_financiamiento?: number | null;
    asesor_id?: string;
    solicitar_designacion_ui?: boolean;
    coasesor_nombre?: string;
    coautor_nombre?: string;
    coautor_dni?: string;
  }) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo: string;
      codigo_std: string;
      codigo_tramite_std_externo?: string | null;
      estado_std_etapa1?: string;
      formato_f1_url: string;
      formato_f1_filename?: string;
      fut_designacion_url?: string;
      fut_designacion_filename?: string;
      documentos?: any[];
      duplicidad?: ValidacionDuplicidadResponse;
      proyecto: ProyectoResumenRow;
      expediente: any;
    }>('/expedientes', {
      method: 'POST',
      body: JSON.stringify({ ...payload, escuela_id: payload.escuela_id || payload.escuela_profesional_id })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  fetchProyectoExpediente: async (id: string): Promise<ProyectoExpedienteDetalle> => {
    const raw = await apiFetchJson<any>(`/expedientes/${encodeURIComponent(id)}`);
    const p = raw.proyecto || raw.ficha_tecnica || {};
    const realStd = p.codigo_tramite_std_externo || raw.datos_tramite?.codigo_tramite_std_externo || null;
    return {
      ok: Boolean(raw.ok),
      tramites_mesa_partes: Array.isArray(raw.tramites_mesa_partes) ? raw.tramites_mesa_partes : [],
      jurado_asignado: raw.jurado_asignado || null,
      ficha_tecnica: {
        id: p.id,
        codigo: p.codigo,
        codigo_std: realStd || (raw.expediente_legacy?.requiere_checklist_etapa1 ? '' : p.codigo_std || raw.datos_tramite?.codigo_std || ''),
        turno_rol: p.turno_rol || raw.expediente_legacy?.turno_rol || undefined,
        turno_descripcion: p.turno_descripcion || raw.expediente_legacy?.turno_descripcion || undefined,
        estado_eleccion_jurado: p.estado_eleccion_jurado || raw.expediente_legacy?.estado_eleccion_jurado || undefined,
        cargo_std_etapa1_url: p.cargo_std_etapa1_url || raw.datos_tramite?.cargo_std_etapa1_url || raw.expediente_legacy?.cargo_std_etapa1_url || null,
        codigo_tramite_std_externo: realStd,
        fecha_ingreso_std_externo: p.fecha_ingreso_std_externo || raw.datos_tramite?.fecha_ingreso_std_externo || null,
        estado_std_etapa1: p.estado_std_etapa1 || raw.datos_tramite?.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES',
        titulo: p.titulo,
        resumen: p.resumen || '',
        objetivo_general: p.objetivo_general || '',
        objetivos_especificos: p.objetivos_especificos || '',
        duracion_meses: Number(p.duracion_meses || 12),
        codigo_publicacion: p.codigo_publicacion || null,
        escuela_profesional_id: p.escuela_id || p.escuela_profesional_id || 'ep-sistemas',
        escuela_prefijo: p.escuela_prefijo || 'IS',
        escuela_profesional: p.escuela_nombre || p.escuela_profesional || 'Ingeniería de Sistemas',
        facultad: p.escuela_facultad || p.facultad || 'Facultad de Ingeniería',
        nivel_academico: p.escuela_nivel || p.nivel_academico || 'PREGRADO',
        tipo_proyecto_id: p.tipo_proyecto_id || 'tp-tesis',
        tipo_proyecto: p.tipo_proyecto_nombre || p.tipo_proyecto || 'Tesis',
        tipo_diseno_id: p.tipo_diseno_id || null,
        tipo_diseno: p.tipo_diseno_nombre || p.tipo_diseno || 'Tecnológica Innovadora Total',
        tipo_diseno_ayuda: p.tipo_diseno_ayuda || '',
        tipo_investigacion_id: p.tipo_investigacion_id || null,
        tipo_investigacion: p.tipo_investigacion_nombre || p.tipo_investigacion || 'Investigación Aplicada',
        tipo_investigacion_ayuda: p.tipo_investigacion_ayuda || '',
        area_id: p.area_id || null,
        area_codigo: p.area_codigo || 'AR2',
        area_nombre: p.area_nombre || '',
        linea_id: p.linea_id || null,
        linea_codigo: p.linea_codigo || 'L1',
        linea_nombre: p.linea_nombre || '',
        sublinea_id: p.sublinea_id || null,
        sublinea_codigo: p.sublinea_codigo || 'SL11',
        sublinea_nombre: p.sublinea_nombre || '',
        tipo_financiamiento_id: p.tipo_financiamiento_id || null,
        tipo_financiamiento: p.tipo_financiamiento_nombre || p.tipo_financiamiento || 'Autofinanciado',
        monto_financiamiento: p.monto_financiamiento ?? null,
        similitud_porcentaje: Number(p.similitud_porcentaje ?? 0),
        originalidad_porcentaje: Number(p.originalidad_porcentaje ?? 100),
        duplicidad_validada_en: p.duplicidad_validada_en || null,
        formato_f1_url: p.formato_f1_url || raw.datos_tramite?.formato_f1_url || null,
        fut_designacion_url: p.fut_designacion_url || raw.datos_tramite?.fut_designacion_url || null,
        estado_actual: p.estado_actual || 'VERIFICAR_REQUISITOS',
        activo: p.activo !== false,
        fecha_inicio: p.fecha_inicio_str || p.fecha_inicio || '',
        etapa_actual: Number(raw.expediente_legacy?.etapa_actual || p.etapa_actual || 1)
      },
      datos_tramite: raw.datos_tramite || { tramite_expuesto: false },
      autores: raw.autores || [],
      asesores: raw.asesores || [],
      fases: raw.fases || [],
      documentos_checklist: raw.documentos_checklist || [],
      expediente_legacy: raw.expediente_legacy
    };
  },

  // =========================================================================
  // MESA DE PARTES VIRTUAL INTERNA Y CADENA OFICIAL DE ELECCIÓN DE JURADO
  // =========================================================================
  fetchMesaPartesBandeja: async (params?: {
    estado_std?: string;
    tipo_tramite?: string;
    expediente_id?: string;
  }): Promise<{ ok: boolean; count: number; tramites: TramiteMesaPartesItem[] }> => {
    const qs = new URLSearchParams();
    if (params?.estado_std) qs.set('estado_std', params.estado_std);
    if (params?.tipo_tramite) qs.set('tipo_tramite', params.tipo_tramite);
    if (params?.expediente_id) qs.set('expediente_id', params.expediente_id);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetchJson<{ ok: boolean; count: number; tramites: TramiteMesaPartesItem[] }>(
      `/mesa-partes/bandeja${suffix}`
    );
  },

  ingresarMesaPartes: async (payload: {
    expediente_id: string;
    tipo_tramite: TipoTramiteMesaPartes;
    tipo_persona?: string;
    dni_remitente: string;
    remitente_nombre?: string;
    asunto: string;
    archivos: Array<{
      tipo_documento: string;
      nombre_archivo: string;
      contentBase64?: string;
      archivo_url?: string;
    }>;
  }) => {
    const res = await apiFetchJson<{
      ok: boolean;
      tramite: TramiteMesaPartesItem;
      codigo_std: string;
      cargo_pdf_url: string;
      cargo_filename: string;
      turno_rol: string;
    }>('/mesa-partes/ingresar', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  derivarMesaPartesAUi: async (tramiteId: string, proveido?: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      tramite_id: string;
      codigo_std: string;
      expediente_id: string;
      estado_std: string;
      turno_rol: string;
      fecha_derivacion: string;
    }>(`/mesa-partes/${encodeURIComponent(tramiteId)}/derivar-ui`, {
      method: 'POST',
      body: JSON.stringify({ proveido: proveido || '' })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  observarMesaPartes: async (
    tramiteId: string,
    payload: { motivo_observacion: string; tipos_observados?: string[] }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      tramite_id: string;
      codigo_std: string;
      estado_std: string;
      motivo_observacion: string;
      turno_rol: string;
    }>(`/mesa-partes/${encodeURIComponent(tramiteId)}/observar`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  subsanarMesaPartes: async (
    tramiteId: string,
    payload: {
      archivos: Array<{
        tipo_documento: string;
        nombre_archivo: string;
        contentBase64?: string;
        archivo_url?: string;
      }>;
    }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      tramite_id: string;
      codigo_std: string;
      estado_std: string;
      archivos_json: any[];
      turno_rol: string;
    }>(`/mesa-partes/${encodeURIComponent(tramiteId)}/subsanar`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  elevarJuradoAComite: async (expedienteId: string, proveido?: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      codigo: string;
      estado_eleccion_jurado: EstadoEleccionJurado;
      turno_rol: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/jurado/elevar-comite`, {
      method: 'POST',
      body: JSON.stringify({ proveido: proveido || '' })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  elegirJuradoComite: async (
    expedienteId: string,
    payload: {
      presidente_id: string;
      secretario_id: string;
      vocal_id: string;
      accesitario_1_id?: string;
      accesitario_2_id?: string;
      acta_criterio_comite?: string;
      numero_acta?: string;
    }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      codigo: string;
      estado_eleccion_jurado: EstadoEleccionJurado;
      turno_rol: string;
      jurado: any;
      acta_comite: any;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/jurado/elegir-comite`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  emitirRdJuradoDecanato: async (
    expedienteId: string,
    payload?: { numero_resolucion?: string; firmante?: string }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      codigo: string;
      numero_resolucion: string;
      archivo_pdf_url: string;
      filename: string;
      estado_eleccion_jurado: EstadoEleccionJurado;
      turno_rol: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/jurado/emitir-rd`, {
      method: 'POST',
      body: JSON.stringify(payload || {})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  vincularStdEtapa1: async (
    expedienteId: string,
    payload: { codigo_tramite_std_externo: string; fecha_ingreso_std_externo?: string }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      codigo: string;
      codigo_tramite_std_externo: string;
      fecha_ingreso_std_externo: string;
      estado_std_etapa1: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/etapa1/vincular-std`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  derivarUiEtapa1: async (expedienteId: string, proveido?: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      codigo: string;
      codigo_tramite_std_externo: string;
      estado_std_etapa1: string;
      fecha_derivacion: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/etapa1/derivar-ui`, {
      method: 'POST',
      body: JSON.stringify({ proveido })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  observarStdEtapa1: async (expedienteId: string, motivo: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      estado_std_etapa1: string;
      observacion: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/etapa1/observar-std`, {
      method: 'POST',
      body: JSON.stringify({ motivo })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  verificarDocumentoEtapa1: async (
    expedienteId: string,
    tipoOrId: string,
    estado: 'VERIFICADO' | 'OBSERVADO',
    observacion = ''
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      documento: any;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/etapa1/documentos/${encodeURIComponent(tipoOrId)}/verificar`, {
      method: 'POST',
      body: JSON.stringify({ estado, observacion })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  subirDocumentoFase: async (
    expedienteId: string,
    codigoFase: string,
    params: {
      file: File;
      tipo_documento?: string;
    }
  ) => {
    const formData = new FormData();
    formData.append('file', params.file, params.file.name);
    formData.append('filename', params.file.name);
    if (params.tipo_documento) {
      formData.append('tipoDocumento', params.tipo_documento);
      formData.append('tipo_documento', params.tipo_documento);
    }

    const res = await apiFetchJson<{ ok: boolean; documento: FaseDocumentoItem }>(
      `/expedientes/${encodeURIComponent(expedienteId)}/fases/${encodeURIComponent(codigoFase)}/documentos`,
      {
        method: 'POST',
        body: formData
      }
    );
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  confirmarEnvioAnteproyecto: async (expedienteId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      archivo_bloqueado: boolean;
      fecha_bloqueo: string;
      siguiente_fase: string;
      mensaje: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/anteproyecto/enviar`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  avanzarFase: async (
    expedienteId: string,
    codigoFase: string,
    accion: 'APROBAR' | 'OBSERVAR',
    observacion = ''
  ) => {
    const subPath = accion === 'OBSERVAR' ? 'observar' : 'aprobar';
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      fase_aprobada?: string;
      estado_actual?: string;
      siguiente_fase?: string | null;
      estado_fase?: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/fases/${encodeURIComponent(codigoFase)}/${subPath}`, {
      method: 'POST',
      body: JSON.stringify({ observacion })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  getDocentesDisponibilidad: async () => {
    const res = await apiFetchJson<{
      ok: boolean;
      count: number;
      docentes: Array<{
        id: string;
        usuario_id?: string | null;
        nombre: string;
        especialidad?: string;
        escuela?: string;
        categoria?: string;
        grado_academico?: string;
        orcid?: string;
        codigo_renacyt?: string;
        es_renacyt?: boolean;
        email?: string;
        asesorias_activas: number;
        carga_asesorias: number;
        tope_asesorias: number;
        disponible: boolean;
        disponible_asesoria: boolean;
        motivo_indisponibilidad?: string | null;
      }>;
    }>('/docentes', { method: 'GET' });
    return res.docentes || [];
  },

  asignarAsesorUI: async (expedienteId: string, asesorId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      asesor: {
        id: string;
        catalogo_id: string;
        nombre: string;
        especialidad: string;
        orcid: string;
        asesorias_activas: number;
        tope_asesorias: number;
      };
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/asignar-asesor`, {
      method: 'POST',
      body: JSON.stringify({ asesor_id: asesorId })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  limpiarTodosLosProcesos: async () => {
    const res = await apiFetchJson<{ ok: boolean; message: string }>('/dev/limpiar-procesos', {
      method: 'POST',
      body: JSON.stringify({})
    });
    try {
      localStorage.removeItem('gedipi_sync_outbox');
      localStorage.removeItem('gedipi_active_exp_id');
    } catch {
      // ignore
    }
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  // =========================================================================
  // AUTENTICACIÓN INSTITUCIONAL, ACCESO CON GOOGLE Y SOLICITUDES DE USUARIO
  // =========================================================================
  loginBackend: async (identifier: string, password: string) => {
    const baseUrl = resolveBackendApiUrl();
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.' }));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || 'Usuario o contraseña incorrectos.');
    }
    return data as { ok: true; token: string; user: any };
  },

  loginGoogleBackend: async (credential: string) => {
    const baseUrl = resolveBackendApiUrl();
    const res = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential })
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor.' }));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || 'No se pudo verificar la cuenta de Google.');
    }
    return data as
      | { ok: true; status: 'AUTHENTICATED'; token: string; user: any }
      | {
        ok: true;
        status: 'SOLICITUD_EN_TRAMITE';
        id: string;
        codigo_std: string | null;
        estado_flujo: string;
        motivo_observacion: string | null;
        cargo_pdf_url: string | null;
        nombres_apellidos?: string;
      }
      | {
        ok: true;
        status: 'REQUIERE_SOLICITUD';
        email: string;
        nombre_google: string;
        given_name?: string;
        family_name?: string;
        google_sub: string;
        googlePrefillToken: string;
      };
  },

  recuperarPasswordBackend: async (identifier: string) => {
    const baseUrl = resolveBackendApiUrl();
    const res = await fetch(`${baseUrl}/auth/recuperar-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier })
    });
    const data = await res.json().catch(() => ({ ok: false }));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || 'No se encontró el usuario indicado.');
    }
    return data as { ok: true; mensaje: string };
  },

  solicitarCuentaPublica: async (payload: {
    dni_codigo: string;
    apellido_paterno: string;
    apellido_materno: string;
    nombres: string;
    email_institucional: string;
    celular: string;
    escuela_profesional: string;
    facultad?: string;
    googlePrefillToken?: string;
    sustento_pdf_base64: string;
    sustento_nombre: string;
  }) => {
    const baseUrl = resolveBackendApiUrl();
    const res = await fetch(`${baseUrl}/auth/solicitar-cuenta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({ ok: false }));
    if (!res.ok || !data?.ok) {
      const err: any = new Error(data?.error || 'No se pudo registrar la solicitud de acceso.');
      err.codigo_std = data?.codigo_std;
      err.estado_flujo = data?.estado_flujo;
      throw err;
    }
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return data as {
      ok: true;
      id: string;
      codigo_std: string;
      cargo_pdf_url: string;
      estado_flujo: string;
    };
  },

  consultarEstadoSolicitudPublica: async (params: { dni?: string; email?: string; codigo_std?: string }) => {
    const baseUrl = resolveBackendApiUrl();
    const qs = new URLSearchParams();
    if (params.dni) qs.set('dni', params.dni);
    if (params.email) qs.set('email', params.email);
    if (params.codigo_std) qs.set('codigo_std', params.codigo_std);
    const res = await fetch(`${baseUrl}/auth/estado-solicitud?${qs.toString()}`);
    const data = await res.json().catch(() => ({ ok: false }));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || 'No se pudo consultar el estado de la solicitud.');
    }
    return data as {
      ok: true;
      encontrada: boolean;
      solicitud: {
        id: string;
        codigo_std: string | null;
        dni_codigo: string;
        nombres_apellidos: string;
        email_institucional: string;
        escuela_profesional: string;
        estado: string;
        estado_flujo: string;
        motivo_observacion: string | null;
        cargo_pdf_url: string | null;
        fecha_solicitud: string | null;
      } | null;
    };
  },

  fetchSolicitudesUsuarioRol: async () => {
    return apiFetchJson<{ ok: boolean; solicitudes: import('../types').SolicitudUsuarioApiItem[] }>(
      '/solicitudes-usuario'
    );
  },

  derivarSolicitudUsuarioAUi: async (solicitudId: string, proveido?: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo_std: string;
      estado_flujo: string;
    }>(`/solicitudes-usuario/${encodeURIComponent(solicitudId)}/derivar-ui`, {
      method: 'POST',
      body: JSON.stringify({ proveido: proveido || '' })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  observarSolicitudUsuarioStd: async (solicitudId: string, motivo: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo_std: string | null;
      estado_flujo: string;
      motivo_observacion: string;
    }>(`/solicitudes-usuario/${encodeURIComponent(solicitudId)}/observar`, {
      method: 'POST',
      body: JSON.stringify({ motivo })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  aprobarYCrearUsuarioUi: async (solicitudId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo_std: string | null;
      usuario_creado_id: string;
      credenciales: {
        usuario_id: string;
        username: string;
        nombres_apellidos: string;
        email: string;
        password_temporal: string;
        google_vinculado: boolean;
        debe_cambiar_password: boolean;
      };
      email_enviado: boolean;
      email_detalle: string;
    }>(`/solicitudes-usuario/${encodeURIComponent(solicitudId)}/aprobar-y-crear`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  rechazarSolicitudUsuarioUi: async (solicitudId: string, motivo: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo_std: string | null;
      estado_flujo: string;
      motivo_observacion: string;
    }>(`/solicitudes-usuario/${encodeURIComponent(solicitudId)}/rechazar`, {
      method: 'POST',
      body: JSON.stringify({ motivo })
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  subirFormato01FirmadoAsesor: async (expedienteId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('filename', file.name);
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      archivo_url: string;
      nombre_archivo: string;
      hash_sha256: string;
      formato01_firma_asesor_pendiente: boolean;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/formato-01/subir-firmado-asesor`, {
      method: 'POST',
      body: formData
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  recordarObservacionMesaPartes: async (tramiteId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      tramite_id: string;
      codigo_std: string;
      mensaje: string;
    }>(`/mesa-partes/${encodeURIComponent(tramiteId)}/recordar-observacion`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  recordarObservacionSolicitudUsuario: async (solicitudId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      codigo_std: string;
      email: string;
      mensaje: string;
    }>(`/solicitudes-usuario/${encodeURIComponent(solicitudId)}/recordar-observacion`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  subirDocumentoUiPdf: async (
    expedienteId: string,
    tipoDocumento: 'INFORME_TECNICO_ASESOR' | 'CONSTANCIA_NO_DUPLICIDAD' | 'INFORME_SUSTENTACION',
    file: File
  ) => {
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('filename', file.name);
    formData.append('tipoDocumento', tipoDocumento);
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      tipo_documento: string;
      archivo_url: string;
      nombre_archivo: string;
      hash_sha256: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/documentos-ui/subir`, {
      method: 'POST',
      body: formData
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  subirResolucionDecanalPdf: async (params: {
    expedienteId?: string;
    pasoId: string;
    numeroResolucion: string;
    codigoStd?: string;
    firmante?: string;
    file: File;
  }) => {
    const formData = new FormData();
    formData.append('file', params.file, params.file.name);
    formData.append('filename', params.file.name);
    if (params.expedienteId) formData.append('expedienteId', params.expedienteId);
    formData.append('pasoId', params.pasoId);
    formData.append('numeroResolucion', params.numeroResolucion);
    if (params.codigoStd) formData.append('codigoStd', params.codigoStd);
    if (params.firmante) formData.append('firmante', params.firmante);
    const res = await apiFetchJson<{
      ok: boolean;
      id: string;
      filename: string;
      originalName: string;
      hashSha256: string;
      url: string;
    }>('/resoluciones/subir-firmada', {
      method: 'POST',
      body: formData
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  habilitarAnteproyecto: async (expedienteId: string) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expediente_id: string;
      etapa_actual: number;
      fase_habilitada: string;
    }>(`/expedientes/${encodeURIComponent(expedienteId)}/habilitar-anteproyecto`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  fetchAdminUsuarios: () =>
    apiFetchJson<{ ok: boolean; count: number; usuarios: any[] }>('/admin/usuarios'),

  crearAdminUsuario: async (payload: {
    nombre: string;
    dni?: string;
    email: string;
    password: string;
    rol: string;
    facultad?: string;
    escuela_profesional?: string;
    categoria?: string;
    especialidad?: string;
  }) => {
    const res = await apiFetchJson<{ ok: boolean; usuario: any }>('/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  actualizarEstadoUsuario: async (userId: string, activo: boolean) => {
    const res = await apiFetchJson<{ ok: boolean; id: string; activo: boolean; estado_gedipi: string }>(
      `/admin/usuarios/${encodeURIComponent(userId)}/estado`,
      {
        method: 'PATCH',
        body: JSON.stringify({ activo })
      }
    );
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  },

  resetearPasswordUsuario: async (userId: string, password: string) => {
    const res = await apiFetchJson<{ ok: boolean; id: string; email: string }>(
      `/admin/usuarios/${encodeURIComponent(userId)}/reset-password`,
      {
        method: 'POST',
        body: JSON.stringify({ password })
      }
    );
    return res;
  },

  programarSustentacionYElevarDecanato: async (
    expedienteId: string,
    payload: {
      fecha: string;
      hora: string;
      lugar: string;
      modalidad: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
      numero_informe?: string;
    }
  ) => {
    const res = await apiFetchJson<{
      ok: boolean;
      expedienteId: string;
      numeroInforme: string;
      informeUrl: string;
      fecha_defensa: string;
      hora_defensa: string;
      lugar_defensa: string;
      modalidad_defensa: string;
    }>(`/sustentaciones/${encodeURIComponent(expedienteId)}/programar-y-elevar`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await dbService.syncFromPostgres().catch(() => { });
    notifyProyectosUpdated();
    return res;
  }
};
