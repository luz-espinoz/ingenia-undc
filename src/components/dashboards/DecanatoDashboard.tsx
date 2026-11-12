import React, { useState } from 'react';
import {
  Scroll,
  CheckCircle,
  FileText,
  Send,
  Award,
  BookOpen,
  Inbox,
  Download,
  Calendar,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion } from '../../types';
import { dbService } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';

interface DecanatoDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

const STEPS_DECANATO = [
  { id: 'paso-d1', codigo: 'D1', titulo: 'Emitir RD de Designación de Asesor y Coasesor' },
  { id: 'paso-d2', codigo: 'D2', titulo: 'Emitir RD de Aprobación de Terna de Jurados' },
  { id: 'paso-d3', codigo: 'D3', titulo: 'Emitir RD de Aprobación de Proyecto de Tesis' },
  { id: 'paso-d4', codigo: 'D4', titulo: 'Emitir RD de Autorización y Fijación de Sustentación' },
  { id: 'paso-d5', codigo: 'D5', titulo: 'Emitir RD de Aprobación del Plan Anual FINFO' }
];

export const DecanatoDashboard: React.FC<DecanatoDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const expedientes = dbService.getExpedientes();
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(expedientes[0]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleEmitirResolucion = (tipo: string, numero: string) => {
    dbService.agregarNotificacion({
      codigo_std: selectedExp.codigo_std,
      origen_rol: 'Decanato',
      origen_nombre: currentUser.nombre,
      destino_rol: tipo === 'FINFO' ? 'OPP' : 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Emisión Oficial de ${numero}: ${tipo}`,
      mensaje: `El Decanato ha emitido la ${numero} formalmente rubricada con firma digital. Disponible en el Sistema STD y Plataforma Institucional.`,
      leido: false,
      prioridad: 'ALTA'
    });
    showFeedback(`${numero} emitida y firmada digitalmente con éxito.`);
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_DECANATO.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_DECANATO[activeIndex] : STEPS_DECANATO[0];
  const prevStep = activeIndex > 0 ? STEPS_DECANATO[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_DECANATO.length - 1 ? STEPS_DECANATO[activeIndex + 1] : null;

  const navigateTo = (stepId: string | null) => {
    if (onSelectStepId) {
      onSelectStepId(stepId);
    }
  };

  const renderBottomNavigationBar = () => (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm mt-5">
      <button
        disabled={!prevStep}
        onClick={() => prevStep && navigateTo(prevStep.id)}
        className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-300"
      >
        <ArrowLeft className="w-4 h-4 text-undc-primary" />
        <span>Anterior: {prevStep ? `${prevStep.codigo} ${prevStep.titulo}` : 'Inicio'}</span>
      </button>

      <button
        onClick={() => navigateTo('resumen')}
        className="w-full sm:w-auto px-4 py-2.5 bg-undc-accent/20 hover:bg-undc-accent/30 text-slate-950 border border-undc-accent/50 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition-all shadow-xs"
      >
        <LayoutDashboard className="w-4 h-4 text-slate-950" />
        <span>Ver Todos los Módulos</span>
      </button>

      <button
        disabled={!nextStep}
        onClick={() => nextStep && navigateTo(nextStep.id)}
        className="w-full sm:w-auto px-4 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm"
      >
        <span>Siguiente: {nextStep ? `${nextStep.codigo} ${nextStep.titulo}` : 'Fin'}</span>
        <ArrowRight className="w-4 h-4 text-undc-accent" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 pt-1">
      {/* Banner Principal Decanato */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <Scroll className="w-3.5 h-3.5" />
                Flujo de Trabajo: Decanato de Facultad (5 Resoluciones Decanales)
              </span>
              <span className="text-xs text-blue-200">
                Máxima Autoridad de Gobierno de Facultad
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Oficialización de Asesores, Jurados, Aprobación de Proyectos, Autorización de Sustentación y Ferias FINFO
            </p>
          </div>

          <button
            onClick={onOpenSTDBandeja}
            className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Inbox className="w-4 h-4 text-undc-accent" />
            <span>Bandeja STD</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Header contextual si hay paso activo */}
      {!isResumen && (
        <div className="flex items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => navigateTo('resumen')}
              className="text-slate-500 hover:text-undc-primary font-bold flex items-center gap-1 flex-shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ver Todo</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-mono font-black text-undc-primary bg-blue-50 px-2 py-0.5 rounded flex-shrink-0">
              {currentStep.codigo}
            </span>
            <span className="font-bold text-slate-800 truncate">
              {currentStep.titulo}
            </span>
          </div>

          <button
            onClick={() => navigateTo('resumen')}
            className="px-2.5 py-1 text-[11px] font-bold text-undc-primary hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 flex-shrink-0"
          >
            <LayoutDashboard className="w-3 h-3 text-undc-accent" />
            <span>Ver todos los módulos</span>
          </button>
        </div>
      )}

      {/* LÍNEA DE FLUJO DE 5 ACTIVIDADES DEL DECANATO */}
      <div className="space-y-4">
        {/* ========================================================================= */}
        {/* PASO D1: Emitir RD de Designación de Asesor y Coasesor */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d1') && (
          <FlujoActividadCard
            id="paso-d1"
            metadatos={{
              pasoCodigo: 'Paso D1',
              tipo: 'Gestión',
              fase: 'Oficialización Asesor',
              actividad: 'Emitir RD de Designación de Asesor y Coasesor',
              descripcion:
                'A mérito del Informe Técnico emitido por la Unidad de Investigación, Decanato oficializa la designación del docente asesor y coasesor mediante Resolución Decanal.',
              responsable: 'Decanato',
              recursoRegla: 'Resolución Decanal (RD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución: <span className="font-mono text-undc-primary font-bold">RD-N°-0589-2026-UNDC/FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Designa al Dr. Víctor Raúl Sánchez Paredes como Asesor del tesista {selectedExp.tesista_nombre}.
                </p>
              </div>
              <button
                onClick={() => handleEmitirResolucion('DESIGNACION_ASESOR', 'RD-0589-2026-UNDC/FIA')}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-undc-accent" />
                <span>Firmar y Emitir RD Asesor</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO D2: Emitir RD de Designación y Aprobación de Terna de Jurados */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d2') && (
          <FlujoActividadCard
            id="paso-d2"
            metadatos={{
              pasoCodigo: 'Paso D2',
              tipo: 'Gestión',
              fase: 'Oficialización Jurados',
              actividad: 'Emitir RD de Designación y Aprobación de Terna de Jurados',
              descripcion:
                'A mérito de la propuesta de terna remitida por el Comité de Investigación, Decanato expide la RD que nombra formalmente al Presidente, Secretario, Vocal y Accesitario.',
              responsable: 'Decanato',
              recursoRegla: 'Resolución Decanal (RD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución: <span className="font-mono text-undc-primary font-bold">RD-N°-0612-2026-UNDC/FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Nombra al jurado: Dr. Roberto Flores (Pres.), Mg. Ana Solano (Sec.), Dr. Jorge Carrión (Voc.).
                </p>
              </div>
              <button
                onClick={() => handleEmitirResolucion('DESIGNACION_JURADO', 'RD-0612-2026-UNDC/FIA')}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-undc-accent" />
                <span>Firmar y Emitir RD Jurado</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO D3: Emitir RD de Aprobación de Proyecto de Tesis */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d3') && (
          <FlujoActividadCard
            id="paso-d3"
            metadatos={{
              pasoCodigo: 'Paso D3',
              tipo: 'Gestión',
              fase: 'Aprobación de Proyecto',
              actividad: 'Emitir RD de Aprobación de Proyecto de Tesis',
              descripcion:
                'Una vez dictaminado favorablemente por mayoría o unanimidad de los jurados, Decanato emite la RD de Aprobación del Proyecto, habilitando el pase obligatorio a la Etapa 4.',
              responsable: 'Decanato',
              recursoRegla: 'Resolución Decanal (RD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución: <span className="font-mono text-undc-primary font-bold">RD-N°-0678-2026-UNDC/FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Aprueba formalmente el Proyecto e inicia el cómputo de 90, 180 y 270 días de ejecución.
                </p>
              </div>
              <button
                onClick={() => handleEmitirResolucion('APROBACION_PROYECTO', 'RD-0678-2026-UNDC/FIA')}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-undc-accent" />
                <span>Firmar y Emitir RD Proyecto</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO D4: Emitir RD de Autorización y Fijación de Sustentación Pública */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d4') && (
          <FlujoActividadCard
            id="paso-d4"
            metadatos={{
              pasoCodigo: 'Paso D4',
              tipo: 'Gestión',
              fase: 'Programación de Defensa',
              actividad: 'Emitir RD de Autorización y Fijación de Sustentación Pública',
              descripcion:
                'Habiéndose validado la aptitud unánime y el pago de tasas universitarias, Decanato emite la RD autorizando la defensa pública presencial e indicando fecha, hora y auditorio.',
              responsable: 'Decanato',
              recursoRegla: 'Resolución Decanal (RD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución: <span className="font-mono text-undc-primary font-bold">RD-N°-0742-2026-UNDC/FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Fija sustentación: 20 de noviembre de 2026, 10:00 AM • Auditorio Central Casa Blanca UNDC.
                </p>
              </div>
              <button
                onClick={() => handleEmitirResolucion('AUTORIZACION_SUSTENTACION', 'RD-0742-2026-UNDC/FIA')}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-undc-accent" />
                <span>Firmar y Emitir RD Sustentación</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO D5: Emitir RD de Aprobación del Plan Anual de la Feria FINFO */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d5') && (
          <FlujoActividadCard
            id="paso-d5"
            metadatos={{
              pasoCodigo: 'Paso D5',
              tipo: 'Gestión',
              fase: 'Aprobación FINFO 2.1',
              actividad: 'Emitir RD de Aprobación del Plan Anual de la Feria FINFO',
              descripcion:
                'A mérito del expediente remitido por la Unidad de Investigación, Decanato emite la Resolución Decanal aprobando el Plan de Trabajo y Presupuesto de la Feria FINFO 2026.',
              responsable: 'Decanato',
              recursoRegla: 'Resolución Decanal (RD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución: <span className="font-mono text-undc-primary font-bold">RD-N°-015-2026-UNDC-FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Aprueba el Plan de Trabajo FINFO 2026 con un presupuesto asignado de S/ 45,000.
                </p>
              </div>
              <button
                onClick={() => handleEmitirResolucion('FINFO', 'RD-015-2026-UNDC-FIA')}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Firmar y Emitir RD FINFO</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {!isResumen && renderBottomNavigationBar()}
      </div>
    </div>
  );
};
