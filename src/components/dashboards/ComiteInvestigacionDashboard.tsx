import React, { useState } from 'react';
import {
  FileCheck2,
  CheckCircle,
  Users,
  Send,
  BookOpen,
  Inbox,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, JuradosAsignados } from '../../types';
import { dbService } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';

interface ComiteInvestigacionDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

const STEPS_COMITE = [
  { id: 'paso-c1', codigo: 'C1', titulo: 'Evaluar Pertinencia Temática y Línea de Investigación' },
  { id: 'paso-c2', codigo: 'C2', titulo: 'Proponer Terna de 3 Jurados y remitir a Decanato' }
];

export const ComiteInvestigacionDashboard: React.FC<ComiteInvestigacionDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const expedientes = dbService.getExpedientes();
  const expEtapa2 = expedientes.find(e => e.etapa_actual === 2) || expedientes[2] || expedientes[0];
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(expEtapa2);

  const [lineaPertinente, setLineaPertinente] = useState(true);
  const [presidente, setPresidente] = useState('Dr. Roberto Carlos Flores Díaz');
  const [secretario, setSecretario] = useState('Mg. Ana Belén Solano Vera');
  const [vocal, setVocal] = useState('Dr. Jorge Luis Carrión Prado');
  const [accesitario, setAccesitario] = useState('Dr. Renzo David Candela Arias');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleProponerTerna = (e: React.FormEvent) => {
    e.preventDefault();

    const juradoData: JuradosAsignados = {
      expediente_id: selectedExp.id,
      presidente_id: 'user-jurado-pres',
      presidente_nombre: presidente,
      secretario_id: 'user-jurado-sec',
      secretario_nombre: secretario,
      vocal_id: 'user-jurado-voc',
      vocal_nombre: vocal,
      resolucion_jurado: 'PENDIENTE_RD_DECANATO',
      dictamen_presidente: 'PENDIENTE',
      dictamen_secretario: 'PENDIENTE',
      dictamen_vocal: 'PENDIENTE',
      fecha_asignacion: new Date().toISOString().substring(0, 10),
      observaciones: [
        `Terna oficial propuesta por el Comité de Investigación FIA. Presidente: ${presidente}, Secretario: ${secretario}, Vocal: ${vocal}, Accesitario: ${accesitario}.`
      ]
    };

    dbService.updateJurado(juradoData);

    dbService.agregarNotificacion({
      expediente_id: selectedExp.id,
      codigo_std: selectedExp.codigo_std,
      origen_rol: 'Comité de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Propuesta de Terna de 3 Jurados y Accesitario para Tesis ${selectedExp.codigo_std}`,
      mensaje: `El Comité de Investigación propone la terna de docentes evaluadores: Pres: ${presidente}, Sec: ${secretario}, Voc: ${vocal}, Acc: ${accesitario}. Se remite a Decanato para emisión de Resolución Decanal.`,
      leido: false,
      prioridad: 'ALTA'
    });

    showFeedback('Propuesta de Terna remitida oficialmente al Decanato mediante STD.');
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_COMITE.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_COMITE[activeIndex] : STEPS_COMITE[0];
  const prevStep = activeIndex > 0 ? STEPS_COMITE[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_COMITE.length - 1 ? STEPS_COMITE[activeIndex + 1] : null;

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
      {/* Banner Principal Comité */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <FileCheck2 className="w-3.5 h-3.5" />
                Flujo de Trabajo: Comité de Investigación (2 Actividades Secuenciales)
              </span>
              <span className="text-xs text-blue-200">
                Facultad de Ingeniería UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Evaluación de Pertinencia Temática y Conformación de Terna de Jurados Evaluadores (Pres., Sec., Voc., Acc.)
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

      {/* LÍNEA DE FLUJO DE 2 ACTIVIDADES DEL COMITÉ */}
      <div className="space-y-4">
        {/* ========================================================================= */}
        {/* PASO C1: Evaluar Pertinencia Temática y Línea de Investigación */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-c1') && (
          <FlujoActividadCard
            id="paso-c1"
            metadatos={{
              pasoCodigo: 'Paso C1',
              tipo: 'Gestión',
              fase: 'Evaluación Temática',
              actividad: 'Evaluar Pertinencia Temática y Línea de Investigación',
              descripcion:
                'Verifica que el proyecto de tesis se enmarque dentro de las líneas de investigación aprobadas por la Universidad Nacional de Cañete y cuente con el reporte de originalidad institucional.',
              responsable: 'Comité de Investigación',
              recursoRegla: 'Plataforma Institucional / Líneas de Investigación FIA',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Línea Temática Asignada: <span className="text-undc-primary font-black">Inteligencia Artificial y Agricultura de Precisión en la Costa Sur</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tesista: {selectedExp.tesista_nombre} • Similitud de Originalidad: <strong className="text-emerald-700">4.2% (Original Aprobado)</strong>
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Pertinencia Temática Conforme
              </span>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO C2: Proponer Terna de 3 Jurados y remitir a Decanato */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-c2') && (
          <FlujoActividadCard
            id="paso-c2"
            metadatos={{
              pasoCodigo: 'Paso C2',
              tipo: 'Gestión',
              fase: 'Selección de Jurados',
              actividad: 'Proponer Terna de 3 Jurados Evaluadores y remitir a Decanato',
              descripcion:
                'Designación de los 3 docentes ordinarios especialistas (Presidente, Secretario, Vocal y 1 docente accesitario) y remisión formal a Decanato mediante STD para la emisión de la Resolución Decanal.',
              responsable: 'Comité de Investigación',
              recursoRegla: 'Sistema de Trámite Documentario (STD)',
              estado: 'COMPLETADO'
            }}
          >
            <form onSubmit={handleProponerTerna} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">1. Presidente de Jurado:</label>
                  <input
                    type="text"
                    required
                    value={presidente}
                    onChange={e => setPresidente(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">2. Secretario de Jurado:</label>
                  <input
                    type="text"
                    required
                    value={secretario}
                    onChange={e => setSecretario(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">3. Vocal de Jurado:</label>
                  <input
                    type="text"
                    required
                    value={vocal}
                    onChange={e => setVocal(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">4. Miembro Accesitario:</label>
                  <input
                    type="text"
                    required
                    value={accesitario}
                    onChange={e => setAccesitario(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-600"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all"
                >
                  <Send className="w-4 h-4 text-undc-accent" />
                  <span>Oficializar Terna y Remitir a Decanato vía STD</span>
                </button>
              </div>
            </form>
          </FlujoActividadCard>
        )}

        {!isResumen && renderBottomNavigationBar()}
      </div>
    </div>
  );
};
