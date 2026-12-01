import React, { useState } from 'react';
import {
  GitPullRequest,
  Send,
  Building,
  CheckCircle,
  FileText,
  Clock,
  ArrowRight,
  ShieldCheck,
  Award,
  Download,
  Eye
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab } from '../../utils/pdfViewer';

interface DerivacionComiteSTDPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const DerivacionComiteSTDPanel: React.FC<DerivacionComiteSTDPanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [proveido, setProveido] = useState(
    'Pase al Comité de Investigación de la Facultad a fin de evaluar la pertinencia del proyecto de tesis y proponer la terna de tres docentes ordinarios (Presidente, Secretario, Vocal) para la conformación del Jurado Evaluador, verificando la no incompatibilidad reglamentaria.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoSimilitud = validarPermisoYPrecondicion('E2_VALIDAR_SIMILITUD_UI', currentUser.rol, expediente);
  const permisoDerivarComite = validarPermisoYPrecondicion('E2_DERIVAR_COMITE', currentUser.rol, expediente);

  const yaValidadaSimilitud = Boolean(expediente.similitud_validada_ui);
  const yaDerivado =
    expediente.subactividad_etapa2 === 'SESION_COMITE_TERNA' ||
    expediente.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
    expediente.subactividad_etapa2 === 'NOTIFICACION_JURADOS_ETAPA3';

  const handleValidarSimilitudUI = () => {
    try {
      dbService.validarSimilitudEtapa2UI(expediente.id);
      setMensajeExito('Conformidad de Similitud Turnitin (<= 20%) validada por la Unidad de Investigación.');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDerivar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoDerivarComite.permitido) {
      alert(permisoDerivarComite.motivo);
      return;
    }
    setIsSubmitting(true);

    setTimeout(() => {
      try {
        dbService.derivarComiteInvestigacionSTD(expediente.id, proveido);
        setMensajeExito(
          '¡Expediente derivado exitosamente al Comité de Investigación vía STD! Se ha generado la notificación oficial.'
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <GitPullRequest className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.3
              </span>
              <span className="text-xs text-blue-200">Rol: Unidad de Investigación • Recurso: STD</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Derivación al Comité de Investigación vía Trámite Documentario (STD)
            </h3>
          </div>
        </div>

        {yaDerivado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Derivado al Comité
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Expediente recibido */}
        <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">EXPEDIENTE RECIBIDO VÍA STD:</span>
              <h4 className="font-bold text-slate-900 text-sm">
                {expediente.codigo_std} — {expediente.tesista_nombre}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-blue-100 text-undc-primary rounded-lg text-xs font-bold font-mono">
                {expediente.facultad}
              </span>
            </div>
          </div>

          <div className="text-xs space-y-1 text-slate-700">
            <p>
              <strong>Proyecto:</strong> <em>"{expediente.titulo}"</em>
            </p>
            <p>
              <strong>Docente Asesor:</strong> {expediente.asesor_nombre} (Con V°B° registrado en INGENIA UNDC)
            </p>
            <p>
              <strong>Línea de Investigación:</strong> {expediente.linea_investigacion}
            </p>
            <div className="pt-2 mt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
              {isRealPdfUrl(expediente.proyecto_url) && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadRealPdf(
                      expediente.proyecto_url,
                      expediente.proyecto_nombre || `Anteproyecto_${expediente.codigo_std}.pdf`
                    )
                  }
                  className="px-2.5 py-1 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Descargar Anteproyecto PDF</span>
                </button>
              )}
              {expediente.solicitud_jurado_fut_data && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-1 rounded bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px]">
                    FUT {expediente.solicitud_jurado_fut_data.codigo_fut}:{' '}
                    {expediente.solicitud_jurado_fut_data.derivado_a_ui
                      ? 'Derivado por Mesa de Partes (STD)'
                      : 'En espera de Mesa de Partes'}
                  </span>
                  {isRealPdfUrl(expediente.solicitud_jurado_fut_data.archivo_pdf_url) && (
                    <>
                      <button
                        type="button"
                        onClick={() => void openRealPdfInNewTab(expediente.solicitud_jurado_fut_data?.archivo_pdf_url)}
                        className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Ver FUT</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadRealPdf(
                            expediente.solicitud_jurado_fut_data?.archivo_pdf_url,
                            expediente.solicitud_jurado_fut_data?.archivo_pdf_nombre || `FUT_${expediente.codigo_std}.pdf`
                          )
                        }
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Descargar FUT</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Formulario de Derivación con Proveído */}
        <form onSubmit={handleDerivar} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Proveído de Derivación Oficial (Registro STD):
            </label>
            <textarea
              value={proveido}
              onChange={e => setProveido(e.target.value)}
              rows={3}
              disabled={yaDerivado}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary focus:border-undc-primary bg-white disabled:bg-slate-100 disabled:text-slate-600"
            />
          </div>

          {/* Destinatario reglamentario */}
          <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-undc-primary" />
              <span className="text-slate-700">
                <strong>Destino STD:</strong> Comité de Investigación de la {expediente.facultad}
              </span>
            </div>
            <span className="text-[11px] text-undc-primary font-bold">Sesión Ordinaria de Jurados</span>
          </div>

          {/* Filtro de Similitud Unidad de Investigación (RCO 503-2025 <= 20%) */}
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <span className="font-black text-indigo-900 uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Validación Turnitin / Similitud por Unidad de Investigación (&le; 20%)
              </span>
              <p className="text-indigo-800">
                Similitud actual: <strong>{expediente.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}%</strong>{' '}
                • Estado: <strong>{yaValidadaSimilitud ? 'VALIDADO POR UNIDAD' : 'Pendiente validación UI'}</strong>
              </p>
            </div>
            {!yaValidadaSimilitud ? (
              <button
                type="button"
                disabled={!permisoSimilitud.permitido}
                onClick={handleValidarSimilitudUI}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs shadow transition-all"
              >
                Validar Similitud (&le; 20%)
              </button>
            ) : (
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
                ✓ Similitud Conforme
              </span>
            )}
          </div>

          {!yaDerivado && !permisoDerivarComite.permitido && (
            <CandadoAccionAlert permiso={permisoDerivarComite} />
          )}

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaDerivado && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !permisoDerivarComite.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Derivando vía STD...'
                    : 'Derivar al Comité de Investigación vía STD'}
                </span>
              </button>
            </div>
          )}
        </form>

        {/* Si ya está derivado, botón para avanzar */}
        {yaDerivado && (
          <div className="flex justify-end pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onAdvance}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
            >
              <span>Avanzar a Actividad 2.4: Proponer Jurado Evaluador (Comité)</span>
              <ArrowRight className="w-4 h-4 text-undc-accent" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

