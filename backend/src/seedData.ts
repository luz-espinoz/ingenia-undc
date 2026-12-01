// Datos semilla iniciales del Sistema INGENIA UNDC / GEDIPI
function buildSeedPdfDataUrl(title: string, subtitle = 'Expediente Oficial INGENIA UNDC - UNDC'): string {
  const toAsciiPdf = (raw: string) =>
    String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .slice(0, 95);

  const safeTitle = toAsciiPdf(title);
  const safeSub = toAsciiPdf(subtitle);
  const streamContent = [
    'BT',
    '/F1 13 Tf',
    '54 750 Td',
    '(UNIVERSIDAD NACIONAL DE CANETE - PLATAFORMA INGENIA UNDC) Tj',
    '0 -24 Td',
    '/F1 11 Tf',
    `(${safeTitle}) Tj`,
    '0 -18 Td',
    '/F1 9 Tf',
    `(${safeSub}) Tj`,
    '0 -22 Td',
    '(Documento PDF binario institucional verificado - RCU N 068-2026-UNDC) Tj',
    'ET'
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return `data:application/pdf;base64,${Buffer.from(pdf, 'latin1').toString('base64')}`;
}

export const INITIAL_USERS = [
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
    id: 'user-tesista-3',
    nombre: 'Bach. Marco Antonio Huapaya Candela',
    email: 'marco.huapaya@undc.edu.pe',
    rol: 'Tesista',
    facultad: 'Facultad de Ciencias Empresariales',
    escuela_profesional: 'Administración',
    codigo_universitario: '202030419',
    dni: '71458963',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Egresado Tesista'
  },
  {
    id: 'user-asesor-2',
    nombre: 'Dra. Elizabeth Ramos Huamán (Asesora)',
    email: 'elizabeth.ramos.asesora@undc.edu.pe',
    rol: 'Asesor / Coasesor',
    facultad: 'Facultad de Ingeniería',
    estado_gedipi: 'ACTIVO',
    cargo_especifico: 'Docente Principal Renacyt - Asesora'
  },
  {
    id: 'user-unidad-1',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    email: 'unidad.investigacion@undc.edu.pe',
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

export const INITIAL_SOLICITUDES_USUARIO = [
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
    observaciones: 'Egresado con 220 créditos aprobados. Solicita cuenta INGENIA UNDC para iniciar Etapa 1.'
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
    observaciones: 'Aprobado por Dirección de Unidad de Investigación.'
  }
];

export const INITIAL_EXPEDIENTES = [
  {
    id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    tesista_id: 'user-tesista-1',
    tesista_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    asesor_id: 'user-asesor-1',
    asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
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
    formato_a1_url: buildSeedPdfDataUrl('Formato A1 - Carlos Alberto Mendoza Vega', 'STD-2026-00412 - Facultad de Ingenieria UNDC'),
    fut_url: buildSeedPdfDataUrl('FUT Solicitud Designacion de Jurado - 00412', 'STD-2026-00412 - Mesa de Partes UNDC'),
    proyecto_url: buildSeedPdfDataUrl('Proyecto de Tesis Aprobado - Carlos Mendoza', 'STD-2026-00412 - RD N 0238-2026-FI-UNDC'),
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
    formato_a1_url: buildSeedPdfDataUrl('Formato A1 - Fiorella Stephany Quispe Levano', 'STD-2026-00389 - Facultad de Ingenieria UNDC'),
    proyecto_url: buildSeedPdfDataUrl('Proyecto de Tesis Final - Fiorella Quispe', 'STD-2026-00389 - RD N 0140-2026-FI-UNDC'),
    informe_final_url: buildSeedPdfDataUrl('Informe Final de Tesis Sustentado - Fiorella Quispe', 'STD-2026-00389 - Aprobado con Excelencia (18.5)'),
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
    comentarios_recientes: 'Sustentación aprobada con Excelencia (18.5) el 04 de Noviembre. Jurados firmaron Hoja de Conformidad. Habilitado para solicitar inclusión en Repositorio Institucional.'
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
    formato_a1_url: buildSeedPdfDataUrl('Formato A1 - Marco Antonio Huapaya Candela', 'STD-2026-00445 - Ciencias Empresariales UNDC'),
    proyecto_url: buildSeedPdfDataUrl('Proyecto de Tesis con Visto Bueno - Marco Huapaya', 'STD-2026-00445 - Ciencias Empresariales UNDC'),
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
    comentarios_recientes: 'Propuesta registrada en INGENIA UNDC. Pendiente verificación de duplicidad con BOT INGENIA UNDC y pase a STD.'
  }
];

export const INITIAL_JURADOS = [
  {
    id: 'jur-001',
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
      'Asegurar el cumplimiento estricto del cronograma de 3 informes de 90 días en la plataforma INGENIA UNDC.'
    ],
    fecha_asignacion: '2026-09-28'
  },
  {
    id: 'jur-002',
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

export const INITIAL_INFORMES_PARCIALES = [
  {
    id: 'inf-parc-001-1',
    expediente_id: 'exp-undc-2026-001',
    numero_informe: 1,
    plazo_dias: 90,
    archivo_url: buildSeedPdfDataUrl('Informe Parcial 1 (90 dias) - Carlos Mendoza', 'STD-2026-00412 - Avance Experimental 35% Aprobado'),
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
    archivo_url: buildSeedPdfDataUrl('Informe Parcial 2 (180 dias) - Carlos Mendoza', 'STD-2026-00412 - Avance Experimental 65% En Revision'),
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

export const INITIAL_SUSTENTACIONES = [
  {
    id: 'sust-002',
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
    id: 'sust-001',
    expediente_id: 'exp-undc-2026-001',
    aptitud_jurado: 'PENDIENTE',
    pago_tasas_validado: false,
    hoja_conformidad_firmada: false
  }
];

export const INITIAL_STD_NOTIFICACIONES = [
  {
    id: 'std-notif-000',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00105',
    origen_rol: 'Tesista',
    origen_nombre: 'Bach. Carlos Alberto Mendoza Vega',
    remitente_usuario_id: 'user-tesista-1',
    destino_rol: 'Unidad de Investigación',
    tipo_documento: 'SOLICITUD',
    canal: 'Correo Electrónico',
    asunto: 'Solicitud de Creación de Usuario en la Plataforma INGENIA UNDC — Bach. Carlos Mendoza',
    mensaje: 'El egresado solicita apertura de cuenta y credenciales institucionales para iniciar trámite de titulación profesional.',
    leido: true,
    fecha: '2026-09-08 09:15:00',
    prioridad: 'ALTA'
  },
  {
    id: 'std-notif-001',
    expediente_id: 'exp-undc-2026-001',
    codigo_std: 'STD-2026-00412',
    origen_rol: 'Mesa de Partes (STD)',
    origen_nombre: 'Lic. Juana María Valdivia Cruz',
    destino_rol: 'Unidad de Investigación',
    tipo_documento: 'SOLICITUD',
    canal: 'STD',
    asunto: 'Ingreso de Formato A1 y FUT para Designación de Asesor - Bach. Carlos Mendoza',
    mensaje: 'Se remite el expediente STD-2026-00412 con Formato A1 visado por Mesa de Partes para evaluación de requisitos y emisión de Informe Técnico por la Unidad.',
    leido: true,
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
    tipo_documento: 'INFORME_TECNICO',
    canal: 'Ambos',
    asunto: 'Informe Técnico N° 082-2026-UI-FIA/UNDC: Procedencia de Asesoría de Tesis',
    mensaje: 'Se declara PROCEDENTE la designación del Dr. Víctor Sánchez Paredes como asesor principal tras validación del BOT INGENIA UNDC (0% duplicidad). Se eleva a Decanato.',
    leido: true,
    fecha: '2026-09-15 14:45:00',
    prioridad: 'ALTA'
  }
];

export const INITIAL_FERIAS_FINFO = [
  {
    id: 'feria-finfo-2026',
    codigo_feria: 'FINFO-2026-I',
    responsable_id: 'user-unidad-1',
    nombre_evento: 'VII Feria de Investigación, Innovación y Emprendimiento — FINFO 2026',
    presupuesto_estimado: 48500.0,
    viabilidad_ceplan: true,
    certificacion_presupuestal_opp: true,
    contador_reajustes_bucle4: 0,
    resolucion_decanato_finfo: 'RD-N°-0440-2026-UNDC/D',
    orden_servicio_nro: 'OCS-2026-001842',
    estado_siaf: 'DEVENGADO',
    actividad_actual: 9,
    estado_flujo: 'EN_EJECUCION_LOGISTICA',
    plan_trabajo_estado: 'APROBADO_DECANATO'
  }
];

export const CATALOGO_DOCENTES_UNDC = [
  {
    id: 'doc-001',
    usuario_id: 'user-asesor-1',
    nombre: 'Dr. Víctor Raúl Sánchez Paredes',
    dni: '21854963',
    email: 'victor.sanchez@undc.edu.pe',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Inteligencia Artificial, Deep Learning y Visión Computacional',
    codigo_renacyt: 'P004521',
    renacyt_codigo: 'P004521',
    renacyt_nivel: 'Nivel I',
    orcid: '0000-0002-4819-3301',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
      'Visión por Computadora y Redes Neuronales Móviles',
      'Optimización de Sistemas y Algoritmos Genéticos'
    ],
    carga_asesorias: 2,
    asesorias_activas: 2,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-002',
    usuario_id: 'user-jurado-pres',
    nombre: 'Dr. Roberto Carlos Flores Díaz',
    dni: '15487962',
    email: 'roberto.flores@undc.edu.pe',
    categoria: 'Principal',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Arquitectura de Software, Sistemas Distribuidos y Ciudades Inteligentes',
    codigo_renacyt: 'P007812',
    renacyt_codigo: 'P007812',
    renacyt_nivel: 'Nivel II',
    orcid: '0000-0001-9921-7742',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Sistemas de Información Geográfica y Ciudades Inteligentes',
      'Procesamiento Digital de Señales e IoT en la Industria'
    ],
    carga_asesorias: 1,
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-003',
    usuario_id: 'user-jurado-sec',
    nombre: 'Mg. Ana Belén Solano Vera',
    dni: '44521789',
    email: 'ana.solano@undc.edu.pe',
    categoria: 'Asociado',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Ciberseguridad, Ingeniería de Datos y Gobernanza TI',
    codigo_renacyt: 'P009634',
    renacyt_codigo: 'P009634',
    renacyt_nivel: 'Nivel III',
    orcid: '0000-0003-1129-8840',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Ciberseguridad y Gestión de Riesgos de la Información',
      'Ingeniería de Software Orientada a Servicios y Microservicios'
    ],
    carga_asesorias: 1,
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-004',
    usuario_id: 'user-jurado-voc',
    nombre: 'Dr. Jorge Luis Carrión Prado',
    dni: '10258963',
    email: 'jorge.carrion@undc.edu.pe',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Ciencia de Datos, IoT y Análisis Predictivo en Agroindustria',
    codigo_renacyt: 'P001290',
    renacyt_codigo: 'P001290',
    renacyt_nivel: 'Nivel I',
    orcid: '0000-0002-7731-1904',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Ciencia de Datos y Análisis Predictivo en Sistemas de Producción',
      'Modelamiento Matemático y Simulación'
    ],
    carga_asesorias: 1,
    asesorias_activas: 1,
    jurados_activos: 2,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-005',
    usuario_id: 'user-jurado-acc1',
    nombre: 'Mg. Carmen Rosa Quispe Flores',
    dni: '47852136',
    email: 'carmen.quispe@undc.edu.pe',
    categoria: 'Auxiliar',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Computación en la Nube, Arquitecturas Serverless y UX/UI',
    codigo_renacyt: null,
    renacyt_codigo: undefined,
    orcid: '0000-0002-6612-5509',
    es_renacyt: false,
    renacyt: false,
    lineas_especialidad: [
      'Computación en la Nube y Arquitecturas Serverless',
      'Desarrollo Web y Experiencia de Usuario (UX/UI)'
    ],
    carga_asesorias: 1,
    asesorias_activas: 1,
    jurados_activos: 1,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-006',
    usuario_id: 'user-unidad-1',
    nombre: 'Dra. Elizabeth Ramos Huamán',
    dni: '09854712',
    email: 'unidad.investigacion@undc.edu.pe',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Dirección de Investigación UNDC',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Metodología de la Investigación Científica y Gestión de Innovación',
    codigo_renacyt: 'P000104',
    renacyt_codigo: 'P000104',
    renacyt_nivel: 'Investigador Distinguido',
    orcid: '0000-0001-5540-9211',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Gestión de la Innovación, Transferencia Tecnológica y Políticas de CTI',
      'Vigilancia Tecnológica y Propiedad Intelectual'
    ],
    carga_asesorias: 1,
    asesorias_activas: 1,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-007',
    usuario_id: 'user-jurado-aux1',
    nombre: 'Mg. Luis Alberto Quispe Lévano',
    dni: '45896314',
    email: 'luis.quispe@undc.edu.pe',
    categoria: 'Auxiliar',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Desarrollo de Aplicaciones Web, Cloud Computing y DevOps',
    codigo_renacyt: 'P0104921',
    renacyt_codigo: 'P0104921',
    orcid: '0000-0003-8821-4402',
    es_renacyt: false,
    renacyt: false,
    lineas_especialidad: [
      'Desarrollo de Aplicaciones Web y DevOps',
      'Transformación Digital y Madurez Tecnológica en Pymes de Cañete'
    ],
    carga_asesorias: 1,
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
    dni: '21457896',
    email: 'comite.investigacion@undc.edu.pe',
    categoria: 'Principal',
    dedicacion: 'Exclusiva',
    facultad: 'Facultad de Ingeniería',
    escuela: 'Ingeniería de Sistemas e Informática',
    especialidad: 'Optimización de Sistemas, Metaheurísticas y Logística Inteligente',
    codigo_renacyt: 'P006318',
    renacyt_codigo: 'P006318',
    renacyt_nivel: 'Nivel II',
    orcid: '0000-0001-8420-6193',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Optimización de Sistemas y Ciudades Inteligentes',
      'Algoritmos bio-inspirados y metaheurísticas en logística urbana'
    ],
    carga_asesorias: 0,
    asesorias_activas: 0,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  },
  {
    id: 'doc-009',
    usuario_id: 'user-jurado-voc2',
    nombre: 'Dr. Andrés Mendoza Chumpitaz',
    dni: '15963248',
    email: 'andres.mendoza@undc.edu.pe',
    categoria: 'Asociado',
    dedicacion: 'Tiempo Completo',
    facultad: 'Facultad de Ciencias Empresariales',
    escuela: 'Administración',
    especialidad: 'Gestión Tecnológica, Cadena de Suministros y Economía Circular',
    codigo_renacyt: 'P008415',
    renacyt_codigo: 'P008415',
    renacyt_nivel: 'Nivel III',
    orcid: '0000-0002-3194-7720',
    es_renacyt: true,
    renacyt: true,
    lineas_especialidad: [
      'Gestión Tecnológica, Cadena de Suministros y Pymes',
      'Logística Inversa y Economía Circular en Agroindustria'
    ],
    carga_asesorias: 0,
    asesorias_activas: 0,
    jurados_activos: 0,
    tope_asesorias: 3,
    tope_jurados: 5,
    disponible: true,
    motivo_indisponibilidad: null
  }
];

export const TESIS_REPOSITORIO_UNDC = [
  {
    id: 'tesis-hist-001',
    titulo: 'Sistema de Visión Computacional basado en Redes Convolucionales para Detección de Plagas en Cultivos de Uva en Cañete',
    autor: 'Ing. Pedro Luis Huamán Rojas',
    anio: 2024,
    escuela: 'Ingeniería de Sistemas e Informática',
    palabras_clave: ['visión computacional', 'redes convolucionales', 'plagas', 'uva', 'cañete'],
    url_alicia: 'https://alicia.concytec.gob.pe/vufind/Record/UNDC_001'
  },
  {
    id: 'tesis-hist-002',
    titulo: 'Implementación de un Sistema ERP Cloud para la Gestión Logística en Pymes Agroexportadoras del Valle de Cañete',
    autor: 'Ing. María Fernanda Cuya Vicente',
    anio: 2023,
    escuela: 'Ingeniería de Sistemas e Informática',
    palabras_clave: ['erp', 'cloud', 'logística', 'agroexportadoras', 'cañete'],
    url_alicia: 'https://alicia.concytec.gob.pe/vufind/Record/UNDC_002'
  },
  {
    id: 'tesis-hist-003',
    titulo: 'Modelo Predictivo con Machine Learning para la Deserción Estudiantil Universitaria en la Provincia de Cañete',
    autor: 'Ing. Diego Armando Lévano Alcalá',
    anio: 2025,
    escuela: 'Ingeniería de Sistemas e Informática',
    palabras_clave: ['machine learning', 'deserción estudiantil', 'modelo predictivo', 'universidad'],
    url_alicia: 'https://alicia.concytec.gob.pe/vufind/Record/UNDC_003'
  },
  {
    id: 'tesis-hist-004',
    titulo: 'Arquitectura IoT con LoRaWAN para el Monitoreo Hídrico en Parcelas Agrícolas del Distrito de Imperial',
    autor: 'Ing. Claudia Valeria Sánchez Oré',
    anio: 2024,
    escuela: 'Ingeniería de Sistemas e Informática',
    palabras_clave: ['iot', 'lorawan', 'monitoreo hídrico', 'imperial', 'agricultura'],
    url_alicia: 'https://alicia.concytec.gob.pe/vufind/Record/UNDC_004'
  }
];


