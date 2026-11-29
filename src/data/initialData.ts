import {
  Usuario,
  ExpedienteTitulacion,
  JuradosAsignados,
  InformeParcial,
  SustentacionesYCierre,
  TramiteSTDNotificacion,
  FeriaFinfoLogistica,
  InfoEtapa,
  SolicitudUsuarioGEDIPI
} from '../types';
import { buildMinimalInstitutionalPdfDataUrl } from '../utils/pdfViewer';

export interface TesisRepositorioReferencia {
  id: string;
  titulo: string;
  autor: string;
  ano: number;
  facultad: string;
  linea: string;
  keywords: string[];
}

export const TESIS_REPOSITORIO_UNDC: TesisRepositorioReferencia[] = [
  {
    id: 'repo-001',
    titulo: 'Diseño de un sistema experto para la clasificación y detección de plagas foliares en el cultivo de uvas en el valle de Cañete',
    autor: 'Ing. Renzo David Candela Arias',
    ano: 2024,
    facultad: 'Facultad de Ingeniería',
    linea: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    keywords: ['plagas', 'vid', 'uvas', 'cañete', 'redes neuronales', 'clasificacion', 'cultivo']
  },
  {
    id: 'repo-002',
    titulo: 'Optimización de rutas de recolección de residuos sólidos urbanos en el distrito de Imperial mediante algoritmos genéticos y SIG',
    autor: 'Ing. Fiorella Stephany Quispe Lévano',
    ano: 2025,
    facultad: 'Facultad de Ingeniería',
    linea: 'Optimización de Sistemas y Ciudades Inteligentes',
    keywords: ['rutas', 'recoleccion', 'residuos', 'solidos', 'imperial', 'algoritmos', 'geneticos']
  },
  {
    id: 'repo-003',
    titulo: 'Sistema de telemetría e IoT para monitoreo de humedad de suelo y estrés hídrico en parcelas de mandarinas en Quilmaná',
    autor: 'Ing. Carlos Enrique Ruiz Yactayo',
    ano: 2023,
    facultad: 'Facultad de Ingeniería',
    linea: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    keywords: ['iot', 'telemetria', 'humedad', 'suelo', 'mandarinas', 'quilmana', 'sensores']
  },
  {
    id: 'repo-004',
    titulo: 'Transformación digital y su relación con la competitividad de las pequeñas empresas vitivinícolas de Lunahuaná',
    autor: 'Lic. Gladys Maria Chumpitaz Flores',
    ano: 2024,
    facultad: 'Facultad de Ciencias Empresariales',
    linea: 'Gestión Tecnológica, Cadena de Suministros y Pymes',
    keywords: ['transformacion', 'digital', 'competitividad', 'vitivinicolas', 'lunahuana', 'pymes']
  },
  {
    id: 'repo-005',
    titulo: 'Aplicación web progresiva para el control de inventarios y trazabilidad de palta hass en cooperativas agropecuarias de Nuevo Imperial',
    autor: 'Ing. Christian Raúl Lévano Cuya',
    ano: 2025,
    facultad: 'Facultad de Ingeniería',
    linea: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    keywords: ['pwa', 'trazabilidad', 'palta', 'hass', 'inventarios', 'cooperativas', 'nuevo imperial']
  }
];

export const INITIAL_SOLICITUDES_USUARIO: SolicitudUsuarioGEDIPI[] = [
  {
    id: 'sol-gedipi-001',
    tesista_nombre: 'Bach. José Fernando Quispe Caycho',
    tesista_email: 'jose.quispe@undc.edu.pe',
    tesista_dni: '72345678',
    tesista_codigo: '202020581',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    fecha_solicitud: '2026-11-08 14:30:00',
    estado: 'PENDIENTE',
    observaciones: 'Egresado con 220 créditos aprobados. Solicita cuenta GEDIPI para iniciar Etapa 1.'
  },
  {
    id: 'sol-gedipi-002',
    tesista_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    tesista_email: 'carlos.mendoza@undc.edu.pe',
    tesista_dni: '74125896',
    tesista_codigo: '202010452',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    fecha_solicitud: '2026-09-10 10:15:00',
    estado: 'APROBADO',
    usuario_creado_id: 'user-tesista-1',
    observaciones: 'Aprobado por Dirección de Unidad de Investigación.'
  }
];

export const ETAPAS_TITULACION: InfoEtapa[] = [
  {
    numero: 1,
    titulo: 'Etapa 1: Solicitud y Asesor',
    subtitulo: 'Registro de idea, FUT, Formato A1 e Informe Técnico',
    descripcion: 'El tesista formula problema y objetivos, solicita designación de asesor con Formato A1 y FUT en Mesa de Partes. La Unidad emite el Informe Técnico y Decanato oficializa al asesor mediante Resolución.',
    documentosClave: ['FUT Institucional', 'Formato A1', 'Informe Técnico de Asesor', 'Resolución de Decanato'],
    responsables: ['Tesista', 'Mesa de Partes (STD)', 'Unidad de Investigación', 'Decanato']
  },
  {
    numero: 2,
    titulo: 'Etapa 2: Proyecto y Jurado',
    subtitulo: 'Subida de proyecto y propuesta de 3 jurados',
    descripcion: 'Con firma del asesor, se registra el proyecto de tesis. El bot GEDIPI valida originalidad. El Comité de Investigación evalúa el tema y propone la terna de 3 jurados, oficializados por Decanato.',
    documentosClave: ['Proyecto de Tesis PDF', 'Reporte Antiplagio GEDIPI', 'Propuesta de Terna del Comité', 'RD de Designación de Jurado'],
    responsables: ['Tesista', 'Asesor', 'Comité de Investigación', 'Decanato']
  },
  {
    numero: 3,
    titulo: 'Etapa 3: Dictamen de Proyecto',
    subtitulo: 'Evaluación y Dictamen del Jurado (Pres., Sec., Voc.)',
    descripcion: 'Los 3 jurados evalúan la metodología, consistencia y viabilidad. Emiten Dictamen favorable o con observaciones subsanables en un plazo reglamentario de 15 días.',
    documentosClave: ['Formatos de Dictamen Individual', 'Pliego de Observaciones', 'Resolución de Aprobación de Proyecto'],
    responsables: ['Jurado Evaluador', 'Unidad de Investigación', 'Decanato']
  },
  {
    numero: 4,
    titulo: 'Etapa 4: Ejecución e Informes Parciales',
    subtitulo: 'Monitoreo de 3 informes cada 90 días (90, 180, 270 d)',
    descripcion: 'Etapa experimental y trabajo de campo. El tesista sube obligatoriamente 3 informes de avance a los 90, 180 y 270 días. Cada uno requiere conformidad explícita del asesor en GEDIPI.',
    documentosClave: ['Informe Parcial 1 (90 días)', 'Informe Parcial 2 (180 días)', 'Informe Parcial 3 (270 días)', 'Conformidades de Asesor'],
    responsables: ['Tesista', 'Asesor', 'Unidad de Investigación']
  },
  {
    numero: 5,
    titulo: 'Etapa 5: Informe Final y Programación',
    subtitulo: 'Declaración de Apto, pago de tasas y fijación de fecha',
    descripcion: 'Revisión final de la tesis por los 3 jurados. Al emitir dictamen unánime de APTO y verificar comprobantes de pago de tasas universitarias, Decanato emite RD autorizando fecha y hora de sustentación.',
    documentosClave: ['Informe Final de Tesis', 'Declaración de Aptitud', 'Recibo de Tasas de Sustentación', 'RD de Autorización de Defensa'],
    responsables: ['Tesista', 'Jurado Evaluador', 'Unidad de Investigación', 'Decanato']
  },
  {
    numero: 6,
    titulo: 'Etapa 6: Sustentación y Observaciones',
    subtitulo: 'Defensa pública, Acta de Sustentación y V°B° Final',
    descripcion: 'Acto protocolar de defensa pública presencial o híbrida. Los jurados califican, redactan el Acta de Sustentación con mención y firman la Hoja de Levantamiento de Observaciones Final.',
    documentosClave: ['Acta de Sustentación Oficial', 'Hoja de Conformidad Firmada por Jurados', 'Rubrica de Evaluación'],
    responsables: ['Tesista', 'Jurado Evaluador', 'Unidad de Investigación']
  },
  {
    numero: 7,
    titulo: 'Etapa 7: Repositorio y Cierre',
    subtitulo: 'Metadatos ALICIA/RENATI, Constancia y Expediente Final',
    descripcion: 'Biblioteca Central revisa formato y metadatos SUNEDU/ALICIA, publicando la tesis con DOI institucional y emitiendo Constancia de Repositorio. La Unidad entrega la Constancia de Entrega Final para tramitar el Título Profesional.',
    documentosClave: ['Constancia de Repositorio Institucional', 'Constancia de Entrega Final', 'Expediente Consolidado'],
    responsables: ['Biblioteca Central', 'Unidad de Investigación', 'Tesista']
  }
];

export const INITIAL_USERS: Usuario[] = [
  {
    id: 'user-tesista-1',
    nombre: 'Bach. Carlos Alberto Mendoza Vega',
    email: 'carlos.mendoza@undc.edu.pe',
    rol: 'Tesista',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    codigo_universitario: '202010452',
    dni: '74125896',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Egresado Tesista',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-tesista-2',
    nombre: 'Bach. Fiorella Stephany Quispe Lévano',
    email: 'fiorella.quispe@undc.edu.pe',
    rol: 'Tesista',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    codigo_universitario: '202020311',
    dni: '75896321',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Tesista Graduando (Sustentado)',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-unidad-1',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    email: 'unidad.investigacion@undc.edu.pe',
    dni: '09854712',
    rol: 'Unidad de Investigación',
    facultad: 'Dirección de Investigación UNDC',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Directora de la Unidad de Investigación',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-asesor-1',
    nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    email: 'victor.sanchez@undc.edu.pe',
    dni: '21854963',
    rol: 'Asesor / Coasesor',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Docente Principal Renacyt - Asesor',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-comite-1',
    nombre: 'Dr. Manuel Antonio Zegarra Cuya',
    email: 'comite.investigacion@undc.edu.pe',
    dni: '21457896',
    rol: 'Comité de Investigación',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Presidente del Comité de Investigación FIA',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-jurado-pres',
    nombre: 'Dr. Roberto Carlos Flores Díaz',
    email: 'roberto.flores@undc.edu.pe',
    dni: '15487962',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Presidente de Jurado Evaluador',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-jurado-sec',
    nombre: 'Mg. Ana Belén Solano Vera',
    email: 'ana.solano@undc.edu.pe',
    dni: '44521789',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Secretario de Jurado Evaluador'
  },
  {
    id: 'user-jurado-voc',
    nombre: 'Dr. Jorge Luis Carrión Prado',
    email: 'jorge.carrion@undc.edu.pe',
    dni: '10258963',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Vocal de Jurado Evaluador'
  },
  {
    id: 'user-jurado-acc1',
    nombre: 'Mg. Carmen Rosa Quispe Flores',
    email: 'carmen.quispe@undc.edu.pe',
    dni: '47852136',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Jurado Accesitario FIA'
  },
  {
    id: 'user-jurado-aux1',
    nombre: 'Mg. Luis Alberto Quispe Lévano',
    email: 'luis.quispe@undc.edu.pe',
    dni: '45896314',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Docente Auxiliar (En Licencia Académica)'
  },
  {
    id: 'user-jurado-voc2',
    nombre: 'Dr. Andrés Mendoza Chumpitaz',
    email: 'andres.mendoza@undc.edu.pe',
    dni: '15963248',
    rol: 'Jurado Evaluador',
    facultad: 'Facultad de Ciencias Empresariales',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Docente Investigador Renacyt - Jurado Evaluador'
  },
  {
    id: 'user-decanato-1',
    nombre: 'Dr. Fernando Morales Bustamante',
    email: 'decanato.ingenieria@undc.edu.pe',
    rol: 'Decanato',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Decano de la Facultad de Ingeniería',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-std-1',
    nombre: 'Lic. Juana María Valdivia Cruz',
    email: 'mesadepartes@undc.edu.pe',
    rol: 'Mesa de Partes (STD)',
    facultad: 'Secretaría General UNDC',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Especialista en Trámite Documentario STD',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-biblioteca-1',
    nombre: 'Lic. Miguel Ángel Chumpitaz Lara',
    email: 'repositorio@undc.edu.pe',
    rol: 'Biblioteca Central',
    facultad: 'Dirección de Biblioteca Central UNDC',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Coordinador del Repositorio ALICIA/UNDC',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-logistica-1',
    nombre: 'Econ. Roberto Gómez Salvatierra',
    email: 'logistica.opp@undc.edu.pe',
    rol: 'OPP / DGA / Logística',
    facultad: 'Dirección General de Administración (DGA)',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Coordinador General FINFO & Especialista SIAF',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-opp-1',
    nombre: 'Econ. Roberto Carlos Benavente',
    email: 'opp.planificacion@undc.edu.pe',
    rol: 'OPP',
    facultad: 'Oficina de Planificación y Presupuesto (OPP)',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Jefe de la Oficina de Planificación y Presupuesto',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-dga-1',
    nombre: 'Mg. Carlos Alberto Yactayo',
    email: 'dga.administracion@undc.edu.pe',
    rol: 'DGA',
    facultad: 'Dirección General de Administración (DGA)',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Director General de Administración',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-abastecimiento-1',
    nombre: 'Lic. Javier Miranda Castro',
    email: 'abastecimiento@undc.edu.pe',
    rol: 'Oficina de Abastecimiento',
    facultad: 'Dirección General de Administración (DGA)',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Jefe de la Oficina de Abastecimiento y Servicios',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-tesoreria-1',
    nombre: 'C.P.C. Patricia Mendoza Cuya',
    email: 'tesoreria.siaf@undc.edu.pe',
    rol: 'Contabilidad / Tesorería',
    facultad: 'Dirección General de Administración (DGA)',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Especialista en Tesorería y Ejecución Financiera SIAF',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  }
];

export const INITIAL_EXPEDIENTES: ExpedienteTitulacion[] = [
  {
    id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    tesista_id: 'user-tesista-1',
    tesista_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    asesor_id: 'user-asesor-1',
    asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    coasesor_id: undefined,
    titulo: 'Diseño e Implementación de una Red Neuronal Convolucional para la Detección Temprana de Plagas en el Cultivo de Vid en el Valle de Cañete',
    resumen: 'La presente investigación aborda el problema de la pérdida de cosechas por plagas foliares en el valle de Cañete, proponiendo un modelo de visión por computadora optimizado en dispositivos Edge para agricultores locales.',
    objetivos: 'Objetivo General: Desarrollar un modelo de Deep Learning con precisión > 94% para clasificación de plagas en vid. Objetivos Específicos: Recolectar dataset de 3500 muestras en parcelas de San Vicente y Quilmaná, entrenar arquitectura MobileNetV3 y desplegar en PWA offline.',
    problema: '¿En qué medida el despliegue de una red neuronal móvil optimizada permite reducir el tiempo de respuesta frente a plagas en el cultivo de vid en pequeños productores de Cañete?',
    linea_investigacion: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    validacion_bot_duplicidad: {
      similitud_porcentaje: 4.8,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: '2026-10-15T09:30:00Z'
    },
    etapa_actual: 4,
    estado_expediente: 'EN_TRAMITE',
    fecha_creacion: '2026-09-12',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    formato_a1_url: buildMinimalInstitutionalPdfDataUrl(
      'Formato A1 - Carlos Alberto Mendoza Vega',
      'STD-2026-00412 - Facultad de Ingenieria UNDC'
    ),
    fut_url: buildMinimalInstitutionalPdfDataUrl(
      'FUT Solicitud Designacion de Jurado - 00412',
      'STD-2026-00412 - Mesa de Partes UNDC'
    ),
    proyecto_url: buildMinimalInstitutionalPdfDataUrl(
      'Proyecto de Tesis Aprobado - Carlos Mendoza',
      'STD-2026-00412 - RD N 0238-2026-FI-UNDC'
    ),
    resolucion_asesor_nro: 'RD N° 0185-2026-FI-UNDC',
    vbo_asesor_proyecto: {
      emitido: true,
      fecha: '2026-09-25',
      comentarios: 'Visto Bueno (V°B°) otorgado al Proyecto de Tesis conforme RCU N° 068-2026.',
      firma_digital: 'Firma Digital Oficial: Dr. Víctor Raúl Sánchez Paredes (Docente Asesor UNDC)'
    },
    similitud_validada_ui: true,
    resolucion_jurado_nro: 'RD N° 0210-2026-FI-UNDC',
    resolucion_aprobacion_proyecto: 'RD N° 0238-2026-FI-UNDC',
    comentarios_recientes: 'Informe Parcial 1 aprobado con 100% de conformidad por el asesor Dr. Víctor Sánchez. En ejecución del Informe Parcial 2 (180 días).'
  },
  {
    id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    tesista_id: 'user-tesista-2',
    tesista_nombre: 'Bach. Fiorella Stephany Quispe Lévano',
    asesor_id: 'user-asesor-1',
    asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    titulo: 'Optimización de Rutas de Recolección de Residuos Sólidos Urbanos en el Distrito de Imperial mediante Algoritmos Genéticos',
    resumen: 'Investigación orientada a la reducción de emisiones de CO2 y consumo de combustible de la flota de compactadoras municipales de Imperial mediante algoritmos bio-inspirados.',
    objetivos: 'Diseñar un algoritmo genético multi-objetivo acoplado a un SIG para minimizar la distancia recorrida y el tiempo total de recolección.',
    problema: 'La ineficiencia en las rutas de recolección genera puntos críticos de acumulación de basura en el cercado y zonas periféricas de Imperial.',
    linea_investigacion: 'Optimización de Sistemas y Ciudades Inteligentes',
    validacion_bot_duplicidad: {
      similitud_porcentaje: 6.2,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: '2026-08-10T14:15:00Z'
    },
    etapa_actual: 7,
    subactividad_etapa7: 'SOLICITUD_INCLUSION_REPOSITORIO',
    estado_expediente: 'SUSTENTADO',
    fecha_creacion: '2026-05-18',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    formato_a1_url: buildMinimalInstitutionalPdfDataUrl(
      'Formato A1 - Fiorella Stephany Quispe Levano',
      'STD-2026-00389 - Facultad de Ingenieria UNDC'
    ),
    proyecto_url: buildMinimalInstitutionalPdfDataUrl(
      'Proyecto de Tesis Final - Fiorella Quispe',
      'STD-2026-00389 - RD N 0140-2026-FI-UNDC'
    ),
    informe_final_url: buildMinimalInstitutionalPdfDataUrl(
      'Informe Final de Tesis Sustentado - Fiorella Quispe',
      'STD-2026-00389 - Aprobado con Excelencia (18.5)'
    ),
    resolucion_asesor_nro: 'RD N° 0092-2026-FI-UNDC',
    vbo_asesor_proyecto: {
      emitido: true,
      fecha: '2026-06-05',
      comentarios: 'Visto Bueno (V°B°) otorgado al Proyecto de Tesis.',
      firma_digital: 'Firma Digital Oficial: Dr. Víctor Raúl Sánchez Paredes (Docente Asesor UNDC)'
    },
    similitud_validada_ui: true,
    resolucion_jurado_nro: 'RD N° 0114-2026-FI-UNDC',
    resolucion_aprobacion_proyecto: 'RD N° 0140-2026-FI-UNDC',
    constancia_similitud_anexo2_emitida: true,
    resolucion_sustentacion_nro: 'RD N° 0289-2026-FI-UNDC',
    comentarios_recientes: 'Sustentación aprobada con Excelencia (18.5) el 04 de Noviembre. Jurados firmaron Hoja de Conformidad. Habilitado para solicitar inclusión en Repositorio Institucional.',
    formato_a1_data: {
      expediente_id: 'exp-undc-2026-002',
      codigo_std: 'STD-2026-00389',
      fecha_solicitud: '2026-05-18',
      tesista_nombre: 'Bach. Fiorella Stephany Quispe Lévano',
      tesista_codigo: '202020311',
      tesista_dni: '75896321',
      facultad: 'Facultad de Ingeniería',
      escuela_profesional: 'Ingeniería de Sistemas e Informática',
      titulo_propuesto: 'Optimización de Rutas de Recolección de Residuos Sólidos Urbanos en el Distrito de Imperial mediante Algoritmos Genéticos',
      linea_investigacion: 'Optimización de Sistemas y Ciudades Inteligentes',
      sublinea_investigacion: 'Gestión Inteligente de Residuos y Rutas SIG',
      asesor_propuesto_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
      asesor_propuesto_dni: '08451278',
      descripcion_corta: 'Investigación orientada a la reducción de emisiones de CO2 y consumo de combustible de la flota de compactadoras municipales de Imperial mediante algoritmos bio-inspirados.',
      estado_tramite: 'APROBADO_DECANATO'
    },
    informe_tecnico_data: {
      numero_informe: 'INF-TEC-054-2026-UI-FIA/UNDC',
      fecha_emision: '2026-05-25',
      expediente_id: 'exp-undc-2026-002',
      pronunciamiento: 'PROCEDENTE',
      analisis_viabilidad: 'La propuesta cumple con las líneas prioritarias de investigación de la UNDC y el docente propuesto cuenta con la especialidad requerida.',
      verificacion_renacyt: true,
      linea_pertinencia: true,
      resolucion_propuesta: 'RD-N°-0215-2026-UNDC/FIA',
      firma_directora: 'Dra. Elizabeth Ramos Huamán'
    },
    resolucion_asesor_data: {
      numero_resolucion: 'RD-N°-0215-2026-UNDC/FIA',
      tipo: 'DESIGNACION_ASESOR',
      fecha_emision: '2026-06-02',
      visto: 'El Expediente STD-2026-00389 y el Informe Técnico N° 054-2026-UI-FIA/UNDC.',
      considerando: [
        'Que el Reglamento de Grados y Títulos de la UNDC establece las pautas para la designación de asesores.',
        'Que el docente cumple los requisitos de la Ley Universitaria N° 30220.'
      ],
      se_resuelve: [
        'DESIGNAR al Dr. Víctor Raúl Sánchez Paredes como Asesor Principal de la tesis de Bach. Fiorella Stephany Quispe Lévano.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: 'QR-UNDC-RD-0215-2026'
    },
    resolucion_jurados_data: {
      numero_resolucion: 'RD-N°-0291-2026-UNDC/FIA',
      tipo: 'OFICIALIZACION_JURADO',
      fecha_emision: '2026-06-15',
      visto: 'El Acta de Sesión de Comité de Investigación N° 018-2026-CI-FIA.',
      considerando: ['Que se presentó el proyecto con visto bueno del asesor y reporte de originalidad.'],
      se_resuelve: [
        'DESIGNAR como Jurado Evaluador: Dr. Roberto Flores (Presidente), Mg. Ana Solano (Secretario), Dr. Jorge Carrión (Vocal).'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: 'QR-UNDC-RD-0291-2026'
    },
    resolucion_aprobacion_proyecto_data: {
      numero_resolucion: 'RD-N°-0345-2026-UNDC/FIA',
      tipo: 'APROBACION_PROYECTO',
      fecha_emision: '2026-07-08',
      visto: 'Los dictámenes unánimes de aprobación del proyecto de tesis.',
      considerando: ['Que los 3 jurados dictaminaron conforme la viabilidad y rigor metodológico.'],
      se_resuelve: [
        'APROBAR el Proyecto de Tesis y AUTORIZAR el inicio de la Etapa de Ejecución de 270 días calendario.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: 'QR-UNDC-RD-0345-2026'
    },
    resolucion_sustentacion_data: {
      numero_resolucion: 'RD-N°-0512-2026-UNDC/FIA',
      tipo: 'SUSTENTACION',
      fecha_emision: '2026-10-24',
      visto: 'El Dictamen de Aptitud Favorable del Jurado y la validación de Tasas STD-2026-00389.',
      considerando: [
        'Que la tesista culminó satisfactoriamente los 3 informes parciales y el Informe Final con visto bueno del asesor.',
        'Que el Jurado Evaluador declaró APTA la tesis para su defensa pública.'
      ],
      se_resuelve: [
        'FIJAR fecha y hora para el Acto Solemne de Sustentación Pública el día 04 de Noviembre de 2026 a las 10:30 horas en el Auditorio Central UNDC.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: 'QR-UNDC-RD-0512-2026'
    },
    acta_sustentacion_data: {
      numero_acta: 'ACTA-SUST-2026-00389',
      fecha_sustentacion: '2026-11-04',
      hora_inicio: '10:30',
      hora_fin: '12:15',
      lugar: 'Auditorio Central UNDC - Sede Principal Casa Blanca',
      modalidad: 'PRESENCIAL',
      nota_cuantitativa: 18.5,
      calificacion_cualitativa: 'APROBADO_CON_EXCELENCIA',
      presidente_nombre: 'Dr. Roberto Carlos Flores Díaz',
      secretario_nombre: 'Mg. Ana Belén Solano Vera',
      vocal_nombre: 'Dr. Jorge Luis Carrión Prado',
      asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
      tesista_nombre: 'Bach. Fiorella Stephany Quispe Lévano',
      titulo_tesis: 'Optimización de Rutas de Recolección de Residuos Sólidos Urbanos en el Distrito de Imperial mediante Algoritmos Genéticos',
      facultad: 'Facultad de Ingeniería',
      escuela: 'Ingeniería de Sistemas e Informática',
      grado_optado: 'Título Profesional de Ingeniero de Sistemas e Informática',
      acuerdos: [
        'Aprobar por Unanimidad con Mención de Excelencia Académica (Nota: 18.5).',
        'Felicitar públicamente a la graduanda y recomendar la postulación a fondos concursables CONCYTEC.',
        'Disponer la suscripción de la Hoja de Conformidad para su elevación a Repositorio Institucional.'
      ],
      firma_presidente: 'Dr. Roberto Flores',
      firma_secretario: 'Mg. Ana Solano',
      firma_vocal: 'Dr. Jorge Carrión',
      qr_acta: 'QR-UNDC-ACTA-2026-00389-FIA'
    },
    hoja_conformidad_data: {
      firmada: true,
      fecha: '2026-11-05',
      presidente_firma: 'Dr. Roberto Carlos Flores Díaz',
      secretario_firma: 'Mg. Ana Belén Solano Vera',
      vocal_firma: 'Dr. Jorge Luis Carrión Prado',
      comentarios: 'Se verificó la incorporación de las recomendaciones de estilo y formalidad planteadas durante la sustentación oral.'
    }
  },
  {
    id: 'exp-undc-2026-003',
    codigo_std: 'STD-2026-00445',
    tesista_id: 'user-tesista-3',
    tesista_nombre: 'Bach. Marco Antonio Huapaya Candela',
    asesor_id: 'user-asesor-2',
    asesor_nombre: 'Dra. Elizabeth Ramos Huamán',
    titulo: 'Impacto de la Transformación Digital en la Cadena de Suministro de Pymes Agroindustriales en Nuevo Imperial',
    resumen: 'Evaluación del grado de madurez digital y su correlación con la rentabilidad operativa de 45 empresas agroexportadoras de la cuenca baja de Cañete.',
    objetivos: 'Modelar el índice de digitalización logística e identificar los cuellos de botella en la adopción tecnológica.',
    problema: 'Baja trazabilidad en lotes de exportación de palta hass y mandarina por falta de automatización.',
    linea_investigacion: 'Gestión Tecnológica y Operaciones',
    validacion_bot_duplicidad: {
      similitud_porcentaje: 3.1,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: '2026-10-28T11:00:00Z'
    },
    etapa_actual: 2,
    estado_expediente: 'EN_TRAMITE',
    fecha_creacion: '2026-10-20',
    facultad: 'Facultad de Ciencias Empresariales',
    escuela_profesional: 'Administración',
    formato_a1_url: buildMinimalInstitutionalPdfDataUrl(
      'Formato A1 - Marco Antonio Huapaya Candela',
      'STD-2026-00445 - Ciencias Empresariales UNDC'
    ),
    proyecto_url: buildMinimalInstitutionalPdfDataUrl(
      'Proyecto de Tesis con Visto Bueno - Marco Huapaya',
      'STD-2026-00445 - Ciencias Empresariales UNDC'
    ),
    resolucion_asesor_nro: 'RD N° 0244-2026-FCE-UNDC',
    vbo_asesor_proyecto: {
      emitido: true,
      fecha: '2026-10-24',
      comentarios: 'Visto Bueno (V°B°) otorgado al Proyecto de Tesis.',
      firma_digital: 'Firma Digital Oficial: Dra. Elizabeth Ramos Huamán (Docente Asesor UNDC)'
    },
    similitud_validada_ui: true,
    comentarios_recientes: 'Proyecto subido. Comité de Investigación sesiona este miércoles para proponer terna de Jurados.'
  },
  {
    id: 'exp-undc-2026-004',
    codigo_std: 'STD-2026-00498',
    tesista_id: 'user-tesista-1',
    tesista_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    asesor_id: 'user-asesor-1',
    asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    titulo: 'Diseño e Implementación de un Modelo Híbrido Vision Transformer y Edge AI para la Detección Temprana de Mildiu y Oidio en Viñedos de Cañete',
    resumen: 'Investigación orientada a prevenir mermas en la vendimia mediante el análisis espectral y visual de hojas de vid con modelos ligeros desplegados en campo.',
    objetivos: 'Desarrollar un prototipo Edge con inferencia sub-segundo para identificar patógenos foliares antes de la floración en predios de Quilmaná y Lunahuaná.',
    problema: '¿En qué medida la inferencia visual Edge permite anticipar la propagación de enfermedades fúngicas en pequeños viñedos de Cañete?',
    linea_investigacion: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    sublinea_investigacion: 'Visión por Computadora aplicada a Cultivos del Valle de Cañete',
    validacion_bot_duplicidad: {
      similitud_porcentaje: 4.2,
      estado: 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: '2026-11-08T18:00:00Z'
    },
    etapa_actual: 1,
    subactividad_etapa1: 'REGISTRO_PROPUESTA',
    estado_expediente: 'EN_TRAMITE',
    fecha_creacion: '2026-11-08',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas e Informática',
    comentarios_recientes: 'Propuesta registrada en GEDIPI. Pendiente verificación de duplicidad con BOT GEDIPI y pase a STD.'
  }
];

export const INITIAL_JURADOS: JuradosAsignados[] = [
  {
    expediente_id: 'exp-undc-2026-001',
    presidente_id: 'user-jurado-pres',
    presidente_nombre: 'Dr. Roberto Carlos Flores Díaz',
    secretario_id: 'user-jurado-sec',
    secretario_nombre: 'Mg. Ana Belén Solano Vera',
    vocal_id: 'user-jurado-voc',
    vocal_nombre: 'Dr. Jorge Luis Carrión Prado',
    resolucion_jurado: 'RD-N°-0384-2026-UNDC/FIA',
    dictamen_presidente: 'APROBADO',
    dictamen_secretario: 'APROBADO',
    dictamen_vocal: 'APROBADO',
    observaciones: [
      'Se recomienda ampliar la validación de robustez ante imágenes tomadas con baja iluminación en campo.',
      'Asegurar el cumplimiento estricto del cronograma de 3 informes de 90 días en la plataforma GEDIPI.'
    ],
    fecha_asignacion: '2026-09-28'
  },
  {
    expediente_id: 'exp-undc-2026-002',
    presidente_id: 'user-jurado-pres',
    presidente_nombre: 'Dr. Roberto Carlos Flores Díaz',
    secretario_id: 'user-jurado-sec',
    secretario_nombre: 'Mg. Ana Belén Solano Vera',
    vocal_id: 'user-jurado-voc',
    vocal_nombre: 'Dr. Jorge Luis Carrión Prado',
    resolucion_jurado: 'RD-N°-0291-2026-UNDC/FIA',
    dictamen_presidente: 'APROBADO',
    dictamen_secretario: 'APROBADO',
    dictamen_vocal: 'APROBADO',
    observaciones: ['Observaciones de redacción subsanadas satisfactoriamente.'],
    fecha_asignacion: '2026-06-15'
  }
];

export const INITIAL_INFORMES_PARCIALES: InformeParcial[] = [
  {
    id: 'inf-parc-001-1',
    expediente_id: 'exp-undc-2026-001',
    numero_informe: 1,
    plazo_dias: 90,
    archivo_url: buildMinimalInstitutionalPdfDataUrl(
      'Informe Parcial 1 (90 dias) - Carlos Mendoza',
      'STD-2026-00412 - Avance Experimental 35% Aprobado'
    ),
    nombre_archivo: 'Inf_Parcial_1_CarlosMendoza_90d.pdf',
    conformidad_asesor: 'APROBADO',
    fecha_aprobacion: '2026-10-18',
    fecha_limite: '2026-10-25',
    fecha_subida: '2026-10-14',
    comentarios_asesor: 'Se completó la recopilación del dataset de 1500 imágenes en el sector San Vicente. Avance conforme al plan.',
    avance_porcentaje: 35
  },
  {
    id: 'inf-parc-001-2',
    expediente_id: 'exp-undc-2026-001',
    numero_informe: 2,
    plazo_dias: 180,
    archivo_url: buildMinimalInstitutionalPdfDataUrl(
      'Informe Parcial 2 (180 dias) - Carlos Mendoza',
      'STD-2026-00412 - Avance Experimental 65% En Revision'
    ),
    nombre_archivo: 'Inf_Parcial_2_CarlosMendoza_180d.pdf',
    conformidad_asesor: 'PENDIENTE',
    fecha_limite: '2027-01-25',
    fecha_subida: '2026-11-05',
    comentarios_asesor: 'En revisión de la etapa de entrenamiento con TensorFlow Lite y pruebas de cuantización.',
    avance_porcentaje: 65
  },
  {
    id: 'inf-parc-001-3',
    expediente_id: 'exp-undc-2026-001',
    numero_informe: 3,
    plazo_dias: 270,
    archivo_url: '',
    conformidad_asesor: 'PENDIENTE',
    fecha_limite: '2027-04-25',
    avance_porcentaje: 0
  }
];

export const INITIAL_SUSTENTACIONES: SustentacionesYCierre[] = [
  {
    expediente_id: 'exp-undc-2026-002',
    aptitud_jurado: 'APTO',
    fecha_hora_defensa: '2026-11-04 10:30 AM',
    lugar_defensa: 'Auditorio Central UNDC - Sede Principal Casa Blanca',
    pago_tasas_validado: true,
    resolucion_sustentacion: 'RD-N°-0512-2026-UNDC/FIA',
    nota_acta: 18.5,
    calificacion_cualitativa: 'APROBADO_CON_EXCELENCIA',
    hoja_conformidad_firmada: true
  },
  {
    expediente_id: 'exp-undc-2026-001',
    aptitud_jurado: 'PENDIENTE',
    pago_tasas_validado: false,
    hoja_conformidad_firmada: false
  }
];

export const INITIAL_STD_NOTIFICACIONES: TramiteSTDNotificacion[] = [
  // --- ETAPA 0: CREACIÓN DE USUARIO GEDIPI ---
  {
    id: 'std-notif-000',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00105',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    remitente_usuario_id: 'user-tesista-1',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Tesista',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'SOLICITUD',
    canal: 'Correo Electrónico',
    asunto: 'Solicitud de Creación de Usuario en la Plataforma GEDIPI — Bach. Carlos Mendoza',
    mensaje: 'El egresado solicita apertura de cuenta y credenciales institucionales para iniciar trámite de titulación profesional.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'actividad-ui-1',
    fecha: '2026-09-08 09:15:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-000b',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00105',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    remitente_usuario_id: 'user-unidad-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-1',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'Tesista',
    tipo_documento: 'NOTIFICACION',
    canal: 'Correo Electrónico',
    asunto: 'Confirmación y Credenciales de Acceso a la Plataforma GEDIPI — UNDC',
    mensaje: 'Su solicitud de usuario GEDIPI ha sido aprobada. Su usuario oficial es carlos.mendoza@undc.edu.pe. Ingrese para completar sus datos.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-t2',
    fecha: '2026-09-10 08:30:00',
    prioridad: 'ALTA'
  },

  // --- ETAPA 1: SOLICITUD Y DESIGNACIÓN DE ASESOR ---
  {
    id: 'std-notif-001a',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    remitente_usuario_id: 'user-tesista-1',
    destino_rol: 'Mesa de Partes (STD)',
    origenRol: 'Tesista',
    destinoRol: 'Mesa de Partes (STD)',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Ingreso de Formato A1 para Designación de Asesor — Exp. 00412',
    mensaje: 'Ingreso de solicitud presencial/virtual con Formato A1 para designación del Dr. Víctor Sánchez Paredes como asesor temático.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'actividad-mp1',
    fecha: '2026-09-12 09:30:00',
    prioridad: 'NORMAL'
  },
  {
    id: 'std-notif-001',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Mesa de Partes (STD)',
    origen_nombre: 'Lic. Juana María Valdivia Cruz',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Mesa de Partes (STD)',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Ingreso de Formato A1 y FUT para Designación de Asesor - Bach. Carlos Mendoza',
    mensaje: 'Se remite el expediente STD-2026-00412 con Formato A1 visado por Mesa de Partes para evaluación de requisitos y emisión de Informe Técnico por la Unidad.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'actividad-ui-2',
    fecha: '2026-09-12 11:20:00',
    prioridad: 'NORMAL'
  },
  {
    id: 'std-notif-002',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    destino_rol: 'Decanato',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'Decanato',
    tipo_documento: 'INFORME_TECNICO',
    canal: 'Ambos',
    asunto: 'Informe Técnico N° 082-2026-UI-FIA/UNDC: Procedencia de Asesoría de Tesis',
    mensaje: 'Se declara PROCEDENTE la designación del Dr. Víctor Sánchez Paredes como asesor principal tras validación del BOT GEDIPI (0% duplicidad). Se eleva a Decanato.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-d1',
    fecha: '2026-09-16 16:45:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-002b',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-1',
    origenRol: 'Decanato',
    destinoRol: 'Tesista',
    tipo_documento: 'RESOLUCION',
    canal: 'Correo Electrónico',
    asunto: 'Notificación de RD-N°-0185-2026-FI-UNDC: Designación Oficial de Asesor de Tesis',
    mensaje: 'Se oficializa la designación del Dr. Víctor Raúl Sánchez Paredes como asesor de su investigación. Puede iniciar la redacción del proyecto formal.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-t3',
    fecha: '2026-09-20 09:30:00',
    prioridad: 'URGENTE',
    documento_nombre: 'RD_0185_2026_Asesor.pdf',
    documento_url: buildMinimalInstitutionalPdfDataUrl(
      'RD N 0185-2026-FI-UNDC - Designacion Oficial de Asesor',
      'STD-2026-00412 - Bach. Carlos Alberto Mendoza Vega'
    )
  },
  {
    id: 'std-notif-002c',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Asesor / Coasesor',
    destinatario_usuario_id: 'user-asesor-1',
    origenRol: 'Decanato',
    destinoRol: 'Asesor / Coasesor',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Notificación de RD-N°-0185-2026-FI-UNDC: Designación como Asesor Principal de Tesis',
    mensaje: 'Se le notifica formalmente su designación como Asesor Principal de la tesis del Bach. Carlos Mendoza. Proceda a la revisión metodológica.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-a1',
    fecha: '2026-09-20 09:35:00',
    prioridad: 'URGENTE',
    documento_nombre: 'RD_0185_2026_Asesor.pdf',
    documento_url: buildMinimalInstitutionalPdfDataUrl(
      'RD N 0185-2026-FI-UNDC - Designacion Oficial de Asesor',
      'STD-2026-00412 - Dr. Victor Raul Sanchez Paredes'
    )
  },
  {
    id: 'std-notif-002d',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    remitente_usuario_id: 'user-tesista-1',
    destino_rol: 'Asesor / Coasesor',
    destinatario_usuario_id: 'user-asesor-1',
    origenRol: 'Tesista',
    destinoRol: 'Asesor / Coasesor',
    tipo_documento: 'SOLICITUD',
    canal: 'Ambos',
    asunto: 'Solicitud de Revisión y V°B° de Proyecto de Tesis Formal',
    mensaje: 'Estimado asesor, pongo a su disposición el borrador del proyecto de tesis con el marco teórico y metodológico para su visto bueno.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-a2',
    fecha: '2026-09-21 14:10:00',
    prioridad: 'ALTA'
  },

  // --- ETAPA 2 & 3: SOLICITUD DE JURADO CON FUT Y DICTAMEN DE PROYECTO ---
  {
    id: 'std-notif-003a',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Mesa de Partes (STD)',
    origen_nombre: 'Lic. Juana María Valdivia Cruz',
    destino_rol: 'Comité de Investigación',
    origenRol: 'Mesa de Partes (STD)',
    destinoRol: 'Comité de Investigación',
    tipo_documento: 'FUT',
    canal: 'STD',
    asunto: 'Ingreso de FUT y Proyecto Formal con V°B° de Asesor para Nombramiento de Jurado',
    mensaje: 'El tesista Carlos Mendoza ha ingresado por Mesa de Partes el FUT N° 00412 solicitando el nombramiento de la terna de jurados evaluadores.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-c1',
    fecha: '2026-09-22 10:15:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-003b',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Comité de Investigación',
    origen_nombre: 'Comité de Ética e Investigación - FIA',
    destino_rol: 'Decanato',
    origenRol: 'Comité de Investigación',
    destinoRol: 'Decanato',
    tipo_documento: 'ACTA',
    canal: 'Ambos',
    asunto: 'Acta N° 003-2026-CEI: Propuesta de Terna de 3 Jurados RENACYT',
    mensaje: 'El Comité propone al Dr. Roberto Flores (Presidente), Mg. Carlos Solano (Secretario) y Dr. Manuel Carrión (Vocal) para emitir la Resolución Decanal.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-d2',
    fecha: '2026-09-25 15:00:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-003',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Jurado Evaluador',
    origenRol: 'Decanato',
    destinoRol: 'Jurado Evaluador',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Notificación de RD-N°-0384-2026-UNDC/FIA: Designación Oficial de Jurado Evaluador',
    mensaje: 'Se remite la Resolución Decanal y ejemplar del proyecto de tesis a los 3 jurados designados para el dictamen individual en el plazo reglamentario de 15 días hábiles.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-j1',
    fecha: '2026-09-28 09:10:00',
    prioridad: 'URGENTE',
    documento_nombre: 'RD_0384_2026_Jurado.pdf',
    documento_url: buildMinimalInstitutionalPdfDataUrl(
      'RD N 0384-2026-UNDC-FIA - Designacion Oficial de Jurado',
      'STD-2026-00412 - Terna Evaluadora Facultad de Ingenieria'
    )
  },
  {
    id: 'std-notif-003c',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-1',
    origenRol: 'Decanato',
    destinoRol: 'Tesista',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Notificación de RD-N°-0384-2026-UNDC/FIA: Nombramiento Oficial de Jurado Dictaminante',
    mensaje: 'Se oficializa la designación de los 3 jurados que evaluarán su proyecto de tesis: Dr. Roberto Flores, Mg. Ana Belén Solano y Dr. Jorge Luis Carrión.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-t5',
    fecha: '2026-09-28 09:20:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-003d',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Jurado Evaluador',
    origen_nombre: 'Dr. Roberto Carlos Flores Díaz (Presidente)',
    remitente_usuario_id: 'user-jurado-pres',
    destino_rol: 'Decanato',
    origenRol: 'Jurado Evaluador',
    destinoRol: 'Decanato',
    tipo_documento: 'DICTAMEN',
    canal: 'Ambos',
    asunto: 'Dictamen Favorable de Aprobación de Proyecto de Tesis por Unanimidad',
    mensaje: 'Los tres miembros del jurado dictaminante han aprobado por unanimidad el proyecto de investigación tras subsanación de observaciones menores.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-d3',
    fecha: '2026-10-05 11:30:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-003e',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-1',
    origenRol: 'Decanato',
    destinoRol: 'Tesista',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Notificación de RD-N°-0238-2026-FI-UNDC: Aprobación de Proyecto y Autorización de Ejecución',
    mensaje: 'Decanato aprueba formalmente el Proyecto de Tesis. Queda autorizado a iniciar la fase experimental y cargar sus informes parciales (90, 180, 270 días).',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-t4',
    fecha: '2026-10-08 10:00:00',
    prioridad: 'ALTA'
  },

  // --- ETAPA 4: EJECUCIÓN E INFORMES PARCIALES (PLAZO 90 DÍAS) ---
  {
    id: 'std-notif-004a',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    remitente_usuario_id: 'user-tesista-1',
    destino_rol: 'Asesor / Coasesor',
    destinatario_usuario_id: 'user-asesor-1',
    origenRol: 'Tesista',
    destinoRol: 'Asesor / Coasesor',
    tipo_documento: 'SOLICITUD',
    canal: 'Ambos',
    asunto: 'Presentación de Informe Parcial 1 de Avance (Mes 3 / 90 Días) para V°B°',
    mensaje: 'El tesista ha cargado en GEDIPI el Informe Parcial 1 con 35% de avance experimental dentro del plazo de 90 días reglamentarios.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-a3',
    fecha: '2026-10-15 16:20:00',
    prioridad: 'NORMAL'
  },
  {
    id: 'std-notif-004',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Asesor / Coasesor',
    origen_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    remitente_usuario_id: 'user-asesor-1',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Asesor / Coasesor',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'DICTAMEN',
    canal: 'Ambos',
    asunto: 'Conformidad y Aprobación de Informe Parcial 1 (Mes 3 / 90 días) en GEDIPI',
    mensaje: 'El tesista Carlos Mendoza ha completado satisfactoriamente el primer informe trimestral con 35% de avance experimental. Aprobado en sistema.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'actividad-ui-6',
    fecha: '2026-10-18 17:30:00',
    prioridad: 'NORMAL'
  },
  {
    id: 'std-notif-004b',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Asesor / Coasesor',
    origen_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    remitente_usuario_id: 'user-asesor-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-1',
    origenRol: 'Asesor / Coasesor',
    destinoRol: 'Tesista',
    tipo_documento: 'DICTAMEN',
    canal: 'Ambos',
    asunto: 'Conformidad Otorgada para Informe Parcial 1 (90 Días) — Habilitado Informe 2',
    mensaje: 'Se ha registrado la conformidad técnica de su Informe Parcial 1 en GEDIPI. Ya puede iniciar la redacción del Informe Parcial 2 (Mes 6 / 180 días).',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-t6',
    fecha: '2026-10-18 17:35:00',
    prioridad: 'ALTA'
  },

  // --- ETAPA 5: CONSOLIDACIÓN DE EXPEDIENTE, PAGOS Y PROGRAMACIÓN DE SUSTENTACIÓN ---
  {
    id: 'std-notif-005a',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    destino_rol: 'Decanato',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'Decanato',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Consolidación de Expediente Final y Validación de Tasas para Autorización de Sustentación',
    mensaje: 'La Unidad de Investigación valida el informe final de tesis (3 informes parciales con V°B°), constancia de no adeudo y voucher de tasa de sustentación. Se eleva a Decanato.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-d4',
    fecha: '2026-10-25 11:00:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-005b',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-2',
    origenRol: 'Decanato',
    destinoRol: 'Tesista',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Notificación de RD-N°-0512-2026-UNDC/FIA: Autorización y Fecha de Sustentación Pública',
    mensaje: 'Decanato autoriza el acto público de defensa de tesis para el 04 de noviembre de 2026 a las 10:30 hrs en el Auditorio Central UNDC (modalidad presencial).',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-t8',
    fecha: '2026-10-28 14:20:00',
    prioridad: 'URGENTE',
    documento_nombre: 'RD_0512_2026_Sustentacion.pdf',
    documento_url: buildMinimalInstitutionalPdfDataUrl(
      'RD N 0512-2026-UNDC-FIA - Autorizacion de Sustentacion',
      'STD-2026-00389 - Bach. Fiorella Stephany Quispe Levano'
    )
  },
  {
    id: 'std-notif-005b2',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'Jurado Evaluador',
    origenRol: 'Decanato',
    destinoRol: 'Jurado Evaluador',
    tipo_documento: 'RESOLUCION',
    canal: 'Ambos',
    asunto: 'Convocatoria y Citación Oficial a Acto Público de Sustentación RD-0512-2026',
    mensaje: 'Se cita a los señores jurados para presidir la sustentación pública presencial programada en el Auditorio Central UNDC.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-j3',
    fecha: '2026-10-28 14:25:00',
    prioridad: 'URGENTE'
  },

  // --- ETAPA 6 & 7: SUSTENTACIÓN, CONFORMIDAD Y REPOSITORIO INSTITUCIONAL ---
  {
    id: 'std-notif-005',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Jurado Evaluador',
    origen_nombre: 'Dr. Roberto Carlos Flores Díaz',
    remitente_usuario_id: 'user-jurado-pres',
    destino_rol: 'Biblioteca Central',
    origenRol: 'Jurado Evaluador',
    destinoRol: 'Biblioteca Central',
    tipo_documento: 'CONSTANCIA',
    canal: 'STD',
    asunto: 'Remisión de Acta de Sustentación N° 019-2026 y Hoja de Conformidad de Levantamiento',
    mensaje: 'Sustentación aprobada por Unanimidad con Excelencia. Se adjunta Hoja de Conformidad visada por jurados para publicación oficial en Repositorio ALICIA/RENATI.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-b1',
    fecha: '2026-11-04 12:15:00',
    prioridad: 'URGENTE'
  },
  {
    id: 'std-notif-005e',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Fiorella Stephany Quispe Lévano',
    remitente_usuario_id: 'user-tesista-2',
    destino_rol: 'Biblioteca Central',
    origenRol: 'Tesista',
    destinoRol: 'Biblioteca Central',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Entrega de Ejemplar Digital Empastado y CD-ROM para Repositorio ALICIA',
    mensaje: 'Se entrega copia digital final y metadatos validados para emisión de la Constancia Oficial de Repositorio Institucional.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-b2',
    fecha: '2026-11-05 10:00:00',
    prioridad: 'NORMAL'
  },
  {
    id: 'std-notif-005c',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Biblioteca Central',
    origen_nombre: 'Lic. Rosa María Sánchez Cuya',
    remitente_usuario_id: 'user-biblio-1',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Biblioteca Central',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'CONSTANCIA',
    canal: 'Ambos',
    asunto: 'Constancia de Repositorio Institucional N° CR-2026-0142: Publicación en ALICIA/RENATI',
    mensaje: 'Se emite la Constancia Oficial de Repositorio Institucional. Metadatos validados y tesis depositada con identificador handle institucional.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'actividad-ui-9',
    fecha: '2026-11-06 16:30:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-005d',
    expediente_id: 'exp-undc-2026-002',
    codigo_std: 'STD-2026-00389',
    origen_rol: 'Biblioteca Central',
    origen_nombre: 'Lic. Rosa María Sánchez Cuya',
    remitente_usuario_id: 'user-biblio-1',
    destino_rol: 'Tesista',
    destinatario_usuario_id: 'user-tesista-2',
    origenRol: 'Biblioteca Central',
    destinoRol: 'Tesista',
    tipo_documento: 'CONSTANCIA',
    canal: 'Ambos',
    asunto: 'Constancia Oficial de Repositorio N° CR-2026-0142: Tesis Publicada en ALICIA/SUNEDU',
    mensaje: 'Su tesis ha sido indexada y depositada con éxito en el Repositorio Institucional Digital. Puede descargar su constancia con firma digital y código QR.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-t10',
    fecha: '2026-11-06 16:35:00',
    prioridad: 'ALTA'
  },

  // --- PROCESO 2: GESTIÓN DE FERIAS FINFO Y LOGÍSTICA SIAF ---
  {
    id: 'std-notif-006',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    destino_rol: 'OPP',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'OPP',
    tipo_documento: 'OFICIO',
    canal: 'STD',
    asunto: 'Derivación de Plan de Trabajo FINFO 2026 para Certificación Presupuestal en CEPLAN / Meta POI',
    mensaje: 'Se remite el Plan Anual FINFO 2026 con presupuesto estimado de S/ 45,200.00 para articulación a la Meta POI AOI00014500028 y Clasificador 2.3.2 7.11 99.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-opp1',
    fecha: '2026-11-02 10:00:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-007',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'OPP',
    origen_nombre: 'Econ. Roberto Carlos Benavente',
    destino_rol: 'Decanato',
    origenRol: 'OPP',
    destinoRol: 'Decanato',
    tipo_documento: 'INFORME_TECNICO',
    canal: 'Ambos',
    asunto: 'Certificación Presupuestal Favorable CEPLAN N° CERT-OPP-2026-001248 - Feria FINFO 2026',
    mensaje: 'OPP emite OPINIÓN TÉCNICA FAVORABLE con marco presupuestal acreditado en CEPLAN por S/ 45,200.00. Se deriva a Decanato para emisión de Resolución Decanal.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-d5',
    fecha: '2026-11-03 14:15:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-008',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Decanato',
    origen_nombre: 'Dr. Fernando Morales Bustamante',
    remitente_usuario_id: 'user-decano-1',
    destino_rol: 'DGA',
    origenRol: 'Decanato',
    destinoRol: 'DGA',
    tipo_documento: 'RESOLUCION',
    canal: 'STD',
    asunto: 'RD-N°-0440-2026-UNDC/D: Aprobación de Plan de Trabajo FINFO y Autorización de Contratación Logística',
    mensaje: 'Decanato aprueba el Plan Anual FINFO 2026 y dispone que la DGA y Abastecimiento efectúen los actos preparatorios y contrataciones según TDR.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-dga1',
    fecha: '2026-11-04 09:45:00',
    prioridad: 'URGENTE',
    documento_nombre: 'RD_0440_2026_FINFO.pdf',
    documento_url: buildMinimalInstitutionalPdfDataUrl(
      'RD N 0440-2026-UNDC-D - Aprobacion Plan de Trabajo FINFO 2026',
      'STD-2026-FINFO-01 - Autorizacion de Contratacion Logistica'
    )
  },
  {
    id: 'std-notif-008b',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'DGA',
    origen_nombre: 'Lic. Administrador DGA - UNDC',
    destino_rol: 'Oficina de Abastecimiento',
    origenRol: 'DGA',
    destinoRol: 'Oficina de Abastecimiento',
    tipo_documento: 'OFICIO',
    canal: 'STD',
    asunto: 'Proveído DGA N° 045-2026: Disponer Contratación y Estudio de Mercado para Feria FINFO',
    mensaje: 'En cumplimiento de la RD-0440-2026, se dispone a la Oficina de Abastecimiento efectuar el estudio de mercado y cotización de stands y logística.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-ab1',
    fecha: '2026-11-04 15:00:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-009',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    destino_rol: 'Oficina de Abastecimiento',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'Oficina de Abastecimiento',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Requerimiento Logístico TDR-LOG-FINFO-2026-001: Stands, Sonido, Merchandising y Premiación',
    mensaje: 'Se remiten los Términos de Referencia con visto bueno de DGA por el valor estimado de S/ 8,500.00 para estudio de mercado y cotización de postores con RNP.',
    leido: true,
    leidoPorDestino: true,
    moduloDestinoId: 'paso-ab1',
    fecha: '2026-11-05 11:20:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-010',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Oficina de Abastecimiento',
    origen_nombre: 'Lic. Javier Miranda Castro',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Oficina de Abastecimiento',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'OFICIO',
    canal: 'Ambos',
    asunto: 'Adjudicación y Notificación de Orden de Servicio N° OCS-2026-001842 - Proveedor RNP Ganador',
    mensaje: 'Se adjudicó la contratación a Logística & Eventos Cañete S.A.C. por S/ 8,500.00 tras evaluación de 3 cotizaciones. Proveedor iniciará montaje.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'actividad-f4',
    fecha: '2026-11-07 15:30:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-011',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Unidad de Investigación',
    origen_nombre: 'Dra. Elizabeth Ramos Huamán',
    destino_rol: 'Contabilidad / Tesorería',
    origenRol: 'Unidad de Investigación',
    destinoRol: 'Contabilidad / Tesorería',
    tipo_documento: 'INFORME_TECNICO',
    canal: 'STD',
    asunto: 'Informe de Conformidad de Prestación Logística N° INF-CONF-015-2026-UI/UNDC para Devengado',
    mensaje: 'Conformidad técnica plena otorgada tras verificación de stands, audio y merchandising en campus San Luis. Se deriva para fase de Devengado en SIAF.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'paso-tes2',
    fecha: '2026-11-08 17:00:00',
    prioridad: 'URGENTE'
  },
  {
    id: 'std-notif-012',
    codigo_std: 'STD-2026-FINFO-01',
    origen_rol: 'Contabilidad / Tesorería',
    origen_nombre: 'C.P.C. Patricia Mendoza Cuya',
    destino_rol: 'Unidad de Investigación',
    origenRol: 'Contabilidad / Tesorería',
    destinoRol: 'Unidad de Investigación',
    tipo_documento: 'CONSTANCIA',
    canal: 'Ambos',
    asunto: 'Liquidación Financiera y Pago Efectuado en SIAF-SP N° 00004589 - FINFO 2026',
    mensaje: 'Se procesaron exitosamente las fases de Compromiso, Devengado, Girado (Comprobante CUT N° CP-2026-00389) y Pagado con abono interbancario CCI al proveedor. Expediente concluido al 100%.',
    leido: false,
    leidoPorDestino: false,
    moduloDestinoId: 'actividad-f5',
    fecha: '2026-11-09 11:30:00',
    prioridad: 'ALTA'
  }
];

export const INITIAL_FERIAS_FINFO: FeriaFinfoLogistica[] = [
  {
    id: 'finfo-2026',
    nombre_feria: 'VII Feria de Investigación, Innovación y Emprendimiento (FINFO 2026)',
    edicion: 'VII Edición Anual',
    ano: 2026,
    sede: 'Campus Universitario San Luis - UNDC Cañete',
    actividad_actual_finfo: 9,
    plan_trabajo_estado: 'APROBADO_DECANATO',
    plan_trabajo_detalle: {
      codigo_plan: 'PLAN-FINFO-2026-UI-FIA',
      nombre_feria: 'VII Feria de Investigación, Innovación y Emprendimiento (FINFO 2026)',
      edicion: 'VII Edición Anual',
      ano: 2026,
      sede: 'Campus Universitario San Luis - UNDC Cañete',
      fecha_inicio: '2026-11-20',
      fecha_fin: '2026-11-21',
      objetivos: [
        'Difundir los resultados de las tesis sobresalientes y proyectos de investigación formativa de los estudiantes de la UNDC.',
        'Fomentar la transferencia tecnológica y la innovación aplicada en beneficio de la provincia de Cañete y la región Lima Sur.',
        'Vincular a los estudiantes con empresas agroindustriales, gremios turísticos y entidades públicas del valle de Cañete.'
      ],
      publico_objetivo: 'Estudiantes de pregrado, tesistas, docentes Renacyt, investigadores invitados y comunidad cañetana.',
      presupuesto_estimado_total: 48500.00,
      desglose_presupuesto: [
        { rubro: 'Alquiler de 30 Stands Modulares Octanorm', monto: 18000.00, descripcion: 'Stands equipados con iluminación LED, counter y panel' },
        { rubro: 'Equipamiento Audiovisual y Pantalla LED', monto: 12500.00, descripcion: 'Sistema line-array, microfonía y pantalla 4x2.5m P2.9' },
        { rubro: 'Publicidad, Banners y Credenciales QR', monto: 5200.00, descripcion: 'Gigantografías, banderolas, tótem y 400 credenciales' },
        { rubro: 'Refrigerios para Ponentes y Jurados', monto: 4500.00, descripcion: 'Coffee break para 50 investigadores y evaluadores externos' },
        { rubro: 'Premios e Incentivos a Ganadores', monto: 8300.00, descripcion: 'Trofeos de cristal, medallas doradas y diplomas con foil de oro' }
      ],
      comision_organizadora: [
        { cargo: 'Presidenta de Comisión', responsable: 'Dra. Elizabeth Ramos Huamán (Directora UI)' },
        { cargo: 'Coordinador General', responsable: 'Dr. Manuel Antonio Zegarra Cuya' },
        { cargo: 'Secretaría Técnica', responsable: 'Mg. Ana Belén Solano Vera' }
      ],
      fecha_elaboracion: '2026-10-10'
    },
    presupuesto_ceplan_opp: {
      monto: 48500.00,
      estado: 'APROBADO',
      codigo_poi: 'POI-2026-META-0045-UNDC',
      observacion_opp: 'Presupuesto validado bajo el Plan Operativo Institucional 2026 y Directiva de Ferias Científicas SUNEDU.'
    },
    certificacion_opp_data: {
      numero_certificacion: 'CERT-OPP-2026-001248',
      fecha: '2026-10-18',
      meta_poi: 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa',
      codigo_poi: 'POI-2026-META-0045-UNDC',
      actividad_operativa: 'AOI00014500028 - Organización de Ferias Científicas y Tecnológicas',
      clasificador_gasto: '2.3.2 7.11 99 - Servicios Diversos de Apoyo Logístico',
      fuente_financiamiento: 'Recursos Ordinarios (RO) y RDR',
      monto_aprobado: 48500.00,
      observaciones: 'Cuenta con disponibilidad presupuestal plena en el marco del POI 2026 y la programación multianual de inversiones.',
      responsable_opp: 'Econ. Roberto Carlos Benavente (Jefe OPP)'
    },
    resolucion_decanato: 'RD-N°-0440-2026-UNDC/D',
    resolucion_finfo_data: {
      numero_resolucion: 'RD-N°-0440-2026-UNDC/D',
      tipo: 'FINFO',
      fecha_emision: '2026-10-24',
      visto: 'El Plan de Trabajo de la VII Feria FINFO 2026 y el Informe de Disponibilidad Presupuestal N° CERT-OPP-2026-001248.',
      considerando: [
        'Que la Ley Universitaria N° 30220 establece como fin esencial de la universidad la investigación y difusión del conocimiento.',
        'Que la OPP certifica la disponibilidad de recursos en la Meta POI 0045 por el importe de S/ 48,500.00.'
      ],
      se_resuelve: [
        'APROBAR el Plan de Trabajo de la VII Feria de Investigación, Innovación y Emprendimiento (FINFO 2026).',
        'AUTORIZAR a la Dirección General de Administración a ejecutar los actos de contratación logística requeridos conforme a ley.',
        'DESIGNAR a la Comisión Organizadora presidida por la Directora de la Unidad de Investigación.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: 'QR-UNDC-RD-0440-2026-FINFO'
    },
    requerimiento_tdr_poi: {
      codigo_tdr: 'TDR-LOG-FINFO-2026-001',
      meta_poi: 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa',
      items_requeridos: [
        'Servicio de alquiler de 30 stands modulares de aluminio y banners institucionales',
        'Impresión de 80 pósteres científicos formato A0 foam',
        'Servicio de amplificación, streaming HD y pantallas LED para ponencias magistrales',
        'Kits de bienvenida ecológicos para 400 tesistas y docentes investigadores',
        'Servicio de catering y coffee break para jurados externos Renacyt'
      ],
      estado: 'VALIDADO_DGA'
    },
    tdr_detalle_data: {
      codigo_tdr: 'TDR-LOG-FINFO-2026-001',
      fecha_elaboracion: '2026-10-28',
      area_usuaria: 'Unidad de Investigación — FIA/UNDC',
      meta_poi: 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa',
      objeto_contratacion: 'Contratación del Servicio Integral de Soporte Logístico, Equipamiento y Ambientación para la VII Feria FINFO 2026',
      plazo_ejecucion_dias: 2,
      items: [
        { id: 'item-1', item: 'Alquiler de 30 Stands Modulares Octanorm', unidad_medida: 'UNIDAD', cantidad: 30, especificaciones: '3x2m con counter, panel posterior, luminaria LED blanca y toma corriente', precio_unitario_estimado: 560.00 },
        { id: 'item-2', item: 'Sistema Audiovisual y Pantalla LED P2.9', unidad_medida: 'SERVICIO', cantidad: 1, especificaciones: 'Pantalla LED 4x2.5m, audio line-array, 4 micrófonos inalámbricos y consola digital', precio_unitario_estimado: 12500.00 },
        { id: 'item-3', item: 'Material Publicitario y 400 Credenciales QR', unidad_medida: 'LOTE', cantidad: 1, especificaciones: 'Tótem de ingreso 4x2m, 2 banderolas tipo gota y 400 credenciales plastificadas con cordón institucional', precio_unitario_estimado: 4100.00 },
        { id: 'item-4', item: 'Coffee Break para 50 Evaluadores', unidad_medida: 'RACIONES', cantidad: 100, especificaciones: 'Bocaditos salados, dulces de Cañete, café pasado y bebidas frías en 2 turnos diarios', precio_unitario_estimado: 35.00 },
        { id: 'item-5', item: 'Premios, Trofeos y Medallas de Honor', unidad_medida: 'JUEGOS', cantidad: 12, especificaciones: 'Trofeos de cristal óptico grabado láser y medallas doradas con cinta institucional', precio_unitario_estimado: 700.00 }
      ],
      lugar_entrega: 'Campus Universitario San Luis, San Vicente de Cañete',
      forma_pago: 'Pago único en soles tras emisión de Conformidad Técnica de la Unidad de Investigación',
      responsable_requerimiento: 'Dra. Elizabeth Ramos Huamán (Directora UI)'
    },
    orden_compra_servicio: {
      numero_orden: 'OCS-2026-001842',
      tipo: 'SERVICIO',
      proveedor: 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.',
      monto: 45200.00,
      estado: 'ATENDIDA'
    },
    orden_servicio_data: {
      numero_orden: 'OCS-2026-001842',
      tipo: 'SERVICIO',
      fecha_emision: '2026-11-02',
      proveedor_razon_social: 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.',
      proveedor_ruc: '20608945123',
      proveedor_rnp: 'RNP-VIGENTE-78451',
      monto_total: 45200.00,
      referencia_tdr: 'TDR-LOG-FINFO-2026-001',
      certificacion_presupuestal: 'CERT-OPP-2026-001248',
      jefe_abastecimiento: 'Lic. Javier Miranda Castro (Jefe Abastecimiento DGA)',
      condicion_pago: 'A los 10 días calendario tras presentación de factura y conformidad técnica'
    },
    conformidad_unidad: {
      emitida: true,
      fecha: '2026-11-05',
      informe_url: buildMinimalInstitutionalPdfDataUrl(
        'Informe de Conformidad Tecnica INF-CONF-015-2026-UI-UNDC',
        'Feria FINFO 2026 - Unidad de Investigacion UNDC'
      )
    },
    conformidad_ui_data: {
      numero_informe: 'INF-CONF-015-2026-UI/UNDC',
      fecha_emision: '2026-11-05',
      orden_servicio_numero: 'OCS-2026-001842',
      proveedor: 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.',
      monto: 45200.00,
      detalles_verificados: [
        'Instalación oportuna de los 30 stands modulares 24 horas antes del inicio del evento.',
        'Operatividad al 100% de la pantalla LED y audio durante las 16 ponencias magistrales.',
        'Entrega conforme de las 400 credenciales institucionales y el material publicitario.',
        'Servicio de refrigerio atendido en los horarios programados sin observaciones.',
        'Entrega de los 12 trofeos y medallas en la ceremonia solemne de clausura.'
      ],
      conclusiones: 'La empresa proveedora cumplió a cabalidad con las especificaciones técnicas estipuladas en los Términos de Referencia. Se otorga la CONFORMIDAD TÉCNICA DE PRESTACIÓN.',
      directora_unidad: 'Dra. Elizabeth Ramos Huamán'
    },
    estado_pago_siaf: 'DEVENGADO',
    siaf_expediente_data: {
      numero_expediente_siaf: 'SIAF N° 00004589-2026',
      ano: 2026,
      unidad_ejecutora: '001 UNIVERSIDAD NACIONAL DE CAÑETE (PLIEGO 542)',
      fase_actual: 'DEVENGADO',
      fase_compromiso: {
        fecha: '2026-11-03',
        monto: 45200.00,
        documento: 'Orden de Servicio N° OCS-2026-001842',
        estado: 'APROBADO'
      },
      fase_devengado: {
        fecha: '2026-11-06',
        monto: 45200.00,
        documento: 'Factura Electrónica E001-0004589 + Informe Conformidad N° 015-2026-UI',
        estado: 'APROBADO'
      },
      fase_girado: {
        fecha: '2026-11-08',
        monto: 45200.00,
        comprobante_pago: 'Comprobante de Pago SIAF N° 00002148',
        banco: 'Banco de la Nación - Cuenta Única del Tesoro (CUT)',
        estado: 'PENDIENTE'
      },
      fase_pagado: {
        fecha: '2026-11-09',
        monto: 45200.00,
        constancia_transferencia: 'Constancia CCI Operación N° 78945120',
        estado: 'PENDIENTE'
      }
    }
  }
];

