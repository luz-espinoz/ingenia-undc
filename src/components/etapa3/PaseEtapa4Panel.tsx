import React, { useState } from 'react';
import {
  CheckCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Layers,
  BellRing,
  BookOpen
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface PaseEtapa4PanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvanceToEtapa4: () => void;
}

export const PaseEtapa4Panel: React.FC<PaseEtapa4PanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvanceToEtapa4
}) => {
  const [isRegistrando, setIsRegistrando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoPasarEtapa4 = validarPermisoYPrecondicion('E3_PASAR_ETAPA4', currentUser.rol, expediente);
  const yaEnEtapa4 = expediente.etapa_actual >= 4;

  const resolucionAprob = expediente.resolucion_aprobacion_proyecto_data || {
    numero_resolucion: 'RD-N°-0445-2026-UNDC/FIA',
    fecha_emision: '08 de Noviembre de 2026'
  };

  const handleOficializarPaseEtapa4 = () => {
    if (!permisoPasarEtapa4.permitido) {
      alert(permisoPasarEtapa4.motivo);
      return;
    }
    setIsRegistrando(true);
    setTimeout(() => {
      try {
        dbService.oficializarAprobacionProyectoYPasarEtapa4(expediente.id);
        setMensajeExito(
          '¡Aprobación asentada con éxito! El expediente ha culminado la Etapa 3 y avanzó a la Etapa 4: Ejecución e Informes Parciales 90 días.'
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsRegistrando(false);
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Layers className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 3.5
              </span>
              <span className="text-xs text-blue-200">
                Rol: Unidad de Investigación • Registro Oficial INGENIA UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Registro Oficial y Apertura de Etapa 4: Ejecución de 90 Días
            </h3>
          </div>
        </div>

        {yaEnEtapa4 && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            En Etapa 4 (Ejecución)
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Cuadro de resumen */}
        <div className="border border-slate-200 bg-slate-50 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">RESOLUCIÓN DE APROBACIÓN VINCULADA:</span>
              <h4 className="font-bold text-slate-900 text-sm">
                {resolucionAprob.numero_resolucion}
              </h4>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
              ✓ Proyecto de Tesis Aprobado
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
            <div>
              <span className="text-slate-500">Tesista:</span>
              <p className="font-bold text-slate-900">{expediente.tesista_nombre}</p>
            </div>
            <div>
              <span className="text-slate-500">Docente Asesor:</span>
              <p className="font-bold text-slate-900">{expediente.asesor_nombre}</p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Título de la Investigación:</span>
              <p className="font-medium text-slate-800 italic">"{expediente.titulo}"</p>
            </div>
          </div>
        </div>

        {/* Cronograma de los 3 Informes Parciales de 90 días */}
        <div className="border border-blue-200 bg-blue-50/50 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-undc-primary font-bold text-xs uppercase tracking-wide">
            <Calendar className="w-4 h-4" />
            <span>Cronograma Reglamentario de Monitoreo de 90 Días (Art. 52 R.G.T.):</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Informe 1 */}
            <div className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-sm space-y-1">
              <span className="text-[10px] font-black text-undc-accent uppercase bg-slate-900 px-2 py-0.5 rounded">
                INFORME 1: 90 DÍAS
              </span>
              <p className="font-bold text-slate-900 mt-1">Avance Experimental</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Recopilación de dataset y diseño experimental en campo con V°B° del asesor.
              </p>
            </div>

            {/* Informe 2 */}
            <div className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-sm space-y-1">
              <span className="text-[10px] font-black text-undc-primary uppercase bg-blue-100 px-2 py-0.5 rounded">
                INFORME 2: 180 DÍAS
              </span>
              <p className="font-bold text-slate-900 mt-1">Análisis y Resultados</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Procesamiento de datos estadísticos y contrastación de hipótesis.
              </p>
            </div>

            {/* Informe 3 */}
            <div className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-sm space-y-1">
              <span className="text-[10px] font-black text-slate-700 uppercase bg-slate-200 px-2 py-0.5 rounded">
                INFORME 3: 270 DÍAS
              </span>
              <p className="font-bold text-slate-900 mt-1">Borrador Informe Final</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Discusión de resultados, conclusiones y preparación para sustentación.
              </p>
            </div>
          </div>
        </div>

        {mensajeExito && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        {!yaEnEtapa4 && !permisoPasarEtapa4.permitido && (
          <CandadoAccionAlert permiso={permisoPasarEtapa4} />
        )}

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Reglamento General de Grados y Títulos UNDC — Etapa 3 Concluida
          </p>

          {!yaEnEtapa4 ? (
            <button
              type="button"
              onClick={handleOficializarPaseEtapa4}
              disabled={isRegistrando || !permisoPasarEtapa4.permitido}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4 text-undc-accent" />
              <span>
                {isRegistrando
                  ? 'Asentando en el libro oficial...'
                  : 'Registrar Aprobación y Formalizar Pase a Etapa 4'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAdvanceToEtapa4}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
            >
              <span>Ir a la Etapa 4: Ejecución e Informes Parciales 90 días</span>
              <ArrowRight className="w-4 h-4 text-undc-accent" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

