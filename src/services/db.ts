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
  TipoDocumentoOficial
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
  DECANATO_RESOLUCIONES_FIRMADAS: 'undc_decanato_resoluciones_firmadas_v1'
};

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
  pinUtilizado: string; // "undc2026"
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

class DBService {
  private listeners: (() => void)[] = [];

  constructor() {
    this.initDatabase();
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
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) {
      // Default initial role: Tesista
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(INITIAL_USERS[0]));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.EXPEDIENTES)) {
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(INITIAL_EXPEDIENTES));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.JURADOS)) {
      localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(INITIAL_JURADOS));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.INFORMES)) {
      localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(INITIAL_INFORMES_PARCIALES));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SUSTENTACIONES)) {
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(INITIAL_SUSTENTACIONES));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.NOTIFICACIONES)) {
      localStorage.setItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(INITIAL_STD_NOTIFICACIONES));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.FERIAS)) {
      localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(INITIAL_FERIAS_FINFO));
    }
    if (forceReset || !localStorage.getItem(STORAGE_KEYS.SOLICITUDES_USUARIO)) {
      localStorage.setItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(INITIAL_SOLICITUDES_USUARIO));
    }
    if (forceReset) {
      localStorage.removeItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS);
    }
    this.notify();
  }

  // --- Resoluciones Decanales Firmadas (Decanato) ---
  public getResolucionesFirmadasDecanato(): Record<string, ResolucionFirmadaRegistro> {
    const raw = localStorage.getItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS);
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  public guardarResolucionFirmadaDecanato(registro: ResolucionFirmadaRegistro) {
    const actuales = this.getResolucionesFirmadasDecanato();
    actuales[registro.stepId] = registro;
    localStorage.setItem(STORAGE_KEYS.DECANATO_RESOLUCIONES_FIRMADAS, JSON.stringify(actuales));
    this.notify();
  }

  public getContadorTotalDocumentos(): number {
    const firmadas = Object.keys(this.getResolucionesFirmadasDecanato()).length;
    return 18 + firmadas;
  }

  // --- Users & Current Auth ---
  public getUsers(): Usuario[] {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    return raw ? JSON.parse(raw) : INITIAL_USERS;
  }

  public getCurrentUser(): Usuario {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) {
      return INITIAL_USERS[0];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return INITIAL_USERS[0];
    }
  }

  public setCurrentUser(user: Usuario) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    this.notify();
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
    const raw = localStorage.getItem(STORAGE_KEYS.EXPEDIENTES);
    return raw ? JSON.parse(raw) : INITIAL_EXPEDIENTES;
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
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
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
  }): ExpedienteTitulacion {
    const list = this.getExpedientes();
    const newId = `exp-undc-2026-${String(list.length + 1).padStart(3, '0')}`;
    const newStd = `STD-2026-${String(450 + list.length).padStart(5, '0')}`;
    const newTesistaId = `user-tesista-${Date.now()}`;

    const newExp: ExpedienteTitulacion = {
      id: newId,
      codigo_std: newStd,
      tesista_id: newTesistaId,
      tesista_nombre: params.tesista_nombre,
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
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
    localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(informesList));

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
    localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));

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
      localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(jurados));
    }

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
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
    const raw = localStorage.getItem(STORAGE_KEYS.JURADOS);
    return raw ? JSON.parse(raw) : INITIAL_JURADOS;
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
    localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(list));
    this.notify();
  }

  // --- Informes Parciales ---
  public getInformes(): InformeParcial[] {
    const raw = localStorage.getItem(STORAGE_KEYS.INFORMES);
    return raw ? JSON.parse(raw) : INITIAL_INFORMES_PARCIALES;
  }

  public getInformesByExpediente(expedienteId: string): InformeParcial[] {
    const list = this.getInformes();
    const existing = list.filter(i => i.expediente_id === expedienteId);
    if (existing.length > 0) {
      return existing.sort((a, b) => a.numero_informe - b.numero_informe);
    }

    // Auto-inicializar los 3 informes secuenciales si no existen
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
    localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(list));
    this.notify();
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
    localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(list));
    this.notify();
  }

  // --- Sustentaciones & Cierre ---
  public getSustentaciones(): SustentacionesYCierre[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SUSTENTACIONES);
    return raw ? JSON.parse(raw) : INITIAL_SUSTENTACIONES;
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
    localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(list));
    this.notify();
  }

  // --- Notificaciones & STD ---
  public getNotificaciones(): TramiteSTDNotificacion[] {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTIFICACIONES);
    const list: TramiteSTDNotificacion[] = raw ? JSON.parse(raw) : INITIAL_STD_NOTIFICACIONES;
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
      localStorage.setItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(list));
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
    localStorage.setItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(list));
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
    localStorage.setItem(STORAGE_KEYS.NOTIFICACIONES, JSON.stringify(list));
    this.notify();
  }

  // --- Ferias FINFO ---
  public getFeriasFinfo(): FeriaFinfoLogistica[] {
    const raw = localStorage.getItem(STORAGE_KEYS.FERIAS);
    return raw ? JSON.parse(raw) : INITIAL_FERIAS_FINFO;
  }

  public updateFeriaFinfo(feria: FeriaFinfoLogistica) {
    const list = this.getFeriasFinfo();
    const index = list.findIndex(f => f.id === feria.id);
    if (index >= 0) {
      list[index] = feria;
    } else {
      list.push(feria);
    }
    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.1.1 - Elaborar Plan de Trabajo FINFO (Unidad de Investigación)
   */
  public elaborarPlanTrabajoFinfo(feriaId: string, plan: PlanTrabajoFinfoData) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;

    feria.plan_trabajo_detalle = plan;
    feria.nombre_feria = plan.nombre_feria;
    feria.sede = plan.sede;
    feria.ano = plan.ano;
    feria.plan_trabajo_estado = 'APROBADO_UNIDAD';
    feria.actividad_actual_finfo = 1;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.1.2 - Derivar Expediente FINFO a Decanato vía STD (Unidad de Investigación)
   */
  public derivarPlanFinfoADecanato(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;

    feria.plan_trabajo_estado = 'EN_REVISION';
    feria.actividad_actual_finfo = 2;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.certificacion_opp_data = cert;
    feria.presupuesto_ceplan_opp = {
      monto: cert.monto_aprobado,
      estado: 'APROBADO',
      codigo_poi: cert.codigo_poi,
      observacion_opp: cert.observaciones
    };
    feria.actividad_actual_finfo = 3;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.resolucion_decanato = resolucion.numero_resolucion;
    feria.resolucion_finfo_data = resolucion;
    feria.plan_trabajo_estado = 'APROBADO_DECANATO';
    feria.actividad_actual_finfo = 4;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.1.5 - Notificar Resolución a la Unidad y a Logística DGA (Decanato / STD)
   */
  public notificarResolucionFinfoDGA(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;

    feria.actividad_actual_finfo = 5;
    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.tdr_detalle_data = tdr;
    feria.requerimiento_tdr_poi = {
      codigo_tdr: tdr.codigo_tdr,
      meta_poi: tdr.meta_poi,
      items_requeridos: tdr.items.map(i => `${i.item} (${i.cantidad} ${i.unidad_medida})`),
      estado: 'ELABORADO'
    };
    feria.actividad_actual_finfo = 6;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));
    this.notify();
  }

  /**
   * Actividad 2.2.7 - Remitir Requerimiento a Abastecimiento / DGA (Unidad de Investigación)
   */
  public remitirTdrFinfoADGA(feriaId: string) {
    const list = this.getFeriasFinfo();
    const feria = list.find(f => f.id === feriaId) || list[0];
    if (!feria) return;

    feria.requerimiento_tdr_poi.estado = 'VALIDADO_DGA';
    feria.actividad_actual_finfo = 7;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.orden_servicio_data = orden;
    feria.orden_compra_servicio = {
      numero_orden: orden.numero_orden,
      tipo: orden.tipo,
      proveedor: orden.proveedor_razon_social,
      monto: orden.monto_total,
      estado: 'EMITIDA'
    };
    feria.actividad_actual_finfo = 8;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.conformidad_ui_data = conformidad;
    feria.conformidad_unidad = {
      emitida: true,
      fecha: conformidad.fecha_emision,
      informe_url: `/docs/finfo/${conformidad.numero_informe}.pdf`
    };
    feria.orden_compra_servicio.estado = 'ATENDIDA';
    feria.estado_pago_siaf = 'DEVENGADO';
    feria.actividad_actual_finfo = 9;

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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

    feria.estado_pago_siaf = fase === 'COMPROMISO' ? 'REGISTRO_FASE_COMPROMISO' : fase;
    feria.actividad_actual_finfo = 10;

    if (siafData && feria.siaf_expediente_data) {
      feria.siaf_expediente_data = {
        ...feria.siaf_expediente_data,
        ...siafData,
        fase_actual: fase
      };
    }

    localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(list));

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
    const raw = localStorage.getItem(STORAGE_KEYS.SOLICITUDES_USUARIO);
    return raw ? JSON.parse(raw) : INITIAL_SOLICITUDES_USUARIO;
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
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));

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
    localStorage.setItem(STORAGE_KEYS.SOLICITUDES_USUARIO, JSON.stringify(list));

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
        cargo_especifico: 'Tesista Acreditado'
      };
      users.push(existingUser);
    } else {
      existingUser.estado_gedipi = 'ACTIVO';
    }
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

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

  // --- Motor de Duplicidad BOT GEDIPI (Actividad 3) ---
  public verificarDuplicidadTitulo(titulo: string): {
    similitud: number;
    tesisCoincidente?: TesisRepositorioReferencia;
    palabrasCoincidentes: string[];
    esDuplicado: boolean;
    mensaje: string;
  } {
    if (!titulo || titulo.trim().length < 8) {
      return {
        similitud: 0,
        palabrasCoincidentes: [],
        esDuplicado: false,
        mensaje: 'Ingrese un título de investigación con al menos dos variables de estudio.'
      };
    }

    const stopwords = new Set([
      'de', 'la', 'el', 'en', 'y', 'a', 'un', 'una', 'para', 'los', 'las', 'del',
      'por', 'con', 'su', 'al', 'se', 'o', 'como', 'e', 'sobre', 'mediante', 'en',
      'sus', 'entre', 'que', 'diseño', 'desarrollo', 'implementacion', 'propuesta'
    ]);

    const normalize = (text: string) =>
      text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 2 && !stopwords.has(w));

    const inputWords = new Set(normalize(titulo));
    if (inputWords.size === 0) {
      return { similitud: 0, palabrasCoincidentes: [], esDuplicado: false, mensaje: 'Título válido.' };
    }

    let maxSimilarity = 0;
    let bestMatch: TesisRepositorioReferencia | undefined = undefined;
    let bestMatchingWords: string[] = [];

    for (const tesis of TESIS_REPOSITORIO_UNDC) {
      const targetWords = new Set(normalize(tesis.titulo));
      const intersection = [...inputWords].filter(w => targetWords.has(w));
      const union = new Set([...inputWords, ...targetWords]);
      const jaccard = union.size > 0 ? (intersection.length / union.size) : 0;
      
      // Multiplier if key keywords match heavily
      const keywordOverlap = tesis.keywords.filter(k => inputWords.has(normalize(k)[0] || ''));
      const boostedScore = Math.min(100, Math.round((jaccard * 0.7 + (keywordOverlap.length / tesis.keywords.length) * 0.3) * 100));

      if (boostedScore > maxSimilarity) {
        maxSimilarity = boostedScore;
        bestMatch = tesis;
        bestMatchingWords = intersection;
      }
    }

    // Thresholds: >= 50% is duplicate / high alert
    const esDuplicado = maxSimilarity >= 50;

    return {
      similitud: maxSimilarity,
      tesisCoincidente: bestMatch,
      palabrasCoincidentes: bestMatchingWords,
      esDuplicado,
      mensaje: esDuplicado
        ? `ALERTA DE DUPLICIDAD DETECTADA (${maxSimilarity}%): El título propuesto presenta alta coincidencia con la tesis "${bestMatch?.titulo}" del repositorio institucional UNDC (Autor: ${bestMatch?.autor}, ${bestMatch?.ano}). Debe reformular el título y alcance.`
        : maxSimilarity > 20
        ? `SIMILITUD MODERADA (${maxSimilarity}%): Se detectaron coincidencias temáticas aceptables. Se recomienda validar con el Asesor.`
        : 'BOT GEDIPI: Sin duplicidad detectada (<15%). Título original y apto para registro.'
    };
  }

  // --- Transiciones y Flujo Etapa 1 (Actividades 2 a 8) ---
  public actualizarSubactividadEtapa1(expedienteId: string, subactividad: SubactividadEtapa1, comentarios?: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      exp.subactividad_etapa1 = subactividad;
      if (comentarios) exp.comentarios_recientes = comentarios;
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
      this.notify();
    }
  }

  public derivarExpedienteSTD(expedienteId: string, origenRol: RolUsuario, destinoRol: RolUsuario, mensaje: string) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (exp) {
      exp.subactividad_etapa1 = 'DERIVADO_UNIDAD';
      exp.comentarios_recientes = `Derivado por Mesa de Partes (STD) a la Unidad de Investigación. Proveído: ${mensaje}`;
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      exp.informe_tecnico_data = informe;
      exp.subactividad_etapa1 = 'INFORME_TECNICO_EMITIDO';
      exp.comentarios_recientes = `Informe Técnico N° ${informe.numero_informe} emitido con pronunciamiento ${informe.pronunciamiento}. Elevado a Decanato para emisión de Resolución.`;
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      exp.resolucion_asesor_data = resolucion;
      exp.subactividad_etapa1 = 'RESOLUCION_EMITIDA';
      exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida y firmada digitalmente por el Decano.`;
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      exp.subactividad_etapa1 = 'NOTIFICADO_ETAPA2';
      exp.etapa_actual = 2; // Transición reglamentaria a Etapa 2
      exp.comentarios_recientes = 'Resolución de Asesor notificada con éxito. El expediente pasa a Etapa 2: Proyecto y Jurado.';
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
   * Actividad 2.1 (Tesista) - Subir archivo PDF del Proyecto con V°B° del Asesor
   */
  public subirProyectoTesista(
    expedienteId: string,
    archivoNombre: string,
    tamanoMb: number = 3.4
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    exp.proyecto_url = `/docs/proyectos/${archivoNombre}`;
    exp.subactividad_etapa2 = 'SUBIDA_PROYECTO';
    exp.comentarios_recientes = `Archivo PDF del proyecto registrado (${archivoNombre}, ${tamanoMb}MB). Pendiente de V°B° de asesor o solicitud de jurado en STD.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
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

    exp.subactividad_etapa2 = 'DERIVACION_COMITE';
    exp.comentarios_recientes = `Solicitud de Jurado registrada formalmente en Mesa de Partes (STD-${exp.codigo_std}). En espera de proveído y derivación a la Unidad de Investigación.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.subactividad_etapa2 = 'SESION_COMITE_TERNA';
    exp.comentarios_recientes = `Derivado por la Unidad de Investigación al Comité de Investigación mediante Proveído STD: "${proveido}".`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
   * (Valida incompatibilidades reglamentarias: Asesor/Coasesor no pueden ser jurados)
   */
  public proponerTernaComite(
    expedienteId: string,
    actaData: ActaComiteData
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    // Validación estricta de incompatibilidad:
    const idsSeleccionados = [
      actaData.presidente.id,
      actaData.secretario.id,
      actaData.vocal.id,
      actaData.accesitario?.id
    ].filter(Boolean);

    if (idsSeleccionados.includes(exp.asesor_id) || (exp.coasesor_id && idsSeleccionados.includes(exp.coasesor_id))) {
      throw new Error(`Incompatibilidad detectada: El Asesor o Coasesor del proyecto no puede formar parte del Jurado Evaluador (Art. 42 Reglamento de Grados y Títulos UNDC).`);
    }

    exp.acta_comite_data = actaData;
    exp.subactividad_etapa2 = 'RESOLUCION_DECANATO_JURADOS';
    exp.comentarios_recientes = `Acta de Sesión N° ${actaData.numero_acta} aprobada. Terna propuesta: Pres. ${actaData.presidente.nombre}, Sec. ${actaData.secretario.nombre}, Voc. ${actaData.vocal.nombre}. Elevado a Decanato para emisión de Resolución.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.resolucion_jurados_data = resolucion;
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

    localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    }

    // Verificar si todos o alguno han emitido dictamen
    const dicts = exp.dictamenes_detallados;
    const todosEmitieron =
      dicts.presidente?.sentido !== 'PENDIENTE' &&
      dicts.secretario?.sentido !== 'PENDIENTE' &&
      dicts.vocal?.sentido !== 'PENDIENTE';

    const hayObservaciones = [dicts.presidente?.sentido, dicts.secretario?.sentido, dicts.vocal?.sentido].includes('OBSERVADO');
    const todosAprobados =
      dicts.presidente?.sentido === 'APROBADO' &&
      dicts.secretario?.sentido === 'APROBADO' &&
      dicts.vocal?.sentido === 'APROBADO';

    if (hayObservaciones) {
      exp.subactividad_etapa3 = 'OBSERVACIONES_SUBSANACION';
      exp.comentarios_recientes = `Dictamen emitido por ${cargo}: OBSERVADO. El tesista debe presentar la Matriz de Absolución y Proyecto Subsanado en 15 días hábiles.`;
    } else if (todosAprobados) {
      exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';
      exp.comentarios_recientes = `Los 3 miembros del Jurado han emitido Dictamen APROBADO por unanimidad. Expediente apto para emisión de Resolución Decanal de Aprobación de Proyecto.`;
    } else {
      exp.subactividad_etapa3 = 'DICTAMEN_INDIVIDUAL';
      exp.comentarios_recientes = `Dictamen individual emitido por ${cargo} (${juradoNombre}): ${sentido}. En espera de los restantes evaluadores.`;
    }

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Notificación en STD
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
      localStorage.setItem(STORAGE_KEYS.JURADOS, JSON.stringify(juradosList));
    }

    exp.subactividad_etapa3 = 'RESOLUCION_APROBACION_PROYECTO';

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.resolucion_aprobacion_proyecto_data = resolucion;
    exp.subactividad_etapa3 = 'PASE_ETAPA4';
    exp.comentarios_recientes = `Resolución de Decanato ${resolucion.numero_resolucion} emitida: APROBACIÓN OFICIAL DE PROYECTO DE TESIS. Expediente remitido a la Unidad para apertura de periodo de ejecución de 90 días.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(informesList));
    }

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
      avancePorcentaje: number;
      descripcionActividades: string;
    }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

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

    target.archivo_url = `/docs/informes/${payload.archivoNombre}`;
    target.nombre_archivo = payload.archivoNombre;
    target.avance_porcentaje = payload.avancePorcentaje;
    target.descripcion_actividades = payload.descripcionActividades;
    target.fecha_subida = new Date().toISOString();
    target.estado_envio = 'ENVIADO_REVISION';
    target.conformidad_asesor = 'PENDIENTE';

    this.updateInformeParcial(target);

    exp.comentarios_recientes = `Informe Parcial N° ${numeroInforme} (${target.plazo_dias} días) enviado por el tesista para revisión y conformidad del Asesor ${exp.asesor_nombre}.`;
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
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
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.etapa_actual = 5;
    exp.comentarios_recientes = 'Etapa 4 completada al 100%. Expediente avanzó a la Etapa 5: Informe Final y Programación de Sustentación.';
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
    payload: { archivoNombre: string; paginas: number }
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

    exp.informe_final_url = `/docs/informe_final/${payload.archivoNombre}`;
    exp.subactividad_etapa5 = 'DICTAMEN_APTITUD_JURADO';
    exp.comentarios_recientes = `Informe Final de Tesis registrado (${payload.archivoNombre}, ${payload.paginas} págs). Enviado a la comisión de jurados para emisión de Dictamen de Aptitud.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));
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

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.aptitud_jurado = 'APTO';
      sust.observaciones_aptitud = [];
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }

    exp.informe_final_url = `/docs/informe_final/${archivoNombre}`;
    exp.subactividad_etapa5 = 'VALIDACION_TASAS_STD';
    exp.comentarios_recientes = `Subsanación de Informe Final registrada por el tesista ("${descargo}"). Conformidad final otorgada por los evaluadores. Habilitado el pago de tasas.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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
  ) {
    const list = this.getExpedientes();
    const exp = list.find(e => e.id === expedienteId);
    if (!exp) return;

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
      numero_operacion: payload.numeroOperacion,
      monto: payload.monto,
      fecha_pago: payload.fechaPago,
      archivo_voucher: payload.archivoVoucher,
      validado_por: 'Mesa de Partes STD / Especialista en Recaudación UNDC'
    };

    exp.subactividad_etapa5 = 'RESOLUCION_PROGRAMACION_SUSTENTACION';
    exp.comentarios_recientes = `Comprobante de pago validado (Op. N° ${payload.numeroOperacion}, S/. ${payload.monto}). Expediente elevado al Decanato para emisión de Resolución de Sustentación.`;

    localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.resolucion_sustentacion = resolucion.numero_resolucion;
      sust.resolucion_sustentacion_data = resolucion;
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    }

    exp.resolucion_sustentacion_data = resolucion;
    exp.subactividad_etapa5 = 'NOTIFICACION_PROTOCOLAR_ETAPA6';
    exp.comentarios_recientes = `Resolución Decanal ${resolucion.numero_resolucion} emitida y firmada digitalmente, autorizando el solemne acto de sustentación pública.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.etapa_actual = 6; // Transición reglamentaria a Etapa 6
    exp.subactividad_etapa5 = 'NOTIFICACION_PROTOCOLAR_ETAPA6';
    exp.subactividad_etapa6 = 'ACTO_SUSTENTACION_CALIFICACION';
    exp.comentarios_recientes = `Cédulas de citación protocolar notificadas. El expediente avanzó a la Etapa 6: Sustentación y Observaciones. Mesa de jurados convocada.`;

    const sust = this.getSustentacionByExpediente(expedienteId);
    const fechaDefensa = sust?.fecha_defensa || '28 de Noviembre de 2026';
    const horaDefensa = sust?.hora_defensa || '10:00 AM';
    const lugarDefensa = sust?.lugar_defensa || 'Auditorio de la Facultad de Ingeniería';

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    const sustList = this.getSustentaciones();
    const sust = sustList.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.hoja_conformidad_firmada = true;
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustList));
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

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.etapa_actual = 7;
    exp.subactividad_etapa7 = 'SOLICITUD_INCLUSION_REPOSITORIO';
    exp.comentarios_recientes = 'Etapa 6 concluida con éxito. Expediente habilitado para que el tesista solicite inclusión en Repositorio Institucional.';

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.subactividad_etapa7 = 'DERIVADO_BIBLIOTECA';
    exp.solicitud_repositorio_data = data;
    exp.comentarios_recientes = `Solicitud de Inclusión en Repositorio enviada vía ${data.canal}. Metadatos y autorización Open Access registrados. Notificado a la Unidad de Investigación.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.subactividad_etapa7 = 'DERIVADO_BIBLIOTECA';
    exp.comentarios_recientes = 'Expediente derivado formalmente a la Dirección de Biblioteca Central mediante Oficio STD para catalogación y asignación de identificadores.';

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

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

    exp.subactividad_etapa7 = 'CONSTANCIA_REPOSITORIO_EMITIDA';
    exp.constancia_repositorio_data = constancia;
    exp.comentarios_recientes = `Tesis publicada con éxito en el Repositorio Institucional UNDC (${constancia.handle_id} / ${constancia.doi}). Constancia oficial ${constancia.numero_constancia} emitida por Biblioteca Central.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Actualizar sustentaciones
    const sustentaciones = this.getSustentaciones();
    const sust = sustentaciones.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.constancia_repositorio_url = constancia.url_repositorio;
      sust.constancia_repositorio_data = constancia;
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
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

    exp.subactividad_etapa7 = 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';
    exp.estado_expediente = 'CONCLUIDO';
    exp.constancia_entrega_final_data = constanciaEntrega;
    exp.comentarios_recientes = `¡PROCESO 1: GESTIÓN DE TITULACIÓN CONCLUIDO AL 100%! Constancia de Entrega de Informe Final ${constanciaEntrega.numero_constancia} emitida por la Unidad de Investigación. Expediente derivado a Decanato para expedición de Diploma.`;

    localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(list));

    // Actualizar sustentaciones
    const sustentaciones = this.getSustentaciones();
    const sust = sustentaciones.find(s => s.expediente_id === expedienteId);
    if (sust) {
      sust.constancia_entrega_final_url = `/docs/constancias/${constanciaEntrega.numero_constancia}.pdf`;
      sust.constancia_entrega_final_data = constanciaEntrega;
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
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
      localStorage.setItem(STORAGE_KEYS.EXPEDIENTES, JSON.stringify(expedientes));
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
      localStorage.setItem(STORAGE_KEYS.SUSTENTACIONES, JSON.stringify(sustentaciones));
    }

    // 3. Completar Informes Parciales (1, 2 y 3)
    const informes = this.getInformes();
    informes.forEach(inf => {
      if (inf.expediente_id === exp?.id) {
        inf.conformidad_asesor = 'APROBADO';
        inf.fecha_aprobacion = '2026-10-18';
      }
    });
    localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(informes));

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
      localStorage.setItem(STORAGE_KEYS.FERIAS, JSON.stringify(ferias));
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

  /**
   * Simulador E2E - Reiniciar la base de datos a su estado original de fábrica
   */
  public reiniciarDatosPrueba() {
    this.initDatabase(true);
    this.notify();
  }
}

export const dbService = new DBService();

