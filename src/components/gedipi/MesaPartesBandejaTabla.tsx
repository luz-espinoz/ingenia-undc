import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FileText,
  Eye,
  Download,
  Loader2,
  RefreshCw,
  CheckCircle2,
  X,
  Inbox,
  Search
} from 'lucide-react';
import { SolicitudUsuarioApiItem, TramiteMesaPartesItem, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import {
  downloadRealPdf,
  fetchAuthenticatedPdfBlobUrl,
  isRealPdfUrl
} from '../../utils/pdfViewer';
import { emitAppToast } from '../common/ToastContainer';

export interface MesaPartesBandejaTablaProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onRefreshDashboard?: () => void;
}

type PillFiltroIngresos = 'TODOS' | 'PENDIENTES' | 'SUBSANADOS';

interface TabbedDocItem {
  id: string;
  label: string;
  filename: string;
  url: string;
}

function getEstadoBadge(estado: string): { text: string; cls: string } {
  switch (estado) {
    case 'DERIVADO_A_UI':
      return {
        text: 'Derivado a UI',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
      };
    case 'OBSERVADO':
      return {
        text: 'Observado',
        cls: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
      };
    case 'SUBSANADO':
      return {
        text: 'Subsanado',
        cls: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
      };
    default:
      return {
        text: 'Pendiente',
        cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
      };
  }
}

function formatTipoTramiteLabel(tipo: string): string {
  switch (tipo) {
    case 'SOLICITUD_USUARIO':
      return 'Solicitud de Usuario';
    case 'FUT_DESIGNACION_ASESOR':
      return 'Designación de Asesor';
    case 'FUT_DESIGNACION_JURADO':
      return 'Designación de Jurado';
    case 'FUT_FECHA_SUSTENTACION':
      return 'Fecha de Sustentación';
    default:
      return tipo.replace(/_/g, ' ');
  }
}

function formatTabDocLabel(tipoDoc: string, index: number): string {
  switch (tipoDoc) {
    case 'SUSTENTO_USUARIO':
      return '1. Sustento PDF';
    case 'FUT_DESIGNACION_ASESOR':
      return '1. F.U.T. firmado';
    case 'FORMATO_01_FIRMADO':
      return '2. Formato 01';
    case 'BACHILLER_O_HISTORIAL':
      return '3. Bachiller / Historial';
    case 'DJ_ASESOR_EXTERNO':
      return '4. DJ Asesor Externo';
    case 'FUT_DESIGNACION_JURADO':
    case 'FUT_JURADO_FIRMADO':
      return '1. F.U.T. Jurado';
    case 'FUT_FECHA_SUSTENTACION':
    case 'FUT_SUSTENTACION_FIRMADO':
      return '1. F.U.T. Sustentación';
    default:
      return `Doc. ${index + 1}`;
  }
}

function mapSolicitudUsuarioToMesaPartesRow(sol: SolicitudUsuarioApiItem): TramiteMesaPartesItem & {
  es_solicitud_usuario?: boolean;
  solicitud_usuario_id?: string;
} {
  const estadoStd =
    sol.estado_flujo === 'OBSERVADO_STD'
      ? 'OBSERVADO'
      : sol.estado_flujo === 'DERIVADO_A_UI' || sol.estado_flujo === 'APROBADO' || sol.estado_flujo === 'RECHAZADO'
      ? 'DERIVADO_A_UI'
      : 'INGRESADO';

  const archivos: any[] = [];
  if (sol.sustento_pdf_url) {
    archivos.push({
      tipo_documento: 'SUSTENTO_USUARIO',
      nombre_archivo: sol.sustento_nombre || 'Sustento_Academico.pdf',
      archivo_url: sol.sustento_pdf_url,
      hash_sha256: '',
      tamano_bytes: 0
    });
  }

  return {
    id: `solusr::${sol.id}`,
    solicitud_usuario_id: sol.id,
    es_solicitud_usuario: true,
    codigo_std: sol.codigo_std || sol.id,
    expediente_id: sol.escuela_profesional,
    codigo_proyecto: sol.escuela_profesional,
    titulo_proyecto: sol.email_institucional,
    remitente_usuario_id: sol.usuario_creado_id || '',
    remitente_nombre: sol.nombres_apellidos,
    remitente_email: sol.email_institucional,
    tipo_persona: 'PERSONA_NATURAL',
    dni_remitente: sol.dni_codigo,
    tipo_tramite: 'SOLICITUD_USUARIO' as any,
    asunto: `Solicitud de creación de usuario GEDIPI — ${sol.nombres_apellidos} (${sol.escuela_profesional})`,
    estado_std: estadoStd as any,
    motivo_observacion: sol.motivo_observacion || null,
    cargo_pdf_url: sol.cargo_pdf_url || '',
    archivos_json: archivos,
    fecha_ingreso: sol.fecha_solicitud || new Date().toISOString(),
    fecha_derivacion: sol.fecha_derivacion || null
  } as any;
}

export const MesaPartesBandejaTabla: React.FC<MesaPartesBandejaTablaProps> = ({
  activeSection,
  onRefreshDashboard
}) => {
  const [tramites, setTramites] = useState<Array<TramiteMesaPartesItem & { es_solicitud_usuario?: boolean; solicitud_usuario_id?: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [pillFiltro, setPillFiltro] = useState<PillFiltroIngresos>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal visor con pestañas (PDFs + Cargo)
  const [visorTramite, setVisorTramite] = useState<TramiteMesaPartesItem | null>(null);
  const [activeTabId, setActiveTabId] = useState<string>('');
  const [blobState, setBlobState] = useState<{
    loading: boolean;
    url: string | null;
    error: string | null;
  }>({ loading: false, url: null, error: null });

  // Modal limpio de Observación con motivo obligatorio
  const [observarTramite, setObservarTramite] = useState<TramiteMesaPartesItem | null>(null);
  const [motivoObservacion, setMotivoObservacion] = useState('');

  const sectionMode: 'mp-ingresos' | 'mp-derivados' | 'mp-observados' =
    activeSection === 'mp-derivados'
      ? 'mp-derivados'
      : activeSection === 'mp-observados'
      ? 'mp-observados'
      : 'mp-ingresos';

  const loadBandeja = useCallback(async () => {
    setLoading(true);
    try {
      const [mpRes, solRes] = await Promise.allSettled([
        proyectosApi.fetchMesaPartesBandeja(),
        proyectosApi.fetchSolicitudesUsuarioRol()
      ]);

      const merged: Array<TramiteMesaPartesItem & { es_solicitud_usuario?: boolean; solicitud_usuario_id?: string }> = [];

      if (solRes.status === 'fulfilled' && solRes.value?.ok && Array.isArray(solRes.value.solicitudes)) {
        for (const sol of solRes.value.solicitudes) {
          merged.push(mapSolicitudUsuarioToMesaPartesRow(sol));
        }
      }

      if (mpRes.status === 'fulfilled' && mpRes.value?.ok && Array.isArray(mpRes.value.tramites)) {
        merged.push(...mpRes.value.tramites);
        setTramites(merged);
        return;
      }

      if (merged.length > 0) {
        merged.push(...dbService.getTramitesMesaPartes());
        setTramites(merged);
        return;
      }
    } catch {
      // Fallback cache local
    } finally {
      setLoading(false);
    }
    setTramites(dbService.getTramitesMesaPartes());
  }, []);

  useEffect(() => {
    void loadBandeja();
  }, [loadBandeja]);

  const filasFiltradas = useMemo(() => {
    return tramites.filter(t => {
      if (sectionMode === 'mp-derivados') {
        if (t.estado_std !== 'DERIVADO_A_UI') return false;
      } else if (sectionMode === 'mp-observados') {
        if (t.estado_std !== 'OBSERVADO') return false;
      } else {
        // Bandeja de Ingresos con pills: Todos, Pendientes, Subsanados
        if (pillFiltro === 'PENDIENTES' && t.estado_std !== 'INGRESADO' && t.estado_std !== 'EN_REVISION_STD') {
          return false;
        }
        if (pillFiltro === 'SUBSANADOS' && t.estado_std !== 'SUBSANADO') {
          return false;
        }
      }

      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase();
      return (
        t.codigo_std.toLowerCase().includes(q) ||
        (t.remitente_nombre || '').toLowerCase().includes(q) ||
        (t.dni_remitente || '').toLowerCase().includes(q) ||
        (t.codigo_proyecto || '').toLowerCase().includes(q)
      );
    });
  }, [tramites, sectionMode, pillFiltro, busqueda]);

  const tabsVisor = useMemo<TabbedDocItem[]>(() => {
    if (!visorTramite) return [];
    const list: TabbedDocItem[] = [];
    const archivos = Array.isArray(visorTramite.archivos_json) ? visorTramite.archivos_json : [];
    archivos.forEach((doc, idx) => {
      if (doc?.archivo_url) {
        list.push({
          id: `doc-${idx}-${doc.tipo_documento}`,
          label: formatTabDocLabel(doc.tipo_documento, idx),
          filename: doc.nombre_archivo || `${doc.tipo_documento}.pdf`,
          url: doc.archivo_url
        });
      }
    });
    if (visorTramite.cargo_pdf_url) {
      list.push({
        id: 'cargo-std',
        label: 'Cargo STD',
        filename: `Cargo_${visorTramite.codigo_std}.pdf`,
        url: visorTramite.cargo_pdf_url
      });
    }
    return list;
  }, [visorTramite]);

  const activeTabObj = useMemo(
    () => tabsVisor.find(t => t.id === activeTabId) || tabsVisor[0] || null,
    [tabsVisor, activeTabId]
  );

  useEffect(() => {
    if (!activeTabObj || !isRealPdfUrl(activeTabObj.url)) {
      setBlobState({ loading: false, url: null, error: activeTabObj ? 'Archivo PDF no disponible.' : null });
      return;
    }
    let cancelled = false;
    let toRevoke: string | null = null;
    setBlobState({ loading: true, url: null, error: null });

    fetchAuthenticatedPdfBlobUrl(activeTabObj.url)
      .then(res => {
        if (cancelled) {
          if (res.revokeNeeded) URL.revokeObjectURL(res.blobUrl);
          return;
        }
        if (res.revokeNeeded) toRevoke = res.blobUrl;
        setBlobState({ loading: false, url: res.blobUrl, error: null });
      })
      .catch(err => {
        if (!cancelled) {
          setBlobState({ loading: false, url: null, error: err?.message || 'No se pudo cargar el documento PDF.' });
        }
      });

    return () => {
      cancelled = true;
      if (toRevoke) URL.revokeObjectURL(toRevoke);
    };
  }, [activeTabObj]);

  const openVisorTramite = (t: TramiteMesaPartesItem) => {
    setVisorTramite(t);
    const firstDoc = Array.isArray(t.archivos_json) && t.archivos_json[0]
      ? `doc-0-${t.archivos_json[0].tipo_documento}`
      : 'cargo-std';
    setActiveTabId(firstDoc);
  };

  const handleDerivarAUi = async (
    t: TramiteMesaPartesItem & { es_solicitud_usuario?: boolean; solicitud_usuario_id?: string }
  ) => {
    setBusyId(t.id);
    try {
      if (t.es_solicitud_usuario && t.solicitud_usuario_id) {
        const res = await proyectosApi.derivarSolicitudUsuarioAUi(
          t.solicitud_usuario_id,
          'Sustento académico verificado en Mesa de Partes y derivado a la Unidad de Investigación.'
        );
        emitAppToast({
          title: `Solicitud ${res.codigo_std || ''} derivada`,
          message: 'Enviada a la Unidad de Investigación para habilitación de cuenta.',
          variant: 'success'
        });
      } else {
        const res = await proyectosApi.derivarMesaPartesAUi(
          t.id,
          'Requisitos verificados y conformes. Se deriva el expediente a la Unidad de Investigación.'
        );
        emitAppToast({
          title: `Expediente ${res.codigo_std} derivado`,
          message: 'Enviado a la Unidad de Investigación.',
          variant: 'success'
        });
      }
      await loadBandeja();
      onRefreshDashboard?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo derivar',
        message: err?.message || 'Verifique el estado del expediente.',
        variant: 'warning'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmarObservar = async () => {
    if (!observarTramite) return;
    if (!motivoObservacion.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Indique el motivo de la observación.',
        variant: 'warning'
      });
      return;
    }
    setBusyId(observarTramite.id);
    try {
      const targetAny = observarTramite as TramiteMesaPartesItem & {
        es_solicitud_usuario?: boolean;
        solicitud_usuario_id?: string;
      };
      if (targetAny.es_solicitud_usuario && targetAny.solicitud_usuario_id) {
        const res = await proyectosApi.observarSolicitudUsuarioStd(
          targetAny.solicitud_usuario_id,
          motivoObservacion.trim()
        );
        emitAppToast({
          title: `Solicitud ${res.codigo_std || ''} observada`,
          message: 'Se registró la observación documental.',
          variant: 'info'
        });
      } else {
        const res = await proyectosApi.observarMesaPartes(observarTramite.id, {
          motivo_observacion: motivoObservacion.trim()
        });
        emitAppToast({
          title: `Expediente ${res.codigo_std} observado`,
          message: 'Se notificó al tesista para su subsanación.',
          variant: 'info'
        });
      }
      setObservarTramite(null);
      setMotivoObservacion('');
      await loadBandeja();
      onRefreshDashboard?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo registrar la observación',
        message: err?.message || 'Intente nuevamente.',
        variant: 'warning'
      });
    } finally {
      setBusyId(null);
    }
  };

  const tituloVista =
    sectionMode === 'mp-derivados'
      ? 'Expedientes Derivados a UI'
      : sectionMode === 'mp-observados'
      ? 'Expedientes Observados'
      : 'Bandeja de Mesa de Partes';

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
      {/* Cabecera minimalista con filtros en pills */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#0b5394] dark:text-sky-400 shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              {tituloVista}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Revisión documental y derivación a la Unidad de Investigación
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {sectionMode === 'mp-ingresos' && (
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs">
              {(
                [
                  { id: 'TODOS', label: 'Todos' },
                  { id: 'PENDIENTES', label: 'Pendientes' },
                  { id: 'SUBSANADOS', label: 'Subsanados' }
                ] as const
              ).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPillFiltro(p.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    pillFiltro === p.id
                      ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Buscar N° STD, DNI o nombre..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0b5394]"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadBandeja()}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title="Actualizar bandeja"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabla Principal Limpia */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-bold">N° STD</th>
              <th className="py-3 px-4 font-bold">Remitente</th>
              <th className="py-3 px-4 font-bold">Trámite / Proyecto</th>
              <th className="py-3 px-4 font-bold">Adjuntos</th>
              <th className="py-3 px-4 font-bold">Estado</th>
              <th className="py-3 px-4 font-bold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 px-4 text-center text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    No hay expedientes en esta vista.
                  </span>
                </td>
              </tr>
            ) : (
              filasFiltradas.map(t => {
                const st = getEstadoBadge(t.estado_std);
                const esTurnoMesaPartes =
                  t.estado_std === 'INGRESADO' ||
                  t.estado_std === 'SUBSANADO' ||
                  t.estado_std === 'EN_REVISION_STD';

                return (
                  <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300 whitespace-nowrap">
                      {t.codigo_std}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {t.remitente_nombre || 'Tesista UNDC'}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        DNI {t.dni_remitente || '—'}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {t.es_solicitud_usuario ? (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px]">
                            Solicitud de Usuario
                          </span>
                        ) : (
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatTipoTramiteLabel(t.tipo_tramite)}
                          </p>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate max-w-[260px] mt-0.5">
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {t.codigo_proyecto || t.expediente_id}
                        </span>
                        {t.titulo_proyecto ? ` · ${t.titulo_proyecto}` : ''}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openVisorTramite(t)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0b5394] dark:text-sky-400" />
                        <span>Ver PDFs + Cargo</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.cls}`}>
                        {st.text}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {esTurnoMesaPartes ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => void handleDerivarAUi(t)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                          >
                            {busyId === t.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>Derivar a UI</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => {
                              setObservarTramite(t);
                              setMotivoObservacion('');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-rose-300 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold text-xs transition-colors"
                          >
                            Observar
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL VISOR CON PESTAÑAS (LEER PDFs + CARGO SIN SALIR DE LA PANTALLA) */}
      {visorTramite && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setVisorTramite(null)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[92vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Cabecera del visor */}
            <div className="px-5 py-3.5 bg-[#0b5394] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-black">{visorTramite.codigo_std}</span>
                  <span className="text-blue-200">·</span>
                  <span className="text-xs text-blue-100 truncate">
                    {visorTramite.remitente_nombre || 'Tesista'} (DNI {visorTramite.dni_remitente})
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 truncate mt-0.5">{visorTramite.asunto}</p>
              </div>
              <button
                type="button"
                onClick={() => setVisorTramite(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/90 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Barra de pestañas de documentos + botón de descarga activa */}
            <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {tabsVisor.map(tab => {
                  const active = activeTabObj?.id === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTabId(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#0b5394] text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTabObj && isRealPdfUrl(activeTabObj.url) && (
                <button
                  type="button"
                  onClick={() => void downloadRealPdf(activeTabObj.url, activeTabObj.filename)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#0b5394]" />
                  <span>Descargar PDF</span>
                </button>
              )}
            </div>

            {/* Área del documento PDF */}
            <div className="p-4 flex-1 bg-slate-100 dark:bg-slate-950 overflow-y-auto">
              {blobState.loading ? (
                <div className="h-[62vh] flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#0b5394]" />
                  <span>Cargando documento PDF...</span>
                </div>
              ) : blobState.url ? (
                <iframe
                  src={blobState.url}
                  title={activeTabObj?.filename || 'Visor PDF'}
                  className="w-full h-[64vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="h-[62vh] flex items-center justify-center text-xs text-slate-500">
                  {blobState.error || 'Seleccione una pestaña para visualizar el documento.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIMPIO DE OBSERVACIÓN CON MOTIVO OBLIGATORIO */}
      {observarTramite && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setObservarTramite(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Observar expediente {observarTramite.codigo_std}
                </h4>
                <p className="text-[11px] text-slate-500">
                  El tesista subsanará manteniendo este mismo número de trámite.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setObservarTramite(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Motivo de la observación *
                </label>
                <textarea
                  rows={3}
                  value={motivoObservacion}
                  onChange={e => setMotivoObservacion(e.target.value)}
                  placeholder="Indique qué firma o documento requiere corrección..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setObservarTramite(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busyId === observarTramite.id}
                  onClick={() => void handleConfirmarObservar()}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {busyId === observarTramite.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirmar observación</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
