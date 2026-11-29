import React, { useState } from 'react';
import {
  FileEdit,
  CheckCircle,
  AlertTriangle,
  UploadCloud,
  FileText,
  ShieldCheck,
  Send,
  Eye,
  ArrowRight,
  Download
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab } from '../../utils/pdfViewer';

interface SubsanacionObservacionesPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const SubsanacionObservacionesPanel: React.FC<SubsanacionObservacionesPanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [nombreArchivoSubsanado, setNombreArchivoSubsanado] = useState(
    expediente.proyecto_subsanado_nombre ||
      (expediente.proyecto_subsanado_url ? expediente.proyecto_subsanado_url.split('/').pop() || '' : '')
  );
  const [archivoSubsanadoFile, setArchivoSubsanadoFile] = useState<File | null>(null);

  const [matrizAbsolucion, setMatrizAbsolucion] = useState(
    'Se han corregido y absuelto la totalidad de las observaciones formuladas por el Jurado Evaluador: 1. Se amplió el tamaño de la muestra en predios de Quilmaná. 2. Se actualizaron 12 referencias bibliográficas a normas APA 7ma edición con DOIs recientes. 3. Se adjuntó el cronograma detallado de la fase experimental de 90 días.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const dicts = expediente.dictamenes_detallados;

  // Consolidar observaciones de todos los jurados
  const observacionesConsolidadas: { cargo: string; jurado: string; obs: string[] }[] = [];
  if (dicts?.presidente?.observaciones && dicts.presidente.observaciones.length > 0) {
    observacionesConsolidadas.push({
      cargo: 'Presidente',
      jurado: dicts.presidente.jurado_nombre,
      obs: dicts.presidente.observaciones
    });
  }
  if (dicts?.secretario?.observaciones && dicts.secretario.observaciones.length > 0) {
    observacionesConsolidadas.push({
      cargo: 'Secretario',
      jurado: dicts.secretario.jurado_nombre,
      obs: dicts.secretario.observaciones
    });
  }
  if (dicts?.vocal?.observaciones && dicts.vocal.observaciones.length > 0) {
    observacionesConsolidadas.push({
      cargo: 'Vocal',
      jurado: dicts.vocal.jurado_nombre,
      obs: dicts.vocal.observaciones
    });
  }

  const permisoSubsanar = validarPermisoYPrecondicion('E3_SUBSANAR_PROYECTO', currentUser.rol, expediente);
  const yaSubsanado = Boolean(expediente.proyecto_subsanado_url);

  const handleSubsanar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoSubsanar.permitido) {
      alert(permisoSubsanar.motivo);
      return;
    }
    if (!archivoSubsanadoFile) {
      alert('Debe seleccionar el archivo PDF subsanado real (.pdf) antes de enviar.');
      return;
    }
    setIsSubmitting(true);

    try {
      const up = await dbService.subirArchivoRealServidor({
        file: archivoSubsanadoFile,
        filename: archivoSubsanadoFile.name,
        expedienteId: expediente.id,
        categoria: 'PROYECTO_SUBSANADO_ETAPA3',
        skipExpedienteUpdate: true
      });
      if (!up.ok || !up.url) {
        alert(up.error || 'No se pudo cargar el archivo PDF subsanado en el servidor.');
        return;
      }

      dbService.subsanarObservacionesProyecto(
        expediente.id,
        up.originalName || archivoSubsanadoFile.name,
        matrizAbsolucion,
        up.url,
        up.hashSha256
      );
      setMensajeExito(
        '¡Subsanación y Matriz de Absolución registradas con éxito! Los jurados evaluadores han otorgado su conformidad.'
      );
      setArchivoSubsanadoFile(null);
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
            <FileEdit className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 3.3
              </span>
              <span className="text-xs text-blue-200">
                Rol: Tesista • Subsanación Reglamentaria (15 días)
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Subsanación y Levantamiento de Observaciones del Jurado
            </h3>
          </div>
        </div>

        {yaSubsanado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Observaciones Subsanadas
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Pliego Consolidado de Observaciones */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Pliego Consolidado de Observaciones Formuladas por el Jurado:
          </h4>

          {observacionesConsolidadas.length > 0 ? (
            <div className="space-y-3">
              {observacionesConsolidadas.map((item, idx) => (
                <div key={idx} className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs space-y-2">
                  <div className="flex justify-between items-center border-b border-amber-200/80 pb-1.5">
                    <span className="font-bold text-amber-900 uppercase text-[11px]">
                      {item.cargo}: {item.jurado}
                    </span>
                    <span className="text-[10px] text-amber-800 font-semibold">
                      {item.obs.length} observación(es)
                    </span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {item.obs.map((o, oIdx) => (
                      <li key={oIdx}>{o}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-900 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>
                <strong>No existen observaciones pendientes.</strong> Los tres miembros del jurado evaluador emitieron su conformidad técnica favorable.
              </span>
            </div>
          )}
        </div>

        {/* Formulario de Subida del Proyecto Subsanado y Matriz */}
        <form onSubmit={handleSubsanar} className="space-y-5 border-t border-slate-200 pt-5">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Registro de Absolución y Archivo Corregido:
          </h4>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Matriz de Absolución de Observaciones (Detalle punto por punto):
            </label>
            <textarea
              value={matrizAbsolucion}
              onChange={e => setMatrizAbsolucion(e.target.value)}
              rows={3}
              disabled={yaSubsanado}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary bg-white disabled:bg-slate-100"
              placeholder="Explique detalladamente cómo se subsanó cada observación técnica formulada por los evaluadores..."
            />
          </div>

          {/* Subida del PDF Subsanado */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 text-undc-primary rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  {nombreArchivoSubsanado || 'Seleccione el PDF del Anteproyecto subsanado (.pdf)'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {archivoSubsanadoFile
                    ? `Archivo seleccionado: ${(archivoSubsanadoFile.size / 1024).toFixed(1)} KB`
                    : yaSubsanado
                    ? 'Documento PDF subsanado registrado en el servidor'
                    : 'PDF obligatorio del Proyecto de Tesis con observaciones integradas'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isRealPdfUrl(expediente.proyecto_subsanado_url) && (
                <>
                  <button
                    type="button"
                    onClick={() => void openRealPdfInNewTab(expediente.proyecto_subsanado_url)}
                    className="px-3 py-1.5 bg-[#0b5394] text-white text-xs font-bold rounded-xl inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadRealPdf(
                        expediente.proyecto_subsanado_url,
                        expediente.proyecto_subsanado_nombre || nombreArchivoSubsanado || `Proyecto_Subsanado_${expediente.codigo_std}.pdf`
                      )
                    }
                    className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar</span>
                  </button>
                </>
              )}
              {!yaSubsanado && (
                <label className="cursor-pointer px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition-all text-center">
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={e => {
                      const f = e.target.files?.[0] || null;
                      setArchivoSubsanadoFile(f);
                      if (f) setNombreArchivoSubsanado(f.name);
                    }}
                  />
                  {archivoSubsanadoFile ? 'Cambiar Archivo PDF' : 'Seleccionar Archivo PDF'}
                </label>
              )}
            </div>
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaSubsanado && !permisoSubsanar.permitido && (
            <CandadoAccionAlert permiso={permisoSubsanar} />
          )}

          {/* Acciones */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-500">
              Al registrar la absolución, el expediente queda expedito para la emisión de la Resolución Decanal de Aprobación.
            </p>

            {!yaSubsanado ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoSubsanar.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting ? 'Registrando subsanación...' : 'Registrar Subsanación y Matriz de Absolución'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 3.4: Emitir Resolución Decanal</span>
                <ArrowRight className="w-4 h-4 text-undc-accent" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

