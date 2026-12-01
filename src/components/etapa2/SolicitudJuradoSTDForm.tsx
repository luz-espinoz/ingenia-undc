import React, { useState } from 'react';
import {
  FileText,
  Send,
  Eye,
  CheckCircle,
  Clock,
  Printer,
  Download,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface SolicitudJuradoSTDFormProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const SolicitudJuradoSTDForm: React.FC<SolicitudJuradoSTDFormProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [petitorio, setPetitorio] = useState(
    'Solicito la conformación y designación oficial del Jurado Evaluador para la revisión y dictamen de mi Proyecto de Tesis, habiendo obtenido el visto bueno (V°B°) favorable de mi docente asesor.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFUTModal, setShowFUTModal] = useState(false);
  const [enviadoExitoso, setEnviadoExitoso] = useState(false);
  const [futFile, setFutFile] = useState<File | null>(null);

  const permisoSolicitarJurado = validarPermisoYPrecondicion('E2_SOLICITAR_JURADO_STD', currentUser.rol, expediente);
  const yaEnviado =
    expediente.subactividad_etapa2 === 'FUT_INGRESADO_STD' ||
    expediente.subactividad_etapa2 === 'FUT_DERIVADO_UI' ||
    expediente.subactividad_etapa2 === 'DERIVACION_COMITE' ||
    expediente.subactividad_etapa2 === 'SESION_COMITE_TERNA' ||
    expediente.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
    expediente.subactividad_etapa2 === 'NOTIFICACION_JURADOS_ETAPA3' ||
    Boolean(expediente.solicitud_jurado_fut_data?.archivo_pdf_url);

  const handleEnviarSolicitudSTD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoSolicitarJurado.permitido) {
      alert(permisoSolicitarJurado.motivo);
      return;
    }
    setIsSubmitting(true);

    try {
      let futUrl = '';
      let futFilename = '';
      let futHash = '';

      if (futFile) {
        const up = await dbService.subirArchivoRealServidor({
          file: futFile,
          filename: futFile.name,
          expedienteId: expediente.id,
          categoria: 'FUT_SOLICITUD_JURADOS',
          skipExpedienteUpdate: true
        });
        if (!up.ok || !up.url) {
          alert(up.error || 'No se pudo cargar el archivo PDF del FUT.');
          return;
        }
        futUrl = up.url;
        futFilename = up.originalName || futFile.name;
        futHash = up.hashSha256 || '';
      } else {
        const gen = await dbService.generarPdfFutBackend({
          expedienteId: expediente.id,
          codigoStd: expediente.codigo_std,
          tesistaNombre: expediente.tesista_nombre,
          escuela: expediente.escuela_profesional,
          titulo: expediente.titulo,
          asesorNombre: expediente.asesor_nombre,
          petitorio
        });
        if (!gen.ok || !gen.url) {
          alert(gen.error || 'No se pudo generar el PDF oficial del FUT en el servidor.');
          return;
        }
        futUrl = gen.url;
        futFilename = gen.filename;
        futHash = gen.hashSha256 || '';
      }

      dbService.solicitarJuradoMesaPartesSTD(expediente.id, petitorio, {
        url: futUrl,
        filename: futFilename,
        hashSha256: futHash,
        codigoFut: `FUT-${expediente.codigo_std}`
      });
      setEnviadoExitoso(true);
      setFutFile(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Building2 className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.2
              </span>
              <span className="text-xs text-blue-200">Rol: Tesista • Mesa de Partes STD</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Solicitud de Jurado Evaluador con FUT ante Mesa de Partes (STD)
            </h3>
          </div>
        </div>

        {yaEnviado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Ingresado en STD
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Resumen del trámite */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
            <span className="text-slate-500 font-semibold">Código STD del Trámite:</span>
            <p className="font-mono font-bold text-sm text-undc-primary">{expediente.codigo_std}</p>
            <p className="text-[10px] text-slate-400">Sistema de Trámite Documentario UNDC</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
            <span className="text-slate-500 font-semibold">Docente Asesor que Visa:</span>
            <p className="font-bold text-slate-800">{expediente.asesor_nombre}</p>
            <p className="text-[10px] text-emerald-600 font-semibold">✓ Con V°B° emitido en INGENIA UNDC</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
            <span className="text-slate-500 font-semibold">Documento Adjunto Principal:</span>
            <p className="font-bold text-slate-800 truncate">
              {expediente.proyecto_url ? expediente.proyecto_url.split('/').pop() : 'Proyecto_Tesis_Oficial.pdf'}
            </p>
            <p className="text-[10px] text-slate-400">PDF con carátula y V°B°</p>
          </div>
        </div>

        {/* Bloque Formato Único de Trámite (FUT) */}
        <div className="border border-blue-200 bg-blue-50/40 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-undc-primary text-undc-accent rounded-xl shadow-sm">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  FUT Oficial Autocompletado: Solicitud de Jurado Evaluador
                </h4>
                <p className="text-xs text-slate-600">
                  Formato institucional con los datos del tesista, escuela profesional y petitorio formal.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFUTModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar / Descargar FUT</span>
            </button>
          </div>

          <form onSubmit={handleEnviarSolicitudSTD} className="space-y-4 pt-3 border-t border-blue-200/60">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fundamentación del Petitorio (Art. 39 Reglamento de Grados y Títulos):
              </label>
              <textarea
                value={petitorio}
                onChange={e => setPetitorio(e.target.value)}
                rows={3}
                disabled={yaEnviado}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary focus:border-undc-primary bg-white disabled:bg-slate-100 disabled:text-slate-600"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-2">
              <span className="font-bold text-slate-700 block">Adjuntar FUT firmado en PDF (Opcional — si se omite, el servidor genera el FUT PDF oficial):</span>
              {!yaEnviado && (
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={e => setFutFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-undc-primary file:text-white cursor-pointer"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5" /> 1. Proyecto de Tesis con V°B° de Asesor
                </span>
                <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5" /> 2. Reporte de Originalidad BOT Antiplagio
                </span>
              </div>
            </div>

            {(enviadoExitoso || yaEnviado) && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  {expediente.solicitud_jurado_fut_data?.derivado_a_ui
                    ? `FUT (${expediente.solicitud_jurado_fut_data.codigo_fut}) recepcionado y derivado por Mesa de Partes (Cargo: ${expediente.solicitud_jurado_fut_data.cargo_recepcion_mp}).`
                    : `FUT ingresado en Mesa de Partes (STD). Pendiente de recepción y derivación por Mesa de Partes (STD).`}
                </span>
              </div>
            )}

            {!yaEnviado && !permisoSolicitarJurado.permitido && (
              <CandadoAccionAlert permiso={permisoSolicitarJurado} />
            )}

            {!yaEnviado && (
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !permisoSolicitarJurado.permitido}
                  className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4 text-undc-accent" />
                  <span>
                    {isSubmitting ? 'Ingresando por Mesa de Partes...' : 'Ingresar Solicitud de Jurado por Mesa de Partes (STD)'}
                  </span>
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Acciones de Navegación */}
        {yaEnviado && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onAdvance}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
            >
              <span>Avanzar a Actividad 2.3: Derivar al Comité de Investigación</span>
              <span className="text-undc-accent">→</span>
            </button>
          </div>
        )}
      </div>

      {/* Modal Visor del FUT */}
      {showFUTModal && (
        <DocumentViewerModal
          isOpen={showFUTModal}
          onClose={() => setShowFUTModal(false)}
          tipo="FUT"
          pdfUrl={expediente.fut_jurado_url || expediente.solicitud_jurado_fut_data?.archivo_pdf_url}
          pdfNombre={expediente.fut_jurado_nombre || `FUT_Jurado_${expediente.codigo_std}.pdf`}
          data={{
            codigo_std: expediente.codigo_std,
            solicitante_nombre: expediente.tesista_nombre,
            solicitante_dni: currentUser.dni || '74125896',
            solicitante_codigo: currentUser.codigo_universitario || '202010452',
            facultad: expediente.facultad,
            escuela: expediente.escuela_profesional,
            telefono: '987 654 321',
            email: currentUser.email,
            fundamentacion_petitorio: expediente.solicitud_jurado_fut_data?.petitorio || petitorio,
            documentos_adjuntos: [
              'Proyecto de Tesis Visado por Asesor (PDF)',
              'Reporte Antiplagio BOT INGENIA UNDC',
              `RD Asesor: ${expediente.resolucion_asesor_nro || 'Vigente'}`,
              'FUT Oficial STD'
            ],
            fecha_ingreso: new Date().toLocaleDateString('es-PE'),
            sello_digital: expediente.solicitud_jurado_fut_data?.cargo_recepcion_mp || 'SELLO-STD-UNDC-MESA-PARTES-OK'
          }}
        />
      )}
    </div>
  );
};

