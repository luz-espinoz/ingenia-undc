import React, { useState } from 'react';
import {
  Library,
  CheckCircle,
  FileText,
  Send,
  Building,
  ShieldCheck,
  ArrowRight,
  Award
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface PaseEtapa7RepositorioPanelProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvanceToEtapa7: () => void;
}

export const PaseEtapa7RepositorioPanel: React.FC<PaseEtapa7RepositorioPanelProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvanceToEtapa7
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoPasarEtapa7 = validarPermisoYPrecondicion('E6_PASAR_ETAPA7', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const yaEnEtapa7 = expediente.etapa_actual >= 7;

  const actaInfo = expediente.acta_sustentacion_data || sustentacion?.acta_sustentacion_data;

  const handleFormalizarPase = () => {
    if (!permisoPasarEtapa7.permitido) {
      alert(permisoPasarEtapa7.motivo);
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      try {
        dbService.formalizarPaseEtapa7Repositorio(expediente.id);
        setMensajeExito(
          '¡Expediente derivado formalmente a la Dirección de Biblioteca Central! La Etapa 6 ha culminado al 100% y se aperturó la Etapa 7: Repositorio y Cierre.'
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
            <Library className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 6.3
              </span>
              <span className="text-xs text-blue-200">
                Rol: Unidad de Investigación • Transición Final
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Cierre de Sustentación y Derivación a Biblioteca Central (Etapa 7)
            </h3>
          </div>
        </div>

        {yaEnEtapa7 && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            En Etapa 7 (Biblioteca)
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Resumen del Expediente Sustentado */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">EXPEDIENTE DE TITULACIÓN SUSTENTADO:</span>
              <h4 className="font-bold text-slate-900 text-sm">
                {expediente.codigo_std} — {expediente.tesista_nombre}
              </h4>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-lg text-xs font-bold">
              Calificación: {actaInfo?.nota_cuantitativa || 18.5} ({actaInfo?.calificacion_cualitativa || 'APROBADO CON EXCELENCIA'})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
            <div>
              <span className="text-slate-500">Acta de Sustentación:</span>
              <p className="font-mono font-bold text-slate-900">{actaInfo?.numero_acta || 'ACTA-SUST-2026-089'}</p>
            </div>
            <div>
              <span className="text-slate-500">Hoja de Conformidad:</span>
              <p className="font-bold text-emerald-700">✓ Suscrita por los 3 jurados</p>
            </div>
            <div>
              <span className="text-slate-500">Destino Siguiente:</span>
              <p className="font-bold text-undc-primary">Biblioteca Central / ALICIA-CONCYTEC</p>
            </div>
          </div>
        </div>

        {/* Notificaciones y Tareas de la Etapa 7 */}
        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-undc-primary font-bold">
            <Library className="w-4 h-4" />
            <span>Acciones Institucionales en la Etapa 7 (Repositorio y Cierre):</span>
          </div>
          <ul className="list-disc pl-5 text-slate-600 space-y-1">
            <li>
              Revisión técnica de formato y metadatos SUNEDU por el equipo de Biblioteca Central.
            </li>
            <li>
              Generación del código Handle / DOI institucional y depósito digital en el Repositorio ALICIA / RENATI.
            </li>
            <li>
              Emisión de la <strong>Constancia de Repositorio Institucional</strong> y la <strong>Constancia de Entrega Final</strong> para tramitar el Diploma de Título Profesional ante Secretaría General.
            </li>
          </ul>
        </div>

        {mensajeExito && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        {!yaEnEtapa7 && !permisoPasarEtapa7.permitido && (
          <CandadoAccionAlert permiso={permisoPasarEtapa7} />
        )}

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Reglamento General de Grados y Títulos UNDC — Etapa 6 Concluida
          </p>

          {!yaEnEtapa7 ? (
            <button
              type="button"
              onClick={handleFormalizarPase}
              disabled={isSubmitting || !permisoPasarEtapa7.permitido}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>
                {isSubmitting
                  ? 'Derivando a Biblioteca Central...'
                  : 'Validar Expediente y Derivar a Etapa 7 (Biblioteca Central)'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAdvanceToEtapa7}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all"
            >
              <span>Ir a la Etapa 7: Repositorio y Cierre</span>
              <ArrowRight className="w-4 h-4 text-undc-accent" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

