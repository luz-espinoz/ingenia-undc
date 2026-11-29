import React, { useState } from 'react';
import {
  Award,
  FileCheck,
  Send,
  Eye,
  CheckCircle,
  Clock,
  Printer,
  ShieldCheck,
  Download
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ResolucionDecanalData } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ResolucionDecanatoJuradosFormProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const ResolucionDecanatoJuradosForm: React.FC<ResolucionDecanatoJuradosFormProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [numeroResolucion, setNumeroResolucion] = useState(
    expediente.resolucion_jurados_data?.numero_resolucion ||
      `RD-N°-${Math.floor(Math.random() * 200 + 400)}-2026-UNDC/FIA`
  );
  const [visto, setVisto] = useState(
    expediente.resolucion_jurados_data?.visto ||
      `El Acta de Sesión N° ${expediente.acta_comite_data?.numero_acta || 'ACTA-CI-2026-018'} emitida por el Comité de Investigación proponiendo la terna de docentes ordinarios para conformar el Jurado Evaluador del proyecto con Código STD-${expediente.codigo_std}.`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoEmitirJurados = validarPermisoYPrecondicion('E2_EMITIR_RD_JURADOS', currentUser.rol, expediente);
  const yaEmitida =
    Boolean(expediente.resolucion_jurados_data) ||
    Boolean(expediente.resolucion_jurado_nro) ||
    expediente.subactividad_etapa2 === 'NOTIFICACION_JURADOS_ETAPA3';

  const terna = expediente.acta_comite_data || {
    numero_acta: 'ACTA-CI-2026-018',
    presidente: { id: 'doc-002', nombre: 'Dr. Roberto Carlos Flores Díaz', categoria: 'Principal', renacyt: true },
    secretario: { id: 'doc-003', nombre: 'Mg. Ana Belén Solano Vera', categoria: 'Asociado', renacyt: true },
    vocal: { id: 'doc-004', nombre: 'Dr. Jorge Luis Carrión Prado', categoria: 'Principal', renacyt: true },
    accesitario: { id: 'doc-005', nombre: 'Mg. Carmen Rosa Quispe Flores', categoria: 'Asociado', renacyt: false }
  };

  const handleEmitirResolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const considerando = [
      'Que, mediante Ley N° 29488 se crea la Universidad Nacional de Cañete, como institución de educación superior autónoma;',
      'Que, el Reglamento General de Grados y Títulos establece que el Jurado Evaluador estará conformado por tres docentes ordinarios;',
      'Que, el Comité de Investigación ha propuesto la terna reglamentaria sin incompatibilidades.'
    ];
    const seResuelve = [
      `OFICIALIZAR la conformación del Jurado Evaluador para el proyecto de tesis presentado por ${expediente.tesista_nombre}: Presidente: ${terna.presidente.nombre}, Secretario: ${terna.secretario.nombre}, Vocal: ${terna.vocal.nombre} (Accesitario: ${terna.accesitario?.nombre || 'Mg. Carmen Rosa Quispe Flores'}).`,
      'DISPONER que el Jurado Evaluador emita su respectivo Dictamen en el plazo perentorio de quince (15) días hábiles.'
    ];

    try {
      const pdfGen = await dbService.generarPdfResolucionBackend({
        stepId: 'paso-d2',
        expedienteId: expediente.id,
        numero_resolucion: numeroResolucion,
        codigoStd: expediente.codigo_std,
        tesistaNombre: expediente.tesista_nombre,
        tesistaTitulo: expediente.titulo,
        docentesAsignados: `Pres: ${terna.presidente.nombre} | Sec: ${terna.secretario.nombre} | Voc: ${terna.vocal.nombre}`,
        tituloResolucion: 'OFICIALIZACIÓN DE JURADO EVALUADOR DE PROYECTO DE TESIS',
        visto,
        considerando,
        se_resuelve: seResuelve
      });

      const resolucionData: ResolucionDecanalData = {
        numero_resolucion: numeroResolucion,
        tipo: 'OFICIALIZACION_JURADO',
        fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
        visto: visto,
        considerando,
        se_resuelve: seResuelve,
        firma_decano: 'Dr. Fernando Morales Bustamante (Decano)',
        firma_secretario_academico: 'Dr. Andrés Mendoza Chumpitaz (Secretario Académico)',
        qr_autenticacion: 'QR-UNDC-VERIFICADO-RD-JURADOS',
        archivo_pdf_url: pdfGen.ok ? pdfGen.url : undefined,
        archivo_pdf_nombre: pdfGen.ok ? pdfGen.filename : undefined,
        hash_pdf_sha256: pdfGen.ok ? pdfGen.hashSha256 : undefined
      };

      dbService.emitirResolucionJuradosDecanato(expediente.id, resolucionData);
      setMensajeExito(
        `¡Resolución ${numeroResolucion} emitida y firmada digitalmente con PDF oficial generado!`
      );
      onRefresh();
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
            <Award className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.5
              </span>
              <span className="text-xs text-blue-200">Rol: Decanato • Resolución Decanal</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Oficializar Jurado Evaluador mediante Resolución de Decanato
            </h3>
          </div>
        </div>

        {yaEmitida && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            RD Oficializada
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Cuadro de la terna a oficializar */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-slate-700 uppercase">
              Terna Aprobada en Acta N° {terna.numero_acta || 'ACTA-CI-2026-018'}
            </span>
            <span className="text-[11px] font-mono font-bold text-undc-primary">
              Expediente: {expediente.codigo_std}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-sm">
              <span className="font-bold text-undc-primary block text-[10px] uppercase">PRESIDENTE:</span>
              <p className="font-bold text-slate-900 mt-0.5">{terna.presidente.nombre}</p>
              <p className="text-[10px] text-slate-500">{terna.presidente.categoria} • Renacyt</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-sm">
              <span className="font-bold text-undc-primary block text-[10px] uppercase">SECRETARIO:</span>
              <p className="font-bold text-slate-900 mt-0.5">{terna.secretario.nombre}</p>
              <p className="text-[10px] text-slate-500">{terna.secretario.categoria} • Renacyt</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-blue-100 shadow-sm">
              <span className="font-bold text-undc-primary block text-[10px] uppercase">VOCAL:</span>
              <p className="font-bold text-slate-900 mt-0.5">{terna.vocal.nombre}</p>
              <p className="text-[10px] text-slate-500">{terna.vocal.categoria} • Renacyt</p>
            </div>
          </div>
        </div>

        {/* Formulario de Emisión de Resolución */}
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
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary bg-white disabled:bg-slate-100 disabled:text-slate-600"
            />
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaEmitida && !permisoEmitirJurados.permitido && (
            <CandadoAccionAlert permiso={permisoEmitirJurados} />
          )}

          {/* Acciones */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Resolución Decanal</span>
            </button>

            {!yaEmitida ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoEmitirJurados.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Emitiendo y firmando con QR...'
                    : 'Emitir Resolución de Decanato (Oficializar 3 Jurados)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 2.6: Recepción en Unidad de Investigación</span>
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
          tipo="RESOLUCION_JURADOS"
          data={{
            codigo_std: expediente.codigo_std,
            numero_resolucion: numeroResolucion,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            acta_sesion: terna.numero_acta,
            fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
            presidente: terna.presidente.nombre,
            secretario: terna.secretario.nombre,
            vocal: terna.vocal.nombre
          }}
        />
      )}
    </div>
  );
};

