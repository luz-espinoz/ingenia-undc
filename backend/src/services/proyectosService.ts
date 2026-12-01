import { PoolClient } from 'pg';
import crypto from 'crypto';

export interface FaseDefinicionUNDC {
  codigo_fase: string;
  orden: number;
  nombre_fase: string;
  descripcion_institucional: string;
  advertencia_critica: string | null;
  plazo_dias_habiles: number;
}

/**
 * Exactamente 7 fases unificadas oficiales (eliminada fase manual redundante de duplicidad de 5d;
 * la validación anti-duplicidad es ahora previa e instantánea al registro).
 */
export const FASES_DEFINICION_UNDC: FaseDefinicionUNDC[] = [
  {
    codigo_fase: 'VERIFICAR_REQUISITOS',
    orden: 1,
    nombre_fase: 'Verificar Requisitos',
    descripcion_institucional:
      'Descarga inmediata del Formato N° 01, carga en PDF de requisitos documentales (FUT, copia de grado de bachiller o constancia de 140 créditos y anexos de facultad) y verificación por Mesa de Partes (STD) / Unidad de Investigación para designación de asesor (15 días hábiles).',
    advertencia_critica: null,
    plazo_dias_habiles: 15
  },
  {
    codigo_fase: 'PRESENTACION_ANTEPROYECTO',
    orden: 2,
    nombre_fase: 'Presentación de Anteproyecto',
    descripcion_institucional:
      'Carga del documento PDF completo del Anteproyecto de Tesis, visto bueno (V°B°) metodológico del Docente Asesor y envío oficial al circuito de evaluación por jurado.',
    advertencia_critica:
      'IMPORTANTE: Verifique detenidamente su archivo antes de subirlo. Una vez enviado, no podrá ser modificado, ya que ingresará al proceso de revisión por el jurado.',
    plazo_dias_habiles: 30
  },
  {
    codigo_fase: 'ASIGNAR_Y_EVALUAR_JURADO',
    orden: 3,
    nombre_fase: 'Asignar y Evaluar Jurado',
    descripcion_institucional:
      'Propuesta de terna por Comité de Investigación, Resolución Decanal de designación de Jurado Evaluador y emisión de dictámenes individuales de los 3 jurados (15 días hábiles) previo a la aprobación del proyecto.',
    advertencia_critica: null,
    plazo_dias_habiles: 15
  },
  {
    codigo_fase: 'INFORMES_PARCIALES',
    orden: 4,
    nombre_fase: 'Informes Parciales',
    descripcion_institucional:
      'Ejecución de la investigación con entrega obligatoria de 3 informes parciales trimestrales (hitos 90, 180 y 270 días) avalados por el Docente Asesor.',
    advertencia_critica: null,
    plazo_dias_habiles: 270
  },
  {
    codigo_fase: 'INFORME_FINAL',
    orden: 5,
    nombre_fase: 'Informe Final',
    descripcion_institucional:
      'Presentación del borrador final de tesis, validación de umbral de similitud (Anexo 2 RCO N° 503-2025), dictamen de aptitud del jurado y acreditación de tasas TUPA.',
    advertencia_critica: null,
    plazo_dias_habiles: 15
  },
  {
    codigo_fase: 'SUSTENTACION',
    orden: 6,
    nombre_fase: 'Sustentación',
    descripcion_institucional:
      'Programación de defensa pública mediante Resolución Decanal, acto público de sustentación, registro de calificación final cuantitativa y firma de Acta y Hoja de Conformidad.',
    advertencia_critica: null,
    plazo_dias_habiles: 10
  },
  {
    codigo_fase: 'CIERRE_REPOSITORIO',
    orden: 7,
    nombre_fase: 'Cierre y Repositorio',
    descripcion_institucional:
      'Carga del archivo final empastado/digital, sellos de conformidad (Anexo 9), depósito en Repositorio Institucional / ALICIA / RENATI y cierre definitivo del trámite.',
    advertencia_critica: null,
    plazo_dias_habiles: 10
  }
];

export function makeHistorialFaseId(expedienteId: string, orden: number): string {
  const hash = crypto.createHash('md5').update(String(expedienteId)).digest('hex').slice(0, 16);
  return `hf_${orden}_${hash}`;
}

export const CATALOGO_ESCUELAS_SEED = [
  { id: 'ep-sistemas', prefijo: 'IS', nombre: 'Ingeniería de Sistemas', facultad: 'Facultad de Ingeniería', nivel: 'PREGRADO' },
  { id: 'ep-agronomia', prefijo: 'IA', nombre: 'Agronomía', facultad: 'Facultad de Ciencias Agrarias', nivel: 'PREGRADO' },
  { id: 'ep-admin', prefijo: 'AD', nombre: 'Administración', facultad: 'Facultad de Ciencias Empresariales', nivel: 'PREGRADO' },
  { id: 'ep-cont', prefijo: 'CO', nombre: 'Contabilidad', facultad: 'Facultad de Ciencias Empresariales', nivel: 'PREGRADO' },
  { id: 'ep-turismo', prefijo: 'AT', nombre: 'Administración de Turismo y Hotelería', facultad: 'Facultad de Ciencias Empresariales', nivel: 'PREGRADO' },
  { id: 'ep-derecho', prefijo: 'DE', nombre: 'Derecho', facultad: 'Facultad de Derecho y Ciencia Política', nivel: 'PREGRADO' },
  { id: 'pg-mgp', prefijo: 'MGP', nombre: 'Maestría en Gestión Pública', facultad: 'Escuela de Posgrado UNDC', nivel: 'POSGRADO' },
  { id: 'pg-mdsi', prefijo: 'MDSI', nombre: 'Maestría en Docencia Superior e Investigación', facultad: 'Escuela de Posgrado UNDC', nivel: 'POSGRADO' },
  { id: 'pg-da', prefijo: 'DA', nombre: 'Doctorado en Administración', facultad: 'Escuela de Posgrado UNDC', nivel: 'POSGRADO' },
  { id: 'se-01', prefijo: 'SE', nombre: 'Segunda Especialidad Profesional', facultad: 'Unidad de Segunda Especialidad UNDC', nivel: 'SEGUNDA_ESPECIALIDAD' }
];

export const CATALOGO_AREAS_SEED = [
  { id: 'ar-1', codigo: 'AR1', nombre: 'Ciencias Empresariales, Gestión y Turismo Sostenible' },
  { id: 'ar-2', codigo: 'AR2', nombre: 'Ingeniería, Sistemas Inteligentes y Tecnología Aplicada' },
  { id: 'ar-3', codigo: 'AR3', nombre: 'Ciencias Agrarias, Agroindustria y Sostenibilidad Ambiental' },
  { id: 'ar-4', codigo: 'AR4', nombre: 'Derecho, Educación Superior y Gobernanza Pública' }
];

export const CATALOGO_LINEAS_SEED = [
  { id: 'lin-1', area_id: 'ar-2', codigo: 'L1', nombre: 'Inteligencia Artificial, Ciencia de Datos y Visión Computacional', escuela_prefijo: 'IS' },
  { id: 'lin-2', area_id: 'ar-2', codigo: 'L2', nombre: 'Ingeniería de Software, Ciberseguridad y Transformación Digital', escuela_prefijo: 'IS' },
  { id: 'lin-3', area_id: 'ar-2', codigo: 'L3', nombre: 'Optimización de Sistemas, IoT y Ciudades Inteligentes', escuela_prefijo: 'IS' },
  { id: 'lin-4', area_id: 'ar-1', codigo: 'L4', nombre: 'Gestión Tecnológica, Cadena de Suministros y Pymes', escuela_prefijo: 'AD' },
  { id: 'lin-5', area_id: 'ar-1', codigo: 'L5', nombre: 'Contabilidad Digital, Tributación y Finanzas Sostenibles', escuela_prefijo: 'CO' },
  { id: 'lin-6', area_id: 'ar-1', codigo: 'L6', nombre: 'Turismo Inteligente, Hospitalidad y Patrimonio Cultural', escuela_prefijo: 'AT' },
  { id: 'lin-7', area_id: 'ar-3', codigo: 'L7', nombre: 'Agricultura de Precisión, Riego Tecnificado y Sanidad Vegetal', escuela_prefijo: 'IA' },
  { id: 'lin-8', area_id: 'ar-3', codigo: 'L8', nombre: 'Agroindustria Sostenible y Economía Circular', escuela_prefijo: 'IA' },
  { id: 'lin-9', area_id: 'ar-4', codigo: 'L9', nombre: 'Derecho Digital, Regulación Pública y Derechos Fundamentales', escuela_prefijo: 'DE' },
  { id: 'lin-10', area_id: 'ar-4', codigo: 'L10', nombre: 'Docencia Universitaria, Calidad Educativa e Investigación Formativa', escuela_prefijo: 'MDSI' }
];

export const CATALOGO_SUBLINEAS_SEED = [
  { id: 'sub-11', linea_id: 'lin-1', codigo: 'SL11', nombre: 'Redes Neuronales Convolucionales y Visión Computacional Agrícola' },
  { id: 'sub-12', linea_id: 'lin-1', codigo: 'SL12', nombre: 'Analítica Predictiva, Machine Learning y Minería de Datos' },
  { id: 'sub-13', linea_id: 'lin-1', codigo: 'SL13', nombre: 'Procesamiento de Lenguaje Natural y Asistentes Inteligentes' },
  { id: 'sub-21', linea_id: 'lin-2', codigo: 'SL21', nombre: 'Arquitecturas Cloud, Microservicios y DevOps Institucional' },
  { id: 'sub-22', linea_id: 'lin-2', codigo: 'SL22', nombre: 'Ciberseguridad, Criptografía Aplicada y Auditoría de Sistemas' },
  { id: 'sub-23', linea_id: 'lin-2', codigo: 'SL23', nombre: 'Plataformas Web Transaccionales y Trazabilidad Digital' },
  { id: 'sub-31', linea_id: 'lin-3', codigo: 'SL31', nombre: 'Internet de las Cosas (IoT), Edge AI y Redes de Sensores' },
  { id: 'sub-32', linea_id: 'lin-3', codigo: 'SL32', nombre: 'Algoritmos Bio-inspirados, Metaheurísticas y Logística Urbana' },
  { id: 'sub-33', linea_id: 'lin-3', codigo: 'SL33', nombre: 'Sistemas de Información Geográfica (SIG) y Geomática' },
  { id: 'sub-41', linea_id: 'lin-4', codigo: 'SL41', nombre: 'Madurez Digital y Logística en Pymes Agroindustriales' },
  { id: 'sub-42', linea_id: 'lin-4', codigo: 'SL42', nombre: 'Innovación Organizacional y Gestión Estratégica del Talento' },
  { id: 'sub-51', linea_id: 'lin-5', codigo: 'SL51', nombre: 'Cumplimiento Tributario Electrónico y Auditoría Preventiva' },
  { id: 'sub-52', linea_id: 'lin-5', codigo: 'SL52', nombre: 'Costos de Producción, Rentabilidad y Finanzas Corporativas' },
  { id: 'sub-61', linea_id: 'lin-6', codigo: 'SL61', nombre: 'Rutas Eco-Turísticas Inteligentes y Puesta en Valor Patrimonial' },
  { id: 'sub-62', linea_id: 'lin-6', codigo: 'SL62', nombre: 'Gestión Sostenible de Servicios Hoteleros y Gastronómicos' },
  { id: 'sub-71', linea_id: 'lin-7', codigo: 'SL71', nombre: 'Estrés Hídrico, Riego Tecnificado y Manejo Fitosanitario' },
  { id: 'sub-72', linea_id: 'lin-7', codigo: 'SL72', nombre: 'Mejoramiento Genético y Fertilidad de Suelos en la Costa Sur' },
  { id: 'sub-81', linea_id: 'lin-8', codigo: 'SL81', nombre: 'Valorización de Subproductos Agrícolas y Bioeconomía' },
  { id: 'sub-91', linea_id: 'lin-9', codigo: 'SL91', nombre: 'Gobierno Digital, Contratación Pública y Protección de Datos' },
  { id: 'sub-101', linea_id: 'lin-10', codigo: 'SL101', nombre: 'Innovación Pedagógica Universitaria y Evaluación por Competencias' }
];

export const CATALOGO_TIPOS_DISENO_SEED = [
  { id: 'td-tecnologica', codigo: 'TEC_INN_TOT', nombre: 'Tecnológica Innovadora Total', descripcion_ayuda: 'Diseño orientado al desarrollo integral, implementación y validación en entorno real de un producto, software, algoritmo o prototipo tecnológico innovador.' },
  { id: 'td-analitico', codigo: 'ANALITICO', nombre: 'Analítico', descripcion_ayuda: 'Examina la relación entre variables observadas o medidas mediante análisis estadístico inferencial y contraste de hipótesis sin intervención experimental directa.' },
  { id: 'td-experimental', codigo: 'EXPERIMENTAL', nombre: 'Experimental / Cuasi-experimental', descripcion_ayuda: 'Manipula deliberadamente una o más variables independientes en condiciones controladas para medir su efecto causal sobre una variable dependiente.' },
  { id: 'td-no-experimental', codigo: 'NO_EXPERIMENTAL', nombre: 'No Experimental / Descriptivo', descripcion_ayuda: 'Observa y caracteriza fenómenos o sistemas tal como ocurren en su contexto natural en un momento determinado, sin manipular variables.' },
  { id: 'td-correlacional', codigo: 'CORRELACIONAL', nombre: 'Correlacional / Explicativo', descripcion_ayuda: 'Determina el grado de asociación estadística y explica los factores determinantes entre dos o más variables de estudio.' }
];

export const CATALOGO_TIPOS_INVESTIGACION_SEED = [
  { id: 'ti-aplicada', codigo: 'APLICADA', nombre: 'Investigación Aplicada', descripcion_ayuda: 'Genera conocimiento dirigido a resolver problemas prácticos y específicos en sectores productivos, sociales o institucionales.' },
  { id: 'ti-tecnologica', codigo: 'TECNOLOGICA', nombre: 'Investigación Tecnológica', descripcion_ayuda: 'Transforma el conocimiento científico en soluciones tecnológicas tangibles, sistemas de software, arquitecturas o procesos validados.' },
  { id: 'ti-basica', codigo: 'BASICA', nombre: 'Investigación Básica / Pura', descripcion_ayuda: 'Busca ampliar teorías, modelos matemáticos o fundamentos conceptuales de la disciplina sin aplicación comercial inmediata.' },
  { id: 'ti-formativa', codigo: 'FORMATIVA', nombre: 'Investigación Formativa', descripcion_ayuda: 'Desarrolla competencias investigativas y metodológicas en estudiantes de pregrado o semilleros conducentes al grado académico.' }
];

export const CATALOGO_TIPOS_FINANCIAMIENTO_SEED = [
  { id: 'tf-auto', codigo: 'AUTOFINANCIADO', nombre: 'Autofinanciado', requiere_monto: false },
  { id: 'tf-undc', codigo: 'FONDO_UNDC', nombre: 'Financiamiento Interno UNDC', requiere_monto: true },
  { id: 'tf-canon', codigo: 'CANON', nombre: 'Canon / Subvención Universitaria', requiere_monto: true },
  { id: 'tf-externo', codigo: 'EXTERNO', nombre: 'CONCYTEC / ProCiencia / Externo', requiere_monto: true }
];

/**
 * Siembra idempotente de todas las tablas de catálogos académicos (`catalogo_*` y tablas legacy)
 */
export async function seedCatalogosAcademicosRelacionales(client: PoolClient): Promise<void> {
  for (const e of CATALOGO_ESCUELAS_SEED) {
    await client.query(
      `INSERT INTO catalogo_escuelas (id, prefijo, facultad, nombre, nivel, activo)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (id) DO UPDATE SET
         prefijo = EXCLUDED.prefijo,
         facultad = EXCLUDED.facultad,
         nombre = EXCLUDED.nombre,
         nivel = EXCLUDED.nivel,
         activo = TRUE`,
      [e.id, e.prefijo, e.facultad, e.nombre, e.nivel]
    );
    await client.query(
      `INSERT INTO escuelas_profesionales (id, prefijo, nombre, facultad, nivel)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET
         prefijo = EXCLUDED.prefijo,
         nombre = EXCLUDED.nombre,
         facultad = EXCLUDED.facultad,
         nivel = EXCLUDED.nivel`,
      [e.id, e.prefijo, e.nombre, e.facultad, e.nivel]
    ).catch(() => { });
  }

  for (const a of CATALOGO_AREAS_SEED) {
    await client.query(
      `INSERT INTO catalogo_areas_investigacion (id, codigo, nombre, activo)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre`,
      [a.id, a.codigo, a.nombre]
    );
    await client.query(
      `INSERT INTO areas_investigacion (id, codigo, nombre)
       VALUES ($1, $2, $3)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre`,
      [a.id, a.codigo, a.nombre]
    ).catch(() => { });
  }

  for (const l of CATALOGO_LINEAS_SEED) {
    await client.query(
      `INSERT INTO catalogo_lineas_investigacion (id, area_id, codigo, nombre, escuela_prefijo, activo)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (id) DO UPDATE SET
         area_id = EXCLUDED.area_id,
         codigo = EXCLUDED.codigo,
         nombre = EXCLUDED.nombre,
         escuela_prefijo = EXCLUDED.escuela_prefijo`,
      [l.id, l.area_id, l.codigo, l.nombre, l.escuela_prefijo]
    );
    await client.query(
      `INSERT INTO lineas_investigacion (id, area_id, codigo, nombre, escuela_prefijo)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET
         area_id = EXCLUDED.area_id,
         codigo = EXCLUDED.codigo,
         nombre = EXCLUDED.nombre,
         escuela_prefijo = EXCLUDED.escuela_prefijo`,
      [l.id, l.area_id, l.codigo, l.nombre, l.escuela_prefijo]
    ).catch(() => { });
  }

  for (const s of CATALOGO_SUBLINEAS_SEED) {
    await client.query(
      `INSERT INTO catalogo_sublineas_investigacion (id, linea_id, codigo, nombre, activo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (id) DO UPDATE SET linea_id = EXCLUDED.linea_id, codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre`,
      [s.id, s.linea_id, s.codigo, s.nombre]
    );
    await client.query(
      `INSERT INTO sublineas_investigacion (id, linea_id, codigo, nombre)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET linea_id = EXCLUDED.linea_id, codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre`,
      [s.id, s.linea_id, s.codigo, s.nombre]
    ).catch(() => { });
  }

  for (const d of CATALOGO_TIPOS_DISENO_SEED) {
    await client.query(
      `INSERT INTO catalogo_tipos_diseno (id, codigo, nombre, descripcion_ayuda, activo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, descripcion_ayuda = EXCLUDED.descripcion_ayuda`,
      [d.id, d.codigo, d.nombre, d.descripcion_ayuda]
    );
    await client.query(
      `INSERT INTO tipos_diseno (id, codigo, nombre, descripcion_ayuda)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, descripcion_ayuda = EXCLUDED.descripcion_ayuda`,
      [d.id, d.codigo, d.nombre, d.descripcion_ayuda]
    ).catch(() => { });
  }

  for (const ti of CATALOGO_TIPOS_INVESTIGACION_SEED) {
    await client.query(
      `INSERT INTO catalogo_tipos_investigacion (id, codigo, nombre, descripcion_ayuda, activo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, descripcion_ayuda = EXCLUDED.descripcion_ayuda`,
      [ti.id, ti.codigo, ti.nombre, ti.descripcion_ayuda]
    );
    await client.query(
      `INSERT INTO tipos_investigacion (id, codigo, nombre, descripcion_ayuda)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, descripcion_ayuda = EXCLUDED.descripcion_ayuda`,
      [ti.id, ti.codigo, ti.nombre, ti.descripcion_ayuda]
    ).catch(() => { });
  }

  for (const tf of CATALOGO_TIPOS_FINANCIAMIENTO_SEED) {
    await client.query(
      `INSERT INTO catalogo_tipos_financiamiento (id, codigo, nombre, requiere_monto, activo)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, requiere_monto = EXCLUDED.requiere_monto`,
      [tf.id, tf.codigo, tf.nombre, tf.requiere_monto]
    );
    await client.query(
      `INSERT INTO tipos_financiamiento (id, codigo, nombre, requiere_monto)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, requiere_monto = EXCLUDED.requiere_monto`,
      [tf.id, tf.codigo, tf.nombre, tf.requiere_monto]
    ).catch(() => { });
  }
}

export function parseSpanishFullName(rawName?: string | null): {
  apellido_paterno: string;
  apellido_materno: string;
  nombres: string;
} {
  const cleaned = String(rawName || '')
    .replace(/^(dr\.|dra\.|mg\.|msc\.|ing\.|lic\.|bach\.|cpc\.|c\.p\.c\.|econ\.)\s*/gi, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return { apellido_paterno: '-', apellido_materno: '-', nombres: '-' };
  }
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 1) {
    return { apellido_paterno: '-', apellido_materno: '-', nombres: parts[0] };
  }
  if (parts.length === 2) {
    return { apellido_paterno: parts[1], apellido_materno: '-', nombres: parts[0] };
  }
  if (parts.length === 3) {
    return { apellido_paterno: parts[1], apellido_materno: parts[2], nombres: parts[0] };
  }
  const apellido_materno = parts[parts.length - 1];
  const apellido_paterno = parts[parts.length - 2];
  const nombres = parts.slice(0, parts.length - 2).join(' ');
  return { apellido_paterno, apellido_materno, nombres };
}

/**
 * Emite de forma atómica el correlativo oficial de Mesa de Partes Interna (ej. STD-2026-00001)
 * usando `secuencias_std_interno` dentro de una transacción BEGIN ... COMMIT.
 */
export async function generarCodigoStdInternoTransaccional(
  client: PoolClient,
  anio = new Date().getFullYear()
): Promise<{ codigoStd: string; correlativo: number }> {
  // Asegurar que la secuencia respete cualquier STD previo en tramites_mesa_partes
  const maxRes = await client
    .query(
      `SELECT COALESCE(MAX(CAST(NULLIF(split_part(codigo_std, '-', 3), '') AS INT)), 0) AS max_corr
       FROM tramites_mesa_partes
       WHERE codigo_std ~ $1`,
      [`^STD-${anio}-[0-9]+$`]
    )
    .catch(() => ({ rows: [{ max_corr: 0 }] }));
  const floorCorr = Number(maxRes.rows[0]?.max_corr || 0);

  const seqRes = await client.query(
    `INSERT INTO secuencias_std_interno (anio, ultimo_correlativo, updated_at)
     VALUES ($1, GREATEST(1, $2 + 1), NOW())
     ON CONFLICT (anio) DO UPDATE
       SET ultimo_correlativo = GREATEST(secuencias_std_interno.ultimo_correlativo + 1, $2 + 1),
           updated_at = NOW()
     RETURNING ultimo_correlativo`,
    [anio, floorCorr]
  );
  const correlativo = Number(seqRes.rows[0].ultimo_correlativo);
  const codigoStd = `STD-${anio}-${String(correlativo).padStart(5, '0')}`;
  return { codigoStd, correlativo };
}

export function mapSchoolNameToId(rawSchool?: string | null, rawFacultad?: string | null): string {
  const s = String(rawSchool || '').toLowerCase();
  const f = String(rawFacultad || '').toLowerCase();
  if (s.includes('sistema')) return 'ep-sistemas';
  if (s.includes('turismo') || s.includes('hoteler')) return 'ep-turismo';
  if (s.includes('contab')) return 'ep-cont';
  if (s.includes('agronom')) return 'ep-agronomia';
  if (s.includes('derecho')) return 'ep-derecho';
  if (s.includes('gestión pública') || s.includes('gestion publica')) return 'pg-mgp';
  if (s.includes('docencia')) return 'pg-mdsi';
  if (s.includes('doctorado')) return 'pg-da';
  if (s.includes('segunda especialidad')) return 'se-01';
  if (s.includes('administrac')) return 'ep-admin';
  if (f.includes('empresarial')) return 'ep-admin';
  if (f.includes('agrari')) return 'ep-agronomia';
  if (f.includes('derecho')) return 'ep-derecho';
  return 'ep-sistemas';
}

export function mapModalidadToTipoProyectoId(rawMod?: string | null, nivel?: string | null): string {
  const m = String(rawMod || '').toLowerCase();
  const n = String(nivel || '').toUpperCase();
  if (n === 'POSGRADO' || m.includes('posgrado')) return 'tp-posgrado';
  if (m.includes('bachiller') || m.includes('trabajo de investigación')) return 'tp-bachiller';
  if (m.includes('suficiencia') || m.includes('tsp')) return 'tp-tsp';
  if (m.includes('semillero')) return 'tp-semillero';
  if (m.includes('artículo') || m.includes('articulo') || m.includes('scopus')) return 'tp-articulo';
  return 'tp-tesis';
}

export function mapLineaTextToHierarchy(rawLinea?: string | null, escuelaId?: string): {
  area_id: string;
  linea_id: string;
  sublinea_id: string;
} {
  const l = String(rawLinea || '').toLowerCase();
  if (l.includes('inteligencia artificial') || l.includes('visión') || l.includes('vision') || l.includes('datos') || l.includes('neuronal')) {
    return { area_id: 'ar-2', linea_id: 'lin-1', sublinea_id: 'sub-11' };
  }
  if (l.includes('optimización') || l.includes('optimizacion') || l.includes('ciudad') || l.includes('iot') || l.includes('algoritmo')) {
    return { area_id: 'ar-2', linea_id: 'lin-3', sublinea_id: 'sub-32' };
  }
  if (l.includes('software') || l.includes('ciberseguridad') || l.includes('web') || l.includes('cloud')) {
    return { area_id: 'ar-2', linea_id: 'lin-2', sublinea_id: 'sub-21' };
  }
  if (l.includes('cadena') || l.includes('pyme') || l.includes('empresarial') || l.includes('operacion') || l.includes('gestión tecnológica')) {
    return { area_id: 'ar-1', linea_id: 'lin-4', sublinea_id: 'sub-41' };
  }
  if (l.includes('contab') || l.includes('tribut') || l.includes('finanz')) {
    return { area_id: 'ar-1', linea_id: 'lin-5', sublinea_id: 'sub-51' };
  }
  if (l.includes('turis') || l.includes('hotel')) {
    return { area_id: 'ar-1', linea_id: 'lin-6', sublinea_id: 'sub-61' };
  }
  if (l.includes('agr') || l.includes('cultiv') || l.includes('riego') || l.includes('suelo')) {
    return { area_id: 'ar-3', linea_id: 'lin-7', sublinea_id: 'sub-71' };
  }
  if (l.includes('derecho') || l.includes('jurídic')) {
    return { area_id: 'ar-4', linea_id: 'lin-9', sublinea_id: 'sub-91' };
  }
  if (escuelaId === 'ep-admin') return { area_id: 'ar-1', linea_id: 'lin-4', sublinea_id: 'sub-41' };
  if (escuelaId === 'ep-cont') return { area_id: 'ar-1', linea_id: 'lin-5', sublinea_id: 'sub-51' };
  if (escuelaId === 'ep-turismo') return { area_id: 'ar-1', linea_id: 'lin-6', sublinea_id: 'sub-61' };
  if (escuelaId === 'ep-agronomia') return { area_id: 'ar-3', linea_id: 'lin-7', sublinea_id: 'sub-71' };
  if (escuelaId === 'ep-derecho') return { area_id: 'ar-4', linea_id: 'lin-9', sublinea_id: 'sub-91' };
  return { area_id: 'ar-2', linea_id: 'lin-1', sublinea_id: 'sub-11' };
}

export function inferEstadoActualFromExpediente(exp: any): {
  estadoActual: string;
  activo: boolean;
} {
  const etapa = Number(exp?.etapa_actual || 1);
  const s2 = String(exp?.subactividad_etapa2 || '');
  const general = String(exp?.estado_expediente || 'EN_TRAMITE');

  if (general === 'CONCLUIDO' || exp?.constancia_entrega_final_data) {
    return { estadoActual: 'CONCLUIDO', activo: false };
  }
  if (etapa === 1) {
    return { estadoActual: 'VERIFICAR_REQUISITOS', activo: true };
  }
  if (etapa === 2) {
    if (
      exp?.solicitud_jurado_fut_data?.derivado_a_ui ||
      ['FUT_INGRESADO_STD', 'FUT_DERIVADO_UI', 'DERIVACION_COMITE', 'SESION_COMITE_TERNA', 'RESOLUCION_DECANATO_JURADOS', 'NOTIFICACION_JURADOS_ETAPA3'].includes(s2) ||
      exp?.acta_comite_data ||
      exp?.resolucion_jurado_nro ||
      exp?.anteproyecto_bloqueado
    ) {
      return { estadoActual: 'ASIGNAR_Y_EVALUAR_JURADO', activo: true };
    }
    return { estadoActual: 'PRESENTACION_ANTEPROYECTO', activo: true };
  }
  if (etapa === 3) return { estadoActual: 'ASIGNAR_Y_EVALUAR_JURADO', activo: true };
  if (etapa === 4) return { estadoActual: 'INFORMES_PARCIALES', activo: true };
  if (etapa === 5) return { estadoActual: 'INFORME_FINAL', activo: true };
  if (etapa === 6) return { estadoActual: 'SUSTENTACION', activo: true };
  return { estadoActual: 'CIERRE_REPOSITORIO', activo: true };
}

export async function generarCodigoProyectoTransaccional(
  client: PoolClient,
  escuelaId: string,
  anio = new Date().getFullYear()
): Promise<{ codigo: string; prefijo: string; correlativo: number; escuela?: any }> {
  let escRes = await client.query(
    'SELECT id, prefijo, nombre, facultad, nivel FROM catalogo_escuelas WHERE id = $1 OR LOWER(prefijo) = LOWER($1) OR LOWER(nombre) = LOWER($1) LIMIT 1',
    [escuelaId]
  );
  if (!escRes.rows[0]) {
    escRes = await client.query(
      'SELECT id, prefijo, nombre, facultad, nivel FROM escuelas_profesionales WHERE id = $1 LIMIT 1',
      [escuelaId]
    );
  }
  const escuela = escRes.rows[0];
  const prefijo = escuela?.prefijo || 'IS';

  // Calcular mayor correlativo ya emitido en expedientes_titulacion o proyectos
  const maxExpRes = await client.query(
    `SELECT COALESCE(MAX(CAST(NULLIF(split_part(COALESCE(codigo_proyecto_institucional, datos_adicionales->>'codigo_proyecto_institucional'), '-', 3), '') AS INT)), 0) AS max_exp
     FROM expedientes_titulacion
     WHERE COALESCE(codigo_proyecto_institucional, datos_adicionales->>'codigo_proyecto_institucional', '') LIKE $1`,
    [`${prefijo}-${anio}-%`]
  );
  const maxProyRes = await client.query(
    `SELECT COALESCE(MAX(CAST(NULLIF(split_part(codigo, '-', 3), '') AS INT)), 0) AS max_proy
     FROM proyectos
     WHERE codigo LIKE $1`,
    [`${prefijo}-${anio}-%`]
  );
  const maxExisting = Math.max(
    Number(maxExpRes.rows[0]?.max_exp || 0),
    Number(maxProyRes.rows[0]?.max_proy || 0)
  );

  await client.query(
    `INSERT INTO secuencias_codigo_expediente (escuela_prefijo, anio, ultimo_correlativo)
     VALUES ($1, $2, $3)
     ON CONFLICT (escuela_prefijo, anio) DO UPDATE
       SET ultimo_correlativo = GREATEST(secuencias_codigo_expediente.ultimo_correlativo, $3)`,
    [prefijo, anio, maxExisting]
  );

  const nextRes = await client.query(
    `UPDATE secuencias_codigo_expediente
     SET ultimo_correlativo = ultimo_correlativo + 1
     WHERE escuela_prefijo = $1 AND anio = $2
     RETURNING ultimo_correlativo`,
    [prefijo, anio]
  );

  const correlativo = Number(nextRes.rows[0]?.ultimo_correlativo || maxExisting + 1);

  await client.query(
    `INSERT INTO proyecto_correlativos (prefijo, anio, ultimo_numero)
     VALUES ($1, $2, $3)
     ON CONFLICT (prefijo, anio) DO UPDATE
       SET ultimo_numero = GREATEST(proyecto_correlativos.ultimo_numero, $3)`,
    [prefijo, anio, correlativo]
  ).catch(() => { });

  const codigo = `${prefijo}-${anio}-${String(correlativo).padStart(4, '0')}`;
  return { codigo, prefijo, correlativo, escuela };
}

export const generarCodigoExpedienteTransaccional = generarCodigoProyectoTransaccional;

export async function validarCascadaAcademica(
  client: PoolClient,
  params: { area_id: string; linea_id: string; sublinea_id: string }
): Promise<{ ok: boolean; error?: string; area?: any; linea?: any; sublinea?: any }> {
  const areaRes = await client.query('SELECT * FROM catalogo_areas_investigacion WHERE id = $1 LIMIT 1', [params.area_id]);
  const lineaRes = await client.query('SELECT * FROM catalogo_lineas_investigacion WHERE id = $1 LIMIT 1', [params.linea_id]);
  const subRes = await client.query('SELECT * FROM catalogo_sublineas_investigacion WHERE id = $1 LIMIT 1', [params.sublinea_id]);

  const area = areaRes.rows[0];
  const linea = lineaRes.rows[0];
  const sublinea = subRes.rows[0];

  if (!area) {
    return { ok: false, error: `Área de investigación "${params.area_id}" no existe en el catálogo institucional.` };
  }
  if (!linea) {
    return { ok: false, error: `Línea de investigación "${params.linea_id}" no existe en el catálogo institucional.` };
  }
  if (!sublinea) {
    return { ok: false, error: `Sublínea de investigación "${params.sublinea_id}" no existe en el catálogo institucional.` };
  }
  if (linea.area_id !== area.id) {
    return {
      ok: false,
      error: `Validación jerárquica fallida: La línea "${linea.nombre}" no pertenece al área "${area.nombre}".`
    };
  }
  if (sublinea.linea_id !== linea.id) {
    return {
      ok: false,
      error: `Validación jerárquica fallida: La sublínea "${sublinea.nombre}" no pertenece a la línea "${linea.nombre}".`
    };
  }
  return { ok: true, area, linea, sublinea };
}

export async function upsertFasesInicialesParaProyecto(
  client: PoolClient,
  expedienteId: string,
  estadoActual: string,
  exp?: any
): Promise<void> {
  const ordenActualMap: Record<string, number> = {
    VERIFICAR_REQUISITOS: 1,
    PRESENTACION_ANTEPROYECTO: 2,
    ASIGNAR_Y_EVALUAR_JURADO: 3,
    INFORMES_PARCIALES: 4,
    INFORME_FINAL: 5,
    SUSTENTACION: 6,
    CIERRE_REPOSITORIO: 7,
    CONCLUIDO: 8,
    // Mapeo retrocompatible por si entra un nombre anterior
    VERIFICAR_DUPLICIDAD: 1,
    ASIGNAR_JURADO: 3,
    REVISION_ANTEPROYECTO: 3,
    DESARROLLO_INFORMES_PARCIALES: 4,
    PRESENTACION_INFORME_FINAL: 5,
    SUSTENTACION_INFORME_FINAL: 6
  };
  const activeOrden = ordenActualMap[estadoActual] || 1;
  const now = new Date();
  const nowIso = now.toISOString();

  // Limpiar códigos antiguos obsoletos de versiones previas para mantener 7 fases limpias
  await client.query(
    `DELETE FROM historial_fases_expediente
     WHERE expediente_id = $1
       AND codigo_fase IN ('VERIFICAR_DUPLICIDAD', 'ASIGNAR_JURADO', 'REVISION_ANTEPROYECTO', 'DESARROLLO_INFORMES_PARCIALES', 'PRESENTACION_INFORME_FINAL', 'SUSTENTACION_INFORME_FINAL')`,
    [expedienteId]
  );
  await client.query(
    `DELETE FROM proyecto_fases
     WHERE proyecto_id = $1
       AND codigo_fase IN ('VERIFICAR_DUPLICIDAD', 'ASIGNAR_JURADO', 'REVISION_ANTEPROYECTO', 'DESARROLLO_INFORMES_PARCIALES', 'PRESENTACION_INFORME_FINAL', 'SUSTENTACION_INFORME_FINAL')`,
    [expedienteId]
  ).catch(() => { });

  for (const def of FASES_DEFINICION_UNDC) {
    const histId = makeHistorialFaseId(expedienteId, def.orden);
    let estadoFase: 'PENDIENTE' | 'EN_PROCESO' | 'OBSERVADO' | 'APROBADO' = 'PENDIENTE';
    let archivoBloqueado = false;
    let fechaInicio: string | null = null;
    let fechaLimite: string | null = null;
    let fechaCierre: string | null = null;
    let fechaBloqueo: string | null = null;
    let observacion: string | null = null;

    if (def.orden < activeOrden) {
      estadoFase = 'APROBADO';
      fechaInicio = exp?.fecha_creacion ? `${String(exp.fecha_creacion).slice(0, 10)}T09:00:00Z` : nowIso;
      fechaCierre = nowIso;
      if (def.codigo_fase === 'VERIFICAR_REQUISITOS' || def.codigo_fase === 'PRESENTACION_ANTEPROYECTO') {
        archivoBloqueado = true;
        fechaBloqueo = nowIso;
      }
    } else if (def.orden === activeOrden) {
      const s1 = String(exp?.subactividad_etapa1 || '');
      const general = String(exp?.estado_expediente || '');
      estadoFase =
        (general === 'OBSERVADO' || (def.orden === 1 && s1.includes('OBSERVADO')))
          ? 'OBSERVADO'
          : 'EN_PROCESO';
      fechaInicio = exp?.fecha_creacion ? `${String(exp.fecha_creacion).slice(0, 10)}T09:00:00Z` : nowIso;
      fechaLimite = new Date(Date.now() + def.plazo_dias_habiles * 24 * 60 * 60 * 1000).toISOString();
      if (def.codigo_fase === 'PRESENTACION_ANTEPROYECTO' && (exp?.anteproyecto_bloqueado || exp?.vbo_asesor_proyecto?.emitido)) {
        archivoBloqueado = true;
        fechaBloqueo = nowIso;
      }
      if (general === 'OBSERVADO' && exp?.comentarios_recientes) {
        observacion = String(exp.comentarios_recientes);
      }
    }

    await client.query(
      `INSERT INTO historial_fases_expediente (
         id, expediente_id, codigo_fase, orden, nombre_fase, descripcion_institucional,
         advertencia_critica, plazo_dias_habiles, fecha_inicio, fecha_limite, fecha_cierre,
         estado_fase, archivo_bloqueado, fecha_bloqueo, detalles_json
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       ON CONFLICT (expediente_id, codigo_fase) DO NOTHING`,
      [
        histId,
        expedienteId,
        def.codigo_fase,
        def.orden,
        def.nombre_fase,
        def.descripcion_institucional,
        def.advertencia_critica,
        def.plazo_dias_habiles,
        fechaInicio || nowIso,
        fechaLimite,
        fechaCierre,
        estadoFase,
        archivoBloqueado,
        fechaBloqueo,
        JSON.stringify({ origen: 'SYNC_7_FASES', ...(observacion ? { observacion } : {}) })
      ]
    );

    // Sincronizar también en proyecto_fases (si existe proyecto con este id) para retrocompatibilidad
    await client.query(
      `INSERT INTO proyecto_fases (
         id, proyecto_id, codigo_fase, orden, nombre_fase, descripcion_institucional,
         advertencia_critica, plazo_dias_habiles, fecha_registro, fecha_cierre,
         estado_fase, archivo_bloqueado, observaciones, detalles_json
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO NOTHING`,
      [
        `${expedienteId}__${def.codigo_fase}`.slice(0, 120),
        expedienteId,
        def.codigo_fase,
        def.orden,
        def.nombre_fase,
        def.descripcion_institucional,
        def.advertencia_critica,
        def.plazo_dias_habiles,
        fechaInicio,
        fechaCierre,
        estadoFase,
        archivoBloqueado,
        observacion,
        JSON.stringify({ origen: 'SYNC_7_FASES' })
      ]
    ).catch(() => { });
  }

  // Sincronización monotónica de estado de fases cuando el expediente avanza de etapa (ej. 3 -> 4 -> 5 -> 6 -> 7)
  if (activeOrden > 1) {
    const nowSyncIso = new Date().toISOString();
    await client.query(
      `UPDATE historial_fases_expediente
       SET estado_fase = 'APROBADO',
           fecha_cierre = COALESCE(fecha_cierre, $2::timestamptz),
           archivo_bloqueado = CASE WHEN orden <= 3 THEN TRUE ELSE archivo_bloqueado END,
           fecha_bloqueo = CASE WHEN orden <= 3 AND fecha_bloqueo IS NULL THEN $2::timestamptz ELSE fecha_bloqueo END
       WHERE expediente_id = $1 AND orden < $3 AND estado_fase <> 'APROBADO'`,
      [expedienteId, nowSyncIso, activeOrden]
    );
    await client.query(
      `UPDATE proyecto_fases
       SET estado_fase = 'APROBADO',
           fecha_cierre = COALESCE(fecha_cierre, $2::timestamptz),
           archivo_bloqueado = CASE WHEN orden <= 3 THEN TRUE ELSE archivo_bloqueado END
       WHERE proyecto_id = $1 AND orden < $3 AND estado_fase <> 'APROBADO'`,
      [expedienteId, nowSyncIso, activeOrden]
    ).catch(() => { });
  }
  if (activeOrden >= 1 && activeOrden <= 7) {
    const nowSyncIso = new Date().toISOString();
    await client.query(
      `UPDATE historial_fases_expediente
       SET estado_fase = 'EN_PROCESO',
           fecha_inicio = COALESCE(fecha_inicio, $2::timestamptz)
       WHERE expediente_id = $1 AND orden = $3 AND estado_fase = 'PENDIENTE'`,
      [expedienteId, nowSyncIso, activeOrden]
    );
    await client.query(
      `UPDATE proyecto_fases
       SET estado_fase = 'EN_PROCESO',
           fecha_registro = COALESCE(fecha_registro, $2::timestamptz)
       WHERE proyecto_id = $1 AND orden = $3 AND estado_fase = 'PENDIENTE'`,
      [expedienteId, nowSyncIso, activeOrden]
    ).catch(() => { });
  }
}

export async function syncExpedienteRowToProyecto(
  client: PoolClient,
  exp: any
): Promise<void> {
  if (!exp || !exp.id) return;
  const proyectoId = String(exp.id);

  const existingExpRes = await client.query(
    'SELECT codigo_proyecto_institucional, codigo_tramite_std_externo, fecha_ingreso_std_externo, estado_std_etapa1, fut_designacion_url, turno_rol, turno_descripcion, estado_eleccion_jurado FROM expedientes_titulacion WHERE id = $1 LIMIT 1',
    [proyectoId]
  );
  const existingProyRes = await client.query(
    'SELECT id, codigo, estado_actual, activo FROM proyectos WHERE id = $1 OR expediente_id = $1 LIMIT 1',
    [proyectoId]
  ).catch(() => ({ rows: [] }));

  const escuelaId =
    exp.escuela_id || exp.escuela_profesional_id || mapSchoolNameToId(exp.escuela_profesional, exp.facultad);
  const tipoProyectoId =
    exp.tipo_proyecto_id || mapModalidadToTipoProyectoId(exp.modalidad_titulacion, exp.nivel_academico);
  const hierarchy = mapLineaTextToHierarchy(exp.linea_investigacion, escuelaId);
  const areaId = exp.area_id || hierarchy.area_id;
  const lineaId = exp.linea_id || hierarchy.linea_id;
  const sublineaId = exp.sublinea_id || hierarchy.sublinea_id;
  const tipoDisenoId = exp.tipo_diseno_id || 'td-tecnologica';
  const tipoInvestId = exp.tipo_investigacion_id || 'ti-aplicada';
  const tipoFinanId = exp.tipo_financiamiento_id || 'tf-auto';
  const { estadoActual, activo } = inferEstadoActualFromExpediente(exp);

  let codigoProyecto =
    existingExpRes.rows[0]?.codigo_proyecto_institucional ||
    existingProyRes.rows[0]?.codigo ||
    exp.codigo_proyecto_institucional ||
    exp.codigo;

  if (!codigoProyecto) {
    const anioStr = String(exp.fecha_creacion || '').slice(0, 4);
    const anio = /^\d{4}$/.test(anioStr) ? parseInt(anioStr, 10) : new Date().getFullYear();
    const gen = await generarCodigoProyectoTransaccional(client, escuelaId, anio);
    codigoProyecto = gen.codigo;
  }

  // Verificar datos de cierre si existen en sustentaciones_y_cierre
  const sustRes = await client.query(
    'SELECT nota_final_promedio, resultado_sustentacion, fecha_hora_sustentacion, archivo_final_url, tramite_expuesto, fecha_exposicion, datos_adicionales FROM sustentaciones_y_cierre WHERE expediente_id = $1 LIMIT 1',
    [proyectoId]
  );
  const sustRow = sustRes.rows[0];
  const calificacionFinal =
    exp.acta_sustentacion_data?.nota_cuantitativa ??
    sustRow?.nota_final_promedio ??
    sustRow?.datos_adicionales?.nota_acta ??
    null;
  const calificacionCualitativa =
    exp.acta_sustentacion_data?.calificacion_cualitativa ??
    sustRow?.resultado_sustentacion ??
    null;
  const archivoFinalUrl =
    sustRow?.archivo_final_url ||
    exp.informe_final_url ||
    exp.solicitud_repositorio_data?.archivo_tesis_final_url ||
    sustRow?.datos_adicionales?.archivo_final_url ||
    null;
  const tramiteExpuesto = Boolean(
    sustRow?.tramite_expuesto ||
    exp.estado_expediente === 'SUSTENTADO' ||
    exp.estado_expediente === 'CONCLUIDO' ||
    exp.acta_sustentacion_data ||
    sustRow?.datos_adicionales?.acta_sustentacion_data
  );

  const existingRow = existingExpRes.rows[0] || {};
  const cleanStdExterno =
    typeof exp.codigo_tramite_std_externo === 'string' && exp.codigo_tramite_std_externo.trim()
      ? exp.codigo_tramite_std_externo.trim()
      : existingRow.codigo_tramite_std_externo || null;

  let inferredEstadoStd: string = exp.estado_std_etapa1 || '';
  if (!inferredEstadoStd) {
    if (
      Number(exp.etapa_actual || 1) > 1 ||
      exp.informe_tecnico_data ||
      exp.resolucion_asesor_data ||
      exp.resolucion_asesor_nro
    ) {
      inferredEstadoStd = 'VERIFICADO_UI';
    } else if (
      [
        'DERIVADO_UNIDAD',
        'EN_EVALUACION_ASESOR_UI',
        'INFORME_TECNICO_EMITIDO',
        'PENDIENTE_RD_ASESOR',
        'RESOLUCION_EMITIDA',
        'RD_ASESOR_DERIVADA_UI',
        'RD_ASESOR_RECEPCIONADA_UI'
      ].includes(String(exp.subactividad_etapa1 || ''))
    ) {
      inferredEstadoStd = 'DERIVADO_A_UI';
    } else if (exp.subactividad_etapa1 === 'OBSERVADO_STD') {
      inferredEstadoStd = 'OBSERVADO_STD';
    } else if (exp.subactividad_etapa1 === 'INGRESADO_STD' && (cleanStdExterno || !exp.requiere_checklist_etapa1)) {
      inferredEstadoStd = 'INGRESADO_STD';
    } else {
      inferredEstadoStd = existingRow.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES';
    }
  }

  let inferredEstadoEleccionJurado: string = exp.estado_eleccion_jurado || existingRow.estado_eleccion_jurado || '';
  if (!inferredEstadoEleccionJurado || inferredEstadoEleccionJurado === 'NO_INICIADO') {
    if (exp.resolucion_jurado_nro || exp.resolucion_jurados_data || Number(exp.etapa_actual || 1) >= 3) {
      inferredEstadoEleccionJurado = 'JURADO_DESIGNADO';
    } else if (exp.acta_comite_data) {
      inferredEstadoEleccionJurado = 'EN_DECANATO_RD';
    } else if (exp.subactividad_etapa2 === 'SESION_COMITE_TERNA') {
      inferredEstadoEleccionJurado = 'EN_COMITE_INVESTIGACION';
    } else if (exp.solicitud_jurado_fut_data?.derivado_a_ui || exp.subactividad_etapa2 === 'FUT_DERIVADO_UI') {
      inferredEstadoEleccionJurado = 'EN_UI';
    } else if (exp.fut_jurado_url || exp.solicitud_jurado_fut_data?.archivo_pdf_url || exp.subactividad_etapa2 === 'FUT_INGRESADO_STD') {
      inferredEstadoEleccionJurado = 'EN_MESA_PARTES';
    } else {
      inferredEstadoEleccionJurado = 'NO_INICIADO';
    }
  }

  let inferredTurnoRol: string = exp.turno_rol || '';
  let inferredTurnoDesc: string = exp.turno_descripcion || '';
  if (!inferredTurnoRol) {
    const et = Number(exp.etapa_actual || 1);
    if (exp.estado_expediente === 'CONCLUIDO' || !activo) {
      inferredTurnoRol = 'Concluido';
      inferredTurnoDesc = 'Trámite de titulación concluido y publicado en Repositorio Institucional.';
    } else if (exp.estado_expediente === 'OBSERVADO' || inferredEstadoStd === 'OBSERVADO_STD') {
      inferredTurnoRol = 'Tesista';
      inferredTurnoDesc = exp.comentarios_recientes || 'Subsanar observaciones registradas para continuar el trámite.';
    } else if (et === 1) {
      if (inferredEstadoStd === 'INGRESADO_STD') {
        inferredTurnoRol = 'Mesa de Partes (STD)';
        inferredTurnoDesc = 'Verificar documentos ingresados y derivar a la Unidad de Investigación.';
      } else if (inferredEstadoStd === 'DERIVADO_A_UI' && !exp.informe_tecnico_data) {
        inferredTurnoRol = 'Unidad de Investigación';
        inferredTurnoDesc = 'Revisar los 3 documentos de Etapa 1 y emitir Informe Técnico / aprobar requisitos.';
      } else if (exp.informe_tecnico_data && !exp.resolucion_asesor_nro && !exp.resolucion_asesor_data) {
        inferredTurnoRol = 'Decanato';
        inferredTurnoDesc = 'Emitir y firmar Resolución Decanal de Designación de Asesor.';
      } else if ((exp.resolucion_asesor_nro || exp.resolucion_asesor_data) && !exp.resolucion_asesor_data?.recepcionada_ui) {
        inferredTurnoRol = exp.resolucion_asesor_data?.derivado_a_ui_por ? 'Unidad de Investigación' : 'Decanato';
        inferredTurnoDesc = exp.resolucion_asesor_data?.derivado_a_ui_por
          ? 'Recepcionar Resolución Decanal de Asesor y habilitar Etapa 2.'
          : 'Derivar Resolución Decanal de Asesor a la Unidad de Investigación.';
      } else {
        inferredTurnoRol = existingRow.turno_rol || 'Tesista';
        inferredTurnoDesc =
          existingRow.turno_descripcion ||
          'Descargar plantillas F.U.T. y Formato 01, recabar firmas y enviar por Mesa de Partes Virtual Interna.';
      }
    } else if (et === 2) {
      if (inferredEstadoEleccionJurado === 'EN_DECANATO_RD') {
        inferredTurnoRol = 'Decanato';
        inferredTurnoDesc = 'Emitir y firmar Resolución Decanal (RD) de Designación de Jurado Evaluador.';
      } else if (inferredEstadoEleccionJurado === 'EN_COMITE_INVESTIGACION') {
        inferredTurnoRol = 'Comité de Investigación';
        inferredTurnoDesc = 'Elegir terna de Jurado Evaluador conforme al reglamento y enviar a Decanato.';
      } else if (inferredEstadoEleccionJurado === 'EN_UI') {
        inferredTurnoRol = 'Unidad de Investigación';
        inferredTurnoDesc = 'Elevar expediente con FUT de Jurado al Comité de Investigación.';
      } else if (inferredEstadoEleccionJurado === 'EN_MESA_PARTES') {
        inferredTurnoRol = 'Mesa de Partes (STD)';
        inferredTurnoDesc = 'Verificar FUT de Solicitud de Jurado y derivar a la Unidad de Investigación.';
      } else if (exp.proyecto_url && !exp.vbo_asesor_proyecto?.emitido) {
        inferredTurnoRol = 'Asesor / Coasesor';
        inferredTurnoDesc = 'Revisar el Anteproyecto de Tesis y otorgar Visto Bueno (V°B°).';
      } else {
        inferredTurnoRol = 'Tesista';
        inferredTurnoDesc = 'Subir Anteproyecto de Tesis y presentar FUT de Solicitud de Jurado en Mesa de Partes Virtual Interna.';
      }
    } else if (et === 3) {
      inferredTurnoRol = 'Jurado Evaluador';
      inferredTurnoDesc = 'Emitir dictamen colegiado sobre el Anteproyecto de Tesis (plazo 15 días hábiles).';
    } else if (et === 4) {
      inferredTurnoRol = 'Asesor / Coasesor';
      inferredTurnoDesc = 'Supervisar y visar los Informes Parciales de avance de investigación.';
    } else if (et === 5) {
      const sustMeta5 = sustRow?.datos_adicionales || {};
      if (exp.resolucion_sustentacion_nro || sustMeta5?.resolucion_sustentacion) {
        inferredTurnoRol = 'Unidad de Investigación';
        inferredTurnoDesc = 'Notificar Resolución Decanal de Sustentación a Tesista, Asesor y Jurados.';
      } else if (sustMeta5?.solicitud_sustentacion_enviada || sustMeta5?.fecha_confirmada_ui) {
        inferredTurnoRol = 'Decanato';
        inferredTurnoDesc = 'Emitir Resolución Decanal de Autorización y Programación de Sustentación.';
      } else if ((exp as any).fut_sustentacion_derivado_ui) {
        inferredTurnoRol = 'Unidad de Investigación';
        inferredTurnoDesc = 'Programar fecha/hora/auditorio y elevar Informe de Sustentación a Decanato.';
      } else if (sustMeta5?.aptitud_jurado === 'APTO') {
        inferredTurnoRol = 'Tesista';
        inferredTurnoDesc = 'Presentar F.U.T., Voucher TUPA N° 401 y Constancia de Similitud en Mesa de Partes (STD).';
      } else {
        inferredTurnoRol = 'Jurado Evaluador';
        inferredTurnoDesc = 'Revisión de Informe Final y declaratoria de aptitud para sustentación.';
      }
    } else if (et === 6) {
      const sustMeta = sustRow?.datos_adicionales || {};
      if (exp.resolucion_sustentacion_data?.recepcionada_ui) {
        inferredTurnoRol = 'Jurado Evaluador';
        inferredTurnoDesc = 'Calificación de sustentación pública y suscripción del Acta Oficial.';
      } else if (exp.resolucion_sustentacion_nro || sustMeta?.resolucion_sustentacion) {
        inferredTurnoRol = 'Unidad de Investigación';
        inferredTurnoDesc = 'Notificar Resolución Decanal de Sustentación al Tesista, Asesor y Jurados.';
      } else if (sustMeta?.solicitud_sustentacion_enviada || sustMeta?.fecha_confirmada_ui) {
        inferredTurnoRol = 'Decanato';
        inferredTurnoDesc = 'Emitir Resolución Decanal de Aprobación de Informe Final y Programación de Sustentación.';
      } else {
        inferredTurnoRol = 'Tesista';
        inferredTurnoDesc = 'Pagar tasa TUPA N° 401 y presentar F.U.T. + Constancia de Aptitud + Voucher en Mesa de Partes (STD).';
      }
    } else {
      inferredTurnoRol = 'Biblioteca Central';
      inferredTurnoDesc = 'Verificación de metadatos y publicación en Repositorio Institucional ALICIA / RENATI.';
    }
  }

  const syncJsonPatch = {
    codigo_proyecto_institucional: String(codigoProyecto),
    estado_std_etapa1: inferredEstadoStd,
    estado_eleccion_jurado: inferredEstadoEleccionJurado,
    turno_rol: inferredTurnoRol,
    turno_descripcion: inferredTurnoDesc
  };

  // Actualizar columnas relacionales en expedientes_titulacion
  await client.query(
    `UPDATE expedientes_titulacion
     SET codigo_proyecto_institucional = COALESCE(codigo_proyecto_institucional, $2),
         proyecto_id = COALESCE(proyecto_id, $1),
         escuela_profesional = COALESCE(escuela_profesional, $3),
         escuela_id = COALESCE(escuela_id, $4),
         area_id = COALESCE(area_id, $5),
         linea_id = COALESCE(linea_id, $6),
         sublinea_id = COALESCE(sublinea_id, $7),
         tipo_proyecto = COALESCE(tipo_proyecto, $8),
         tipo_diseno_id = COALESCE(tipo_diseno_id, $9),
         tipo_investigacion_id = COALESCE(tipo_investigacion_id, $10),
         tipo_financiamiento_id = COALESCE(tipo_financiamiento_id, $11),
         monto_financiamiento = COALESCE(monto_financiamiento, $12),
         resumen = COALESCE(NULLIF(resumen, ''), $13),
         objetivo_general = COALESCE(NULLIF(objetivo_general, ''), $14),
         objetivos_especificos = COALESCE(NULLIF(objetivos_especificos, ''), $15),
         duracion_meses = COALESCE(duracion_meses, $16),
         codigo_publicacion = COALESCE(codigo_publicacion, $17),
         similitud_porcentaje = COALESCE(similitud_porcentaje, $18),
         formato_f1_url = COALESCE(formato_f1_url, $19),
         fut_designacion_url = COALESCE(fut_designacion_url, $21),
         codigo_tramite_std_externo = COALESCE($22::varchar, codigo_tramite_std_externo),
         estado_std_etapa1 = $23::varchar,
         estado_eleccion_jurado = $24::varchar,
         turno_rol = $25::varchar,
         turno_descripcion = $26::text,
         activo = COALESCE(activo, $20),
         datos_adicionales = datos_adicionales || $27::jsonb
     WHERE id = $1`,
    [
      proyectoId,
      String(codigoProyecto),
      exp.escuela_profesional || 'Ingeniería de Sistemas',
      escuelaId,
      areaId,
      lineaId,
      sublineaId,
      exp.tipo_proyecto || (exp.modalidad_titulacion?.includes('Posgrado') ? 'Tesis de Posgrado' : 'Tesis'),
      tipoDisenoId,
      tipoInvestId,
      tipoFinanId,
      exp.monto_financiamiento ?? null,
      exp.resumen || '',
      exp.objetivo_general || exp.objetivos || '',
      exp.objetivos_especificos || exp.problema || '',
      Number(exp.duracion_meses || 12),
      exp.radar_codigo_publicacion || exp.codigo_publicacion || null,
      exp.similitud_porcentaje ?? exp.validacion_bot_duplicidad?.similitud_porcentaje ?? null,
      exp.formato_f1_url || exp.formato_a1_url || null,
      activo,
      exp.fut_designacion_url || existingRow.fut_designacion_url || null,
      cleanStdExterno,
      inferredEstadoStd,
      inferredEstadoEleccionJurado,
      inferredTurnoRol,
      inferredTurnoDesc,
      JSON.stringify(syncJsonPatch)
    ]
  );

  // Mantener sincronizada tabla proyectos (retrocompatibilidad)
  await client.query(
    `INSERT INTO proyectos (
       id, expediente_id, codigo, titulo, resumen, objetivo_general, objetivos_especificos,
       duracion_meses, codigo_publicacion, escuela_profesional_id, tipo_proyecto_id,
       tipo_diseno_id, tipo_investigacion_id, area_id, linea_id, sublinea_id,
       tipo_financiamiento_id, monto_financiamiento, estado_actual, activo, fecha_inicio,
       archivo_final_url, calificacion_final, calificacion_cualitativa, tramite_expuesto, updated_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, NOW())
     ON CONFLICT (id) DO UPDATE SET
       titulo = EXCLUDED.titulo,
       resumen = COALESCE(NULLIF(EXCLUDED.resumen, ''), proyectos.resumen),
       objetivo_general = COALESCE(NULLIF(EXCLUDED.objetivo_general, ''), proyectos.objetivo_general),
       objetivos_especificos = COALESCE(NULLIF(EXCLUDED.objetivos_especificos, ''), proyectos.objetivos_especificos),
       estado_actual = EXCLUDED.estado_actual,
       activo = EXCLUDED.activo,
       archivo_final_url = COALESCE(EXCLUDED.archivo_final_url, proyectos.archivo_final_url),
       calificacion_final = COALESCE(EXCLUDED.calificacion_final, proyectos.calificacion_final),
       calificacion_cualitativa = COALESCE(EXCLUDED.calificacion_cualitativa, proyectos.calificacion_cualitativa),
       tramite_expuesto = proyectos.tramite_expuesto OR EXCLUDED.tramite_expuesto,
       updated_at = NOW()`,
    [
      proyectoId,
      proyectoId,
      codigoProyecto,
      exp.titulo || 'Sin título',
      exp.resumen || '',
      exp.objetivo_general || exp.objetivos || '',
      exp.objetivos_especificos || exp.problema || '',
      Number(exp.duracion_meses || 12),
      exp.radar_codigo_publicacion || exp.codigo_publicacion || null,
      escuelaId,
      tipoProyectoId,
      tipoDisenoId,
      tipoInvestId,
      areaId,
      lineaId,
      sublineaId,
      tipoFinanId,
      exp.monto_financiamiento ?? null,
      estadoActual,
      activo,
      exp.fecha_creacion ? String(exp.fecha_creacion).slice(0, 10) : new Date().toISOString().slice(0, 10),
      archivoFinalUrl,
      calificacionFinal,
      calificacionCualitativa,
      tramiteExpuesto
    ]
  ).catch(() => { });

  // Sincronizar Autor Principal (+ Coautor opcional)
  const autorCountRes = await client.query(
    'SELECT COUNT(*) FROM proyecto_autores WHERE proyecto_id = $1',
    [proyectoId]
  ).catch(() => ({ rows: [{ count: 1 }] }));

  if (Number(autorCountRes.rows[0].count) === 0) {
    const tesistaUserRes = exp.tesista_id
      ? await client.query(
        'SELECT id, nombres_apellidos, apellido_paterno, apellido_materno, nombres, email, celular, codigo_dni, escuela_profesional, datos_adicionales FROM usuarios WHERE id = $1 LIMIT 1',
        [exp.tesista_id]
      )
      : { rows: [] };
    const u = tesistaUserRes.rows[0];
    const parsedAutor = parseSpanishFullName(u?.nombres_apellidos || exp.tesista_nombre);
    await client.query(
      `INSERT INTO proyecto_autores (
         id, proyecto_id, usuario_id, orden, rol_autor,
         apellido_paterno, apellido_materno, nombres, email, celular, codigo_universitario, dni, escuela_nombre
       ) VALUES ($1, $2, $3, 1, 'AUTOR_PRINCIPAL', $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [
        `${proyectoId}__autor_1`,
        proyectoId,
        u?.id || null,
        u?.apellido_paterno || parsedAutor.apellido_paterno,
        u?.apellido_materno || parsedAutor.apellido_materno,
        u?.nombres || parsedAutor.nombres,
        u?.email || `${String(exp.tesista_id || 'tesista')}@undc.edu.pe`,
        u?.celular || u?.datos_adicionales?.celular || null,
        u?.datos_adicionales?.codigo_universitario || exp.formato_a1_data?.tesista_codigo || null,
        u?.codigo_dni || u?.datos_adicionales?.dni || exp.formato_a1_data?.tesista_dni || null,
        u?.escuela_profesional || exp.escuela_profesional || 'Ingeniería de Sistemas'
      ]
    ).catch(() => { });

    if (exp.coautor_nombre) {
      const parsedCo = parseSpanishFullName(exp.coautor_nombre);
      await client.query(
        `INSERT INTO proyecto_autores (
           id, proyecto_id, usuario_id, orden, rol_autor,
           apellido_paterno, apellido_materno, nombres, dni, escuela_nombre
         ) VALUES ($1, $2, NULL, 2, 'COAUTOR', $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [
          `${proyectoId}__autor_2`,
          proyectoId,
          parsedCo.apellido_paterno,
          parsedCo.apellido_materno,
          parsedCo.nombres,
          exp.coautor_dni || null,
          exp.escuela_profesional || 'Ingeniería de Sistemas'
        ]
      ).catch(() => { });
    }
  }

  // Sincronizar Asesor (+ Coasesor opcional)
  const asesorCountRes = await client.query(
    'SELECT COUNT(*) FROM proyecto_asesores WHERE proyecto_id = $1',
    [proyectoId]
  ).catch(() => ({ rows: [{ count: 1 }] }));

  if (Number(asesorCountRes.rows[0].count) === 0 && (exp.asesor_id || exp.asesor_nombre)) {
    const docRes = await client.query(
      `SELECT id, usuario_id, nombre, email, dni, orcid, categoria, especialidad, escuela
       FROM catalogo_docentes_undc
       WHERE id = $1 OR usuario_id = $1 OR LOWER(nombre) = LOWER($2)
       LIMIT 1`,
      [exp.asesor_id || '', exp.asesor_nombre || '']
    );
    const doc = docRes.rows[0];
    const userAsesorRes = (doc?.usuario_id || exp.asesor_id)
      ? await client.query(
        'SELECT id, nombres_apellidos, apellido_paterno, apellido_materno, nombres, email, celular FROM usuarios WHERE id = $1 LIMIT 1',
        [doc?.usuario_id || exp.asesor_id]
      )
      : { rows: [] };
    const ua = userAsesorRes.rows[0];
    const parsedAsesor = parseSpanishFullName(doc?.nombre || ua?.nombres_apellidos || exp.asesor_nombre);
    await client.query(
      `INSERT INTO proyecto_asesores (
         id, proyecto_id, usuario_id, docente_id, rol_asesor, estado_designacion, resolucion_nro,
         apellido_paterno, apellido_materno, nombres, email, celular, especialidad, orcid, categoria_docente
       ) VALUES ($1, $2, $3, $4, 'ASESOR', $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO NOTHING`,
      [
        `${proyectoId}__asesor_1`,
        proyectoId,
        ua?.id || null,
        doc?.id || null,
        exp.resolucion_asesor_nro ? 'DESIGNADO_RD' : 'PROPUESTO',
        exp.resolucion_asesor_nro || null,
        ua?.apellido_paterno || parsedAsesor.apellido_paterno,
        ua?.apellido_materno || parsedAsesor.apellido_materno,
        ua?.nombres || parsedAsesor.nombres,
        doc?.email || ua?.email || null,
        ua?.celular || null,
        doc?.especialidad || doc?.escuela || 'Docente Investigador UNDC',
        doc?.orcid || null,
        doc?.categoria || 'Principal'
      ]
    ).catch(() => { });
  }

  await upsertFasesInicialesParaProyecto(client, proyectoId, estadoActual, exp);
}

export async function runBackfillTaxonomiaYFases(client: PoolClient): Promise<void> {
  // 0. Asegurar catálogos poblados
  await seedCatalogosAcademicosRelacionales(client);

  // 1. Backfill nombres descompuestos y escuela_profesional_id en `usuarios`
  const usersRes = await client.query(
    'SELECT id, nombres_apellidos, apellido_paterno, apellido_materno, nombres, escuela_profesional, escuela_profesional_id, datos_adicionales FROM usuarios'
  );
  for (const u of usersRes.rows) {
    const parsed = parseSpanishFullName(u.nombres_apellidos);
    const escId = u.escuela_profesional
      ? mapSchoolNameToId(u.escuela_profesional, u.datos_adicionales?.facultad)
      : u.escuela_profesional_id;
    await client.query(
      `UPDATE usuarios
       SET apellido_paterno = COALESCE(NULLIF(apellido_paterno, ''), $2),
           apellido_materno = COALESCE(NULLIF(apellido_materno, ''), $3),
           nombres = COALESCE(NULLIF(nombres, ''), $4),
           celular = COALESCE(celular, $5),
           escuela_profesional_id = COALESCE(escuela_profesional_id, $6)
       WHERE id = $1`,
      [
        u.id,
        parsed.apellido_paterno,
        parsed.apellido_materno,
        parsed.nombres,
        u.datos_adicionales?.celular || null,
        escId || null
      ]
    );
  }

  // 2. Backfill `expedientes_titulacion` -> columnas relacionales + `historial_fases_expediente` (7 fases) + tablas alias
  const expRes = await client.query(
    'SELECT id, datos_adicionales FROM expedientes_titulacion ORDER BY created_at ASC'
  );
  for (const row of expRes.rows) {
    const exp = { ...(row.datos_adicionales || {}), id: row.id };
    await syncExpedienteRowToProyecto(client, exp);
  }

  // 2.B Backfill `secuencias_codigo_expediente` desde códigos existentes
  const seqRes = await client.query(
    `SELECT split_part(codigo_proyecto_institucional, '-', 1) AS prefijo,
            CAST(NULLIF(split_part(codigo_proyecto_institucional, '-', 2), '') AS INT) AS anio,
            MAX(CAST(NULLIF(split_part(codigo_proyecto_institucional, '-', 3), '') AS INT)) AS max_num
     FROM expedientes_titulacion
     WHERE codigo_proyecto_institucional ~ '^[A-Z0-9]+-[0-9]{4}-[0-9]+$'
     GROUP BY 1, 2`
  );
  for (const s of seqRes.rows) {
    if (s.prefijo && s.anio && s.max_num) {
      await client.query(
        `INSERT INTO secuencias_codigo_expediente (escuela_prefijo, anio, ultimo_correlativo)
         VALUES ($1, $2, $3)
         ON CONFLICT (escuela_prefijo, anio) DO UPDATE
           SET ultimo_correlativo = GREATEST(secuencias_codigo_expediente.ultimo_correlativo, $3)`,
        [s.prefijo, s.anio, s.max_num]
      );
    }
  }

  // 3. Backfill `sustentaciones_y_cierre` columnas nuevas desde datos_adicionales
  await client.query(
    `UPDATE sustentaciones_y_cierre
     SET archivo_final_url = COALESCE(archivo_final_url, datos_adicionales->>'archivo_final_url'),
         tramite_expuesto = COALESCE(tramite_expuesto, FALSE) OR (datos_adicionales->'acta_sustentacion_data' IS NOT NULL),
         fecha_exposicion = COALESCE(fecha_exposicion, fecha_hora_sustentacion)`
  ).catch(() => { });

  // 4. Backfill `documentos_expediente` -> `fase_documentos` (Fase 1 VERIFICAR_REQUISITOS)
  const docsRes = await client.query(
    `SELECT id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256, tamano_bytes, estado_verificacion, observacion
     FROM documentos_expediente
     WHERE expediente_id IS NOT NULL AND archivo_url IS NOT NULL AND archivo_url <> ''`
  );
  for (const d of docsRes.rows) {
    const faseId = `${d.expediente_id}__VERIFICAR_REQUISITOS`;
    const faseCheck = await client.query('SELECT id FROM proyecto_fases WHERE id = $1 LIMIT 1', [faseId]).catch(() => ({ rowCount: 0 }));
    if (faseCheck.rowCount && faseCheck.rowCount > 0) {
      await client.query(
        `INSERT INTO fase_documentos (
           id, fase_id, proyecto_id, documento_expediente_id, tipo_documento, nombre_archivo,
           archivo_url, hash_sha256, tamano_bytes, estado_documento, observacion
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [
          `fdoc-${d.id}`,
          faseId,
          d.expediente_id,
          d.id,
          d.tipo_documento,
          d.nombre_archivo || `${d.tipo_documento}.pdf`,
          d.archivo_url,
          d.hash_sha256 || null,
          d.tamano_bytes || null,
          ['PENDIENTE', 'PRESENTADO', 'VERIFICADO', 'OBSERVADO'].includes(d.estado_verificacion)
            ? d.estado_verificacion
            : 'PRESENTADO',
          d.observacion || null
        ]
      ).catch(() => { });
    }
  }
}

export function buildExpedienteLegacyPayloadFromProyecto(params: {
  id: string;
  codigoProyecto: string;
  codigoStd: string;
  titulo: string;
  resumen: string;
  objetivo_general: string;
  objetivos_especificos: string;
  duracion_meses: number;
  codigo_publicacion?: string | null;
  escuelaNombre: string;
  facultadNombre: string;
  nivelAcademico: string;
  modalidadTitulacion?: string;
  submodalidad?: string;
  tipoProyectoNombre: string;
  areaNombre?: string;
  lineaNombre: string;
  sublineaNombre: string;
  tipoDisenoNombre?: string;
  tipoInvestigacionNombre?: string;
  tipoFinanciamientoNombre?: string;
  tesistaId: string;
  tesistaNombre: string;
  asesorId: string;
  asesorNombre: string;
  coautorNombre?: string;
  coautorDni?: string;
  coasesorNombre?: string;
  escuelaId: string;
  areaId: string;
  lineaId: string;
  sublineaId: string;
  tipoProyectoId: string;
  tipoDisenoId: string;
  tipoInvestigacionId: string;
  tipoFinanciamientoId?: string | null;
  montoFinanciamiento?: number | null;
  similitudPorcentaje?: number;
  originalidadPorcentaje?: number;
  duplicidadValidadaEn?: string;
  duplicidadResumen?: unknown;
  formatoF1Url?: string;
  formatoF1Nombre?: string;
  futDesignacionUrl?: string;
  futDesignacionNombre?: string;
  codigoTramiteStdExterno?: string | null;
  estadoStdEtapa1?: string;
}) {
  const sim = params.similitudPorcentaje ?? 0;
  const orig = params.originalidadPorcentaje ?? Number(Math.max(0, 100 - sim).toFixed(1));
  const valFecha = params.duplicidadValidadaEn || new Date().toISOString();

  return {
    id: params.id,
    codigo_std: params.codigoStd || '',
    codigo_tramite_std_externo: params.codigoTramiteStdExterno ?? null,
    fecha_ingreso_std_externo: null,
    estado_std_etapa1: params.estadoStdEtapa1 || 'PENDIENTE_MESA_PARTES',
    codigo_proyecto_institucional: params.codigoProyecto,
    nivel_academico: String(params.nivelAcademico || 'PREGRADO').toUpperCase() === 'POSTGRADO' ? 'POSTGRADO' : 'PREGRADO',
    modalidad_titulacion:
      params.modalidadTitulacion ||
      (params.tipoProyectoNombre === 'Tesis' ? 'Tesis de Pregrado' : params.tipoProyectoNombre),
    submodalidad: params.submodalidad || undefined,
    tipo_proyecto: params.tipoProyectoNombre,
    radar_codigo_publicacion: params.codigo_publicacion || undefined,
    tesista_id: params.tesistaId,
    tesista_nombre: params.tesistaNombre,
    coautor_nombre: params.coautorNombre || undefined,
    coautor_dni: params.coautorDni || undefined,
    asesor_id: params.asesorId,
    asesor_nombre: params.asesorNombre,
    coasesor_nombre: params.coasesorNombre || undefined,
    titulo: params.titulo,
    resumen: params.resumen,
    objetivos: params.objetivo_general,
    objetivo_general: params.objetivo_general,
    objetivos_especificos: params.objetivos_especificos,
    problema: params.objetivos_especificos,
    duracion_meses: params.duracion_meses,
    area_investigacion: params.areaNombre || undefined,
    linea_investigacion: params.lineaNombre,
    sublinea_investigacion: params.sublineaNombre,
    tipo_diseno_nombre: params.tipoDisenoNombre || undefined,
    tipo_investigacion_nombre: params.tipoInvestigacionNombre || undefined,
    tipo_financiamiento_nombre: params.tipoFinanciamientoNombre || 'Autofinanciado',
    escuela_id: params.escuelaId,
    escuela_profesional_id: params.escuelaId,
    area_id: params.areaId,
    linea_id: params.lineaId,
    sublinea_id: params.sublineaId,
    tipo_proyecto_id: params.tipoProyectoId,
    tipo_diseno_id: params.tipoDisenoId,
    tipo_investigacion_id: params.tipoInvestigacionId,
    tipo_financiamiento_id: params.tipoFinanciamientoId || null,
    monto_financiamiento: params.montoFinanciamiento ?? null,
    similitud_porcentaje: sim,
    originalidad_porcentaje: orig,
    duplicidad_validada_en: valFecha,
    duplicidad_resumen_json: params.duplicidadResumen || null,
    formato_f1_url: params.formatoF1Url || undefined,
    formato_a1_url: params.formatoF1Url || undefined,
    formato_f1_nombre: params.formatoF1Nombre || `Formato_N01_${params.codigoProyecto}.pdf`,
    fut_designacion_url: params.futDesignacionUrl || undefined,
    fut_designacion_nombre: params.futDesignacionNombre || `FUT_Designacion_Asesor_${params.codigoProyecto}.pdf`,
    validacion_bot_duplicidad: {
      similitud_porcentaje: sim,
      originalidad_porcentaje: orig,
      estado: sim >= 50 ? 'ALERTA_SIMILITUD' : sim >= 35 ? 'EN_REVISION' : 'APROBADO_SIN_DUPLICIDAD',
      fecha_analisis: valFecha
    },
    etapa_actual: 1,
    subactividad_etapa1: 'REGISTRO_PROPUESTA',
    estado_expediente: 'EN_TRAMITE',
    estado_eleccion_jurado: 'NO_INICIADO',
    turno_rol: 'Tesista',
    turno_descripcion: 'Descargar plantillas F.U.T. y Formato 01, recabar firmas y presentar los 3 requisitos en Mesa de Partes Virtual Interna.',
    requiere_checklist_etapa1: true,
    fecha_creacion: new Date().toISOString().slice(0, 10),
    facultad: params.facultadNombre,
    escuela_profesional: params.escuelaNombre,
    comentarios_recientes: `Proyecto ${params.codigoProyecto} registrado con originalidad aprobada (${orig}%). Pendiente de ingreso de los 3 requisitos en Mesa de Partes Virtual Interna.`
  };
}
