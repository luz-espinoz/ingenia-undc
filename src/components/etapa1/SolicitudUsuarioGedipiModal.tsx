import React, { useEffect, useState } from 'react';
import {
  X,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Download,
  FileText,
  Search,
  Loader2,
  Upload
} from 'lucide-react';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';
import { proyectosApi, resolveBackendApiUrl } from '../../services/proyectosApi';

export interface GoogleAccountPrefill {
  email: string;
  nombre_google?: string;
  given_name?: string;
  family_name?: string;
  googlePrefillToken: string;
}

interface SolicitudUsuarioGedipiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  googlePrefill?: GoogleAccountPrefill | null;
  initialTab?: 'solicitar' | 'consultar';
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes('base64,') ? result.split('base64,')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF seleccionado.'));
    reader.readAsDataURL(file);
  });
}

function normalizePublicCargoDownloadUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  let target = rawUrl.trim();
  if (target.startsWith('/api/')) {
    const baseApi = resolveBackendApiUrl(); // e.g. http://localhost:4000/api or /api
    target = `${baseApi}${target.slice(4)}`;
  }
  const sep = target.includes('?') ? '&' : '?';
  return `${target}${sep}download=1`;
}

function formatEstadoFlujoPublico(estadoFlujo?: string | null): { label: string; cls: string } {
  switch (estadoFlujo) {
    case 'DERIVADO_A_UI':
      return {
        label: 'En revisión por Unidad de Investigación',
        cls: 'bg-blue-50 text-blue-800 border-blue-200'
      };
    case 'OBSERVADO_STD':
      return {
        label: 'Observado en Mesa de Partes',
        cls: 'bg-rose-50 text-rose-800 border-rose-200'
      };
    case 'APROBADO':
      return {
        label: 'Aprobado — Ya puede iniciar sesión',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200'
      };
    case 'RECHAZADO':
      return {
        label: 'No procedente',
        cls: 'bg-rose-50 text-rose-800 border-rose-200'
      };
    default:
      return {
        label: 'En revisión por Mesa de Partes',
        cls: 'bg-amber-50 text-amber-800 border-amber-200'
      };
  }
}

export const SolicitudUsuarioGedipiModal: React.FC<SolicitudUsuarioGedipiModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  googlePrefill,
  initialTab = 'solicitar'
}) => {
  const [tab, setTab] = useState<'solicitar' | 'consultar'>(initialTab);
  const [escuelasCatalogo, setEscuelasCatalogo] = useState<Array<{ nombre: string; facultad?: string }>>(
    () => ESCUELAS_Y_PROGRAMAS_UNDC.map(e => ({ nombre: e.nombre, facultad: e.facultad }))
  );

  // Campos de Nueva Solicitud
  const [dni, setDni] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [nombres, setNombres] = useState('');
  const [escuela, setEscuela] = useState(ESCUELAS_Y_PROGRAMAS_UNDC[0]?.nombre || 'Ingeniería de Sistemas');
  const [celular, setCelular] = useState('');
  const [email, setEmail] = useState('');
  const [sustentoFile, setSustentoFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    codigo_std: string;
    cargo_pdf_url: string;
  } | null>(null);

  // Campos de Consulta Pública
  const [consultaDni, setConsultaDni] = useState('');
  const [consultaEmail, setConsultaEmail] = useState('');
  const [consultando, setConsultando] = useState(false);
  const [consultaError, setConsultaError] = useState<string | null>(null);
  const [consultaResultado, setConsultaResultado] = useState<{
    encontrada: boolean;
    solicitud: {
      codigo_std: string | null;
      nombres_apellidos: string;
      email_institucional: string;
      escuela_profesional: string;
      estado_flujo: string;
      motivo_observacion: string | null;
      cargo_pdf_url: string | null;
    } | null;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setErrorMsg(null);
    setCreatedResult(null);
    setConsultaError(null);

    proyectosApi
      .fetchCatalogos()
      .then(cat => {
        if (Array.isArray(cat?.escuelas_profesionales) && cat.escuelas_profesionales.length > 0) {
          const mapped = cat.escuelas_profesionales.map(e => ({
            nombre: e.nombre,
            facultad: e.facultad
          }));
          setEscuelasCatalogo(mapped);
          setEscuela(prev => (mapped.some(m => m.nombre === prev) ? prev : mapped[0].nombre));
        }
      })
      .catch(() => {});
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    if (googlePrefill) {
      setEmail(googlePrefill.email);
      if (googlePrefill.given_name) {
        setNombres(googlePrefill.given_name);
      } else if (googlePrefill.nombre_google) {
        const parts = googlePrefill.nombre_google.trim().split(/\s+/);
        if (parts.length >= 1) setNombres(parts[0]);
      }
      if (googlePrefill.family_name) {
        const famParts = googlePrefill.family_name.trim().split(/\s+/);
        setApellidoPaterno(famParts[0] || '');
        setApellidoMaterno(famParts.slice(1).join(' '));
      } else if (googlePrefill.nombre_google && !googlePrefill.given_name) {
        const parts = googlePrefill.nombre_google.trim().split(/\s+/);
        if (parts.length >= 2) {
          setApellidoPaterno(parts[parts.length - 2] || parts[1] || '');
          setApellidoMaterno(parts.length >= 3 ? parts[parts.length - 1] : '');
        }
      }
    }
  }, [isOpen, googlePrefill]);

  if (!isOpen) return null;

  const isGoogleLocked = Boolean(googlePrefill?.googlePrefillToken && googlePrefill?.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!dni.trim() || !apellidoPaterno.trim() || !nombres.trim() || !email.trim() || !escuela.trim()) {
      setErrorMsg('Complete todos los datos personales y académicos requeridos.');
      return;
    }
    if (!sustentoFile) {
      setErrorMsg('Adjunte su documento de sustento en formato PDF (F.U.T. o constancia de matrícula/egresado).');
      return;
    }

    setSubmitting(true);
    try {
      const pdfBase64 = await readFileAsBase64(sustentoFile);
      const selectedEscuelaObj = escuelasCatalogo.find(it => it.nombre === escuela);
      const res = await proyectosApi.solicitarCuentaPublica({
        dni_codigo: dni.trim(),
        apellido_paterno: apellidoPaterno.trim(),
        apellido_materno: apellidoMaterno.trim(),
        nombres: nombres.trim(),
        email_institucional: email.trim().toLowerCase(),
        celular: celular.trim(),
        escuela_profesional: escuela,
        facultad: selectedEscuelaObj?.facultad || 'Universidad Nacional de Cañete',
        googlePrefillToken: googlePrefill?.googlePrefillToken,
        sustento_pdf_base64: pdfBase64,
        sustento_nombre: sustentoFile.name
      });

      setCreatedResult({
        codigo_std: res.codigo_std,
        cargo_pdf_url: res.cargo_pdf_url
      });
      onSuccess?.();
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo enviar la solicitud de acceso.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConsultar = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsultaError(null);
    setConsultaResultado(null);
    if (!consultaDni.trim() && !consultaEmail.trim()) {
      setConsultaError('Ingrese su número de DNI o correo electrónico para consultar.');
      return;
    }
    setConsultando(true);
    try {
      const res = await proyectosApi.consultarEstadoSolicitudPublica({
        dni: consultaDni.trim() || undefined,
        email: consultaEmail.trim() || undefined
      });
      setConsultaResultado({
        encontrada: res.encontrada,
        solicitud: res.solicitud
          ? {
              codigo_std: res.solicitud.codigo_std,
              nombres_apellidos: res.solicitud.nombres_apellidos,
              email_institucional: res.solicitud.email_institucional,
              escuela_profesional: res.solicitud.escuela_profesional,
              estado_flujo: res.solicitud.estado_flujo,
              motivo_observacion: res.solicitud.motivo_observacion,
              cargo_pdf_url: res.solicitud.cargo_pdf_url
            }
          : null
      });
    } catch (err: any) {
      setConsultaError(err?.message || 'No se pudo consultar el estado de la solicitud.');
    } finally {
      setConsultando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Encabezado limpio GEDIPI */}
        <div className="bg-[#0b5394] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black tracking-wide">
                Solicitar Acceso — Mesa de Partes Virtual
              </h3>
              <p className="text-[11px] text-sky-100">
                Universidad Nacional de Cañete • Plataforma INGENIA UNDC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector de pestaña: Solicitar / Consultar */}
        {!createdResult && (
          <div className="px-5 pt-4">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setTab('solicitar')}
                className={`py-2 rounded-md transition-colors ${
                  tab === 'solicitar' ? 'bg-white text-[#0b5394] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Nueva solicitud
              </button>
              <button
                type="button"
                onClick={() => setTab('consultar')}
                className={`py-2 rounded-md transition-colors ${
                  tab === 'consultar' ? 'bg-white text-[#0b5394] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Consultar estado
              </button>
            </div>
          </div>
        )}

        {/* Cuerpo */}
        <div className="p-5 overflow-y-auto flex-1">
          {createdResult ? (
            <div className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <span className="inline-block px-3 py-1 rounded-full bg-white border border-emerald-300 font-mono text-xs font-black text-[#0b5394]">
                  N° STD: {createdResult.codigo_std}
                </span>
                <h4 className="text-base font-bold text-slate-900 pt-1">
                  Solicitud registrada en Mesa de Partes
                </h4>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed max-w-md mx-auto">
                Tu solicitud ingresó a Mesa de Partes. Una vez validada por la Unidad de Investigación, podrás ingresar con tu cuenta de Google o con tus credenciales.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {normalizePublicCargoDownloadUrl(createdResult.cargo_pdf_url) && (
                  <a
                    href={normalizePublicCargoDownloadUrl(createdResult.cargo_pdf_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar Cargo PDF</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          ) : tab === 'consultar' ? (
            <div className="space-y-4 text-xs">
              <form onSubmit={handleConsultar} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">DNI</label>
                    <input
                      type="text"
                      maxLength={12}
                      value={consultaDni}
                      onChange={e => setConsultaDni(e.target.value)}
                      placeholder="Ej. 72345678"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Correo electrónico</label>
                    <input
                      type="email"
                      value={consultaEmail}
                      onChange={e => setConsultaEmail(e.target.value)}
                      placeholder="usuario@gmail.com o correo@undc.edu.pe"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                    />
                  </div>
                </div>

                {consultaError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{consultaError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={consultando}
                  className="w-full py-2.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  {consultando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{consultando ? 'Consultando...' : 'Consultar solicitud'}</span>
                </button>
              </form>

              {consultaResultado && (
                <div className="pt-2">
                  {!consultaResultado.encontrada || !consultaResultado.solicitud ? (
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-center text-slate-600">
                      No se encontraron solicitudes registradas con los datos ingresados.
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-black text-xs text-[#0b5394] bg-white px-2.5 py-1 rounded border border-slate-200">
                          {consultaResultado.solicitud.codigo_std || 'En registro'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            formatEstadoFlujoPublico(consultaResultado.solicitud.estado_flujo).cls
                          }`}
                        >
                          {formatEstadoFlujoPublico(consultaResultado.solicitud.estado_flujo).label}
                        </span>
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{consultaResultado.solicitud.nombres_apellidos}</p>
                        <p className="text-[11px] text-slate-600">
                          {consultaResultado.solicitud.escuela_profesional} • {consultaResultado.solicitud.email_institucional}
                        </p>
                      </div>
                      {consultaResultado.solicitud.motivo_observacion && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                          <strong>Observación:</strong> {consultaResultado.solicitud.motivo_observacion}
                        </div>
                      )}
                      {normalizePublicCargoDownloadUrl(consultaResultado.solicitud.cargo_pdf_url) && (
                        <div className="pt-1">
                          <a
                            href={normalizePublicCargoDownloadUrl(consultaResultado.solicitud.cargo_pdf_url)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold text-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar Cargo PDF</span>
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">DNI *</label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={dni}
                    onChange={e => setDni(e.target.value)}
                    placeholder="N° de DNI"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Celular *</label>
                  <input
                    type="tel"
                    required
                    maxLength={20}
                    value={celular}
                    onChange={e => setCelular(e.target.value)}
                    placeholder="Ej. 987654321"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellido Paterno *</label>
                  <input
                    type="text"
                    required
                    value={apellidoPaterno}
                    onChange={e => setApellidoPaterno(e.target.value)}
                    placeholder="Ej. Barrientos"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellido Materno *</label>
                  <input
                    type="text"
                    required
                    value={apellidoMaterno}
                    onChange={e => setApellidoMaterno(e.target.value)}
                    placeholder="Ej. Flores"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Nombres *</label>
                  <input
                    type="text"
                    required
                    value={nombres}
                    onChange={e => setNombres(e.target.value)}
                    placeholder="Ej. María Fernanda"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Escuela Profesional *</label>
                  <select
                    value={escuela}
                    onChange={e => setEscuela(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                  >
                    {escuelasCatalogo.map(ep => (
                      <option key={ep.nombre} value={ep.nombre}>
                        {ep.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Correo electrónico *</label>
                    {isGoogleLocked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">
                        <CheckCircle2 className="w-3 h-3" />
                        Verificado con Google
                      </span>
                    )}
                  </div>
                  <input
                    type="email"
                    required
                    readOnly={isGoogleLocked}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Ej. usuario@gmail.com o correo@undc.edu.pe"
                    className={`w-full px-3 py-2 border rounded-lg outline-none ${
                      isGoogleLocked
                        ? 'bg-emerald-50/50 border-emerald-300 text-slate-700 font-semibold cursor-not-allowed'
                        : 'border-slate-300 focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394]'
                    }`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block font-bold text-slate-700">
                      Sustento en PDF (F.U.T. / Constancia de matrícula o egresado) *
                    </label>
                    <a
                      href={`/api/plantillas/fut-solicitud-usuario-gedipi?${new URLSearchParams({
                        dni: dni.trim(),
                        apellidoPaterno: apellidoPaterno.trim(),
                        apellidoMaterno: apellidoMaterno.trim(),
                        nombres: nombres.trim(),
                        email: email.trim(),
                        celular: celular.trim(),
                        escuela: escuela,
                        facultad: 'Facultad de Ingeniería'
                      }).toString()}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-[#0b5394] border border-blue-200 font-bold text-[11px] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar F.U.T. Solicitud de Usuario</span>
                    </a>
                  </div>
                  <label className="flex items-center justify-between gap-3 p-3 border border-dashed border-slate-300 hover:border-[#0b5394] rounded-lg bg-slate-50/70 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-[#0b5394] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">
                          {sustentoFile ? sustentoFile.name : 'Seleccionar archivo PDF'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {sustentoFile
                            ? `${(sustentoFile.size / 1024).toFixed(1)} KB`
                            : 'Formato PDF • Máximo 20 MB'}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      Elegir PDF
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={e => setSustentoFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] disabled:opacity-50 text-white font-bold inline-flex items-center gap-2 shadow-xs transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Enviando...' : 'Enviar solicitud'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
