export interface DocenteInvestigador {
  id: string;
  nombre: string;
  email: string;
  dni: string;
  categoria: 'Principal' | 'Asociado' | 'Auxiliar';
  dedicacion: 'Exclusiva' | 'Tiempo Completo' | 'Tiempo Parcial';
  facultad: string;
  escuela: string;
  renacyt: boolean;
  renacyt_nivel?: 'Investigador Distinguido' | 'Nivel I' | 'Nivel II' | 'Nivel III' | 'Nivel IV';
  renacyt_codigo?: string;
  lineas_especialidad: string[];
  asesorias_activas: number;
  jurados_activos: number;
}

export const CATALOGO_DOCENTES_UNDC: DocenteInvestigador[] = [
  {
    id: 'doc-001',
    nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    email: 'victor.sanchez@undc.edu.pe',
    dni: '21854963',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: true,
    renacyt_nivel: 'Nivel I',
    renacyt_codigo: 'P004521',
    lineas_especialidad: [
      'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
      'Visión por Computadora y Redes Neuronales Móviles',
      'Optimización de Sistemas y Algoritmos Genéticos'
    ],
    asesorias_activas: 3,
    jurados_activos: 2
  },
  {
    id: 'doc-002',
    nombre: 'Dr. Roberto Carlos Flores Díaz',
    email: 'roberto.flores@undc.edu.pe',
    dni: '15487962',
    categoria: 'Principal',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: true,
    renacyt_nivel: 'Nivel II',
    renacyt_codigo: 'P007812',
    lineas_especialidad: [
      'Sistemas de Información Geográfica y Ciudades Inteligentes',
      'Procesamiento Digital de Señales e IoT en la Industria'
    ],
    asesorias_activas: 2,
    jurados_activos: 4
  },
  {
    id: 'doc-003',
    nombre: 'Mg. Ana Belén Solano Vera',
    email: 'ana.solano@undc.edu.pe',
    dni: '44521789',
    categoria: 'Asociado',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: true,
    renacyt_nivel: 'Nivel III',
    renacyt_codigo: 'P009634',
    lineas_especialidad: [
      'Ciberseguridad y Gestión de Riesgos de la Información',
      'Ingeniería de Software Orientada a Servicios y Microservicios'
    ],
    asesorias_activas: 2,
    jurados_activos: 3
  },
  {
    id: 'doc-004',
    nombre: 'Dr. Jorge Luis Carrión Prado',
    email: 'jorge.carrion@undc.edu.pe',
    dni: '10258963',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: true,
    renacyt_nivel: 'Nivel I',
    renacyt_codigo: 'P001290',
    lineas_especialidad: [
      'Ciencia de Datos y Análisis Predictivo en Sistemas de Producción',
      'Modelamiento Matemático y Simulación'
    ],
    asesorias_activas: 4,
    jurados_activos: 2
  },
  {
    id: 'doc-005',
    nombre: 'Mg. Carmen Rosa Quispe Flores',
    email: 'carmen.quispe@undc.edu.pe',
    dni: '47852136',
    categoria: 'Auxiliar',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: false,
    lineas_especialidad: [
      'Computación en la Nube y Arquitecturas Serverless',
      'Desarrollo Web y Experiencia de Usuario (UX/UI)'
    ],
    asesorias_activas: 1,
    jurados_activos: 2
  },
  {
    id: 'doc-006',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    email: 'unidad.investigacion@undc.edu.pe',
    dni: '09854712',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Dirección de Investigación UNDC',
    escuela: 'Ingeniería de Sistemas e Informática',
    renacyt: true,
    renacyt_nivel: 'Investigador Distinguido',
    renacyt_codigo: 'P000104',
    lineas_especialidad: [
      'Gestión de la Innovación, Transferencia Tecnológica y Políticas de CTI',
      'Vigilancia Tecnológica y Propiedad Intelectual'
    ],
    asesorias_activas: 2,
    jurados_activos: 1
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

