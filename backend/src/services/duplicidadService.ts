export interface QueryLike {
  query: (sql: string, params?: any[]) => Promise<{ rows: any[]; rowCount?: number | null }>;
}

export const UMBRAL_DUPLICIDAD_BLOQUEO = 50;
export const UMBRAL_DUPLICIDAD_ADVERTENCIA = 35;

export interface DuplicidadInput {
  titulo: string;
  resumen?: string;
  objetivo_general?: string;
  objetivos_especificos?: string;
  expediente_id_excluir?: string;
}

export interface CoincidenciaDuplicidad {
  codigo: string;
  titulo: string;
  autor: string;
  anio: number;
  origen: 'REPOSITORIO_HISTORICO' | 'EXPEDIENTE_ACTIVO' | 'EXPEDIENTE_CONCLUIDO';
  similitud: number;
  palabras_coincidentes?: string[];
}

export type NivelDuplicidad = 'APROBADO' | 'ADVERTENCIA' | 'BLOQUEADO';

export interface ResultadoValidacionDuplicidad {
  porcentaje_maximo: number;
  originalidad: number;
  nivel: NivelDuplicidad;
  bloqueado: boolean;
  mensaje: string;
  umbral_bloqueo: number;
  umbral_advertencia: number;
  coincidencias: CoincidenciaDuplicidad[];
}

// Stopwords comunes del español + términos académicos genéricos que no aportan originalidad temática
const STOPWORDS_ACADEMICAS = new Set([
  'sistema',
  'implementacion',
  'desarrollo',
  'propuesta',
  'mejora',
  'gestion',
  'estudio',
  'analisis',
  'aplicacion',
  'universidad',
  'institucion',
  'en',
  'la',
  'el',
  'de',
  'para',
  'mediante',
  'un',
  'una',
  'unos',
  'unas',
  'los',
  'las',
  'del',
  'al',
  'por',
  'con',
  'su',
  'sus',
  'se',
  'y',
  'o',
  'e',
  'a',
  'entre',
  'sobre',
  'como',
  'que',
  'no',
  'si',
  'es',
  'son',
  'hacia',
  'desde',
  'hasta',
  'sin',
  'segun',
  'diseno',
  'proyecto',
  'tesis',
  'investigacion',
  'evaluacion',
  'modelo',
  'traves',
  'uso'
]);

const ACRONIMOS_DOS_LETRAS = new Set(['ia', 'ml', 'bi', 'ti', 'bd', '3d', '4g', '5g', 'qr', 'ar', 'vr']);

export function normalizarTextoDuplicidad(texto?: string | null): string {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extraerTokensClave(texto?: string | null): string[] {
  const norm = normalizarTextoDuplicidad(texto);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter(token => {
      if (!token) return false;
      if (STOPWORDS_ACADEMICAS.has(token)) return false;
      if (token.length >= 3) return true;
      return ACRONIMOS_DOS_LETRAS.has(token) || /^\d{2,}$/.test(token);
    });
}

export function generarBigramas(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    out.push(`${tokens[i]}_${tokens[i + 1]}`);
    if (i < tokens.length - 2) {
      out.push(`${tokens[i]}~${tokens[i + 2]}`);
    }
  }
  return out;
}

function calcularSimilitudConjuntos(aList: string[], bList: string[]): {
  dice: number;
  interseccion: string[];
} {
  const setA = new Set(aList);
  const setB = new Set(bList);
  if (setA.size === 0 || setB.size === 0) {
    return { dice: 0, interseccion: [] };
  }
  const interseccion = [...setA].filter(t => setB.has(t));
  const dice = (2 * interseccion.length) / (setA.size + setB.size);
  return { dice, interseccion };
}

function calcularSimilitudTextos(
  textoA: string,
  textoB: string,
  keywordsExtraB: string[] = []
): { score: number; coincidentes: string[] } {
  const normA = normalizarTextoDuplicidad(textoA);
  const normB = normalizarTextoDuplicidad(textoB);
  if (!normA || !normB) return { score: 0, coincidentes: [] };
  if (normA === normB) {
    return { score: 100, coincidentes: extraerTokensClave(textoA) };
  }

  const tokensA = extraerTokensClave(textoA);
  const tokensB = extraerTokensClave(textoB);
  if (tokensA.length === 0 || tokensB.length === 0) {
    return { score: 0, coincidentes: [] };
  }

  const { dice: diceTokens, interseccion } = calcularSimilitudConjuntos(tokensA, tokensB);
  const bigramsA = generarBigramas(tokensA);
  const bigramsB = generarBigramas(tokensB);
  const { dice: diceBigrams } = calcularSimilitudConjuntos(bigramsA, bigramsB);

  const blended =
    bigramsA.length > 0 && bigramsB.length > 0
      ? Math.max(diceTokens, diceTokens * 0.7 + diceBigrams * 0.3)
      : diceTokens;

  let baseScore = blended;

  // Refuerzo por palabras clave del repositorio histórico si existe coincidencia directa
  if (keywordsExtraB.length > 0 && interseccion.length > 0) {
    const kwTokens = keywordsExtraB.flatMap(k => extraerTokensClave(k));
    const kwSet = new Set(kwTokens);
    const inputSet = new Set(tokensA);
    const kwMatched = [...kwSet].filter(k => inputSet.has(k)).length;
    const kwCoverage = kwSet.size > 0 ? kwMatched / kwSet.size : 0;
    baseScore = Math.max(baseScore, baseScore * 0.8 + kwCoverage * 0.35);
  }

  return {
    score: Math.min(100, baseScore * 100),
    coincidentes: interseccion
  };
}

/**
 * Ejecuta el motor anti-duplicidad sobre PostgreSQL comparando contra TODAS las filas de
 * `repositorio_tesis_historicas` y `expedientes_titulacion` (activos y concluidos, excluyendo anulados/rechazados).
 */
export async function analizarDuplicidadProyecto(
  db: QueryLike,
  input: DuplicidadInput
): Promise<ResultadoValidacionDuplicidad> {
  const titulo = String(input.titulo || '').trim();
  const objGeneral = String(input.objetivo_general || '').trim();
  const objEspecificos = String(input.objetivos_especificos || '').trim();
  const resumen = String(input.resumen || '').trim();
  const excludeId = String(input.expediente_id_excluir || '').trim();

  if (extraerTokensClave(titulo).length === 0 && normLength(titulo) < 6) {
    return {
      porcentaje_maximo: 0,
      originalidad: 100,
      nivel: 'APROBADO',
      bloqueado: false,
      mensaje: 'Ingrese el título de la investigación y su objetivo general para validar originalidad.',
      umbral_bloqueo: UMBRAL_DUPLICIDAD_BLOQUEO,
      umbral_advertencia: UMBRAL_DUPLICIDAD_ADVERTENCIA,
      coincidencias: []
    };
  }

  const [repoRes, expRes] = await Promise.all([
    db.query('SELECT id, titulo, autor, anio, escuela, palabras_clave FROM repositorio_tesis_historicas'),
    db.query(
      `SELECT id,
              COALESCE(codigo_proyecto_institucional, codigo_expediente, id) AS codigo,
              titulo_tesis,
              resumen,
              objetivo_general,
              objetivos_especificos,
              estado_general,
              COALESCE(activo, TRUE) AS activo,
              EXTRACT(YEAR FROM COALESCE(fecha_inicio, created_at))::int AS anio,
              datos_adicionales
       FROM expedientes_titulacion
       WHERE id <> $1
         AND UPPER(COALESCE(estado_general, 'EN_TRAMITE')) NOT IN ('ANULADO', 'RECHAZADO')`,
      [excludeId]
    )
  ]);

  const nucleoInput = [titulo, objGeneral, objEspecificos, resumen].filter(Boolean).join(' ');
  const coincidenciasRaw: CoincidenciaDuplicidad[] = [];

  // 1. Comparación contra repositorio histórico de tesis UNDC
  for (const row of repoRes.rows) {
    const kwList = Array.isArray(row.palabras_clave) ? row.palabras_clave : [];
    const simTit = calcularSimilitudTextos(titulo, row.titulo || '', kwList);
    const simNucleo = objGeneral
      ? calcularSimilitudTextos(nucleoInput, `${row.titulo || ''} ${kwList.join(' ')}`, kwList)
      : simTit;

    const finalSim =
      simTit.score >= 99.5
        ? 100
        : Number(Math.max(simTit.score, simTit.score * 0.75 + simNucleo.score * 0.25).toFixed(1));

    if (finalSim > 0) {
      coincidenciasRaw.push({
        codigo: String(row.id),
        titulo: String(row.titulo || ''),
        autor: String(row.autor || 'Repositorio UNDC'),
        anio: Number(row.anio || 2024),
        origen: 'REPOSITORIO_HISTORICO',
        similitud: finalSim,
        palabras_coincidentes: simTit.coincidentes.slice(0, 8)
      });
    }
  }

  // 2. Comparación contra TODOS los expedientes existentes (activos y concluidos)
  for (const row of expRes.rows) {
    const meta = row.datos_adicionales || {};
    const targetTitulo = String(row.titulo_tesis || meta.titulo || '').trim();
    if (!targetTitulo) continue;

    const targetObjGral = String(row.objetivo_general || meta.objetivo_general || meta.objetivos || '').trim();
    const targetObjEsp = String(row.objetivos_especificos || meta.objetivos_especificos || '').trim();
    const targetResumen = String(row.resumen || meta.resumen || '').trim();
    const nucleoTarget = [targetTitulo, targetObjGral, targetObjEsp, targetResumen].filter(Boolean).join(' ');

    const simTit = calcularSimilitudTextos(titulo, targetTitulo);
    const simNucleo =
      objGeneral || targetObjGral ? calcularSimilitudTextos(nucleoInput, nucleoTarget) : simTit;

    const combinado =
      simTit.score >= 99.5
        ? 100
        : targetObjGral && objGeneral
        ? simTit.score * 0.65 + simNucleo.score * 0.35
        : Math.max(simTit.score, simNucleo.score * 0.85);

    const finalSim = Number(Math.min(100, Math.max(simTit.score * 0.9, combinado)).toFixed(1));

    if (finalSim > 0) {
      const esConcluido = row.estado_general === 'CONCLUIDO' || row.activo === false;
      coincidenciasRaw.push({
        codigo: String(row.codigo || row.id),
        titulo: targetTitulo,
        autor: String(meta.tesista_nombre || 'Tesista UNDC'),
        anio: Number(row.anio || new Date().getFullYear()),
        origen: esConcluido ? 'EXPEDIENTE_CONCLUIDO' : 'EXPEDIENTE_ACTIVO',
        similitud: finalSim,
        palabras_coincidentes: simTit.coincidentes.slice(0, 8)
      });
    }
  }

  coincidenciasRaw.sort((a, b) => b.similitud - a.similitud);
  const top5 = coincidenciasRaw.slice(0, 5);
  const porcentajeMaximo = top5.length > 0 ? top5[0].similitud : 0;
  const originalidad = Number(Math.max(0, 100 - porcentajeMaximo).toFixed(1));

  let nivel: NivelDuplicidad = 'APROBADO';
  let bloqueado = false;
  let mensaje =
    porcentajeMaximo > 0
      ? `Título y alcance aprobados por el filtro anti-duplicidad (${porcentajeMaximo}% de similitud, ${originalidad}% de originalidad).`
      : 'Título y alcance aprobados por el filtro anti-duplicidad (100% originalidad frente al repositorio y trámites activos).';

  if (porcentajeMaximo >= UMBRAL_DUPLICIDAD_BLOQUEO) {
    nivel = 'BLOQUEADO';
    bloqueado = true;
    mensaje = `Título duplicado o demasiado similar (${porcentajeMaximo}% >= ${UMBRAL_DUPLICIDAD_BLOQUEO}%). Modifica tu título y objetivos para continuar.`;
  } else if (porcentajeMaximo >= UMBRAL_DUPLICIDAD_ADVERTENCIA) {
    nivel = 'ADVERTENCIA';
    bloqueado = false;
    mensaje = `Similitud moderada detectada (${porcentajeMaximo}%). Puedes continuar, pero se recomienda diferenciar las variables u objeto de estudio respecto a las coincidencias.`;
  }

  return {
    porcentaje_maximo: porcentajeMaximo,
    originalidad,
    nivel,
    bloqueado,
    mensaje,
    umbral_bloqueo: UMBRAL_DUPLICIDAD_BLOQUEO,
    umbral_advertencia: UMBRAL_DUPLICIDAD_ADVERTENCIA,
    coincidencias: top5
  };
}

function normLength(t: string): number {
  return normalizarTextoDuplicidad(t).length;
}
