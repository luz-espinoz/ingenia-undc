import React from 'react';
import {
  Check,
  Clock,
  ChevronRight,
  Info,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { EtapaTitulacion } from '../../types';
import { ETAPAS_TITULACION } from '../../data/initialData';

interface StepperProps {
  currentStage: EtapaTitulacion;
  onSelectStage: (stage: EtapaTitulacion) => void;
  codigoExpediente?: string;
}

export const Stepper: React.FC<StepperProps> = ({
  currentStage,
  onSelectStage,
  codigoExpediente = 'STD-2026-00412'
}) => {
  const stageLabels = [
    { num: 1, label: '1. Solicitud & Asesor', short: 'E1: Asesor' },
    { num: 2, label: '2. Proyecto & Jurado', short: 'E2: Proyecto' },
    { num: 3, label: '3. Dictamen Jurado', short: 'E3: Dictamen' },
    { num: 4, label: '4. Informes (90d)', short: 'E4: 3 Informes' },
    { num: 5, label: '5. Informe Final', short: 'E5: Apto' },
    { num: 6, label: '6. Sustentación', short: 'E6: Defensa' },
    { num: 7, label: '7. Repositorio & Cierre', short: 'E7: Título' }
  ];

  const currentStageInfo = ETAPAS_TITULACION.find(e => e.numero === currentStage);
  const progressPercent = Math.round(((currentStage - 1) / 6) * 100);

  return (
    <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 shadow-sm">
      {/* Top Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-extrabold text-undc-primary uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-undc-accent"></span>
            Flujo Reglamentario de Titulación UNDC:
          </span>
          <span className="bg-blue-100 text-undc-primary text-xs font-mono font-bold px-2 py-0.5 rounded">
            Expediente Activo: {codigoExpediente}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            • Progreso Global: <strong className="text-undc-primary font-bold">{progressPercent}%</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Vigente Res. N° 045-2024-UNDC
          </span>
        </div>
      </div>

      {/* Progress Track & Steps */}
      <div className="relative">
        {/* Background Connecting Line */}
        <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-1 bg-slate-200 rounded-full z-0 hidden md:block">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-undc-secondary to-undc-accent transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 relative z-10">
          {stageLabels.map(s => {
            const isCompleted = s.num < currentStage;
            const isCurrent = s.num === currentStage;
            const isUpcoming = s.num > currentStage;

            return (
              <button
                key={s.num}
                onClick={() => onSelectStage(s.num as EtapaTitulacion)}
                className={`flex flex-col items-center p-2 rounded-xl transition-all duration-200 text-center group cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-50/80 ring-2 ring-undc-primary shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50/40 hover:bg-emerald-50'
                    : 'hover:bg-slate-50 opacity-70 hover:opacity-100'
                }`}
              >
                {/* Step Circle Indicator */}
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-xs transition-transform duration-200 group-hover:scale-110 shadow ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-undc-primary text-white ring-4 ring-undc-accent/50 animate-pulse'
                      : 'bg-slate-200 text-slate-600 border border-slate-300'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : isCurrent ? (
                    <span>{s.num}</span>
                  ) : (
                    <span>{s.num}</span>
                  )}
                </div>

                {/* Step Text Label */}
                <span
                  className={`mt-1.5 text-[11px] font-bold leading-tight line-clamp-1 ${
                    isCurrent
                      ? 'text-undc-primary font-black'
                      : isCompleted
                      ? 'text-emerald-800'
                      : 'text-slate-600'
                  }`}
                >
                  {s.label}
                </span>

                <span className="text-[9px] text-slate-400 font-medium">
                  {isCompleted ? 'Concluido' : isCurrent ? 'En Curso' : 'Pendiente'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Quick Summary Banner */}
      {currentStageInfo && (
        <div className="mt-2.5 p-2 px-3 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2 truncate">
            <Info className="w-3.5 h-3.5 text-undc-secondary flex-shrink-0" />
            <span className="font-bold text-slate-800 truncate">
              {currentStageInfo.titulo}:
            </span>
            <span className="truncate hidden sm:inline">
              {currentStageInfo.subtitulo}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0 text-[11px]">
            <span className="text-slate-500">Responsables:</span>
            <span className="font-semibold text-undc-primary">
              {currentStageInfo.responsables.join(', ')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

