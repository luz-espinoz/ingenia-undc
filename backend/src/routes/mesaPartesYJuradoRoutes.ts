import { Request, Response, NextFunction, Router } from 'express';
import { Pool, PoolClient } from 'pg';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { generarCodigoStdInternoTransaccional } from '../services/proyectosService';
import {
  buildCargoMesaPartesPdfSpec,
  saveGeneratedPdfToUploads,
  generarPdfResolucionJuradoOficialBuffer,
  InstitutionalPdfSpec
} from '../utils/pdfGenerator';
import { validateAndSavePdfBuffer } from '../utils/uploadHelper';
import { REQUISITOS_ETAPA1_OFICIALES } from './proyectosRoutes';

export interface MesaPartesYJuradoRouterDeps {
  pool: Pool;
  targetDbName: string;
  uploadsDir: string;
  port: number;
  verifyMutationAuthMiddleware: (req: Request, res: Response, next: NextFunction) => any;
  extractVerifiedTokenPayload: (req: Request) => { sub: string; email: string; rol: string } | null;
  buildEnrichedDocentesCatalog: (q: { query: (sql: string, params?: any[]) => Promise<any> }) => Promise<any[]>;
}

function matchesRolStrict(allowed: string[], rolActual: string): boolean {
  const norm = String(rolActual || '').toLowerCase().trim();
  if (norm === 'sistema') return true;
  return allowed.some(r => {
    const t = r.toLowerCase().trim();
    return t === norm || t.includes(norm) || norm.includes(t);
  });
}

function auditSha256(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function normalizeNameSimple(value?: string | null): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(dr\.|dra\.|mg\.|msc\.|ing\.|lic\.|bach\.|cpc\.)\s*/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface ArchivoAdjuntoInput {
  tipo_documento: string;
  nombre_archivo?: string;
  filename?: string;
  archivo_url?: string;
  contentBase64?: string;
  hash_sha256?: string;
  tamano_bytes?: number;
}

interface ArchivoAdjuntoGuardado {
  tipo_documento: string;
  nombre_archivo: string;
  archivo_url: string;
  hash_sha256: string;
  tamano_bytes: number;
}

export function createMesaPartesYJuradoRouter(deps: MesaPartesYJuradoRouterDeps): Router {
  const router = Router();
  const {
    pool,
    targetDbName,
    uploadsDir,
    port,
    verifyMutationAuthMiddleware,
    extractVerifiedTokenPayload,
    buildEnrichedDocentesCatalog
  } = deps;

  pool
    .query(`ALTER TABLE tramites_mesa_partes ADD COLUMN IF NOT EXISTS tipos_observados JSONB DEFAULT '[]'::jsonb`)
    .catch(() => {});

  const processIncomingArchivos = (
    rawList: any[],
    req: Request
  ): { ok: boolean; error?: string; archivos: ArchivoAdjuntoGuardado[] } => {
    const out: ArchivoAdjuntoGuardado[] = [];
    const reqProtocol = req.protocol || 'http';
    const reqHost = req.get('host') || `localhost:${port}`;

    for (const raw of rawList || []) {
      const item = raw as ArchivoAdjuntoInput;
      const tipoDoc = String(item?.tipo_documento || '').trim().toUpperCase();
      if (!tipoDoc) continue;

      if (item.contentBase64) {
        const cleanB64 = String(item.contentBase64).includes('base64,')
          ? String(item.contentBase64).split('base64,')[1]
          : String(item.contentBase64);
        const buf = Buffer.from(cleanB64, 'base64');
        const fname = String(item.nombre_archivo || item.filename || `${tipoDoc}.pdf`);
        const saved = validateAndSavePdfBuffer({
          filename: fname,
          buffer: buf,
          mimeType: 'application/pdf',
          reqProtocol,
          reqHost
        });
        if (!saved.ok || !saved.url) {
          return { ok: false, error: saved.error || `El archivo para ${tipoDoc} no es un PDF válido.`, archivos: [] };
        }
        out.push({
          tipo_documento: tipoDoc,
          nombre_archivo: fname,
          archivo_url: saved.url,
          hash_sha256: saved.hashSha256 || auditSha256(buf),
          tamano_bytes: saved.sizeBytes || buf.length
        });
      } else if (item.archivo_url) {
        const fname = String(item.nombre_archivo || item.filename || `${tipoDoc}.pdf`);
        out.push({
          tipo_documento: tipoDoc,
          nombre_archivo: fname,
          archivo_url: String(item.archivo_url),
          hash_sha256: String(item.hash_sha256 || auditSha256({ u: item.archivo_url, t: tipoDoc })),
          tamano_bytes: Number(item.tamano_bytes || 0)
        });
      }
    }
    return { ok: true, archivos: out };
  };

  // =========================================================================
  // 1. POST /api/mesa-partes/ingresar (Rol: Tesista)
  // =========================================================================
  router.post('/mesa-partes/ingresar', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolStrict(['Tesista', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        rolEsperado: 'Tesista',
        error: `Permiso denegado (${actor.rol}): Solo el Tesista titular puede presentar trámites en el Módulo de Mesa de Partes Virtual.`
      });
    }

    const body = req.body || {};
    const expedienteIdInput = String(body.expediente_id || body.proyecto_id || '').trim();
    const tipoTramite = String(body.tipo_tramite || '').trim().toUpperCase();
    const tipoPersona = String(body.tipo_persona || 'PERSONA_NATURAL').trim().toUpperCase();

    if (!expedienteIdInput) {
      return res.status(400).json({ ok: false, error: 'Debe seleccionar el proyecto académico (expediente_id).' });
    }
    if (!['FUT_DESIGNACION_ASESOR', 'FUT_DESIGNACION_JURADO', 'FUT_FECHA_SUSTENTACION'].includes(tipoTramite)) {
      return res.status(400).json({
        ok: false,
        error: 'Tipo de trámite inválido. Valores permitidos: FUT_DESIGNACION_ASESOR, FUT_DESIGNACION_JURADO, FUT_FECHA_SUSTENTACION.'
      });
    }

    const client: PoolClient = await pool.connect();
    try {
      await client.query('BEGIN');

      const expRes = await client.query(
        `SELECT id, tesista_id, codigo_proyecto_institucional, titulo_tesis, etapa_actual,
                estado_general, estado_std_etapa1, estado_eleccion_jurado, datos_adicionales
         FROM expedientes_titulacion
         WHERE id = $1 OR codigo_proyecto_institucional = $1
         LIMIT 1`,
        [expedienteIdInput]
      );
      if (expRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Proyecto / expediente no encontrado.' });
      }
      const expRow = expRes.rows[0];
      const expId = expRow.id;
      const codigoProy = expRow.codigo_proyecto_institucional || expId;
      const meta = expRow.datos_adicionales || {};

      // Verificar titularidad del tesista
      if (actor.rol !== 'SISTEMA' && expRow.tesista_id !== actor.usuarioId) {
        const coRes = await client
          .query('SELECT 1 FROM proyecto_autores WHERE proyecto_id = $1 AND usuario_id = $2 LIMIT 1', [expId, actor.usuarioId])
          .catch(() => ({ rowCount: 0 }));
        if (!coRes.rowCount) {
          await client.query('ROLLBACK');
          return res.status(403).json({
            ok: false,
            error: 'Solo el tesista titular registrado en el proyecto puede presentar este trámite.'
          });
        }
      }

      // Datos del remitente autenticado
      const userRes = await client.query(
        'SELECT id, nombres_apellidos, codigo_dni, email, celular, datos_adicionales FROM usuarios WHERE id = $1 LIMIT 1',
        [actor.usuarioId]
      );
      const u = userRes.rows[0];
      const remitenteNombre = String(body.remitente_nombre || u?.nombres_apellidos || meta.tesista_nombre || 'Tesista UNDC').trim();
      const dniRemitente = String(body.dni_remitente || u?.codigo_dni || u?.datos_adicionales?.dni || '').trim();
      if (!dniRemitente) {
        await client.query('ROLLBACK');
        return res.status(400).json({ ok: false, error: 'El DNI del remitente es obligatorio en el Paso 1.' });
      }

      const defaultAsuntos: Record<string, string> = {
        FUT_DESIGNACION_ASESOR: `SOLICITO DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN - ${remitenteNombre}`,
        FUT_DESIGNACION_JURADO: `SOLICITO DESIGNACIÓN DE JURADO EVALUADOR DE PROYECTO DE TESIS - ${remitenteNombre}`,
        FUT_FECHA_SUSTENTACION: `SOLICITO PROGRAMACIÓN DE FECHA Y HORA DE SUSTENTACIÓN DE TESIS - ${remitenteNombre}`
      };
      const asunto = String(body.asunto || defaultAsuntos[tipoTramite]).trim();

      // Evitar duplicar trámite activo del mismo tipo (si está OBSERVADO debe usar /subsanar)
      const activeTramiteRes = await client.query(
        `SELECT id, codigo_std, estado_std
         FROM tramites_mesa_partes
         WHERE expediente_id = $1 AND tipo_tramite = $2
           AND estado_std IN ('INGRESADO', 'SUBSANADO', 'DERIVADO_A_UI', 'OBSERVADO')
         ORDER BY fecha_ingreso DESC LIMIT 1`,
        [expId, tipoTramite]
      );
      if (activeTramiteRes.rowCount && activeTramiteRes.rowCount > 0) {
        const exTr = activeTramiteRes.rows[0];
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          tramite_id: exTr.id,
          codigo_std: exTr.codigo_std,
          error:
            exTr.estado_std === 'OBSERVADO'
              ? `Ya existe el trámite ${exTr.codigo_std} en estado OBSERVADO. Utilice la opción de Subsanar para reemplazar los PDFs observados manteniendo su mismo N° STD.`
              : `Ya existe un trámite activo (${exTr.codigo_std} — ${exTr.estado_std}) para ${tipoTramite} en este proyecto.`
        });
      }

      // Procesar archivos enviados + permitir reutilizar documentos ya subidos en documentos_expediente
      const processed = processIncomingArchivos(Array.isArray(body.archivos) ? body.archivos : [], req);
      if (!processed.ok) {
        await client.query('ROLLBACK');
        return res.status(400).json({ ok: false, error: processed.error });
      }
      const existingDocsRes = await client.query(
        `SELECT tipo_documento, nombre_archivo, archivo_url, hash_sha256, tamano_bytes, estado_verificacion
         FROM documentos_expediente
         WHERE expediente_id = $1 AND archivo_url IS NOT NULL AND archivo_url <> ''`,
        [expId]
      );

      const mergedByTipo = new Map<string, ArchivoAdjuntoGuardado>();
      for (const d of existingDocsRes.rows) {
        if (!['PENDIENTE_CARGA', 'PENDIENTE'].includes(String(d.estado_verificacion || ''))) {
          mergedByTipo.set(String(d.tipo_documento).toUpperCase(), {
            tipo_documento: String(d.tipo_documento).toUpperCase(),
            nombre_archivo: d.nombre_archivo || `${d.tipo_documento}.pdf`,
            archivo_url: d.archivo_url,
            hash_sha256: d.hash_sha256 || auditSha256(d.archivo_url),
            tamano_bytes: Number(d.tamano_bytes || 0)
          });
        }
      }
      for (const a of processed.archivos) {
        mergedByTipo.set(a.tipo_documento, a);
      }

      let archivosFinalesTramite: ArchivoAdjuntoGuardado[] = [];

      if (tipoTramite === 'FUT_DESIGNACION_ASESOR') {
        const faltantes: string[] = [];
        for (const reqItem of REQUISITOS_ETAPA1_OFICIALES) {
          const found = mergedByTipo.get(reqItem.tipo);
          if (!found || !found.archivo_url) {
            faltantes.push(reqItem.titulo);
          } else {
            archivosFinalesTramite.push(found);
          }
        }
        if (faltantes.length > 0) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: `Debe adjuntar los 3 documentos oficiales de Etapa 1 antes de enviar a Mesa de Partes. Faltan: ${faltantes.join('; ')}.`
          });
        }
      } else if (tipoTramite === 'FUT_DESIGNACION_JURADO') {
        // Validar fase habilitada y anteproyecto bloqueado / V°B° asesor
        const faseAntRes = await client.query(
          `SELECT estado_fase, archivo_bloqueado
           FROM historial_fases_expediente
           WHERE expediente_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO'
           LIMIT 1`,
          [expId]
        );
        const antBloqueado = Boolean(
          faseAntRes.rows[0]?.archivo_bloqueado ||
            meta.anteproyecto_bloqueado ||
            meta.vbo_asesor_proyecto?.emitido ||
            mergedByTipo.has('ANTEPROYECTO') ||
            mergedByTipo.has('ANTEPROYECTO_PDF') ||
            mergedByTipo.has('CONSTANCIA_VBO_ASESOR')
        );
        if (!antBloqueado) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: 'Debe contar con el Anteproyecto enviado/bloqueado o constancia de V°B° del Asesor antes de solicitar designación de Jurado.'
          });
        }
        const futJur =
          mergedByTipo.get('FUT_DESIGNACION_JURADO') ||
          mergedByTipo.get('FUT_JURADO_FIRMADO') ||
          mergedByTipo.get('FUT_JURADO') ||
          mergedByTipo.get('FUT');
        if (!futJur) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: 'Debe adjuntar el PDF del FUT de Solicitud de Designación de Jurado.'
          });
        }
        archivosFinalesTramite.push({ ...futJur, tipo_documento: 'FUT_DESIGNACION_JURADO' });
        const dniDoc = mergedByTipo.get('COPIA_DNI') || mergedByTipo.get('DNI');
        if (dniDoc) {
          archivosFinalesTramite.push({ ...dniDoc, tipo_documento: 'COPIA_DNI' });
        }
      } else if (tipoTramite === 'FUT_FECHA_SUSTENTACION') {
        const modTit = String(meta.modalidad_titulacion || '').toLowerCase();
        const requiereSunedu = !modTit.includes('bachiller');
        const futSust =
          mergedByTipo.get('FUT_FECHA_SUSTENTACION') ||
          mergedByTipo.get('FUT_SUSTENTACION_FIRMADO') ||
          mergedByTipo.get('FUT_SUSTENTACION') ||
          mergedByTipo.get('FUT');
        const voucherDoc =
          mergedByTipo.get('VOUCHER_TUPA_401') ||
          mergedByTipo.get('COMPROBANTE_PAGO');
        const similitudDoc =
          mergedByTipo.get('CONSTANCIA_SIMILITUD') ||
          mergedByTipo.get('REPORTE_ANTIPLAGIO') ||
          mergedByTipo.get('CERTIFICADO_ANTIPLAGIO');
        const suneduDoc =
          mergedByTipo.get('CONSTANCIA_BACHILLER_SUNEDU') ||
          mergedByTipo.get('BACHILLER_SUNEDU');
        if (!futSust || !voucherDoc || !similitudDoc || (requiereSunedu && !suneduDoc)) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            ok: false,
            error: requiereSunedu
              ? 'Debe adjuntar los 4 requisitos en PDF: 1) F.U.T. de Fecha de Sustentación, 2) Comprobante TUPA N° 401, 3) Constancia de Similitud y 4) Constancia de Bachiller en SUNEDU (Art. 28.d RCU 068-2026).'
              : 'Debe adjuntar los 3 requisitos en PDF: 1) F.U.T. de Solicitud de Fecha de Sustentación, 2) Comprobante / Voucher TUPA N° 401 y 3) Constancia de Similitud / Antiplagio.'
          });
        }
        archivosFinalesTramite.push({ ...futSust, tipo_documento: 'FUT_FECHA_SUSTENTACION' });
        archivosFinalesTramite.push({ ...voucherDoc, tipo_documento: 'VOUCHER_TUPA_401' });
        archivosFinalesTramite.push({ ...similitudDoc, tipo_documento: 'CONSTANCIA_SIMILITUD' });
        if (suneduDoc) {
          archivosFinalesTramite.push({ ...suneduDoc, tipo_documento: 'CONSTANCIA_BACHILLER_SUNEDU' });
        }
      }

      // Emitir correlativo atómico STD-2026-XXXXX desde secuencias_std_interno
      const nowIso = new Date().toISOString();
      const { codigoStd } = await generarCodigoStdInternoTransaccional(client, new Date().getFullYear());
      const tramiteId = `tmp-${codigoStd.toLowerCase()}-${crypto.randomBytes(2).toString('hex')}`;

      // Generar Cargo Oficial PDF (Cargo_<CODIGO_STD>.pdf)
      const cargoSpec = buildCargoMesaPartesPdfSpec({
        codigoStd,
        codigoProyecto: codigoProy,
        fechaHoraIso: nowIso,
        tipoPersona,
        dniRemitente,
        remitenteNombre,
        remitenteEmail: u?.email || actor.email || '-',
        remitenteCelular: u?.celular || u?.datos_adicionales?.celular || '-',
        tipoTramite,
        asunto,
        archivos: archivosFinalesTramite
      });
      const savedCargo = saveGeneratedPdfToUploads(uploadsDir, `Cargo_${codigoStd}`, cargoSpec);
      const hostHeader = req.get('host') || `localhost:${port}`;
      const protocol = req.protocol || 'http';
      const cargoPdfUrl = `${protocol}://${hostHeader}/api/files/${encodeURIComponent(savedCargo.filename)}`;

      await client.query(
        `INSERT INTO tramites_mesa_partes (
           id, codigo_std, expediente_id, remitente_usuario_id, tipo_persona, dni_remitente,
           tipo_tramite, asunto, estado_std, cargo_pdf_url, cargo_hash_sha256, archivos_json, fecha_ingreso, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'INGRESADO', $9, $10, $11::jsonb, NOW(), NOW())`,
        [
          tramiteId,
          codigoStd,
          expId,
          actor.usuarioId,
          tipoPersona,
          dniRemitente,
          tipoTramite,
          asunto,
          cargoPdfUrl,
          savedCargo.sha256,
          JSON.stringify(archivosFinalesTramite)
        ]
      );

      // Vincular documentos en `documentos_expediente` como PRESENTADO
      for (const arch of archivosFinalesTramite) {
        const docId = `doc-${expId}-${arch.tipo_documento}`;
        const docPayload = {
          id: docId,
          expediente_id: expId,
          tipo_documento: arch.tipo_documento,
          nombre_archivo: arch.nombre_archivo,
          archivo_url: arch.archivo_url,
          hash_sha256: arch.hash_sha256,
          tamano_bytes: arch.tamano_bytes,
          obligatorio: true,
          estado_verificacion: 'PRESENTADO',
          codigo_std: codigoStd
        };
        await client.query(
          `INSERT INTO documentos_expediente (
             id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256,
             tamano_bytes, obligatorio, estado_verificacion, datos_adicionales, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'PRESENTADO', $8::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET
             nombre_archivo = EXCLUDED.nombre_archivo,
             archivo_url = EXCLUDED.archivo_url,
             hash_sha256 = EXCLUDED.hash_sha256,
             tamano_bytes = EXCLUDED.tamano_bytes,
             estado_verificacion = 'PRESENTADO',
             observacion = NULL,
             datos_adicionales = EXCLUDED.datos_adicionales,
             updated_at = NOW()`,
          [
            docId,
            expId,
            arch.tipo_documento,
            arch.nombre_archivo,
            arch.archivo_url,
            arch.hash_sha256,
            arch.tamano_bytes,
            JSON.stringify(docPayload)
          ]
        );
      }

      // Actualizar turno_rol = 'Mesa de Partes (STD)' y estado específico del trámite en expedientes_titulacion
      const turnoDesc = `Verificar requisitos formales del trámite ${codigoStd} (${tipoTramite}) y derivar a la Unidad de Investigación.`;

      if (tipoTramite === 'FUT_DESIGNACION_ASESOR') {
        const expPatch = {
          codigo_std: codigoStd,
          codigo_tramite_std_externo: codigoStd,
          fecha_ingreso_std_externo: nowIso,
          estado_std_etapa1: 'INGRESADO_STD',
          subactividad_etapa1: 'INGRESADO_STD',
          estado_expediente: 'EN_TRAMITE',
          turno_rol: 'Mesa de Partes (STD)',
          turno_descripcion: turnoDesc,
          cargo_std_etapa1_url: cargoPdfUrl
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET codigo_tramite_std_externo = $2,
               fecha_ingreso_std_externo = $3,
               estado_std_etapa1 = 'INGRESADO_STD',
               estado_general = 'EN_TRAMITE',
               turno_rol = 'Mesa de Partes (STD)',
               turno_descripcion = $4,
               datos_adicionales = datos_adicionales || $5::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, codigoStd, nowIso, turnoDesc, JSON.stringify(expPatch)]
        );
        await client.query(
          `UPDATE historial_fases_expediente
           SET archivo_bloqueado = TRUE,
               estado_fase = 'EN_PROCESO',
               detalles_json = detalles_json || $2::jsonb
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId, JSON.stringify({ codigo_std: codigoStd, cargo_pdf_url: cargoPdfUrl, estado_std: 'INGRESADO' })]
        );
      } else if (tipoTramite === 'FUT_DESIGNACION_JURADO') {
        const futJurFile = archivosFinalesTramite[0];
        const expPatchJur = {
          fut_jurado_url: futJurFile.archivo_url,
          fut_jurado_nombre: futJurFile.nombre_archivo,
          solicitud_jurado_fut_data: {
            codigo_fut: codigoStd,
            fecha_ingreso: nowIso.slice(0, 10),
            petitorio: asunto,
            archivo_pdf_url: futJurFile.archivo_url,
            cargo_pdf_url: cargoPdfUrl,
            derivado_a_ui: false
          },
          subactividad_etapa2: 'FUT_INGRESADO_STD',
          estado_eleccion_jurado: 'EN_MESA_PARTES',
          turno_rol: 'Mesa de Partes (STD)',
          turno_descripcion: turnoDesc
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_eleccion_jurado = 'EN_MESA_PARTES',
               turno_rol = 'Mesa de Partes (STD)',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(expPatchJur)]
        );
      } else {
        const expPatchSust = {
          solicitud_sustentacion_std: codigoStd,
          cargo_sustentacion_url: cargoPdfUrl,
          turno_rol: 'Mesa de Partes (STD)',
          turno_descripcion: turnoDesc
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET turno_rol = 'Mesa de Partes (STD)',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(expPatchSust)]
        );
      }

      // Notificación a Mesa de Partes (STD) y Auditoría OTI
      const notifId = `std-mpv-${codigoStd.toLowerCase()}-${Date.now()}`;
      const notifObj = {
        id: notifId,
        expediente_id: expId,
        codigo_std: codigoStd,
        origen_rol: 'Tesista',
        origenRol: 'Tesista',
        origen_nombre: remitenteNombre,
        destino_rol: 'Mesa de Partes (STD)',
        destinoRol: 'Mesa de Partes (STD)',
        tipo_documento: 'FUT',
        canal: 'STD',
        asunto: `Nuevo Trámite ${codigoStd} (${codigoProy}) — ${asunto}`,
        mensaje: `El remitente ${remitenteNombre} (DNI ${dniRemitente}) ingresó el trámite ${codigoStd} (${tipoTramite}) con ${archivosFinalesTramite.length} documento(s) PDF y Cargo generado.`,
        fecha: nowIso,
        leido: false,
        leidoPorDestino: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Mesa de Partes (STD)', FALSE, $6::jsonb)`,
        [notifId, expId, codigoStd, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'INGRESAR_TRAMITE_MESA_PARTES_INTERNA', 'tramites_mesa_partes', $3, $4, $5::jsonb)`,
        [
          actor.usuarioId,
          actor.rol,
          tramiteId,
          savedCargo.sha256,
          JSON.stringify({
            tramite_id: tramiteId,
            codigo_std: codigoStd,
            expediente_id: expId,
            codigo_proyecto: codigoProy,
            tipo_tramite: tipoTramite,
            cargo_pdf_url: cargoPdfUrl,
            archivos: archivosFinalesTramite.length
          })
        ]
      );

      await client.query('COMMIT');
      return res.status(201).json({
        ok: true,
        database: targetDbName,
        tramite: {
          id: tramiteId,
          codigo_std: codigoStd,
          expediente_id: expId,
          codigo_proyecto: codigoProy,
          remitente_usuario_id: actor.usuarioId,
          remitente_nombre: remitenteNombre,
          tipo_persona: tipoPersona,
          dni_remitente: dniRemitente,
          tipo_tramite: tipoTramite,
          asunto,
          estado_std: 'INGRESADO',
          cargo_pdf_url: cargoPdfUrl,
          cargo_hash_sha256: savedCargo.sha256,
          archivos_json: archivosFinalesTramite,
          fecha_ingreso: nowIso
        },
        codigo_std: codigoStd,
        cargo_pdf_url: cargoPdfUrl,
        cargo_filename: savedCargo.filename,
        turno_rol: 'Mesa de Partes (STD)'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // =========================================================================
  // 2. GET /api/mesa-partes/bandeja
  // =========================================================================
  router.get('/mesa-partes/bandeja', async (req: Request, res: Response) => {
    const token = extractVerifiedTokenPayload(req);
    const hdrRol = typeof req.headers['x-gedipi-user-role'] === 'string' ? req.headers['x-gedipi-user-role'].trim() : '';
    const hdrId = typeof req.headers['x-gedipi-user-id'] === 'string' ? req.headers['x-gedipi-user-id'].trim() : '';
    const actorRol = token?.rol || hdrRol;
    const actorId = token?.sub || hdrId;

    if (!actorRol) {
      return res.status(401).json({ ok: false, error: 'Autenticación requerida para consultar la bandeja de Mesa de Partes.' });
    }

    const allowedRoles = [
      'Mesa de Partes (STD)',
      'Unidad de Investigación',
      'Comité de Investigación',
      'Decanato',
      'Tesista',
      'SISTEMA'
    ];
    if (!matchesRolStrict(allowedRoles, actorRol)) {
      return res.status(403).json({ ok: false, error: `Rol (${actorRol}) sin acceso a la bandeja de Mesa de Partes.` });
    }

    const estadoFilter = typeof req.query.estado_std === 'string' ? req.query.estado_std.trim().toUpperCase() : '';
    const tipoFilter = typeof req.query.tipo_tramite === 'string' ? req.query.tipo_tramite.trim().toUpperCase() : '';
    const expFilter = typeof req.query.expediente_id === 'string' ? req.query.expediente_id.trim() : '';

    const conditions: string[] = [];
    const params: any[] = [];

    if (matchesRolStrict(['Tesista'], actorRol) && !matchesRolStrict(['Mesa de Partes (STD)', 'Unidad de Investigación', 'SISTEMA'], actorRol)) {
      params.push(actorId);
      conditions.push(`(t.remitente_usuario_id = $${params.length} OR e.tesista_id = $${params.length})`);
    }
    if (estadoFilter && estadoFilter !== 'TODOS') {
      params.push(estadoFilter);
      conditions.push(`t.estado_std = $${params.length}`);
    }
    if (tipoFilter && tipoFilter !== 'TODOS') {
      params.push(tipoFilter);
      conditions.push(`t.tipo_tramite = $${params.length}`);
    }
    if (expFilter) {
      params.push(expFilter);
      conditions.push(`(t.expediente_id = $${params.length} OR e.codigo_proyecto_institucional = $${params.length})`);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
      const qRes = await pool.query(
        `SELECT t.*,
                e.codigo_proyecto_institucional AS codigo_proyecto,
                e.titulo_tesis AS titulo_proyecto,
                e.escuela_profesional,
                e.turno_rol,
                e.estado_eleccion_jurado,
                e.datos_adicionales->>'modalidad_titulacion' AS modalidad_titulacion,
                u.nombres_apellidos AS remitente_nombre,
                u.email AS remitente_email,
                u.celular AS remitente_celular
         FROM tramites_mesa_partes t
         JOIN expedientes_titulacion e ON e.id = t.expediente_id
         LEFT JOIN usuarios u ON u.id = t.remitente_usuario_id
         ${whereSql}
         ORDER BY t.fecha_ingreso DESC`,
        params
      );

      return res.json({
        ok: true,
        database: targetDbName,
        count: qRes.rowCount || 0,
        tramites: qRes.rows
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  });

  // =========================================================================
  // 3. POST /api/mesa-partes/:tramiteId/derivar-ui (Rol: Mesa de Partes STD)
  // =========================================================================
  router.post('/mesa-partes/:tramiteId/derivar-ui', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolStrict(['Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        rolEsperado: 'Mesa de Partes (STD)',
        error: `Permiso denegado (${actor.rol}): Solo [Mesa de Partes (STD)] puede derivar trámites a la Unidad de Investigación.`
      });
    }

    const tramiteId = String(req.params.tramiteId || '').trim();
    const proveido = String(
      req.body?.proveido || 'Requisitos formales verificados en Mesa de Partes (STD). Pase a la Unidad de Investigación.'
    ).trim();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const trRes = await client.query(
        `SELECT t.*, e.codigo_proyecto_institucional, e.datos_adicionales AS exp_meta
         FROM tramites_mesa_partes t
         JOIN expedientes_titulacion e ON e.id = t.expediente_id
         WHERE t.id = $1 OR t.codigo_std = $1
         LIMIT 1`,
        [tramiteId]
      );
      if (trRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Trámite de Mesa de Partes no encontrado.' });
      }
      const tr = trRes.rows[0];
      if (!['INGRESADO', 'SUBSANADO'].includes(String(tr.estado_std))) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `El trámite ${tr.codigo_std} se encuentra en estado "${tr.estado_std}" y no puede derivarse (requiere INGRESADO o SUBSANADO).`
        });
      }

      // Validación obligatoria de documentos completos antes de derivar a Unidad de Investigación
      const archivosAdj = Array.isArray(tr.archivos_json) ? tr.archivos_json : [];
      const hasDoc = (tipo: string) =>
        archivosAdj.some((a: any) => String(a?.tipo_documento || '').toUpperCase() === tipo && Boolean(a?.archivo_url));

      const faltantes: string[] = [];
      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        if (!hasDoc('FUT_DESIGNACION_ASESOR')) faltantes.push('F.U.T. firmado');
        if (!hasDoc('FORMATO_01_FIRMADO')) faltantes.push('Formato N° 1');
        if (!hasDoc('BACHILLER_O_HISTORIAL')) faltantes.push('Bachiller o Historial Académico');
      } else if (tr.tipo_tramite === 'FUT_DESIGNACION_JURADO') {
        if (!hasDoc('FUT_DESIGNACION_JURADO')) faltantes.push('F.U.T. de Designación de Jurado');
      } else if (tr.tipo_tramite === 'FUT_FECHA_SUSTENTACION') {
        if (!hasDoc('FUT_FECHA_SUSTENTACION')) faltantes.push('F.U.T. de Fecha y Hora de Sustentación');
        if (!hasDoc('VOUCHER_TUPA_401') && !hasDoc('COMPROBANTE_PAGO')) faltantes.push('Comprobante TUPA N° 401');
        if (!hasDoc('CONSTANCIA_SIMILITUD') && !hasDoc('REPORTE_ANTIPLAGIO') && !hasDoc('CERTIFICADO_ANTIPLAGIO')) {
          faltantes.push('Constancia de Similitud / Antiplagio');
        }
      }

      if (faltantes.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          ok: false,
          faltantes,
          error: `No se puede derivar a la Unidad de Investigación: faltan documentos obligatorios (${faltantes.join(', ')}). Observe el trámite para que el tesista lo subsane.`
        });
      }

      const nowIso = new Date().toISOString();
      await client.query(
        `UPDATE tramites_mesa_partes
         SET estado_std = 'DERIVADO_A_UI',
             fecha_derivacion = NOW(),
             atendido_por_usuario_id = $2,
             updated_at = NOW()
         WHERE id = $1`,
        [tr.id, actor.usuarioId]
      );

      const expId = tr.expediente_id;
      const codigoProy = tr.codigo_proyecto_institucional || expId;
      let turnoDesc = `Revisar el trámite ${tr.codigo_std} derivado por Mesa de Partes.`;

      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        turnoDesc = `Revisar los 3 documentos de Etapa 1 (${tr.codigo_std}) y aprobar Fase 1 / emitir Informe Técnico de Asesor.`;
        const patch = {
          estado_std_etapa1: 'DERIVADO_A_UI',
          subactividad_etapa1: 'DERIVADO_UNIDAD',
          estado_expediente: 'EN_TRAMITE',
          turno_rol: 'Unidad de Investigación',
          turno_descripcion: turnoDesc,
          proveido_std: proveido,
          fecha_derivacion_std: nowIso
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_std_etapa1 = 'DERIVADO_A_UI',
               estado_general = 'EN_TRAMITE',
               turno_rol = 'Unidad de Investigación',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(patch)]
        );
      } else if (tr.tipo_tramite === 'FUT_DESIGNACION_JURADO') {
        turnoDesc = `Recepcionar FUT de Jurado (${tr.codigo_std}) y designar la terna de Jurado Evaluador para remitir a Decanato.`;
        const existingFutData = tr.exp_meta?.solicitud_jurado_fut_data || {};
        const patchJur = {
          estado_eleccion_jurado: 'EN_UI',
          subactividad_etapa2: 'FUT_DERIVADO_UI',
          solicitud_jurado_fut_data: {
            ...existingFutData,
            codigo_fut: tr.codigo_std,
            derivado_a_ui: true,
            fecha_derivacion_ui: nowIso,
            proveido_mp: proveido
          },
          turno_rol: 'Unidad de Investigación',
          turno_descripcion: turnoDesc
        };
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_eleccion_jurado = 'EN_UI',
               estado_general = 'EN_TRAMITE',
               turno_rol = 'Unidad de Investigación',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(patchJur)]
        );
      } else {
        turnoDesc = `Expediente completo (${tr.codigo_std}) derivado por Mesa de Partes. Programar fecha, hora y auditorio de sustentación y elevar a Decanato.`;
        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_general = 'EN_TRAMITE',
               turno_rol = 'Unidad de Investigación',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [
            expId,
            turnoDesc,
            JSON.stringify({
              turno_rol: 'Unidad de Investigación',
              turno_descripcion: turnoDesc,
              fut_sustentacion_derivado_ui: true,
              codigo_fut_sustentacion: tr.codigo_std
            })
          ]
        );
      }

      const notifId = `std-der-ui-${tr.codigo_std.toLowerCase()}-${Date.now()}`;
      const notifObj = {
        id: notifId,
        expediente_id: expId,
        codigo_std: tr.codigo_std,
        origen_rol: 'Mesa de Partes (STD)',
        origenRol: 'Mesa de Partes (STD)',
        origen_nombre: 'Mesa de Partes (STD)',
        destino_rol: 'Unidad de Investigación',
        destinoRol: 'Unidad de Investigación',
        tipo_documento: 'OFICIO',
        canal: 'STD',
        asunto: `Derivación Oficial ${tr.codigo_std} (${codigoProy}) — ${tr.tipo_tramite}`,
        mensaje: `Mesa de Partes (STD) derivó el trámite ${tr.codigo_std} a la Unidad de Investigación. Proveído: ${proveido}`,
        fecha: nowIso,
        leido: false,
        leidoPorDestino: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, 'Mesa de Partes (STD)', 'Unidad de Investigación', FALSE, $6::jsonb)`,
        [notifId, expId, tr.codigo_std, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'DERIVAR_TRAMITE_MP_A_UI', 'tramites_mesa_partes', $3, $4, $5::jsonb)`,
        [
          actor.usuarioId,
          actor.rol,
          tr.id,
          auditSha256({ id: tr.id, nowIso, proveido }),
          JSON.stringify({ codigo_std: tr.codigo_std, expediente_id: expId, tipo_tramite: tr.tipo_tramite, proveido })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        tramite_id: tr.id,
        codigo_std: tr.codigo_std,
        expediente_id: expId,
        estado_std: 'DERIVADO_A_UI',
        turno_rol: 'Unidad de Investigación',
        fecha_derivacion: nowIso
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // =========================================================================
  // 4. POST /api/mesa-partes/:tramiteId/observar (Rol: Mesa de Partes STD)
  // =========================================================================
  router.post('/mesa-partes/:tramiteId/observar', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolStrict(['Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        rolEsperado: 'Mesa de Partes (STD)',
        error: `Permiso denegado (${actor.rol}): Solo [Mesa de Partes (STD)] puede observar trámites en su bandeja.`
      });
    }

    const tramiteId = String(req.params.tramiteId || '').trim();
    const cleanMotivo = String(req.body?.motivo_observacion || req.body?.motivo || req.body?.observacion || '').trim();
    const tiposObservados: string[] = Array.isArray(req.body?.tipos_observados)
      ? req.body.tipos_observados.map((x: any) => String(x).toUpperCase())
      : [];

    if (!cleanMotivo) {
      return res.status(400).json({ ok: false, error: 'El motivo de observación es obligatorio.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const trRes = await client.query(
        `SELECT t.*, e.tesista_id, e.codigo_proyecto_institucional
         FROM tramites_mesa_partes t
         JOIN expedientes_titulacion e ON e.id = t.expediente_id
         WHERE t.id = $1 OR t.codigo_std = $1
         LIMIT 1`,
        [tramiteId]
      );
      if (trRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Trámite no encontrado.' });
      }
      const tr = trRes.rows[0];
      if (tr.estado_std === 'DERIVADO_A_UI') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `El trámite ${tr.codigo_std} ya fue derivado a la Unidad de Investigación.`
        });
      }

      const nowIso = new Date().toISOString();
      await client.query(
        `UPDATE tramites_mesa_partes
         SET estado_std = 'OBSERVADO',
             motivo_observacion = $2,
             tipos_observados = $4::jsonb,
             atendido_por_usuario_id = $3,
             updated_at = NOW()
         WHERE id = $1`,
        [tr.id, cleanMotivo, actor.usuarioId, JSON.stringify(tiposObservados)]
      );

      const expId = tr.expediente_id;
      if (tiposObservados.length > 0) {
        await client.query(
          `UPDATE documentos_expediente
           SET estado_verificacion = 'OBSERVADO',
               observacion = $2,
               updated_at = NOW()
           WHERE expediente_id = $1 AND tipo_documento = ANY($3::text[])`,
          [expId, cleanMotivo, tiposObservados]
        );
      }

      const turnoDesc = `Subsanar observación del trámite ${tr.codigo_std}: ${cleanMotivo}`;
      const obsPatch: Record<string, any> = {
        estado_expediente: 'OBSERVADO',
        turno_rol: 'Tesista',
        turno_descripcion: turnoDesc,
        observacion_std_etapa1: cleanMotivo,
        comentarios_recientes: `Trámite ${tr.codigo_std} observado por Mesa de Partes (STD): ${cleanMotivo}`
      };
      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        obsPatch.estado_std_etapa1 = 'OBSERVADO_STD';
        obsPatch.subactividad_etapa1 = 'OBSERVADO_STD';
      }

      await client.query(
        `UPDATE expedientes_titulacion
         SET estado_general = 'OBSERVADO',
             estado_std_etapa1 = CASE WHEN $2 = 'FUT_DESIGNACION_ASESOR' THEN 'OBSERVADO_STD' ELSE estado_std_etapa1 END,
             turno_rol = 'Tesista',
             turno_descripcion = $3,
             datos_adicionales = datos_adicionales || $4::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, tr.tipo_tramite, turnoDesc, JSON.stringify(obsPatch)]
      );

      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'OBSERVADO',
               archivo_bloqueado = FALSE,
               detalles_json = detalles_json || $2::jsonb
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId, JSON.stringify({ observacion: cleanMotivo, codigo_std: tr.codigo_std })]
        );
      }

      const notifId = `std-obs-mp-${tr.codigo_std.toLowerCase()}-${Date.now()}`;
      const notifObj = {
        id: notifId,
        expediente_id: expId,
        codigo_std: tr.codigo_std,
        origen_rol: 'Mesa de Partes (STD)',
        origenRol: 'Mesa de Partes (STD)',
        origen_nombre: 'Mesa de Partes (STD)',
        destino_rol: 'Tesista',
        destinoRol: 'Tesista',
        destinatario_usuario_id: tr.tesista_id || tr.remitente_usuario_id,
        tipo_documento: 'NOTIFICACION',
        canal: 'Ambos',
        asunto: `Trámite ${tr.codigo_std} Observado — Subsanación Requerida`,
        mensaje: `Mesa de Partes (STD) observó el trámite ${tr.codigo_std}: "${cleanMotivo}". Ingrese a su proyecto para reemplazar únicamente los PDFs observados conservando su N° STD.`,
        fecha: nowIso,
        leido: false,
        leidoPorDestino: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, 'Mesa de Partes (STD)', 'Tesista', $6, FALSE, $7::jsonb)`,
        [
          notifId,
          expId,
          tr.codigo_std,
          notifObj.asunto,
          notifObj.mensaje,
          tr.tesista_id || tr.remitente_usuario_id,
          JSON.stringify(notifObj)
        ]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'OBSERVAR_TRAMITE_MESA_PARTES', 'tramites_mesa_partes', $3, $4, $5::jsonb)`,
        [
          actor.usuarioId,
          actor.rol,
          tr.id,
          auditSha256({ id: tr.id, cleanMotivo, nowIso }),
          JSON.stringify({ codigo_std: tr.codigo_std, motivo_observacion: cleanMotivo, tipos_observados: tiposObservados })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        tramite_id: tr.id,
        codigo_std: tr.codigo_std,
        estado_std: 'OBSERVADO',
        motivo_observacion: cleanMotivo,
        turno_rol: 'Tesista'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // =========================================================================
  // 4b. POST /api/mesa-partes/:tramiteId/recordar-observacion (Rol: Mesa de Partes STD)
  // =========================================================================
  router.post('/mesa-partes/:tramiteId/recordar-observacion', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolStrict(['Mesa de Partes (STD)', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: `Permiso denegado (${actor.rol}): Solo [Mesa de Partes (STD)] puede enviar recordatorios de subsanación.`
      });
    }

    const tramiteId = String(req.params.tramiteId || '').trim();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const trRes = await client.query(
        `SELECT t.*, e.tesista_id
         FROM tramites_mesa_partes t
         JOIN expedientes_titulacion e ON e.id = t.expediente_id
         WHERE t.id = $1 OR t.codigo_std = $1
         LIMIT 1`,
        [tramiteId]
      );
      if (trRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Trámite de Mesa de Partes no encontrado.' });
      }
      const tr = trRes.rows[0];
      if (String(tr.estado_std) !== 'OBSERVADO') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `Solo se puede reenviar aviso a trámites en estado OBSERVADO (actual: ${tr.estado_std}).`
        });
      }

      const nowIso = new Date().toISOString();
      const motivoActual = String(tr.motivo_observacion || 'Adjunte o corrija los documentos faltantes en Mesa de Partes Virtual.');
      const notifId = `notif-mp-rec-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const notifObj = {
        id: notifId,
        expediente_id: tr.expediente_id,
        codigo_std: tr.codigo_std,
        origen_rol: 'Mesa de Partes (STD)',
        origen_nombre: actor.email || 'Mesa de Partes (STD)',
        destino_rol: 'Tesista',
        destinatario_usuario_id: tr.tesista_id || tr.remitente_usuario_id,
        asunto: `Recordatorio de Subsanación — Trámite ${tr.codigo_std}`,
        mensaje: `Mesa de Partes (STD) le recuerda subsanar su trámite ${tr.codigo_std} antes de su derivación a la Unidad de Investigación. Observación pendiente: ${motivoActual}`,
        tipo_documento: 'NOTIFICACION',
        canal: 'STD',
        fecha_hora: nowIso,
        leido: false
      };

      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, 'Mesa de Partes (STD)', 'Tesista', $6, FALSE, $7::jsonb)`,
        [
          notifId,
          tr.expediente_id,
          tr.codigo_std,
          notifObj.asunto,
          notifObj.mensaje,
          tr.tesista_id || tr.remitente_usuario_id,
          JSON.stringify(notifObj)
        ]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'RECORDAR_OBSERVACION_MESA_PARTES', 'tramites_mesa_partes', $3, $4, $5::jsonb)`,
        [
          actor.usuarioId,
          actor.rol,
          tr.id,
          auditSha256({ id: tr.id, nowIso }),
          JSON.stringify({ codigo_std: tr.codigo_std, motivo_observacion: motivoActual })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        tramite_id: tr.id,
        codigo_std: tr.codigo_std,
        mensaje: `Se reenvió la notificación de subsanación al tesista para el trámite ${tr.codigo_std}.`
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // =========================================================================
  // 5. POST /api/mesa-partes/:tramiteId/subsanar (Rol: Tesista)
  // =========================================================================
  router.post('/mesa-partes/:tramiteId/subsanar', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!matchesRolStrict(['Tesista', 'SISTEMA'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        rolEsperado: 'Tesista',
        error: `Permiso denegado (${actor.rol}): Solo el Tesista puede subsanar un trámite observado.`
      });
    }

    const tramiteId = String(req.params.tramiteId || '').trim();
    const rawArchivos = Array.isArray(req.body?.archivos) ? req.body.archivos : [];
    const processed = processIncomingArchivos(rawArchivos, req);
    if (!processed.ok) {
      return res.status(400).json({ ok: false, error: processed.error });
    }
    if (processed.archivos.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Debe adjuntar al menos un archivo PDF subsanado para levantar la observación.'
      });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const trRes = await client.query(
        `SELECT t.*, e.tesista_id, e.codigo_proyecto_institucional
         FROM tramites_mesa_partes t
         JOIN expedientes_titulacion e ON e.id = t.expediente_id
         WHERE t.id = $1 OR t.codigo_std = $1
         LIMIT 1`,
        [tramiteId]
      );
      if (trRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Trámite no encontrado.' });
      }
      const tr = trRes.rows[0];
      if (actor.rol !== 'SISTEMA' && tr.remitente_usuario_id !== actor.usuarioId && tr.tesista_id !== actor.usuarioId) {
        await client.query('ROLLBACK');
        return res.status(403).json({ ok: false, error: 'Solo el tesista propietario puede subsanar este trámite.' });
      }
      if (tr.estado_std !== 'OBSERVADO') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `El trámite ${tr.codigo_std} no se encuentra en estado OBSERVADO (estado actual: ${tr.estado_std}).`
        });
      }

      const prevArchivos: ArchivoAdjuntoGuardado[] = Array.isArray(tr.archivos_json) ? [...tr.archivos_json] : [];
      const mapUpdated = new Map<string, ArchivoAdjuntoGuardado>();
      for (const p of prevArchivos) {
        mapUpdated.set(String(p.tipo_documento).toUpperCase(), p);
      }
      for (const rep of processed.archivos) {
        mapUpdated.set(rep.tipo_documento, rep);
      }
      const nuevosArchivos = Array.from(mapUpdated.values());
      const nowIso = new Date().toISOString();

      await client.query(
        `UPDATE tramites_mesa_partes
         SET estado_std = 'SUBSANADO',
             tipos_observados = '[]'::jsonb,
             archivos_json = $2::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [tr.id, JSON.stringify(nuevosArchivos)]
      );

      const expId = tr.expediente_id;
      for (const rep of processed.archivos) {
        const docId = `doc-${expId}-${rep.tipo_documento}`;
        const docPayload = {
          id: docId,
          expediente_id: expId,
          tipo_documento: rep.tipo_documento,
          nombre_archivo: rep.nombre_archivo,
          archivo_url: rep.archivo_url,
          hash_sha256: rep.hash_sha256,
          tamano_bytes: rep.tamano_bytes,
          obligatorio: true,
          estado_verificacion: 'PRESENTADO',
          codigo_std: tr.codigo_std
        };
        await client.query(
          `INSERT INTO documentos_expediente (
             id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256,
             tamano_bytes, obligatorio, estado_verificacion, datos_adicionales, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'PRESENTADO', $8::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET
             nombre_archivo = EXCLUDED.nombre_archivo,
             archivo_url = EXCLUDED.archivo_url,
             hash_sha256 = EXCLUDED.hash_sha256,
             tamano_bytes = EXCLUDED.tamano_bytes,
             estado_verificacion = 'PRESENTADO',
             observacion = NULL,
             datos_adicionales = EXCLUDED.datos_adicionales,
             updated_at = NOW()`,
          [
            docId,
            expId,
            rep.tipo_documento,
            rep.nombre_archivo,
            rep.archivo_url,
            rep.hash_sha256,
            rep.tamano_bytes,
            JSON.stringify(docPayload)
          ]
        );
      }

      const turnoDesc = `Revisar subsanación documental del trámite ${tr.codigo_std} y derivar a la Unidad de Investigación.`;
      const subPatch: Record<string, any> = {
        estado_expediente: 'EN_TRAMITE',
        turno_rol: 'Mesa de Partes (STD)',
        turno_descripcion: turnoDesc,
        observacion_std_etapa1: null,
        comentarios_recientes: `Subsanación presentada en trámite ${tr.codigo_std} (conservando el mismo N° STD).`
      };
      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        subPatch.estado_std_etapa1 = 'INGRESADO_STD';
        subPatch.subactividad_etapa1 = 'INGRESADO_STD';
      }

      await client.query(
        `UPDATE expedientes_titulacion
         SET estado_general = 'EN_TRAMITE',
             estado_std_etapa1 = CASE WHEN $2 = 'FUT_DESIGNACION_ASESOR' THEN 'INGRESADO_STD' ELSE estado_std_etapa1 END,
             turno_rol = 'Mesa de Partes (STD)',
             turno_descripcion = $3,
             datos_adicionales = datos_adicionales || $4::jsonb,
             updated_at = NOW()
         WHERE id = $1`,
        [expId, tr.tipo_tramite, turnoDesc, JSON.stringify(subPatch)]
      );

      if (tr.tipo_tramite === 'FUT_DESIGNACION_ASESOR') {
        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = 'EN_PROCESO',
               archivo_bloqueado = TRUE
           WHERE expediente_id = $1 AND codigo_fase = 'VERIFICAR_REQUISITOS'`,
          [expId]
        );
      }

      const notifId = `std-sub-${tr.codigo_std.toLowerCase()}-${Date.now()}`;
      const notifObj = {
        id: notifId,
        expediente_id: expId,
        codigo_std: tr.codigo_std,
        origen_rol: 'Tesista',
        origenRol: 'Tesista',
        origen_nombre: 'Tesista UNDC',
        destino_rol: 'Mesa de Partes (STD)',
        destinoRol: 'Mesa de Partes (STD)',
        tipo_documento: 'SOLICITUD',
        canal: 'STD',
        asunto: `Trámite ${tr.codigo_std} Subsanado — Pendiente de Verificación`,
        mensaje: `El tesista subsanó los documentos observados del trámite ${tr.codigo_std} (${processed.archivos.length} PDF reemplazado).`,
        fecha: nowIso,
        leido: false,
        leidoPorDestino: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
         ) VALUES ($1, $2, $3, $4, $5, 'Tesista', 'Mesa de Partes (STD)', FALSE, $6::jsonb)`,
        [notifId, expId, tr.codigo_std, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
      );

      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'SUBSANAR_TRAMITE_MESA_PARTES', 'tramites_mesa_partes', $3, $4, $5::jsonb)`,
        [
          actor.usuarioId,
          actor.rol,
          tr.id,
          auditSha256({ id: tr.id, nowIso, count: processed.archivos.length }),
          JSON.stringify({ codigo_std: tr.codigo_std, reemplazados: processed.archivos.map(a => a.tipo_documento) })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        tramite_id: tr.id,
        codigo_std: tr.codigo_std,
        estado_std: 'SUBSANADO',
        archivos_json: nuevosArchivos,
        turno_rol: 'Mesa de Partes (STD)'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => {});
      return res.status(500).json({ ok: false, error: err.message });
    } finally {
      client.release();
    }
  });

  // =========================================================================
  // 6. POST /api/expedientes/:id/jurado/elevar-comite (Rol: Unidad de Investigación)
  // =========================================================================
  router.post(
    '/expedientes/:id/jurado/elevar-comite',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      if (!matchesRolStrict(['Unidad de Investigación', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          rolEsperado: 'Unidad de Investigación',
          error: `Permiso denegado (${actor.rol}): Solo la [Unidad de Investigación] puede elevar el expediente al Comité de Investigación.`
        });
      }

      const id = String(req.params.id || '').trim();
      const proveidoUi = String(
        req.body?.proveido || 'Expediente con FUT de Jurado y Anteproyecto bloqueado conforme. Se eleva al Comité de Investigación para elección de terna.'
      ).trim();

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, codigo_proyecto_institucional, titulo_tesis, estado_eleccion_jurado, datos_adicionales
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
        const codigoProy = expRow.codigo_proyecto_institucional || expId;
        const meta = expRow.datos_adicionales || {};

        // Validar que el FUT_DESIGNACION_JURADO esté DERIVADO_A_UI
        const trJurRes = await client.query(
          `SELECT id, codigo_std
           FROM tramites_mesa_partes
           WHERE expediente_id = $1 AND tipo_tramite = 'FUT_DESIGNACION_JURADO' AND estado_std = 'DERIVADO_A_UI'
           ORDER BY fecha_derivacion DESC LIMIT 1`,
          [expId]
        );
        const futDerivado = Boolean(trJurRes.rowCount || meta.solicitud_jurado_fut_data?.derivado_a_ui);
        if (!futDerivado) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            rolEsperado: 'Mesa de Partes (STD)',
            error: 'Candado de Jurado: El FUT de Solicitud de Jurado debe estar recepcionado y derivado a la Unidad de Investigación por Mesa de Partes (STD).'
          });
        }

        // Validar que el anteproyecto esté bloqueado
        const faseAntRes = await client.query(
          `SELECT archivo_bloqueado FROM historial_fases_expediente
           WHERE expediente_id = $1 AND codigo_fase = 'PRESENTACION_ANTEPROYECTO' LIMIT 1`,
          [expId]
        );
        const antLocked = Boolean(
          faseAntRes.rows[0]?.archivo_bloqueado ||
            meta.anteproyecto_bloqueado ||
            meta.vbo_asesor_proyecto?.emitido
        );
        if (!antLocked) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: 'Candado de Jurado: El Anteproyecto de Tesis debe encontrarse enviado y bloqueado antes de elevar al Comité de Investigación.'
          });
        }

        const nowIso = new Date().toISOString();
        const turnoDesc = 'Elegir la terna de Jurado Evaluador (Presidente, Secretario y Vocal) conforme al reglamento y enviar a Decanato para emisión de RD.';
        const patch = {
          estado_eleccion_jurado: 'EN_COMITE_INVESTIGACION',
          subactividad_etapa2: 'SESION_COMITE_TERNA',
          turno_rol: 'Comité de Investigación',
          turno_descripcion: turnoDesc,
          proveido_elevacion_comite: proveidoUi,
          fecha_elevacion_comite: nowIso
        };

        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_eleccion_jurado = 'EN_COMITE_INVESTIGACION',
               turno_rol = 'Comité de Investigación',
               turno_descripcion = $2,
               etapa_actual = GREATEST(COALESCE(etapa_actual, 2), 2),
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(patch)]
        );

        await client.query(
          `UPDATE historial_fases_expediente
           SET estado_fase = CASE WHEN estado_fase = 'PENDIENTE' THEN 'EN_PROCESO' ELSE estado_fase END,
               fecha_inicio = COALESCE(fecha_inicio, NOW())
           WHERE expediente_id = $1 AND codigo_fase = 'ASIGNAR_Y_EVALUAR_JURADO'`,
          [expId]
        );

        const codigoStdRef = trJurRes.rows[0]?.codigo_std || meta.solicitud_jurado_fut_data?.codigo_fut || codigoProy;
        const notifId = `std-ui-comite-${expId}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codigoStdRef,
          origen_rol: 'Unidad de Investigación',
          origenRol: 'Unidad de Investigación',
          origen_nombre: 'Unidad de Investigación',
          destino_rol: 'Comité de Investigación',
          destinoRol: 'Comité de Investigación',
          tipo_documento: 'OFICIO',
          canal: 'STD',
          asunto: `Elevación de Expediente ${codigoProy} para Elección de Terna de Jurado`,
          mensaje: `La Unidad de Investigación elevó el proyecto ${codigoProy} ("${expRow.titulo_tesis}") al Comité de Investigación para designar Presidente, Secretario y Vocal.`,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Unidad de Investigación', 'Comité de Investigación', FALSE, $6::jsonb)`,
          [notifId, expId, codigoStdRef, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'ELEVAR_EXPEDIENTE_COMITE_JURADO', 'expedientes_titulacion', $3, $4, $5::jsonb)`,
          [
            actor.usuarioId,
            actor.rol,
            expId,
            auditSha256({ expId, nowIso, proveidoUi }),
            JSON.stringify({ codigo_proyecto: codigoProy, estado_eleccion_jurado: 'EN_COMITE_INVESTIGACION', turno_rol: 'Comité de Investigación' })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo: codigoProy,
          estado_eleccion_jurado: 'EN_COMITE_INVESTIGACION',
          turno_rol: 'Comité de Investigación'
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // =========================================================================
  // 7. POST /api/expedientes/:id/jurado/elegir-comite (Rol: Comité de Investigación)
  // =========================================================================
  router.post(
    '/expedientes/:id/jurado/elegir-comite',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      if (!matchesRolStrict(['Unidad de Investigación', 'Comité de Investigación', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          rolEsperado: 'Unidad de Investigación',
          error: `Permiso denegado (${actor.rol}): Solo la [Unidad de Investigación] está facultada para registrar la terna de Jurado Evaluador.`
        });
      }

      const id = String(req.params.id || '').trim();
      const body = req.body || {};
      const presIdInput = String(body.presidente_id || body.presidente?.id || '').trim();
      const secIdInput = String(body.secretario_id || body.secretario?.id || '').trim();
      const vocIdInput = String(body.vocal_id || body.vocal?.id || '').trim();
      const acc1IdInput = String(body.accesitario_1_id || body.accesitario?.id || '').trim();
      const acc2IdInput = String(body.accesitario_2_id || '').trim();
      const actaCriterio = String(
        body.acta_criterio_comite ||
          body.acuerdo ||
          'Terna elegida en sesión del Comité de Investigación verificando especialidad, disponibilidad y ausencia de conflicto con el asesor.'
      ).trim();
      const numeroActa = String(body.numero_acta || `ACTA-CI-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`).trim();

      if (!presIdInput || !secIdInput || !vocIdInput) {
        return res.status(400).json({
          ok: false,
          error: 'Debe seleccionar obligatoriamente Presidente, Secretario y Vocal para conformar la terna de jurado.'
        });
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, codigo_proyecto_institucional, titulo_tesis, asesor_id, coasesor_id,
                  estado_eleccion_jurado, datos_adicionales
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
        const codigoProy = expRow.codigo_proyecto_institucional || expId;
        const meta = expRow.datos_adicionales || {};

        const estadoJurActual = String(expRow.estado_eleccion_jurado || '');
        const futDerivadoAUi = Boolean(meta?.solicitud_jurado_fut_data?.derivado_a_ui);
        if (
          !['EN_UI', 'EN_COMITE_INVESTIGACION', 'EN_DECANATO_RD'].includes(estadoJurActual) &&
          !futDerivadoAUi
        ) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            rolEsperado: 'Mesa de Partes (STD)',
            error: `Candado de Jurado: Mesa de Partes debe derivar previamente el FUT de Solicitud de Jurado a la Unidad de Investigación (estado actual: ${estadoJurActual || 'NO_INICIADO'}).`
          });
        }

        const catalog = await buildEnrichedDocentesCatalog(client);
        const asesoresProyRes = await client
          .query('SELECT usuario_id, docente_id, nombres, apellido_paterno, apellido_materno FROM proyecto_asesores WHERE proyecto_id = $1', [expId])
          .catch(() => ({ rows: [] }));
        const prevJurRes = await client.query(
          'SELECT presidente_id, secretario_id, vocal_id FROM jurados_asignados WHERE expediente_id = $1 LIMIT 1',
          [expId]
        );
        const prevJurIds = new Set(
          [prevJurRes.rows[0]?.presidente_id, prevJurRes.rows[0]?.secretario_id, prevJurRes.rows[0]?.vocal_id].filter(Boolean)
        );

        const findDoc = (rawId: string) =>
          catalog.find((d: any) => d.id === rawId || d.usuario_id === rawId);

        const slotsToValidate: Array<{ cargo: string; rawId: string }> = [
          { cargo: 'Presidente', rawId: presIdInput },
          { cargo: 'Secretario', rawId: secIdInput },
          { cargo: 'Vocal', rawId: vocIdInput },
          ...(acc1IdInput ? [{ cargo: 'Accesitario 1', rawId: acc1IdInput }] : []),
          ...(acc2IdInput ? [{ cargo: 'Accesitario 2', rawId: acc2IdInput }] : [])
        ];

        const forbiddenAdvisorIds = new Set<string>(
          [
            expRow.asesor_id,
            expRow.coasesor_id,
            meta.asesor_id,
            meta.coasesor_id,
            ...asesoresProyRes.rows.flatMap((r: any) => [r.usuario_id, r.docente_id])
          ].filter(Boolean)
        );
        const forbiddenAdvisorNames = new Set<string>(
          [
            meta.asesor_nombre,
            meta.coasesor_nombre,
            ...asesoresProyRes.rows.map((r: any) => `${r.nombres || ''} ${r.apellido_paterno || ''} ${r.apellido_materno || ''}`)
          ]
            .map(normalizeNameSimple)
            .filter(Boolean)
        );

        const seenDocIds = new Set<string>();
        const resolvedDocs: Record<string, any> = {};

        for (const sl of slotsToValidate) {
          const doc = findDoc(sl.rawId);
          if (!doc) {
            await client.query('ROLLBACK');
            return res.status(400).json({
              ok: false,
              error: `El docente seleccionado para ${sl.cargo} ("${sl.rawId}") no existe en el catálogo docente UNDC.`
            });
          }
          if (seenDocIds.has(doc.id)) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Terna inválida: El docente "${doc.nombre}" no puede ocupar dos cargos simultáneamente en el mismo jurado.`
            });
          }
          seenDocIds.add(doc.id);

          const isAdvisorConflict =
            forbiddenAdvisorIds.has(doc.id) ||
            (doc.usuario_id && forbiddenAdvisorIds.has(doc.usuario_id)) ||
            forbiddenAdvisorNames.has(normalizeNameSimple(doc.nombre));
          if (isAdvisorConflict) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Impedimento Reglamentario (Art. 42): "${doc.nombre}" es Asesor o Coasesor de este proyecto y no puede integrar la terna de Jurado Evaluador.`
            });
          }

          if (sl.cargo === 'Presidente' && String(doc.categoria || '').toLowerCase() === 'auxiliar') {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Art. 25 Reglamento UNDC: "${doc.nombre}" posee categoría Auxiliar y no puede presidir el Jurado Evaluador.`
            });
          }

          if (!doc.disponible) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Docente no disponible: "${doc.nombre}" figura como NO DISPONIBLE (${doc.motivo_indisponibilidad || 'licencia/suspensión'}).`
            });
          }

          const alreadyAssignedHere = prevJurIds.has(doc.id) || (doc.usuario_id && prevJurIds.has(doc.usuario_id));
          const activeCount = alreadyAssignedHere ? Math.max(0, Number(doc.jurados_activos || 0) - 1) : Number(doc.jurados_activos || 0);
          if (!sl.cargo.startsWith('Accesitario') && activeCount >= Number(doc.tope_jurados || 5)) {
            await client.query('ROLLBACK');
            return res.status(409).json({
              ok: false,
              error: `Tope de carga alcanzado: "${doc.nombre}" ya cuenta con ${doc.jurados_activos}/${doc.tope_jurados} jurados activos.`
            });
          }

          resolvedDocs[sl.cargo] = doc;
        }

        const presDoc = resolvedDocs['Presidente'];
        const secDoc = resolvedDocs['Secretario'];
        const vocDoc = resolvedDocs['Vocal'];
        const acc1Doc = resolvedDocs['Accesitario 1'] || null;
        const acc2Doc = resolvedDocs['Accesitario 2'] || null;

        const nowIso = new Date().toISOString();
        const jurId = `jur-${expId}`;
        const jurJson = {
          id: jurId,
          expediente_id: expId,
          presidente_id: presDoc.usuario_id || presDoc.id,
          presidente_docente_id: presDoc.id,
          presidente_nombre: presDoc.nombre,
          secretario_id: secDoc.usuario_id || secDoc.id,
          secretario_docente_id: secDoc.id,
          secretario_nombre: secDoc.nombre,
          vocal_id: vocDoc.usuario_id || vocDoc.id,
          vocal_docente_id: vocDoc.id,
          vocal_nombre: vocDoc.nombre,
          accesitario_1_id: acc1Doc ? acc1Doc.usuario_id || acc1Doc.id : null,
          accesitario_1_nombre: acc1Doc ? acc1Doc.nombre : undefined,
          accesitario_2_id: acc2Doc ? acc2Doc.usuario_id || acc2Doc.id : null,
          accesitario_2_nombre: acc2Doc ? acc2Doc.nombre : undefined,
          dictamen_presidente: 'PENDIENTE',
          dictamen_secretario: 'PENDIENTE',
          dictamen_vocal: 'PENDIENTE',
          elegido_por_comite_usuario_id: actor.usuarioId,
          fecha_eleccion_comite: nowIso,
          acta_criterio_comite: actaCriterio,
          numero_acta_comite: numeroActa,
          enviado_a_decanato_en: nowIso
        };

        await client.query(
          `INSERT INTO jurados_asignados (
             id, expediente_id, presidente_id, secretario_id, vocal_id, accesitario_1_id, accesitario_2_id,
             dictamen_presidente, dictamen_secretario, dictamen_vocal,
             elegido_por_comite_usuario_id, fecha_eleccion_comite, acta_criterio_comite, enviado_a_decanato_en,
             datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDIENTE', 'PENDIENTE', 'PENDIENTE', $8, NOW(), $9, NOW(), $10::jsonb)
           ON CONFLICT (expediente_id) DO UPDATE SET
             presidente_id = EXCLUDED.presidente_id,
             secretario_id = EXCLUDED.secretario_id,
             vocal_id = EXCLUDED.vocal_id,
             accesitario_1_id = EXCLUDED.accesitario_1_id,
             accesitario_2_id = EXCLUDED.accesitario_2_id,
             elegido_por_comite_usuario_id = EXCLUDED.elegido_por_comite_usuario_id,
             fecha_eleccion_comite = NOW(),
             acta_criterio_comite = EXCLUDED.acta_criterio_comite,
             enviado_a_decanato_en = NOW(),
             datos_adicionales = EXCLUDED.datos_adicionales`,
          [
            jurId,
            expId,
            jurJson.presidente_id,
            jurJson.secretario_id,
            jurJson.vocal_id,
            jurJson.accesitario_1_id,
            jurJson.accesitario_2_id,
            actor.usuarioId,
            actaCriterio,
            JSON.stringify(jurJson)
          ]
        );

        const actaComiteData = {
          numero_acta: numeroActa,
          fecha_sesion: nowIso.slice(0, 10),
          expediente_id: expId,
          presidente: { id: presDoc.id, usuario_id: presDoc.usuario_id, nombre: presDoc.nombre, categoria: presDoc.categoria, renacyt: presDoc.es_renacyt },
          secretario: { id: secDoc.id, usuario_id: secDoc.usuario_id, nombre: secDoc.nombre, categoria: secDoc.categoria, renacyt: secDoc.es_renacyt },
          vocal: { id: vocDoc.id, usuario_id: vocDoc.usuario_id, nombre: vocDoc.nombre, categoria: vocDoc.categoria, renacyt: vocDoc.es_renacyt },
          ...(acc1Doc
            ? { accesitario: { id: acc1Doc.id, usuario_id: acc1Doc.usuario_id, nombre: acc1Doc.nombre, categoria: acc1Doc.categoria, renacyt: acc1Doc.es_renacyt } }
            : {}),
          acuerdo: actaCriterio,
          firma_presidente_comite: actor.email || 'Presidente del Comité de Investigación'
        };

        const turnoDesc = `Emitir y firmar la Resolución Decanal (RD) oficializando la terna de Jurado Evaluador elegida en ${numeroActa}.`;
        const expPatch = {
          acta_comite_data: actaComiteData,
          estado_eleccion_jurado: 'EN_DECANATO_RD',
          subactividad_etapa2: 'PENDIENTE_RD_JURADO',
          turno_rol: 'Decanato',
          turno_descripcion: turnoDesc,
          comentarios_recientes: `Terna de Jurado elegida por el Comité de Investigación (${numeroActa}) y enviada a Decanato para emisión de RD.`
        };

        await client.query(
          `UPDATE expedientes_titulacion
           SET estado_eleccion_jurado = 'EN_DECANATO_RD',
               turno_rol = 'Decanato',
               turno_descripcion = $2,
               datos_adicionales = datos_adicionales || $3::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, turnoDesc, JSON.stringify(expPatch)]
        );

        const notifId = `std-comite-dec-${expId}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codigoProy,
          origen_rol: 'Comité de Investigación',
          origenRol: 'Comité de Investigación',
          origen_nombre: 'Comité de Investigación',
          destino_rol: 'Decanato',
          destinoRol: 'Decanato',
          tipo_documento: 'ACTA',
          canal: 'STD',
          asunto: `Propuesta de Terna de Jurado (${numeroActa}) — Proyecto ${codigoProy}`,
          mensaje: `El Comité de Investigación eligió la terna de Jurado Evaluador: Presidente ${presDoc.nombre}, Secretario ${secDoc.nombre}, Vocal ${vocDoc.nombre}. Se eleva a Decanato para emisión de Resolución Decanal.`,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Comité de Investigación', 'Decanato', FALSE, $6::jsonb)`,
          [notifId, expId, codigoProy, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'ELEGIR_TERNA_JURADO_COMITE', 'jurados_asignados', $3, $4, $5::jsonb)`,
          [
            actor.usuarioId,
            actor.rol,
            jurId,
            auditSha256({ jurId, pres: presDoc.id, sec: secDoc.id, voc: vocDoc.id, nowIso }),
            JSON.stringify({
              expediente_id: expId,
              codigo_proyecto: codigoProy,
              numero_acta: numeroActa,
              presidente: presDoc.nombre,
              secretario: secDoc.nombre,
              vocal: vocDoc.nombre,
              turno_rol: 'Decanato'
            })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo: codigoProy,
          estado_eleccion_jurado: 'EN_DECANATO_RD',
          turno_rol: 'Decanato',
          jurado: jurJson,
          acta_comite: actaComiteData
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  // =========================================================================
  // 8. POST /api/expedientes/:id/jurado/emitir-rd (Rol: Decanato — Compuerta Estricta)
  // =========================================================================
  router.post(
    '/expedientes/:id/jurado/emitir-rd',
    verifyMutationAuthMiddleware,
    async (req: Request, res: Response) => {
      const actor = (req as any).auditActor;
      if (!matchesRolStrict(['Decanato', 'SISTEMA'], actor.rol)) {
        return res.status(403).json({
          ok: false,
          rolEsperado: 'Decanato',
          error: `Permiso denegado (${actor.rol}): Solo [Decanato] puede emitir y firmar la Resolución Decanal de Jurado Evaluador.`
        });
      }

      const id = String(req.params.id || '').trim();
      const body = req.body || {};

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const expRes = await client.query(
          `SELECT id, tesista_id, codigo_proyecto_institucional, titulo_tesis, estado_eleccion_jurado, datos_adicionales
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
        const codigoProy = expRow.codigo_proyecto_institucional || expId;
        const meta = expRow.datos_adicionales || {};

        // COMPUERTA ESTRICTA: Decanato bloqueado si el Comité de Investigación NO ha elegido la terna
        if (expRow.estado_eleccion_jurado !== 'EN_DECANATO_RD') {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            rolEsperado: 'Comité de Investigación',
            error: `Compuerta Estricta Decanato: No se puede emitir la RD de Jurado mientras el Comité de Investigación no haya elegido y remitido la terna (estado actual: ${expRow.estado_eleccion_jurado || 'NO_INICIADO'}).`
          });
        }

        const jurRes = await client.query('SELECT * FROM jurados_asignados WHERE expediente_id = $1 LIMIT 1', [expId]);
        if (jurRes.rowCount === 0 || !jurRes.rows[0].presidente_id) {
          await client.query('ROLLBACK');
          return res.status(409).json({
            ok: false,
            error: 'No existe terna registrada por el Comité de Investigación en jurados_asignados.'
          });
        }
        const jurRow = jurRes.rows[0];
        const jd = jurRow.datos_adicionales || {};

        const anio = new Date().getFullYear();
        const numeroResolucion = String(
          body.numero_resolucion || `RD-N°-${String(Math.floor(1000 + Math.random() * 9000))}-${anio}-UNDC/FI`
        ).trim();
        const firmante = String(body.firmante || 'Dr. Fernando Morales Bustamante — Decano de la Facultad de Ingeniería');
        const nowIso = new Date().toISOString();

        const ahoraRd = new Date();
        const mesesEsRd = [
          'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
          'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
        ];
        const fechaLargaRd = `${String(ahoraRd.getDate()).padStart(2, '0')} de ${mesesEsRd[ahoraRd.getMonth()]} de ${ahoraRd.getFullYear()}`;
        const decanoLimpio = firmante.split('—')[0].trim() || 'Dr. Carlos Alcides Almidón Ortiz';

        const pdfBufferRd = generarPdfResolucionJuradoOficialBuffer({
          numeroResolucion,
          fechaStr: fechaLargaRd,
          decanoNombre: decanoLimpio,
          directorUiNombre: String(body.director_ui || meta?.director_ui_nombre || 'Dra. Elizabeth Ramos Huamán'),
          informeTecnicoNro: meta?.informe_tecnico_asesor?.numero || `084-${anio}-UNDC/VRA/DFI/UIFI`,
          informeComiteNro: jd.numero_acta_comite || `028-${anio}-UNDC/VRA/DFI/UIFI-CI`,
          rdAsesorNro: expRow.resolucion_asesor_nro || meta?.resolucion_asesor_nro || `078-${anio}-UNDC/VRA/DFI`,
          fechaRdAsesorStr: fechaLargaRd,
          tesistaNombre: meta.coautor_nombre
            ? `${meta.tesista_nombre || 'Tesista UNDC'} y ${meta.coautor_nombre}`
            : (meta.tesista_nombre || 'Tesista UNDC'),
          asesorNombre: meta.asesor_nombre || 'Docente Asesor UNDC',
          coasesorNombre: meta.coasesor_nombre || undefined,
          tituloProyecto: expRow.titulo_tesis || meta.titulo || 'Proyecto de Investigación UNDC',
          escuelaProfesional: expRow.escuela_profesional || meta.escuela_profesional || 'Ingeniería de Sistemas',
          presidenteNombre: jd.presidente_nombre || jurRow.presidente_id || 'Presidente Designado',
          secretarioNombre: jd.secretario_nombre || jurRow.secretario_id || 'Secretario Designado',
          vocalNombre: jd.vocal_nombre || jurRow.vocal_id || 'Vocal Designado',
          accesitario1Nombre: jd.accesitario_1_nombre || jd.accesitario1_nombre || jd.accesitario_nombre || '',
          accesitario2Nombre: jd.accesitario_2_nombre || jd.accesitario2_nombre || undefined
        });

        const safeBase = `RD_Jurado_${numeroResolucion.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const rdFilename = `${Date.now()}_${safeBase}.pdf`;
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
        fs.writeFileSync(path.join(uploadsDir, rdFilename), pdfBufferRd);
        const rdSha256 = crypto.createHash('sha256').update(pdfBufferRd).digest('hex');
        const savedRd = { filename: rdFilename, sha256: rdSha256, buffer: pdfBufferRd };
        const hostHeader = req.get('host') || `localhost:${port}`;
        const protocol = req.protocol || 'http';
        const rdUrl = `${protocol}://${hostHeader}/api/files/${encodeURIComponent(savedRd.filename)}`;

        const resRowId = `${expId}__paso-d2`;
        await client.query(
          `INSERT INTO resoluciones_firmadas_decanato (
             id, paso_id, expediente_id, numero_resolucion, codigo_expediente, firmante,
             hash_digital, archivo_pdf_url, hash_pdf_sha256, datos_adicionales
           ) VALUES ($1, 'paso-d2', $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
           ON CONFLICT (id) DO UPDATE SET
             numero_resolucion = EXCLUDED.numero_resolucion,
             archivo_pdf_url = EXCLUDED.archivo_pdf_url,
             hash_pdf_sha256 = EXCLUDED.hash_pdf_sha256,
             datos_adicionales = EXCLUDED.datos_adicionales`,
          [
            resRowId,
            expId,
            numeroResolucion,
            codigoProy,
            firmante,
            `SHA256:${savedRd.sha256.slice(0, 16).toUpperCase()}`,
            rdUrl,
            savedRd.sha256,
            JSON.stringify({ id: resRowId, expedienteId: expId, numero_resolucion: numeroResolucion, archivoPdfUrl: rdUrl })
          ]
        );

        await client.query(
          `INSERT INTO documentos_expediente (
             id, expediente_id, tipo_documento, nombre_archivo, archivo_url, hash_sha256,
             tamano_bytes, obligatorio, estado_verificacion, datos_adicionales, updated_at
           ) VALUES ($1, $2, 'RESOLUCION_JURADO', $3, $4, $5, $6, TRUE, 'VERIFICADO', $7::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET
             archivo_url = EXCLUDED.archivo_url,
             nombre_archivo = EXCLUDED.nombre_archivo,
             hash_sha256 = EXCLUDED.hash_sha256,
             updated_at = NOW()`,
          [
            `doc-${expId}-RESOLUCION_JURADO`,
            expId,
            savedRd.filename,
            rdUrl,
            savedRd.sha256,
            savedRd.buffer.length,
            JSON.stringify({ tipo_documento: 'RESOLUCION_JURADO', numero_resolucion: numeroResolucion, archivo_url: rdUrl })
          ]
        );

        await client.query(
          `UPDATE jurados_asignados
           SET fecha_designacion = NOW(),
               fecha_limite_inhibicion_5_dias = NOW() + interval '5 days',
               fecha_limite_15_dias = NOW() + interval '15 days',
               datos_adicionales = datos_adicionales || $2::jsonb
           WHERE expediente_id = $1`,
          [expId, JSON.stringify({ resolucion_jurado: numeroResolucion, rd_jurado_url: rdUrl, fecha_designacion: nowIso })]
        );

        const turnoDesc = `Evaluar el Anteproyecto de Tesis y emitir dictamen individual en base a la ${numeroResolucion} (3 miembros del Jurado Evaluador).`;
        const rdData = {
          numero_resolucion: numeroResolucion,
          fecha_emision: nowIso.slice(0, 10),
          archivo_pdf_url: rdUrl,
          hash_sha256: savedRd.sha256,
          firmado_por: firmante
        };
        const turnoDescUi = `Recepcionar la ${numeroResolucion} emitida por Decanato y remitir de oficio el proyecto a los 3 Jurados Evaluadores (Etapa 3).`;
        const expPatch = {
          resolucion_jurado_nro: numeroResolucion,
          resolucion_jurados_data: rdData,
          estado_eleccion_jurado: 'JURADO_DESIGNADO',
          turno_rol: 'Unidad de Investigación',
          turno_descripcion: turnoDescUi,
          etapa_actual: 2,
          subactividad_etapa2: 'NOTIFICACION_JURADOS_ETAPA3',
          comentarios_recientes: `Resolución Decanal ${numeroResolucion} emitida por Decanato y remitida a la Unidad de Investigación para recepción y envío de oficio a los jurados.`
        };

        await client.query(
          `UPDATE expedientes_titulacion
           SET resolucion_jurado_nro = $2,
               estado_eleccion_jurado = 'JURADO_DESIGNADO',
               turno_rol = 'Unidad de Investigación',
               turno_descripcion = $3,
               etapa_actual = GREATEST(COALESCE(etapa_actual, 2), 2),
               datos_adicionales = datos_adicionales || $4::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [expId, numeroResolucion, turnoDescUi, JSON.stringify(expPatch)]
        );

        const notifId = `std-rd-jur-${expId}-${Date.now()}`;
        const notifObj = {
          id: notifId,
          expediente_id: expId,
          codigo_std: codigoProy,
          origen_rol: 'Decanato',
          origenRol: 'Decanato',
          origen_nombre: firmante,
          destino_rol: 'Unidad de Investigación',
          destinoRol: 'Unidad de Investigación',
          tipo_documento: 'RESOLUCION',
          canal: 'STD',
          asunto: `${numeroResolucion} — Designación de Jurado Evaluador (${codigoProy})`,
          mensaje: `Decanato emitió la ${numeroResolucion} oficializando a los 3 Jurados Evaluadores del proyecto ${codigoProy}. La Unidad de Investigación debe recepcionarla y remitir de oficio el proyecto a los jurados.`,
          fecha: nowIso,
          leido: false,
          leidoPorDestino: false,
          prioridad: 'ALTA'
        };
        await client.query(
          `INSERT INTO tramites_std_notificaciones (
             id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, leido, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, 'Decanato', 'Unidad de Investigación', FALSE, $6::jsonb)`,
          [notifId, expId, codigoProy, notifObj.asunto, notifObj.mensaje, JSON.stringify(notifObj)]
        );

        await client.query(
          `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
           VALUES ($1, $2, 'EMITIR_RD_JURADO_DECANATO', 'resoluciones_firmadas_decanato', $3, $4, $5::jsonb)`,
          [
            actor.usuarioId,
            actor.rol,
            resRowId,
            savedRd.sha256,
            JSON.stringify({ expediente_id: expId, numero_resolucion: numeroResolucion, rd_url: rdUrl, turno_rol: 'Unidad de Investigación' })
          ]
        );

        await client.query('COMMIT');
        return res.json({
          ok: true,
          expediente_id: expId,
          codigo: codigoProy,
          numero_resolucion: numeroResolucion,
          archivo_pdf_url: rdUrl,
          filename: savedRd.filename,
          estado_eleccion_jurado: 'JURADO_DESIGNADO',
          turno_rol: 'Jurado Evaluador'
        });
      } catch (err: any) {
        await client.query('ROLLBACK').catch(() => {});
        return res.status(500).json({ ok: false, error: err.message });
      } finally {
        client.release();
      }
    }
  );

  return router;
}
