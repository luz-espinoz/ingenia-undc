import express, { Request, Response, NextFunction, Router } from 'express';
import { Pool, PoolClient } from 'pg';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  FASES_DEFINICION_UNDC,
  generarCodigoProyectoTransaccional,
  validarCascadaAcademica,
  parseSpanishFullName,
  mapSchoolNameToId,
  mapLineaTextToHierarchy,
  inferEstadoActualFromExpediente,
  syncExpedienteRowToProyecto,
  upsertFasesInicialesParaProyecto,
  buildExpedienteLegacyPayloadFromProyecto
} from '../services/proyectosService';
import { analizarDuplicidadProyecto } from '../services/duplicidadService';
import {
  buildFutDesignacionAsesorPdfSpec,
  generarPdfInformeTecnicoAsesorBuffer,
  saveFormato01PdfToUploads,
  saveGeneratedPdfToUploads
} from '../utils/pdfGenerator';
import { parseMultipartFormData, validateAndSavePdfBuffer, MAX_UPLOAD_BYTES } from '../utils/uploadHelper';

export const REQUISITOS_ETAPA1_OFICIALES = [
  {
    tipo: 'FUT_DESIGNACION_ASESOR',
    titulo: 'F.U.T. (Solicitud de Designación de Asesor y Coasesor)'
  },
  {
    tipo: 'FORMATO_01_FIRMADO',
    titulo: 'FORMATO 01 – Firmado por Asesor, Coasesor y Tesistas'
  },
  {
    tipo: 'BACHILLER_O_HISTORIAL',
    titulo: 'Grado Académico de Bachiller y/o Historial Académico'
  }
] as const;

export interface ProyectosRouterDeps {
  pool: Pool;
  targetDbName: string;
  uploadsDir: string;
  port: number;
  verifyMutationAuthMiddleware: (req: Request, res: Response, next: NextFunction) => any;
  extractVerifiedTokenPayload: (req: Request) => { sub: string; email: string; rol: string } | null;
  buildEnrichedDocentesCatalog: (q: { query: (sql: string, params?: any[]) => Promise<any> }) => Promise<any[]>;
  validarTransicionEnPostgres: (
    client: PoolClient,
    collection: string,
    incoming: any,
    actorRol: string
  ) => Promise<{ ok: boolean; error?: string; rolEsperado?: string }>;
}

function matchesRolLocal(allowed: string[], rolActual: string): boolean {
  const norm = String(rolActual || '').toLowerCase().trim();
  if (norm === 'sistema') return true;
  return allowed.some(r => {
    const t = r.toLowerCase().trim();
    return t === norm || t.includes(norm) || norm.includes(t);
  });
}

function resolveUserContext(req: Request, deps: ProyectosRouterDeps): { userId: string; rol: string; email?: string } | null {
  const token = deps.extractVerifiedTokenPayload(req);
  if (token?.sub) {
    return { userId: token.sub, rol: token.rol, email: token.email };
  }
  const hdrId = typeof req.headers['x-gedipi-user-id'] === 'string' ? req.headers['x-gedipi-user-id'].trim() : '';
  const hdrRol = typeof req.headers['x-gedipi-user-role'] === 'string' ? req.headers['x-gedipi-user-role'].trim() : '';
  const queryId = typeof req.query?.usuario_id === 'string' ? req.query.usuario_id.trim() : '';
  if (hdrId || queryId) {
    return { userId: hdrId || queryId, rol: hdrRol || 'Tesista' };
  }
  return null;
}

function auditSha256(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function mapFaseToEtapa(codigoFase: string): number {
  const mapa: Record<string, number> = {
    VERIFICAR_REQUISITOS: 1,
    PRESENTACION_ANTEPROYECTO: 2,
    ASIGNAR_Y_EVALUAR_JURADO: 3,
    INFORMES_PARCIALES: 4,
    INFORME_FINAL: 5,
    SUSTENTACION: 6,
    CIERRE_REPOSITORIO: 7,
    CONCLUIDO: 7
  };
  return mapa[codigoFase] || 1;
}

export function createProyectosRouter(deps: ProyectosRouterDeps): Router {
  const router = express.Router();
  const {
    pool,
    targetDbName,
    uploadsDir,
    port,
    verifyMutationAuthMiddleware,
    buildEnrichedDocentesCatalog,
    validarTransicionEnPostgres
  } = deps;

  // -------------------------------------------------------------------------
  // 1. GET /catalogos — Catálogos jerárquicos desde PostgreSQL (`catalogo_*`)
  // -------------------------------------------------------------------------
  router.get('/catalogos', async (_req: Request, res: Response) => {
    try {
      const [escuelas, areas, lineas, sublineas, tiposProyecto, tiposDiseno, tiposInvest, tiposFinan] =
        await Promise.all([
          pool.query('SELECT * FROM catalogo_escuelas WHERE activo = TRUE ORDER BY nivel ASC, nombre ASC'),
          pool.query('SELECT * FROM catalogo_areas_investigacion WHERE activo = TRUE ORDER BY codigo ASC'),
          pool.query('SELECT * FROM catalogo_lineas_investigacion WHERE activo = TRUE ORDER BY codigo ASC'),
          pool.query('SELECT * FROM catalogo_sublineas_investigacion WHERE activo = TRUE ORDER BY codigo ASC'),
          pool.query('SELECT * FROM tipos_proyecto WHERE activo = TRUE ORDER BY id ASC').catch(() => ({
            rows: [{ id: 'tp-tesis', codigo: 'TESIS', nombre: 'Tesis', nivel_academico: 'PREGRADO' }]
          })),
          pool.query('SELECT * FROM catalogo_tipos_diseno WHERE activo = TRUE ORDER BY id ASC'),
          pool.query('SELECT * FROM catalogo_tipos_investigacion WHERE activo = TRUE ORDER BY id ASC'),
          pool.query('SELECT * FROM catalogo_tipos_financiamiento WHERE activo = TRUE ORDER BY id ASC')
        ]);

      return res.json({
        ok: true,
        database: targetDbName,
        escuelas_profesionales: escuelas.rows,
        catalogo_escuelas: escuelas.rows,
        areas_investigacion: areas.rows,
        catalogo_areas_investigacion: areas.rows,
        lineas_investigacion: lineas.rows,
        catalogo_lineas_investigacion: lineas.rows,
        sublineas_investigacion: sublineas.rows,
        catalogo_sublineas_investigacion: sublineas.rows,
        tipos_proyecto: tiposProyecto.rows,
        tipos_diseno: tiposDiseno.rows,
        catalogo_tipos_diseno: tiposDiseno.rows,
        tipos_investigacion: tiposInvest.rows,
        catalogo_tipos_investigacion: tiposInvest.rows,
        tipos_financiamiento: tiposFinan.rows,
        catalogo_tipos_financiamiento: tiposFinan.rows
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 2. GET /divisiones — Barra Superior: Escuelas, Áreas y Conteo Real
  // -------------------------------------------------------------------------
  router.get('/divisiones', async (_req: Request, res: Response) => {
    try {
      const [escRes, areaRes] = await Promise.all([
        pool.query(
          `SELECT e.id, e.prefijo, e.nombre, e.facultad, e.nivel,
                  COUNT(exp.id) FILTER (WHERE COALESCE(exp.activo, TRUE) = TRUE)::int AS proyectos_activos,
                  COUNT(exp.id)::int AS proyectos_totales
           FROM catalogo_escuelas e
           LEFT JOIN expedientes_titulacion exp ON (exp.escuela_id = e.id OR LOWER(COALESCE(exp.escuela_profesional, '')) = LOWER(e.nombre))
           WHERE e.activo = TRUE
           GROUP BY e.id, e.prefijo, e.nombre, e.facultad, e.nivel
           ORDER BY e.nivel ASC, e.nombre ASC`
        ),
        pool.query(
          `SELECT a.id, a.codigo, a.nombre,
                  COUNT(exp.id)::int AS total_proyectos
           FROM catalogo_areas_investigacion a
           LEFT JOIN expedientes_titulacion exp ON exp.area_id = a.id
           WHERE a.activo = TRUE
           GROUP BY a.id, a.codigo, a.nombre
           ORDER BY a.codigo ASC`
        )
      ]);
      return res.json({
        ok: true,
        escuelas: escRes.rows,
        areas: areaRes.rows
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 3. GET /investigadores — Buscador de Docentes/Asesores en Topbar
  // -------------------------------------------------------------------------
  router.get('/investigadores', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    try {
      const docentes = await buildEnrichedDocentesCatalog(pool);
      const filtrados = q
        ? docentes.filter((d: any) =>
            [d.nombre, d.especialidad, d.escuela, d.codigo_renacyt, d.orcid, d.email]
              .filter(Boolean)
              .some((v: string) => String(v).toLowerCase().includes(q))
          )
        : docentes;
      return res.json({
        ok: true,
        count: filtrados.length,
        investigadores: filtrados.map((d: any) => ({
          id: d.id,
          usuario_id: d.usuario_id || null,
          nombre: d.nombre,
          email: d.email,
          categoria: d.categoria,
          especialidad: d.especialidad,
          escuela: d.escuela,
          orcid: d.orcid,
          codigo_renacyt: d.codigo_renacyt,
          es_renacyt: Boolean(d.es_renacyt),
          disponible: d.disponible !== false,
          asesorias_activas: Number(d.asesorias_activas || 0),
          tope_asesorias: Number(d.tope_asesorias || 3),
          jurados_activos: Number(d.jurados_activos || 0),
          tope_jurados: Number(d.tope_jurados || 5)
        }))
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 4. GET / PUT /usuarios/perfil (y alias /perfil) — Celular, Correo y Nombres
  // -------------------------------------------------------------------------
  const handleGetPerfil = async (req: Request, res: Response) => {
    const ctx = resolveUserContext(req, deps);
    if (!ctx?.userId) {
      return res.status(401).json({ ok: false, error: 'Se requiere sesión autenticada.' });
    }
    try {
      const r = await pool.query(
        `SELECT id, nombres_apellidos, apellido_paterno, apellido_materno, nombres, email,
                celular, codigo_dni, escuela_profesional, escuela_profesional_id, orcid, rol, datos_adicionales
         FROM usuarios WHERE id = $1 LIMIT 1`,
        [ctx.userId]
      );
      if (r.rowCount === 0) {
        return res.status(404).json({ ok: false, error: 'Usuario no encontrado en PostgreSQL.' });
      }
      const u = r.rows[0];
      const parsed = parseSpanishFullName(u.nombres_apellidos);
      return res.json({
        ok: true,
        perfil: {
          id: u.id,
          nombres_apellidos: u.nombres_apellidos,
          apellido_paterno: u.apellido_paterno || parsed.apellido_paterno,
          apellido_materno: u.apellido_materno || parsed.apellido_materno,
          nombres: u.nombres || parsed.nombres,
          email: u.email,
          celular: u.celular || u.datos_adicionales?.celular || '',
          dni: u.codigo_dni || u.datos_adicionales?.dni || '',
          codigo_universitario: u.datos_adicionales?.codigo_universitario || '',
          escuela_profesional: u.escuela_profesional || '',
          escuela_profesional_id: u.escuela_profesional_id || null,
          orcid: u.orcid || '',
          rol: u.rol
        }
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  };

  router.get('/usuarios/perfil', handleGetPerfil);
  router.get('/perfil', handleGetPerfil);

  const handleUpdatePerfil = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    const { celular, email, apellido_paterno, apellido_materno, nombres, orcid } = req.body || {};
    const cleanEmail = String(email || '').trim();
    const cleanCelular = String(celular || '').trim();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ ok: false, error: 'Ingrese un correo electrónico institucional o personal válido.' });
    }
    if (cleanCelular && !/^\+?[0-9\s-]{7,20}$/.test(cleanCelular)) {
      return res.status(400).json({ ok: false, error: 'El número de celular debe contener entre 7 y 20 dígitos.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query('SELECT * FROM usuarios WHERE id = $1 LIMIT 1', [actor.usuarioId]);
      if (curRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
      }
      const cur = curRes.rows[0];
      const apPat = String(apellido_paterno ?? cur.apellido_paterno ?? '').trim();
      const apMat = String(apellido_materno ?? cur.apellido_materno ?? '').trim();
      const nom = String(nombres ?? cur.nombres ?? '').trim();
      const fullBuilt = [nom, apPat, apMat].filter(x => x && x !== '-').join(' ').trim();
      const newNombresApellidos = fullBuilt || cur.nombres_apellidos;
      const newOrcid = String(orcid ?? cur.orcid ?? '').trim();

      const updatedMeta = {
        ...(cur.datos_adicionales || {}),
        email: cleanEmail,
        celular: cleanCelular,
        apellido_paterno: apPat,
        apellido_materno: apMat,
        nombres: nom,
        nombre: newNombresApellidos,
        orcid: newOrcid || undefined
      };

      await client.query(
        `UPDATE usuarios
         SET email = $2,
             celular = $3,
             apellido_paterno = $4,
             apellido_materno = $5,
             nombres = $6,
             nombres_apellidos = $7,
             orcid = COALESCE(NULLIF($8, ''), orcid),
             datos_adicionales = $9,
             updated_at = NOW()
         WHERE id = $1`,
        [
          actor.usuarioId,
          cleanEmail,
          cleanCelular || null,
          apPat || null,
          apMat || null,
          nom || null,
          newNombresApellidos,
          newOrcid,
          JSON.stringify(updatedMeta)
        ]
      );

      await client.query(
        `UPDATE proyecto_autores
         SET email = $2,
             celular = COALESCE(NULLIF($3, ''), celular),
             apellido_paterno = COALESCE(NULLIF($4, ''), apellido_paterno),
             apellido_materno = COALESCE(NULLIF($5, ''), apellido_materno),
             nombres = COALESCE(NULLIF($6, ''), nombres)
         WHERE usuario_id = $1`,
        [actor.usuarioId, cleanEmail, cleanCelular, apPat, apMat, nom]
      ).catch(() => {});

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'ACTUALIZAR_PERFIL_USUARIO', 'usuarios', $1, $3, $4)`,
        [
          actor.usuarioId,
          actor.rol,
          auditSha256({ userId: actor.usuarioId, cleanEmail, cleanCelular, ts: Date.now() }),
          JSON.stringify({ email: cleanEmail, celular: cleanCelular, orcid: newOrcid })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        perfil: {
          id: actor.usuarioId,
          email: cleanEmail,
          celular: cleanCelular,
          apellido_paterno: apPat,
          apellido_materno: apMat,
          nombres: nom,
          nombres_apellidos: newNombresApellidos,
          orcid: newOrcid
        }
      });
    } catch (err: any) {
      await client.query('ROLLBACK');
      if (String(err.message || '').includes('usuarios_email_key')) {
        return res.status(409).json({ ok: false, error: 'El correo electrónico ingresado ya pertenece a otro usuario.' });
      }
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  };

  router.put('/usuarios/perfil', verifyMutationAuthMiddleware, handleUpdatePerfil);
  router.patch('/usuarios/perfil', verifyMutationAuthMiddleware, handleUpdatePerfil);
  router.put('/perfil', verifyMutationAuthMiddleware, handleUpdatePerfil);
  router.patch('/perfil', verifyMutationAuthMiddleware, handleUpdatePerfil);

  // -------------------------------------------------------------------------
  // 5. POST /expedientes/validar-duplicidad — Motor Anti-Duplicidad en Vivo
  // -------------------------------------------------------------------------
  router.post('/expedientes/validar-duplicidad', async (req: Request, res: Response) => {
    try {
      const { titulo, resumen, objetivo_general, objetivos_especificos, expediente_id_excluir } = req.body || {};
      const resultado = await analizarDuplicidadProyecto(pool, {
        titulo: String(titulo || ''),
        resumen: resumen ? String(resumen) : undefined,
        objetivo_general: objetivo_general ? String(objetivo_general) : undefined,
        objetivos_especificos: objetivos_especificos ? String(objetivos_especificos) : undefined,
        expediente_id_excluir: expediente_id_excluir ? String(expediente_id_excluir) : undefined
      });
      return res.json({ ok: true, database: targetDbName, ...resultado });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // -------------------------------------------------------------------------
  // 6. GET /expedientes/contadores (+ /proyectos/contadores & /tesista/contadores)
  // -------------------------------------------------------------------------
  const handleGetContadores = async (req: Request, res: Response) => {
    const ctx = resolveUserContext(req, deps);
    const userId = ctx?.userId || String(req.query.usuario_id || '');
    const rol = ctx?.rol || 'Tesista';

    try {
      const isTesista =
        matchesRolLocal(['Tesista'], rol) && !matchesRolLocal(['Unidad de Investigación', 'Decanato', 'Sistema'], rol);
      const whereOwner =
        isTesista && userId
          ? `WHERE (e.tesista_id = $1 OR EXISTS (SELECT 1 FROM proyecto_autores pa WHERE pa.proyecto_id = e.id AND pa.usuario_id = $1))`
          : '';
      const params = isTesista && userId ? [userId] : [];

      const q = await pool.query(
        `SELECT e.id,
                e.etapa_actual,
                COALESCE(e.estado_general, 'EN_TRAMITE') AS estado_general,
                COALESCE(e.activo, COALESCE(e.estado_general, 'EN_TRAMITE') <> 'CONCLUIDO') AS activo,
                hf_req.estado_fase AS fase_req_estado,
                hf_ant.estado_fase AS fase_ant_estado,
                COALESCE(hf_ant.archivo_bloqueado, FALSE) AS fase_ant_bloqueado,
                hf_jur.estado_fase AS fase_jur_estado,
                hf_par.estado_fase AS fase_par_estado,
                hf_fin.estado_fase AS fase_fin_estado,
                hf_sus.estado_fase AS fase_sus_estado,
                hf_cie.estado_fase AS fase_cie_estado
         FROM expedientes_titulacion e
         LEFT JOIN historial_fases_expediente hf_req ON hf_req.expediente_id = e.id AND hf_req.codigo_fase = 'VERIFICAR_REQUISITOS'
         LEFT JOIN historial_fases_expediente hf_ant ON hf_ant.expediente_id = e.id AND hf_ant.codigo_fase = 'PRESENTACION_ANTEPROYECTO'
         LEFT JOIN historial_fases_expediente hf_jur ON hf_jur.expediente_id = e.id AND hf_jur.codigo_fase = 'ASIGNAR_Y_EVALUAR_JURADO'
         LEFT JOIN historial_fases_expediente hf_par ON hf_par.expediente_id = e.id AND hf_par.codigo_fase = 'INFORMES_PARCIALES'
         LEFT JOIN historial_fases_expediente hf_fin ON hf_fin.expediente_id = e.id AND hf_fin.codigo_fase = 'INFORME_FINAL'
         LEFT JOIN historial_fases_expediente hf_sus ON hf_sus.expediente_id = e.id AND hf_sus.codigo_fase = 'SUSTENTACION'
         LEFT JOIN historial_fases_expediente hf_cie ON hf_cie.expediente_id = e.id AND hf_cie.codigo_fase = 'CIERRE_REPOSITORIO'
         ${whereOwner}`,
        params
      );

      let activos = 0;
      let concluidos = 0;
      let presentarProyecto = 0;
      let presentarParcial = 0;
      let presentarFinal = 0;
      const porEstado: Record<string, number> = {};

      for (const r of q.rows) {
        let estadoActual = 'VERIFICAR_REQUISITOS';
        if (!r.activo || r.estado_general === 'CONCLUIDO') estadoActual = 'CONCLUIDO';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_cie_estado)) estadoActual = 'CIERRE_REPOSITORIO';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_sus_estado)) estadoActual = 'SUSTENTACION';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_fin_estado)) estadoActual = 'INFORME_FINAL';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_par_estado)) estadoActual = 'INFORMES_PARCIALES';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_jur_estado)) estadoActual = 'ASIGNAR_Y_EVALUAR_JURADO';
        else if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_ant_estado)) estadoActual = 'PRESENTACION_ANTEPROYECTO';
        else estadoActual = 'VERIFICAR_REQUISITOS';

        porEstado[estadoActual] = (porEstado[estadoActual] || 0) + 1;
        if (r.activo && r.estado_general !== 'CONCLUIDO') {
          activos++;
          if (
            ['EN_PROCESO', 'OBSERVADO'].includes(r.fase_ant_estado) &&
            !r.fase_ant_bloqueado
          ) {
            presentarProyecto++;
          }
          if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_par_estado) || Number(r.etapa_actual) === 4) {
            presentarParcial++;
          }
          if (['EN_PROCESO', 'OBSERVADO'].includes(r.fase_fin_estado) || Number(r.etapa_actual) === 5) {
            presentarFinal++;
          }
        } else {
          concluidos++;
        }
      }

      return res.json({
        ok: true,
        mis_proyectos: q.rows.length,
        activos,
        concluidos,
        presentar_proyecto: presentarProyecto,
        presentar_informe_parcial: presentarParcial,
        presentar_informe_final: presentarFinal,
        por_estado: porEstado
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  };

  router.get('/expedientes/contadores', handleGetContadores);
  router.get('/proyectos/contadores', handleGetContadores);
  router.get('/tesista/contadores', handleGetContadores);

  // -------------------------------------------------------------------------
  // 7. GET /expedientes (+ /proyectos/mios, /proyectos/buscar, /proyectos/avance)
  // -------------------------------------------------------------------------
  const handleListExpedientes = async (req: Request, res: Response, forceScopeOwner = false) => {
    const ctx = resolveUserContext(req, deps);
    const userId = String(req.query.usuario_id || ctx?.userId || '');
    const rol = ctx?.rol || 'Tesista';
    const soloActivosParam = req.query.solo_activos;
    const soloActivos = soloActivosParam === undefined ? false : String(soloActivosParam).toLowerCase() === 'true';
    const soloMios = forceScopeOwner || String(req.query.solo_mios || '').toLowerCase() === 'true';
    const q = String(req.query.q || '').trim().toLowerCase();
    const escuelaId = String(req.query.escuela_id || '').trim();
    const areaId = String(req.query.area_id || '').trim();

    try {
      const conditions: string[] = [];
      const params: any[] = [];

      if (soloMios && userId) {
        const isTesista = matchesRolLocal(['Tesista'], rol) && !matchesRolLocal(['Unidad de Investigación', 'Decanato', 'Sistema'], rol);
        if (isTesista || req.query.usuario_id) {
          params.push(userId);
          conditions.push(
            `(e.tesista_id = $${params.length} OR EXISTS (SELECT 1 FROM proyecto_autores pa WHERE pa.proyecto_id = e.id AND pa.usuario_id = $${params.length}))`
          );
        }
      }

      if (soloActivos) {
        conditions.push(`COALESCE(e.activo, COALESCE(e.estado_general, 'EN_TRAMITE') <> 'CONCLUIDO') = TRUE AND COALESCE(e.estado_general, 'EN_TRAMITE') <> 'CONCLUIDO'`);
      }

      if (escuelaId) {
        params.push(escuelaId);
        conditions.push(`e.escuela_id = $${params.length}`);
      }
      if (areaId) {
        params.push(areaId);
        conditions.push(`e.area_id = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        const p = `$${params.length}`;
        conditions.push(
          `(LOWER(e.titulo_tesis) LIKE ${p} OR LOWER(COALESCE(e.codigo_proyecto_institucional, e.codigo_expediente, e.id)) LIKE ${p} OR LOWER(COALESCE(e.datos_adicionales->>'tesista_nombre', '')) LIKE ${p})`
        );
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const rowsRes = await pool.query(
        `SELECT e.id,
                e.codigo_expediente,
                e.codigo_proyecto_institucional,
                e.titulo_tesis,
                e.nivel_academico,
                e.modalidad,
                e.tipo_proyecto,
                e.escuela_id,
                e.escuela_profesional,
                e.etapa_actual,
                e.estado_general,
                COALESCE(e.activo, COALESCE(e.estado_general, 'EN_TRAMITE') <> 'CONCLUIDO') AS activo,
                e.similitud_porcentaje,
                e.formato_f1_url,
                e.fut_designacion_url,
                e.codigo_tramite_std_externo,
                e.fecha_ingreso_std_externo,
                e.estado_std_etapa1,
                e.turno_rol,
                e.turno_descripcion,
                e.estado_eleccion_jurado,
                TO_CHAR(COALESCE(e.fecha_inicio, e.created_at), 'YYYY-MM-DD') AS fecha_inicio_str,
                e.datos_adicionales,
                ce.nombre AS ce_nombre,
                ce.prefijo AS ce_prefijo,
                hf_act.codigo_fase AS fase_activa_codigo,
                COALESCE(hf_ant.archivo_bloqueado, FALSE) AS archivo_bloqueado_anteproyecto
         FROM expedientes_titulacion e
         LEFT JOIN catalogo_escuelas ce ON ce.id = e.escuela_id
         LEFT JOIN LATERAL (
           SELECT codigo_fase FROM historial_fases_expediente
           WHERE expediente_id = e.id AND estado_fase IN ('EN_PROCESO', 'OBSERVADO')
           ORDER BY orden ASC LIMIT 1
         ) hf_act ON TRUE
         LEFT JOIN historial_fases_expediente hf_ant
           ON hf_ant.expediente_id = e.id AND hf_ant.codigo_fase = 'PRESENTACION_ANTEPROYECTO'
         ${whereSql}
         ORDER BY e.created_at ASC`,
        params
      );

      const expedientes = rowsRes.rows.map(r => {
        const base = r.datos_adicionales || {};
        const realStd = r.codigo_tramite_std_externo || base.codigo_tramite_std_externo || null;
        return {
          ...base,
          id: r.id,
          codigo_proyecto_institucional:
            r.codigo_proyecto_institucional || base.codigo_proyecto_institucional || r.codigo_expediente,
          codigo_tramite_std_externo: realStd,
          fecha_ingreso_std_externo: r.fecha_ingreso_std_externo || base.fecha_ingreso_std_externo || null,
          estado_std_etapa1: r.estado_std_etapa1 || base.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES',
          turno_rol: r.turno_rol || base.turno_rol || 'Tesista',
          turno_descripcion: r.turno_descripcion || base.turno_descripcion || undefined,
          estado_eleccion_jurado: r.estado_eleccion_jurado || base.estado_eleccion_jurado || 'NO_INICIADO',
          codigo_std: realStd || (base.requiere_checklist_etapa1 ? '' : base.codigo_std || ''),
          similitud_porcentaje:
            r.similitud_porcentaje !== null && r.similitud_porcentaje !== undefined
              ? Number(r.similitud_porcentaje)
              : base.similitud_porcentaje,
          formato_f1_url: r.formato_f1_url || base.formato_f1_url || undefined,
          fut_designacion_url: r.fut_designacion_url || base.fut_designacion_url || undefined,
          activo: Boolean(r.activo)
        };
      });

      const proyectos = rowsRes.rows.map(r => {
        const legacyMeta = r.datos_adicionales || {};
        const realStd = r.codigo_tramite_std_externo || legacyMeta.codigo_tramite_std_externo || null;
        const estadoActual =
          r.estado_general === 'CONCLUIDO' || !r.activo
            ? 'CONCLUIDO'
            : r.fase_activa_codigo || inferEstadoActualFromExpediente(legacyMeta).estadoActual;
        return {
          id: r.id,
          expediente_id: r.id,
          codigo: r.codigo_proyecto_institucional || legacyMeta.codigo_proyecto_institucional || r.codigo_expediente || r.id,
          codigo_std: realStd || (legacyMeta.requiere_checklist_etapa1 ? '' : r.codigo_expediente || legacyMeta.codigo_std || ''),
          codigo_tramite_std_externo: realStd,
          fecha_ingreso_std_externo: r.fecha_ingreso_std_externo || legacyMeta.fecha_ingreso_std_externo || null,
          estado_std_etapa1: r.estado_std_etapa1 || legacyMeta.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES',
          turno_rol: r.turno_rol || legacyMeta.turno_rol || 'Tesista',
          turno_descripcion: r.turno_descripcion || legacyMeta.turno_descripcion || null,
          estado_eleccion_jurado: r.estado_eleccion_jurado || legacyMeta.estado_eleccion_jurado || 'NO_INICIADO',
          titulo: r.titulo_tesis || legacyMeta.titulo || '',
          nivel_academico: r.nivel_academico || legacyMeta.nivel_academico || 'PREGRADO',
          modalidad: r.modalidad || legacyMeta.modalidad_titulacion || r.tipo_proyecto || 'Tesis de Pregrado',
          submodalidad: legacyMeta.submodalidad || undefined,
          tipo_proyecto_nombre: r.tipo_proyecto || r.modalidad || legacyMeta.modalidad_titulacion || 'Tesis',
          escuela_nombre: r.ce_nombre || r.escuela_profesional || legacyMeta.escuela_profesional || 'Ingeniería de Sistemas',
          escuela_prefijo: r.ce_prefijo || 'IS',
          estado_actual: estadoActual,
          activo: Boolean(r.activo && r.estado_general !== 'CONCLUIDO'),
          fecha_inicio: r.fecha_inicio_str || legacyMeta.fecha_creacion || new Date().toISOString().slice(0, 10),
          etapa_actual: Number(r.etapa_actual || legacyMeta.etapa_actual || 1),
          archivo_bloqueado_anteproyecto: Boolean(r.archivo_bloqueado_anteproyecto || legacyMeta.anteproyecto_bloqueado),
          similitud_porcentaje:
            r.similitud_porcentaje !== null && r.similitud_porcentaje !== undefined
              ? Number(r.similitud_porcentaje)
              : null,
          formato_f1_url: r.formato_f1_url || legacyMeta.formato_f1_url || null,
          fut_designacion_url: r.fut_designacion_url || legacyMeta.fut_designacion_url || null
        };
      });

      return res.json({
        ok: true,
        database: targetDbName,
        count: expedientes.length,
        expedientes,
        proyectos
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  };

  router.get('/expedientes', (req, res) => handleListExpedientes(req, res, false));
  router.get('/proyectos/mios', (req, res) => handleListExpedientes(req, res, true));
  router.get('/proyectos/buscar', (req, res) => handleListExpedientes(req, res, false));
  router.get('/proyectos/avance', (req, res) => handleListExpedientes(req, res, false));

  // -------------------------------------------------------------------------
  // 8. POST /expedientes (+ alias POST /proyectos) — Registro Transaccional
  //    con Motor Anti-Duplicidad (409), Cascada Estricta, Código IS-2026-0001,
  //    7 fases (Fase 1 VERIFICAR_REQUISITOS) y PDF Formato N° 01 automático.
  // -------------------------------------------------------------------------
  const handleCreateOrSyncExpediente = async (req: Request, res: Response) => {
    const body = req.body || {};
    const actor = (req as any).auditActor || { usuarioId: 'user-tesista-1', rol: 'Tesista', email: '' };
    const incomingId = body.id ? String(body.id).trim() : '';

    const client: PoolClient = await pool.connect();
    try {
      // Modo A: Retrocompatibilidad si se envía actualización sobre expediente existente
      if (incomingId) {
        const existingCheck = await client.query(
          'SELECT id FROM expedientes_titulacion WHERE id = $1 LIMIT 1',
          [incomingId]
        );
        if (existingCheck.rowCount && existingCheck.rowCount > 0) {
          const permCheck = await validarTransicionEnPostgres(client, 'expedientes', body, actor.rol);
          if (!permCheck.ok) {
            return res.status(403).json({
              ok: false,
              error: permCheck.error || 'Operación denegada por control de rol y flujo UNDC.',
              rolEsperado: permCheck.rolEsperado
            });
          }
          await client.query(
            `UPDATE expedientes_titulacion
             SET titulo_tesis = COALESCE(NULLIF($2, ''), titulo_tesis),
                 etapa_actual = COALESCE($3, etapa_actual),
                 estado_general = COALESCE(NULLIF($4, ''), estado_general),
                 datos_adicionales = $5,
                 updated_at = NOW()
             WHERE id = $1`,
            [
              incomingId,
              body.titulo || '',
              body.etapa_actual || 1,
              body.estado_expediente || 'EN_TRAMITE',
              JSON.stringify(body)
            ]
          );
          await syncExpedienteRowToProyecto(client, body);
          return res.json({ ok: true, database: targetDbName, expediente: body });
        }
      }

      // Modo B: Registro Transaccional Completo de Nuevo Proyecto / Expediente
      const allowedCreators = ['Tesista', 'Unidad de Investigación', 'Asesor / Coasesor', 'SISTEMA'];
      if (!matchesRolLocal(allowedCreators, actor.rol)) {
        return res.status(403).json({
          ok: false,
          error: `Permiso denegado (${actor.rol}): Solo Tesista, Asesor o Unidad de Investigación puede registrar un proyecto.`
        });
      }

      const titulo = String(body.titulo || '').trim();
      const resumen = String(body.resumen || '').trim();
      const objetivoGeneral = String(body.objetivo_general || body.objetivos || '').trim();
      const objetivosEspecificos = String(body.objetivos_especificos || body.problema || '').trim();
      const duracionNum = parseInt(String(body.duracion_meses || '12'), 10);
      const codigoPublicacion = body.codigo_publicacion ? String(body.codigo_publicacion).trim() : null;

      const rawEscuelaId = String(
        body.escuela_id || body.escuela_profesional_id || mapSchoolNameToId(body.escuela_profesional, body.facultad) || ''
      ).trim();
      const defaultHierarchy = mapLineaTextToHierarchy(body.linea_investigacion, rawEscuelaId);
      const areaId = String(body.area_id || defaultHierarchy.area_id).trim();
      const lineaId = String(body.linea_id || defaultHierarchy.linea_id).trim();
      const sublineaId = String(body.sublinea_id || defaultHierarchy.sublinea_id).trim();
      const rawNivel = String(body.nivel_academico || '').toUpperCase().trim();
      const nivelAcademicoInput =
        rawNivel === 'POSTGRADO' || rawNivel === 'POSGRADO'
          ? 'POSTGRADO'
          : rawNivel === 'PREGRADO'
          ? 'PREGRADO'
          : '';
      const submodalidadLabel = body.submodalidad ? String(body.submodalidad).trim() : '';
      const modalidadNombre = String(
        body.modalidad ||
          body.modalidad_titulacion ||
          (nivelAcademicoInput === 'POSTGRADO' ? 'Tesis de Posgrado' : 'Tesis de Pregrado')
      ).trim();
      const tipoProyectoNombre = String(body.tipo_proyecto || modalidadNombre || 'Tesis').trim();
      const tipoProyectoId = String(body.tipo_proyecto_id || 'tp-tesis').trim();
      const tipoDisenoId = String(body.tipo_diseno_id || 'td-tecnologica').trim();
      const tipoInvestId = String(body.tipo_investigacion_id || 'ti-aplicada').trim();
      const tipoFinanId = body.tipo_financiamiento_id ? String(body.tipo_financiamiento_id).trim() : 'tf-auto';
      const montoFinanciamiento =
        body.monto_financiamiento !== undefined && body.monto_financiamiento !== null && body.monto_financiamiento !== ''
          ? Number(body.monto_financiamiento)
          : null;

      if (titulo.length < 5) {
        return res.status(400).json({ ok: false, error: 'El Título de la Investigación es obligatorio (mín. 5 caracteres).' });
      }
      if (!resumen) {
        return res.status(400).json({ ok: false, error: 'El Resumen del proyecto es obligatorio.' });
      }
      if (!objetivoGeneral) {
        return res.status(400).json({ ok: false, error: 'El Objetivo General es obligatorio.' });
      }
      if (!objetivosEspecificos) {
        return res.status(400).json({ ok: false, error: 'Los Objetivos Específicos son obligatorios.' });
      }
      if (!Number.isFinite(duracionNum) || duracionNum <= 0 || duracionNum > 60) {
        return res.status(400).json({ ok: false, error: 'La duración en meses debe ser un entero positivo (1 a 60).' });
      }

      await client.query('BEGIN');

      // 1. Re-ejecutar filtro estricto Anti-Duplicidad DENTRO de la transacción (HTTP 409 Conflict si >= 50%)
      const duplicidad = await analizarDuplicidadProyecto(client, {
        titulo,
        resumen,
        objetivo_general: objetivoGeneral,
        objetivos_especificos: objetivosEspecificos
      });
      if (duplicidad.bloqueado) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          bloqueado: true,
          error: duplicidad.mensaje,
          duplicidad
        });
      }

      // 2. Validar catálogos y cascada estricta Área -> Línea -> Sublínea
      const escRes = await client.query(
        'SELECT * FROM catalogo_escuelas WHERE id = $1 OR LOWER(prefijo) = LOWER($1) LIMIT 1',
        [rawEscuelaId]
      );
      if (!escRes.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ ok: false, error: `Escuela profesional "${rawEscuelaId}" inválida.` });
      }
      const escuelaRow = escRes.rows[0];

      const tdRes = await client.query('SELECT * FROM catalogo_tipos_diseno WHERE id = $1 LIMIT 1', [tipoDisenoId]);
      const tiRes = await client.query('SELECT * FROM catalogo_tipos_investigacion WHERE id = $1 LIMIT 1', [tipoInvestId]);
      const tfRes = await client.query('SELECT * FROM catalogo_tipos_financiamiento WHERE id = $1 LIMIT 1', [tipoFinanId]);
      if (!tdRes.rows[0] || !tiRes.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ ok: false, error: 'Tipo de diseño o tipo de investigación inválido.' });
      }

      const cascada = await validarCascadaAcademica(client, {
        area_id: areaId,
        linea_id: lineaId,
        sublinea_id: sublineaId
      });
      if (!cascada.ok) {
        await client.query('ROLLBACK');
        return res.status(400).json({ ok: false, error: cascada.error });
      }

      // 3. Validar asesor propuesto (opcional: el tesista puede solicitar designación directa por UI)
      let resolvedAsesor: any = null;
      const solicitarDesignacionUi = body.solicitar_designacion_ui === true || body.solicitar_designacion_ui === 'true';
      const requestedAsesorId = solicitarDesignacionUi ? '' : (body.asesor_id ? String(body.asesor_id).trim() : '');
      const requestedAsesorNombre = solicitarDesignacionUi ? '' : (body.asesor_nombre ? String(body.asesor_nombre).trim() : '');
      if (requestedAsesorId) {
        const docCatalog = await buildEnrichedDocentesCatalog(pool);
        const docMatch = docCatalog.find((d: any) => d.id === requestedAsesorId || d.usuario_id === requestedAsesorId);
        if (docMatch) {
          if (docMatch.disponible === false) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `El docente "${docMatch.nombre}" no está disponible (${docMatch.motivo_indisponibilidad || 'Ocupado'}).`
            });
          }
          if (docMatch.asesorias_activas >= (docMatch.tope_asesorias || 3)) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Art. 7 Reglamento UNDC: "${docMatch.nombre}" alcanzó el límite de ${docMatch.tope_asesorias || 3} asesorías.`
            });
          }
          resolvedAsesor = docMatch;
        }
      }

      // 4. Obtener tesista autenticado (o explícito por rol gestor)
      const tesistaLookupId =
        body.tesista_id && matchesRolLocal(['Unidad de Investigación', 'SISTEMA'], actor.rol)
          ? String(body.tesista_id)
          : actor.usuarioId;
      const userRes = await client.query(
        'SELECT id, nombres_apellidos, apellido_paterno, apellido_materno, nombres, email, celular, codigo_dni, escuela_profesional, datos_adicionales FROM usuarios WHERE id = $1 LIMIT 1',
        [tesistaLookupId]
      );
      const u = userRes.rows[0];
      if (!u) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Usuario tesista no encontrado en PostgreSQL.' });
      }

      // 5. Código atómico <PREFIJO>-<AÑO>-<CORRELATIVO> desde secuencias_codigo_expediente
      //    REGLA ESTRICTA: NO inventar código STD falso al crear proyecto.
      const anioActual = new Date().getFullYear();
      const { codigo, correlativo } = await generarCodigoProyectoTransaccional(client, escuelaRow.id, anioActual);
      const proyectoId = incomingId || `exp-undc-${anioActual}-${String(correlativo).padStart(4, '0')}-${crypto.randomBytes(2).toString('hex')}`;
      const codigoStd = '';
      const tieneAsesorPropuesto = !solicitarDesignacionUi && Boolean(resolvedAsesor || requestedAsesorId || requestedAsesorNombre);
      const asesorUserId = tieneAsesorPropuesto ? (resolvedAsesor?.usuario_id || resolvedAsesor?.id || requestedAsesorId || null) : null;
      const asesorNombre = tieneAsesorPropuesto ? (resolvedAsesor?.nombre || requestedAsesorNombre) : '';
      const validadaIso = new Date().toISOString();

      const nivelFinal = nivelAcademicoInput || (String(escuelaRow.nivel || '').toUpperCase().includes('POS') ? 'POSTGRADO' : 'PREGRADO');

      // 6. Generación automática de borradores descargables: Formato N° 01 oficial UNDC + F.U.T. Designación de Asesor (Etapa 1)
      const savedPdf = saveFormato01PdfToUploads(uploadsDir, `Formato_N01_${codigo}`, {
        codigoAlumno: u.datos_adicionales?.codigo_universitario || u.codigo_dni || u.datos_adicionales?.dni || '',
        apellidosNombres: u.nombres_apellidos,
        emailAlumno: u.email || u.datos_adicionales?.email || '',
        coautorCodigo: body.coautor_codigo ? String(body.coautor_codigo).trim() : undefined,
        coautorNombre: body.coautor_nombre ? String(body.coautor_nombre).trim() : undefined,
        coautorEmail: body.coautor_email ? String(body.coautor_email).trim() : undefined,
        modalidad: tipoProyectoNombre || modalidadNombre || 'Tesis',
        universidad: 'UNIVERSIDAD NACIONAL DE CAÑETE',
        facultad: escuelaRow.facultad || 'FACULTAD DE INGENIERIA',
        escuelaProfesional: escuelaRow.nombre,
        asesor: asesorNombre,
        tituloProyecto: titulo,
        codigoProyecto: codigo,
        resumen,
        objetivoGeneral,
        objetivosEspecificos,
        areaInvestigacion: `${cascada.area.codigo} - ${cascada.area.nombre}`,
        lineaInvestigacion: `${cascada.linea.codigo} - ${cascada.linea.nombre}`
      });
      const hostHeader = req.get('host') || `localhost:${port}`;
      const protocol = req.protocol || 'http';
      const relativeF1Path = `/api/files/${encodeURIComponent(savedPdf.filename)}`;
      const formatoF1Url = `${protocol}://${hostHeader}${relativeF1Path}`;

      const futSpec = buildFutDesignacionAsesorPdfSpec({
        codigoInstitucional: codigo,
        codigoStd: '',
        facultad: escuelaRow.facultad,
        escuela: escuelaRow.nombre,
        tesistaNombre: u.nombres_apellidos,
        tesistaCodigo: u.datos_adicionales?.codigo_universitario || '-',
        tesistaDni: u.codigo_dni || u.datos_adicionales?.dni || '-',
        celular: u.celular || u.datos_adicionales?.celular || '-',
        email: u.email || '-',
        coautorNombre: body.coautor_nombre ? String(body.coautor_nombre).trim() : undefined,
        asesorNombre,
        coasesorNombre: body.coasesor_nombre ? String(body.coasesor_nombre).trim() : undefined,
        titulo
      });
      const savedFutPdf = saveGeneratedPdfToUploads(uploadsDir, `FUT_Designacion_Asesor_${codigo}`, futSpec);
      const relativeFutPath = `/api/files/${encodeURIComponent(savedFutPdf.filename)}`;
      const futDesignacionUrl = `${protocol}://${hostHeader}${relativeFutPath}`;

      const expLegacy = buildExpedienteLegacyPayloadFromProyecto({
        id: proyectoId,
        codigoProyecto: codigo,
        codigoStd,
        titulo,
        resumen,
        objetivo_general: objetivoGeneral,
        objetivos_especificos: objetivosEspecificos,
        duracion_meses: duracionNum,
        codigo_publicacion: codigoPublicacion,
        escuelaNombre: escuelaRow.nombre,
        facultadNombre: escuelaRow.facultad,
        nivelAcademico: nivelFinal,
        modalidadTitulacion: modalidadNombre,
        submodalidad: submodalidadLabel || undefined,
        tipoProyectoNombre,
        areaNombre: cascada.area.nombre,
        lineaNombre: cascada.linea.nombre,
        sublineaNombre: cascada.sublinea.nombre,
        tipoDisenoNombre: tdRes.rows[0].nombre,
        tipoInvestigacionNombre: tiRes.rows[0].nombre,
        tipoFinanciamientoNombre: tfRes.rows[0]?.nombre || 'Autofinanciado',
        tesistaId: u.id,
        tesistaNombre: u.nombres_apellidos,
        asesorId: asesorUserId || '',
        asesorNombre,
        coautorNombre: body.coautor_nombre ? String(body.coautor_nombre).trim() : undefined,
        coautorDni: body.coautor_dni ? String(body.coautor_dni).trim() : undefined,
        coasesorNombre: body.coasesor_nombre ? String(body.coasesor_nombre).trim() : undefined,
        escuelaId: escuelaRow.id,
        areaId: cascada.area.id,
        lineaId: cascada.linea.id,
        sublineaId: cascada.sublinea.id,
        tipoProyectoId,
        tipoDisenoId: tdRes.rows[0].id,
        tipoInvestigacionId: tiRes.rows[0].id,
        tipoFinanciamientoId: tfRes.rows[0]?.id || null,
        montoFinanciamiento,
        similitudPorcentaje: duplicidad.porcentaje_maximo,
        originalidadPorcentaje: duplicidad.originalidad,
        duplicidadValidadaEn: validadaIso,
        duplicidadResumen: {
          nivel: duplicidad.nivel,
          porcentaje_maximo: duplicidad.porcentaje_maximo,
          coincidencias: duplicidad.coincidencias
        },
        formatoF1Url,
        formatoF1Nombre: savedPdf.filename,
        futDesignacionUrl,
        futDesignacionNombre: savedFutPdf.filename,
        codigoTramiteStdExterno: null,
        estadoStdEtapa1: 'PENDIENTE_MESA_PARTES'
      });

      Object.assign(expLegacy, {
        asesor_propuesto_por_tesista: tieneAsesorPropuesto,
        asesor_autorizado_ui: false,
        asesor_asignado_ui: false,
        estado_asesor: tieneAsesorPropuesto ? 'PROPUESTO_TESISTA' : 'PENDIENTE_DESIGNACION_UI',
        formato01_firma_asesor_pendiente: !tieneAsesorPropuesto
      });

      // 7. Persistir en `expedientes_titulacion` (codigo_tramite_std_externo = NULL, turno_rol = 'Tesista')
      await client.query(
        `INSERT INTO expedientes_titulacion (
           id, codigo_expediente, codigo_proyecto_institucional, proyecto_id, nivel_academico,
           modalidad, tesista_id, asesor_id, titulo_tesis, linea_investigacion, escuela_profesional,
           etapa_actual, estado_general,
           resumen, objetivo_general, objetivos_especificos, duracion_meses, codigo_publicacion,
           escuela_id, area_id, linea_id, sublinea_id, tipo_proyecto, tipo_diseno_id, tipo_investigacion_id,
           tipo_financiamiento_id, monto_financiamiento, similitud_porcentaje, duplicidad_validada_en,
           duplicidad_resumen_json, formato_f1_url, fut_designacion_url, codigo_tramite_std_externo,
           fecha_ingreso_std_externo, estado_std_etapa1, turno_rol, turno_descripcion, estado_eleccion_jurado,
           activo, fecha_inicio, datos_adicionales
         ) VALUES (
           $1, $2, $3, $1, $4, $5, $6, $7, $8, $9, $10,
           1, 'EN_TRAMITE',
           $11, $12, $13, $14, $15,
           $16, $17, $18, $19, $20, $21, $22,
           $23, $24, $25, $26, $27::jsonb, $28, $29, NULL,
           NULL, 'PENDIENTE_MESA_PARTES', 'Tesista', $30, 'NO_INICIADO',
           TRUE, NOW(), $31::jsonb
         )`,
        [
          proyectoId,
          codigo,
          codigo,
          expLegacy.nivel_academico,
          expLegacy.modalidad_titulacion,
          u.id,
          asesorUserId,
          titulo,
          cascada.linea.nombre,
          escuelaRow.nombre,
          resumen,
          objetivoGeneral,
          objetivosEspecificos,
          duracionNum,
          codigoPublicacion,
          escuelaRow.id,
          cascada.area.id,
          cascada.linea.id,
          cascada.sublinea.id,
          tipoProyectoNombre,
          tdRes.rows[0].id,
          tiRes.rows[0].id,
          tfRes.rows[0]?.id || null,
          montoFinanciamiento,
          duplicidad.porcentaje_maximo,
          validadaIso,
          JSON.stringify({ nivel: duplicidad.nivel, coincidencias: duplicidad.coincidencias }),
          formatoF1Url,
          futDesignacionUrl,
          'Descargar plantillas F.U.T. y Formato 01, recabar firmas y presentar los 3 requisitos en Mesa de Partes Virtual Interna.',
          JSON.stringify(expLegacy)
        ]
      );

      // 8. Sincronizar tablas relacionales auxiliares (`proyectos`, autores, asesores)
      await syncExpedienteRowToProyecto(client, expLegacy);

      // 9. Instanciar las 7 fases unificadas en `historial_fases_expediente` (Fase 1 VERIFICAR_REQUISITOS activa)
      await upsertFasesInicialesParaProyecto(client, proyectoId, 'VERIFICAR_REQUISITOS', expLegacy);

      // 10. Instanciar 3 informes parciales base
      const plazos = [90, 180, 270];
      for (let i = 1; i <= 3; i++) {
        const infId = `inf-${proyectoId}-${i}`;
        const fechaLim = new Date(Date.now() + plazos[i - 1] * 86400000).toISOString().slice(0, 10);
        const infJson = {
          id: infId,
          expediente_id: proyectoId,
          numero_informe: i,
          plazo_dias: plazos[i - 1],
          archivo_url: '',
          fecha_limite: fechaLim,
          estado_envio: 'BORRADOR',
          conformidad_asesor: 'PENDIENTE',
          avance_porcentaje: 0
        };
        await client.query(
          `INSERT INTO informes_parciales (id, expediente_id, numero_entrega, fecha_programada, estado_asesor, aprobado_unidad_inv, datos_adicionales)
           VALUES ($1, $2, $3, $4, 'PENDIENTE', FALSE, $5)
           ON CONFLICT (id) DO NOTHING`,
          [infId, proyectoId, i, fechaLim, JSON.stringify(infJson)]
        );
      }

      // 11. Checklist de Etapa 1 en `documentos_expediente`:
      //     REGLA ESTRICTA: Las plantillas descargables NO se marcan como PRESENTADO.
      //     Los 4 documentos obligatorios nacen en PENDIENTE_CARGA (0/4 cargados, 0/4 verificados).
      const documentosIniciales: any[] = [];
      for (const reqDoc of REQUISITOS_ETAPA1_OFICIALES) {
        const docId = `doc-${proyectoId}-${reqDoc.tipo}`;
        const docPayload = {
          id: docId,
          expediente_id: proyectoId,
          tipo_documento: reqDoc.tipo,
          titulo_requisito: reqDoc.titulo,
          obligatorio: true,
          estado_verificacion: 'PENDIENTE_CARGA'
        };
        await client.query(
          `INSERT INTO documentos_expediente (id, expediente_id, tipo_documento, obligatorio, estado_verificacion, datos_adicionales)
           VALUES ($1, $2, $3, TRUE, 'PENDIENTE_CARGA', $4)
           ON CONFLICT (id) DO NOTHING`,
          [docId, proyectoId, reqDoc.tipo, JSON.stringify(docPayload)]
        );
        documentosIniciales.push(docPayload);
      }

      // 12. Auditoría OTI (Sin emitir falso código STD antes del paso por Mesa de Partes Virtual)
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'REGISTRAR_EXPEDIENTE_PROYECTO', 'expedientes_titulacion', $3, $4, $5)`,
        [
          actor.usuarioId,
          actor.rol,
          proyectoId,
          auditSha256({ proyectoId, codigo, similitud: duplicidad.porcentaje_maximo }),
          JSON.stringify({
            codigo,
            codigo_tramite_std_externo: null,
            estado_std_etapa1: 'PENDIENTE_MESA_PARTES',
            area_id: cascada.area.id,
            linea_id: cascada.linea.id,
            sublinea_id: cascada.sublinea.id,
            formato_f1_url: formatoF1Url,
            fut_designacion_url: futDesignacionUrl
          })
        ]
      );

      await client.query('COMMIT');

      return res.status(201).json({
        ok: true,
        database: targetDbName,
        id: proyectoId,
        codigo,
        codigo_std: '',
        codigo_tramite_std_externo: null,
        estado_std_etapa1: 'PENDIENTE_MESA_PARTES',
        formato_f1_url: formatoF1Url,
        formato_f1_filename: savedPdf.filename,
        formato_f1_sha256: savedPdf.sha256,
        fut_designacion_url: futDesignacionUrl,
        fut_designacion_filename: savedFutPdf.filename,
        fut_designacion_sha256: savedFutPdf.sha256,
        documentos: documentosIniciales,
        duplicidad,
        expediente: expLegacy,
        proyecto: {
          id: proyectoId,
          codigo,
          codigo_std: '',
          codigo_tramite_std_externo: null,
          estado_std_etapa1: 'PENDIENTE_MESA_PARTES',
          titulo,
          resumen,
          objetivo_general: objetivoGeneral,
          objetivos_especificos: objetivosEspecificos,
          duracion_meses: duracionNum,
          escuela_nombre: escuelaRow.nombre,
          area_nombre: cascada.area.nombre,
          linea_nombre: cascada.linea.nombre,
          sublinea_nombre: cascada.sublinea.nombre,
          estado_actual: 'VERIFICAR_REQUISITOS',
          formato_f1_url: formatoF1Url,
          fut_designacion_url: futDesignacionUrl,
          similitud_porcentaje: duplicidad.porcentaje_maximo,
          originalidad_porcentaje: duplicidad.originalidad,
          activo: true
        }
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes', verifyMutationAuthMiddleware, handleCreateOrSyncExpediente);
  router.post('/proyectos', verifyMutationAuthMiddleware, handleCreateOrSyncExpediente);

  // -------------------------------------------------------------------------
  // 9. GET /expedientes/:id (+ /proyectos/:id/expediente) — Ficha Completa + 7 Fases
  // -------------------------------------------------------------------------
  const handleGetExpedienteDetalle = async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ ok: false, error: 'ID de expediente requerido.' });
    }
    try {
      const expRes = await pool.query(
        `SELECT e.*,
                TO_CHAR(COALESCE(e.fecha_inicio, e.created_at), 'YYYY-MM-DD') AS fecha_inicio_str,
                ce.prefijo AS escuela_prefijo, ce.nombre AS ce_nombre, ce.facultad AS ce_facultad, ce.nivel AS ce_nivel,
                ar.codigo AS area_codigo, ar.nombre AS area_nombre,
                li.codigo AS linea_codigo, li.nombre AS linea_nombre,
                sl.codigo AS sublinea_codigo, sl.nombre AS sublinea_nombre,
                td.nombre AS tipo_diseno_nombre, td.descripcion_ayuda AS tipo_diseno_ayuda,
                ti.nombre AS tipo_investigacion_nombre, ti.descripcion_ayuda AS tipo_investigacion_ayuda,
                tf.nombre AS tipo_financiamiento_nombre,
                s.nota_final_promedio AS sust_nota_promedio,
                s.resultado_sustentacion AS sust_resultado,
                s.archivo_final_url AS sust_archivo_final_url,
                s.tramite_expuesto AS sust_tramite_expuesto,
                s.fecha_exposicion AS sust_fecha_exposicion,
                s.datos_adicionales AS sust_json
         FROM expedientes_titulacion e
         LEFT JOIN catalogo_escuelas ce ON ce.id = e.escuela_id
         LEFT JOIN catalogo_areas_investigacion ar ON ar.id = e.area_id
         LEFT JOIN catalogo_lineas_investigacion li ON li.id = e.linea_id
         LEFT JOIN catalogo_sublineas_investigacion sl ON sl.id = e.sublinea_id
         LEFT JOIN catalogo_tipos_diseno td ON td.id = e.tipo_diseno_id
         LEFT JOIN catalogo_tipos_investigacion ti ON ti.id = e.tipo_investigacion_id
         LEFT JOIN catalogo_tipos_financiamiento tf ON tf.id = e.tipo_financiamiento_id
         LEFT JOIN sustentaciones_y_cierre s ON s.expediente_id = e.id
         WHERE e.id = $1 OR e.codigo_proyecto_institucional = $1 OR e.codigo_expediente = $1
         LIMIT 1`,
        [id]
      );

      if (expRes.rowCount === 0) {
        return res.status(404).json({ ok: false, error: `No se encontró el expediente "${id}".` });
      }
      const row = expRes.rows[0];
      const expId = row.id;
      const meta = row.datos_adicionales || {};

      // Asegurar que historial_fases_expediente exista incluso si fue sembrado antes
      let fasesRes = await pool.query(
        'SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 ORDER BY orden ASC',
        [expId]
      );
      if (fasesRes.rowCount === 0) {
        const c = await pool.connect();
        try {
          await upsertFasesInicialesParaProyecto(c, expId, inferEstadoActualFromExpediente(meta).estadoActual, meta);
        } finally {
          c.release();
        }
        fasesRes = await pool.query(
          'SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 ORDER BY orden ASC',
          [expId]
        );
      }

      const [autoresRes, asesoresRes, docsExpRes, faseDocsRes, tramitesMpRes, jurAsignadoRes] = await Promise.all([
        pool.query(
          `SELECT pa.*, COALESCE(u.email, pa.email) AS email_real, COALESCE(u.celular, pa.celular) AS celular_real,
                  COALESCE(u.codigo_dni, pa.dni) AS dni_real, u.orcid AS orcid_real,
                  u.datos_adicionales AS usuario_meta
           FROM proyecto_autores pa
           LEFT JOIN usuarios u ON u.id = pa.usuario_id
           WHERE pa.proyecto_id = $1
           ORDER BY pa.orden ASC`,
          [expId]
        ).catch(() => ({ rows: [] })),
        pool.query(
          `SELECT pas.*,
                  COALESCE(cd.email, u.email, pas.email) AS email_real,
                  COALESCE(u.celular, pas.celular) AS celular_real,
                  COALESCE(cd.especialidad, pas.especialidad) AS especialidad_real,
                  COALESCE(cd.orcid, u.orcid, pas.orcid) AS orcid_real,
                  COALESCE(cd.categoria, pas.categoria_docente) AS categoria_real,
                  cd.es_renacyt, cd.codigo_renacyt, cd.dni AS docente_dni
           FROM proyecto_asesores pas
           LEFT JOIN usuarios u ON u.id = pas.usuario_id
           LEFT JOIN catalogo_docentes_undc cd ON cd.id = pas.docente_id OR cd.usuario_id = pas.usuario_id
           WHERE pas.proyecto_id = $1
           ORDER BY CASE WHEN pas.rol_asesor = 'ASESOR' THEN 1 ELSE 2 END`,
          [expId]
        ).catch(() => ({ rows: [] })),
        pool.query(
          'SELECT * FROM documentos_expediente WHERE expediente_id = $1 ORDER BY created_at ASC',
          [expId]
        ),
        pool.query(
          'SELECT * FROM fase_documentos WHERE proyecto_id = $1 ORDER BY created_at ASC',
          [expId]
        ).catch(() => ({ rows: [] })),
        pool.query(
          'SELECT * FROM tramites_mesa_partes WHERE expediente_id = $1 ORDER BY fecha_ingreso DESC',
          [expId]
        ).catch(() => ({ rows: [] })),
        pool.query(
          'SELECT * FROM jurados_asignados WHERE expediente_id = $1 LIMIT 1',
          [expId]
        ).catch(() => ({ rows: [] }))
      ]);

      // Mapear documentos por fase
      const docsByCodigo = new Map<string, any[]>();
      for (const fd of faseDocsRes.rows) {
        const codigoMatch =
          fd.tipo_documento?.includes('ANTEPROYECTO') || fd.tipo_documento === 'PROYECTO_PDF'
            ? 'PRESENTACION_ANTEPROYECTO'
            : fd.tipo_documento?.includes('PARCIAL')
            ? 'INFORMES_PARCIALES'
            : fd.tipo_documento?.includes('FINAL')
            ? 'INFORME_FINAL'
            : 'VERIFICAR_REQUISITOS';
        const list = docsByCodigo.get(codigoMatch) || [];
        list.push(fd);
        docsByCodigo.set(codigoMatch, list);
      }
      for (const de of docsExpRes.rows) {
        if (!de.archivo_url) continue;
        const codigoMatch =
          ['PROYECTO_TESIS_ETAPA2', 'ANTEPROYECTO', 'ANTEPROYECTO_PDF', 'PROYECTO_PDF'].includes(String(de.tipo_documento).toUpperCase())
            ? 'PRESENTACION_ANTEPROYECTO'
            : 'VERIFICAR_REQUISITOS';
        const existing = docsByCodigo.get(codigoMatch) || [];
        if (!existing.some(x => x.archivo_url === de.archivo_url)) {
          existing.push({
            id: de.id,
            tipo_documento: de.tipo_documento,
            nombre_archivo: de.nombre_archivo || de.tipo_documento,
            archivo_url: de.archivo_url,
            hash_sha256: de.hash_sha256,
            tamano_bytes: de.tamano_bytes,
            estado_documento: de.estado_verificacion || 'PRESENTADO',
            bloqueado: Boolean(
              codigoMatch === 'PRESENTACION_ANTEPROYECTO' &&
              fasesRes.rows.find(f => f.codigo_fase === 'PRESENTACION_ANTEPROYECTO')?.archivo_bloqueado
            )
          });
          docsByCodigo.set(codigoMatch, existing);
        }
      }

      const simPct =
        row.similitud_porcentaje !== null && row.similitud_porcentaje !== undefined
          ? Number(row.similitud_porcentaje)
          : Number(meta.validacion_bot_duplicidad?.similitud_porcentaje ?? 0);
      const origPct = Number(Math.max(0, 100 - simPct).toFixed(1));
      const formatoF1Url =
        row.formato_f1_url ||
        meta.formato_f1_url ||
        null;
      const futDesignacionUrl =
        row.fut_designacion_url ||
        meta.fut_designacion_url ||
        null;
      const realStd = row.codigo_tramite_std_externo || meta.codigo_tramite_std_externo || null;
      const estadoStdEtapa1 = row.estado_std_etapa1 || meta.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES';

      const documentosChecklist = REQUISITOS_ETAPA1_OFICIALES.map(reqItem => {
        const dbDoc = docsExpRes.rows.find((d: any) => d.tipo_documento === reqItem.tipo);
        return {
          id: dbDoc?.id || `doc-${expId}-${reqItem.tipo}`,
          expediente_id: expId,
          tipo_documento: reqItem.tipo,
          titulo_requisito: reqItem.titulo,
          nombre_archivo: dbDoc?.nombre_archivo || undefined,
          archivo_url: dbDoc?.archivo_url || undefined,
          hash_sha256: dbDoc?.hash_sha256 || undefined,
          tamano_bytes: dbDoc?.tamano_bytes !== null && dbDoc?.tamano_bytes !== undefined ? Number(dbDoc.tamano_bytes) : undefined,
          obligatorio: true,
          estado_verificacion: dbDoc?.estado_verificacion || 'PENDIENTE_CARGA',
          verificado_por: dbDoc?.verificado_por || undefined,
          fecha_verificacion: dbDoc?.fecha_verificacion || undefined,
          observacion: dbDoc?.observacion || undefined
        };
      });

      const faseActiva = fasesRes.rows.find(f => ['EN_PROCESO', 'OBSERVADO'].includes(f.estado_fase));
      const activoReal = Boolean(row.activo ?? row.estado_general !== 'CONCLUIDO');
      const estadoActual =
        row.estado_general === 'CONCLUIDO' || !activoReal
          ? 'CONCLUIDO'
          : faseActiva?.codigo_fase || inferEstadoActualFromExpediente(meta).estadoActual;

      const rdAsesorDoc = docsExpRes.rows.find(d => d.tipo_documento === 'RESOLUCION_ASESOR');
      const rdJuradoDoc = docsExpRes.rows.find(d => d.tipo_documento === 'RESOLUCION_JURADO');

      return res.json({
        ok: true,
        database: targetDbName,
        proyecto: {
          id: expId,
          expediente_id: expId,
          codigo: row.codigo_proyecto_institucional || meta.codigo_proyecto_institucional || row.codigo_expediente || expId,
          codigo_std: realStd || (meta.requiere_checklist_etapa1 ? '' : row.codigo_expediente || meta.codigo_std || ''),
          codigo_tramite_std_externo: realStd,
          fecha_ingreso_std_externo: row.fecha_ingreso_std_externo || meta.fecha_ingreso_std_externo || null,
          estado_std_etapa1: estadoStdEtapa1,
          turno_rol: row.turno_rol || meta.turno_rol || 'Tesista',
          turno_descripcion: row.turno_descripcion || meta.turno_descripcion || null,
          estado_eleccion_jurado: row.estado_eleccion_jurado || meta.estado_eleccion_jurado || 'NO_INICIADO',
          titulo: row.titulo_tesis || meta.titulo || '',
          resumen: row.resumen || meta.resumen || '',
          objetivo_general: row.objetivo_general || meta.objetivo_general || meta.objetivos || '',
          objetivos_especificos: row.objetivos_especificos || meta.objetivos_especificos || meta.problema || '',
          duracion_meses: Number(row.duracion_meses || meta.duracion_meses || 12),
          codigo_publicacion: row.codigo_publicacion || meta.radar_codigo_publicacion || null,
          escuela_id: row.escuela_id || meta.escuela_profesional_id || 'ep-sistemas',
          escuela_prefijo: row.escuela_prefijo || 'IS',
          escuela_nombre: row.ce_nombre || row.escuela_profesional || meta.escuela_profesional || 'Ingeniería de Sistemas',
          escuela_facultad: row.ce_facultad || meta.facultad || 'Facultad de Ingeniería',
          escuela_nivel: row.ce_nivel || meta.nivel_academico || 'PREGRADO',
          nivel_academico: row.nivel_academico || meta.nivel_academico || row.ce_nivel || 'PREGRADO',
          modalidad: row.modalidad || meta.modalidad_titulacion || row.tipo_proyecto || 'Tesis de Pregrado',
          submodalidad: meta.submodalidad || undefined,
          tipo_proyecto: row.tipo_proyecto || meta.modalidad_titulacion || 'Tesis',
          tipo_proyecto_nombre: row.tipo_proyecto || meta.modalidad_titulacion || 'Tesis',
          tipo_diseno_id: row.tipo_diseno_id || null,
          tipo_diseno_nombre: row.tipo_diseno_nombre || meta.tipo_diseno_nombre || 'Tecnológica Innovadora Total',
          tipo_diseno_ayuda: row.tipo_diseno_ayuda || '',
          tipo_investigacion_id: row.tipo_investigacion_id || null,
          tipo_investigacion_nombre: row.tipo_investigacion_nombre || meta.tipo_investigacion_nombre || 'Investigación Aplicada',
          tipo_investigacion_ayuda: row.tipo_investigacion_ayuda || '',
          area_id: row.area_id || null,
          area_codigo: row.area_codigo || 'AR2',
          area_nombre: row.area_nombre || meta.area_investigacion || 'Ingeniería, Sistemas Inteligentes y Tecnología Aplicada',
          linea_id: row.linea_id || null,
          linea_codigo: row.linea_codigo || 'L1',
          linea_nombre: row.linea_nombre || row.linea_investigacion || meta.linea_investigacion || '',
          sublinea_id: row.sublinea_id || null,
          sublinea_codigo: row.sublinea_codigo || 'SL11',
          sublinea_nombre: row.sublinea_nombre || meta.sublinea_investigacion || '',
          tipo_financiamiento_nombre: row.tipo_financiamiento_nombre || meta.tipo_financiamiento_nombre || 'Autofinanciado',
          monto_financiamiento: row.monto_financiamiento ? Number(row.monto_financiamiento) : null,
          similitud_porcentaje: simPct,
          originalidad_porcentaje: origPct,
          duplicidad_validada_en: row.duplicidad_validada_en || meta.duplicidad_validada_en || row.created_at,
          formato_f1_url: formatoF1Url,
          fut_designacion_url: futDesignacionUrl,
          estado_actual: estadoActual,
          activo: activoReal,
          fecha_inicio_str: row.fecha_inicio_str || meta.fecha_creacion
        },
        datos_tramite: {
          archivo_final_url:
            row.sust_archivo_final_url ||
            meta.informe_final_url ||
            meta.solicitud_repositorio_data?.archivo_tesis_final_url ||
            null,
          calificacion_final:
            meta.acta_sustentacion_data?.nota_cuantitativa ??
            row.sust_nota_promedio ??
            row.sust_json?.nota_acta ??
            null,
          calificacion_cualitativa:
            meta.acta_sustentacion_data?.calificacion_cualitativa ??
            row.sust_resultado ??
            null,
          tramite_expuesto: Boolean(
            row.sust_tramite_expuesto ||
              row.estado_general === 'CONCLUIDO' ||
              meta.acta_sustentacion_data
          ),
          fecha_exposicion: row.sust_fecha_exposicion || meta.acta_sustentacion_data?.fecha_sustentacion || null,
          codigo_std: realStd || (meta.requiere_checklist_etapa1 ? '' : row.codigo_expediente || meta.codigo_std || ''),
          codigo_tramite_std_externo: realStd,
          fecha_ingreso_std_externo: row.fecha_ingreso_std_externo || meta.fecha_ingreso_std_externo || null,
          estado_std_etapa1: estadoStdEtapa1,
          formato_f1_url: formatoF1Url,
          fut_designacion_url: futDesignacionUrl,
          resolucion_asesor_nro: row.resolucion_asesor_nro || meta.resolucion_asesor_data?.numero_resolucion || null,
          rd_asesor_url: rdAsesorDoc?.archivo_url || meta.resolucion_asesor_data?.archivo_pdf_url || null,
          resolucion_jurado_nro: row.resolucion_jurado_nro || meta.resolucion_jurados_data?.numero_resolucion || null,
          rd_jurado_url: rdJuradoDoc?.archivo_url || meta.resolucion_jurados_data?.archivo_pdf_url || null,
          resolucion_aprobacion_proyecto: row.resolucion_aprobacion_proyecto || meta.resolucion_aprobacion_proyecto || null,
          resolucion_sustentacion_nro: row.resolucion_sustentacion_nro || meta.resolucion_sustentacion_nro || null
        },
        autores:
          autoresRes.rows.length > 0
            ? autoresRes.rows.map((a: any) => ({
                id: a.id,
                usuario_id: a.usuario_id,
                orden: a.orden,
                rol_autor: a.rol_autor,
                apellido_paterno: a.apellido_paterno,
                apellido_materno: a.apellido_materno,
                nombres: a.nombres,
                email: a.email_real || a.email || '',
                celular: a.celular_real || a.celular || '',
                codigo_universitario: a.codigo_universitario || a.usuario_meta?.codigo_universitario || '',
                dni: a.dni_real || a.dni || '',
                orcid: a.orcid_real || '',
                escuela_nombre: a.escuela_nombre || row.ce_nombre || ''
              }))
            : (() => {
                const p = parseSpanishFullName(meta.tesista_nombre);
                return [
                  {
                    id: `${expId}-autor-1`,
                    usuario_id: row.tesista_id,
                    orden: 1,
                    rol_autor: 'AUTOR_PRINCIPAL',
                    apellido_paterno: p.apellido_paterno,
                    apellido_materno: p.apellido_materno,
                    nombres: p.nombres,
                    email: `${row.tesista_id || 'tesista'}@undc.edu.pe`,
                    celular: '',
                    codigo_universitario: meta.formato_a1_data?.tesista_codigo || '',
                    dni: meta.formato_a1_data?.tesista_dni || '',
                    escuela_nombre: row.ce_nombre || row.escuela_profesional || ''
                  }
                ];
              })(),
        asesores: asesoresRes.rows.map((as: any) => ({
          id: as.id,
          usuario_id: as.usuario_id,
          docente_id: as.docente_id,
          rol_asesor: as.rol_asesor,
          estado_designacion: as.estado_designacion,
          resolucion_nro: as.resolucion_nro,
          apellido_paterno: as.apellido_paterno,
          apellido_materno: as.apellido_materno,
          nombres: as.nombres,
          email: as.email_real || as.email || '',
          celular: as.celular_real || as.celular || '',
          especialidad: as.especialidad_real || as.especialidad || '',
          orcid: as.orcid_real || as.orcid || '',
          categoria_docente: as.categoria_real || as.categoria_docente || '',
          es_renacyt: Boolean(as.es_renacyt),
          codigo_renacyt: as.codigo_renacyt || null
        })),
        fases: fasesRes.rows.map((f: any) => ({
          id: f.id,
          proyecto_id: f.expediente_id,
          expediente_id: f.expediente_id,
          codigo_fase: f.codigo_fase,
          orden: f.orden,
          nombre_fase: f.nombre_fase,
          descripcion_institucional: f.descripcion_institucional,
          advertencia_critica: f.advertencia_critica,
          plazo_dias_habiles: f.plazo_dias_habiles,
          fecha_registro: f.fecha_inicio,
          fecha_inicio: f.fecha_inicio,
          fecha_limite: f.fecha_limite,
          fecha_cierre: f.fecha_cierre,
          estado_fase: f.estado_fase,
          archivo_bloqueado: Boolean(f.archivo_bloqueado),
          fecha_bloqueo: f.fecha_bloqueo,
          observaciones: f.detalles_json?.observacion || null,
          detalles_json: f.detalles_json || {},
          documentos: docsByCodigo.get(f.codigo_fase) || []
        })),
        documentos_checklist: documentosChecklist,
        tramites_mesa_partes: tramitesMpRes.rows,
        jurado_asignado: jurAsignadoRes.rows[0] || null,
        expediente_legacy: {
          ...meta,
          id: expId,
          codigo_proyecto_institucional: row.codigo_proyecto_institucional || meta.codigo_proyecto_institucional,
          codigo_tramite_std_externo: realStd,
          fecha_ingreso_std_externo: row.fecha_ingreso_std_externo || meta.fecha_ingreso_std_externo || null,
          estado_std_etapa1: estadoStdEtapa1,
          turno_rol: row.turno_rol || meta.turno_rol || 'Tesista',
          turno_descripcion: row.turno_descripcion || meta.turno_descripcion || undefined,
          estado_eleccion_jurado: row.estado_eleccion_jurado || meta.estado_eleccion_jurado || 'NO_INICIADO',
          codigo_std: realStd || (meta.requiere_checklist_etapa1 ? '' : meta.codigo_std || ''),
          formato_f1_url: formatoF1Url,
          fut_designacion_url: futDesignacionUrl,
          similitud_porcentaje: simPct
        }
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  };

  router.get('/expedientes/:id', handleGetExpedienteDetalle);
  router.get('/proyectos/:id/expediente', handleGetExpedienteDetalle);

  // -------------------------------------------------------------------------
  // 9.B ENDPOINTS PUENTE ETAPA 1 — MESA DE PARTES VIRTUAL EXTERNA + STD + UI
  // -------------------------------------------------------------------------

  // 9.B1 Tesista vincula el N° real de Trámite STD tras cargar los 4 PDFs obligatorios
  router.post(
    '/expedientes/:id/etapa1/vincular-std',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      const id = String(req.params.id || '').trim();
      const body = req.body || {};

      if (!matchesRolLocal(['Tesista', 'Unidad de Investigación', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          error: `Permiso denegado (${actor.rol}): Solo el Tesista titular puede registrar el envío a Mesa de Partes.`
        });
      }

      const cleanStd = String(body.codigo_tramite_std_externo || body.codigo_std || '').trim();
      if (!cleanStd || cleanStd.length < 3) {
        return res.status(400).json({
          ok: false,
          error: 'Debe ingresar el N° de Expediente / Trámite STD real emitido por Mesa de Partes Virtual UNDC.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, tesista_id, codigo_proyecto_institucional, titulo_tesis, estado_std_etapa1, datos_adicionales
           FROM expedientes_titulacion
           WHERE id = $1 OR codigo_proyecto_institucional = $1
           LIMIT 1`,
          [id]
        );
        if (expRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
        }
        const row = expRes.rows[0];
        const expId = row.id;
        const codigoProy = row.codigo_proyecto_institucional || expId;

        if (
          matchesRolLocal(['Tesista'], actor.rol) &&
          !matchesRolLocal(['Unidad de Investigación', 'SISTEMA'], actor.rol) &&
          row.tesista_id !== actor.usuarioId
        ) {
          const authCo = await client
            .query('SELECT 1 FROM proyecto_autores WHERE proyecto_id = $1 AND usuario_id = $2 LIMIT 1', [expId, actor.usuarioId])
            .catch(() => ({ rowCount: 0 }));
          if (!authCo.rowCount) {
            await client.query('ROLLBACK');
            return res.status(403).json({ ok: false, error: 'Solo el tesista titular del proyecto puede vincular el Trámite STD.' });
          }
        }

        if (['DERIVADO_A_UI', 'VERIFICADO_UI'].includes(String(row.estado_std_etapa1 || ''))) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: 'El trámite STD ya fue derivado o verificado por la Unidad de Investigación y no puede re-vincularse.'
          });
        }

        // Validar unicidad del N° STD externo
        const dupStd = await client.query(
          `SELECT id, codigo_proyecto_institucional
           FROM expedientes_titulacion
           WHERE LOWER(COALESCE(codigo_tramite_std_externo, '')) = LOWER($1)
             AND id <> $2
           LIMIT 1`,
          [cleanStd, expId]
        );
        if (dupStd.rowCount && dupStd.rowCount > 0) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: `El N° de Trámite STD "${cleanStd}" ya se encuentra vinculado al proyecto ${dupStd.rows[0].codigo_proyecto_institucional || dupStd.rows[0].id}.`
          });
        }

        // Validar que los 4 PDFs obligatorios estén cargados y sin observaciones pendientes
        const docsRes = await client.query(
          'SELECT tipo_documento, archivo_url, estado_verificacion FROM documentos_expediente WHERE expediente_id = $1',
          [expId]
        );
        const faltantes: string[] = [];
        const observados: string[] = [];
        for (const reqItem of REQUISITOS_ETAPA1_OFICIALES) {
          const found = docsRes.rows.find((d: any) => d.tipo_documento === reqItem.tipo);
          if (!found || !found.archivo_url || ['PENDIENTE_CARGA', 'PENDIENTE'].includes(String(found.estado_verificacion || ''))) {
            faltantes.push(reqItem.titulo);
          } else if (found.estado_verificacion === 'OBSERVADO') {
            observados.push(reqItem.titulo);
          }
        }
        if (faltantes.length > 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: `Debe cargar los 4 PDFs obligatorios antes de enviar a Mesa de Partes. Faltan: ${faltantes.join('; ')}.`
          });
        }
        if (observados.length > 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: `Reemplace primero los documentos observados antes de reenviar: ${observados.join('; ')}.`
          });
        }

        const fechaIngresoIso = body.fecha_ingreso_std_externo
          ? new Date(String(body.fecha_ingreso_std_externo)).toISOString()
          : new Date().toISOString();

        const metaPatchVincular = {
          codigo_std: cleanStd,
          codigo_tramite_std_externo: cleanStd,
          fecha_ingreso_std_externo: fechaIngresoIso,
          estado_std_etapa1: 'INGRESADO_STD',
          subactividad_etapa1: 'INGRESADO_STD',
          estado_expediente: 'EN_TRAMITE',
          observacion_std_etapa1: null,
          comentarios_recientes: `Trámite STD N° ${cleanStd} registrado por el tesista con los 4 PDFs adjuntos. Pendiente de verificación y derivación en Mesa de Partes (STD).`
        };

        await client.query(
          `UPDATE expedientes_titulacion
           SET codigo_tramite_std_externo = $2,
               fecha_ingreso_std_externo = $3,
               estado_std_etapa1 = 'INGRESADO_STD',
               estado_general = 'EN_TRAMITE',
               datos_adicionales = datos_adicionales || $4::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, cleanStd, fechaIngresoIso, JSON.stringify(metaPatchVincular)]
        );

        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'EN_PROCESO',
               archivo_bloqueado = TRUE,
               detalles_json = detalles_json || jsonb_build_object('codigo_tramite_std_externo', $2::text, 'estado_std_etapa1', 'INGRESADO_STD')
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId, cleanStd]
        );

        const tesistaNombre = row.datos_adicionales?.tesista_nombre || 'Tesista UNDC';
        const notifId = `std-${expId}-vincular-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: cleanStd,
          origen_rol: 'Tesista',
          origenRol: 'Tesista',
          origen_nombre: tesistaNombre,
          destino_rol: 'Mesa de Partes (STD)',
          destinoRol: 'Mesa de Partes (STD)',
          tipo_documento: 'SOLICITUD',
          canal: 'STD',
          asunto: `Recepción Trámite STD ${cleanStd} — Proyecto ${codigoProy} (Designación de Asesor)`,
          mensaje: `El tesista ${tesistaNombre} vinculó el N° de Trámite STD ${cleanStd} junto con el Cargo de Mesa de Partes Virtual y los 3 requisitos firmados para su verificación y derivación a la Unidad de Investigación.`,
          fecha: fechaIngresoIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales)
           VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Mesa de Partes (STD)', FALSE, $6)`,
          [notifId, expId, cleanStd, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'VINCULAR_STD_EXTERNO_ETAPA1', 'expedientes_titulacion', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, cleanStd, fechaIngresoIso }),
            JSON.stringify({ codigo_proyecto: codigoProy, codigo_tramite_std_externo: cleanStd, estado_std_etapa1: 'INGRESADO_STD' })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo: codigoProy,
          codigo_tramite_std_externo: cleanStd,
          fecha_ingreso_std_externo: fechaIngresoIso,
          estado_std_etapa1: 'INGRESADO_STD'
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // 9.B2 Mesa de Partes (STD) deriva formalmente el trámite a la Unidad de Investigación
  router.post(
    '/expedientes/:id/etapa1/derivar-ui',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      const id = String(req.params.id || '').trim();
      const proveido = String(req.body?.proveido || 'Cargo y requisitos conformes en STD. Pase a la Unidad de Investigación para revisión y designación de asesor.').trim();

      if (!matchesRolLocal(['Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          rolEsperado: 'Mesa de Partes (STD)',
          error: `Permiso denegado (${actor.rol}): Solo [Mesa de Partes (STD)] puede recepcionar el trámite STD y derivarlo a la Unidad de Investigación.`
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, codigo_proyecto_institucional, codigo_tramite_std_externo, estado_std_etapa1, datos_adicionales
           FROM expedientes_titulacion
           WHERE id = $1 OR codigo_proyecto_institucional = $1
           LIMIT 1`,
          [id]
        );
        if (expRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
        }
        const row = expRes.rows[0];
        const expId = row.id;
        const codigoProy = row.codigo_proyecto_institucional || expId;
        const cleanStd = row.codigo_tramite_std_externo || row.datos_adicionales?.codigo_tramite_std_externo || '';

        if (row.estado_std_etapa1 !== 'INGRESADO_STD' || !cleanStd) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: `No se puede derivar a la Unidad de Investigación: el expediente debe estar en estado INGRESADO_STD con un N° de Trámite STD real vinculado (estado actual: ${row.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES'}).`
          });
        }

        const docsRes = await client.query(
          'SELECT tipo_documento, archivo_url, estado_verificacion FROM documentos_expediente WHERE expediente_id = $1',
          [expId]
        );
        for (const reqItem of REQUISITOS_ETAPA1_OFICIALES) {
          const found = docsRes.rows.find((d: any) => d.tipo_documento === reqItem.tipo);
          if (!found || !found.archivo_url || ['PENDIENTE_CARGA', 'PENDIENTE', 'OBSERVADO'].includes(String(found.estado_verificacion || ''))) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Candado Documental: El requisito "${reqItem.titulo}" no se encuentra cargado válidamente.`
            });
          }
        }

        const nowIso = new Date().toISOString();
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_std_etapa1 = 'DERIVADO_A_UI',
               estado_general = 'EN_TRAMITE',
               datos_adicionales = datos_adicionales || jsonb_build_object(
                 'estado_std_etapa1', 'DERIVADO_A_UI',
                 'subactividad_etapa1', 'DERIVADO_UNIDAD',
                 'derivado_por_std', $2::text,
                 'fecha_derivacion_std', $3::text,
                 'proveido_std', $4::text,
                 'comentarios_recientes', $5::text
               ),
               updated_at = NOW()
           WHERE id = $1`,
          [
            expId,
            actor.email || actor.usuarioId || 'Mesa de Partes (STD)',
            nowIso,
            proveido,
            `Derivado por Mesa de Partes (STD N° ${cleanStd}) a la Unidad de Investigación: ${proveido}`
          ]
        );

        await client.query(
          `UPDATE historial_fases_expediente
           SET detalles_json = detalles_json || jsonb_build_object('estado_std_etapa1', 'DERIVADO_A_UI', 'fecha_derivacion_std', $2::text, 'proveido_std', $3::text)
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId, nowIso, proveido]
        );

        const notifId = `std-${expId}-derivar-ui-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: cleanStd,
          origen_rol: 'Mesa de Partes (STD)',
          origenRol: 'Mesa de Partes (STD)',
          origen_nombre: 'Mesa de Partes (STD)',
          destino_rol: 'Unidad de Investigación',
          destinoRol: 'Unidad de Investigación',
          tipo_documento: 'PROVEIDO',
          canal: 'STD',
          asunto: `Expediente Derivado ${codigoProy} (STD: ${cleanStd}) — Solicitud Designación de Asesor`,
          mensaje: `Mesa de Partes (STD) verificó el Cargo de Recepción y derivó el expediente ${codigoProy} (STD N° ${cleanStd}) a la Unidad de Investigación. Proveído: ${proveido}`,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales)
           VALUES ($1, $2, $3, $4, $5, 'Mesa de Partes (STD)', 'Unidad de Investigación', FALSE, $6)`,
          [notifId, expId, cleanStd, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'DERIVAR_STD_A_UI_ETAPA1', 'expedientes_titulacion', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, cleanStd, nowIso }),
            JSON.stringify({ codigo_proyecto: codigoProy, codigo_tramite_std_externo: cleanStd, proveido })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo: codigoProy,
          codigo_tramite_std_externo: cleanStd,
          estado_std_etapa1: 'DERIVADO_A_UI',
          fecha_derivacion: nowIso
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // 9.B3 Mesa de Partes (STD) observa el N° de trámite STD o el cargo adjunto
  router.post(
    '/expedientes/:id/etapa1/observar-std',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      const id = String(req.params.id || '').trim();
      const cleanMotivo = String(req.body?.motivo || req.body?.observacion || '').trim();

      if (!matchesRolLocal(['Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          rolEsperado: 'Mesa de Partes (STD)',
          error: `Permiso denegado (${actor.rol}): Solo [Mesa de Partes (STD)] puede observar la recepción STD.`
        });
      }
      if (!cleanMotivo) {
        return res.status(400).json({ ok: false, error: 'Debe ingresar el motivo de observación de Mesa de Partes.' });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, tesista_id, codigo_proyecto_institucional, codigo_tramite_std_externo, datos_adicionales
           FROM expedientes_titulacion
           WHERE id = $1 OR codigo_proyecto_institucional = $1
           LIMIT 1`,
          [id]
        );
        if (expRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
        }
        const row = expRes.rows[0];
        const expId = row.id;
        const codigoProy = row.codigo_proyecto_institucional || expId;
        const cleanStd = row.codigo_tramite_std_externo || '';
        const nowIso = new Date().toISOString();

        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_std_etapa1 = 'OBSERVADO_STD',
               estado_general = 'OBSERVADO',
               datos_adicionales = datos_adicionales || jsonb_build_object(
                 'estado_std_etapa1', 'OBSERVADO_STD',
                 'subactividad_etapa1', 'OBSERVADO_STD',
                 'estado_expediente', 'OBSERVADO',
                 'observacion_std_etapa1', $2::text,
                 'comentarios_recientes', $3::text
               ),
               updated_at = NOW()
           WHERE id = $1`,
          [expId, cleanMotivo, `Observado por Mesa de Partes (STD): ${cleanMotivo}`]
        );

        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'OBSERVADO',
               archivo_bloqueado = FALSE,
               detalles_json = detalles_json || jsonb_build_object('estado_std_etapa1', 'OBSERVADO_STD', 'observacion', $2::text)
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId, cleanMotivo]
        );

        const notifId = `std-${expId}-obs-mp-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: cleanStd || codigoProy,
          origen_rol: 'Mesa de Partes (STD)',
          origenRol: 'Mesa de Partes (STD)',
          origen_nombre: 'Mesa de Partes (STD)',
          destino_rol: 'Tesista',
          destinoRol: 'Tesista',
          destinatario_usuario_id: row.tesista_id || undefined,
          tipo_documento: 'OBSERVACION',
          canal: 'Ambos',
          asunto: `Trámite STD Observado — Proyecto ${codigoProy}`,
          mensaje: `Mesa de Partes (STD) observó su registro de trámite STD (${cleanStd || 'sin código'}): ${cleanMotivo}. Corrija el N° STD o reemplace el PDF correspondiente y vuelva a enviar.`,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales)
           VALUES ($1, $2, $3, $4, $5, 'Mesa de Partes (STD)', 'Tesista', $6, FALSE, $7)`,
          [notifId, expId, cleanStd || null, notifObj.asunto, notifObj.mensaje, row.tesista_id || null, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'OBSERVAR_STD_ETAPA1', 'expedientes_titulacion', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, cleanMotivo, nowIso }),
            JSON.stringify({ codigo_proyecto: codigoProy, motivo: cleanMotivo })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          estado_std_etapa1: 'OBSERVADO_STD',
          observacion: cleanMotivo
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // 9.B4 Unidad de Investigación (o Mesa de Partes) verifica u observa un PDF individual de Etapa 1
  router.post(
    '/expedientes/:id/etapa1/documentos/:tipoOrId/verificar',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      const id = String(req.params.id || '').trim();
      const tipoOrId = String(req.params.tipoOrId || '').trim();
      const estado = String(req.body?.estado || 'VERIFICADO').toUpperCase();
      const cleanObs = String(req.body?.observacion || '').trim();

      if (!matchesRolLocal(['Unidad de Investigación', 'Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          error: `Permiso denegado (${actor.rol}): Solo Unidad de Investigación o Mesa de Partes (STD) puede verificar requisitos.`
        });
      }
      if (!['VERIFICADO', 'OBSERVADO'].includes(estado)) {
        return res.status(400).json({ ok: false, error: 'Estado inválido. Use VERIFICADO u OBSERVADO.' });
      }
      if (estado === 'OBSERVADO' && !cleanObs) {
        return res.status(400).json({ ok: false, error: 'Debe indicar el motivo al observar un documento.' });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, tesista_id, codigo_proyecto_institucional, codigo_tramite_std_externo, estado_std_etapa1
           FROM expedientes_titulacion
           WHERE id = $1 OR codigo_proyecto_institucional = $1
           LIMIT 1`,
          [id]
        );
        if (expRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
        }
        const expRow = expRes.rows[0];
        const expId = expRow.id;

        const docRes = await client.query(
          `SELECT * FROM documentos_expediente
           WHERE expediente_id = $1 AND (id = $2 OR tipo_documento = $2)
           LIMIT 1`,
          [expId, tipoOrId]
        );
        if (docRes.rowCount === 0 || !docRes.rows[0].archivo_url) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: `El documento "${tipoOrId}" aún no tiene un archivo PDF cargado para verificar.`
          });
        }
        const docRow = docRes.rows[0];
        const nowIso = new Date().toISOString();
        const verificadoPor = `${actor.rol} (${actor.email || actor.usuarioId || 'UNDC'})`;

        const docMetaPatch = {
          estado_verificacion: estado,
          verificado_por: verificadoPor,
          fecha_verificacion: nowIso,
          observacion: estado === 'OBSERVADO' ? cleanObs : null
        };

        await client.query(
          `UPDATE documentos_expediente
           SET estado_verificacion = $2,
               verificado_por = $3,
               fecha_verificacion = NOW(),
               observacion = $4,
               datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || $5::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [docRow.id, estado, verificadoPor, estado === 'OBSERVADO' ? cleanObs : null, JSON.stringify(docMetaPatch)]
        );

        await client
          .query(
            `UPDATE fase_documentos
             SET estado_documento = $2, observacion = $3
             WHERE proyecto_id = $1 AND (documento_expediente_id = $4 OR tipo_documento = $5)`,
            [expId, estado, estado === 'OBSERVADO' ? cleanObs : null, docRow.id, docRow.tipo_documento]
          )
          .catch(() => {});

        if (estado === 'OBSERVADO') {
          const nextStdState = matchesRolLocal(['Mesa de Partes (STD)'], actor.rol)
            ? 'OBSERVADO_STD'
            : expRow.estado_std_etapa1 || 'DERIVADO_A_UI';
          const expObsMetaPatch = {
            estado_expediente: 'OBSERVADO',
            estado_std_etapa1: nextStdState,
            comentarios_recientes: `Documento ${docRow.tipo_documento} observado por ${actor.rol}: ${cleanObs}`
          };
          await client.query(
            `UPDATE expedientes_titulacion
             SET estado_general = 'OBSERVADO',
                 estado_std_etapa1 = $2,
                 datos_adicionales = datos_adicionales || $3::jsonb,
                 updated_at = NOW()
             WHERE id = $1`,
            [expId, nextStdState, JSON.stringify(expObsMetaPatch)]
          );
          await client.query(
            `UPDATE historial_fases_expediente
             SET estado_fase = 'OBSERVADO',
                 archivo_bloqueado = FALSE,
                 detalles_json = detalles_json || jsonb_build_object('observacion', $2::text)
             WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
            [expId, cleanObs]
          );

          const notifId = `std-${expId}-docobs-${Date.now()}`;
          const notifObj = {
            id: notifId,
            expediente_id: expId,
            codigo_std: expRow.codigo_tramite_std_externo || expRow.codigo_proyecto_institucional || expId,
            origen_rol: actor.rol,
            origenRol: actor.rol,
            origen_nombre: actor.rol,
            destino_rol: 'Tesista',
            destinoRol: 'Tesista',
            destinatario_usuario_id: expRow.tesista_id || undefined,
            tipo_documento: 'OBSERVACION',
            canal: 'Ambos',
            asunto: `Documento Observado (${docRow.tipo_documento}) — ${expRow.codigo_proyecto_institucional || expId}`,
            mensaje: `${actor.rol} observó el requisito ${docRow.tipo_documento}: ${cleanObs}. Reemplace el PDF para continuar.`,
            fecha: nowIso,
            leido: false,
            leidoPorDestino: false,
            prioridad: 'ALTA'
          };
          await client.query(
            `INSERT INTO tramites_std_notificaciones (id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales)
             VALUES ($1, $2, $3, $4, $5, $6, 'Tesista', $7, FALSE, $8)`,
            [
              notifId,
              expId,
              expRow.codigo_tramite_std_externo || null,
              notifObj.asunto,
              notifObj.mensaje,
              actor.rol,
              expRow.tesista_id || null,
              JSON.stringify(notifObj)
            ]
          );
        }

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'VERIFICAR_DOCUMENTO_ETAPA1', 'documentos_expediente', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            docRow.id,
            auditSha256({ docId: docRow.id, estado, cleanObs, nowIso }),
            JSON.stringify({ expediente_id: expId, tipo_documento: docRow.tipo_documento, estado, observacion: cleanObs || null })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          documento: {
            id: docRow.id,
            expediente_id: expId,
            tipo_documento: docRow.tipo_documento,
            estado_verificacion: estado,
            verificado_por: verificadoPor,
            fecha_verificacion: nowIso,
            observacion: estado === 'OBSERVADO' ? cleanObs : null
          }
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // -------------------------------------------------------------------------
  // 10. POST /expedientes/:id/anteproyecto/enviar — Bloqueo Inmutable + Pase a Fase 3
  // -------------------------------------------------------------------------
  router.post(
    '/expedientes/:id/anteproyecto/enviar',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      const id = String(req.params.id || '').trim();

      const allowed = ['Tesista', 'Asesor / Coasesor', 'Unidad de Investigación', 'SISTEMA'];
      if (!matchesRolLocal(allowed, actor.rol)) {
        return res.status(403).json({
          ok: false,
          error: `Permiso denegado (${actor.rol}): No autorizado para enviar el anteproyecto.`
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          'SELECT id, tesista_id, datos_adicionales FROM expedientes_titulacion WHERE id = $1 OR codigo_proyecto_institucional = $1 LIMIT 1',
          [id]
        );
        if (expRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
        }
        const expId = expRes.rows[0].id;
        if (
          matchesRolLocal(['Tesista'], actor.rol) &&
          !matchesRolLocal(['Unidad de Investigación', 'SISTEMA'], actor.rol) &&
          expRes.rows[0].tesista_id !== actor.usuarioId
        ) {
          const authCo = await client.query(
            'SELECT 1 FROM proyecto_autores WHERE proyecto_id = $1 AND usuario_id = $2 LIMIT 1',
            [expId, actor.usuarioId]
          ).catch(() => ({ rowCount: 0 }));
          if (!authCo.rowCount) {
            await client.query('ROLLBACK');
            return res.status(403).json({ ok: false, error: 'Solo el tesista propietario puede confirmar el envío.' });
          }
        }

        // Verificar que exista al menos un documento de anteproyecto subido
        const docCheck = await client.query(
          `SELECT COUNT(*)::int AS total
           FROM documentos_expediente
           WHERE expediente_id = $1
             AND UPPER(tipo_documento) IN ('ANTEPROYECTO', 'ANTEPROYECTO_PDF', 'PROYECTO_PDF', 'PROYECTO_TESIS_ETAPA2')
             AND archivo_url IS NOT NULL AND archivo_url <> ''`,
          [expId]
        );
        const faseDocCheck = await client.query(
          `SELECT COUNT(*)::int AS total
           FROM fase_documentos fd
           JOIN proyecto_fases pf ON pf.id = fd.fase_id
           WHERE fd.proyecto_id = $1 AND pf.codigo_fase = 'PRESENTACION_ANTEPROYECTO'`,
          [expId]
        ).catch(() => ({ rows: [{ total: 0 }] }));

        if ((docCheck.rows[0]?.total || 0) === 0 && (faseDocCheck.rows[0]?.total || 0) === 0 && !req.body?.archivo_url) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: 'Debe adjuntar el PDF completo del Anteproyecto antes de confirmar su envío oficial.'
          });
        }

        const nowIso = new Date().toISOString();
        const updAnt = await client.query(
          `UPDATE historial_fases_expediente
           SET archivo_bloqueado = TRUE,
               fecha_bloqueo = NOW(),
               estado_fase = 'APROBADO',
               fecha_cierre = NOW(),
               detalles_json = detalles_json || jsonb_build_object('confirmado_envio_oficial', true, 'fecha_bloqueo', $2::text)
           WHERE expediente_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO'
           RETURNING *`,
          [expId, nowIso]
        );
        if (updAnt.rowCount === 0) {
          await upsertFasesInicialesParaProyecto(client, expId, 'PRESENTACION_ANTEPROYECTO');
          await client.query(
            `UPDATE historial_fases_expediente
             SET archivo_bloqueado = TRUE, fecha_bloqueo = NOW(), estado_fase = 'APROBADO', fecha_cierre = NOW()
             WHERE expediente_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO'`,
            [expId]
          );
        }

        // Activar Fase 3: ASIGNAR_Y_EVALUAR_JURADO
        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = CASE WHEN estado_fase = 'PENDIENTE' THEN 'EN_PROCESO' ELSE estado_fase END,
               fecha_inicio = COALESCE(fecha_inicio, NOW()),
               fecha_limite = COALESCE(fecha_limite, NOW() + interval '15 days')
           WHERE expediente_id = $1 AND codigo_fase = 'ASIGNAR_Y_EVALUAR_JURADO'`,
          [expId]
        );

        // Sincronizar tablas auxiliares
        await client.query(
          `UPDATE proyecto_fases SET archivo_bloqueado = TRUE, estado_fase = 'APROBADO', fecha_cierre = NOW()
           WHERE proyecto_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO'`,
          [expId]
        ).catch(() => {});
        await client.query(
          `UPDATE fase_documentos SET bloqueado = TRUE
           WHERE proyecto_id = $1 AND tipo_documento IN ('ANTEPROYECTO', 'ANTEPROYECTO_PDF', 'PROYECTO_PDF', 'PROYECTO_TESIS_ETAPA2')`,
          [expId]
        ).catch(() => {});
        const antPatch = {
          anteproyecto_bloqueado: true,
          subactividad_etapa2: 'DERIVACION_COMITE',
          turno_rol: 'Tesista',
          turno_descripcion: 'Presentar FUT de Solicitud de Designación de Jurado en Mesa de Partes Virtual Interna.'
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET etapa_actual = GREATEST(COALESCE(etapa_actual, 2), 2),
               turno_rol = CASE WHEN COALESCE(estado_eleccion_jurado, 'NO_INICIADO') = 'NO_INICIADO' THEN 'Tesista' ELSE turno_rol END,
               turno_descripcion = CASE WHEN COALESCE(estado_eleccion_jurado, 'NO_INICIADO') = 'NO_INICIADO' THEN $2 ELSE turno_descripcion END,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, antPatch.turno_descripcion, JSON.stringify(antPatch)]
        );
        await client.query(
          `UPDATE proyectos SET estado_actual = 'ASIGNAR_Y_EVALUAR_JURADO', updated_at = NOW() WHERE id = $1`,
          [expId]
        ).catch(() => {});

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'ENVIAR_Y_BLOQUEAR_ANTEPROYECTO', 'historial_fases_expediente', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, nowIso, lock: true }),
            JSON.stringify({ expediente_id: expId, archivo_bloqueado: true, siguiente_fase: 'ASIGNAR_Y_EVALUAR_JURADO' })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo_fase: 'PRESENTACION_ANTEPROYECTO',
          archivo_bloqueado: true,
          fecha_bloqueo: nowIso,
          siguiente_fase: 'ASIGNAR_Y_EVALUAR_JURADO',
          mensaje: 'Anteproyecto enviado oficialmente. El archivo quedó bloqueado de forma inmutable e ingresó a Asignar y Evaluar Jurado.'
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // -------------------------------------------------------------------------
  // 11. POST /expedientes/:id/fases/:codigoFase/aprobar y /observar
  //     (+ alias retrocompatible POST /proyectos/:id/fases/:codigoFase/avanzar)
  // -------------------------------------------------------------------------
  const handleFaseTransicion = async (
    req: Request,
    res: Response,
    forcedAction?: 'APROBAR' | 'OBSERVAR'
  ) => {
    const actor = (req as any).auditActor;
    const { id, codigoFase } = req.params;
    const { accion = 'APROBAR', observacion = '' } = req.body || {};
    const actUpper = forcedAction || String(accion).toUpperCase();

    if (!['APROBAR', 'OBSERVAR'].includes(actUpper)) {
      return res.status(400).json({ ok: false, error: 'Acción inválida. Use APROBAR u OBSERVAR.' });
    }
    if (actUpper === 'OBSERVAR' && !String(observacion || '').trim()) {
      return res.status(400).json({ ok: false, error: 'Debe ingresar una observación obligatoria.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const expLookup = await client.query(
        'SELECT id, estado_std_etapa1, codigo_tramite_std_externo, datos_adicionales FROM expedientes_titulacion WHERE id = $1 OR codigo_proyecto_institucional = $1 OR codigo_expediente = $1 LIMIT 1',
        [id]
      );
      if (expLookup.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }
      const expRow = expLookup.rows[0];
      const expId = expRow.id;

      const faseRes = await client.query(
        'SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 AND codigo_fase = $2 LIMIT 1',
        [expId, codigoFase]
      );
      if (faseRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: `Fase "${codigoFase}" no encontrada para este expediente.` });
      }
      const fase = faseRes.rows[0];

      if (!['EN_PROCESO', 'OBSERVADO'].includes(fase.estado_fase)) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `La fase "${fase.nombre_fase}" está en estado "${fase.estado_fase}" y no puede transicionarse.`
        });
      }

      const roleRules: Record<string, string[]> = {
        VERIFICAR_REQUISITOS:
          actUpper === 'APROBAR'
            ? ['Unidad de Investigación']
            : ['Unidad de Investigación', 'Mesa de Partes (STD)'],
        PRESENTACION_ANTEPROYECTO: ['Tesista', 'Asesor / Coasesor', 'Unidad de Investigación', 'Mesa de Partes (STD)'],
        ASIGNAR_Y_EVALUAR_JURADO: ['Comité de Investigación', 'Decanato', 'Jurado Evaluador', 'Unidad de Investigación'],
        INFORMES_PARCIALES: ['Asesor / Coasesor', 'Unidad de Investigación'],
        INFORME_FINAL: ['Jurado Evaluador', 'Decanato', 'Unidad de Investigación'],
        SUSTENTACION: ['Jurado Evaluador', 'Unidad de Investigación'],
        CIERRE_REPOSITORIO: ['Biblioteca Central', 'Unidad de Investigación', 'Jurado Evaluador']
      };
      const allowedRoles = roleRules[codigoFase] || ['Unidad de Investigación'];
      if (!matchesRolLocal(allowedRoles, actor.rol)) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          ok: false,
          rolEsperado: allowedRoles.join(' / '),
          error: `Permiso denegado (${actor.rol}): Solo [${allowedRoles.join(' o ')}] puede ${actUpper === 'APROBAR' ? 'aprobar' : 'observar'} la fase "${fase.nombre_fase}".`
        });
      }

      // CANDADO ESTRICTO ETAPA 1 PARA UNIDAD DE INVESTIGACIÓN
      if (codigoFase === 'VERIFICAR_REQUISITOS' && actUpper === 'APROBAR') {
        const estStdActual = String(expRow.estado_std_etapa1 || expRow.datos_adicionales?.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES');
        const mpDerivadoRes = await client.query(
          `SELECT id, codigo_std FROM tramites_mesa_partes
           WHERE expediente_id = $1 AND tipo_tramite = 'FUT_DESIGNACION_ASESOR' AND estado_std = 'DERIVADO_A_UI'
           LIMIT 1`,
          [expId]
        ).catch(() => ({ rowCount: 0 }));

        if (!['DERIVADO_A_UI', 'VERIFICADO_UI'].includes(estStdActual) && !mpDerivadoRes.rowCount) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            rolEsperado: 'Mesa de Partes (STD)',
            error: `Candado Etapa 1: Mesa de Partes (STD) debe recepcionar el trámite STD y derivarlo a la Unidad de Investigación antes de aprobar los requisitos (estado actual: ${estStdActual}).`
          });
        }

        const docsE1Res = await client.query(
          'SELECT id, tipo_documento, archivo_url, estado_verificacion FROM documentos_expediente WHERE expediente_id = $1',
          [expId]
        );
        const faltantesUObservados: string[] = [];
        for (const reqItem of REQUISITOS_ETAPA1_OFICIALES) {
          const found = docsE1Res.rows.find((d: any) => d.tipo_documento === reqItem.tipo);
          if (
            !found ||
            !found.archivo_url ||
            ['PENDIENTE_CARGA', 'PENDIENTE', 'OBSERVADO'].includes(String(found.estado_verificacion || ''))
          ) {
            faltantesUObservados.push(reqItem.tipo);
          }
        }
        if (faltantesUObservados.length > 0) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            rolEsperado: 'Tesista / Unidad de Investigación',
            error: `Candado Documental Etapa 1: Los 3 PDFs obligatorios deben encontrarse cargados y sin observaciones antes de aprobar Fase 1 (pendientes/observados: ${faltantesUObservados.join(', ')}).`
          });
        }

        // Sellar conformidad documental de los 3 requisitos al aprobar Fase 1 en Unidad de Investigación
        const verifLabel = `${actor.rol} (${actor.email || actor.usuarioId || 'UI'})`;
        await client.query(
          `UPDATE documentos_expediente
           SET estado_verificacion = 'VERIFICADO',
               verificado_por = COALESCE(verificado_por, $2),
               fecha_verificacion = COALESCE(fecha_verificacion, NOW()),
               updated_at = NOW()
           WHERE expediente_id = $1
             AND tipo_documento = ANY($3::text[])
             AND archivo_url IS NOT NULL`,
          [expId, verifLabel, REQUISITOS_ETAPA1_OFICIALES.map(r => r.tipo)]
        );
      }

      if (actUpper === 'OBSERVAR') {
        const cleanObs = String(observacion).trim();
        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'OBSERVADO',
               archivo_bloqueado = CASE WHEN codigo_fase = 'VERIFICAR_REQUISITOS' THEN FALSE ELSE archivo_bloqueado END,
               detalles_json = detalles_json || jsonb_build_object('observacion', $2::text, 'observado_por', $3::text, 'fecha_observacion', $4::text)
           WHERE id = $1`,
          [fase.id, cleanObs, actor.rol, new Date().toISOString()]
        );
        await client.query(
          `UPDATE proyecto_fases SET estado_fase = 'OBSERVADO', observaciones = $2 WHERE proyecto_id = $1 AND codigo_fase = $3`,
          [expId, cleanObs, codigoFase]
        ).catch(() => {});
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_general = 'OBSERVADO',
               datos_adicionales = datos_adicionales || jsonb_build_object('estado_expediente', 'OBSERVADO', 'comentarios_recientes', $2::text),
               updated_at = NOW()
           WHERE id = $1`,
          [expId, cleanObs]
        );
        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'OBSERVAR_FASE_EXPEDIENTE', 'historial_fases_expediente', $3, $4, $5)`,
          [actor.usuarioId, actor.rol, expId, auditSha256({ expId, codigoFase, cleanObs }), JSON.stringify({ codigo_fase: codigoFase, observacion: cleanObs })]
        );
        await client.query('COMMIT');
        return res.json({ ok: true, expediente_id: expId, codigo_fase: codigoFase, estado_fase: 'OBSERVADO', observacion: cleanObs });
      }

      // APROBAR -> Siguiente fase
      await client.query(
        `UPDATE historial_fases_expediente
         SET estado_fase = 'APROBADO',
             fecha_cierre = NOW(),
             archivo_bloqueado = CASE WHEN codigo_fase IN ('VERIFICAR_REQUISITOS', 'PRESENTACION_ANTEPROYECTO') THEN TRUE ELSE archivo_bloqueado END,
             fecha_bloqueo = CASE WHEN codigo_fase = 'PRESENTACION_ANTEPROYECTO' AND fecha_bloqueo IS NULL THEN NOW() ELSE fecha_bloqueo END
         WHERE id = $1`,
        [fase.id]
      );
      await client.query(
        `UPDATE proyecto_fases SET estado_fase = 'APROBADO', fecha_cierre = NOW() WHERE proyecto_id = $1 AND codigo_fase = $2`,
        [expId, codigoFase]
      ).catch(() => {});

      const nextRes = await client.query(
        `SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 AND orden > $2 ORDER BY orden ASC LIMIT 1`,
        [expId, fase.orden]
      );

      let nextCodigo = 'CONCLUIDO';
      let activo = false;
      const isFase1PendienteDecanato = codigoFase === 'VERIFICAR_REQUISITOS';
      if (isFase1PendienteDecanato) {
        // Según flujo oficial UNDC: tras aprobar requisitos y emitir Informe Técnico en UI,
        // el expediente pasa a Decanato (RD de Asesor) y luego vuelve a UI (Notificar RD)
        // antes de habilitar Etapa 2 (Presentación de Anteproyecto).
        nextCodigo = 'VERIFICAR_REQUISITOS';
        activo = true;
      } else if (nextRes.rows[0]) {
        const nf = nextRes.rows[0];
        nextCodigo = nf.codigo_fase;
        activo = true;
        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'EN_PROCESO',
               fecha_inicio = COALESCE(fecha_inicio, NOW()),
               fecha_limite = COALESCE(fecha_limite, NOW() + (COALESCE(plazo_dias_habiles, 15) || ' days')::interval)
           WHERE id = $1`,
          [nf.id]
        );
        await client.query(
          `UPDATE proyecto_fases SET estado_fase = 'EN_PROCESO', fecha_registro = COALESCE(fecha_registro, NOW()) WHERE proyecto_id = $1 AND codigo_fase = $2`,
          [expId, nf.codigo_fase]
        ).catch(() => {});
      }

      const nextEtapa = isFase1PendienteDecanato ? 1 : mapFaseToEtapa(nextCodigo);
      const nextEstadoGeneral = nextCodigo === 'CONCLUIDO' ? 'CONCLUIDO' : 'EN_TRAMITE';
      const nextTurnoRol =
        isFase1PendienteDecanato
          ? 'Decanato'
          : nextCodigo === 'CONCLUIDO'
          ? 'Concluido'
          : undefined;
      const nextTurnoDesc =
        isFase1PendienteDecanato
          ? 'Emitir y firmar Resolución Decanal de Designación de Asesor y remitirla a la Unidad de Investigación.'
          : nextCodigo === 'CONCLUIDO'
          ? 'Trámite concluido en Repositorio Institucional.'
          : undefined;
      const extraMetaApprove =
        isFase1PendienteDecanato
          ? {
              etapa_actual: 1,
              estado_expediente: nextEstadoGeneral,
              estado_std_etapa1: 'VERIFICADO_UI',
              subactividad_etapa1: 'INFORME_TECNICO_EMITIDO',
              turno_rol: 'Decanato',
              turno_descripcion: nextTurnoDesc
            }
          : {
              etapa_actual: nextEtapa,
              estado_expediente: nextEstadoGeneral,
              ...(nextTurnoRol ? { turno_rol: nextTurnoRol, turno_descripcion: nextTurnoDesc } : {})
            };
      await client.query(
        `UPDATE expedientes_titulacion
         SET etapa_actual = $2,
             estado_general = $3,
             activo = $4,
             estado_std_etapa1 = CASE WHEN $5 = 'VERIFICAR_REQUISITOS' THEN 'VERIFICADO_UI' ELSE estado_std_etapa1 END,
             turno_rol = COALESCE($7, turno_rol),
             turno_descripcion = COALESCE($8, turno_descripcion),
             datos_adicionales = datos_adicionales || $6::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, nextEtapa, nextEstadoGeneral, activo, codigoFase, JSON.stringify(extraMetaApprove), nextTurnoRol || null, nextTurnoDesc || null]
      );
      await client.query(
        `UPDATE proyectos SET estado_actual = $2, activo = $3, updated_at = NOW() WHERE id = $1`,
        [expId, nextCodigo, activo]
      ).catch(() => {});

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'APROBAR_FASE_EXPEDIENTE', 'historial_fases_expediente', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, expId, auditSha256({ expId, from: codigoFase, to: nextCodigo }), JSON.stringify({ fase_aprobada: codigoFase, siguiente_fase: nextCodigo })]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        expediente_id: expId,
        fase_aprobada: codigoFase,
        estado_actual: nextCodigo,
        siguiente_fase: nextRes.rows[0]?.codigo_fase || null
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/fases/:codigoFase/aprobar', verifyMutationAuthMiddleware, (req, res) =>
    handleFaseTransicion(req, res, 'APROBAR')
  );
  router.post('/expedientes/:id/fases/:codigoFase/observar', verifyMutationAuthMiddleware, (req, res) =>
    handleFaseTransicion(req, res, 'OBSERVAR')
  );
  router.post('/proyectos/:id/fases/:codigoFase/avanzar', verifyMutationAuthMiddleware, (req, res) =>
    handleFaseTransicion(req, res)
  );
  router.post('/proyectos/:id/fases/:codigoFase/confirmar-envio', verifyMutationAuthMiddleware, async (req, res, next) => {
    if (req.params.codigoFase === 'PRESENTACION_ANTEPROYECTO') {
      req.url = `/expedientes/${req.params.id}/anteproyecto/enviar`;
    }
    return next();
  });

  // -------------------------------------------------------------------------
  // 12. POST /expedientes/:id/fases/:codigoFase/documentos (y alias /proyectos/...)
  //     Candado estricto HTTP 409 Conflict si archivo_bloqueado = TRUE
  // -------------------------------------------------------------------------
  const handleUploadFaseDoc = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    const { id, codigoFase } = req.params;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const expRes = await client.query(
        'SELECT id, tesista_id, codigo_expediente, codigo_proyecto_institucional, estado_std_etapa1, estado_general, etapa_actual, datos_adicionales FROM expedientes_titulacion WHERE id = $1 OR codigo_proyecto_institucional = $1 LIMIT 1',
        [id]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }
      const expRowUpload = expRes.rows[0];
      const expId = expRowUpload.id;

      let faseRes = await client.query(
        'SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 AND codigo_fase = $2 LIMIT 1',
        [expId, codigoFase]
      );
      if (faseRes.rowCount === 0) {
        await upsertFasesInicialesParaProyecto(client, expId, codigoFase);
        faseRes = await client.query(
          'SELECT * FROM historial_fases_expediente WHERE expediente_id = $1 AND codigo_fase = $2 LIMIT 1',
          [expId, codigoFase]
        );
      }
      const fase = faseRes.rows[0];
      if (!fase) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: `Fase "${codigoFase}" no encontrada.` });
      }

      if (codigoFase === 'PRESENTACION_ANTEPROYECTO') {
        const expDataUpload = expRowUpload.datos_adicionales || {};
        const rdNotificada =
          Boolean(expDataUpload.resolucion_asesor_nro) &&
          (Boolean(expDataUpload.resolucion_asesor_data?.recepcionada_ui) ||
            expDataUpload.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
            Number(expRowUpload.etapa_actual || 1) >= 3);
        if (!rdNotificada && !['EN_PROCESO', 'OBSERVADO'].includes(String(fase.estado_fase || ''))) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error:
              'La Presentación de Anteproyecto se habilita únicamente cuando la Unidad de Investigación notifica la Resolución de Designación de Asesor.'
          });
        }
      }

      // REGLA FÍSICA DE INMUTABILIDAD — HTTP 409 Conflict + Auditoría OTI
      const lockedByStdEtapa1 =
        codigoFase === 'VERIFICAR_REQUISITOS' &&
        ['INGRESADO_STD', 'DERIVADO_A_UI', 'VERIFICADO_UI'].includes(String(expRowUpload.estado_std_etapa1 || '')) &&
        expRowUpload.estado_general !== 'OBSERVADO' &&
        fase.estado_fase !== 'OBSERVADO';

      if ((fase.archivo_bloqueado && fase.estado_fase !== 'OBSERVADO') || lockedByStdEtapa1) {
        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'INTENTO_MODIFICACION_ARCHIVO_BLOQUEADO', 'historial_fases_expediente', $3, $4, $5)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, codigoFase, ts: Date.now() }),
            JSON.stringify({ codigo_fase: codigoFase, motivo: lockedByStdEtapa1 ? `estado_std_etapa1=${expRowUpload.estado_std_etapa1}` : 'archivo_bloqueado = TRUE' })
          ]
        );
        await client.query('COMMIT');
        return res.status(409).json({
          ok: false,
          locked: true,
          error: `Regla de inmutabilidad: Los documentos de "${fase.nombre_fase}" ya fueron enviados oficialmente y se encuentran bloqueados. Solo pueden reemplazarse ante observación formal.`
        });
      }

      const contentType = String(req.headers['content-type'] || '').toLowerCase();
      let tipoDocumento = codigoFase === 'PRESENTACION_ANTEPROYECTO' ? 'ANTEPROYECTO' : 'REQUISITO_PDF';
      let nombreArchivo = '';
      let archivoUrl = '';
      let hashSha256 = '';
      let sizeBytes = 0;

      if (contentType.includes('multipart/form-data')) {
        const parsed = await parseMultipartFormData(req, MAX_UPLOAD_BYTES);
        tipoDocumento = parsed.fields.tipoDocumento || parsed.fields.tipo_documento || parsed.fields.categoria || tipoDocumento;
        if (!parsed.file || parsed.file.buffer.length === 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({ ok: false, error: 'Adjunte un PDF válido en el campo "file".' });
        }
        const saved = validateAndSavePdfBuffer({
          filename: parsed.file.originalName,
          buffer: parsed.file.buffer,
          mimeType: parsed.file.contentType || 'application/pdf',
          reqProtocol: req.protocol || 'http',
          reqHost: req.get('host') || `localhost:${port}`
        });
        if (!saved.ok || !saved.url) {
          await client.query('ROLLBACK');
          return res.status(saved.statusCode || 400).json({ ok: false, error: saved.error || 'Archivo PDF inválido.' });
        }
        nombreArchivo = parsed.file.originalName;
        hashSha256 = saved.hashSha256 || '';
        sizeBytes = saved.sizeBytes || parsed.file.buffer.length;
        archivoUrl = saved.url;
      } else {
        const b = req.body || {};
        tipoDocumento = b.tipoDocumento || b.tipo_documento || tipoDocumento;
        if (b.contentBase64 && b.filename) {
          const cleanB64 = String(b.contentBase64).includes('base64,') ? String(b.contentBase64).split('base64,')[1] : String(b.contentBase64);
          const buf = Buffer.from(cleanB64, 'base64');
          const saved = validateAndSavePdfBuffer({
            filename: String(b.filename),
            buffer: buf,
            mimeType: 'application/pdf',
            reqProtocol: req.protocol || 'http',
            reqHost: req.get('host') || `localhost:${port}`
          });
          if (!saved.ok || !saved.url) {
            await client.query('ROLLBACK');
            return res.status(saved.statusCode || 400).json({ ok: false, error: saved.error || 'Archivo PDF inválido.' });
          }
          nombreArchivo = String(b.filename);
          hashSha256 = saved.hashSha256 || '';
          sizeBytes = saved.sizeBytes || buf.length;
          archivoUrl = saved.url;
        } else if (b.archivo_url) {
          nombreArchivo = String(b.nombre_archivo || `${tipoDocumento}.pdf`);
          archivoUrl = String(b.archivo_url);
          hashSha256 = String(b.hash_sha256 || auditSha256({ archivoUrl }));
          sizeBytes = Number(b.tamano_bytes || 0);
        } else {
          await client.query('ROLLBACK');
          return res.status(400).json({ ok: false, error: 'Debe adjuntar un archivo PDF real o contentBase64 válido.' });
        }
      }

      const docExpId = `doc-${expId}-${tipoDocumento}`;
      await client.query(
        `INSERT INTO documentos_expediente (
           id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256, tamano_bytes, obligatorio, estado_verificacion, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'PRESENTADO', $8)
         ON CONFLICT (id) DO UPDATE SET
           nombre_archivo = EXCLUDED.nombre_archivo,
           archivo_url = EXCLUDED.archivo_url,
           hash_sha256 = EXCLUDED.hash_sha256,
           tamano_bytes = EXCLUDED.tamano_bytes,
           estado_verificacion = 'PRESENTADO',
           updated_at = NOW()`,
        [
          docExpId,
          expId,
          tipoDocumento,
          nombreArchivo,
          archivoUrl,
          hashSha256,
          sizeBytes,
          JSON.stringify({ id: docExpId, expediente_id: expId, tipo_documento: tipoDocumento, nombre_archivo: nombreArchivo, archivo_url: archivoUrl, hash_sha256: hashSha256, tamano_bytes: sizeBytes, estado_verificacion: 'PRESENTADO' })
        ]
      );

      if (codigoFase === 'PRESENTACION_ANTEPROYECTO') {
        const nowIso = new Date().toISOString();
        const turnoDescAsesor = 'Revisar el Anteproyecto PDF cargado por el tesista y otorgar Visto Bueno (V°B°).';
        const expInfoRes = await client.query(
          'SELECT asesor_id, codigo_expediente, codigo_proyecto_institucional, titulo_tesis FROM expedientes_titulacion WHERE id = $1 LIMIT 1',
          [expId]
        );
        const expInfo = expInfoRes.rows[0] || {};
        const codProy = expInfo.codigo_proyecto_institucional || expInfo.codigo_expediente || expId;

        await client.query(
          `UPDATE expedientes_titulacion
           SET turno_rol = 'Asesor / Coasesor',
               turno_descripcion = $2,
               datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || jsonb_build_object(
                 'proyecto_url', $3::text,
                 'proyecto_nombre', $4::text,
                 'proyecto_hash_sha256', $5::text,
                 'proyecto_fecha_subida', $6::text,
                 'subactividad_etapa2', 'REVISION_VBO_ASESOR',
                 'turno_rol', 'Asesor / Coasesor',
                 'turno_descripcion', $2::text
               ),
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDescAsesor, archivoUrl, nombreArchivo, hashSha256, nowIso]
        );

        const notifId = `std-ant-${expId}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codProy,
          origen_rol: 'Tesista',
          origenRol: 'Tesista',
          origen_nombre: actor.email || 'Tesista UNDC',
          destino_rol: 'Asesor / Coasesor',
          destinoRol: 'Asesor / Coasesor',
          destinatario_usuario_id: expInfo.asesor_id || undefined,
          tipo_documento: 'PROYECTO',
          canal: 'STD',
          asunto: `Anteproyecto cargado para V°B° (${codProy})`,
          mensaje: `El tesista cargó el Anteproyecto PDF ("${nombreArchivo}"). Por favor, revíselo en su bandeja Por Revisar y otorgue el Visto Bueno (V°B°).`,
          documento_url: archivoUrl,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Asesor / Coasesor', $6, FALSE, $7::jsonb)`,
          [notifId, expId, codProy, notifObj.asunto, notifObj.mensaje, expInfo.asesor_id || null, JSON.stringify(notifObj)]
        );
      } else if (codigoFase === 'INFORMES_PARCIALES') {
        const nowIso = new Date().toISOString();
        const expInfoRes = await client.query(
          'SELECT asesor_id, codigo_expediente, codigo_proyecto_institucional FROM expedientes_titulacion WHERE id = $1 LIMIT 1',
          [expId]
        );
        const expInfo = expInfoRes.rows[0] || {};
        const codProy = expInfo.codigo_proyecto_institucional || expInfo.codigo_expediente || expId;

        const infsRes = await client.query(
          `SELECT id, numero_entrega, estado_asesor, datos_adicionales
           FROM informes_parciales
           WHERE expediente_id = $1
           ORDER BY numero_entrega ASC`,
          [expId]
        );
        const targetInf =
          infsRes.rows.find((r: any) => String(r.estado_asesor || 'PENDIENTE').toUpperCase() !== 'APROBADO') ||
          infsRes.rows[0];
        const numEntrega = Number(targetInf?.numero_entrega || 1);
        const infId = targetInf?.id || `inf-${expId}-${numEntrega}`;
        const avancePct = numEntrega === 1 ? 35 : numEntrega === 2 ? 70 : 100;
        const infPatch = {
          ...(targetInf?.datos_adicionales || {}),
          id: infId,
          expediente_id: expId,
          numero_informe: numEntrega,
          plazo_dias: numEntrega * 90,
          archivo_url: archivoUrl,
          nombre_archivo: nombreArchivo,
          fecha_entrega: nowIso.slice(0, 10),
          avance_porcentaje: avancePct,
          estado_envio: 'ENVIADO',
          conformidad_asesor: 'PENDIENTE'
        };

        await client.query(
          `INSERT INTO informes_parciales (id, expediente_id, numero_entrega, fecha_programada, estado_asesor, aprobado_unidad_inv, datos_adicionales)
           VALUES ($1, $2, $3::int, NOW() + ($3::int * interval '90 days'), 'PENDIENTE', FALSE, $4::jsonb)
           ON CONFLICT (id) DO UPDATE SET
             estado_asesor = 'PENDIENTE',
             datos_adicionales = COALESCE(informes_parciales.datos_adicionales, '{}'::jsonb) || $4::jsonb`,
          [infId, expId, numEntrega, JSON.stringify(infPatch)]
        );

        const turnoDescPar = `Revisar y dar conformidad al Informe Parcial N° ${numEntrega} (${numEntrega * 90} días) cargado por el tesista.`;
        await client.query(
          `UPDATE expedientes_titulacion
           SET turno_rol = 'Asesor / Coasesor',
               turno_descripcion = $2,
               datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || jsonb_build_object(
                 'turno_rol', 'Asesor / Coasesor',
                 'turno_descripcion', $2::text
               ),
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDescPar]
        );

        const notifId = `std-par-${expId}-${numEntrega}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codProy,
          origen_rol: 'Tesista',
          origenRol: 'Tesista',
          origen_nombre: actor.email || 'Tesista UNDC',
          destino_rol: 'Asesor / Coasesor',
          destinoRol: 'Asesor / Coasesor',
          destinatario_usuario_id: expInfo.asesor_id || undefined,
          tipo_documento: 'INFORME_PARCIAL',
          canal: 'STD',
          asunto: `Informe Parcial N° ${numEntrega} cargado para conformidad (${codProy})`,
          mensaje: `El tesista registró el Informe Parcial N° ${numEntrega} ("${nombreArchivo}"). Por favor, revíselo en Por Revisar y otorgue su conformidad.`,
          documento_url: archivoUrl,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Asesor / Coasesor', $6, FALSE, $7::jsonb)`,
          [notifId, expId, codProy, notifObj.asunto, notifObj.mensaje, expInfo.asesor_id || null, JSON.stringify(notifObj)]
        );
      } else if (codigoFase === 'INFORME_FINAL') {
        const nowIso = new Date().toISOString();
        const expInfoRes = await client.query(
          'SELECT asesor_id, codigo_expediente, codigo_proyecto_institucional FROM expedientes_titulacion WHERE id = $1 LIMIT 1',
          [expId]
        );
        const expInfo = expInfoRes.rows[0] || {};
        const codProy = expInfo.codigo_proyecto_institucional || expInfo.codigo_expediente || expId;
        const turnoDescFin = 'Revisar el Informe Final de Tesis cargado por el tesista y otorgar Visto Bueno (V°B°).';

        await client.query(
          `UPDATE expedientes_titulacion
           SET turno_rol = 'Asesor / Coasesor',
               turno_descripcion = $2,
               datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || jsonb_build_object(
                 'informe_final_url', $3::text,
                 'informe_final_nombre', $4::text,
                 'informe_final_hash_sha256', $5::text,
                 'turno_rol', 'Asesor / Coasesor',
                 'turno_descripcion', $2::text
               ),
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDescFin, archivoUrl, nombreArchivo, hashSha256]
        );

        const notifId = `std-fin-${expId}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codProy,
          origen_rol: 'Tesista',
          origenRol: 'Tesista',
          origen_nombre: actor.email || 'Tesista UNDC',
          destino_rol: 'Asesor / Coasesor',
          destinoRol: 'Asesor / Coasesor',
          destinatario_usuario_id: expInfo.asesor_id || undefined,
          tipo_documento: 'INFORME_FINAL',
          canal: 'STD',
          asunto: `Informe Final de Tesis cargado para V°B° (${codProy})`,
          mensaje: `El tesista cargó el Informe Final de Tesis ("${nombreArchivo}"). Por favor, revíselo en Por Revisar y otorgue su Visto Bueno (V°B°).`,
          documento_url: archivoUrl,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Asesor / Coasesor', $6, FALSE, $7::jsonb)`,
          [notifId, expId, codProy, notifObj.asunto, notifObj.mensaje, expInfo.asesor_id || null, JSON.stringify(notifObj)]
        );
      }

      await client.query('COMMIT');
      return res.json({
        ok: true,
        documento: {
          id: docExpId,
          expediente_id: expId,
          tipo_documento: tipoDocumento,
          nombre_archivo: nombreArchivo,
          archivo_url: archivoUrl,
          hash_sha256: hashSha256,
          tamano_bytes: sizeBytes
        }
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/fases/:codigoFase/documentos', verifyMutationAuthMiddleware, handleUploadFaseDoc);
  router.post('/proyectos/:id/fases/:codigoFase/documentos', verifyMutationAuthMiddleware, handleUploadFaseDoc);

  // -------------------------------------------------------------------------
  // 13. POST /expedientes/:id/asignar-asesor — Asignación de Asesor por UI
  //     (Valida disponibilidad real y tope máximo de 3 tesistas activos)
  // -------------------------------------------------------------------------
  const handleAsignarAsesorUI = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    const { id } = req.params;
    const { asesor_id } = req.body || {};

    if (!matchesRolLocal(['Unidad de Investigación'], actor?.rol)) {
      return res.status(403).json({
        ok: false,
        rolEsperado: 'Unidad de Investigación',
        error: 'Solo la Unidad de Investigación puede asignar o confirmar el Docente Asesor.'
      });
    }

    const cleanAsesorId = String(asesor_id || '').trim();
    if (!cleanAsesorId) {
      return res.status(400).json({ ok: false, error: 'Debe seleccionar un docente asesor.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const expRes = await client.query(
        `SELECT e.id, e.codigo_expediente, e.codigo_proyecto_institucional, e.codigo_tramite_std_externo,
                e.titulo_tesis, e.escuela_profesional, e.asesor_id, e.datos_adicionales,
                u.nombres_apellidos AS tesista_nombre
         FROM expedientes_titulacion e
         LEFT JOIN usuarios u ON u.id = e.tesista_id
         WHERE e.id = $1 OR e.codigo_proyecto_institucional = $1 OR e.codigo_expediente = $1
         LIMIT 1`,
        [id]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }
      const expRow = expRes.rows[0];
      const expId = expRow.id;
      const prevAsesorId = String(expRow.asesor_id || expRow.datos_adicionales?.asesor_id || '').trim();

      const docentes = await buildEnrichedDocentesCatalog(client);
      const doc = docentes.find(
        (d: any) => String(d.id) === cleanAsesorId || String(d.usuario_id || '') === cleanAsesorId
      );
      if (!doc) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'El docente seleccionado no existe en el padrón UNDC.' });
      }

      const tope = Math.min(Number(doc.tope_asesorias || 3), 3);
      const cargaActual = Number(doc.asesorias_activas ?? doc.carga_asesorias ?? 0);
      const yaEsAsesorDeEsteExp =
        prevAsesorId === String(doc.id) || (doc.usuario_id && prevAsesorId === String(doc.usuario_id));

      if (doc.disponible === false && !yaEsAsesorDeEsteExp) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `El docente ${doc.nombre} no se encuentra disponible en el periodo vigente.`
        });
      }

      if (!yaEsAsesorDeEsteExp && cargaActual >= tope) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `El docente ${doc.nombre} ya alcanzó el tope máximo de ${tope}/${tope} tesistas activos. Seleccione otro asesor libre.`
        });
      }

      const resolvedAsesorId = String(doc.usuario_id || doc.id);
      const ahora = new Date().toISOString();
      const ahoraDate = new Date();
      const mesesEs = [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
      ];
      const fechaLarga = `${String(ahoraDate.getDate()).padStart(2, '0')} de ${mesesEs[ahoraDate.getMonth()]} del ${ahoraDate.getFullYear()}`;
      const corrNum = String(Math.floor(1 + Math.random() * 899)).padStart(3, '0');
      const numeroInformeOficial = `INFORME TÉCNICO N° ${corrNum}-${ahoraDate.getFullYear()}-UNDC/VRA/DFI/UIFI`;

      // Obtener nombres oficiales de Decano y Director(a) UI
      const rolesUsersRes = await client.query(
        `SELECT rol, nombres_apellidos FROM usuarios WHERE rol IN ('Decanato', 'Unidad de Investigación')`
      );
      const decanoNombre =
        rolesUsersRes.rows.find((u: any) => u.rol === 'Decanato')?.nombres_apellidos ||
        'Dr. Fernando Morales Bustamante';
      const directorUiNombre =
        rolesUsersRes.rows.find((u: any) => u.rol === 'Unidad de Investigación')?.nombres_apellidos ||
        'Dra. Elizabeth Ramos Huamán';

      const expData = expRow.datos_adicionales || {};
      const codigoGedipi = expRow.codigo_proyecto_institucional || expRow.codigo_expediente || expId;
      const expedienteAdmin = expRow.codigo_tramite_std_externo || expData.codigo_tramite_std_externo || codigoGedipi;
      const tesistaNombre = expRow.tesista_nombre || expData.tesista_nombre || 'Bachiller UNDC';
      const programaEstudios = expRow.escuela_profesional || expData.escuela_profesional || 'Ingeniería de Sistemas';
      const tituloProyecto = expRow.titulo_tesis || expData.titulo || 'Proyecto de Investigación UNDC';
      const coasesorNombre = String(expData.coasesor_nombre || '').trim();
      const cargaNueva = yaEsAsesorDeEsteExp ? cargaActual : cargaActual + 1;

      // Generar PDF oficial de 4 páginas (Informe Técnico de Asignación de Asesor para Decanato)
      let informePdfUrl = `/api/plantillas/informe-tecnico-asesor?expedienteId=${encodeURIComponent(expId)}`;
      try {
        const pdfBuf = generarPdfInformeTecnicoAsesorBuffer({
          numeroInforme: numeroInformeOficial,
          decanoNombre,
          directorUiNombre,
          expedienteAdmin,
          fechaFutStr: fechaLarga,
          fechaInformeStr: fechaLarga,
          codigoGedipi,
          tesistaNombre,
          programaEstudios,
          tituloProyecto,
          asesorNombre: doc.nombre,
          coasesorNombre: coasesorNombre || undefined,
          cargaAsesor: cargaNueva,
          constanciaDuplicidadNro: `${corrNum}-${ahoraDate.getFullYear()}`
        });
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }
        const safeCode = String(codigoGedipi).replace(/[^a-zA-Z0-9_-]/g, '_');
        const fname = `${Date.now()}_Informe_Tecnico_${corrNum}_${safeCode}.pdf`;
        fs.writeFileSync(path.join(uploadsDir, fname), pdfBuf);
        informePdfUrl = `/api/files/${fname}`;
      } catch {
        // Usar endpoint dinámico como respaldo
      }

      const prevAsesorNombreNorm = String(expData.asesor_nombre || '').trim().toLowerCase();
      const asesorCambioOEsNuevo =
        !prevAsesorId ||
        (!yaEsAsesorDeEsteExp && prevAsesorNombreNorm !== String(doc.nombre || '').trim().toLowerCase());

      // Regenerar Formato N° 1 oficial ahora con el asesor autorizado por UI
      let nuevoFormatoF1Url = String(expRow.formato_f1_url || expData.formato_f1_url || '');
      let nuevoFormatoF1Nombre = String(expData.formato_f1_nombre || `Formato_N01_${codigoGedipi}.pdf`);
      try {
        const f01Res = await client.query(
          `SELECT u.nombres_apellidos AS u_nombre, u.email AS u_email, u.codigo_dni AS u_dni, u.datos_adicionales AS u_extra,
                  p.resumen AS p_resumen, p.objetivo_general AS p_obj_gen, p.objetivos_especificos AS p_obj_esp,
                  ar.codigo AS ar_cod, ar.nombre AS ar_nom, li.codigo AS li_cod, li.nombre AS li_nom,
                  tp.nombre AS tp_nom, ep.facultad AS ep_fac, ep.nombre AS ep_nom
           FROM expedientes_titulacion e
           LEFT JOIN usuarios u ON u.id = e.tesista_id
           LEFT JOIN proyectos p ON p.expediente_id = e.id
           LEFT JOIN areas_investigacion ar ON ar.id = p.area_id
           LEFT JOIN lineas_investigacion li ON li.id = p.linea_id
           LEFT JOIN tipos_proyecto tp ON tp.id = p.tipo_proyecto_id
           LEFT JOIN escuelas_profesionales ep ON ep.id = p.escuela_profesional_id
           WHERE e.id = $1 LIMIT 1`,
          [expId]
        );
        const f01Row = f01Res.rows[0] || {};
        const uExtra = f01Row.u_extra || {};
        const a1 = expData.formato_a1_data || {};
        const savedF01 = saveFormato01PdfToUploads(uploadsDir, `Formato_N01_${codigoGedipi}`, {
          codigoAlumno: uExtra.codigo_universitario || a1.tesista_codigo || f01Row.u_dni || '',
          apellidosNombres: f01Row.u_nombre || tesistaNombre,
          emailAlumno: f01Row.u_email || uExtra.email || '',
          coautorCodigo: expData.coautor_codigo || undefined,
          coautorNombre: expData.coautor_nombre || undefined,
          coautorEmail: expData.coautor_email || undefined,
          modalidad: f01Row.tp_nom || expData.modalidad_titulacion || expData.tipo_proyecto_nombre || expRow.modalidad || 'Tesis',
          universidad: 'UNIVERSIDAD NACIONAL DE CAÑETE',
          facultad: f01Row.ep_fac || expData.facultad || 'FACULTAD DE INGENIERIA',
          escuelaProfesional: f01Row.ep_nom || programaEstudios,
          asesor: doc.nombre,
          tituloProyecto,
          codigoProyecto: codigoGedipi,
          resumen: f01Row.p_resumen || expData.resumen || a1.resumen_proyecto || '',
          objetivoGeneral: f01Row.p_obj_gen || expData.objetivo_general || expData.objetivos || a1.objetivo_general || '',
          objetivosEspecificos: f01Row.p_obj_esp || expData.objetivos_especificos || a1.objetivos_especificos || '',
          areaInvestigacion:
            f01Row.ar_cod && f01Row.ar_nom
              ? `${f01Row.ar_cod} - ${f01Row.ar_nom}`
              : (expData.area_investigacion_nombre || expData.area_investigacion || ''),
          lineaInvestigacion:
            f01Row.li_cod && f01Row.li_nom
              ? `${f01Row.li_cod} - ${f01Row.li_nom}`
              : (expRow.linea_investigacion || expData.linea_investigacion || '')
        });
        const hostHeader = req.get('host') || `localhost:${port}`;
        const protocol = req.protocol || 'http';
        nuevoFormatoF1Url = `${protocol}://${hostHeader}/api/files/${encodeURIComponent(savedF01.filename)}`;
        nuevoFormatoF1Nombre = savedF01.filename;
      } catch {
        // Mantener URL previa si falla regeneración en disco
      }

      const extraPatch = {
        asesor_id: resolvedAsesorId,
        asesor_catalogo_id: doc.id,
        asesor_nombre: doc.nombre,
        asesor_orcid: doc.orcid || undefined,
        asesor_especialidad: doc.especialidad || undefined,
        asesor_asignado_ui: true,
        asesor_autorizado_ui: true,
        estado_asesor: 'AUTORIZADO_UI',
        asesor_asignado_en: ahora,
        asesor_asignado_por: actor.email || actor.usuarioId || 'Unidad de Investigación',
        formato_f1_url: nuevoFormatoF1Url,
        formato_f1_nombre: nuevoFormatoF1Nombre,
        formato01_regenerado_con_asesor_url: nuevoFormatoF1Url,
        formato01_firma_asesor_pendiente: asesorCambioOEsNuevo,
        subactividad_etapa1: 'INFORME_TECNICO_EMITIDO',
        informe_tecnico_pdf_url: informePdfUrl,
        informe_tecnico_data: {
          numero_informe: numeroInformeOficial,
          fecha_emision: ahora.slice(0, 10),
          expediente_id: expId,
          pronunciamiento: 'PROCEDENTE',
          analisis_viabilidad: `Requisitos completos y docente ${doc.nombre} disponible (${cargaNueva}/${tope} tesistas activos).`,
          verificacion_renacyt: Boolean(doc.es_renacyt),
          linea_pertinencia: true,
          resolucion_propuesta: `Emitir Resolución Decanal de designación de asesor a favor de ${doc.nombre}.`,
          firma_directora: directorUiNombre,
          archivo_pdf_url: informePdfUrl
        }
      };

      await client.query(
        `UPDATE expedientes_titulacion
         SET asesor_id = $2,
             formato_f1_url = COALESCE(NULLIF($4, ''), formato_f1_url),
             datos_adicionales = datos_adicionales || $3::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, resolvedAsesorId, JSON.stringify(extraPatch), nuevoFormatoF1Url]
      );

      // Si UI asignó un asesor nuevo o cambió al propuesto, notificar al docente para que firme el Formato N° 1
      if (asesorCambioOEsNuevo) {
        const notifId = `not-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const notifPayload = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codigoGedipi,
          origen_rol: 'Unidad de Investigación',
          origen_nombre: actor.email || directorUiNombre,
          destino_rol: 'Asesor / Coasesor',
          destinatario_usuario_id: resolvedAsesorId,
          asunto: `Solicitud de firma de Formato N° 1 — Proyecto ${codigoGedipi}`,
          mensaje: `La Unidad de Investigación lo ha designado como Docente Asesor del proyecto "${tituloProyecto}" (Tesista: ${tesistaNombre}). Ingrese a su portal para descargar y subir el Formato N° 1 firmado.`,
          tipo_documento: 'NOTIFICACION',
          canal: 'STD',
          fecha_hora: ahora,
          leido: false,
          url_documento: nuevoFormatoF1Url
        };
        await client.query('SAVEPOINT sp_notif_firma_asesor');
        try {
          await client.query(
            `INSERT INTO tramites_std_notificaciones (
               id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol,
               destinatario_rol, destinatario_usuario_id, estado_entrega, tipo_evento, leido, fecha_hora, datos_adicionales
             ) VALUES ($1, $2, $3, $4, $5, 'Unidad de Investigación', 'Asesor / Coasesor', $6, 'ENVIADO', 'FIRMA_FORMATO_01_ASESOR', FALSE, NOW(), $7::jsonb)`,
            [
              notifId,
              expId,
              codigoGedipi,
              notifPayload.asunto,
              notifPayload.mensaje,
              resolvedAsesorId,
              JSON.stringify(notifPayload)
            ]
          );
          await client.query('RELEASE SAVEPOINT sp_notif_firma_asesor');
        } catch {
          await client.query('ROLLBACK TO SAVEPOINT sp_notif_firma_asesor');
        }
      }

      // Sincronizar tabla relacional proyecto_asesores usando SAVEPOINT para nunca abortar la transacción principal
      await client.query('SAVEPOINT sp_sync_proyecto_asesores');
      try {
        await client.query(
          `DELETE FROM proyecto_asesores WHERE proyecto_id = $1 AND tipo_asesor = 'ASESOR'`,
          [expId]
        );
        await client.query(
          `INSERT INTO proyecto_asesores (id, proyecto_id, docente_id, tipo_asesor, nombre_completo, orcid)
           VALUES ($1, $2, $3, 'ASESOR', $4, $5)
           ON CONFLICT (id) DO UPDATE SET
             docente_id = EXCLUDED.docente_id,
             nombre_completo = EXCLUDED.nombre_completo,
             orcid = EXCLUDED.orcid`,
          [`pa-asesor-${expId}`, expId, doc.id, doc.nombre, doc.orcid || null]
        );
        await client.query('RELEASE SAVEPOINT sp_sync_proyecto_asesores');
      } catch {
        await client.query('ROLLBACK TO SAVEPOINT sp_sync_proyecto_asesores');
      }

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'ASIGNAR_ASESOR_UI', 'expedientes_titulacion', $3, $4, $5)`,
        [
          actor.usuarioId,
          actor.rol,
          expId,
          auditSha256({ expId, asesorId: resolvedAsesorId, ts: ahora }),
          JSON.stringify({
            asesor_id: resolvedAsesorId,
            asesor_catalogo_id: doc.id,
            asesor_nombre: doc.nombre,
            carga_previa: cargaActual,
            tope_asesorias: tope
          })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        expediente_id: expId,
        asesor: {
          id: resolvedAsesorId,
          catalogo_id: doc.id,
          nombre: doc.nombre,
          especialidad: doc.especialidad || '',
          orcid: doc.orcid || '',
          asesorias_activas: yaEsAsesorDeEsteExp ? cargaActual : cargaActual + 1,
          tope_asesorias: tope
        },
        formato_f1_url: nuevoFormatoF1Url,
        formato01_firma_asesor_pendiente: asesorCambioOEsNuevo
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/asignar-asesor', verifyMutationAuthMiddleware, handleAsignarAsesorUI);
  router.post('/proyectos/:id/asignar-asesor', verifyMutationAuthMiddleware, handleAsignarAsesorUI);

  // =========================================================================
  // SUBIDA DE FORMATO N° 1 FIRMADO POR ASESOR (Vía A: Asesor / Vía B: UI)
  // =========================================================================
  const handleSubirFormato01FirmadoAsesor = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    const isUi = matchesRolLocal(['Unidad de Investigación', 'SISTEMA'], actor.rol);
    const isAsesorRol = matchesRolLocal(['Asesor / Coasesor'], actor.rol);
    if (!isUi && !isAsesorRol) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación o el Asesor designado pueden subir el Formato N° 1 firmado por el asesor.'
      });
    }

    const { id } = req.params;
    const client = await pool.connect();
    try {
      const parsed = await parseMultipartFormData(req, MAX_UPLOAD_BYTES);
      const uploaded = parsed.file;
      if (!uploaded || uploaded.buffer.length === 0) {
        return res.status(400).json({ ok: false, error: 'Adjunte el archivo PDF del Formato N° 1 firmado.' });
      }

      await client.query('BEGIN');
      const expRes = await client.query(
        `SELECT id, codigo_expediente, codigo_proyecto_institucional, titulo_tesis, asesor_id, formato_f1_url, datos_adicionales
         FROM expedientes_titulacion
         WHERE id = $1 OR proyecto_id = $1 OR codigo_proyecto_institucional = $1 OR codigo_expediente = $1
         LIMIT 1`,
        [id]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }

      const expRow = expRes.rows[0];
      const expId = expRow.id;
      const expData = expRow.datos_adicionales || {};

      if (isAsesorRol && !isUi) {
        const expAsesorId = String(expRow.asesor_id || expData.asesor_id || '').trim();
        const actorId = String(actor.usuarioId || '').trim();
        const autorizado = Boolean(expData.asesor_autorizado_ui || expData.asesor_asignado_ui || expData.resolucion_asesor_nro);
        if (!autorizado || (expAsesorId && actorId && expAsesorId !== actorId)) {
          await client.query('ROLLBACK');
          return res.status(403).json({
            ok: false,
            error: 'Solo el docente asesor autorizado por la Unidad de Investigación puede subir este Formato N° 1.'
          });
        }
      }

      const saved = validateAndSavePdfBuffer({
        filename: uploaded.originalName || 'Formato_N01_Firmado_Asesor.pdf',
        buffer: uploaded.buffer,
        mimeType: uploaded.contentType || 'application/pdf',
        reqProtocol: req.protocol || 'http',
        reqHost: req.get('host') || `localhost:${port}`
      });
      if (!saved.ok || !saved.url) {
        await client.query('ROLLBACK');
        return res.status(saved.statusCode || 400).json({ ok: false, error: saved.error || 'Archivo PDF inválido.' });
      }
      const fileUrl = saved.url;
      const nombreArchivoFinal = uploaded.originalName || saved.safeFilename || 'Formato_N01_Firmado_Asesor.pdf';
      const hashFinal = saved.hashSha256 || '';
      const sizeBytesFinal = saved.sizeBytes || uploaded.buffer.length;
      const ahora = new Date().toISOString();

      // Preservar el PDF previo subido por el tesista antes de actualizar
      const docPrevRes = await client.query(
        `SELECT id, archivo_url, nombre_archivo FROM documentos_expediente WHERE expediente_id = $1 AND tipo_documento = 'FORMATO_01_FIRMADO' LIMIT 1`,
        [expId]
      );
      const docPrev = docPrevRes.rows[0];
      const previoTesistaUrl = expData.formato01_tesista_previo_url || docPrev?.archivo_url || expRow.formato_f1_url || '';

      const docId = docPrev?.id || `doc-${expId}-FORMATO_01_FIRMADO`;
      const docPayload = {
        id: docId,
        expediente_id: expId,
        tipo_documento: 'FORMATO_01_FIRMADO',
        titulo_requisito: '2. Formato 01 firmado por Tesista y Asesor',
        nombre_archivo: nombreArchivoFinal,
        archivo_url: fileUrl,
        hash_sha256: hashFinal,
        tamano_bytes: sizeBytesFinal,
        obligatorio: true,
        estado_verificacion: 'VERIFICADO',
        fecha_carga: ahora,
        actualizado_por: actor.rol,
        formato01_tesista_previo_url: previoTesistaUrl || undefined
      };

      await client.query(
        `INSERT INTO documentos_expediente (
           id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256, tamano_bytes,
           obligatorio, estado_verificacion, updated_at, datos_adicionales
         ) VALUES ($1, $2, 'FORMATO_01_FIRMADO', $3, $4, $5, $6, TRUE, 'VERIFICADO', NOW(), $7::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           nombre_archivo = EXCLUDED.nombre_archivo,
           archivo_url = EXCLUDED.archivo_url,
           hash_sha256 = EXCLUDED.hash_sha256,
           tamano_bytes = EXCLUDED.tamano_bytes,
           estado_verificacion = 'VERIFICADO',
           updated_at = NOW(),
           datos_adicionales = documentos_expediente.datos_adicionales || EXCLUDED.datos_adicionales`,
        [docId, expId, nombreArchivoFinal, fileUrl, hashFinal, sizeBytesFinal, JSON.stringify(docPayload)]
      );

      const patchExp = {
        formato_f1_url: fileUrl,
        formato_f1_nombre: nombreArchivoFinal,
        formato01_firmado_asesor_url: fileUrl,
        formato01_firmado_asesor_en: ahora,
        formato01_firmado_asesor_por: actor.email || actor.rol,
        formato01_tesista_previo_url: previoTesistaUrl || undefined,
        formato01_firma_asesor_pendiente: false
      };

      await client.query(
        `UPDATE expedientes_titulacion
         SET formato_f1_url = $2,
             datos_adicionales = datos_adicionales || $3::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, fileUrl, JSON.stringify(patchExp)]
      );

      if (isAsesorRol) {
        const codigoGedipi = expRow.codigo_proyecto_institucional || expRow.codigo_expediente || expId;
        const notifId = `not-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        const notifPayload = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codigoGedipi,
          origen_rol: 'Asesor / Coasesor',
          origen_nombre: actor.email || expData.asesor_nombre || 'Asesor UNDC',
          destino_rol: 'Unidad de Investigación',
          asunto: `Formato N° 1 firmado por Asesor — Proyecto ${codigoGedipi}`,
          mensaje: `El docente asesor (${expData.asesor_nombre || actor.email}) subió el Formato N° 1 firmado para el proyecto "${expRow.titulo_tesis || ''}".`,
          tipo_documento: 'NOTIFICACION',
          canal: 'STD',
          fecha_hora: ahora,
          leido: false,
          url_documento: fileUrl
        };
        await client.query('SAVEPOINT sp_notif_ui_f01');
        try {
          await client.query(
            `INSERT INTO tramites_std_notificaciones (
               id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol,
               destinatario_rol, estado_entrega, tipo_evento, leido, fecha_hora, datos_adicionales
             ) VALUES ($1, $2, $3, $4, $5, 'Asesor / Coasesor', 'Unidad de Investigación', 'ENVIADO', 'FORMATO_01_FIRMADO_ASESOR', FALSE, NOW(), $6::jsonb)`,
            [notifId, expId, codigoGedipi, notifPayload.asunto, notifPayload.mensaje, JSON.stringify(notifPayload)]
          );
          await client.query('RELEASE SAVEPOINT sp_notif_ui_f01');
        } catch {
          await client.query('ROLLBACK TO SAVEPOINT sp_notif_ui_f01');
        }
      }

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'SUBIR_FORMATO_01_FIRMADO_ASESOR', 'documentos_expediente', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, expId, hashFinal, JSON.stringify({ fileUrl, nombre: nombreArchivoFinal })]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        expediente_id: expId,
        archivo_url: fileUrl,
        nombre_archivo: nombreArchivoFinal,
        hash_sha256: hashFinal,
        formato01_firma_asesor_pendiente: false
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(400).json({ ok: false, error: err?.message || 'No se pudo subir el Formato N° 1 firmado.' });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/formato-01/subir-firmado-asesor', verifyMutationAuthMiddleware, handleSubirFormato01FirmadoAsesor);
  router.post('/proyectos/:id/formato-01/subir-firmado-asesor', verifyMutationAuthMiddleware, handleSubirFormato01FirmadoAsesor);

  // =========================================================================
  // SUBIDA DE DOCUMENTOS FIRMADOS DE UNIDAD DE INVESTIGACIÓN
  // (Informe Técnico de Designación de Asesor / Constancia de No Duplicidad)
  // =========================================================================
  const handleSubirDocumentoUi = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolLocal(['Unidad de Investigación', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación puede subir el Informe Técnico o la Constancia de No Duplicidad.'
      });
    }

    const { id } = req.params;
    const client = await pool.connect();
    try {
      const parsed = await parseMultipartFormData(req, MAX_UPLOAD_BYTES);
      const uploaded = parsed.file;
      const tipoRaw = String(parsed.fields.tipoDocumento || parsed.fields.tipo_documento || '').trim().toUpperCase();
      if (!uploaded || uploaded.buffer.length === 0) {
        return res.status(400).json({ ok: false, error: 'Adjunte un archivo PDF válido.' });
      }
      if (
        tipoRaw !== 'INFORME_TECNICO_ASESOR' &&
        tipoRaw !== 'CONSTANCIA_NO_DUPLICIDAD' &&
        tipoRaw !== 'INFORME_SUSTENTACION'
      ) {
        return res.status(400).json({
          ok: false,
          error: 'tipoDocumento debe ser INFORME_TECNICO_ASESOR, CONSTANCIA_NO_DUPLICIDAD o INFORME_SUSTENTACION.'
        });
      }

      await client.query('BEGIN');
      const expRes = await client.query(
        `SELECT id, codigo_expediente, codigo_proyecto_institucional, datos_adicionales
         FROM expedientes_titulacion
         WHERE id = $1 OR proyecto_id = $1 OR codigo_proyecto_institucional = $1 OR codigo_expediente = $1
         LIMIT 1`,
        [id]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }

      const expRow = expRes.rows[0];
      const expId = expRow.id;
      const expData = expRow.datos_adicionales || {};

      const saved = validateAndSavePdfBuffer({
        filename: uploaded.originalName || `${tipoRaw}.pdf`,
        buffer: uploaded.buffer,
        mimeType: uploaded.contentType || 'application/pdf',
        reqProtocol: req.protocol || 'http',
        reqHost: req.get('host') || `localhost:${port}`
      });
      if (!saved.ok || !saved.url) {
        await client.query('ROLLBACK');
        return res.status(saved.statusCode || 400).json({ ok: false, error: saved.error || 'Archivo PDF inválido.' });
      }

      const fileUrl = saved.url;
      const nombreArchivo = uploaded.originalName || saved.safeFilename || `${tipoRaw}.pdf`;
      const hashFinal = saved.hashSha256 || '';
      const sizeBytesFinal = saved.sizeBytes || uploaded.buffer.length;
      const ahora = new Date().toISOString();

      const docId = `doc-${expId}-${tipoRaw}`;
      const tituloReq =
        tipoRaw === 'INFORME_TECNICO_ASESOR'
          ? 'Informe Técnico de Designación de Asesor (UI)'
          : tipoRaw === 'INFORME_SUSTENTACION'
          ? 'Informe de Conformidad y Programación de Sustentación (UI)'
          : 'Constancia de Verificación de No Duplicidad (UI)';

      const docPayload = {
        id: docId,
        expediente_id: expId,
        tipo_documento: tipoRaw,
        titulo_requisito: tituloReq,
        nombre_archivo: nombreArchivo,
        archivo_url: fileUrl,
        hash_sha256: hashFinal,
        tamano_bytes: sizeBytesFinal,
        obligatorio: true,
        estado_verificacion: 'VERIFICADO',
        fecha_carga: ahora,
        subido_por: actor.email || actor.rol
      };

      await client.query(
        `INSERT INTO documentos_expediente (
           id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256, tamano_bytes,
           obligatorio, estado_verificacion, updated_at, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'VERIFICADO', NOW(), $8::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           nombre_archivo = EXCLUDED.nombre_archivo,
           archivo_url = EXCLUDED.archivo_url,
           hash_sha256 = EXCLUDED.hash_sha256,
           tamano_bytes = EXCLUDED.tamano_bytes,
           estado_verificacion = 'VERIFICADO',
           updated_at = NOW(),
           datos_adicionales = documentos_expediente.datos_adicionales || EXCLUDED.datos_adicionales`,
        [docId, expId, tipoRaw, nombreArchivo, fileUrl, hashFinal, sizeBytesFinal, JSON.stringify(docPayload)]
      );

      const patchExp: Record<string, any> =
        tipoRaw === 'INFORME_TECNICO_ASESOR'
          ? {
              informe_tecnico_pdf_url: fileUrl,
              informe_tecnico_nombre: nombreArchivo,
              informe_tecnico_subido_ui: true,
              informe_tecnico_data: {
                ...(expData.informe_tecnico_data || {}),
                archivo_pdf_url: fileUrl,
                fecha_emision: (expData.informe_tecnico_data?.fecha_emision) || ahora.slice(0, 10)
              }
            }
          : tipoRaw === 'INFORME_SUSTENTACION'
          ? {
              informe_sustentacion_pdf_url: fileUrl,
              informe_sustentacion_url: fileUrl,
              informe_sustentacion_nombre: nombreArchivo,
              informe_sustentacion_subido_ui: true
            }
          : {
              constancia_duplicidad_pdf_url: fileUrl,
              constancia_duplicidad_nombre: nombreArchivo,
              constancia_duplicidad_subida_ui: true
            };

      await client.query(
        `UPDATE expedientes_titulacion
         SET datos_adicionales = datos_adicionales || $2::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, JSON.stringify(patchExp)]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, $3, 'documentos_expediente', $4, $5, $6)`,
        [
          actor.usuarioId,
          actor.rol,
          `SUBIR_${tipoRaw}`,
          expId,
          hashFinal,
          JSON.stringify({ tipoDocumento: tipoRaw, nombreArchivo, fileUrl })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        expediente_id: expId,
        tipo_documento: tipoRaw,
        archivo_url: fileUrl,
        nombre_archivo: nombreArchivo,
        hash_sha256: hashFinal
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(400).json({ ok: false, error: err?.message || 'No se pudo subir el PDF.' });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/documentos-ui/subir', verifyMutationAuthMiddleware, handleSubirDocumentoUi);
  router.post('/proyectos/:id/documentos-ui/subir', verifyMutationAuthMiddleware, handleSubirDocumentoUi);

  // -------------------------------------------------------------------------
  // HABILITAR ETAPA 2 (PRESENTACIÓN DE ANTEPROYECTO) TRAS NOTIFICAR RD DE ASESOR
  // -------------------------------------------------------------------------
  const handleHabilitarAnteproyecto = async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    const { id } = req.params;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const expRes = await client.query(
        `SELECT id, etapa_actual, datos_adicionales
         FROM expedientes_titulacion
         WHERE id = $1 OR codigo_proyecto_institucional = $1
         LIMIT 1`,
        [id]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Expediente no encontrado.' });
      }
      const row = expRes.rows[0];
      const expId = row.id;
      const expData = row.datos_adicionales || {};
      const nowIso = new Date().toISOString();

      await upsertFasesInicialesParaProyecto(client, expId, 'PRESENTACION_ANTEPROYECTO');

      await client.query(
        `UPDATE historial_fases_expediente
         SET estado_fase = 'APROBADO',
             fecha_cierre = COALESCE(fecha_cierre, NOW()),
             updated_at = NOW()
         WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
        [expId]
      );

      await client.query(
        `UPDATE historial_fases_expediente
         SET estado_fase = CASE WHEN estado_fase = 'APROBADO' THEN 'APROBADO' ELSE 'EN_PROCESO' END,
             fecha_inicio = COALESCE(fecha_inicio, NOW()),
             fecha_limite = COALESCE(fecha_limite, NOW() + (COALESCE(plazo_dias_habiles, 15) || ' days')::interval),
             updated_at = NOW()
         WHERE expediente_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO'`,
        [expId]
      );

      const rdDataUpdated = {
        ...(expData.resolucion_asesor_data || {}),
        recepcionada_ui: true,
        fecha_recepcion_ui: expData.resolucion_asesor_data?.fecha_recepcion_ui || nowIso,
        usuario_receptor_ui: expData.resolucion_asesor_data?.usuario_receptor_ui || actor?.email || 'Unidad de Investigación'
      };
      const turnoDesc = 'Subir el Anteproyecto de Tesis para revisión del Asesor (Etapa 2).';

      await client.query(
        `UPDATE expedientes_titulacion
         SET etapa_actual = GREATEST(COALESCE(etapa_actual, 1), 2),
             estado_general = 'EN_PROCESO',
             turno_rol = 'Tesista',
             turno_descripcion = $2,
             datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || $3::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [
          expId,
          turnoDesc,
          JSON.stringify({
            etapa_actual: Math.max(Number(row.etapa_actual || 1), 2),
            subactividad_etapa1: 'RD_ASESOR_RECEPCIONADA_UI',
            turno_rol: 'Tesista',
            turno_descripcion: turnoDesc,
            resolucion_asesor_data: rdDataUpdated
          })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        expediente_id: expId,
        etapa_actual: Math.max(Number(row.etapa_actual || 1), 2),
        fase_habilitada: 'PRESENTACION_ANTEPROYECTO'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err?.message || 'No se pudo habilitar la Etapa 2.' });
    } finally {
      client.release();
    }
  };

  router.post('/expedientes/:id/habilitar-anteproyecto', verifyMutationAuthMiddleware, handleHabilitarAnteproyecto);
  router.post('/proyectos/:id/habilitar-anteproyecto', verifyMutationAuthMiddleware, handleHabilitarAnteproyecto);

  return router;
}
