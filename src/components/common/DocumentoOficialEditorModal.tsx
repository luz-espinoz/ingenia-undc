import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, FileEdit, Loader2, RefreshCw, X } from 'lucide-react';
import { resolveBackendApiUrl } from '../../services/db';
import { emitAppToast } from './ToastContainer';

export type TipoDocumentoOficialEditable =
  | 'INFORME_TECNICO'
  | 'INFORME_SUSTENTACION'
  | 'CONSTANCIA_DUPLICIDAD'
  | 'RESOLUCION_ASESOR'
  | 'RESOLUCION_JURADO'
  | 'RESOLUCION_PROYECTO'
  | 'RESOLUCION_SUSTENTACION';

export interface DocumentoOficialEditorModalProps {
  isOpen: boolean;
  expedienteId?: string;
  codigoProyecto?: string;
  tipo: TipoDocumentoOficialEditable;
  onClose: () => void;
  onSaved?: (datos: Record<string, any>) => void;
}

interface FieldDef {
  key: string;
  label: string;
  multiline?: boolean;
  rows?: number;
  half?: boolean;
  placeholder?: string;
}

const TITULOS_POR_TIPO: Record<TipoDocumentoOficialEditable, string> = {
  INFORME_TECNICO: 'Informe Técnico de Designación de Asesor',
  INFORME_SUSTENTACION: 'Informe de Conformidad y Programación de Sustentación',
  CONSTANCIA_DUPLICIDAD: 'Constancia de Verificación de No Duplicidad',
  RESOLUCION_ASESOR: 'Resolución Decanal — Designación de Asesor',
  RESOLUCION_JURADO: 'Resolución Decanal — Designación de Jurado',
  RESOLUCION_PROYECTO: 'Resolución Decanal — Aprobación de Proyecto',
  RESOLUCION_SUSTENTACION: 'Resolución Decanal — Autorización de Sustentación'
};

const CAMPOS_POR_TIPO: Record<TipoDocumentoOficialEditable, FieldDef[]> = {
  INFORME_TECNICO: [
    { key: 'numeroInforme', label: 'Número de Informe Técnico' },
    { key: 'fechaInformeStr', label: 'Fecha del Informe', half: true },
    { key: 'fechaFutStr', label: 'Fecha del F.U.T.', half: true },
    { key: 'expedienteAdmin', label: 'N° Expediente Administrativo / STD', half: true },
    { key: 'constanciaDuplicidadNro', label: 'N° Constancia No Duplicidad', half: true },
    { key: 'decanoNombre', label: 'Decano(a) Destinatario' },
    { key: 'directorUiNombre', label: 'Director(a) de Unidad de Investigación' },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'programaEstudios', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Docente Asesor', half: true },
    { key: 'coasesorNombre', label: 'Coasesor (opcional)', half: true },
    { key: 'fechaBachillerStr', label: 'Fecha de Grado de Bachiller (opcional)', half: true },
    { key: 'codigoGedipi', label: 'Código de Proyecto', half: true },
    { key: 'tituloProyecto', label: 'Título del Proyecto', multiline: true, rows: 3 }
  ],
  INFORME_SUSTENTACION: [
    { key: 'numeroInforme', label: 'Número de Informe (UI -> Decanato)' },
    { key: 'fechaStr', label: 'Fecha del Informe', half: true },
    { key: 'expedienteAdmin', label: 'N° Expediente / STD', half: true },
    { key: 'decanoNombre', label: 'Decano(a) Destinatario', half: true },
    { key: 'directorUiNombre', label: 'Director(a) de Unidad de Investigación', half: true },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'programaEstudios', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Docente Asesor', half: true },
    { key: 'juradosTexto', label: 'Jurado Evaluador', half: true },
    { key: 'fechaDefensa', label: 'Fecha de Sustentación', half: true },
    { key: 'horaDefensa', label: 'Hora de Sustentación', half: true },
    { key: 'modalidadDefensa', label: 'Modalidad', half: true },
    { key: 'lugarDefensa', label: 'Lugar / Auditorio', half: true },
    { key: 'voucherNumero', label: 'Comprobante TUPA N° 401', half: true },
    { key: 'similitudPorcentaje', label: 'Similitud / Antiplagio', half: true },
    { key: 'tituloProyecto', label: 'Título de la Tesis', multiline: true, rows: 3 }
  ],
  CONSTANCIA_DUPLICIDAD: [
    { key: 'numeroConstancia', label: 'Número de Verificación (ej. 032- 2026)', half: true },
    { key: 'fechaStr', label: 'Fecha (ej. 04 de noviembre del 2026)', half: true },
    { key: 'anioNombre', label: 'Nombre del Año Oficial' },
    { key: 'directorUiNombre', label: 'Director(a) de Unidad de Investigación' },
    { key: 'directorUiCargo', label: 'Cargo del Director(a)' },
    { key: 'tesistaNombre', label: 'Apellidos y Nombres del Tesista' },
    { key: 'tituloProyecto', label: 'Título del Proyecto de Investigación', multiline: true, rows: 3 },
    { key: 'resultadoAlicia', label: 'Resultado de verificación en ALICIA', multiline: true, rows: 3 }
  ],
  RESOLUCION_ASESOR: [
    { key: 'numeroResolucion', label: 'Número de Resolución Decanal' },
    { key: 'fechaStr', label: 'Fecha de Resolución', half: true },
    { key: 'fechaInformeStr', label: 'Fecha del Informe Técnico', half: true },
    { key: 'informeTecnicoNro', label: 'N° de Informe Técnico UI', half: true },
    { key: 'fechaFutStr', label: 'Fecha del F.U.T.', half: true },
    { key: 'decanoNombre', label: 'Decano(a) de la Facultad' },
    { key: 'directorUiNombre', label: 'Director(a) de Unidad de Investigación' },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'escuelaProfesional', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Docente Asesor', half: true },
    { key: 'coasesorNombre', label: 'Coasesor (opcional)', half: true },
    { key: 'tituloProyecto', label: 'Título del Proyecto', multiline: true, rows: 3 }
  ],
  RESOLUCION_JURADO: [
    { key: 'numeroResolucion', label: 'Número de Resolución Decanal' },
    { key: 'fechaStr', label: 'Fecha de Resolución', half: true },
    { key: 'rdAsesorNro', label: 'N° RD de Asesor', half: true },
    { key: 'informeTecnicoNro', label: 'N° Informe Técnico UI', half: true },
    { key: 'informeComiteNro', label: 'N° Acta / Informe de Comité', half: true },
    { key: 'decanoNombre', label: 'Decano(a) de la Facultad', half: true },
    { key: 'directorUiNombre', label: 'Director(a) de Unidad de Investigación', half: true },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'escuelaProfesional', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Asesor', half: true },
    { key: 'presidenteNombre', label: 'Presidente del Jurado', half: true },
    { key: 'secretarioNombre', label: 'Secretario del Jurado', half: true },
    { key: 'vocalNombre', label: 'Vocal del Jurado', half: true },
    { key: 'accesitario1Nombre', label: 'Accesitario 1 (opcional)', half: true },
    { key: 'accesitario2Nombre', label: 'Accesitario 2 (opcional)', half: true },
    { key: 'tituloProyecto', label: 'Título del Proyecto', multiline: true, rows: 3 }
  ],
  RESOLUCION_PROYECTO: [
    { key: 'numeroResolucion', label: 'Número de Resolución Decanal' },
    { key: 'fechaStr', label: 'Fecha de Resolución', half: true },
    { key: 'rdJuradoNro', label: 'N° RD de Jurado', half: true },
    { key: 'decanoNombre', label: 'Decano(a) de la Facultad' },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'escuelaProfesional', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Asesor' },
    { key: 'juradosTexto', label: 'Miembros del Jurado Evaluador' },
    { key: 'tituloProyecto', label: 'Título del Proyecto', multiline: true, rows: 3 }
  ],
  RESOLUCION_SUSTENTACION: [
    { key: 'numeroResolucion', label: 'Número de Resolución Decanal' },
    { key: 'fechaStr', label: 'Fecha de Resolución', half: true },
    { key: 'decanoNombre', label: 'Decano(a) de la Facultad', half: true },
    { key: 'tesistaNombre', label: 'Tesista(s)', half: true },
    { key: 'escuelaProfesional', label: 'Escuela Profesional', half: true },
    { key: 'asesorNombre', label: 'Asesor' },
    { key: 'juradosTexto', label: 'Miembros del Jurado Evaluador' },
    { key: 'fechaDefensa', label: 'Fecha de Sustentación', half: true },
    { key: 'horaDefensa', label: 'Hora de Sustentación', half: true },
    { key: 'lugarDefensa', label: 'Lugar / Auditorio', half: true },
    { key: 'modalidadDefensa', label: 'Modalidad', half: true },
    { key: 'tituloProyecto', label: 'Título del Proyecto', multiline: true, rows: 3 }
  ]
};

function getApiBase(): string {
  return resolveBackendApiUrl();
}

export const DocumentoOficialEditorModal: React.FC<DocumentoOficialEditorModalProps> = ({
  isOpen,
  expedienteId = '',
  codigoProyecto = '',
  tipo,
  onClose,
  onSaved
}) => {
  const [datos, setDatos] = useState<Record<string, any>>({});
  const [codigoResolved, setCodigoResolved] = useState(codigoProyecto);
  const [loadingInit, setLoadingInit] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const setSafePreviewUrl = useCallback((nextUrl: string | null) => {
    if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current && previewUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const fetchDocPdfBlob = useCallback(
    async (payloadDatos: Record<string, any>, options: { inline: boolean; guardar: boolean }) => {
      const token = sessionStorage.getItem('gedipi_auth_token') || localStorage.getItem('gedipi_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${getApiBase()}/plantillas/documento-oficial-personalizado`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          expedienteId,
          tipo,
          datos: payloadDatos,
          inline: options.inline,
          guardar: options.guardar
        })
      });
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Ruta no encontrada en el backend (404). Reinicie el servidor backend para cargar los nuevos cambios.');
        }
        const txt = await res.text().catch(() => '');
        try {
          const parsed = JSON.parse(txt);
          if (parsed?.error) throw new Error(String(parsed.error));
        } catch (e: any) {
          if (e?.message && !String(e.message).includes('JSON')) throw e;
        }
        throw new Error(txt && !txt.trim().startsWith('<') ? txt : `Error del servidor (${res.status}). Verifique que el backend esté activo.`);
      }
      return await res.blob();
    },
    [expedienteId, tipo]
  );

  const generarPreview = useCallback(
    async (payloadDatos: Record<string, any>) => {
      setLoadingPreview(true);
      try {
        const blob = await fetchDocPdfBlob(payloadDatos, { inline: true, guardar: false });
        const url = URL.createObjectURL(blob);
        setSafePreviewUrl(url);
      } catch (err: any) {
        emitAppToast({
          title: 'Error en vista previa',
          message: err?.message || 'No se pudo actualizar la vista previa del documento.',
          variant: 'warning'
        });
      } finally {
        setLoadingPreview(false);
      }
    },
    [fetchDocPdfBlob, setSafePreviewUrl]
  );

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadDatos = async () => {
      setLoadingInit(true);
      try {
        const qs = new URLSearchParams();
        if (expedienteId) qs.set('expedienteId', expedienteId);
        qs.set('tipo', tipo);
        const token = sessionStorage.getItem('gedipi_auth_token') || localStorage.getItem('gedipi_auth_token');
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${getApiBase()}/plantillas/documento-oficial-datos?${qs.toString()}`, { headers });
        const json = await res.json();
        if (!active) return;
        const d = json?.datos || {};
        setDatos(d);
        setCodigoResolved(json?.codigoProyecto || codigoProyecto || 'UNDC');
        await generarPreview(d);
      } catch {
        if (!active) return;
        await generarPreview({});
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    void loadDatos();
    return () => {
      active = false;
    };
  }, [isOpen, expedienteId, tipo, codigoProyecto, generarPreview]);

  if (!isOpen) return null;

  const fields = CAMPOS_POR_TIPO[tipo] || [];
  const updateField = (key: string, val: string) => {
    setDatos(prev => ({ ...prev, [key]: val }));
  };

  const handleGuardarYDescargar = async () => {
    setDownloading(true);
    try {
      const blob = await fetchDocPdfBlob(datos, { inline: false, guardar: true });
      const blobUrl = URL.createObjectURL(blob);
      setSafePreviewUrl(blobUrl);

      const safeCode = (codigoResolved || 'UNDC').replace(/[^a-zA-Z0-9_-]/g, '_');
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${tipo}_${safeCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      onSaved?.(datos);
      emitAppToast({
        title: 'Documento actualizado y descargado',
        message: 'Se guardaron los cambios y se descargó el PDF.',
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo descargar el PDF',
        message: err?.message || 'Error al generar el documento.',
        variant: 'warning'
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0b5394] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileEdit className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Editar y Descargar — {TITULOS_POR_TIPO[tipo]}
              </h3>
              <p className="text-[11px] text-blue-100 truncate">
                Ajuste los datos del documento, actualice la vista previa y descargue el PDF.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0"
            aria-label="Cerrar editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-4 sm:p-5 text-xs">
            {loadingInit ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#0b5394]" />
                <span>Cargando datos del documento...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {fields.map(f => (
                  <div key={f.key} className={f.half ? '' : 'sm:col-span-2'}>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      {f.label}
                    </label>
                    {f.multiline ? (
                      <textarea
                        rows={f.rows || 3}
                        value={String(datos[f.key] ?? '')}
                        onChange={e => updateField(f.key, e.target.value)}
                        placeholder={f.placeholder}
                        className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white leading-relaxed"
                      />
                    ) : (
                      <input
                        type="text"
                        value={String(datos[f.key] ?? '')}
                        onChange={e => updateField(f.key, e.target.value)}
                        placeholder={f.placeholder}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-950 flex flex-col min-h-[380px]">
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#0b5394]" />
                <span>Vista previa PDF</span>
              </span>
              <button
                type="button"
                disabled={loadingPreview || loadingInit}
                onClick={() => void generarPreview(datos)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
                <span>Actualizar vista previa</span>
              </button>
            </div>
            <div className="flex-1 relative min-h-0">
              {loadingPreview && (
                <div className="absolute inset-0 z-10 bg-white/70 dark:bg-slate-900/70 flex items-center justify-center gap-2 text-xs font-bold text-[#0b5394]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Actualizando PDF...</span>
                </div>
              )}
              {previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={`Vista previa ${TITULOS_POR_TIPO[tipo]}`}
                  className="w-full h-full min-h-[420px] border-0"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  Generando vista previa...
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 font-semibold"
          >
            Cerrar
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loadingPreview || loadingInit}
              onClick={() => void generarPreview(datos)}
              className="px-4 py-2 rounded-xl border border-[#0b5394] text-[#0b5394] dark:text-sky-300 dark:border-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
              <span>Actualizar vista previa</span>
            </button>
            <button
              type="button"
              disabled={downloading || loadingInit}
              onClick={() => void handleGuardarYDescargar()}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{downloading ? 'Generando PDF...' : 'Guardar y Descargar PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
