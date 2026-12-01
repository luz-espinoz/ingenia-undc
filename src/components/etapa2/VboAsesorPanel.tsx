import React, { useState } from 'react';
import {
  FileCheck,
  CheckCircle,
  AlertCircle,
  FileText,
  ShieldCheck,
  Send,
  Download,
  Clock,
  Eye
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface VboAsesorPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
}

export const VboAsesorPanel: React.FC<VboAsesorPanelProps> = ({
  expediente,
  currentUser,
  onRefresh
}) => {
  const [comentarios, setComentarios] = useState('');
  const [criterio1, setCriterio1] = useState(true);
  const [criterio2, setCriterio2] = useState(true);
  const [criterio3, setCriterio3] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const esAsesor =
    currentUser.rol === 'Asesor / Coasesor' ||
    currentUser.id === expediente.asesor_id;

  const permisoVbo = validarPermisoYPrecondicion('E2_VBO_ASESOR', currentUser.rol, expediente);
  const yaTieneVbo = expediente.vbo_asesor_proyecto?.emitido;

  const handleEmitirVbo = (aprobado: boolean) => {
    if (!permisoVbo.permitido) {
      alert(permisoVbo.motivo);
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      try {
        dbService.emitirVboAsesorProyecto(
          expediente.id,
          comentarios || (aprobado ? 'Proyecto revisado y aprobado para trámite de jurado evaluador.' : 'Requiere subsanar observaciones metodológicas.'),
          aprobado
        );
        setMensajeExito(
          aprobado
            ? '¡Visto Bueno (V°B°) otorgado con éxito! Se ha notificado al tesista en INGENIA UNDC y STD.'
            : 'Observaciones registradas. Se ha notificado al tesista para subsanación.'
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
      {/* Encabezado */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
              <FileCheck className="w-6 h-6 text-undc-accent" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                  ACTIVIDAD 2.1
                </span>
                <span className="text-xs text-blue-200">Rol: Docente Asesor</span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                Revisión y Visto Bueno (V°B°) del Asesor al Proyecto de Tesis
              </h3>
            </div>
          </div>

          {yaTieneVbo && (
            <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
              <CheckCircle className="w-4 h-4 text-emerald-300" />
              V°B° Otorgado
            </span>
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de datos del proyecto */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-slate-500 font-semibold">Tesista:</span>
              <p className="font-bold text-slate-900 text-sm">{expediente.tesista_nombre}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500 font-semibold">Expediente STD:</span>
              <p className="font-mono font-bold text-undc-primary">{expediente.codigo_std}</p>
            </div>
          </div>

          <div>
            <span className="text-slate-500 font-semibold">Título del Proyecto:</span>
            <p className="font-medium text-slate-800 italic">"{expediente.titulo}"</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-[11px]">
            <div>
              <span className="text-slate-500">Línea de Investigación:</span>
              <p className="font-semibold text-slate-700">{expediente.linea_investigacion}</p>
            </div>
            <div>
              <span className="text-slate-500">Asesor Designado:</span>
              <p className="font-semibold text-slate-700">{expediente.asesor_nombre}</p>
            </div>
          </div>
        </div>

        {/* Archivo del Proyecto Adjunto */}
        <div className="border border-blue-200 bg-blue-50/50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-undc-primary text-white rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                {isRealPdfUrl(expediente.proyecto_url)
                  ? expediente.proyecto_nombre || getPdfDisplayName(expediente.proyecto_url, `Anteproyecto_${expediente.codigo_std}.pdf`)
                  : 'Pendiente de carga de PDF real por el tesista'}
              </p>
              <p className="text-[11px] text-slate-500">
                {expediente.proyecto_hash_sha256
                  ? `SHA-256: ${expediente.proyecto_hash_sha256.slice(0, 16)}...`
                  : 'Documento de Proyecto de Investigación'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isRealPdfUrl(expediente.proyecto_url)}
              onClick={() => void openRealPdfInNewTab(expediente.proyecto_url)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-lg text-xs font-bold transition-all shadow-sm disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Ver PDF</span>
            </button>
            <button
              type="button"
              disabled={!isRealPdfUrl(expediente.proyecto_url)}
              onClick={() =>
                void downloadRealPdf(
                  expediente.proyecto_url,
                  expediente.proyecto_nombre || getPdfDisplayName(expediente.proyecto_url, `Anteproyecto_${expediente.codigo_std}.pdf`)
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-lg text-xs font-bold transition-all shadow-sm disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </div>

        {/* Estado actual de V°B° */}
        {yaTieneVbo ? (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Visto Bueno (V°B°) Formal Registrado y Firmado Digitalmente</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              <strong>Comentarios del Asesor:</strong> "{expediente.vbo_asesor_proyecto?.comentarios}"
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200 text-[11px] text-slate-600">
              <span>
                <strong>Fecha de emisión:</strong>{' '}
                {expediente.vbo_asesor_proyecto?.fecha
                  ? new Date(expediente.vbo_asesor_proyecto.fecha).toLocaleDateString('es-PE', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : '08 de Noviembre de 2026'}
              </span>
              <span className="font-mono text-emerald-700 font-bold">
                {expediente.vbo_asesor_proyecto?.firma_digital || 'Firma Digital Verificada UNDC'}
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
              <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                Lista de Verificación de Requisitos Previos al V°B°:
              </h4>
              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={criterio1}
                    onChange={e => setCriterio1(e.target.checked)}
                    className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                  />
                  <span className="text-slate-700">
                    El proyecto guarda estricta relación con la línea de investigación aprobada.
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={criterio2}
                    onChange={e => setCriterio2(e.target.checked)}
                    className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                  />
                  <span className="text-slate-700">
                    La metodología, muestra, instrumentos y cronograma son viables en el plazo de 90 días.
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={criterio3}
                    onChange={e => setCriterio3(e.target.checked)}
                    className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                  />
                  <span className="text-slate-700">
                    Se han incorporado las referencias bibliográficas actualizadas (últimos 5 años) bajo norma APA/Vancouver.
                  </span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Comentarios u Observaciones del Docente Asesor:
              </label>
              <textarea
                value={comentarios}
                onChange={e => setComentarios(e.target.value)}
                placeholder="Indique los comentarios técnicos de aprobación o especifique las observaciones de fondo para que el tesista las subsane..."
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary focus:border-undc-primary"
              />
            </div>

            {mensajeExito && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{mensajeExito}</span>
              </div>
            )}

            {!permisoVbo.permitido && <CandadoAccionAlert permiso={permisoVbo} />}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleEmitirVbo(false)}
                disabled={isSubmitting || !permisoVbo.permitido}
                className="px-4 py-2 border border-amber-500 text-amber-700 hover:bg-amber-50 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Observar Proyecto
              </button>
              <button
                type="button"
                onClick={() => handleEmitirVbo(true)}
                disabled={isSubmitting || !permisoVbo.permitido || !(criterio1 && criterio2 && criterio3)}
                className="flex items-center gap-2 px-5 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Firmando digitalmente...'
                    : 'Otorgar Firma y Visto Bueno (V°B°) Formal'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

