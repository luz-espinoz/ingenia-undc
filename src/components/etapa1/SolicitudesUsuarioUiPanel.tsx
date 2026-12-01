import React, { useCallback, useEffect, useState } from 'react';
import {
  UserCheck,
  CheckCircle2,
  XCircle,
  Eye,
  Download,
  Copy,
  Mail,
  Loader2,
  RefreshCw,
  FileText,
  X,
  Phone,
  GraduationCap
} from 'lucide-react';
import { SolicitudUsuarioApiItem } from '../../types';
import { proyectosApi } from '../../services/proyectosApi';
import {
  downloadRealPdf,
  fetchAuthenticatedPdfBlobUrl,
  isRealPdfUrl
} from '../../utils/pdfViewer';
import { emitAppToast } from '../common/ToastContainer';

export interface ApprovedCredentialSummary {
  codigo_std: string | null;
  nombres_apellidos: string;
  email: string;
  celular?: string;
  username: string;
  password_temporal: string;
  google_vinculado: boolean;
  email_enviado: boolean;
  email_detalle: string;
}

export interface SolicitudesUsuarioUiPanelProps {
  onUpdated?: () => void;
}

export const SolicitudesUsuarioUiPanel: React.FC<SolicitudesUsuarioUiPanelProps> = ({ onUpdated }) => {
  const [solicitudes, setSolicitudes] = useState<SolicitudUsuarioApiItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filtroTab, setFiltroTab] = useState<'PENDIENTES' | 'HISTORIAL'>('PENDIENTES');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Resumen de credenciales emitidas tras aprobar
  const [credencialesEmitidas, setCredencialesEmitidas] = useState<ApprovedCredentialSummary | null>(null);

  // Rechazo con motivo obligatorio
  const [rechazarItem, setRechazarItem] = useState<SolicitudUsuarioApiItem | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');

  // Visor PDF integrado
  const [visorItem, setVisorItem] = useState<SolicitudUsuarioApiItem | null>(null);
  const [visorDocTipo, setVisorDocTipo] = useState<'SUSTENTO' | 'CARGO'>('SUSTENTO');
  const [blobState, setBlobState] = useState<{
    loading: boolean;
    url: string | null;
    error: string | null;
  }>({ loading: false, url: null, error: null });

  const loadSolicitudes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await proyectosApi.fetchSolicitudesUsuarioRol();
      if (res?.ok && Array.isArray(res.solicitudes)) {
        setSolicitudes(res.solicitudes);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSolicitudes();
  }, [loadSolicitudes]);

  const activeVisorUrl =
    visorItem
      ? visorDocTipo === 'SUSTENTO'
        ? visorItem.sustento_pdf_url
        : visorItem.cargo_pdf_url
      : null;

  useEffect(() => {
    if (!visorItem || !activeVisorUrl || !isRealPdfUrl(activeVisorUrl)) {
      setBlobState({
        loading: false,
        url: null,
        error: visorItem ? 'Documento PDF no disponible.' : null
      });
      return;
    }
    let cancelled = false;
    let revokeUrl: string | null = null;
    setBlobState({ loading: true, url: null, error: null });

    fetchAuthenticatedPdfBlobUrl(activeVisorUrl)
      .then(res => {
        if (cancelled) {
          if (res.revokeNeeded) URL.revokeObjectURL(res.blobUrl);
          return;
        }
        if (res.revokeNeeded) revokeUrl = res.blobUrl;
        setBlobState({ loading: false, url: res.blobUrl, error: null });
      })
      .catch(err => {
        if (!cancelled) {
          setBlobState({
            loading: false,
            url: null,
            error: err?.message || 'No se pudo cargar el documento PDF.'
          });
        }
      });

    return () => {
      cancelled = true;
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [visorItem, activeVisorUrl]);

  const pendientes = solicitudes.filter(s => s.estado_flujo === 'DERIVADO_A_UI');
  const historial = solicitudes.filter(s => s.estado_flujo !== 'DERIVADO_A_UI');
  const listaVisible = filtroTab === 'PENDIENTES' ? pendientes : historial;

  const handleAprobar = async (sol: SolicitudUsuarioApiItem) => {
    setBusyId(sol.id);
    try {
      const res = await proyectosApi.aprobarYCrearUsuarioUi(sol.id);
      setCredencialesEmitidas({
        codigo_std: res.codigo_std,
        nombres_apellidos: res.credenciales.nombres_apellidos,
        email: res.credenciales.email,
        celular: sol.celular || undefined,
        username: res.credenciales.username,
        password_temporal: res.credenciales.password_temporal,
        google_vinculado: res.credenciales.google_vinculado,
        email_enviado: res.email_enviado,
        email_detalle: res.email_detalle
      });
      emitAppToast({
        title: `Usuario ${res.credenciales.username} creado`,
        message: 'Cuenta habilitada para acceso institucional y Google.',
        variant: 'success'
      });
      await loadSolicitudes();
      onUpdated?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo aprobar la solicitud',
        message: err?.message || 'Verifique que la solicitud haya sido derivada por Mesa de Partes.',
        variant: 'warning'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmarRechazo = async () => {
    if (!rechazarItem) return;
    if (!motivoRechazo.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Indique el motivo del rechazo de la solicitud.',
        variant: 'warning'
      });
      return;
    }
    setBusyId(rechazarItem.id);
    try {
      await proyectosApi.rechazarSolicitudUsuarioUi(rechazarItem.id, motivoRechazo.trim());
      emitAppToast({
        title: 'Solicitud rechazada',
        message: `Se registró la denegación de ${rechazarItem.codigo_std || rechazarItem.nombres_apellidos}.`,
        variant: 'info'
      });
      setRechazarItem(null);
      setMotivoRechazo('');
      await loadSolicitudes();
      onUpdated?.();
    } catch (err: any) {
      emitAppToast({
        title: 'Error al rechazar',
        message: err?.message || 'Intente nuevamente.',
        variant: 'warning'
      });
    } finally {
      setBusyId(null);
    }
  };

  const copiarCredenciales = async (cred: ApprovedCredentialSummary) => {
    const texto = [
      'INGENIA UNDC — CONSTANCIA DE CREDENCIALES DE ACCESO',
      `Solicitante: ${cred.nombres_apellidos}`,
      `Expediente STD: ${cred.codigo_std || '-'}`,
      `Usuario: ${cred.username}`,
      `Correo vinculado: ${cred.email}`,
      `Contraseña temporal: ${cred.password_temporal}`,
      'Nota: También puede ingresar directamente pulsando "Acceder con Google".'
    ].join('\n');
    try {
      await navigator.clipboard.writeText(texto);
      emitAppToast({
        title: 'Credenciales copiadas',
        message: `Usuario ${cred.username} copiado al portapapeles.`,
        variant: 'success'
      });
    } catch {
      // ignore
    }
  };

  const descargarConstanciaCredenciales = (cred: ApprovedCredentialSummary) => {
    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Constancia de Credenciales INGENIA UNDC - ${cred.username}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 680px; margin: 36px auto; color: #0f172a; line-height: 1.6; padding: 0 20px; }
    .box { border: 2px solid #0b5394; border-radius: 12px; padding: 24px; }
    .hdr { border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
    .hdr h1 { margin: 0; font-size: 18px; color: #0b5394; }
    .hdr p { margin: 4px 0 0; font-size: 12px; color: #475569; }
    .cred { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 16px 0; font-family: monospace; font-size: 14px; }
    .foot { font-size: 12px; color: #475569; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="box">
    <div class="hdr">
      <h1>UNIVERSIDAD NACIONAL DE CAÑETE — PLATAFORMA INGENIA UNDC</h1>
      <p>Unidad de Investigación • Constancia de Habilitación de Usuario (${cred.codigo_std || 'STD'})</p>
    </div>
    <p><strong>Investigador(a):</strong> ${cred.nombres_apellidos}</p>
    <div class="cred">
      <div><strong>Usuario institucional:</strong> ${cred.username}</div>
      <div><strong>Correo registrado:</strong> ${cred.email}</div>
      <div><strong>Contraseña temporal:</strong> ${cred.password_temporal}</div>
    </div>
    <p class="foot">
      En su primer ingreso con contraseña temporal se le solicitará definir una contraseña personal.
      Asimismo, su correo ya se encuentra habilitado para ingresar directamente con el botón <strong>Acceder con Google</strong>.
    </p>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Constancia_Credenciales_${cred.username}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Confirmación de usuario creado y entrega de credenciales */}
      {credencialesEmitidas && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-3 animate-in fade-in">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <h4 className="text-sm font-black text-emerald-950">
                  Usuario habilitado en INGENIA UNDC — {credencialesEmitidas.nombres_apellidos}
                </h4>
                <p className="text-xs text-emerald-800">
                  {credencialesEmitidas.email_enviado
                    ? 'Correo de bienvenida enviado automáticamente al solicitante.'
                    : credencialesEmitidas.email_detalle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCredencialesEmitidas(null)}
              className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-3.5 rounded-xl border border-emerald-200 text-xs">
            <div>
              <span className="text-[11px] text-slate-500 block">Usuario generado</span>
              <span className="font-mono font-black text-sm text-[#0b5394]">{credencialesEmitidas.username}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">Contraseña temporal</span>
              <span className="font-mono font-black text-sm text-slate-900">{credencialesEmitidas.password_temporal}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">Estado de correo</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Mail className="w-3.5 h-3.5" />
                {credencialesEmitidas.email_enviado ? 'Enviado por correo' : 'Entrega por constancia'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void copiarCredenciales(credencialesEmitidas)}
              className="px-3.5 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar credenciales</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const digits = String(credencialesEmitidas.celular || '').replace(/\D/g, '');
                const phone = digits.length === 9 ? `51${digits}` : digits;
                const msg = [
                  `Hola ${credencialesEmitidas.nombres_apellidos}, tu cuenta en la Plataforma INGENIA UNDC ya fue creada:`,
                  `• Correo: ${credencialesEmitidas.email}`,
                  `• Usuario: ${credencialesEmitidas.username}`,
                  `• Contraseña temporal: ${credencialesEmitidas.password_temporal}`,
                  `Puedes ingresar con tu correo y contraseña en la plataforma.`
                ].join('\n');
                const url = phone
                  ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
                  : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Enviar por WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => descargarConstanciaCredenciales(credencialesEmitidas)}
              className="px-3.5 py-2 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100/50 text-emerald-900 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar constancia</span>
            </button>
          </div>
        </div>
      )}

      {/* Cabecera de sección */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#0b5394] dark:text-sky-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Solicitudes de Acceso (FUT)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Solicitudes de tesistas verificadas y derivadas por Mesa de Partes (STD)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setFiltroTab('PENDIENTES')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  filtroTab === 'PENDIENTES'
                    ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Por aprobar ({pendientes.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroTab('HISTORIAL')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  filtroTab === 'HISTORIAL'
                    ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Historial ({historial.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadSolicitudes()}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              title="Actualizar"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Lista de solicitudes */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {listaVisible.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-500">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
              {filtroTab === 'PENDIENTES'
                ? 'No hay solicitudes de usuario pendientes de aprobación.'
                : 'Aún no hay solicitudes atendidas en el historial.'}
            </div>
          ) : (
            listaVisible.map(sol => {
              const esPendienteUi = sol.estado_flujo === 'DERIVADO_A_UI';
              return (
                <div
                  key={sol.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors text-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-xs px-2.5 py-0.5 rounded bg-blue-50 text-[#0b5394] border border-blue-200">
                        {sol.codigo_std || sol.id}
                      </span>
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {sol.nombres_apellidos}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        DNI {sol.dni_codigo}
                      </span>
                      {sol.google_verificado && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          Verificado con Google
                        </span>
                      )}
                      {sol.username_generado && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          Usuario: {sol.username_generado}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        {sol.escuela_profesional}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {sol.email_institucional}
                      </span>
                      {sol.celular && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {sol.celular}
                        </span>
                      )}
                    </div>

                    {sol.motivo_observacion && (
                      <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                        <strong>Motivo:</strong> {sol.motivo_observacion}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(sol.sustento_pdf_url || sol.cargo_pdf_url) && (
                      <button
                        type="button"
                        onClick={() => {
                          setVisorItem(sol);
                          setVisorDocTipo(sol.sustento_pdf_url ? 'SUSTENTO' : 'CARGO');
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                        <span>Ver Sustento PDF</span>
                      </button>
                    )}

                    {esPendienteUi ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === sol.id}
                          onClick={() => void handleAprobar(sol)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                        >
                          {busyId === sol.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5" />
                          )}
                          <span>Aprobar y Crear Usuario</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === sol.id}
                          onClick={() => {
                            setRechazarItem(sol);
                            setMotivoRechazo('');
                          }}
                          className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Rechazar</span>
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          sol.estado_flujo === 'APROBADO'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {sol.estado_flujo === 'APROBADO' ? 'Aprobado' : 'Rechazado'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Modal Visor de Sustento PDF y Cargo STD */}
      {visorItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setVisorItem(null)}
        >
          <div
            className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[92vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0b5394] text-white flex items-center justify-between">
              <div>
                <p className="font-bold text-sm">
                  {visorItem.codigo_std || 'Solicitud de Usuario'} — {visorItem.nombres_apellidos}
                </p>
                <p className="text-[11px] text-sky-100">
                  DNI {visorItem.dni_codigo} • {visorItem.escuela_profesional}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVisorItem(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {visorItem.sustento_pdf_url && (
                  <button
                    type="button"
                    onClick={() => setVisorDocTipo('SUSTENTO')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                      visorDocTipo === 'SUSTENTO'
                        ? 'bg-[#0b5394] text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Sustento PDF</span>
                  </button>
                )}
                {visorItem.cargo_pdf_url && (
                  <button
                    type="button"
                    onClick={() => setVisorDocTipo('CARGO')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                      visorDocTipo === 'CARGO'
                        ? 'bg-[#0b5394] text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Cargo STD</span>
                  </button>
                )}
              </div>

              {activeVisorUrl && isRealPdfUrl(activeVisorUrl) && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadRealPdf(
                      activeVisorUrl,
                      visorDocTipo === 'SUSTENTO'
                        ? visorItem.sustento_nombre || 'Sustento.pdf'
                        : `Cargo_${visorItem.codigo_std || 'STD'}.pdf`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#0b5394]" />
                  <span>Descargar PDF</span>
                </button>
              )}
            </div>

            <div className="p-4 bg-slate-100 dark:bg-slate-950 flex-1 overflow-y-auto">
              {blobState.loading ? (
                <div className="h-[62vh] flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#0b5394]" />
                  <span>Cargando documento PDF...</span>
                </div>
              ) : blobState.url ? (
                <iframe
                  src={blobState.url}
                  title="Visor Sustento Solicitud"
                  className="w-full h-[64vh] rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="h-[62vh] flex items-center justify-center text-xs text-slate-500">
                  {blobState.error || 'Documento no disponible.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal limpio de Rechazo */}
      {rechazarItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRechazarItem(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Rechazar solicitud {rechazarItem.codigo_std || ''}
              </h4>
              <button
                type="button"
                onClick={() => setRechazarItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Motivo del rechazo *
                </label>
                <textarea
                  rows={3}
                  value={motivoRechazo}
                  onChange={e => setMotivoRechazo(e.target.value)}
                  placeholder="Indique el motivo por el cual no procede la solicitud..."
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRechazarItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busyId === rechazarItem.id}
                  onClick={() => void handleConfirmarRechazo()}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {busyId === rechazarItem.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirmar rechazo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
