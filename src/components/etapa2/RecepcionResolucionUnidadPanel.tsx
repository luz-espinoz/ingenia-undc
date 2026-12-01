import React, { useState } from 'react';
import {
  Inbox,
  CheckCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  FileText,
  BellRing,
  Award
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface RecepcionResolucionUnidadPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvanceToEtapa3: () => void;
}

export const RecepcionResolucionUnidadPanel: React.FC<RecepcionResolucionUnidadPanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvanceToEtapa3
}) => {
  const [isRecepcionando, setIsRecepcionando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoPasarEtapa3 = validarPermisoYPrecondicion('E2_NOTIFICAR_PASE_ETAPA3', currentUser.rol, expediente);
  const yaCompletadaEtapa2 = expediente.etapa_actual >= 3;

  const resolucionInfo = expediente.resolucion_jurados_data || {
    numero_resolucion: 'RD-N°-0384-2026-UNDC/FIA',
    fecha_emision: '08 de Noviembre de 2026'
  };

  const handleRecepcionar = () => {
    setIsRecepcionando(true);
    setTimeout(() => {
      dbService.recepcionarResolucionJuradoYPasarEtapa3(expediente.id);
      setIsRecepcionando(false);
      setMensajeExito(
        '¡Resolución de Jurados recepcionada formalmente! La Etapa 2 ha sido completada y el expediente avanzó a la Etapa 3: Dictamen de Proyecto.'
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
            <Inbox className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.6
              </span>
              <span className="text-xs text-blue-200">
                Rol: Unidad de Investigación • Recurso: STD
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Recepción de Resolución de Jurado y Pase a la Etapa 3
            </h3>
          </div>
        </div>

        {yaCompletadaEtapa2 && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Etapa 2 Concluida
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Cuadro de resumen */}
        <div className="border border-slate-200 bg-slate-50 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">DOCUMENTO RECIBIDO DE DECANATO:</span>
              <h4 className="font-bold text-slate-900 text-sm">
                {resolucionInfo.numero_resolucion}
              </h4>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
              ✓ Con Firma Digital del Decano
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
            <div>
              <span className="text-slate-500">Tesista:</span>
              <p className="font-bold text-slate-900">{expediente.tesista_nombre}</p>
            </div>
            <div>
              <span className="text-slate-500">Expediente STD:</span>
              <p className="font-mono font-bold text-undc-primary">{expediente.codigo_std}</p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Título Oficial del Proyecto:</span>
              <p className="font-medium text-slate-800 italic">"{expediente.titulo}"</p>
            </div>
          </div>
        </div>

        {/* Notificaciones que se dispararán */}
        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-undc-primary font-bold">
            <BellRing className="w-4 h-4" />
            <span>Acciones Automáticas al Recepcionar la Resolución:</span>
          </div>
          <ul className="list-disc pl-5 text-slate-600 space-y-1">
            <li>
              Apertura del plazo perentorio de <strong>quince (15) días hábiles</strong> para que los tres jurados (Presidente, Secretario, Vocal) emitan su Dictamen en INGENIA UNDC.
            </li>
            <li>
              Envío de notificación multicanal (STD y correo electrónico institucional) a los 3 miembros del jurado evaluador con acceso al PDF del proyecto.
            </li>
            <li>
              Activación de la <strong>Etapa 3: Revisión y Dictamen del Proyecto de Tesis</strong> en el expediente del tesista.
            </li>
          </ul>
        </div>

        {mensajeExito && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        {!yaCompletadaEtapa2 && !permisoPasarEtapa3.permitido && (
          <CandadoAccionAlert permiso={permisoPasarEtapa3} />
        )}

        {/* Botones de acción */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Reglamento General de Grados y Títulos UNDC — Etapa 2 de 7
          </p>

          {!yaCompletadaEtapa2 ? (
            <button
              type="button"
              onClick={handleRecepcionar}
              disabled={isRecepcionando || !permisoPasarEtapa3.permitido}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4 text-undc-accent" />
              <span>
                {isRecepcionando
                  ? 'Registrando recepción y notificando...'
                  : 'Recepcionar Resolución de Jurado y Pasar a Etapa 3'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAdvanceToEtapa3}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
            >
              <span>Ir a la Etapa 3: Revisión y Dictamen del Proyecto</span>
              <ArrowRight className="w-4 h-4 text-undc-accent" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

