import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, FileEdit, Loader2, RefreshCw, X } from 'lucide-react';
import { resolveBackendApiUrl } from '../../services/db';
import { emitAppToast } from './ToastContainer';

export interface FutEditorModalProps {
  isOpen: boolean;
  expedienteId?: string;
  codigoProyecto?: string;
  tipoFut?: 'ASESOR' | 'JURADO' | 'SUSTENTACION';
  onClose: () => void;
}

interface FutFormState {
  solicito: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  nombres: string;
  dni: string;
  domicilio: string;
  distrito: string;
  provincia: string;
  departamento: string;
  email: string;
  telefono: string;
  celular: string;
  fundamentacion: string;
  documentosAdjuntos: string;
}

const EMPTY_FORM: FutFormState = {
  solicito: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  nombres: '',
  dni: '',
  domicilio: '',
  distrito: 'San Vicente',
  provincia: 'Cañete',
  departamento: 'Lima',
  email: '',
  telefono: '',
  celular: '',
  fundamentacion: '',
  documentosAdjuntos: ''
};

function getApiBase(): string {
  return resolveBackendApiUrl();
}

export const FutEditorModal: React.FC<FutEditorModalProps> = ({
  isOpen,
  expedienteId = '',
  codigoProyecto = '',
  tipoFut = 'ASESOR',
  onClose
}) => {
  const [form, setForm] = useState<FutFormState>(EMPTY_FORM);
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

  const fetchFutPdfBlob = useCallback(
    async (data: FutFormState, options: { inline: boolean; guardar: boolean }) => {
      const token = sessionStorage.getItem('gedipi_auth_token') || localStorage.getItem('gedipi_auth_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${getApiBase()}/plantillas/fut-personalizado`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          expedienteId,
          tipoFut,
          ...data,
          inline: options.inline,
          guardar: options.guardar
        })
      });
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Ruta no encontrada en el backend (404). Reinicie el servidor backend para cargar los nuevos cambios.');
        }
        const text = await res.text().catch(() => '');
        try {
          const parsed = JSON.parse(text);
          if (parsed?.error) throw new Error(String(parsed.error));
        } catch (e: any) {
          if (e?.message && !String(e.message).includes('JSON')) throw e;
        }
        throw new Error(text && !text.trim().startsWith('<') ? text : `Error del servidor (${res.status}). Verifique que el backend esté activo.`);
      }
      return await res.blob();
    },
    [expedienteId, tipoFut]
  );

  const generarPreview = useCallback(
    async (data: FutFormState) => {
      setLoadingPreview(true);
      try {
        const blob = await fetchFutPdfBlob(data, { inline: true, guardar: false });
        const url = URL.createObjectURL(blob);
        setSafePreviewUrl(url);
      } catch (err: any) {
        emitAppToast({
          title: 'Error en vista previa',
          message: err?.message || 'No se pudo actualizar la vista previa del F.U.T.',
          variant: 'warning'
        });
      } finally {
        setLoadingPreview(false);
      }
    },
    [fetchFutPdfBlob, setSafePreviewUrl]
  );

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadDatos = async () => {
      setLoadingInit(true);
      try {
        const qs = new URLSearchParams();
        if (expedienteId) qs.set('expedienteId', expedienteId);
        qs.set('tipoFut', tipoFut);
        const token = sessionStorage.getItem('gedipi_auth_token') || localStorage.getItem('gedipi_auth_token');
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(`${getApiBase()}/plantillas/fut-datos?${qs.toString()}`, { headers });
        const json = await res.json();
        if (!active) return;
        const d = json?.datos || {};
        const nextForm: FutFormState = {
          solicito: String(d.solicito || ''),
          apellidoPaterno: String(d.apellidoPaterno || ''),
          apellidoMaterno: String(d.apellidoMaterno || ''),
          nombres: String(d.nombres || ''),
          dni: String(d.dni || ''),
          domicilio: String(d.domicilio || ''),
          distrito: String(d.distrito || 'San Vicente'),
          provincia: String(d.provincia || 'Cañete'),
          departamento: String(d.departamento || 'Lima'),
          email: String(d.email || ''),
          telefono: String(d.telefono || ''),
          celular: String(d.celular || ''),
          fundamentacion: String(d.fundamentacion || ''),
          documentosAdjuntos: String(d.documentosAdjuntos || '')
        };
        setForm(nextForm);
        setCodigoResolved(json?.codigoProyecto || codigoProyecto || 'UNDC');
        await generarPreview(nextForm);
      } catch {
        if (!active) return;
        await generarPreview(EMPTY_FORM);
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    void loadDatos();
    return () => {
      active = false;
    };
  }, [isOpen, expedienteId, tipoFut, codigoProyecto, generarPreview]);

  if (!isOpen) return null;

  const updateField = (key: keyof FutFormState, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleDescargar = async () => {
    setDownloading(true);
    try {
      const blob = await fetchFutPdfBlob(form, { inline: false, guardar: true });
      const blobUrl = URL.createObjectURL(blob);
      setSafePreviewUrl(blobUrl);

      const prefix = tipoFut === 'JURADO' ? 'FUT_Designacion_Jurado' : 'FUT_Designacion_Asesor';
      const safeCode = (codigoResolved || 'UNDC').replace(/[^a-zA-Z0-9_-]/g, '_');
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${prefix}_${safeCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      emitAppToast({
        title: 'F.U.T. actualizado y descargado',
        message: 'Sus cambios quedaron guardados y el PDF oficial está listo para firmar.',
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo descargar el F.U.T.',
        message: err?.message || 'Error al generar el documento PDF.',
        variant: 'warning'
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-5 py-3.5 bg-[#0b5394] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileEdit className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                Editar y Descargar F.U.T. Oficial — {tipoFut === 'JURADO' ? 'Designación de Jurado' : 'Designación de Asesor'}
              </h3>
              <p className="text-[11px] text-blue-100 truncate">
                Modifique los datos que necesite, actualice la vista previa y descargue su PDF listo para firmar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors shrink-0"
            aria-label="Cerrar editor F.U.T."
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Split-Screen */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Izquierda: Formulario editable */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
            {loadingInit ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#0b5394]" />
                <span>Cargando datos del expediente...</span>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-700 dark:text-slate-200">
                    I. Solicito (Sumilla)
                  </label>
                  <input
                    type="text"
                    value={form.solicito}
                    onChange={e => updateField('solicito', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="font-bold text-[#0b5394] dark:text-sky-400">IV. Datos del solicitante</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Apellido Paterno
                      </label>
                      <input
                        type="text"
                        value={form.apellidoPaterno}
                        onChange={e => updateField('apellidoPaterno', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Apellido Materno
                      </label>
                      <input
                        type="text"
                        value={form.apellidoMaterno}
                        onChange={e => updateField('apellidoMaterno', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Nombres
                      </label>
                      <input
                        type="text"
                        value={form.nombres}
                        onChange={e => updateField('nombres', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        DNI
                      </label>
                      <input
                        type="text"
                        value={form.dni}
                        onChange={e => updateField('dni', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="font-bold text-[#0b5394] dark:text-sky-400">V. Domicilio y contacto</p>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Dirección / Domicilio
                    </label>
                    <input
                      type="text"
                      value={form.domicilio}
                      onChange={e => updateField('domicilio', e.target.value)}
                      placeholder="Ej. Jr. San Martín N° 240"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Distrito
                      </label>
                      <input
                        type="text"
                        value={form.distrito}
                        onChange={e => updateField('distrito', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Provincia
                      </label>
                      <input
                        type="text"
                        value={form.provincia}
                        onChange={e => updateField('provincia', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Departamento
                      </label>
                      <input
                        type="text"
                        value={form.departamento}
                        onChange={e => updateField('departamento', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Correo electrónico
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={e => updateField('email', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Teléfono
                      </label>
                      <input
                        type="text"
                        value={form.telefono}
                        onChange={e => updateField('telefono', e.target.value)}
                        placeholder="Opcional"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Celular
                      </label>
                      <input
                        type="text"
                        value={form.celular}
                        onChange={e => updateField('celular', e.target.value)}
                        placeholder="9 dígitos"
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block font-bold text-[#0b5394] dark:text-sky-400">
                    VI. Fundamentación de la solicitud
                  </label>
                  <textarea
                    rows={5}
                    value={form.fundamentacion}
                    onChange={e => updateField('fundamentacion', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block font-bold text-[#0b5394] dark:text-sky-400">
                    VII. Anexos / Documentos adjuntos (uno por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={form.documentosAdjuntos}
                    onChange={e => updateField('documentosAdjuntos', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 leading-relaxed"
                  />
                </div>
              </>
            )}
          </div>

          {/* Derecha: Vista previa en vivo del PDF oficial */}
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-950 flex flex-col min-h-[380px]">
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#0b5394]" />
                <span>Vista previa del F.U.T. oficial (PDF)</span>
              </span>
              <button
                type="button"
                disabled={loadingPreview || loadingInit}
                onClick={() => void generarPreview(form)}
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
                  title="Vista previa F.U.T. oficial"
                  className="w-full h-full min-h-[420px] border-0"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  Generando vista previa del F.U.T....
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Barra inferior de acciones */}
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
              onClick={() => void generarPreview(form)}
              className="px-4 py-2 rounded-xl border border-[#0b5394] text-[#0b5394] dark:text-sky-300 dark:border-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
              <span>Actualizar vista previa</span>
            </button>
            <button
              type="button"
              disabled={downloading || loadingInit}
              onClick={() => void handleDescargar()}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{downloading ? 'Generando PDF...' : 'Guardar y Descargar F.U.T. (PDF)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
