import {
  ModalidadTitulacionUNDC,
  NivelAcademicoUNDC,
  RadarPertinenciaItem,
  ProyectoInvestigacionDocente,
  TramiteEspecialUNDC,
  ExcedenciaSimilitudRegistro
} from '../types';

export interface ProgramaAcademicoUNDC {
  id: string;
  nombre: string;
  nivel: NivelAcademicoUNDC;
  facultad: string;
  codigo: string;
}

// 6 Escuelas Profesionales UNDC + Programas de Posgrado y Segunda Especialidad
export const ESCUELAS_Y_PROGRAMAS_UNDC: ProgramaAcademicoUNDC[] = [
  // Pregrado (6 Escuelas Profesionales)
  {
    id: 'ep-admin',
    codigo: 'EP-ADM',
    nombre: 'Administración',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Ciencias Empresariales'
  },
  {
    id: 'ep-cont',
    codigo: 'EP-CON',
    nombre: 'Contabilidad',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Ciencias Empresariales'
  },
  {
    id: 'ep-turismo',
    codigo: 'EP-ATH',
    nombre: 'Administración de Turismo y Hotelería',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Ciencias Empresariales'
  },
  {
    id: 'ep-sistemas',
    codigo: 'EP-ISI',
    nombre: 'Ingeniería de Sistemas',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Ingeniería'
  },
  {
    id: 'ep-agronomia',
    codigo: 'EP-AGR',
    nombre: 'Agronomía',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Ciencias Agrarias'
  },
  {
    id: 'ep-derecho',
    codigo: 'EP-DER',
    nombre: 'Derecho',
    nivel: 'PREGRADO',
    facultad: 'Facultad de Derecho y Ciencia Política'
  },
  // Posgrado y Segunda Especialidad
  {
    id: 'pg-mgp',
    codigo: 'PG-MGP',
    nombre: 'Maestría en Gestión Pública',
    nivel: 'POSGRADO',
    facultad: 'Escuela de Posgrado UNDC'
  },
  {
    id: 'pg-mdsi',
    codigo: 'PG-MDSI',
    nombre: 'Maestría en Docencia Superior e Investigación',
    nivel: 'POSGRADO',
    facultad: 'Escuela de Posgrado UNDC'
  },
  {
    id: 'pg-da',
    codigo: 'PG-DA',
    nombre: 'Doctorado en Administración',
    nivel: 'POSGRADO',
    facultad: 'Escuela de Posgrado UNDC'
  },
  {
    id: 'se-01',
    codigo: 'SE-ESP',
    nombre: 'Segunda Especialidad Profesional',
    nivel: 'SEGUNDA_ESPECIALIDAD',
    facultad: 'Unidad de Segunda Especialidad UNDC'
  }
];

export interface ReglaModalidadUNDC {
  modalidad: ModalidadTitulacionUNDC;
  nivelPermitido: NivelAcademicoUNDC[];
  maxAutores: number;
  umbralSimilitudMaximo: number; // %
  juradosTitulares: number;
  juradosAccesitarios: number;
  anexosReferencia: string;
  requisitosEspeciales: string;
}

export const CATALOGO_MODALIDADES_RCU068: ReglaModalidadUNDC[] = [
  {
    modalidad: 'Trabajo de Investigación (Bachiller)',
    nivelPermitido: ['PREGRADO'],
    maxAutores: 2,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 2,
    anexosReferencia: 'Anexos 1 y 2 (RCU N° 068-2026)',
    requisitosEspeciales: 'Conducente al Grado Académico de Bachiller.'
  },
  {
    modalidad: 'Tesis de Pregrado',
    nivelPermitido: ['PREGRADO', 'SEGUNDA_ESPECIALIDAD'],
    maxAutores: 2,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 2,
    anexosReferencia: 'Anexos 3 al 6 (RCU N° 068-2026)',
    requisitosEspeciales: '1 o máximo 2 autores; vigencia de proyecto de 2 años + 1 año de prórroga (Art. 26).'
  },
  {
    modalidad: 'Tesis de Posgrado',
    nivelPermitido: ['POSGRADO'],
    maxAutores: 1,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 5,
    juradosAccesitarios: 2,
    anexosReferencia: 'Anexos de Maestría/Doctorado UNDC',
    requisitosEspeciales: 'Jurado conformado obligatoriamente por 5 titulares + 2 accesitarios.'
  },
  {
    modalidad: 'Trabajo de Suficiencia Profesional (TSP)',
    nivelPermitido: ['PREGRADO'],
    maxAutores: 1,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 2,
    anexosReferencia: 'Anexos 7 y 8 (RCU N° 068-2026)',
    requisitosEspeciales: 'Individual; >= 3 años de experiencia post-bachiller; informe >= 50 páginas; plazo 3 meses (+2 prórroga); similitud <= 20% (Art. 13° RCO N° 503-2025).'
  },
  {
    modalidad: 'Semillero de Investigación',
    nivelPermitido: ['PREGRADO'],
    maxAutores: 2,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 2,
    anexosReferencia: 'Directiva de Semilleros UNDC',
    requisitosEspeciales: 'Vinculado a grupo de investigación institucional reconocido.'
  },
  {
    modalidad: 'Patente / Modelo de Utilidad (INDECOPI)',
    nivelPermitido: ['PREGRADO', 'POSGRADO'],
    maxAutores: 2,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 1,
    anexosReferencia: 'Certificado de Invención / Modelo de Utilidad INDECOPI',
    requisitosEspeciales: 'Registro concedido o en fase de examen de fondo en INDECOPI.'
  },
  {
    modalidad: 'Publicación de Libro (INDECOPI/BNP)',
    nivelPermitido: ['PREGRADO', 'POSGRADO'],
    maxAutores: 2,
    umbralSimilitudMaximo: 20,
    juradosTitulares: 3,
    juradosAccesitarios: 1,
    anexosReferencia: 'Depósito Legal BNP / ISBN / INDECOPI',
    requisitosEspeciales: 'Libro académico con arbitraje de pares externos y Depósito Legal.'
  },
  {
    modalidad: 'Artículo en Revista Indexada (Scopus/WoS)',
    nivelPermitido: ['PREGRADO', 'POSGRADO'],
    maxAutores: 2,
    umbralSimilitudMaximo: 15,
    juradosTitulares: 3,
    juradosAccesitarios: 1,
    anexosReferencia: 'Carta de Aceptación / DOI Scopus o Web of Science',
    requisitosEspeciales: 'Umbral estricto de similitud <= 15% según RCO N° 503-2025.'
  }
];

export interface ManualOficialGEDIPI {
  codigo: string;
  rol: string;
  titulo: string;
  descripcion: string;
  capitulosClave: string[];
  archivoNombre: string;
}

export const MANUALES_OFICIALES_GEDIPI: ManualOficialGEDIPI[] = [
  {
    codigo: '001',
    rol: 'Estudiante / Tesista',
    titulo: 'Manual 001 — Estudiante / Egresado INGENIA UNDC',
    descripcion: 'Solicitudes de usuario, Radar de Pertinencia, Formato A1, avances trimestrales y publicación en Repositorio ALICIA.',
    capitulosClave: ['Registro y primer cambio de clave', 'Etapa 1-2 Proyecto y Filtro RCO 503', 'Informes 90/180/270d y Anexo 9'],
    archivoNombre: 'Manual_GEDIPI_001_Estudiante.html'
  },
  {
    codigo: '002',
    rol: 'Docente Asesor e Investigador',
    titulo: 'Manual 002 — Docente Investigador y Asesor',
    descripcion: 'Límite de 3 asesorías (Art. 7), V°B° de proyecto e informe final, y gestión de proyectos docentes Ordinario/Investigador/Contratado.',
    capitulosClave: ['Validación de cupo <= 3', 'Proyectos Docentes e Informes Trimestrales', 'Uso ético IA Ley 31814'],
    archivoNombre: 'Manual_GEDIPI_002_Docente_Asesor.html'
  },
  {
    codigo: '003',
    rol: 'Comité de Investigación y Jurado',
    titulo: 'Manual 003 — Comité de Investigación y Jurado Evaluador',
    descripcion: 'Conformación de ternas (Pregrado 3+1 / Posgrado 5+2), inhibiciones en 5 días y regla del último día Art. 25 inc. g.',
    capitulosClave: ['Evaluación de pertinencia y conflictos', 'Inhibición y promoción de accesitarios', 'SLA 15 días y aprobación tácita'],
    archivoNombre: 'Manual_GEDIPI_003_Comite_Jurado.html'
  },
  {
    codigo: '004',
    rol: 'Unidad de Investigación y Decanato',
    titulo: 'Manual 004 — Unidad de Investigación y Decanato',
    descripcion: 'Publicación en Radar de Pertinencia, excepciones reglamentarias, vigencia de 2 años y firma digital de Resoluciones Decanales.',
    capitulosClave: ['Gestión del Radar de Pertinencia', 'Firma de las 5 Resoluciones Decanales', 'Control de Prórrogas Art. 26'],
    archivoNombre: 'Manual_GEDIPI_004_Unidad_Decanato.html'
  },
  {
    codigo: '005',
    rol: 'Biblioteca Central, STD y Logística FINFO',
    titulo: 'Manual 005 — Biblioteca, Mesa de Partes STD y FINFO',
    descripcion: 'Validación TSP (30%), Acceso Abierto vs. Embargo Temporal, trámites especiales Caps. IX-X y ejecución FINFO CEPLAN/SIAF-SP.',
    capitulosClave: ['Publicación Diferida (Embargo)', 'Convalidación Univ. Denegadas y Duplicados', 'Ferias FINFO POI-SIAF'],
    archivoNombre: 'Manual_GEDIPI_005_Biblioteca_STD_FINFO.html'
  },
  {
    codigo: '006',
    rol: 'Administrador / OTI y Comité de Ética',
    titulo: 'Manual 006 — Administrador OTI y Comité de Integridad',
    descripcion: 'Anexo 1 de acceso a software de similitud, bitácora criptográfica SHA-256 y resolución de excedencias de similitud/IA.',
    capitulosClave: ['Autorización Anexo 1 Digital', 'Descargos y Dictámenes de Ética', 'Auditoría SHA-256 e inmutabilidad'],
    archivoNombre: 'Manual_GEDIPI_006_Administrador_Etica.html'
  }
];

export const INITIAL_RADAR_PERTINENCIA: RadarPertinenciaItem[] = [
  {
    id: 'rad-001',
    codigo_publicacion: 'RAD-2026-001',
    titulo_problema: 'Estrés hídrico y predicción de plagas en cultivos de vid y palto del Valle de Cañete',
    linea_investigacion: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    escuela_profesional: 'Ingeniería de Sistemas',
    descripcion: 'Se priorizan tesis aplicadas con IoT, visión computacional o analítica agrícola para productores del valle.',
    publicado_por: 'Dra. Elizabeth Ramos Huamán (Unidad de Investigación)',
    fecha_publicacion: '2026-09-10',
    estado: 'VIGENTE'
  },
  {
    id: 'rad-002',
    codigo_publicacion: 'RAD-2026-002',
    titulo_problema: 'Digitalización tributaria, formalización y costos en MYPES agroexportadoras de Lima Sur',
    linea_investigacion: 'Gestión Tecnológica, Cadena de Suministros y Pymes',
    escuela_profesional: 'Contabilidad',
    descripcion: 'Investigación orientada a optimizar cumplimiento tributario electrónico, flujo de caja y auditoría preventiva.',
    publicado_por: 'Dra. Elizabeth Ramos Huamán (Unidad de Investigación)',
    fecha_publicacion: '2026-09-18',
    estado: 'VIGENTE'
  },
  {
    id: 'rad-003',
    codigo_publicacion: 'RAD-2026-003',
    titulo_problema: 'Rutas eco-turísticas inteligentes y puesta en valor patrimonial en Lunahuaná y Cerro Azul',
    linea_investigacion: 'Gestión Tecnológica, Cadena de Suministros y Pymes',
    escuela_profesional: 'Administración de Turismo y Hotelería',
    descripcion: 'Estudios de demanda turística post-digitalización, hospitalidad sostenible y economía circular local.',
    publicado_por: 'Dra. Elizabeth Ramos Huamán (Unidad de Investigación)',
    fecha_publicacion: '2026-10-02',
    estado: 'VIGENTE'
  }
];

export const INITIAL_PROYECTOS_DOCENTES: ProyectoInvestigacionDocente[] = [
  {
    id: 'pdoc-001',
    codigo_proyecto: 'PINV-DOC-2026-01',
    docente_lider_id: 'doc-001',
    docente_lider_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    modalidad: 'Proyecto Docente Investigador',
    tipo_financiamiento: 'Financiamiento Interno',
    monto_soles: 28500,
    coautores: ['Dr. Jorge Luis Carrión Prado', 'Mg. Ana Belén Solano Vera'],
    escuela_profesional: 'Ingeniería de Sistemas',
    linea_investigacion: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    titulo: 'Red de Sensores Edge-AI para Monitoreo Temprano de Humedad Agrícola en la Provincia de Cañete',
    resumen: 'Diseño e implementación de nodos LoRaWAN con inferencia neuronal embebida para optimizar el riego tecnificado.',
    fecha_inicio: '2026-04-15',
    estado: 'ACTIVO',
    informes_trimestrales: [
      {
        id: 'infdoc-001',
        trimestre: 1,
        titulo_avance: 'Informe Trimestral I — Arquitectura Hardware y Calibración de Sensores',
        resumen_actividades: 'Adquisición de nodos ESP32-LoRa, pruebas de campo en parcela piloto San Luis y recolección base.',
        porcentaje_avance: 30,
        archivo_url: '/uploads/PINV-DOC-2026-01_Trim1.pdf',
        fecha_entrega: '2026-07-15',
        estado_comite: 'APROBADO_COMITE',
        observacion_comite: 'Cumple cronograma técnico y ejecución presupuestal al 100%.',
        evaluado_por: 'Dr. Manuel Antonio Zegarra Cuya (Comité de Investigación)',
        fecha_evaluacion: '2026-07-22'
      },
      {
        id: 'infdoc-002',
        trimestre: 2,
        titulo_avance: 'Informe Trimestral II — Entrenamiento del Modelo Edge-AI',
        resumen_actividades: 'Dataset de 14,000 lecturas de humedad y evapotranspiración validado con precisión del 93.4%.',
        porcentaje_avance: 60,
        archivo_url: '/uploads/PINV-DOC-2026-01_Trim2.pdf',
        fecha_entrega: '2026-10-18',
        estado_comite: 'PENDIENTE_COMITE'
      }
    ]
  },
  {
    id: 'pdoc-002',
    codigo_proyecto: 'PINV-DOC-2026-02',
    docente_lider_id: 'doc-003',
    docente_lider_nombre: 'Mg. Ana Belén Solano Vera',
    modalidad: 'Proyecto Docente Ordinario',
    tipo_financiamiento: 'Autofinanciado',
    monto_soles: 0,
    coautores: ['Mg. Carmen Rosa Quispe Flores'],
    escuela_profesional: 'Ingeniería de Sistemas',
    linea_investigacion: 'Ciberseguridad y Gestión de Riesgos de la Información',
    titulo: 'Marco de Resiliencia Criptográfica y Seguridad Zero-Trust para Plataformas Académicas Públicas',
    resumen: 'Evaluación comparativa de protocolos HMAC, scrypt y auditoría inmutable aplicada a sistemas universitarios.',
    fecha_inicio: '2026-05-02',
    estado: 'ACTIVO',
    informes_trimestrales: []
  }
];

export const INITIAL_TRAMITES_ESPECIALES: TramiteEspecialUNDC[] = [
  {
    id: 'tesp-001',
    codigo_std: 'STD-ESP-2026-001',
    tipo_tramite: 'CONVALIDACION_UNIV_DENEGADA',
    solicitante_nombre: 'Bach. Lucía Fernanda Paredes Quispe',
    solicitante_dni: '72941852',
    escuela_profesional: 'Administración',
    universidad_origen: 'Universidad Privada del Centro (Licencia Denegada SUNEDU)',
    codigo_licencia_denegada: 'RCD-N°-112-2019-SUNEDU/CD',
    documento_sustento_url: '/uploads/Certificado_Estudios_Traslado_UNDC.pdf',
    plazo_dias_habiles: 10,
    fecha_registro: '2026-11-04',
    estado: 'EN_EVALUACION_UGT',
    observaciones: 'Expediente ingresado bajo Cap. IX RCU 068-2026. Plazo reglamentario de evaluación: 10 días hábiles.'
  },
  {
    id: 'tesp-002',
    codigo_std: 'STD-ESP-2026-002',
    tipo_tramite: 'DUPLICADO_DIPLOMA',
    solicitante_nombre: 'Ing. Marcos Alonso Quispe Huamán',
    solicitante_dni: '46812934',
    escuela_profesional: 'Ingeniería de Sistemas',
    motivo_duplicado: 'Pérdida',
    documento_sustento_url: '/uploads/Denuncia_Policial_Diploma_Perdido.pdf',
    plazo_dias_habiles: 5,
    fecha_registro: '2026-11-08',
    estado: 'INGRESADO_STD',
    observaciones: 'Adjunta denuncia policial certificada, pago TUPA y declaración jurada (Cap. X RCU 068-2026).'
  }
];

export const INITIAL_EXCEDENCIAS_SIMILITUD: ExcedenciaSimilitudRegistro[] = [
  {
    id: 'exc-001',
    tipo_registro: 'EXCEDENCIA_ETICA',
    expediente_id: 'exp-undc-2026-003',
    codigo_std: 'STD-2026-00419',
    titulo_documento: 'Análisis predictivo del rendimiento hídrico mediante técnicas de aprendizaje automático en San Vicente de Cañete',
    solicitante_nombre: 'Bach. Diego Armando Rojas Torres',
    modalidad_evaluada: 'Tesis de Pregrado',
    porcentaje_similitud: 24.6,
    umbral_maximo: 20,
    ia_no_declarada_detectada: false,
    dictamen_comite_etica: 'PENDIENTE',
    fecha_registro: '2026-11-10'
  },
  {
    id: 'anx1-001',
    tipo_registro: 'ANEXO_1_OTI',
    solicitante_nombre: 'Dr. Roberto Carlos Flores Díaz',
    solicitante_email: 'roberto.flores@undc.edu.pe',
    rol_solicitante: 'Jurado Evaluador',
    orcid: '0000-0002-5412-9910',
    estado_anexo1: 'HABILITADO_OTI',
    compromiso_confidencialidad_aceptado: true,
    fecha_registro: '2026-10-05'
  }
];
