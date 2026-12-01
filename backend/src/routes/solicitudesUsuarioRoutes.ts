import { Request, Response, NextFunction, Router } from 'express';
import { Pool } from 'pg';
import crypto from 'crypto';
import net from 'net';
import tls from 'tls';
import { generarCodigoStdInternoTransaccional } from '../services/proyectosService';
import {
  buildCargoSolicitudUsuarioPdfSpec,
  saveGeneratedPdfToUploads
} from '../utils/pdfGenerator';
import { validateAndSavePdfBuffer } from '../utils/uploadHelper';
import {
  allocateUniqueUsername,
  generateInstitutionalUsernameBase
} from '../seed';

export interface SolicitudesUsuarioRouterDeps {
  pool: Pool;
  targetDbName: string;
  uploadsDir: string;
  port: number;
  jwtSecret: string;
  verifyMutationAuthMiddleware: (req: Request, res: Response, next: NextFunction) => any;
  extractVerifiedTokenPayload: (req: Request) => { sub: string; email: string; rol: string } | null;
  signAuthToken: (user: { id: string; email: string; rol: string }) => string;
  hashPasswordScrypt: (plainPassword: string, existingSalt?: string) => string;
  sanitizeUserRecord: (u: any) => any;
}

interface GooglePrefillPayload {
  email: string;
  google_sub: string;
  nombre_google: string;
  exp: number;
}

function sha256Hex(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function isRoleMatch(expectedRoles: string[], actualRol?: string | null): boolean {
  const norm = String(actualRol || '').toLowerCase().trim();
  if (!norm) return false;
  if (norm === 'sistema') return true;
  return expectedRoles.some(target => {
    const t = target.toLowerCase().trim();
    return t === norm;
  });
}

function signGooglePrefillToken(payload: Omit<GooglePrefillPayload, 'exp'>, secret: string): string {
  const full: GooglePrefillPayload = {
    ...payload,
    exp: Date.now() + 15 * 60 * 1000 // 15 minutos
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', `${secret}::google-prefill`).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyGooglePrefillToken(token: string, secret: string): GooglePrefillPayload | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.trim().split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', `${secret}::google-prefill`).update(body).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as GooglePrefillPayload;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.email || !parsed.google_sub) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function generateSecureTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const bytes = crypto.randomBytes(8);
  const p1 = upper[bytes[0] % upper.length];
  const p2 = lower[bytes[1] % lower.length];
  const p3 = lower[bytes[2] % lower.length];
  const p4 = upper[bytes[3] % upper.length];
  const d1 = digits[bytes[4] % digits.length];
  const d2 = digits[bytes[5] % digits.length];
  const d3 = digits[bytes[6] % digits.length];
  const d4 = bytes[7] % 2 === 0 ? '#' : '!';
  return `Undc${p1}${p2}${p3}${p4}${d1}${d2}${d3}${d4}`;
}

async function trySendWelcomeSmtpEmail(params: {
  toEmail: string;
  fullName: string;
  username: string;
  tempPassword: string;
  codigoStd?: string | null;
}): Promise<{ sent: boolean; detail: string }> {
  const host = String(process.env.SMTP_HOST || '').trim();
  const port = parseInt(String(process.env.SMTP_PORT || '587'), 10) || 587;
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();

  if (!host || !user || !pass) {
    return {
      sent: false,
      detail: 'Variables SMTP no configuradas en este entorno. Puede copiar o descargar la constancia de credenciales.'
    };
  }

  return new Promise(resolve => {
    let settled = false;
    const finish = (sent: boolean, detail: string, sock?: net.Socket | tls.TLSSocket) => {
      if (settled) return;
      settled = true;
      try {
        sock?.destroy();
      } catch {
        // ignore
      }
      resolve({ sent, detail });
    };

    const timeout = setTimeout(() => {
      finish(false, 'Tiempo de espera agotado al conectar con el servidor SMTP.');
    }, 6000);

    const subject = `Bienvenido(a) a INGENIA UNDC — Credenciales de Acceso (${params.username})`;
    const bodyLines = [
      `Estimado(a) ${params.fullName}:`,
      '',
      `Su solicitud de acceso${params.codigoStd ? ` (${params.codigoStd})` : ''} ha sido aprobada por la Unidad de Investigación de la Universidad Nacional de Cañete.`,
      '',
      'Credenciales institucionales de acceso a INGENIA UNDC:',
      `  • Usuario: ${params.username}`,
      `  • Correo vinculado: ${params.toEmail}`,
      `  • Contraseña temporal: ${params.tempPassword}`,
      '',
      'En su primer ingreso con contraseña temporal se le solicitará definir una contraseña personal.',
      'Asimismo, su cuenta ya se encuentra habilitada para ingresar directamente mediante el botón "Acceder con Google".',
      '',
      'Atentamente,',
      'Unidad de Investigación — Universidad Nacional de Cañete (UNDC)'
    ].join('\r\n');

    const rawMail = [
      `From: "INGENIA UNDC" <${user}>`,
      `To: <${params.toEmail}>`,
      `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf-8').toString('base64')}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      bodyLines,
      '.',
      ''
    ].join('\r\n');

    const runSmtpCommands = (socket: net.Socket | tls.TLSSocket) => {
      const steps: Array<{ send?: string; expectPrefix: string }> = [
        { expectPrefix: '220' },
        { send: `EHLO undc.edu.pe\r\n`, expectPrefix: '250' },
        { send: `AUTH LOGIN\r\n`, expectPrefix: '334' },
        { send: `${Buffer.from(user).toString('base64')}\r\n`, expectPrefix: '334' },
        { send: `${Buffer.from(pass).toString('base64')}\r\n`, expectPrefix: '235' },
        { send: `MAIL FROM:<${user}>\r\n`, expectPrefix: '250' },
        { send: `RCPT TO:<${params.toEmail}>\r\n`, expectPrefix: '250' },
        { send: `DATA\r\n`, expectPrefix: '354' },
        { send: `${rawMail}\r\n`, expectPrefix: '250' },
        { send: `QUIT\r\n`, expectPrefix: '221' }
      ];
      let idx = 0;
      let buffer = '';

      socket.on('data', chunk => {
        buffer += chunk.toString('utf-8');
        const lines = buffer.split('\r\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line || (line.length >= 4 && line[3] === '-')) continue;
          const current = steps[idx];
          if (!current) continue;
          if (!line.startsWith(current.expectPrefix)) {
            clearTimeout(timeout);
            finish(false, `Respuesta SMTP inesperada: ${line}`, socket);
            return;
          }
          idx += 1;
          if (idx >= steps.length) {
            clearTimeout(timeout);
            finish(true, 'Correo de bienvenida enviado correctamente.', socket);
            return;
          }
          const nextStep = steps[idx];
          if (nextStep?.send) {
            socket.write(nextStep.send);
          }
        }
      });

      socket.on('error', err => {
        clearTimeout(timeout);
        finish(false, `No se pudo enviar por SMTP: ${err.message}`, socket);
      });
    };

    try {
      const sock =
        port === 465
          ? tls.connect({ host, port, rejectUnauthorized: false })
          : net.createConnection({ host, port });
      runSmtpCommands(sock);
    } catch (err: any) {
      clearTimeout(timeout);
      finish(false, `Error al iniciar conexión SMTP: ${err?.message || 'desconocido'}`);
    }
  });
}

function mapSolicitudRow(row: any) {
  const meta = row.datos_adicionales || {};
  return {
    id: row.id,
    codigo_std: row.codigo_std || meta.codigo_std || null,
    dni_codigo: row.dni_codigo || meta.tesista_dni || meta.dni_codigo || '',
    nombres: meta.nombres || '',
    apellido_paterno: meta.apellido_paterno || '',
    apellido_materno: meta.apellido_materno || '',
    nombres_apellidos: row.nombres_apellidos || meta.tesista_nombre || '',
    email_institucional: row.email_institucional || meta.tesista_email || '',
    celular: row.celular || meta.celular || '',
    escuela_profesional: row.escuela_profesional || meta.escuela_profesional || '',
    facultad: meta.facultad || 'Universidad Nacional de Cañete',
    google_verificado: Boolean(row.google_verificado || meta.google_verificado),
    sustento_pdf_url: row.sustento_pdf_url || meta.sustento_pdf_url || meta.documento_sustento_url || null,
    sustento_nombre: meta.sustento_nombre || meta.documento_sustento_nombre || 'Sustento_Academico.pdf',
    cargo_pdf_url: row.cargo_pdf_url || meta.cargo_pdf_url || null,
    estado: row.estado || 'PENDIENTE',
    estado_flujo: row.estado_flujo || 'EN_MESA_PARTES',
    motivo_observacion: row.motivo_observacion || meta.motivo_observacion || null,
    usuario_creado_id: row.usuario_creado_id || meta.usuario_creado_id || null,
    username_generado: meta.username_generado || null,
    derivado_por_usuario_id: row.derivado_por_usuario_id || null,
    fecha_solicitud: row.fecha_solicitud || meta.fecha_solicitud || null,
    fecha_derivacion: row.fecha_derivacion || null,
    aprobado_por_usuario_id: row.aprobado_por_usuario_id || null,
    fecha_aprobacion: row.fecha_aprobacion || null
  };
}

export function createSolicitudesUsuarioRouter(deps: SolicitudesUsuarioRouterDeps): Router {
  const router = Router();
  const {
    pool,
    uploadsDir,
    port,
    jwtSecret,
    verifyMutationAuthMiddleware,
    extractVerifiedTokenPayload,
    signAuthToken,
    hashPasswordScrypt,
    sanitizeUserRecord
  } = deps;

  // ===========================================================================
  // 1. POST /api/auth/google — Verificación oficial de Google ID Token
  //    REGLA DE SEGURIDAD: NUNCA auto-crea usuarios en `usuarios`.
  // ===========================================================================
  router.post('/auth/google', async (req: Request, res: Response) => {
    const credential = String(req.body?.credential || '').trim();
    if (!credential) {
      return res.status(400).json({ ok: false, error: 'Se requiere el token de identidad de Google (credential).' });
    }

    const expectedClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!expectedClientId) {
      return res.status(503).json({
        ok: false,
        error: 'El inicio de sesión con Google requiere configurar GOOGLE_CLIENT_ID en el entorno del servidor.'
      });
    }

    try {
      const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
      const googleRes = await fetch(verifyUrl);
      if (!googleRes.ok) {
        return res.status(401).json({ ok: false, error: 'No se pudo validar la credencial de Google.' });
      }
      const tokenInfo = (await googleRes.json()) as Record<string, any>;

      if (String(tokenInfo.aud || '') !== expectedClientId) {
        return res.status(401).json({
          ok: false,
          error: 'El token de Google no corresponde al cliente autorizado de INGENIA UNDC.'
        });
      }
      if (String(tokenInfo.email_verified) !== 'true' || !tokenInfo.email || !tokenInfo.sub) {
        return res.status(401).json({
          ok: false,
          error: 'La cuenta de Google debe contar con un correo electrónico verificado.'
        });
      }

      const googleEmail = String(tokenInfo.email).trim().toLowerCase();
      const googleSub = String(tokenInfo.sub).trim();
      const googleName = String(tokenInfo.name || '').trim();
      const givenName = String(tokenInfo.given_name || '').trim();
      const familyName = String(tokenInfo.family_name || '').trim();

      const client = await pool.connect();
      try {
        // 1) Buscar en `usuarios` (SOLO usuarios ya aprobados/registrados)
        const userRes = await client.query(
          `SELECT id, username, nombres_apellidos, codigo_dni, email, google_sub, rol,
                  escuela_profesional, debe_cambiar_clave, debe_cambiar_password, activo, datos_adicionales
           FROM usuarios
           WHERE google_sub = $1 OR LOWER(email) = LOWER($2)
           LIMIT 1`,
          [googleSub, googleEmail]
        );

        if (userRes.rows.length > 0) {
          const matched = userRes.rows[0];
          if (matched.activo === false) {
            return res.status(403).json({
              ok: false,
              error: 'Su cuenta institucional se encuentra inactiva. Comuníquese con la Unidad de Investigación.'
            });
          }

          if (!matched.google_sub) {
            await client.query(
              `UPDATE usuarios
               SET google_sub = $1,
                   datos_adicionales = COALESCE(datos_adicionales, '{}'::jsonb) || jsonb_build_object('google_sub', $2::text)
               WHERE id = $3`,
              [googleSub, googleSub, matched.id]
            );
          }

          const rawUser = {
            ...(matched.datos_adicionales || {}),
            id: matched.id,
            username: matched.username || matched.datos_adicionales?.username || undefined,
            nombre: matched.nombres_apellidos || matched.datos_adicionales?.nombre,
            email: matched.email,
            rol: matched.rol,
            dni: matched.codigo_dni,
            escuela_profesional: matched.escuela_profesional || matched.datos_adicionales?.escuela_profesional,
            // Si ingresa con su cuenta Google verificada no bloqueamos por clave temporal
            debe_cambiar_clave: false,
            debe_cambiar_password: false
          };
          const safeUser = sanitizeUserRecord(rawUser);
          const token = signAuthToken({
            id: matched.id,
            email: matched.email,
            rol: matched.rol
          });

          const auditHash = sha256Hex({ action: 'LOGIN_GOOGLE', userId: matched.id, ts: Date.now() });
          await client.query(
            `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
             VALUES ($1, $2, $3, 'usuarios', $4, $5, $6)`,
            [
              matched.id,
              matched.rol,
              'LOGIN_GOOGLE_AUTENTICADO',
              matched.id,
              auditHash,
              JSON.stringify({ email: matched.email, google_sub: googleSub, timestamp: new Date().toISOString() })
            ]
          );

          return res.json({
            ok: true,
            status: 'AUTHENTICATED',
            token,
            user: safeUser
          });
        }

        // 2) No existe en `usuarios`: consultar `solicitudes_usuario_gedipi`
        const solRes = await client.query(
          `SELECT id, codigo_std, estado, estado_flujo, motivo_observacion, cargo_pdf_url, nombres_apellidos
           FROM solicitudes_usuario_gedipi
           WHERE (LOWER(email_institucional) = LOWER($1) OR (google_sub IS NOT NULL AND google_sub = $2))
             AND estado_flujo IN ('EN_MESA_PARTES', 'DERIVADO_A_UI', 'OBSERVADO_STD')
           ORDER BY fecha_solicitud DESC
           LIMIT 1`,
          [googleEmail, googleSub]
        );

        if (solRes.rows.length > 0) {
          const sol = solRes.rows[0];
          return res.json({
            ok: true,
            status: 'SOLICITUD_EN_TRAMITE',
            id: sol.id,
            codigo_std: sol.codigo_std,
            estado_flujo: sol.estado_flujo,
            motivo_observacion: sol.motivo_observacion || null,
            cargo_pdf_url: sol.cargo_pdf_url || null,
            nombres_apellidos: sol.nombres_apellidos
          });
        }

        // 3) No tiene solicitud activa: emitir token corto de prellenado verificado (15 min)
        const googlePrefillToken = signGooglePrefillToken(
          {
            email: googleEmail,
            google_sub: googleSub,
            nombre_google: googleName
          },
          jwtSecret
        );

        return res.json({
          ok: true,
          status: 'REQUIERE_SOLICITUD',
          email: googleEmail,
          nombre_google: googleName,
          given_name: givenName,
          family_name: familyName,
          google_sub: googleSub,
          googlePrefillToken
        });
      } finally {
        client.release();
      }
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Error al verificar sesión con Google.' });
    }
  });

  // ===========================================================================
  // 2. POST /api/auth/solicitar-cuenta — Ingreso público por Mesa de Partes
  // ===========================================================================
  router.post('/auth/solicitar-cuenta', async (req: Request, res: Response) => {
    const body = req.body || {};

    const dniCodigo = String(body.dni_codigo || body.tesista_dni || body.tesista_codigo || '').trim();
    const apellidoPaterno = String(body.apellido_paterno || '').trim();
    const apellidoMaterno = String(body.apellido_materno || '').trim();
    const nombres = String(body.nombres || '').trim();
    const nombresApellidos =
      nombres && apellidoPaterno
        ? [nombres, apellidoPaterno, apellidoMaterno].filter(Boolean).join(' ').trim()
        : String(body.nombres_apellidos || body.tesista_nombre || '').trim();

    // Acepta cualquier correo electrónico válido (Gmail personal, Outlook o institucional @undc.edu.pe)
    let emailInstitucional = String(
      body.email_institucional || body.email || body.tesista_email || ''
    )
      .trim()
      .toLowerCase();
    const celular = String(body.celular || '').trim();
    const escuelaProfesional = String(body.escuela_profesional || '').trim();
    const facultad = String(body.facultad || 'Universidad Nacional de Cañete').trim();
    const googlePrefillToken = String(body.googlePrefillToken || '').trim();

    let googleSub: string | null = null;
    let googleVerificado = false;

    if (googlePrefillToken) {
      const verifiedGoogle = verifyGooglePrefillToken(googlePrefillToken, jwtSecret);
      if (!verifiedGoogle) {
        return res.status(400).json({
          ok: false,
          error: 'La verificación de Google expiró o no es válida. Vuelva a pulsar "Acceder con Google".'
        });
      }
      emailInstitucional = verifiedGoogle.email.toLowerCase();
      googleSub = verifiedGoogle.google_sub;
      googleVerificado = true;
    }

    if (!dniCodigo || !nombresApellidos || !emailInstitucional || !escuelaProfesional) {
      return res.status(400).json({
        ok: false,
        error: 'Complete DNI, nombres y apellidos, correo electrónico y escuela profesional.'
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(emailInstitucional)) {
      return res.status(400).json({
        ok: false,
        error: 'Ingrese una dirección de correo electrónico válida (ej. usuario@gmail.com o correo@undc.edu.pe).'
      });
    }

    // Validar y almacenar el PDF obligatorio de sustento (F.U.T. / constancia)
    const reqProtocol = req.protocol || 'http';
    const reqHost = req.get('host') || `localhost:${port}`;
    const rawPdfBase64 = String(
      body.sustento_pdf_base64 || body.contentBase64 || body.archivo_sustento?.contentBase64 || ''
    ).trim();
    let sustentoPdfUrl = String(body.sustento_pdf_url || body.documento_sustento_url || '').trim();
    let sustentoNombre = String(
      body.sustento_nombre || body.archivo_sustento?.nombre_archivo || body.documento_sustento_nombre || `Sustento_${dniCodigo}.pdf`
    ).trim();
    let sustentoHash = String(body.documento_sustento_hash || '').trim();

    if (rawPdfBase64) {
      const cleanB64 = rawPdfBase64.includes('base64,') ? rawPdfBase64.split('base64,')[1] : rawPdfBase64;
      const pdfBuf = Buffer.from(cleanB64, 'base64');
      const savedPdf = validateAndSavePdfBuffer({
        filename: sustentoNombre.toLowerCase().endsWith('.pdf') ? sustentoNombre : `${sustentoNombre}.pdf`,
        buffer: pdfBuf,
        mimeType: 'application/pdf',
        reqProtocol,
        reqHost
      });
      if (!savedPdf.ok || !savedPdf.url) {
        return res.status(400).json({
          ok: false,
          error: savedPdf.error || 'El documento de sustento debe ser un archivo PDF válido.'
        });
      }
      sustentoPdfUrl = savedPdf.url;
      sustentoHash = savedPdf.hashSha256 || sha256Hex(pdfBuf);
    }

    if (!sustentoPdfUrl) {
      return res.status(400).json({
        ok: false,
        error: 'Es obligatorio adjuntar el archivo PDF de sustento (F.U.T. o constancia de matrícula/egresado).'
      });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1) Validar que DNI y correo no existan ya en `usuarios`
      const dupUserRes = await client.query(
        `SELECT id, email, codigo_dni
         FROM usuarios
         WHERE LOWER(email) = LOWER($1) OR LOWER(codigo_dni) = LOWER($2)
         LIMIT 1`,
        [emailInstitucional, dniCodigo]
      );
      if (dupUserRes.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: 'El DNI o correo electrónico ingresado ya cuenta con un usuario activo en INGENIA UNDC.'
        });
      }

      // 2) Validar que no tenga otra solicitud pendiente en trámite
      const dupSolRes = await client.query(
        `SELECT id, codigo_std, estado_flujo
         FROM solicitudes_usuario_gedipi
         WHERE (LOWER(email_institucional) = LOWER($1) OR LOWER(dni_codigo) = LOWER($2))
           AND estado_flujo IN ('EN_MESA_PARTES', 'DERIVADO_A_UI', 'OBSERVADO_STD')
         ORDER BY fecha_solicitud DESC
         LIMIT 1`,
        [emailInstitucional, dniCodigo]
      );
      if (dupSolRes.rows.length > 0) {
        const existing = dupSolRes.rows[0];
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          codigo_std: existing.codigo_std,
          estado_flujo: existing.estado_flujo,
          error: `Ya existe una solicitud en trámite (${existing.codigo_std || existing.id}) para este DNI o correo.`
        });
      }

      // 3) Generar correlativo oficial STD-2026-XXXXX en transacción
      const nowIso = new Date().toISOString();
      const { codigoStd } = await generarCodigoStdInternoTransaccional(client, new Date().getFullYear());
      const solicitudId = `sol-gedipi-${codigoStd.toLowerCase()}-${crypto.randomBytes(2).toString('hex')}`;

      // 4) Generar Cargo_Solicitud_Usuario_<STD>.pdf
      const cargoSpec = buildCargoSolicitudUsuarioPdfSpec({
        codigoStd,
        dniCodigo,
        nombresApellidos,
        emailInstitucional,
        celular,
        escuelaProfesional,
        googleVerificado,
        sustentoNombre,
        sustentoHashSha256: sustentoHash,
        fechaRecepcionIso: nowIso
      });
      const savedCargo = saveGeneratedPdfToUploads(uploadsDir, `Cargo_Solicitud_Usuario_${codigoStd}`, cargoSpec);
      const cargoPdfUrl = `${reqProtocol}://${reqHost}/api/files/${encodeURIComponent(savedCargo.filename)}`;

      const datosAdicionales = {
        id: solicitudId,
        codigo_std: codigoStd,
        tesista_nombre: nombresApellidos,
        nombres,
        apellido_paterno: apellidoPaterno,
        apellido_materno: apellidoMaterno,
        tesista_email: emailInstitucional,
        tesista_dni: dniCodigo,
        tesista_codigo: dniCodigo,
        celular,
        facultad,
        escuela_profesional: escuelaProfesional,
        google_verificado: googleVerificado,
        documento_sustento_url: sustentoPdfUrl,
        documento_sustento_nombre: sustentoNombre,
        documento_sustento_hash: sustentoHash,
        sustento_pdf_url: sustentoPdfUrl,
        sustento_nombre: sustentoNombre,
        cargo_pdf_url: cargoPdfUrl,
        estado: 'PENDIENTE',
        estado_flujo: 'EN_MESA_PARTES',
        fecha_solicitud: nowIso.substring(0, 10)
      };

      // 5) Insertar en `solicitudes_usuario_gedipi`
      await client.query(
        `INSERT INTO solicitudes_usuario_gedipi (
           id, codigo_std, dni_codigo, nombres_apellidos, email_institucional,
           escuela_profesional, celular, google_sub, google_verificado,
           sustento_pdf_url, cargo_pdf_url, estado, estado_flujo, datos_adicionales, fecha_solicitud
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PENDIENTE', 'EN_MESA_PARTES', $12::jsonb, NOW())`,
        [
          solicitudId,
          codigoStd,
          dniCodigo,
          nombresApellidos,
          emailInstitucional,
          escuelaProfesional,
          celular || null,
          googleSub,
          googleVerificado,
          sustentoPdfUrl,
          cargoPdfUrl,
          JSON.stringify(datosAdicionales)
        ]
      );

      // 6) Notificar a Mesa de Partes (STD) en `tramites_std_notificaciones`
      const notifId = `notif-sol-usr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const notifPayload = {
        id: notifId,
        codigo_std: codigoStd,
        origen_rol: 'Tesista',
        origen_nombre: nombresApellidos,
        destino_rol: 'Mesa de Partes (STD)',
        tipo_documento: 'SOLICITUD',
        canal: 'STD',
        asunto: `Solicitud de Acceso INGENIA UNDC (${codigoStd}) — ${nombresApellidos}`,
        mensaje: `Solicitud de creación de usuario ingresada por Mesa de Partes Virtual. DNI: ${dniCodigo} • Escuela: ${escuelaProfesional}.`,
        fecha_envio: nowIso.replace('T', ' ').substring(0, 16),
        leido: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, codigo_tramite_std, remitente_rol, destinatario_rol, asunto, mensaje, leido, datos_adicionales, fecha_hora
         ) VALUES ($1, $2, 'Solicitante Externo', 'Mesa de Partes (STD)', $3, $4, FALSE, $5::jsonb, NOW())`,
        [notifId, codigoStd, notifPayload.asunto, notifPayload.mensaje, JSON.stringify(notifPayload)]
      );

      // 7) Auditar en `bitacora_auditoria_oti`
      const auditHash = sha256Hex({ action: 'SOLICITAR_CUENTA_STD', solicitudId, codigoStd, dniCodigo });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ('Solicitante Externo', 'SOLICITUD_USUARIO_MESA_PARTES', 'solicitudes_usuario_gedipi', $1, $2, $3)`,
        [
          solicitudId,
          auditHash,
          JSON.stringify({
            codigo_std: codigoStd,
            dni_codigo: dniCodigo,
            email: emailInstitucional,
            google_verificado: googleVerificado,
            cargo_pdf_url: cargoPdfUrl
          })
        ]
      );

      await client.query('COMMIT');

      return res.status(201).json({
        ok: true,
        id: solicitudId,
        codigo_std: codigoStd,
        cargo_pdf_url: cargoPdfUrl,
        estado: 'PENDIENTE',
        estado_flujo: 'EN_MESA_PARTES'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al registrar la solicitud de acceso.' });
    } finally {
      client.release();
    }
  });

  // ===========================================================================
  // 3. GET /api/auth/estado-solicitud?dni=...&email=... — Consulta pública
  // ===========================================================================
  router.get('/auth/estado-solicitud', async (req: Request, res: Response) => {
    const dni = String(req.query.dni || '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();
    const codigoStd = String(req.query.codigo_std || '').trim().toUpperCase();

    if (!dni && !email && !codigoStd) {
      return res.status(400).json({
        ok: false,
        error: 'Indique su DNI, correo electrónico o N° STD para consultar el estado de su solicitud.'
      });
    }

    try {
      const clauses: string[] = [];
      const values: any[] = [];
      if (dni) {
        values.push(dni);
        clauses.push(`LOWER(dni_codigo) = LOWER($${values.length})`);
      }
      if (email) {
        values.push(email);
        clauses.push(`LOWER(email_institucional) = LOWER($${values.length})`);
      }
      if (codigoStd) {
        values.push(codigoStd);
        clauses.push(`UPPER(COALESCE(codigo_std, '')) = UPPER($${values.length})`);
      }

      const sql = `
        SELECT id, codigo_std, dni_codigo, nombres_apellidos, email_institucional,
               escuela_profesional, estado, estado_flujo, motivo_observacion,
               cargo_pdf_url, fecha_solicitud, fecha_derivacion, fecha_aprobacion, datos_adicionales
        FROM solicitudes_usuario_gedipi
        WHERE ${clauses.join(' AND ')}
        ORDER BY fecha_solicitud DESC
        LIMIT 1
      `;
      const result = await pool.query(sql, values);
      if (result.rows.length === 0) {
        return res.json({ ok: true, encontrada: false, solicitud: null });
      }
      const row = result.rows[0];
      return res.json({
        ok: true,
        encontrada: true,
        solicitud: {
          id: row.id,
          codigo_std: row.codigo_std || row.datos_adicionales?.codigo_std || null,
          dni_codigo: row.dni_codigo,
          nombres_apellidos: row.nombres_apellidos,
          email_institucional: row.email_institucional,
          escuela_profesional: row.escuela_profesional,
          estado: row.estado,
          estado_flujo: row.estado_flujo || 'EN_MESA_PARTES',
          motivo_observacion: row.motivo_observacion || null,
          cargo_pdf_url: row.cargo_pdf_url || row.datos_adicionales?.cargo_pdf_url || null,
          fecha_solicitud: row.fecha_solicitud,
          fecha_derivacion: row.fecha_derivacion,
          fecha_aprobacion: row.fecha_aprobacion
        }
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Error al consultar la solicitud.' });
    }
  });

  // ===========================================================================
  // 4. POST /api/auth/recuperar-password — Orientación y aviso para Olvidé mi contraseña
  // ===========================================================================
  router.post('/auth/recuperar-password', async (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || req.body?.email || '').trim().toLowerCase();
    if (!identifier) {
      return res.status(400).json({ ok: false, error: 'Ingrese su usuario o correo electrónico.' });
    }
    try {
      const userRes = await pool.query(
        `SELECT id, username, nombres_apellidos, email
         FROM usuarios
         WHERE LOWER(COALESCE(username, '')) = $1 OR LOWER(email) = $1 OR LOWER(codigo_dni) = $1
         LIMIT 1`,
        [identifier]
      );
      if (userRes.rows.length === 0) {
        return res.status(404).json({
          ok: false,
          error: 'No encontramos un usuario activo con ese identificador. Si aún no tiene cuenta, solicite acceso por Mesa de Partes.'
        });
      }
      const u = userRes.rows[0];
      return res.json({
        ok: true,
        mensaje: `Si tiene vinculada su cuenta institucional (${u.email}), puede ingresar directamente pulsando "Acceder con Google" o solicitar el restablecimiento en la Unidad de Investigación.`
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'No se pudo procesar la consulta.' });
    }
  });

  // ===========================================================================
  // 5. GET /api/solicitudes-usuario — Bandeja por rol (Mesa de Partes / UI)
  // ===========================================================================
  router.get('/solicitudes-usuario', async (req: Request, res: Response) => {
    const verified = extractVerifiedTokenPayload(req);
    if (!verified || !verified.sub || !verified.rol) {
      return res.status(401).json({ ok: false, error: 'Se requiere sesión activa para consultar solicitudes de usuario.' });
    }

    const isMesaPartes = isRoleMatch(['Mesa de Partes (STD)'], verified.rol);
    const isUnidadInv = isRoleMatch(['Unidad de Investigación'], verified.rol);

    if (!isMesaPartes && !isUnidadInv) {
      return res.status(403).json({
        ok: false,
        error: 'Solo Mesa de Partes (STD) y la Unidad de Investigación pueden consultar solicitudes de acceso.'
      });
    }

    try {
      if (isMesaPartes && String(verified.rol).toLowerCase() !== 'unidad de investigación') {
        const mpRes = await pool.query(
          `SELECT *
           FROM solicitudes_usuario_gedipi
           WHERE COALESCE(estado_flujo, 'EN_MESA_PARTES') IN ('EN_MESA_PARTES', 'OBSERVADO_STD', 'DERIVADO_A_UI', 'APROBADO', 'RECHAZADO')
           ORDER BY
             CASE COALESCE(estado_flujo, 'EN_MESA_PARTES')
               WHEN 'EN_MESA_PARTES' THEN 0
               WHEN 'OBSERVADO_STD' THEN 1
               ELSE 2
             END,
             fecha_solicitud DESC`
        );
        return res.json({ ok: true, solicitudes: mpRes.rows.map(mapSolicitudRow) });
      }

      const uiRes = await pool.query(
        `SELECT *
         FROM solicitudes_usuario_gedipi
         WHERE estado_flujo IN ('DERIVADO_A_UI', 'APROBADO', 'RECHAZADO')
         ORDER BY
           CASE estado_flujo
             WHEN 'DERIVADO_A_UI' THEN 0
             ELSE 1
           END,
           COALESCE(fecha_derivacion, fecha_solicitud) DESC`
      );
      return res.json({ ok: true, solicitudes: uiRes.rows.map(mapSolicitudRow) });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Error al listar solicitudes de usuario.' });
    }
  });

  // ===========================================================================
  // 6. POST /api/solicitudes-usuario/:id/derivar-ui (Solo Mesa de Partes (STD))
  // ===========================================================================
  router.post('/solicitudes-usuario/:id/derivar-ui', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Mesa de Partes (STD)'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo Mesa de Partes (STD) puede derivar solicitudes de usuario a la Unidad de Investigación.'
      });
    }

    const solicitudId = String(req.params.id || '').trim();
    const proveido = String(req.body?.proveido || 'Sustento verificado y derivado a la Unidad de Investigación.').trim();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query(
        'SELECT * FROM solicitudes_usuario_gedipi WHERE id = $1 FOR UPDATE',
        [solicitudId]
      );
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Solicitud de usuario no encontrada.' });
      }
      const sol = curRes.rows[0];
      if (!['EN_MESA_PARTES', 'OBSERVADO_STD'].includes(String(sol.estado_flujo || 'EN_MESA_PARTES'))) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `La solicitud ya se encuentra en estado ${sol.estado_flujo} y no puede volver a derivarse.`
        });
      }

      const sustentoUrl = sol.sustento_pdf_url || sol.datos_adicionales?.sustento_pdf_url || '';
      if (!sustentoUrl) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          ok: false,
          error: 'No se puede derivar a la Unidad de Investigación: falta el documento PDF de sustento/F.U.T. adjunto.'
        });
      }

      const updatedMeta = {
        ...(sol.datos_adicionales || {}),
        estado: 'PENDIENTE',
        estado_flujo: 'DERIVADO_A_UI',
        motivo_observacion: null,
        proveido_derivacion: proveido,
        fecha_derivacion: new Date().toISOString()
      };

      await client.query(
        `UPDATE solicitudes_usuario_gedipi
         SET estado = 'PENDIENTE',
             estado_flujo = 'DERIVADO_A_UI',
             motivo_observacion = NULL,
             derivado_por_usuario_id = $1,
             fecha_derivacion = NOW(),
             datos_adicionales = $2::jsonb
         WHERE id = $3`,
        [actor.usuarioId, JSON.stringify(updatedMeta), solicitudId]
      );

      const codigoStd = sol.codigo_std || sol.datos_adicionales?.codigo_std || solicitudId;
      const notifId = `notif-sol-ui-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const notifPayload = {
        id: notifId,
        codigo_std: codigoStd,
        origen_rol: 'Mesa de Partes (STD)',
        origen_nombre: 'Mesa de Partes (STD)',
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'SOLICITUD',
        canal: 'STD',
        asunto: `Solicitud de Usuario Derivada (${codigoStd}) — ${sol.nombres_apellidos}`,
        mensaje: `${proveido} Solicitante: ${sol.nombres_apellidos} (${sol.email_institucional}).`,
        fecha_envio: new Date().toISOString().replace('T', ' ').substring(0, 16),
        leido: false,
        prioridad: 'ALTA'
      };
      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, codigo_tramite_std, remitente_rol, destinatario_rol, asunto, mensaje, leido, datos_adicionales, fecha_hora
         ) VALUES ($1, $2, 'Mesa de Partes (STD)', 'Unidad de Investigación', $3, $4, FALSE, $5::jsonb, NOW())`,
        [notifId, codigoStd, notifPayload.asunto, notifPayload.mensaje, JSON.stringify(notifPayload)]
      );

      const auditHash = sha256Hex({ action: 'DERIVAR_SOL_USUARIO_UI', solicitudId, actor: actor.usuarioId, ts: Date.now() });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'DERIVAR_SOLICITUD_USUARIO_A_UI', 'solicitudes_usuario_gedipi', $3, $4, $5)`,
        [
          actor.usuarioId,
          actor.rol,
          solicitudId,
          auditHash,
          JSON.stringify({ codigo_std: codigoStd, proveido })
        ]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        id: solicitudId,
        codigo_std: codigoStd,
        estado_flujo: 'DERIVADO_A_UI'
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al derivar la solicitud a la Unidad de Investigación.' });
    } finally {
      client.release();
    }
  });

  // ===========================================================================
  // 7. POST /api/solicitudes-usuario/:id/observar (Solo Mesa de Partes (STD))
  // ===========================================================================
  router.post('/solicitudes-usuario/:id/observar', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Mesa de Partes (STD)'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo Mesa de Partes (STD) puede observar solicitudes en la revisión documental inicial.'
      });
    }

    const solicitudId = String(req.params.id || '').trim();
    const motivo = String(req.body?.motivo || req.body?.motivo_observacion || '').trim();
    if (!motivo) {
      return res.status(400).json({ ok: false, error: 'Indique el motivo de la observación.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query(
        'SELECT * FROM solicitudes_usuario_gedipi WHERE id = $1 FOR UPDATE',
        [solicitudId]
      );
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Solicitud de usuario no encontrada.' });
      }
      const sol = curRes.rows[0];
      if (!['EN_MESA_PARTES', 'OBSERVADO_STD'].includes(String(sol.estado_flujo || 'EN_MESA_PARTES'))) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `No se puede observar una solicitud en estado ${sol.estado_flujo}.`
        });
      }

      const updatedMeta = {
        ...(sol.datos_adicionales || {}),
        estado: 'OBSERVADO',
        estado_flujo: 'OBSERVADO_STD',
        motivo_observacion: motivo
      };

      await client.query(
        `UPDATE solicitudes_usuario_gedipi
         SET estado = 'OBSERVADO',
             estado_flujo = 'OBSERVADO_STD',
             motivo_observacion = $1,
             datos_adicionales = $2::jsonb
         WHERE id = $3`,
        [motivo, JSON.stringify(updatedMeta), solicitudId]
      );

      const auditHash = sha256Hex({ action: 'OBSERVAR_SOL_USUARIO_STD', solicitudId, motivo, ts: Date.now() });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'OBSERVAR_SOLICITUD_USUARIO_STD', 'solicitudes_usuario_gedipi', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, solicitudId, auditHash, JSON.stringify({ codigo_std: sol.codigo_std, motivo })]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        id: solicitudId,
        codigo_std: sol.codigo_std,
        estado_flujo: 'OBSERVADO_STD',
        motivo_observacion: motivo
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al registrar la observación.' });
    } finally {
      client.release();
    }
  });

  // ===========================================================================
  // 7b. POST /api/solicitudes-usuario/:id/recordar-observacion (Solo Mesa de Partes STD)
  // ===========================================================================
  router.post('/solicitudes-usuario/:id/recordar-observacion', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Mesa de Partes (STD)'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo Mesa de Partes (STD) puede reenviar avisos de observación.'
      });
    }

    const solicitudId = String(req.params.id || '').trim();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query('SELECT * FROM solicitudes_usuario_gedipi WHERE id = $1 FOR UPDATE', [solicitudId]);
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Solicitud de usuario no encontrada.' });
      }
      const sol = curRes.rows[0];
      if (String(sol.estado_flujo || '') !== 'OBSERVADO_STD') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: `Solo se puede reenviar aviso a solicitudes observadas (actual: ${sol.estado_flujo}).`
        });
      }

      const motivoActual = String(sol.motivo_observacion || sol.datos_adicionales?.motivo_observacion || 'Subsanar documentación de solicitud de cuenta.');
      const nowIso = new Date().toISOString();
      const notifId = `notif-sol-rec-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const codigoStd = sol.codigo_std || solicitudId;
      const notifPayload = {
        id: notifId,
        codigo_std: codigoStd,
        origen_rol: 'Mesa de Partes (STD)',
        origen_nombre: 'Mesa de Partes (STD)',
        destino_rol: 'Tesista',
        destinatario_usuario_id: sol.usuario_creado_id || null,
        asunto: `Recordatorio de observación — Solicitud de cuenta (${codigoStd})`,
        mensaje: `Mesa de Partes (STD) reenvió el aviso de observación al solicitante ${sol.nombres_apellidos} (${sol.email_institucional}): ${motivoActual}`,
        tipo_documento: 'NOTIFICACION',
        canal: 'STD',
        fecha_hora: nowIso,
        leido: false
      };

      await client.query(
        `INSERT INTO tramites_std_notificaciones (
           id, expediente_id, codigo_tramite_std, asunto, mensaje, remitente_rol, destinatario_rol, destinatario_usuario_id, leido, datos_adicionales
         ) VALUES ($1, NULL, $2, $3, $4, 'Mesa de Partes (STD)', 'Tesista', $5, FALSE, $6::jsonb)`,
        [notifId, codigoStd, notifPayload.asunto, notifPayload.mensaje, sol.usuario_creado_id || null, JSON.stringify(notifPayload)]
      );

      const auditHash = sha256Hex({ action: 'RECORDAR_OBS_SOL_USUARIO', solicitudId, nowIso });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'RECORDAR_OBSERVACION_SOLICITUD_USUARIO', 'solicitudes_usuario_gedipi', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, solicitudId, auditHash, JSON.stringify({ codigo_std: codigoStd, email: sol.email_institucional, motivo: motivoActual })]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        id: solicitudId,
        codigo_std: codigoStd,
        email: sol.email_institucional,
        mensaje: `Se registró el reenvío de aviso para ${sol.nombres_apellidos} (${sol.email_institucional}).`
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al reenviar aviso.' });
    } finally {
      client.release();
    }
  });

  // ===========================================================================
  // 8. POST /api/solicitudes-usuario/:id/aprobar-y-crear
  //    (Solo Unidad de Investigación y estrictamente cuando estado_flujo === 'DERIVADO_A_UI')
  // ===========================================================================
  router.post('/solicitudes-usuario/:id/aprobar-y-crear', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Unidad de Investigación'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Permiso denegado: Solo la Unidad de Investigación puede aprobar solicitudes y crear cuentas INGENIA UNDC.'
      });
    }

    const solicitudId = String(req.params.id || '').trim();
    const client = await pool.connect();

    let emailDispatchTarget: {
      toEmail: string;
      fullName: string;
      username: string;
      tempPassword: string;
      codigoStd?: string | null;
    } | null = null;
    let responsePayload: any = null;

    try {
      await client.query('BEGIN');

      const curRes = await client.query(
        'SELECT * FROM solicitudes_usuario_gedipi WHERE id = $1 FOR UPDATE',
        [solicitudId]
      );
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Solicitud de usuario no encontrada.' });
      }

      const sol = curRes.rows[0];
      if (sol.estado_flujo !== 'DERIVADO_A_UI') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          estado_flujo_actual: sol.estado_flujo,
          error: 'La solicitud debe haber sido verificada y derivada por Mesa de Partes (STD) antes de aprobar y crear el usuario.'
        });
      }

      const dupUser = await client.query(
        `SELECT id FROM usuarios
         WHERE LOWER(email) = LOWER($1) OR LOWER(codigo_dni) = LOWER($2)
         LIMIT 1`,
        [sol.email_institucional, sol.dni_codigo]
      );
      if (dupUser.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: 'Ya existe un usuario registrado con el mismo DNI o correo electrónico.'
        });
      }

      const meta = sol.datos_adicionales || {};

      // 1) Generar username institucional único (ej. MBARRIENTOSF)
      const baseUsername = generateInstitutionalUsernameBase({
        nombres: meta.nombres,
        apellidoPaterno: meta.apellido_paterno,
        apellidoMaterno: meta.apellido_materno,
        nombresApellidos: sol.nombres_apellidos,
        emailFallback: sol.email_institucional
      });
      const username = await allocateUniqueUsername(client, baseUsername);

      // 2) Generar contraseña temporal segura y hashear con scrypt
      const tempPassword = generateSecureTempPassword();
      const passwordHash = hashPasswordScrypt(tempPassword);

      // 3) Insertar en `usuarios` con rol Tesista
      const newUserId = `user-tesista-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const userJson = {
        id: newUserId,
        username,
        nombre: sol.nombres_apellidos,
        nombres: meta.nombres || undefined,
        apellido_paterno: meta.apellido_paterno || undefined,
        apellido_materno: meta.apellido_materno || undefined,
        email: sol.email_institucional,
        rol: 'Tesista',
        dni: sol.dni_codigo,
        codigo_universitario: sol.dni_codigo,
        celular: sol.celular || meta.celular || undefined,
        facultad: meta.facultad || 'Universidad Nacional de Cañete',
        escuela_profesional: sol.escuela_profesional || meta.escuela_profesional || undefined,
        estado_gedipi: 'ACTIVO',
        cargo_especifico: 'Tesista Acreditado',
        google_sub: sol.google_sub || undefined,
        debe_cambiar_clave: true,
        debe_cambiar_password: true
      };

      await client.query(
        `INSERT INTO usuarios (
           id, username, nombres_apellidos, codigo_dni, email, password_hash,
           google_sub, debe_cambiar_clave, debe_cambiar_password, activo,
           rol, escuela_profesional, datos_adicionales, created_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, TRUE, TRUE, 'Tesista', $8, $9::jsonb, NOW())`,
        [
          newUserId,
          username,
          sol.nombres_apellidos,
          sol.dni_codigo,
          sol.email_institucional,
          passwordHash,
          sol.google_sub || null,
          sol.escuela_profesional || null,
          JSON.stringify(userJson)
        ]
      );

      // 4) Actualizar `solicitudes_usuario_gedipi` a APROBADO
      const updatedSolMeta = {
        ...meta,
        estado: 'APROBADO',
        estado_flujo: 'APROBADO',
        usuario_creado_id: newUserId,
        username_generado: username,
        aprobado_por_usuario_id: actor.usuarioId,
        fecha_aprobacion: new Date().toISOString()
      };

      await client.query(
        `UPDATE solicitudes_usuario_gedipi
         SET estado = 'APROBADO',
             estado_flujo = 'APROBADO',
             usuario_creado_id = $1,
             aprobado_por_usuario_id = $2,
             fecha_aprobacion = NOW(),
             motivo_observacion = NULL,
             datos_adicionales = $3::jsonb
         WHERE id = $4`,
        [newUserId, actor.usuarioId, JSON.stringify(updatedSolMeta), solicitudId]
      );

      // 5) Auditar en `bitacora_auditoria_oti`
      const auditHash = sha256Hex({
        action: 'APROBAR_Y_CREAR_USUARIO_GEDIPI',
        solicitudId,
        newUserId,
        username,
        actor: actor.usuarioId,
        ts: Date.now()
      });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'APROBAR_Y_CREAR_USUARIO_GEDIPI', 'usuarios', $3, $4, $5)`,
        [
          actor.usuarioId,
          actor.rol,
          newUserId,
          auditHash,
          JSON.stringify({
            solicitud_id: solicitudId,
            codigo_std: sol.codigo_std,
            username,
            email: sol.email_institucional,
            google_vinculado: Boolean(sol.google_sub)
          })
        ]
      );

      await client.query('COMMIT');

      emailDispatchTarget = {
        toEmail: sol.email_institucional,
        fullName: sol.nombres_apellidos,
        username,
        tempPassword,
        codigoStd: sol.codigo_std
      };

      responsePayload = {
        ok: true,
        id: solicitudId,
        codigo_std: sol.codigo_std,
        estado: 'APROBADO',
        estado_flujo: 'APROBADO',
        usuario_creado_id: newUserId,
        credenciales: {
          usuario_id: newUserId,
          username,
          nombres_apellidos: sol.nombres_apellidos,
          email: sol.email_institucional,
          password_temporal: tempPassword,
          google_vinculado: Boolean(sol.google_sub),
          debe_cambiar_password: true
        }
      };
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al aprobar y crear el usuario.' });
    } finally {
      client.release();
    }

    // 6) Despacho de correo de bienvenida si existen variables SMTP
    const mailStatus = emailDispatchTarget
      ? await trySendWelcomeSmtpEmail(emailDispatchTarget)
      : { sent: false, detail: 'No requerido.' };

    return res.json({
      ...responsePayload,
      email_enviado: mailStatus.sent,
      email_detalle: mailStatus.detail
    });
  });

  // ===========================================================================
  // 9. POST /api/solicitudes-usuario/:id/rechazar (Solo Unidad de Investigación)
  // ===========================================================================
  router.post('/solicitudes-usuario/:id/rechazar', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Unidad de Investigación'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación puede rechazar solicitudes derivadas.'
      });
    }

    const solicitudId = String(req.params.id || '').trim();
    const motivo = String(req.body?.motivo || req.body?.motivo_observacion || '').trim();
    if (!motivo) {
      return res.status(400).json({ ok: false, error: 'Indique el motivo del rechazo de la solicitud.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query(
        'SELECT * FROM solicitudes_usuario_gedipi WHERE id = $1 FOR UPDATE',
        [solicitudId]
      );
      if (curRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Solicitud de usuario no encontrada.' });
      }
      const sol = curRes.rows[0];
      if (sol.estado_flujo !== 'DERIVADO_A_UI') {
        await client.query('ROLLBACK');
        return res.status(409).json({
          ok: false,
          error: 'Solo se pueden rechazar solicitudes que hayan sido derivadas a la Unidad de Investigación.'
        });
      }

      const updatedMeta = {
        ...(sol.datos_adicionales || {}),
        estado: 'RECHAZADO',
        estado_flujo: 'RECHAZADO',
        motivo_observacion: motivo
      };

      await client.query(
        `UPDATE solicitudes_usuario_gedipi
         SET estado = 'RECHAZADO',
             estado_flujo = 'RECHAZADO',
             motivo_observacion = $1,
             aprobado_por_usuario_id = $2,
             fecha_aprobacion = NOW(),
             datos_adicionales = $3::jsonb
         WHERE id = $4`,
        [motivo, actor.usuarioId, JSON.stringify(updatedMeta), solicitudId]
      );

      const auditHash = sha256Hex({ action: 'RECHAZAR_SOL_USUARIO_UI', solicitudId, motivo, ts: Date.now() });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'RECHAZAR_SOLICITUD_USUARIO_UI', 'solicitudes_usuario_gedipi', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, solicitudId, auditHash, JSON.stringify({ codigo_std: sol.codigo_std, motivo })]
      );

      await client.query('COMMIT');
      return res.json({
        ok: true,
        id: solicitudId,
        codigo_std: sol.codigo_std,
        estado: 'RECHAZADO',
        estado_flujo: 'RECHAZADO',
        motivo_observacion: motivo
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al rechazar la solicitud.' });
    } finally {
      client.release();
    }
  });

  // ===========================================================================
  // 10. GESTIÓN DE USUARIOS (SOLO UNIDAD DE INVESTIGACIÓN)
  // ===========================================================================
  router.get('/admin/usuarios', async (_req: Request, res: Response) => {
    try {
      const r = await pool.query(
        `SELECT id, username, nombres_apellidos, codigo_dni, email, rol,
                escuela_profesional, activo, datos_adicionales, created_at
         FROM usuarios
         ORDER BY created_at DESC NULLS LAST, nombres_apellidos ASC`
      );
      const usuarios = r.rows.map((row: any) => {
        const meta = row.datos_adicionales || {};
        return sanitizeUserRecord({
          ...meta,
          id: row.id,
          username: row.username || meta.username || row.email,
          nombre: row.nombres_apellidos || meta.nombre || 'Usuario UNDC',
          dni: row.codigo_dni || meta.dni || '',
          email: row.email || meta.email || '',
          rol: row.rol || meta.rol || 'Tesista',
          escuela_profesional: row.escuela_profesional || meta.escuela_profesional || '',
          facultad: meta.facultad || 'Facultad de Ingeniería',
          estado_gedipi: row.activo === false ? 'INACTIVO' : meta.estado_gedipi || 'ACTIVO',
          activo: row.activo !== false,
          created_at: row.created_at
        });
      });
      return res.json({ ok: true, count: usuarios.length, usuarios });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Error al listar usuarios.' });
    }
  });

  router.post('/admin/usuarios', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Unidad de Investigación'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación puede crear usuarios del sistema.'
      });
    }

    const nombre = String(req.body?.nombre || req.body?.nombres_apellidos || '').trim();
    const dni = String(req.body?.dni || req.body?.codigo_dni || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();
    const rol = String(req.body?.rol || 'Tesista').trim();
    const facultad = String(req.body?.facultad || 'Facultad de Ingeniería').trim();
    const escuela = String(req.body?.escuela_profesional || 'Ingeniería de Sistemas').trim();
    const categoriaDocente = String(req.body?.categoria || 'Asociado').trim();
    const especialidadDocente = String(req.body?.especialidad || 'Ingeniería y Tecnología').trim();

    if (!nombre || !email || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Complete los campos obligatorios: Nombre completo, correo institucional y contraseña.'
      });
    }
    if (!email.includes('@')) {
      return res.status(400).json({ ok: false, error: 'Ingrese un correo electrónico válido.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const dupRes = await client.query(
        'SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [email]
      );
      if (dupRes.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ ok: false, error: `Ya existe un usuario registrado con el correo ${email}.` });
      }

      const rolSlug =
        rol === 'Tesista'
          ? 'tesista'
          : rol === 'Asesor / Coasesor' || rol === 'Jurado Evaluador'
            ? 'docente'
            : 'staff';
      const newUserId = `user-${rolSlug}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
      const username = email.split('@')[0] || newUserId;
      const passwordHash = hashPasswordScrypt(password);

      const userJson = {
        id: newUserId,
        username,
        nombre,
        email,
        dni: dni || undefined,
        rol,
        facultad,
        escuela_profesional: escuela,
        estado_gedipi: 'ACTIVO',
        debe_cambiar_clave: false,
        debe_cambiar_password: false,
        creado_por_ui: actor.email || actor.usuarioId
      };

      await client.query(
        `INSERT INTO usuarios (
           id, username, nombres_apellidos, codigo_dni, email, password_hash,
           debe_cambiar_clave, debe_cambiar_password, activo,
           rol, escuela_profesional, datos_adicionales, created_at
         ) VALUES ($1, $2, $3, $4, $5, $6, FALSE, FALSE, TRUE, $7, $8, $9::jsonb, NOW())`,
        [newUserId, username, nombre, dni || null, email, passwordHash, rol, escuela, JSON.stringify(userJson)]
      );

      // Si es Docente (Asesor / Coasesor o Jurado Evaluador), incorporarlo al catálogo docente UNDC
      if (rol === 'Asesor / Coasesor' || rol === 'Jurado Evaluador') {
        const docId = `doc-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
        const docPayload = {
          id: docId,
          usuario_id: newUserId,
          nombre,
          dni: dni || undefined,
          email,
          categoria: categoriaDocente,
          especialidad: especialidadDocente,
          escuela,
          disponible: true,
          tope_asesorias: 3,
          tope_jurados: 5,
          lineas_especialidad: [especialidadDocente]
        };
        await client.query(
          `INSERT INTO catalogo_docentes_undc (
             id, usuario_id, nombre, dni, email, categoria, especialidad,
             es_renacyt, carga_asesorias, disponible, tope_asesorias, tope_jurados,
             escuela, lineas_especialidad, datos_adicionales
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, 0, TRUE, 3, 5, $8, $9::jsonb, $10::jsonb)`,
          [
            docId,
            newUserId,
            nombre,
            dni || null,
            email,
            categoriaDocente,
            especialidadDocente,
            escuela,
            JSON.stringify([especialidadDocente]),
            JSON.stringify(docPayload)
          ]
        );
      }

      const auditHash = sha256Hex({ action: 'CREAR_USUARIO_ADMIN', newUserId, email, rol, ts: Date.now() });
      await client.query(
        `INSERT INTO bitacora_auditoria_oti (usuario_id, rol_activo, accion, entidad_afectada, registro_id, hash_integridad, detalles)
         VALUES ($1, $2, 'CREAR_USUARIO_ADMIN', 'usuarios', $3, $4, $5)`,
        [actor.usuarioId, actor.rol, newUserId, auditHash, JSON.stringify({ nombre, email, rol, escuela })]
      );

      await client.query('COMMIT');
      return res.status(201).json({
        ok: true,
        usuario: sanitizeUserRecord({ ...userJson, activo: true })
      });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'Error al crear el usuario.' });
    } finally {
      client.release();
    }
  });

  router.patch('/admin/usuarios/:id/estado', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Unidad de Investigación'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación puede modificar el estado de usuarios.'
      });
    }

    const userId = String(req.params.id || '').trim();
    const activo = Boolean(req.body?.activo);
    const estadoGedipi = activo ? 'ACTIVO' : 'INACTIVO';

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const cur = await client.query('SELECT id, datos_adicionales FROM usuarios WHERE id = $1 LIMIT 1', [userId]);
      if (cur.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
      }
      const meta = { ...(cur.rows[0].datos_adicionales || {}), estado_gedipi: estadoGedipi };
      await client.query(
        'UPDATE usuarios SET activo = $1, datos_adicionales = $2::jsonb WHERE id = $3',
        [activo, JSON.stringify(meta), userId]
      );
      await client.query(
        'UPDATE catalogo_docentes_undc SET disponible = $1 WHERE usuario_id = $2',
        [activo, userId]
      );
      await client.query('COMMIT');
      return res.json({ ok: true, id: userId, activo, estado_gedipi: estadoGedipi });
    } catch (err: any) {
      await client.query('ROLLBACK').catch(() => { });
      return res.status(500).json({ ok: false, error: err?.message || 'No se pudo actualizar el estado del usuario.' });
    } finally {
      client.release();
    }
  });

  router.post('/admin/usuarios/:id/reset-password', verifyMutationAuthMiddleware, async (req: Request, res: Response) => {
    const actor = (req as any).auditActor;
    if (!isRoleMatch(['Unidad de Investigación'], actor.rol)) {
      return res.status(403).json({
        ok: false,
        error: 'Solo la Unidad de Investigación puede restablecer contraseñas.'
      });
    }

    const userId = String(req.params.id || '').trim();
    const nuevaPassword = String(req.body?.password || req.body?.nueva_password || '').trim();
    if (nuevaPassword.length < 6) {
      return res.status(400).json({ ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }

    try {
      const hash = hashPasswordScrypt(nuevaPassword);
      const r = await pool.query(
        `UPDATE usuarios
         SET password_hash = $1,
             debe_cambiar_clave = FALSE,
             debe_cambiar_password = FALSE
         WHERE id = $2
         RETURNING id, email`,
        [hash, userId]
      );
      if (r.rowCount === 0) {
        return res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
      }
      return res.json({ ok: true, id: userId, email: r.rows[0].email });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'No se pudo restablecer la contraseña.' });
    }
  });

  return router;
}
