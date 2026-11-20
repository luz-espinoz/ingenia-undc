import React, { useState } from 'react';
import {
  Building,
  CheckCircle,
  Send,
  FileCheck,
  Clock,
  Eye,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface DerivacionMesaPartesPanelProps {
  expediente: ExpedienteTitulacion;
  onDerivadoSuccess?: () => void;
}

export const DerivacionMesaPartesPanel: React.FC<DerivacionMesaPartesPanelProps> = ({
  expediente,
  onDerivadoSuccess
}) => {
  const [proveido, setProveido] = useState(
    `Pase a la Unidad de Investigación de la Facultad de Ingeniería para emisión del Informe Técnico de Procedencia de Asesoría de Tesis, de conformidad con el Art. 18° del Reglamento de Grados y Títulos.`
  );
  const [futVisado, setFutVisado] = useState(true);
  const [a1Visado, setA1Visado] = useState(true);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [modalTipo, setModalTipo] = useState<'FORMATO_A1' | 'FUT'>('FUT');
  const [feedback, setFeedback] = useState<string | null>(null);

  const permisoDerivar = dbService.checkPermisoAccion('E1_DERIVAR_STD', expediente);
  const yaDerivado =
    expediente.subactividad_etapa1 === 'DERIVADO_UNIDAD' ||
    expediente.subactividad_etapa1 === 'EN_EVALUACION_ASESOR_UI' ||
    expediente.subactividad_etapa1 === 'INFORME_TECNICO_EMITIDO' ||
    expediente.subactividad_etapa1 === 'PENDIENTE_RD_ASESOR' ||
    expediente.subactividad_etapa1 === 'RESOLUCION_EMITIDA' ||
    expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2';

  const handleDerivar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoDerivar.permitido) {
      alert(permisoDerivar.motivo);
      return;
    }
    if (!futVisado || !a1Visado) {
      alert('Debe verificar ambos requisitos formales (FUT y Formato A1) antes de derivar.');
      return;
    }

    try {
      dbService.derivarExpedienteSTD(
        expediente.id,
        'Mesa de Partes (STD)',
        'Unidad de Investigación',
        proveido
      );
      setFeedback(`Expediente ${expediente.codigo_std} derivado formalmente a la Unidad de Investigación.`);
      if (onDerivadoSuccess) onDerivadoSuccess();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const docData = {
    ...expediente,
    solicitante_nombre: expediente.tesista_nombre,
    solicitante_dni: '74125896',
    solicitante_codigo: '202010452',
    facultad: expediente.facultad,
    escuela: expediente.escuela_profesional
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
            Actividad 1.5: Despacho y Derivación por Mesa de Partes (STD)
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1">
            Bandeja de Entrada y Traslado Documentario — STD
          </h3>
          <p className="text-xs text-slate-500">
            Recepción del trámite y emisión del proveído de pase a la Unidad de Investigación
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Tarjeta de Expediente Recibido */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            <span className="bg-undc-primary text-white font-mono font-bold px-2.5 py-0.5 rounded text-xs">
              {expediente.codigo_std}
            </span>
            <span className="font-bold text-slate-900">{expediente.tesista_nombre}</span>
          </div>
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Ingresado el {expediente.fecha_creacion}
          </span>
        </div>

        <p className="text-slate-700">
          <strong>Tema de Investigación:</strong> "{expediente.titulo}"
        </p>
        <p className="text-slate-600">
          <strong>Asesor Solicitado:</strong> {expediente.asesor_nombre}
        </p>

        {/* Botones de Inspección Documental */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setModalTipo('FUT');
              setDocModalOpen(true);
            }}
            className="px-3 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 font-semibold text-[11px] flex items-center gap-1 shadow-sm"
          >
            <Eye className="w-3 h-3 text-undc-primary" />
            <span>Inspeccionar FUT</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTipo('FORMATO_A1');
              setDocModalOpen(true);
            }}
            className="px-3 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 font-semibold text-[11px] flex items-center gap-1 shadow-sm"
          >
            <Eye className="w-3 h-3 text-undc-primary" />
            <span>Inspeccionar Formato A1</span>
          </button>
        </div>
      </div>

      {/* Formulario de Derivación */}
      <form onSubmit={handleDerivar} className="space-y-4 text-xs">
        {/* Checklist */}
        <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-xl space-y-2">
          <h5 className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-700" />
            <span>Control de Admisibilidad Formal (Mesa de Partes):</span>
          </h5>
          <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={futVisado}
              onChange={e => setFutVisado(e.target.checked)}
              className="rounded text-undc-primary"
            />
            <span>FUT institucional debidamente registrado, sellado y firmado por el solicitante.</span>
          </label>
          <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={a1Visado}
              onChange={e => setA1Visado(e.target.checked)}
              className="rounded text-undc-primary"
            />
            <span>Formato A1 conforme, articulado con las líneas de investigación UNDC y validado por BOT GEDIPI.</span>
          </label>
        </div>

        {/* Proveído */}
        <div>
          <label className="block font-bold text-slate-800 mb-1">
            Proveído de Pase Oficial / Observaciones de Derivación:
          </label>
          <textarea
            rows={2}
            required
            value={proveido}
            onChange={e => setProveido(e.target.value)}
            disabled={yaDerivado}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-800 font-sans"
          />
        </div>

        <div className="flex flex-col items-end gap-2 pt-2">
          {!yaDerivado && !permisoDerivar.permitido && (
            <div className="w-full">
              <CandadoAccionAlert permiso={permisoDerivar} />
            </div>
          )}
          {yaDerivado ? (
            <div className="flex items-center gap-2 text-emerald-700 font-bold bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-300">
              <CheckCircle className="w-4 h-4" />
              <span>Expediente Derivado a Unidad de Investigación</span>
            </div>
          ) : (
            <button
              type="submit"
              disabled={!permisoDerivar.permitido}
              className="px-5 py-2.5 bg-undc-primary hover:bg-undc-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-colors"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>Derivar a Unidad de Investigación vía STD</span>
            </button>
          )}
        </div>
      </form>

      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        tipo={modalTipo}
        data={docData}
      />
    </div>
  );
};

