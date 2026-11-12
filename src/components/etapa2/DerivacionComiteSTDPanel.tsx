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
  Award
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService } from '../../services/db';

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

  const yaDerivado =
    expediente.subactividad_etapa2 === 'SESION_COMITE_TERNA' ||
    expediente.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
    expediente.subactividad_etapa2 === 'NOTIFICACION_JURADOS_ETAPA3';

  const handleDerivar = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      dbService.derivarComiteInvestigacionSTD(expediente.id, proveido);
      setIsSubmitting(false);
      setMensajeExito(
        '¡Expediente derivado exitosamente al Comité de Investigación vía STD! Se ha generado la notificación oficial.'
      );
      onRefresh();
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
              <strong>Docente Asesor:</strong> {expediente.asesor_nombre} (Con V°B° registrado en GEDIPI)
            </p>
            <p>
              <strong>Línea de Investigación:</strong> {expediente.linea_investigacion}
            </p>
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
                disabled={isSubmitting}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50"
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

