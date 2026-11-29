import { Request } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

export interface ParsedMultipartUpload {
  fields: Record<string, string>;
  file?: {
    fieldName: string;
    originalName: string;
    contentType: string;
    buffer: Buffer;
  };
}

export function parseMultipartFormData(req: Request, maxBytes = MAX_UPLOAD_BYTES): Promise<ParsedMultipartUpload> {
  return new Promise((resolve, reject) => {
    const contentType = String(req.headers['content-type'] || '');
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
    const boundary = boundaryMatch?.[1] || boundaryMatch?.[2];
    if (!boundary) {
      return reject(new Error('Cabecera multipart/form-data sin boundary válido.'));
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const hardLimit = maxBytes + 1024 * 1024;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > hardLimit) {
        req.pause();
        reject(Object.assign(new Error('El archivo excede el tamaño máximo permitido de 25 MB.'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });

    req.on('error', err => reject(err));

    req.on('end', () => {
      const rawBuffer = Buffer.concat(chunks);
      const boundaryBuf = Buffer.from(`--${boundary}`);
      const headerSep = Buffer.from('\r\n\r\n');
      const fields: Record<string, string> = {};
      let parsedFile: ParsedMultipartUpload['file'];

      let pos = rawBuffer.indexOf(boundaryBuf);
      while (pos !== -1) {
        const partStart = pos + boundaryBuf.length;
        if (rawBuffer.subarray(partStart, partStart + 2).toString('utf-8') === '--') {
          break;
        }
        const nextPos = rawBuffer.indexOf(boundaryBuf, partStart);
        if (nextPos === -1) break;

        const contentStart =
          rawBuffer[partStart] === 13 && rawBuffer[partStart + 1] === 10 ? partStart + 2 : partStart;
        const contentEnd =
          nextPos >= 2 && rawBuffer[nextPos - 2] === 13 && rawBuffer[nextPos - 1] === 10
            ? nextPos - 2
            : nextPos;

        const partBuf = rawBuffer.subarray(contentStart, contentEnd);
        const sepIdx = partBuf.indexOf(headerSep);
        if (sepIdx !== -1) {
          const headerText = partBuf.subarray(0, sepIdx).toString('utf-8');
          const bodyBuf = partBuf.subarray(sepIdx + 4);
          const nameMatch = headerText.match(/name="([^"]+)"/i);
          const fileNameMatch = headerText.match(/filename="([^"]*)"/i);
          const partTypeMatch = headerText.match(/content-type:\s*([^\r\n;]+)/i);

          if (fileNameMatch && fileNameMatch[1]) {
            parsedFile = {
              fieldName: nameMatch?.[1] || 'file',
              originalName: fileNameMatch[1],
              contentType: (partTypeMatch?.[1] || 'application/octet-stream').trim().toLowerCase(),
              buffer: Buffer.from(bodyBuf)
            };
          } else if (nameMatch?.[1]) {
            fields[nameMatch[1]] = bodyBuf.toString('utf-8').trim();
          }
        }

        pos = nextPos;
      }

      resolve({ fields, file: parsedFile });
    });
  });
}

export function validateAndSavePdfBuffer(params: {
  filename: string;
  buffer: Buffer;
  mimeType?: string;
  reqProtocol?: string;
  reqHost?: string;
}): {
  ok: boolean;
  error?: string;
  statusCode?: number;
  safeFilename?: string;
  url?: string;
  relativePath?: string;
  hashSha256?: string;
  sizeBytes?: number;
} {
  const { filename, buffer, mimeType = 'application/pdf', reqProtocol = 'http', reqHost = 'localhost:4000' } = params;
  if (!buffer || buffer.length === 0) {
    return { ok: false, statusCode: 400, error: 'El archivo seleccionado está vacío (0 bytes).' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, statusCode: 413, error: 'El archivo supera el límite reglamentario de 25 MB.' };
  }
  const baseClean = path.basename(String(filename)).replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = path.extname(baseClean).toLowerCase();
  const allowedExts = ['.pdf', '.zip', '.docx'];
  if (!allowedExts.includes(ext)) {
    return {
      ok: false,
      statusCode: 400,
      error: `Extensión no permitida ("${ext || 'sin extensión'}"). Solo se aceptan documentos PDF (.pdf).`
    };
  }
  if (ext === '.pdf' && mimeType && !mimeType.includes('pdf') && mimeType !== 'application/octet-stream') {
    return {
      ok: false,
      statusCode: 400,
      error: `Tipo MIME inválido ("${mimeType}"). Seleccione un documento PDF válido (application/pdf).`
    };
  }
  if (ext === '.pdf' && buffer.subarray(0, 4).toString('latin1') !== '%PDF') {
    return {
      ok: false,
      statusCode: 400,
      error: 'El archivo no posee cabecera PDF válida (%PDF-). Adjunte un documento PDF auténtico.'
    };
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeFilename = `${Date.now()}_${baseClean}`;
  const fullPath = path.join(UPLOADS_DIR, safeFilename);
  fs.writeFileSync(fullPath, buffer);

  const relativePath = `/api/files/${encodeURIComponent(safeFilename)}`;
  const url = `${reqProtocol}://${reqHost}${relativePath}`;
  const hashSha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    ok: true,
    safeFilename,
    url,
    relativePath,
    hashSha256,
    sizeBytes: buffer.length
  };
}
