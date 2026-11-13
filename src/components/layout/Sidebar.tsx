import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CheckCircle2,
  Lock,
  Inbox,
  ShieldCheck
} from 'lucide-react';
import { RolUsuario, EtapaTitulacion } from '../../types';
import { dbService } from '../../services/db';

export type ActiveView =
  | 'dashboard'
  | 'etapa-1'
  | 'etapa-2'
  | 'etapa-3'
  | 'etapa-4'
  | 'etapa-5'
  | 'etapa-6'
  | 'etapa-7'
  | 'finfo-ceplan'
  | 'finfo-siaf'
  | 'std-bandeja'
  | 'auditoria'
  | 'formatos';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  currentUserRole: RolUsuario;
  expedientesCount: number;
  etapaActualExpediente?: EtapaTitulacion;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export interface FlujoItemMenu {
  id: string; // anchor id
  codigo: string;
  titulo: string;
  fase: string;
  recurso: string;
}

export const FLUJOS_POR_ROL: Record<string, FlujoItemMenu[]> = {
  'Tesista': [
    { id: 'paso-t1', codigo: '01', titulo: 'Cuenta de Acceso', fase: '', recurso: '' },
    { id: 'paso-t2', codigo: '02', titulo: 'Registro de Tema', fase: '', recurso: '' },
    { id: 'paso-t3', codigo: '03', titulo: 'Designación de Asesor', fase: '', recurso: '' },
    { id: 'paso-t4', codigo: '04', titulo: 'Proyecto de Tesis', fase: '', recurso: '' },
    { id: 'paso-t5', codigo: '05', titulo: 'Solicitud de Jurado', fase: '', recurso: '' },
    { id: 'paso-t6', codigo: '06', titulo: 'Informes de Avance', fase: '', recurso: '' },
    { id: 'paso-t7', codigo: '07', titulo: 'Informe Final', fase: '', recurso: '' },
    { id: 'paso-t8', codigo: '08', titulo: 'Sustentación', fase: '', recurso: '' },
    { id: 'paso-t9', codigo: '09', titulo: 'Repositorio', fase: '', recurso: '' },
    { id: 'paso-t10', codigo: '10', titulo: 'Cierre y Entrega', fase: '', recurso: '' }
  ],
  'Mesa de Partes (STD)': [
    { id: 'actividad-mp1', codigo: '01', titulo: 'Derivación a Unidad', fase: '', recurso: '' }
  ],
  'Unidad de Investigación': [
    { id: 'actividad-ui-1', codigo: '01', titulo: 'Informe Técnico Asesor', fase: '', recurso: '' },
    { id: 'actividad-ui-2', codigo: '02', titulo: 'Notificar Resolución Asesor', fase: '', recurso: '' },
    { id: 'actividad-ui-3', codigo: '03', titulo: 'Derivar a Comité', fase: '', recurso: '' },
    { id: 'actividad-ui-4', codigo: '04', titulo: 'Resolución de Jurados', fase: '', recurso: '' },
    { id: 'actividad-ui-5', codigo: '05', titulo: 'Enviar Proyecto a Jurados', fase: '', recurso: '' },
    { id: 'actividad-ui-6', codigo: '06', titulo: 'Monitoreo Informes 90d', fase: '', recurso: '' },
    { id: 'actividad-ui-7', codigo: '07', titulo: 'Derivar a Decanato', fase: '', recurso: '' },
    { id: 'actividad-ui-8', codigo: '08', titulo: 'Custodia de Acta', fase: '', recurso: '' },
    { id: 'actividad-ui-9', codigo: '09', titulo: 'Hoja de Levantamiento', fase: '', recurso: '' },
    { id: 'actividad-ui-10', codigo: '10', titulo: 'Constancia Entrega Final', fase: '', recurso: '' }
  ],
  'Asesor / Coasesor': [
    { id: 'paso-a1', codigo: '01', titulo: 'Revisión Formato A1', fase: '', recurso: '' },
    { id: 'paso-a2', codigo: '02', titulo: 'V°B° a Proyecto', fase: '', recurso: '' },
    { id: 'paso-a3', codigo: '03', titulo: 'Informes de 90 Días', fase: '', recurso: '' },
    { id: 'paso-a4', codigo: '04', titulo: 'V°B° Informe Final', fase: '', recurso: '' }
  ],
  'Comité de Investigación': [
    { id: 'paso-c1', codigo: '01', titulo: 'Evaluación Temática', fase: '', recurso: '' },
    { id: 'paso-c2', codigo: '02', titulo: 'Propuesta de Jurados', fase: '', recurso: '' }
  ],
  'Jurado Evaluador': [
    { id: 'paso-j1', codigo: '01', titulo: 'Dictamen de Proyecto', fase: '', recurso: '' },
    { id: 'paso-j2', codigo: '02', titulo: 'Dictamen de Aptitud', fase: '', recurso: '' },
    { id: 'paso-j3', codigo: '03', titulo: 'Calificar Sustentación', fase: '', recurso: '' },
    { id: 'paso-j4', codigo: '04', titulo: 'Hoja de Conformidad', fase: '', recurso: '' }
  ],
  'Decanato': [
    { id: 'paso-d1', codigo: '01', titulo: 'RD Asesor de Tesis', fase: '', recurso: '' },
    { id: 'paso-d2', codigo: '02', titulo: 'RD Jurado Evaluador', fase: '', recurso: '' },
    { id: 'paso-d3', codigo: '03', titulo: 'RD Aprobación Proyecto', fase: '', recurso: '' },
    { id: 'paso-d4', codigo: '04', titulo: 'RD Sustentación Pública', fase: '', recurso: '' },
    { id: 'paso-d5', codigo: '05', titulo: 'RD Plan Anual FINFO', fase: '', recurso: '' }
  ],
  'Biblioteca Central': [
    { id: 'paso-b1', codigo: '01', titulo: 'Revisión de Metadatos', fase: '', recurso: '' },
    { id: 'paso-b2', codigo: '02', titulo: 'Depósito en Repositorio', fase: '', recurso: '' },
    { id: 'paso-b3', codigo: '03', titulo: 'Constancia de Repositorio', fase: '', recurso: '' }
  ],
  'OPP': [
    { id: 'paso-opp1', codigo: '01', titulo: 'Articulación POI', fase: '', recurso: '' },
    { id: 'paso-opp2', codigo: '02', titulo: 'Certificación CCP', fase: '', recurso: '' }
  ],
  'DGA': [
    { id: 'paso-dga1', codigo: '01', titulo: 'Aprobación de Gasto', fase: '', recurso: '' },
    { id: 'paso-dga2', codigo: '02', titulo: 'Proveído Contratación', fase: '', recurso: '' }
  ],
  'Oficina de Abastecimiento': [
    { id: 'paso-ab1', codigo: '01', titulo: 'Estudio de Mercado', fase: '', recurso: '' },
    { id: 'paso-ab2', codigo: '02', titulo: 'Orden de Servicio OCS', fase: '', recurso: '' },
    { id: 'paso-ab3', codigo: '03', titulo: 'Recepción de Stands', fase: '', recurso: '' }
  ],
  'Contabilidad / Tesorería': [
    { id: 'paso-tes1', codigo: '01', titulo: 'Compromiso Anual SIAF', fase: '', recurso: '' },
    { id: 'paso-tes2', codigo: '02', titulo: 'Devengado con Informe UI', fase: '', recurso: '' },
    { id: 'paso-tes3', codigo: '03', titulo: 'Comprobante de Pago CUT', fase: '', recurso: '' },
    { id: 'paso-tes4', codigo: '04', titulo: 'Abono Interbancario CCI', fase: '', recurso: '' }
  ]
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  currentUserRole,
  activeStepId,
  onSelectStepId
}) => {
  const itemsFlujo = FLUJOS_POR_ROL[currentUserRole] || FLUJOS_POR_ROL['Tesista'];
  const expedientes = dbService.getExpedientes();
  const miExp = expedientes[0];
  const etapaActual = miExp?.etapa_actual || 4;

  const [, setDbVersion] = useState(0);
  useEffect(() => {
    const unsub = dbService.subscribe(() => setDbVersion(v => v + 1));
    return () => unsub();
  }, []);

  const handleStepClick = (stepId: string) => {
    if (onSelectStepId) {
      onSelectStepId(stepId);
    }
    if (activeView !== 'dashboard') {
      onSelectView('dashboard');
    }
  };

  const handleResumenClick = () => {
    if (onSelectStepId) {
      onSelectStepId('resumen');
    }
    onSelectView('dashboard');
  };

  // Helper para calcular estado secuencial con candados reglamentarios
  const getStepStatus = (item: FlujoItemMenu, index: number): 'COMPLETADO' | 'ACTUAL' | 'BLOQUEADO' => {
    if (currentUserRole === 'Tesista') {
      if (item.id === 'paso-t1') return 'COMPLETADO';
      if (item.id === 'paso-t2') {
        return miExp?.validacion_bot_duplicidad?.estado === 'APROBADO_SIN_DUPLICIDAD' ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t3') {
        if (miExp?.validacion_bot_duplicidad?.estado !== 'APROBADO_SIN_DUPLICIDAD') return 'BLOQUEADO';
        return etapaActual >= 2 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t4') {
        if (etapaActual < 2) return 'BLOQUEADO';
        return etapaActual >= 3 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t5') {
        if (etapaActual < 2) return 'BLOQUEADO';
        return etapaActual >= 4 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t6') {
        if (etapaActual < 4) return 'BLOQUEADO';
        return etapaActual >= 5 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t7') {
        if (etapaActual < 5) return 'BLOQUEADO';
        return etapaActual >= 6 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t8') {
        if (etapaActual < 5) return 'BLOQUEADO';
        return etapaActual >= 6 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t9') {
        if (etapaActual < 6) return 'BLOQUEADO';
        return etapaActual >= 7 ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-t10') {
        if (etapaActual < 7) return 'BLOQUEADO';
        return 'ACTUAL';
      }
    }

    if (currentUserRole === 'Decanato') {
      const decanatoFirmas = dbService.getResolucionesFirmadasDecanato();
      const d1Firmado = !!decanatoFirmas['paso-d1'] || !!miExp?.resolucion_asesor_data;
      const d2Firmado = !!decanatoFirmas['paso-d2'];
      const d3Firmado = !!decanatoFirmas['paso-d3'];
      const d4Firmado = !!decanatoFirmas['paso-d4'];
      const d5Firmado = !!decanatoFirmas['paso-d5'];

      if (item.id === 'paso-d1') {
        return 'COMPLETADO';
      }
      if (item.id === 'paso-d2') {
        return d2Firmado ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-d3') {
        return d3Firmado ? 'COMPLETADO' : 'ACTUAL';
      }
      if (item.id === 'paso-d4') {
        if (d4Firmado) return 'COMPLETADO';
        // Desbloquea el paso 04 cuando se firma la RD del paso 03
        return d3Firmado ? 'ACTUAL' : 'BLOQUEADO';
      }
      if (item.id === 'paso-d5') {
        return d5Firmado ? 'COMPLETADO' : 'ACTUAL';
      }
    }

    // Default secuencial para otros roles
    if (index === 0) return 'COMPLETADO';
    if (index === 1) return 'ACTUAL';
    return index <= 2 ? 'ACTUAL' : 'BLOQUEADO';
  };

  const isResumenActive = activeView === 'dashboard' && (!activeStepId || activeStepId === 'resumen');

  return (
    <aside className="w-72 bg-[#072459] text-white flex-shrink-0 flex flex-col border-r-2 border-slate-700/50 h-[calc(100vh-72px)] select-none">
      {/* Botón Superior Limpio: Resumen General */}
      <div className="p-3 border-b border-white/10">
        <button
          onClick={handleResumenClick}
          className={`w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl font-bold transition-all text-xs ${
            isResumenActive
              ? 'bg-undc-accent text-slate-950 shadow-md font-extrabold ring-2 ring-undc-accent/50'
              : 'text-slate-200 hover:bg-white/10 border border-white/10'
          }`}
        >
          <LayoutDashboard className={`w-4 h-4 ${isResumenActive ? 'text-slate-950' : 'text-undc-accent'}`} />
          <span>Resumen General</span>
        </button>
      </div>

      {/* Main Navigation Scrollable */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar text-xs">
        {itemsFlujo.map((item, idx) => {
          const status = getStepStatus(item, idx);
          const isSelected = activeView === 'dashboard' && activeStepId === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleStepClick(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center justify-between gap-2.5 border ${
                isSelected
                  ? 'border-2 border-undc-accent bg-blue-900/80 text-white font-extrabold shadow-md ring-1 ring-undc-accent/50'
                  : 'bg-white/5 hover:bg-white/15 text-slate-200 border-white/5 hover:border-undc-accent/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span
                  className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded flex-shrink-0 ${
                    isSelected
                      ? 'bg-undc-accent text-slate-950 font-black'
                      : 'text-undc-accent bg-black/40'
                  }`}
                >
                  {item.codigo}
                </span>

                <span
                  className={`text-xs truncate leading-normal ${
                    isSelected ? 'text-white font-bold' : 'text-slate-200 font-medium'
                  }`}
                >
                  {item.titulo}
                </span>
              </div>

              {/* Indicador de Estado: Check Verde / Punto Dorado / Candado */}
              <div className="flex-shrink-0 ml-1">
                {status === 'COMPLETADO' && (
                  <span title="Actividad completada">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </span>
                )}
                {status === 'ACTUAL' && (
                  <span title="Actividad en curso" className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-undc-accent"></span>
                  </span>
                )}
                {status === 'BLOQUEADO' && (
                  <span title="Requiere completar el paso previo">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* HERRAMIENTAS Y ACCESOS RÁPIDOS */}
      <div className="p-3 border-t border-white/10 space-y-1">
        <button
          onClick={() => onSelectView('std-bandeja')}
          className={`w-full text-left px-3 py-2 rounded-lg text-slate-300 hover:bg-white/10 flex items-center justify-between text-xs ${
            activeView === 'std-bandeja' ? 'bg-white/20 text-white font-bold ring-1 ring-undc-accent' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            <Inbox className="w-3.5 h-3.5 text-undc-accent" />
            <span>Bandeja Trámite STD</span>
          </div>
          <span className="text-[9px] bg-undc-accent/20 text-undc-accent px-1.5 py-0.2 rounded font-bold">Mesa Partes</span>
        </button>

        {currentUserRole === 'Unidad de Investigación' && (
          <button
            onClick={() => onSelectView('auditoria')}
            className={`w-full text-left px-3 py-2 rounded-lg text-slate-300 hover:bg-white/10 flex items-center justify-between text-xs ${
              activeView === 'auditoria' ? 'bg-white/20 text-white font-bold ring-1 ring-undc-accent' : ''
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-undc-accent" />
              <span>Matriz Auditoría</span>
            </div>
            <span className="text-[9px] bg-undc-accent/20 text-undc-accent px-1.5 py-0.2 rounded font-bold">UI</span>
          </button>
        )}
      </div>
    </aside>
  );
};
