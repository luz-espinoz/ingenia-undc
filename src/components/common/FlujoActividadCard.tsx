import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronRight,
  ShieldAlert,
  Tag,
  Layers,
  User,
  BookOpen
} from 'lucide-react';

export interface MetadatosActividad {
  tipo?: string; // e.g. "Gestión", "Decisión", "Financiero", "Supervisión", "Tramitación"
  fase: string;
  actividad: string;
  descripcion: string;
  responsable: string;
  recursoRegla: string;
  pasoCodigo: string; // e.g. "Paso T1", "Actividad MP1", "Actividad UI-1", etc.
  estado: 'COMPLETADO' | 'EN_CURSO' | 'PENDIENTE' | 'OBSERVADO' | 'FIRMADO_Y_EMITIDO' | 'FIRMADO Y EMITIDO';
}

interface FlujoActividadCardProps {
  metadatos: MetadatosActividad;
  children?: React.ReactNode;
  id?: string;
  defaultExpanded?: boolean;
}

export const FlujoActividadCard: React.FC<FlujoActividadCardProps> = ({
  metadatos,
  children,
  id,
  defaultExpanded = true
}) => {
  const {
    tipo = 'Gestión',
    fase,
    actividad,
    descripcion,
    responsable,
    recursoRegla,
    pasoCodigo,
    estado
  } = metadatos;

  const getStatusBadge = () => {
    switch (estado) {
      case 'FIRMADO_Y_EMITIDO':
      case 'FIRMADO Y EMITIDO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border-2 border-emerald-400 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            FIRMADO Y EMITIDO
          </span>
        );
      case 'COMPLETADO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            COMPLETADO
          </span>
        );
      case 'EN_CURSO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-blue-100 text-undc-primary border border-undc-accent shadow-xs animate-pulse">
            <Clock className="w-3.5 h-3.5 text-undc-accent" />
            EN CURSO / ACTIVO
          </span>
        );
      case 'OBSERVADO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300 shadow-xs">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            OBSERVADO
          </span>
        );
      case 'PENDIENTE':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-300 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            PENDIENTE
          </span>
        );
    }
  };

  const getCardBorder = () => {
    switch (estado) {
      case 'FIRMADO_Y_EMITIDO':
      case 'FIRMADO Y EMITIDO':
        return 'border-l-4 border-l-emerald-600 border-slate-200 bg-emerald-50/10 ring-1 ring-emerald-400/40';
      case 'COMPLETADO':
        return 'border-l-4 border-l-emerald-500 border-slate-200';
      case 'EN_CURSO':
        return 'border-l-4 border-l-undc-accent border-slate-200 ring-2 ring-undc-accent/20';
      case 'OBSERVADO':
        return 'border-l-4 border-l-amber-500 border-slate-200';
      case 'PENDIENTE':
      default:
        return 'border-l-4 border-l-slate-300 border-slate-200 opacity-95';
    }
  };

  return (
    <div
      id={id}
      className={`bg-white rounded-2xl border ${getCardBorder()} shadow-sm hover:shadow-md transition-all overflow-hidden scroll-mt-24`}
    >
      {/* 1. Barra Oficial de Metadatos: [TIPO] | [FASE] | [RESPONSABLE] | [RECURSO / REGLA] */}
      <div className="bg-slate-50/90 border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Código de Paso */}
          <span className="font-mono font-black text-xs text-white bg-undc-primary px-2.5 py-0.5 rounded-lg shadow-xs">
            {pasoCodigo}
          </span>

          {/* Tipo de Actividad */}
          <span className="inline-flex items-center gap-1 font-extrabold text-[10px] sm:text-[11px] text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-300 uppercase">
            <Tag className="w-3 h-3 text-undc-secondary" />
            TIPO: {tipo}
          </span>

          <span className="text-slate-300 hidden sm:inline">|</span>

          {/* Fase Oficial */}
          <span className="inline-flex items-center gap-1 font-bold text-[10px] sm:text-[11px] text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-300">
            <Layers className="w-3 h-3 text-amber-500" />
            FASE: <strong className="text-slate-900">{fase}</strong>
          </span>

          <span className="text-slate-300 hidden md:inline">|</span>

          {/* Responsable */}
          <span className="inline-flex items-center gap-1 font-medium text-[10px] sm:text-[11px] text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-300">
            <User className="w-3 h-3 text-indigo-500" />
            RESPONSABLE: <span className="font-semibold text-slate-800">{responsable}</span>
          </span>

          <span className="text-slate-300 hidden lg:inline">|</span>

          {/* Recurso / Regla */}
          <span className="inline-flex items-center gap-1 font-semibold text-[10px] sm:text-[11px] text-undc-primary bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
            <BookOpen className="w-3 h-3 text-undc-primary" />
            RECURSO / REGLA: <span className="font-mono font-bold">{recursoRegla}</span>
          </span>
        </div>

        <div>{getStatusBadge()}</div>
      </div>

      {/* 2. Cuerpo Principal de la Actividad: Título y Descripción Oficial */}
      <div className="p-4 sm:p-5">
        <div className="mb-3">
          <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>{actividad}</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
            {descripcion}
          </p>
        </div>

        {/* 3. Área Interactiva Personalizada (Formularios, Botones, Resultados) */}
        {children && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

