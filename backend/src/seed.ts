import { Pool } from 'pg';
import crypto from 'crypto';
import {
  INITIAL_USERS,
  INITIAL_SOLICITUDES_USUARIO,
  INITIAL_EXPEDIENTES,
  INITIAL_JURADOS,
  INITIAL_INFORMES_PARCIALES,
  INITIAL_SUSTENTACIONES,
  INITIAL_STD_NOTIFICACIONES,
  INITIAL_FERIAS_FINFO,
  CATALOGO_DOCENTES_UNDC,
  TESIS_REPOSITORIO_UNDC
} from './seedData';
import { runBackfillTaxonomiaYFases } from './services/proyectosService';

function toAsciiLettersUpper(input?: string | null): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

export function generateInstitutionalUsernameBase(params: {
  nombres?: string | null;
  apellidoPaterno?: string | null;
  apellidoMaterno?: string | null;
  nombresApellidos?: string | null;
  emailFallback?: string | null;
}): string {
  const { nombres, apellidoPaterno, apellidoMaterno, nombresApellidos, emailFallback } = params;

  if (nombres && apellidoPaterno) {
    const firstWord = String(nombres).trim().split(/\s+/)[0] || '';
    const iniNombre = toAsciiLettersUpper(firstWord).slice(0, 1);
    const pat = toAsciiLettersUpper(apellidoPaterno);
    const iniMaterno = toAsciiLettersUpper(apellidoMaterno || '').slice(0, 1);
    const candidate = `${iniNombre}${pat}${iniMaterno}`.slice(0, 48);
    if (candidate.length >= 3) return candidate;
  }

  let cleanedFull = String(nombresApellidos || '')
    .replace(/\([^)]*\)/g, ' ')
    .trim();
  while (/^(dr\.?|dra\.?|mg\.?|msc\.?|ing\.?|lic\.?|bach\.?|c\.?p\.?c\.?|econ\.?)\s+/i.test(cleanedFull)) {
    cleanedFull = cleanedFull.replace(/^(dr\.?|dra\.?|mg\.?|msc\.?|ing\.?|lic\.?|bach\.?|c\.?p\.?c\.?|econ\.?)\s+/i, '').trim();
  }

  const words = cleanedFull
    .split(/\s+/)
    .map(w => toAsciiLettersUpper(w))
    .filter(Boolean);

  if (words.length >= 3) {
    const base = `${words[0][0]}${words[words.length - 2]}${words[words.length - 1][0]}`.slice(0, 48);
    if (base.length >= 3) return base;
  }
  if (words.length === 2) {
    const base = `${words[0][0]}${words[1]}`.slice(0, 48);
    if (base.length >= 3) return base;
  }
  if (words.length === 1 && words[0].length >= 3) {
    return words[0].slice(0, 48);
  }

  const emailLocal = String(emailFallback || '').split('@')[0] || 'USUARIO';
  return (toAsciiLettersUpper(emailLocal) || 'USUARIOGEDIPI').slice(0, 48);
}

export async function allocateUniqueUsername(
  client: { query: (sql: string, params?: any[]) => Promise<any> },
  baseCandidate: string
): Promise<string> {
  const cleanBase = (toAsciiLettersUpper(baseCandidate) || 'USUARIO').slice(0, 48);
  const res = await client.query(
    'SELECT UPPER(username) AS u FROM usuarios WHERE username IS NOT NULL AND UPPER(username) LIKE $1',
    [`${cleanBase}%`]
  );
  const used = new Set<string>((res.rows || []).map((r: any) => String(r.u || '').toUpperCase()));
  if (!used.has(cleanBase)) return cleanBase;
  let suffix = 2;
  while (used.has(`${cleanBase}${suffix}`)) {
    suffix += 1;
  }
  return `${cleanBase}${suffix}`;
}

async function backfillMissingUsernames(client: any): Promise<void> {
  const missingRes = await client.query(
    `SELECT id, nombres_apellidos, email, datos_adicionales
     FROM usuarios
     WHERE username IS NULL OR BTRIM(username) = ''
     ORDER BY created_at ASC, id ASC`
  );
  for (const row of missingRes.rows || []) {
    const base = generateInstitutionalUsernameBase({
      nombresApellidos: row.nombres_apellidos || row.datos_adicionales?.nombre,
      emailFallback: row.email
    });
    const uniqueUsername = await allocateUniqueUsername(client, base);
    await client.query(
      `UPDATE usuarios
       SET username = $1,
           activo = COALESCE(activo, TRUE),
           debe_cambiar_password = COALESCE(debe_cambiar_password, FALSE),
           datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || jsonb_build_object('username', $2::text)
       WHERE id = $3`,
      [uniqueUsername, uniqueUsername, row.id]
    );
  }
}

async function seedExtendedUndcModulesIfEmpty(client: any, force = false): Promise<void> {
  // 13. Radar de Pertinencia
  const radarCount = parseInt((await client.query('SELECT COUNT(*) FROM radar_pertinencia')).rows[0].count, 10);
  if (radarCount === 0 || force) {
    const initialRadar = [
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
    for (const r of initialRadar) {
      await client.query(
        `INSERT INTO radar_pertinencia (id, codigo_publicacion, titulo_problema, linea_investigacion, escuela_profesional, descripcion, publicado_por, fecha_publicacion, estado, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [r.id, r.codigo_publicacion, r.titulo_problema, r.linea_investigacion, r.escuela_profesional, r.descripcion, r.publicado_por, r.fecha_publicacion, r.estado, JSON.stringify(r)]
      );
    }
  }

  // 14. Proyectos de Investigación Docente
  const pdocCount = parseInt((await client.query('SELECT COUNT(*) FROM proyectos_investigacion_docente')).rows[0].count, 10);
  if (pdocCount === 0 || force) {
    const initialPdoc = [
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
        informes_trimestrales: []
      }
    ];
    for (const p of initialPdoc) {
      await client.query(
        `INSERT INTO proyectos_investigacion_docente (id, codigo_proyecto, docente_lider_id, docente_lider_nombre, modalidad_docente, tipo_financiamiento, monto_soles, escuela_profesional, linea_investigacion, estado, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.codigo_proyecto, p.docente_lider_id, p.docente_lider_nombre, p.modalidad, p.tipo_financiamiento, p.monto_soles, p.escuela_profesional, p.linea_investigacion, p.estado, JSON.stringify(p)]
      );
    }
  }

  // 15. Trámites Especiales UNDC (Caps. IX y X)
  const tespCount = parseInt((await client.query('SELECT COUNT(*) FROM tramites_especiales_undc')).rows[0].count, 10);
  if (tespCount === 0 || force) {
    const initialTesp = [
      {
        id: 'tesp-001',
        codigo_std: 'STD-ESP-2026-001',
        tipo_tramite: 'CONVALIDACION_UNIV_DENEGADA',
        solicitante_nombre: 'Bach. Lucía Fernanda Paredes Quispe',
        solicitante_dni: '72941852',
        escuela_profesional: 'Administración',
        universidad_origen: 'Universidad Privada del Centro (Licencia Denegada SUNEDU)',
        codigo_licencia_denegada: 'RCD-N°-112-2019-SUNEDU/CD',
        plazo_dias_habiles: 10,
        fecha_registro: '2026-11-04',
        estado: 'EN_EVALUACION_UGT'
      }
    ];
    for (const t of initialTesp) {
      await client.query(
        `INSERT INTO tramites_especiales_undc (id, codigo_std, tipo_tramite, solicitante_nombre, solicitante_dni, escuela_profesional, plazo_dias_habiles, estado, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [t.id, t.codigo_std, t.tipo_tramite, t.solicitante_nombre, t.solicitante_dni, t.escuela_profesional, t.plazo_dias_habiles, t.estado, JSON.stringify(t)]
      );
    }
  }

  // 16. Excedencias de Similitud/IA y Anexo 1 Digital
  const excCount = parseInt((await client.query('SELECT COUNT(*) FROM excedencias_similitud_anexo1')).rows[0].count, 10);
  if (excCount === 0 || force) {
    const initialExc = [
      {
        id: 'exc-001',
        tipo_registro: 'EXCEDENCIA_ETICA',
        expediente_id: 'exp-undc-2026-003',
        codigo_std: 'STD-2026-00419',
        solicitante_nombre: 'Bach. Diego Armando Rojas Torres',
        porcentaje_similitud: 24.6,
        umbral_maximo: 20,
        dictamen_comite_etica: 'PENDIENTE',
        fecha_registro: '2026-11-10'
      }
    ];
    for (const e of initialExc) {
      await client.query(
        `INSERT INTO excedencias_similitud_anexo1 (id, tipo_registro, expediente_id, solicitante_nombre, porcentaje_similitud, umbral_maximo, estado, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [e.id, e.tipo_registro, e.expediente_id, e.solicitante_nombre, e.porcentaje_similitud, e.umbral_maximo, e.dictamen_comite_etica, JSON.stringify(e)]
      );
    }
  }
}

export async function seedInitialData(pool: Pool, force = false): Promise<void> {
  const client = await pool.connect();
  try {
    const userCountRes = await client.query('SELECT COUNT(*) FROM usuarios');
    const userCount = parseInt(userCountRes.rows[0].count, 10);
    const docCountRes = await client.query('SELECT COUNT(*) FROM catalogo_docentes_undc');
    const docCount = parseInt(docCountRes.rows[0].count, 10);

    if (userCount > 0 && !force) {
      await seedExtendedUndcModulesIfEmpty(client, false);
      // Asegurar nuevos usuarios docentes del catálogo sin sobrescribir expedientes existentes
      const defaultSalt = 'undc2026salt0001';
      const defaultPasswordHash = `scrypt$${defaultSalt}$${crypto.scryptSync('123456', defaultSalt, 64).toString('hex')}`;
      for (const u of INITIAL_USERS as any[]) {
        const { password: _p, password_hash: _ph, ...safeUser } = u;
        await client.query(
          `INSERT INTO usuarios (id, nombres_apellidos, codigo_dni, email, password_hash, rol, escuela_profesional, datos_adicionales)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (id) DO UPDATE SET
             codigo_dni = COALESCE(NULLIF(usuarios.codigo_dni, usuarios.id), EXCLUDED.codigo_dni),
             datos_adicionales = usuarios.datos_adicionales || jsonb_build_object('dni', COALESCE(usuarios.datos_adicionales->>'dni', EXCLUDED.datos_adicionales->>'dni'))`,
          [u.id, u.nombre, u.dni || u.codigo_universitario || u.id, u.email, defaultPasswordHash, u.rol, u.escuela_profesional || null, JSON.stringify(safeUser)]
        );
      }
      for (const doc of CATALOGO_DOCENTES_UNDC as any[]) {
        await client.query(
          `INSERT INTO catalogo_docentes_undc (
             id, usuario_id, nombre, dni, email, categoria, especialidad, codigo_renacyt, orcid, es_renacyt,
             carga_asesorias, disponible, motivo_indisponibilidad, tope_asesorias, tope_jurados, escuela, lineas_especialidad, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
           ON CONFLICT (id) DO UPDATE SET
             usuario_id = EXCLUDED.usuario_id,
             nombre = EXCLUDED.nombre,
             dni = EXCLUDED.dni,
             email = EXCLUDED.email,
             categoria = EXCLUDED.categoria,
             especialidad = EXCLUDED.especialidad,
             codigo_renacyt = EXCLUDED.codigo_renacyt,
             orcid = EXCLUDED.orcid,
             es_renacyt = EXCLUDED.es_renacyt,
             disponible = CASE WHEN catalogo_docentes_undc.nombre = EXCLUDED.nombre THEN COALESCE(catalogo_docentes_undc.disponible, EXCLUDED.disponible) ELSE EXCLUDED.disponible END,
             motivo_indisponibilidad = CASE WHEN catalogo_docentes_undc.nombre = EXCLUDED.nombre THEN COALESCE(catalogo_docentes_undc.motivo_indisponibilidad, EXCLUDED.motivo_indisponibilidad) ELSE EXCLUDED.motivo_indisponibilidad END,
             tope_asesorias = COALESCE(catalogo_docentes_undc.tope_asesorias, EXCLUDED.tope_asesorias),
             tope_jurados = COALESCE(catalogo_docentes_undc.tope_jurados, EXCLUDED.tope_jurados),
             escuela = EXCLUDED.escuela,
             lineas_especialidad = EXCLUDED.lineas_especialidad,
             datos_adicionales = EXCLUDED.datos_adicionales || jsonb_build_object(
               'disponible', CASE WHEN catalogo_docentes_undc.nombre = EXCLUDED.nombre THEN COALESCE((catalogo_docentes_undc.datos_adicionales->>'disponible')::boolean, EXCLUDED.disponible) ELSE EXCLUDED.disponible END,
               'motivo_indisponibilidad', CASE WHEN catalogo_docentes_undc.nombre = EXCLUDED.nombre THEN COALESCE(catalogo_docentes_undc.motivo_indisponibilidad, EXCLUDED.motivo_indisponibilidad) ELSE EXCLUDED.motivo_indisponibilidad END
             )`,
          [
            doc.id,
            doc.usuario_id || null,
            doc.nombre,
            doc.dni,
            doc.email,
            doc.categoria,
            doc.especialidad,
            doc.codigo_renacyt || null,
            doc.orcid || null,
            Boolean(doc.es_renacyt),
            doc.carga_asesorias || 0,
            doc.disponible !== false,
            doc.motivo_indisponibilidad || null,
            doc.tope_asesorias || 3,
            doc.tope_jurados || 5,
            doc.escuela || null,
            JSON.stringify(doc.lineas_especialidad || []),
            JSON.stringify(doc)
          ]
        );
      }
      // Backfill usuario_creado_id en solicitudes aprobadas cuando coincida email
      await client.query(
        `UPDATE solicitudes_usuario_gedipi s
         SET usuario_creado_id = u.id,
             datos_adicionales = s.datos_adicionales || jsonb_build_object('usuario_creado_id', u.id)
         FROM usuarios u
         WHERE s.estado = 'APROBADO'
           AND s.usuario_creado_id IS NULL
           AND LOWER(s.email_institucional) = LOWER(u.email)`
      );
      await backfillMissingUsernames(client);
      await runBackfillTaxonomiaYFases(client);
      console.log(`[PostgreSQL Seed] Base de datos activa sincronizada (${userCount} usuarios previos conservados, catálogo P1 actualizado).`);
      return;
    }

    console.log('[PostgreSQL Seed] Sembrando datos maestros iniciales en PostgreSQL...');
    await client.query('BEGIN');

    if (force) {
      await client.query('TRUNCATE TABLE fase_documentos, proyecto_fases, proyecto_asesores, proyecto_autores, proyectos, proyecto_correlativos, documentos_expediente, excedencias_similitud_anexo1, tramites_especiales_undc, proyectos_investigacion_docente, radar_pertinencia, repositorio_tesis_historicas, catalogo_docentes_undc, bitacora_auditoria_oti, resoluciones_firmadas_decanato, ferias_finfo_logistica, tramites_std_notificaciones, sustentaciones_y_cierre, informes_parciales, jurados_asignados, expedientes_titulacion, solicitudes_usuario_gedipi, usuarios CASCADE');
    }

    // 1. Usuarios (con hash criptográfico scrypt en password_hash y datos_adicionales sanitizados)
    const defaultSalt = 'undc2026salt0001';
    const defaultPasswordHash = `scrypt$${defaultSalt}$${crypto.scryptSync('123456', defaultSalt, 64).toString('hex')}`;
    for (const u of INITIAL_USERS as any[]) {
      const { password: _p, password_hash: _ph, ...safeUser } = u;
      await client.query(
        `INSERT INTO usuarios (id, nombres_apellidos, codigo_dni, email, password_hash, rol, escuela_profesional, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           nombres_apellidos = EXCLUDED.nombres_apellidos,
           email = EXCLUDED.email,
           password_hash = COALESCE(usuarios.password_hash, EXCLUDED.password_hash),
           rol = EXCLUDED.rol,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [u.id, u.nombre, u.dni || u.codigo_universitario || u.id, u.email, defaultPasswordHash, u.rol, u.escuela_profesional || null, JSON.stringify(safeUser)]
      );
    }

    // 2. Solicitudes de Usuario
    for (const s of INITIAL_SOLICITUDES_USUARIO as any[]) {
      await client.query(
        `INSERT INTO solicitudes_usuario_gedipi (id, dni_codigo, nombres_apellidos, email_institucional, escuela_profesional, estado, usuario_creado_id, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           estado = EXCLUDED.estado,
           usuario_creado_id = COALESCE(solicitudes_usuario_gedipi.usuario_creado_id, EXCLUDED.usuario_creado_id),
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [s.id, s.tesista_dni || s.tesista_codigo, s.tesista_nombre, s.tesista_email, s.escuela_profesional, s.estado, s.usuario_creado_id || null, JSON.stringify(s)]
      );
    }

    // 3. Expedientes de Titulación
    for (const exp of INITIAL_EXPEDIENTES) {
      await client.query(
        `INSERT INTO expedientes_titulacion (
           id, codigo_expediente, tesista_id, asesor_id, titulo_tesis,
           linea_investigacion, porcentaje_similitud, etapa_actual, estado_general, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO UPDATE SET
           titulo_tesis = EXCLUDED.titulo_tesis,
           etapa_actual = EXCLUDED.etapa_actual,
           estado_general = EXCLUDED.estado_general,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          exp.id,
          exp.codigo_std,
          exp.tesista_id,
          exp.asesor_id,
          exp.titulo,
          exp.linea_investigacion,
          exp.validacion_bot_duplicidad?.similitud_porcentaje || 0,
          exp.etapa_actual,
          exp.estado_expediente,
          JSON.stringify(exp)
        ]
      );
    }

    // 4. Jurados Asignados
    for (const j of INITIAL_JURADOS) {
      await client.query(
        `INSERT INTO jurados_asignados (
           id, expediente_id, presidente_id, secretario_id, vocal_id,
           dictamen_presidente, dictamen_secretario, dictamen_vocal, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           dictamen_presidente = EXCLUDED.dictamen_presidente,
           dictamen_secretario = EXCLUDED.dictamen_secretario,
           dictamen_vocal = EXCLUDED.dictamen_vocal,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          j.id,
          j.expediente_id,
          j.presidente_id,
          j.secretario_id,
          j.vocal_id,
          j.dictamen_presidente,
          j.dictamen_secretario,
          j.dictamen_vocal,
          JSON.stringify(j)
        ]
      );
    }

    // 5. Informes Parciales
    for (const inf of INITIAL_INFORMES_PARCIALES) {
      await client.query(
        `INSERT INTO informes_parciales (
           id, expediente_id, numero_entrega, estado_asesor, aprobado_unidad_inv, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           estado_asesor = EXCLUDED.estado_asesor,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          inf.id,
          inf.expediente_id,
          inf.numero_informe,
          inf.conformidad_asesor,
          inf.conformidad_asesor === 'APROBADO',
          JSON.stringify(inf)
        ]
      );
    }

    // 6. Sustentaciones
    for (const sust of INITIAL_SUSTENTACIONES) {
      await client.query(
        `INSERT INTO sustentaciones_y_cierre (
           id, expediente_id, nota_final_promedio, resultado_sustentacion,
           conformidad_jurado_post_sustentacion, url_repositorio_alicia, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           nota_final_promedio = EXCLUDED.nota_final_promedio,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          sust.id,
          sust.expediente_id,
          sust.nota_acta || null,
          sust.calificacion_cualitativa || sust.aptitud_jurado || 'PENDIENTE',
          Boolean(sust.hoja_conformidad_firmada),
          (sust as any).constancia_repositorio_url || null,
          JSON.stringify(sust)
        ]
      );
    }

    // 7. Tramites STD y Notificaciones
    for (const notif of INITIAL_STD_NOTIFICACIONES) {
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje,
           remitente_rol, destinatario_rol, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           leido = EXCLUDED.leido,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          notif.id,
          notif.expediente_id,
          notif.codigo_std,
          notif.asunto,
          notif.mensaje,
          notif.origen_rol,
          notif.destino_rol,
          Boolean(notif.leido),
          JSON.stringify(notif)
        ]
      );
    }

    // 8. Ferias FINFO
    for (const feria of INITIAL_FERIAS_FINFO) {
      await client.query(
        `INSERT INTO ferias_finfo_logistica (
           id, codigo_feria, responsable_id, nombre_evento, presupuesto_estimado,
           viabilidad_ceplan, certificacion_presupuestal_opp, estado_siaf, actividad_actual,
           estado_flujo, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO UPDATE SET
           estado_siaf = EXCLUDED.estado_siaf,
           actividad_actual = EXCLUDED.actividad_actual,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          feria.id,
          feria.codigo_feria,
          feria.responsable_id,
          feria.nombre_evento,
          feria.presupuesto_estimado,
          Boolean(feria.viabilidad_ceplan),
          Boolean(feria.certificacion_presupuestal_opp),
          feria.estado_siaf,
          feria.actividad_actual,
          feria.estado_flujo,
          JSON.stringify(feria)
        ]
      );
    }

    // 9. Catálogo Oficial de Docentes UNDC
    for (const doc of CATALOGO_DOCENTES_UNDC as any[]) {
      await client.query(
        `INSERT INTO catalogo_docentes_undc (
           id, usuario_id, nombre, dni, email, categoria, especialidad, codigo_renacyt, orcid, es_renacyt,
           carga_asesorias, disponible, motivo_indisponibilidad, tope_asesorias, tope_jurados, escuela, lineas_especialidad, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         ON CONFLICT (id) DO UPDATE SET
           usuario_id = EXCLUDED.usuario_id,
           nombre = EXCLUDED.nombre,
           dni = EXCLUDED.dni,
           email = EXCLUDED.email,
           especialidad = EXCLUDED.especialidad,
           categoria = EXCLUDED.categoria,
           codigo_renacyt = EXCLUDED.codigo_renacyt,
           orcid = EXCLUDED.orcid,
           es_renacyt = EXCLUDED.es_renacyt,
           carga_asesorias = EXCLUDED.carga_asesorias,
           disponible = EXCLUDED.disponible,
           motivo_indisponibilidad = EXCLUDED.motivo_indisponibilidad,
           tope_asesorias = EXCLUDED.tope_asesorias,
           tope_jurados = EXCLUDED.tope_jurados,
           escuela = EXCLUDED.escuela,
           lineas_especialidad = EXCLUDED.lineas_especialidad,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          doc.id,
          doc.usuario_id || null,
          doc.nombre,
          doc.dni,
          doc.email,
          doc.categoria,
          doc.especialidad,
          doc.codigo_renacyt || null,
          doc.orcid || null,
          Boolean(doc.es_renacyt),
          doc.carga_asesorias || 0,
          doc.disponible !== false,
          doc.motivo_indisponibilidad || null,
          doc.tope_asesorias || 3,
          doc.tope_jurados || 5,
          doc.escuela || null,
          JSON.stringify(doc.lineas_especialidad || []),
          JSON.stringify(doc)
        ]
      );
    }

    // 10. Repositorio Histórico de Tesis UNDC (Motor BOT de Detección de Duplicidad)
    for (const tesis of TESIS_REPOSITORIO_UNDC) {
      await client.query(
        `INSERT INTO repositorio_tesis_historicas (
           id, titulo, autor, anio, escuela, palabras_clave, url_alicia
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           titulo = EXCLUDED.titulo,
           autor = EXCLUDED.autor,
           anio = EXCLUDED.anio,
           escuela = EXCLUDED.escuela,
           palabras_clave = EXCLUDED.palabras_clave,
           url_alicia = EXCLUDED.url_alicia`,
        [
          tesis.id,
          tesis.titulo,
          tesis.autor,
          tesis.anio,
          tesis.escuela,
          JSON.stringify(tesis.palabras_clave || []),
          tesis.url_alicia
        ]
      );
    }

    // Registro en bitácora OTI
    await client.query(
      `INSERT INTO bitacora_auditoria_oti (rol_activo, accion, entidad_afectada, registro_id, detalles)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        'Sistema',
        force ? 'REINICIO_FABRICA_POSTGRES' : 'SEMBRADO_INICIAL_POSTGRES',
        'SISTEMA_COMPLETO',
        'UNDC-2026',
        JSON.stringify({
          timestamp: new Date().toISOString(),
          totalUsuarios: INITIAL_USERS.length,
          totalDocentesCatalogo: CATALOGO_DOCENTES_UNDC.length,
          totalTesisHistoricas: TESIS_REPOSITORIO_UNDC.length
        })
      ]
    );

    await backfillMissingUsernames(client);
    await seedExtendedUndcModulesIfEmpty(client, force);
    await runBackfillTaxonomiaYFases(client);

    await client.query('COMMIT');
    console.log('[PostgreSQL Seed] ¡Datos semilla sembrados exitosamente en PostgreSQL!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[PostgreSQL Seed] Error al sembrar datos iniciales:', error);
    throw error;
  } finally {
    client.release();
  }
}

