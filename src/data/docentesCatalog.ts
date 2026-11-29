export interface DocenteInvestigador {
  id: string;
  usuario_id?: string;
  nombre: string;
  email: string;
  dni: string;
  orcid?: string;
  categoria: 'Principal' | 'Asociado' | 'Auxiliar';
  dedicacion: 'Exclusiva' | 'Tiempo Completo' | 'Tiempo Parcial';
  facultad: string;
  escuela: string;
  especialidad?: string;
  renacyt: boolean;
  es_renacyt?: boolean;
  renacyt_nivel?: 'Investigador Distinguido' | 'Nivel I' | 'Nivel II' | 'Nivel III' | 'Nivel IV';
  renacyt_codigo?: string;
  codigo_renacyt?: string;
  lineas_especialidad: string[];
  asesorias_activas: number;
  jurados_activos: number;
  tope_asesorias?: number;
  tope_jurados?: number;
  disponible: boolean;
  motivo_indisponibilidad?: string;
}

export const CATALOGO_DOCENTES_UNDC: DocenteInvestigador[] = [
  {
    id: 'doc-001',
    usuario_id: 'user-asesor-1',
    nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    email: 'victor.sanchez@undc.edu.pe',
    dni: '21854963',
    orcid: '0000-0002-4819-3301',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Inteligencia Artificial, Deep Learning y Visión Computacional',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel I',
    renacyt_codigo: 'P004521',
    codigo_renacyt: 'P004521',
    lineas_especialidad: [
      'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
      'Visión por Computadora y Redes Neuronales Móviles',
      'Optimización de Sistemas y Algoritmos Genéticos'
    ],
    asesorias_activas: 2,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-002',
    usuario_id: 'user-jurado-pres',
    nombre: 'Dr. Roberto Carlos Flores Díaz',
    email: 'roberto.flores@undc.edu.pe',
    dni: '15487962',
    orcid: '0000-0001-9921-7742',
    categoria: 'Principal',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Arquitectura de Software, Sistemas Distribuidos y Ciudades Inteligentes',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel II',
    renacyt_codigo: 'P007812',
    codigo_renacyt: 'P007812',
    lineas_especialidad: [
      'Sistemas de Información Geográfica y Ciudades Inteligentes',
      'Procesamiento Digital de Señales e IoT en la Industria'
    ],
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-003',
    usuario_id: 'user-jurado-sec',
    nombre: 'Mg. Ana Belén Solano Vera',
    email: 'ana.solano@undc.edu.pe',
    dni: '44521789',
    orcid: '0000-0003-1129-8840',
    categoria: 'Asociado',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Ciberseguridad, Ingeniería de Datos y Gobernanza TI',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel III',
    renacyt_codigo: 'P009634',
    codigo_renacyt: 'P009634',
    lineas_especialidad: [
      'Ciberseguridad y Gestión de Riesgos de la Información',
      'Ingeniería de Software Orientada a Servicios y Microservicios'
    ],
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-004',
    usuario_id: 'user-jurado-voc',
    nombre: 'Dr. Jorge Luis Carrión Prado',
    email: 'jorge.carrion@undc.edu.pe',
    dni: '10258963',
    orcid: '0000-0002-7731-1904',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Ciencia de Datos, IoT y Análisis Predictivo en Agroindustria',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel I',
    renacyt_codigo: 'P001290',
    codigo_renacyt: 'P001290',
    lineas_especialidad: [
      'Ciencia de Datos y Análisis Predictivo en Sistemas de Producción',
      'Modelamiento Matemático y Simulación'
    ],
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-005',
    usuario_id: 'user-jurado-acc1',
    nombre: 'Mg. Carmen Rosa Quispe Flores',
    email: 'carmen.quispe@undc.edu.pe',
    dni: '47852136',
    orcid: '0000-0002-6612-5509',
    categoria: 'Auxiliar',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Computación en la Nube, Arquitecturas Serverless y UX/UI',
    renacyt: false,
    es_renacyt: false,
    lineas_especialidad: [
      'Computación en la Nube y Arquitecturas Serverless',
      'Desarrollo Web y Experiencia de Usuario (UX/UI)'
    ],
    asesorias_activas: 1,
    jurados_activos: 1,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-006',
    usuario_id: 'user-unidad-1',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    email: 'unidad.investigacion@undc.edu.pe',
    dni: '09854712',
    orcid: '0000-0001-5540-9211',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Dirección de Investigación UNDC',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Metodología de la Investigación Científica y Gestión de Innovación',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Investigador Distinguido',
    renacyt_codigo: 'P000104',
    codigo_renacyt: 'P000104',
    lineas_especialidad: [
      'Gestión de la Innovación, Transferencia Tecnológica y Políticas de CTI',
      'Vigilancia Tecnológica y Propiedad Intelectual'
    ],
    asesorias_activas: 1,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-007',
    usuario_id: 'user-jurado-aux1',
    nombre: 'Mg. Luis Alberto Quispe Lévano',
    email: 'luis.quispe@undc.edu.pe',
    dni: '45896314',
    orcid: '0000-0003-8821-4402',
    categoria: 'Auxiliar',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Desarrollo de Aplicaciones Web, Cloud Computing y DevOps',
    renacyt: false,
    es_renacyt: false,
    renacyt_codigo: 'P0104921',
    codigo_renacyt: 'P0104921',
    lineas_especialidad: [
      'Desarrollo de Aplicaciones Web y DevOps',
      'Transformación Digital y Madurez Tecnológica en Pymes de Cañete'
    ],
    asesorias_activas: 1,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: false,
    motivo_indisponibilidad: 'Licencia académica por capacitación RCU-N°-148-2026-UNDC'
  },
  {
    id: 'doc-008',
    usuario_id: 'user-comite-1',
    nombre: 'Dr. Manuel Antonio Zegarra Cuya',
    email: 'comite.investigacion@undc.edu.pe',
    dni: '21457896',
    orcid: '0000-0001-8420-6193',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Optimización de Sistemas, Metaheurísticas y Logística Inteligente',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel II',
    renacyt_codigo: 'P006318',
    codigo_renacyt: 'P006318',
    lineas_especialidad: [
      'Optimización de Sistemas y Ciudades Inteligentes',
      'Algoritmos bio-inspirados y metaheurísticas en logística urbana'
    ],
    asesorias_activas: 0,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  },
  {
    id: 'doc-009',
    usuario_id: 'user-jurado-voc2',
    nombre: 'Dr. Andrés Mendoza Chumpitaz',
    email: 'andres.mendoza@undc.edu.pe',
    dni: '15963248',
    orcid: '0000-0002-3194-7720',
    categoria: 'Asociado',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ciencias Empresariales',
    escuela: 'Administración',
    especialidad: 'Gestión Tecnológica, Cadena de Suministros y Economía Circular',
    renacyt: true,
    es_renacyt: true,
    renacyt_nivel: 'Nivel III',
    renacyt_codigo: 'P008415',
    codigo_renacyt: 'P008415',
    lineas_especialidad: [
      'Gestión Tecnológica, Cadena de Suministros y Pymes',
      'Logística Inversa y Economía Circular en Agroindustria'
    ],
    asesorias_activas: 0,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true
  }
];

export interface LineaInvestigacionUNDC {
  id: string;
  nombre: string;
  facultad: string;
  sublineas: string[];
}

export const LINEAS_INVESTIGACION_UNDC: LineaInvestigacionUNDC[] = [
  {
    id: 'lin-01',
    nombre: 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
    facultad: 'Facultad de Ingeniería',
    sublineas: [
      'Visión por Computadora aplicada a Cultivos del Valle de Cañete',
      'Modelos predictivos de rendimiento hídrico y plagas',
      'Despliegue de Deep Learning en Dispositivos Edge / IoT',
      'Sistemas de Trazabilidad y Blockchain en Agroexportación'
    ]
  },
  {
    id: 'lin-02',
    nombre: 'Optimización de Sistemas y Ciudades Inteligentes',
    facultad: 'Facultad de Ingeniería',
    sublineas: [
      'Algoritmos bio-inspirados y metaheurísticas en logística urbana',
      'Gestión Inteligente de Residuos Sólidos y Tránsito Vehicular',
      'Sistemas de Información Geográfica (SIG) y Teledetección',
      'Eficiencia Energética y Redes Eléctricas Inteligentes'
    ]
  },
  {
    id: 'lin-03',
    nombre: 'Gestión Tecnológica, Cadena de Suministros y Pymes',
    facultad: 'Facultad de Ciencias Empresariales',
    sublineas: [
      'Transformación Digital y Madurez Tecnológica en Pymes de Cañete',
      'Logística Inversa y Economía Circular en Agroindustria',
      'Comercio Electrónico y Ecosistemas Fintech en el Ámbito Rural'
    ]
  }
];

