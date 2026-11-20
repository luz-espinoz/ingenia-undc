import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  DollarSign,
  FolderSearch
} from 'lucide-react';
import { ExpedienteTitulacion, FeriaFinfoLogistica } from '../../types';

// ============================================================================
// 1. MEDIDOR CIRCULAR SVG DE ORIGINALIDAD / SIMILITUD (Límite UNDC: 20%)
// ============================================================================
interface OriginalityGaugeSVGProps {
  similitudPorcentaje: number;
  limiteReglamentario?: number;
  titulo?: string;
  compact?: boolean;
}

export const OriginalityGaugeSVG: React.FC<OriginalityGaugeSVGProps> = ({
  similitudPorcentaje,
  limiteReglamentario = 20,
  titulo = 'Índice de Similitud vs. Originalidad',
  compact = false
}) => {
  const sim = Math.max(0, Math.min(100, Number(similitudPorcentaje || 0)));
  const orig = Number((100 - sim).toFixed(1));
  const cumple = sim <= limiteReglamentario;

  const size = compact ? 104 : 132;
  const strokeWidth = compact ? 10 : 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (sim / 100) * circumference;
  const limitAngleDeg = (limiteReglamentario / 100) * 360 - 90;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Pista base */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          {/* Progreso similitud */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={cumple ? '#047857' : '#DC2626'}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        {/* Marcador visual del límite reglamentario (20%) */}
        <div
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
          style={{ transform: `rotate(${limitAngleDeg + 90}deg)` }}
          title={`Tope máximo reglamentario: ${limiteReglamentario}%`}
        >
          <div className="w-0.5 h-3 bg-amber-500 rounded-full -translate-y-[46px]" />
        </div>
        {/* Valor central */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`font-mono font-black ${compact ? 'text-lg' : 'text-2xl'} ${
              cumple ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {sim.toFixed(1)}%
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Similitud
          </span>
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-1.5">
          {cumple ? (
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
          )}
          <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wide truncate">
            {titulo}
          </h4>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 block uppercase">
              Originalidad
            </span>
            <span className="font-mono font-black text-sm text-emerald-900 dark:text-emerald-200">
              {orig}%
            </span>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
              Tope RCO 503
            </span>
            <span className="font-mono font-black text-sm text-slate-800 dark:text-slate-200">
              &le; {limiteReglamentario}%
            </span>
          </div>
        </div>

        <p
          className={`text-[11px] font-semibold ${
            cumple ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {cumple
            ? `Conforme: Similitud (${sim}%) + Originalidad (${orig}%) = 100% (Apto)`
            : `Alerta Normativa: Supera el umbral máximo permitido del ${limiteReglamentario}%`}
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// 2. GRÁFICO DE BARRAS SVG/TAILWIND DE CUELLOS DE BOTELLA (7 ETAPAS)
// ============================================================================
interface BottleneckBarChartProps {
  expedientes: ExpedienteTitulacion[];
  titulo?: string;
}

const ETAPA_NOMBRES = [
  'E1 Asesor',
  'E2 Jurado',
  'E3 Dictamen',
  'E4 Avances',
  'E5 Final',
  'E6 Defensa',
  'E7 Cierre'
];

export const BottleneckBarChartSVG: React.FC<BottleneckBarChartProps> = ({
  expedientes,
  titulo = 'Distribución de Expedientes y Cuellos de Botella por Etapa (1 a 7)'
}) => {
  const counts = ETAPA_NOMBRES.map((_, idx) => {
    const etapa = idx + 1;
    const total = expedientes.filter(e => e.etapa_actual === etapa).length;
    const observados = expedientes.filter(
      e => e.etapa_actual === etapa && e.estado_expediente === 'OBSERVADO'
    ).length;
    return { etapa, label: ETAPA_NOMBRES[idx], total, observados };
  });

  const maxCount = Math.max(1, ...counts.map(c => c.total));
  const peakStage = counts.reduce((prev, curr) => (curr.total > prev.total ? curr : prev), counts[0]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-[#0B2545] dark:text-blue-300">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
              {titulo}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Monitoreo en tiempo real de carga operativa y bucles de subsanación sobre {expedientes.length} expediente(s)
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          Mayor concentración: {peakStage.label} ({peakStage.total})
        </span>
      </div>

      {/* SVG + Bars Grid */}
      <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-40 pt-4 px-1">
        {counts.map(item => {
          const heightPct = Math.max(10, Math.round((item.total / maxCount) * 100));
          const isBottleneck = item.total > 0 && item.total === maxCount;
          const hasObs = item.observados > 0;

          return (
            <div key={item.etapa} className="flex flex-col items-center justify-end h-full gap-1.5 group">
              <div className="text-[11px] font-mono font-black text-slate-700 dark:text-slate-200">
                {item.total}
                {hasObs && (
                  <span className="ml-0.5 text-[9px] text-amber-600 dark:text-amber-400" title="Con observaciones">
                    *
                  </span>
                )}
              </div>
              <div className="w-full max-w-[44px] flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-end overflow-hidden p-0.5 border border-slate-200/70 dark:border-slate-700">
                <div
                  className={`w-full rounded-lg transition-all duration-700 ${
                    hasObs
                      ? 'bg-gradient-to-t from-amber-600 to-amber-400'
                      : isBottleneck
                      ? 'bg-gradient-to-t from-[#0B2545] to-[#1E3A8A] dark:from-blue-600 dark:to-sky-400'
                      : item.total > 0
                      ? 'bg-gradient-to-t from-emerald-700 to-emerald-500'
                      : 'bg-slate-300/60 dark:bg-slate-700/60'
                  }`}
                  style={{ height: `${item.total === 0 ? 8 : heightPct}%` }}
                  title={`${item.label}: ${item.total} expediente(s) (${item.observados} observado(s))`}
                />
              </div>
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 text-center leading-tight">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-[#1E3A8A]" /> Mayor carga actual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-emerald-600" /> Flujo regular
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded bg-amber-500" /> Bucle de observación / subsanación
        </span>
      </div>
    </div>
  );
};

// ============================================================================
// 3. BARRAS DE PROGRESO FINANCIERO SIAF-SP EN SOLES (S/)
// ============================================================================
interface SiafProgressBarChartProps {
  feria?: FeriaFinfoLogistica;
}

export const SiafProgressBarChart: React.FC<SiafProgressBarChartProps> = ({ feria }) => {
  const montoPresupuestado = feria?.presupuesto_ceplan_opp?.monto || 45200;
  const montoOrden = feria?.orden_compra_servicio?.monto || 8500;
  const faseActual = feria?.estado_pago_siaf || 'DEVENGADO';

  const etapasSiaf = [
    {
      id: 'CCP',
      label: '1. Certificado CEPLAN / OPP',
      monto: montoPresupuestado,
      completado: feria?.presupuesto_ceplan_opp?.estado === 'APROBADO' || true
    },
    {
      id: 'COMPROMISO',
      label: '2. Compromiso SIAF (OCS)',
      monto: montoOrden,
      completado: ['COMPROMISO', 'DEVENGADO', 'GIRADO', 'PAGADO'].includes(faseActual)
    },
    {
      id: 'DEVENGADO',
      label: '3. Devengado (Conf. UI)',
      monto: montoOrden,
      completado: ['DEVENGADO', 'GIRADO', 'PAGADO'].includes(faseActual)
    },
    {
      id: 'GIRADO',
      label: '4. Girado CUT / Pagado CCI',
      monto: montoOrden,
      completado: ['GIRADO', 'PAGADO'].includes(faseActual)
    }
  ];

  const completedCount = etapasSiaf.filter(e => e.completado).length;
  const pct = Math.round((completedCount / etapasSiaf.length) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
            <DollarSign className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Ejecución Presupuestal y Cadena SIAF-SP (FINFO 2026)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Certificación CEPLAN/OPP &rarr; Compromiso &rarr; Devengado &rarr; Girado / Pagado
            </p>
          </div>
        </div>

        <span className="font-mono font-black text-xs px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          Avance SIAF: {pct}% ({faseActual})
        </span>
      </div>

      {/* Barra global */}
      <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#0B2545] via-[#047857] to-[#10B981] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Desglose por etapa en S/ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {etapasSiaf.map(et => (
          <div
            key={et.id}
            className={`p-3 rounded-xl border transition-all ${
              et.completado
                ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 opacity-80'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{et.label}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  et.completado ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              />
            </div>
            <p className="font-mono font-black text-sm text-slate-900 dark:text-white">
              S/ {et.monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
            </p>
            <span
              className={`text-[10px] font-bold uppercase ${
                et.completado ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
              }`}
            >
              {et.completado ? 'Ejecutado / Conforme' : 'Pendiente'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. TARJETAS KPI ESTANDARIZADAS Y EMPTY STATE ILUSTRADO PARA LOS 9 DASHBOARDS
// ============================================================================
export interface KpiCardItem {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: 'primary' | 'emerald' | 'amber' | 'slate';
  onClick?: () => void;
  title?: string;
}

export const DashboardKpiGrid: React.FC<{ items: KpiCardItem[] }> = ({ items }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item, i) => {
        const accentClass =
          item.tone === 'emerald'
            ? 'border-l-emerald-600 text-emerald-700 dark:text-emerald-400'
            : item.tone === 'amber'
            ? 'border-l-amber-500 text-amber-700 dark:text-amber-400'
            : item.tone === 'slate'
            ? 'border-l-slate-400 text-slate-700 dark:text-slate-300'
            : 'border-l-[#0B2545] dark:border-l-blue-500 text-[#0B2545] dark:text-blue-400';

        return (
          <div
            key={i}
            onClick={item.onClick}
            role={item.onClick ? 'button' : undefined}
            tabIndex={item.onClick ? 0 : undefined}
            onKeyDown={
              item.onClick
                ? e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      item.onClick?.();
                    }
                  }
                : undefined
            }
            title={item.title}
            className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 p-4 shadow-sm hover:shadow-md transition-all ${
              item.onClick ? 'cursor-pointer hover:border-blue-500 dark:hover:border-amber-400' : ''
            } ${accentClass.split(' ')[0]}`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block truncate">
              {item.label}
            </span>
            <p className={`text-lg sm:text-xl font-black mt-1 truncate ${accentClass.split(' ').slice(1).join(' ')}`}>
              {item.value}
            </p>
            {item.sublabel && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1 truncate">
                {item.sublabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const InstitutionalEmptyState: React.FC<{
  titulo: string;
  descripcion: string;
  icon?: React.ComponentType<{ className?: string }>;
}> = ({ titulo, descripcion, icon: Icon = FolderSearch }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center flex flex-col items-center justify-center">
    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
      <Icon className="w-6 h-6" />
    </div>
    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{titulo}</h4>
    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">{descripcion}</p>
  </div>
);
