import React from 'react';
import { Clock, Calendar, CheckCircle2, AlertTriangle, ShieldCheck, ArrowRight } from 'lucide-react';

interface IndicadorPlazosTrimestralesProps {
  inf1Aprobado?: boolean;
  inf2Aprobado?: boolean;
  inf3Aprobado?: boolean;
  diasTranscurridos?: number;
}

export const IndicadorPlazosTrimestrales: React.FC<IndicadorPlazosTrimestralesProps> = ({
  inf1Aprobado = true,
  inf2Aprobado = false,
  inf3Aprobado = false,
  diasTranscurridos = 138
}) => {
  return (
    <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-indigo-50/50 rounded-2xl p-4 sm:p-5 border-2 border-undc-primary/30 shadow-sm space-y-4 font-sans">
      {/* Header del Indicador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-undc-primary text-undc-accent flex items-center justify-center shadow-sm flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-slate-900 leading-snug">
                Plazo Reglamentario: 90 Días / 3 Meses por Informe de Avance
              </h4>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                Al Día
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Directiva N° 004-2026-VRI/UNDC • Art. 42° Reglamento de Grados y Títulos (Plazo Total: 270 días naturales)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-bold bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs flex-shrink-0">
          <span className="text-slate-500 font-sans text-[11px] font-normal">Cronómetro:</span>
          <span className="text-undc-primary">{diasTranscurridos} / 270 Días</span>
        </div>
      </div>

      {/* Barra de Progreso Visual de 3 Hitos (90, 180, 270 Días) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Hito 1: 90 Días */}
        <div className={`p-3.5 rounded-xl border-2 transition-all ${
          inf1Aprobado
            ? 'bg-emerald-50/70 border-emerald-300 text-slate-800'
            : 'bg-white border-slate-200 text-slate-700'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-black uppercase text-slate-500">
              Informe 1 (Mes 3)
            </span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>90 Días Cumplidos</span>
            </span>
          </div>

          <p className="text-xs font-bold text-slate-900">
            Avance Experimental: 35%
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
            ✓ V°B° Otorgado por Asesor
          </p>

          <div className="w-full bg-emerald-200 h-2 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-emerald-600 h-full w-full rounded-full" />
          </div>
          <span className="text-[9px] font-mono text-emerald-700 block text-right mt-1 font-bold">
            100% (Aprobado a tiempo)
          </span>
        </div>

        {/* Hito 2: 180 Días */}
        <div className={`p-3.5 rounded-xl border-2 transition-all ${
          inf2Aprobado
            ? 'bg-emerald-50/70 border-emerald-300'
            : inf1Aprobado
            ? 'bg-amber-50/70 border-amber-300 shadow-sm'
            : 'bg-slate-100 border-slate-200 opacity-60'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-black uppercase text-slate-500">
              Informe 2 (Mes 6)
            </span>
            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-600" />
              <span>Plazo: 180 Días</span>
            </span>
          </div>

          <p className="text-xs font-bold text-slate-900">
            Avance Experimental: 70%
          </p>
          <p className="text-[11px] text-amber-800 font-semibold mt-1">
            En fase de ejecución • Restan 42 días
          </p>

          <div className="w-full bg-slate-200 h-2 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-amber-500 h-full w-[53%] rounded-full" />
          </div>
          <span className="text-[9px] font-mono text-amber-800 block text-right mt-1 font-bold">
            Día 138 de 180 (53% del intervalo)
          </span>
        </div>

        {/* Hito 3: 270 Días */}
        <div className={`p-3.5 rounded-xl border-2 transition-all ${
          inf3Aprobado
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-slate-50 border-slate-200 text-slate-500'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-black uppercase text-slate-400">
              Informe 3 (Mes 9)
            </span>
            <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
              Plazo: 270 Días
            </span>
          </div>

          <p className="text-xs font-bold text-slate-700">
            Avance Final: 100%
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Programado (Se desbloquea al aprobar Inf. 2)
          </p>

          <div className="w-full bg-slate-200 h-2 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-slate-400 h-full w-0 rounded-full" />
          </div>
          <span className="text-[9px] font-mono text-slate-500 block text-right mt-1 font-bold">
            Pendiente de activación
          </span>
        </div>
      </div>

      {/* Nota legal y pie */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5 text-undc-primary font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Cumplimiento del Cronograma Trimestral Certificado por la Unidad de Investigación</span>
        </div>
        <span className="text-slate-500 font-mono text-[10px]">
          Tolerancia máxima reglamentaria: 0 días (plazo improrrogable)
        </span>
      </div>
    </div>
  );
};

