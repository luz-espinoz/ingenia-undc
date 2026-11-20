import React from 'react';
import {
  Check,
  Clock,
  Info,
  ShieldCheck,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { EtapaTitulacion, ExpedienteTitulacion } from '../../types';
import { ETAPAS_TITULACION } from '../../data/initialData';

interface StepperProps {
  currentStage: EtapaTitulacion;
  onSelectStage: (stage: EtapaTitulacion) => void;
  codigoExpediente?: string;
  expediente?: ExpedienteTitulacion;
}

export const Stepper: React.FC<StepperProps> = ({
  currentStage,
  onSelectStage,
  codigoExpediente = 'STD-2026-00412',
  expediente
}) => {
  const stdActivo = expediente?.codigo_std || codigoExpediente;
  const simPct = expediente?.validacion_bot_duplicidad?.similitud_porcentaje;
  const isObservado = expediente?.estado_expediente === 'OBSERVADO';

  const getSubPasoActivoLabel = (stage: number, exp?: ExpedienteTitulacion): string => {
    if (!exp) return `Etapa ${stage}.1 en curso`;
    switch (stage) {
      case 1:
        if (exp.resolucion_asesor_nro || exp.resolucion_asesor_data) return 'Etapa 1.5: Pase a Etapa 2 UI';
        if (exp.informe_tecnico_data) return 'Etapa 1.4: Firma RD Asesor (Decanato)';
        if (exp.subactividad_etapa1 === 'DERIVADO_UNIDAD') return 'Etapa 1.3: Informe Técnico UI';
        return 'Etapa 1.2: Derivación STD';
      case 2:
        if (exp.resolucion_jurado_nro || exp.resolucion_jurados_data) return 'Etapa 2.7: Notificación Pase E3';
        if (exp.acta_comite_data) return 'Etapa 2.6: Firma RD Jurados';
        if (exp.similitud_validada_ui) return 'Etapa 2.5: Propuesta Terna Comité';
        if (exp.vbo_asesor_proyecto?.emitido) return 'Etapa 2.3: Validación Similitud UI';
        return 'Etapa 2.1: Carga Proyecto y V°B° Asesor';
      case 3:
        if (exp.resolucion_aprobacion_proyecto) return 'Etapa 3.3: Pase a Ejecución (E4)';
        if (exp.estado_expediente === 'OBSERVADO') return 'Etapa 3.1b: Subsanación Tesista';
        return 'Etapa 3.1: Votación 2/3 Jurado (15d)';
      case 4:
        return 'Etapa 4: Informes 90d → 180d → 270d';
      case 5:
        if (exp.resolucion_sustentacion_nro) return 'Etapa 5.6: Citación Pase a Defensa';
        if (exp.constancia_similitud_anexo2_emitida) return 'Etapa 5.3: Dictamen Aptitud y TUPA';
        return 'Etapa 5.1: Informe Final + Anexo 2 + IA';
      case 6:
        if (exp.hoja_conformidad_data?.firmada) return 'Etapa 6.3: Pase a Repositorio E7';
        if (exp.acta_sustentacion_data) return 'Etapa 6.2: Firma Hoja Conformidad';
        return 'Etapa 6.1: Defensa Pública y Acta';
      case 7:
        if (exp.constancia_entrega_final_data) return 'Etapa 7.4: Concluido (CEIF Emitida)';
        if (exp.constancia_repositorio_data) return 'Etapa 7.3: 6 Sellos Anexo 9 y CEIF';
        return 'Etapa 7.2: Depósito ALICIA / RENATI';
      default:
        return `Etapa ${stage}`;
    }
  };

  const stageLabels = [
    {
      num: 1,
      label: '1. Solicitud & Asesor',
      rd: expediente?.resolucion_asesor_data?.numero_resolucion || expediente?.resolucion_asesor_nro,
      lockReason: 'Inicio de trámite',
      sla: { texto: 'SLA 5d', tone: 'emerald' as const }
    },
    {
      num: 2,
      label: '2. Proyecto & Jurado',
      rd: expediente?.resolucion_jurados_data?.numero_resolucion || expediente?.resolucion_jurado_nro,
      lockReason: 'Candado: Requiere RD Designación de Asesor',
      sla: {
        texto: simPct !== undefined ? `BOT ${simPct}%` : 'SLA 5d',
        tone: simPct !== undefined && simPct > 20 ? ('red' as const) : ('emerald' as const)
      }
    },
    {
      num: 3,
      label: '3. Dictamen Jurado',
      rd:
        expediente?.resolucion_aprobacion_proyecto_data?.numero_resolucion ||
        expediente?.resolucion_aprobacion_proyecto,
      lockReason: 'Candado: Requiere RD de Jurados Evaluadores',
      sla: {
        texto: isObservado ? 'Observado' : '15d hábiles',
        tone: isObservado ? ('amber' as const) : ('emerald' as const)
      }
    },
    {
      num: 4,
      label: '4. Informes (90d)',
      rd: expediente?.etapa_actual && expediente.etapa_actual > 4 ? '3/3 Aprobados' : undefined,
      lockReason: 'Candado: Requiere RD Aprobación de Proyecto (2/3 votos)',
      sla: { texto: '90/180/270d', tone: 'emerald' as const }
    },
    {
      num: 5,
      label: '5. Informe Final',
      rd:
        expediente?.resolucion_sustentacion_data?.numero_resolucion ||
        expediente?.resolucion_sustentacion_nro,
      lockReason: 'Candado: Requiere 3 Informes Parciales Aprobados',
      sla: { texto: 'Anexo 2 + TUPA', tone: 'amber' as const }
    },
    {
      num: 6,
      label: '6. Sustentación',
      rd: expediente?.acta_sustentacion_data?.numero_acta,
      lockReason: 'Candado: Requiere RD de Programación de Sustentación',
      sla: { texto: 'Acta + Hoja', tone: 'emerald' as const }
    },
    {
      num: 7,
      label: '7. Repositorio & Cierre',
      rd:
        expediente?.constancia_entrega_final_data?.numero_constancia ||
        expediente?.constancia_repositorio_data?.numero_constancia,
      lockReason: 'Candado: Requiere Hoja de Conformidad + 6 Sellos Anexo 9',
      sla: { texto: 'ALICIA / CEIF', tone: 'emerald' as const }
    }
  ];

  const currentStageInfo = ETAPAS_TITULACION.find(e => e.numero === currentStage);
  const progressPercent = Math.round(((currentStage - 1) / 6) * 100);
  const subPasoActivo = getSubPasoActivoLabel(currentStage, expediente);

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-sm transition-colors">
      {/* Top Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100 uppercase flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse" />
            Máquina de Estados del Expediente:
          </span>
          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-indigo-950 dark:text-sky-300 font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            {stdActivo}
          </span>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            {subPasoActivo}
          </span>
          {simPct !== undefined && (
            <span
              className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                simPct <= 20
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              Similitud BOT: {simPct}%
            </span>
          )}
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            • Progreso: <strong className="text-slate-900 dark:text-white font-semibold">{progressPercent}%</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            RCU 068-2026 &amp; RCO 503-2025
          </span>
        </div>
      </div>

      {/* Progress Track & Steps */}
      <div className="relative">
        <div className="absolute top-6 left-6 right-6 h-1 bg-slate-200 dark:bg-slate-800 rounded-full z-0 hidden md:block">
          <div
            className="h-full bg-gradient-to-r from-emerald-600 via-blue-900 to-amber-600 transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 relative z-10">
          {stageLabels.map(s => {
            const isCompleted = s.num < currentStage;
            const isCurrent = s.num === currentStage;
            const isLocked = s.num > currentStage;
            const isCurrentObserved = isCurrent && isObservado;

            const slaColor =
              s.sla.tone === 'red'
                ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-300'
                : s.sla.tone === 'amber'
                ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300';

            return (
              <button
                key={s.num}
                type="button"
                title={isLocked ? s.lockReason : isCurrent ? subPasoActivo : s.rd || 'Etapa completada'}
                onClick={() => onSelectStage(s.num as EtapaTitulacion)}
                className={`flex flex-col items-center p-2 rounded-xl transition-all duration-200 text-center group cursor-pointer border ${
                  isCurrentObserved
                    ? 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 ring-2 ring-rose-400/40 shadow-sm'
                    : isCurrent
                    ? 'bg-amber-50/80 dark:bg-blue-950/40 border-amber-400 dark:border-amber-500 ring-2 ring-amber-400/40 shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900 hover:shadow-md'
                    : 'bg-slate-50/80 dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 opacity-80 hover:opacity-100'
                }`}
              >
                {/* Step Circle Indicator */}
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-xs transition-transform duration-200 group-hover:scale-105 shadow-xs ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrentObserved
                      ? 'bg-rose-600 text-white ring-4 ring-rose-300/50 animate-pulse'
                      : isCurrent
                      ? 'bg-indigo-950 dark:bg-blue-900 text-white ring-4 ring-amber-400/50 animate-pulse'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : isCurrentObserved ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : isCurrent ? (
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  )}
                </div>

                {/* Step Text Label */}
                <span
                  className={`mt-1.5 text-[11px] font-semibold tracking-tight leading-tight line-clamp-1 ${
                    isCurrent
                      ? 'text-indigo-950 dark:text-amber-300 font-bold'
                      : isCompleted
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s.label}
                </span>

                {/* Metadatos (RD o Estado de Candado) */}
                <span className="mt-1 font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 truncate max-w-full text-slate-600 dark:text-slate-300">
                  {s.rd || (isCompleted ? '✓ Concluido' : isCurrentObserved ? 'Observado' : isCurrent ? 'Activo' : 'Candado Activo')}
                </span>

                {(isCurrent || isCompleted) ? (
                  <span className={`mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${slaColor}`}>
                    {s.sla.texto}
                  </span>
                ) : (
                  <span className="mt-1 text-[9px] text-slate-400 dark:text-slate-500 line-clamp-1">
                    {s.lockReason.replace('Candado: ', '')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Quick Summary Banner */}
      {currentStageInfo && (
        <div className="mt-2.5 p-2 px-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 truncate min-w-0">
            <Info className="w-3.5 h-3.5 text-blue-900 dark:text-amber-400 flex-shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentStageInfo.titulo}:
            </span>
            <span className="truncate hidden sm:inline">
              {currentStageInfo.subtitulo}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Responsables:</span>
            <span className="font-semibold text-indigo-950 dark:text-amber-300">
              {currentStageInfo.responsables.join(', ')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
