import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Lock,
  Loader2
} from 'lucide-react';
import {
  buildMinimalInstitutionalPdfDataUrl,
  downloadRealPdf,
  fetchAuthenticatedPdfBlobUrl,
  getPdfDisplayName,
  isRealPdfUrl
} from '../../utils/pdfViewer';

export interface EmbeddedPdfTabItem {
  id: string;
  label: string;
  url?: string | null;
  filename?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
}

export interface EmbeddedPdfPreviewProps {
  tabs?: EmbeddedPdfTabItem[];
  url?: string | null;
  filename?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  lockedBadge?: boolean;
  heightClass?: string;
}

export function buildResolucionDraftPdfDataUrl(params: {
  numeroResolucion: string;
  titulo: string;
  tesista: string;
  codigoProyecto: string;
  asignacionLabel: string;
  asignacionDetalle: string;
  codigoQr: string;
}): string {
  const clean = (raw: string, max = 88) =>
    String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .slice(0, max);

  const lines = [
    'BT',
    '/F2 13 Tf',
    '48 776 Td',
    '(UNIVERSIDAD NACIONAL DE CANETE) Tj',
    '0 -16 Td',
    '/F1 9 Tf',
    '(FACULTAD DE INGENIERIA - DECANATO | PLATAFORMA INGENIA UNDC) Tj',
    '0 -28 Td',
    '/F2 12 Tf',
    `(${clean(`RESOLUCION DECANAL ${params.numeroResolucion}`, 82)}) Tj`,
    '0 -22 Td',
    '/F2 10 Tf',
    `(${clean(params.titulo, 86)}) Tj`,
    '0 -24 Td',
    '/F1 9 Tf',
    '(VISTO:) Tj',
    '0 -15 Td',
    `(${clean(`El expediente ${params.codigoProyecto} presentado por ${params.tesista},`, 88)}) Tj`,
    '0 -14 Td',
    '(debidamente revisado y validado por las instancias academicas correspondientes.) Tj',
    '0 -24 Td',
    '/F2 10 Tf',
    '(SE RESUELVE:) Tj',
    '0 -16 Td',
    '/F1 9 Tf',
    `(${clean(`ARTICULO PRIMERO.- ${params.titulo}`, 88)}) Tj`,
    '0 -15 Td',
    `(${clean(`Investigador(a): ${params.tesista}`, 88)}) Tj`,
    '0 -15 Td',
    `(${clean(`${params.asignacionLabel}: ${params.asignacionDetalle}`, 88)}) Tj`,
    '0 -18 Td',
    '(ARTICULO SEGUNDO.- Notificar la presente Resolucion a la Unidad de Investigacion,) Tj',
    '0 -14 Td',
    '(docentes designados e interesado(a) para los fines academicos pertinentes.) Tj',
    '0 -42 Td',
    '/F2 9 Tf',
    '(SELLO Y FIRMA DIGITAL - DECANATO UNDC) Tj',
    '0 -14 Td',
    '/F1 8 Tf',
    `(${clean(`Verificacion QR: ${params.codigoQr} | Integridad SHA-256`, 88)}) Tj`,
    'ET',
    // Recuadro visual del sello QR en esquina inferior derecha
    '0.05 0.32 0.58 RG',
    '1 w',
    '430 430 115 62 re S',
    'BT',
    '/F2 8 Tf',
    '440 474 Td',
    '(SELLO QR OFICIAL UNDC) Tj',
    '0 -13 Td',
    '/F1 7 Tf',
    `(${clean(params.codigoQr, 24)}) Tj`,
    '0 -11 Td',
    '(Firmado Digitalmente) Tj',
    'ET'
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${lines.length} >>\nstream\n${lines}\nendstream\nendobj\n`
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

export const EmbeddedPdfPreview: React.FC<EmbeddedPdfPreviewProps> = ({
  tabs,
  url,
  filename,
  fallbackTitle,
  fallbackSubtitle,
  lockedBadge = false,
  heightClass = 'h-[68vh]'
}) => {
  const effectiveTabs = useMemo<EmbeddedPdfTabItem[]>(() => {
    if (tabs && tabs.length > 0) return tabs;
    return [
      {
        id: 'single-doc',
        label: filename || getPdfDisplayName(url, 'Documento PDF'),
        url,
        filename: filename || getPdfDisplayName(url, 'Documento.pdf'),
        fallbackTitle,
        fallbackSubtitle
      }
    ];
  }, [tabs, url, filename, fallbackTitle, fallbackSubtitle]);

  const [selectedId, setSelectedId] = useState<string>(effectiveTabs[0]?.id || 'single-doc');

  useEffect(() => {
    if (!effectiveTabs.some(t => t.id === selectedId)) {
      setSelectedId(effectiveTabs[0]?.id || 'single-doc');
    }
  }, [effectiveTabs, selectedId]);

  const activeTab = effectiveTabs.find(t => t.id === selectedId) || effectiveTabs[0];

  const resolvedSourceUrl = useMemo(() => {
    if (!activeTab) return null;
    if (isRealPdfUrl(activeTab.url)) return activeTab.url!;
    if (activeTab.fallbackTitle) {
      return buildMinimalInstitutionalPdfDataUrl(
        activeTab.fallbackTitle,
        activeTab.fallbackSubtitle || 'Vista previa institucional — UNDC'
      );
    }
    return null;
  }, [activeTab]);

  const [blobState, setBlobState] = useState<{
    loading: boolean;
    blobUrl: string | null;
    error: string | null;
  }>({ loading: false, blobUrl: null, error: null });

  useEffect(() => {
    if (!resolvedSourceUrl) {
      setBlobState({
        loading: false,
        blobUrl: null,
        error: 'El documento PDF aún no ha sido cargado.'
      });
      return;
    }

    let cancelled = false;
    let revokeTarget: string | null = null;
    setBlobState({ loading: true, blobUrl: null, error: null });

    fetchAuthenticatedPdfBlobUrl(resolvedSourceUrl)
      .then(res => {
        if (cancelled) {
          if (res.revokeNeeded) URL.revokeObjectURL(res.blobUrl);
          return;
        }
        if (res.revokeNeeded) revokeTarget = res.blobUrl;
        setBlobState({ loading: false, blobUrl: res.blobUrl, error: null });
      })
      .catch(err => {
        if (!cancelled) {
          setBlobState({
            loading: false,
            blobUrl: null,
            error: err?.message || 'No se pudo mostrar el documento PDF.'
          });
        }
      });

    return () => {
      cancelled = true;
      if (revokeTarget) URL.revokeObjectURL(revokeTarget);
    };
  }, [resolvedSourceUrl]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* Barra superior con pestañas de documentos, badge de candado y descarga */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {effectiveTabs.length > 1 ? (
            effectiveTabs.map(tab => {
              const isActive = tab.id === activeTab?.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedId(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-[#0b5394] text-white shadow-2xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[160px]">{tab.label}</span>
                </button>
              );
            })
          ) : (
            <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 min-w-0">
              <FileText className="w-4 h-4 text-[#0b5394] dark:text-sky-400 shrink-0" />
              <span className="truncate">{activeTab?.label || 'Vista previa del documento'}</span>
            </div>
          )}

          {lockedBadge && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
              <Lock className="w-3 h-3 text-slate-600 dark:text-slate-300" />
              <span>Archivo oficial bloqueado</span>
            </span>
          )}
        </div>

        {resolvedSourceUrl && (
          <button
            type="button"
            onClick={() =>
              void downloadRealPdf(
                resolvedSourceUrl,
                activeTab?.filename || getPdfDisplayName(resolvedSourceUrl, 'Documento_UNDC.pdf')
              )
            }
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#0b5394] dark:text-sky-400" />
            <span>Descargar PDF</span>
          </button>
        )}
      </div>

      {/* Contenedor del PDF embebido */}
      <div className="p-3 bg-slate-100 dark:bg-slate-950 flex-1">
        {blobState.loading ? (
          <div className={`${heightClass} flex items-center justify-center gap-2 text-xs text-slate-500`}>
            <Loader2 className="w-5 h-5 animate-spin text-[#0b5394]" />
            <span>Cargando documento PDF...</span>
          </div>
        ) : blobState.blobUrl ? (
          <iframe
            src={blobState.blobUrl}
            title={activeTab?.label || 'Visor PDF'}
            className={`w-full ${heightClass} rounded-xl border border-slate-200 dark:border-slate-800 bg-white`}
          />
        ) : (
          <div className={`${heightClass} flex flex-col items-center justify-center text-center p-6 text-xs text-slate-500 gap-2`}>
            <FileText className="w-8 h-8 text-slate-300" />
            <p>{blobState.error || 'Seleccione un documento para previsualizarlo.'}</p>
          </div>
        )}
      </div>
    </div>
  );
};
