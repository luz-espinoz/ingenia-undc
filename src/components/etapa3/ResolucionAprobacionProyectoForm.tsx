import React, { useState } from 'react';
import {
  Award,
  FileCheck,
  Eye,
  Send,
  CheckCircle,
  Building,
  ShieldCheck,
  Download
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ResolucionDecanalData } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ResolucionAprobacionProyectoFormProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const ResolucionAprobacionProyectoForm: React.FC<ResolucionAprobacionProyectoFormProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [numeroResolucion, setNumeroResolucion] = useState(
    expediente.resolucion_aprobacion_proyecto_data?.numero_resolucion ||
      `RD-N°-${Math.floor(Math.random() * 200 + 500)}-2026-UNDC/FIA`
  );
  const [visto, setVisto] = useState(
    expediente.resolucion_aprobacion_proyecto_data?.visto ||
      `Los Dictámenes favorables emitidos por el Jurado Evaluador del proyecto de investigación con Código STD-${expediente.codigo_std}, presentado por el/la bachiller ${expediente.tesista_nombre}.`
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoRDProyecto = validarPermisoYPrecondicion('E3_EMITIR_RD_APROBACION_PROYECTO', currentUser.rol, expediente);
  const yaEmitida =
    Boolean(expediente.resolucion_aprobacion_proyecto_data) ||
    Boolean(expediente.resolucion_aprobacion_proyecto) ||
    expediente.subactividad_etapa3 === 'PASE_ETAPA4' ||
    expediente.etapa_actual >= 4;

  const handleEmitirResolucion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoRDProyecto.permitido) {
      alert(permisoRDProyecto.motivo);
      return;
    }
    setIsSubmitting(true);

    const resolucionData: ResolucionDecanalData = {
      numero_resolucion: numeroResolucion,
      tipo: 'APROBACION_PROYECTO',
      fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
      visto: visto,
      considerando: [
        'Que, mediante Ley N° 29488 se crea la Universidad Nacional de Cañete, gozando de autonomía normativa y académica;',
        'Que, los miembros del Jurado Evaluador han emitido pronunciamiento favorable sobre la coherencia metodológica, viabilidad y pertinencia del proyecto de tesis;',
        'Que, corresponde emitir el acto resolutivo que aprueba el proyecto e inicia el cómputo de 90 días calendario para la recolección de datos y presentación de informes de avance.'
      ],
      se_resuelve: [
        `APROBAR el Proyecto de Tesis titulado: "${expediente.titulo}", presentado por ${expediente.tesista_nombre} de la Escuela Profesional de ${expediente.escuela_profesional}.`,
        'AUTORIZAR el inicio formal del periodo de ejecución de la investigación y fijar el plazo de 90 días calendario para la presentación del Informe Parcial 1 con visto bueno del asesor.',
        'NOTIFICAR la presente Resolución a la Unidad de Investigación, al tesista, al asesor principal y a los miembros del jurado evaluador.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante (Decano)',
      firma_secretario_academico: 'Dr. Andrés Mendoza Chumpitaz (Secretario Académico)',
      qr_autenticacion: 'QR-UNDC-APROBACION-PROYECTO-VAL'
    };

    setTimeout(() => {
      dbService.emitirResolucionAprobacionProyecto(expediente.id, resolucionData);
      setIsSubmitting(false);
      setMensajeExito(
        `¡Resolución Decanal ${numeroResolucion} emitida y firmada digitalmente con éxito!`
      );
      onRefresh();
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Award className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 3.4
              </span>
              <span className="text-xs text-blue-200">Rol: Decanato • Acto Resolutivo Oficial</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Resolución Decanal de Aprobación Oficial de Proyecto de Tesis
            </h3>
          </div>
        </div>

        {yaEmitida && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Proyecto Aprobado con RD
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de Conformidad del Jurado */}
        <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-4 flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-950 space-y-1">
            <p className="font-bold text-sm">
              Conformidad Reglamentaria del Jurado Evaluador Acreditada
            </p>
            <p>
              El proyecto de tesis cuenta con el visto bueno de los tres docentes evaluadores designados (Presidente, Secretario, Vocal). De acuerdo con el Art. 48 del Reglamento General de Grados y Títulos, corresponde al Despacho Decanal expedir la Resolución de Aprobación de Proyecto.
            </p>
          </div>
        </div>

        {/* Formulario de Emisión */}
        <form onSubmit={handleEmitirResolucion} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número de Resolución Decanal:
              </label>
              <input
                type="text"
                value={numeroResolucion}
                onChange={e => setNumeroResolucion(e.target.value)}
                disabled={yaEmitida}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:ring-2 focus:ring-undc-primary bg-white disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Autoridad que Suscribe:
              </label>
              <input
                type="text"
                value="Dr. Fernando Morales Bustamante (Decano)"
                disabled
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-slate-100 text-slate-700 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Visto de la Resolución:
            </label>
            <textarea
              value={visto}
              onChange={e => setVisto(e.target.value)}
              rows={2}
              disabled={yaEmitida}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary bg-white disabled:bg-slate-100"
            />
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaEmitida && !permisoRDProyecto.permitido && (
            <CandadoAccionAlert permiso={permisoRDProyecto} />
          )}

          {/* Acciones */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Resolución Oficial</span>
            </button>

            {!yaEmitida ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoRDProyecto.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Emitiendo y firmando...'
                    : 'Emitir Resolución Decanal de Aprobación de Proyecto'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 3.5: Registro Oficial en Unidad</span>
                <span className="text-undc-accent">→</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Visor de Resolución */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="RESOLUCION_APROBACION_PROYECTO"
          data={{
            codigo_std: expediente.codigo_std,
            numero_resolucion: numeroResolucion,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            escuela_profesional: expediente.escuela_profesional,
            fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })
          }}
        />
      )}
    </div>
  );
};

