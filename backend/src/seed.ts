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

    if (userCount >= INITIAL_USERS.length && docCount > 0 && !force) {
      await seedExtendedUndcModulesIfEmpty(client, false);
      console.log(`[PostgreSQL Seed] La base de datos ya contiene ${userCount} usuarios y ${docCount} docentes. Omitiendo sembrado inicial.`);
      return;
    }

    console.log('[PostgreSQL Seed] Sembrando datos maestros iniciales en PostgreSQL...');
    await client.query('BEGIN');

    if (force) {
      await client.query('TRUNCATE TABLE excedencias_similitud_anexo1, tramites_especiales_undc, proyectos_investigacion_docente, radar_pertinencia, repositorio_tesis_historicas, catalogo_docentes_undc, bitacora_auditoria_oti, resoluciones_firmadas_decanato, ferias_finfo_logistica, tramites_std_notificaciones, sustentaciones_y_cierre, informes_parciales, jurados_asignados, expedientes_titulacion, solicitudes_usuario_gedipi, usuarios CASCADE');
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
    for (const s of INITIAL_SOLICITUDES_USUARIO) {
      await client.query(
        `INSERT INTO solicitudes_usuario_gedipi (id, dni_codigo, nombres_apellidos, email_institucional, escuela_profesional, estado, datos_adicionales)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET
           estado = EXCLUDED.estado,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [s.id, s.tesista_dni || s.tesista_codigo, s.tesista_nombre, s.tesista_email, s.escuela_profesional, s.estado, JSON.stringify(s)]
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
          sust.constancia_repositorio_url || null,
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
    for (const doc of CATALOGO_DOCENTES_UNDC) {
      await client.query(
        `INSERT INTO catalogo_docentes_undc (
           id, nombre, dni, email, categoria, especialidad, codigo_renacyt, orcid, es_renacyt, carga_asesorias, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO UPDATE SET
           nombre = EXCLUDED.nombre,
           especialidad = EXCLUDED.especialidad,
           categoria = EXCLUDED.categoria,
           codigo_renacyt = EXCLUDED.codigo_renacyt,
           es_renacyt = EXCLUDED.es_renacyt,
           carga_asesorias = EXCLUDED.carga_asesorias,
           datos_adicionales = EXCLUDED.datos_adicionales`,
        [
          doc.id,
          doc.nombre,
          doc.dni,
          doc.email,
          doc.categoria,
          doc.especialidad,
          doc.codigo_renacyt,
          doc.orcid,
          Boolean(doc.es_renacyt),
          doc.carga_asesorias || 0,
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

    await seedExtendedUndcModulesIfEmpty(client, force);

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

