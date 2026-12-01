const BACKEND_ORIGIN = 'http://localhost:4000';

/**
 * Determina si una URL corresponde a un archivo binario real (backend /api/files, HTTP/S, data: o blob:)
 * excluyendo rutas heredadas ficticias como `/docs/...` o `/uploads/...` no resueltas.
 */
export function isRealPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = String(url).trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/api/files/') ||
    trimmed.startsWith('/api/plantillas/')
  );
}

export function getPdfDisplayName(url?: string | null, fallbackName = 'Documento_GEDIPI_UNDC.pdf'): string {
  if (!url) return fallbackName;
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/api/plantillas/')) return fallbackName;
  const rawLast = decodeURIComponent(String(url).split('?')[0].split('/').pop() || '');
  if (!rawLast || !rawLast.toLowerCase().endsWith('.pdf')) return fallbackName;
  return rawLast;
}

function normalizeBackendFileUrl(url: string): string {
  const isLocalProxy =
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    (window.location.port === '3000' || window.location.port === '5173' || window.location.port === '4173' || window.location.port === '4000');

  // Si la URL viene absoluta apuntando a localhost:4000/api/..., convertirla a relativa /api/... en dev/proxy
  if (isLocalProxy) {
    const matchLocal = url.match(/^https?:\/\/(?:localhost|127\.0\.0\.1):4000(\/api\/.+)$/i);
    if (matchLocal) {
      return matchLocal[1];
    }
  }

  if (url.startsWith('/api/files/') || url.startsWith('/api/plantillas/')) {
    if (isLocalProxy) {
      return url;
    }
    return `${BACKEND_ORIGIN}${url}`;
  }
  return url;
}

/**
 * Construye un archivo binario %PDF-1.4 real y válido en formato Data URI (application/pdf)
 * con tabla xref exacta para expedientes semilla de demostración y pruebas E2E sin rutas rotas.
 */
export function buildMinimalInstitutionalPdfDataUrl(title: string, subtitle = 'Expediente Oficial INGENIA UNDC - UNDC'): string {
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

  const base64 =
    typeof btoa === 'function'
      ? btoa(pdf)
      : (globalThis as any).Buffer.from(pdf, 'latin1').toString('base64');
  return `data:application/pdf;base64,${base64}`;
}

/**
 * Obtiene un Blob URL accesible para iframe o descarga, enviando el JWT institucional
 * por cabecera Authorization cuando el origen es `/api/files/...`.
 */
export async function fetchAuthenticatedPdfBlobUrl(
  url: string,
  options?: { download?: boolean }
): Promise<{ blobUrl: string; revokeNeeded: boolean }> {
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) {
    throw new Error('URL de documento vacía.');
  }

  if (cleanUrl.startsWith('blob:')) {
    return { blobUrl: cleanUrl, revokeNeeded: false };
  }

  if (cleanUrl.startsWith('data:')) {
    const [meta, b64] = cleanUrl.split(',');
    const mime = meta.match(/data:([^;]+)/)?.[1] || 'application/pdf';
    const bin = atob(b64 || '');
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
    return { blobUrl, revokeNeeded: true };
  }

  const target = normalizeBackendFileUrl(cleanUrl);
  const token = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('gedipi_auth_token') : null;
  const headers: Record<string, string> = {};
  if (token && target.includes('/api/files/')) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchTarget =
    options?.download && target.includes('/api/files/') && !target.includes('download=')
      ? `${target}${target.includes('?') ? '&' : '?'}download=1`
      : target;

  const response = await fetch(fetchTarget, { headers });
  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.error || `No se pudo recuperar el PDF desde el servidor (HTTP ${response.status}).`
    );
  }
  const blob = await response.blob();
  const pdfBlob = blob.type ? blob : new Blob([blob], { type: 'application/pdf' });
  return { blobUrl: URL.createObjectURL(pdfBlob), revokeNeeded: true };
}

export async function downloadRealPdf(url?: string | null, fallbackName = 'Documento_UNDC.pdf'): Promise<void> {
  if (!isRealPdfUrl(url)) {
    throw new Error('Este expediente aún no cuenta con un archivo PDF binario válido en el servidor.');
  }
  const cleanName = getPdfDisplayName(url, fallbackName);
  const { blobUrl, revokeNeeded } = await fetchAuthenticatedPdfBlobUrl(url!, { download: true });
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = cleanName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (revokeNeeded) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  }
}

export async function openRealPdfInNewTab(url?: string | null): Promise<void> {
  if (!isRealPdfUrl(url)) {
    throw new Error('No hay PDF binario válido disponible para abrir.');
  }
  const { blobUrl, revokeNeeded } = await fetchAuthenticatedPdfBlobUrl(url!);
  window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (revokeNeeded) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);
  }
}
