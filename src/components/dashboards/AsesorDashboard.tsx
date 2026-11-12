import React, { useState } from 'react';
import {
  UserCheck,
  CheckCircle,
  FileCheck2,
  Clock,
  Send,
  AlertCircle,
  Upload,
  Eye,
  Inbox,
  Award,
  BookOpen,
  FileText,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, InformeParcial } from '../../types';
import { dbService } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { IndicadorPlazosTrimestrales } from '../common/IndicadorPlazosTrimestrales';

interface AsesorDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

const STEPS_ASESOR = [
  { id: 'paso-a1', codigo: 'A1', titulo: 'Revisión y Firma Formato A1' },
  { id: 'paso-a2', codigo: 'A2', titulo: 'Visto Bueno a Proyecto' },
  { id: 'paso-a3', codigo: 'A3', titulo: 'Conformidad Informes 90 días' },
  { id: 'paso-a4', codigo: 'A4', titulo: 'V°B° Final a Informe de Tesis' }
];

export const AsesorDashboard: React.FC<AsesorDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const expedientes = dbService.getExpedientes();
  const targetExp = expedientes.find(e => e.asesor_id === currentUser.id) || expedientes[0];
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(targetExp);
  const [informes, setInformes] = useState<InformeParcial[]>(
    dbService.getInformesByExpediente(selectedExp.id)
  );

  // States for 4 activities
  const [vbProyectoOtorgado, setVbProyectoOtorgado] = useState(true);
  const [vbInformeFinalOtorgado, setVbInformeFinalOtorgado] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleAprobarInforme = (informe: InformeParcial) => {
    const updated: InformeParcial = {
      ...informe,
      conformidad_asesor: 'APROBADO',
      fecha_aprobacion: new Date().toISOString().substring(0, 10),
      comentarios_asesor: 'Conformidad favorable. El tesista cumple rigurosamente con los avances comprometidos.',
      avance_porcentaje: Math.max(informe.avance_porcentaje, informe.numero_informe * 33)
    };
    dbService.updateInformeParcial(updated);
    setInformes(dbService.getInformesByExpediente(selectedExp.id));

    dbService.agregarNotificacion({
      expediente_id: selectedExp.id,
      codigo_std: selectedExp.codigo_std,
      origen_rol: 'Asesor / Coasesor',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'DICTAMEN',
      canal: 'Ambos',
      asunto: `V°B° Aprobatorio de Informe Parcial ${informe.numero_informe} (${informe.plazo_dias} días)`,
      mensaje: `El Asesor ${currentUser.nombre} ha otorgado la conformidad favorable del Informe Parcial ${informe.numero_informe} para el tesista ${selectedExp.tesista_nombre}. Registrado en la Plataforma Institucional.`,
      leido: false,
      prioridad: 'NORMAL'
    });

    showFeedback(`Informe Parcial ${informe.numero_informe} (${informe.plazo_dias} días) aprobado con éxito.`);
  };

  const handleObservarInforme = (informe: InformeParcial) => {
    const updated: InformeParcial = {
      ...informe,
      conformidad_asesor: 'OBSERVADO',
      comentarios_asesor: 'Se requiere adjuntar los instrumentos de recolección de datos y la validación por juicio de expertos.'
    };
    dbService.updateInformeParcial(updated);
    setInformes(dbService.getInformesByExpediente(selectedExp.id));
    showFeedback(`Informe Parcial ${informe.numero_informe} marcado con observaciones para subsanación.`);
  };

  const handleOtorgarVbProyecto = () => {
    setVbProyectoOtorgado(true);
    showFeedback('Firma y Visto Bueno al Proyecto de Tesis otorgado en la Plataforma Institucional.');
  };

  const handleOtorgarVbInformeFinal = () => {
    setVbInformeFinalOtorgado(true);
    showFeedback('Firma y Visto Bueno al Informe Final de Tesis otorgado en la Plataforma Institucional.');
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_ASESOR.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_ASESOR[activeIndex] : STEPS_ASESOR[0];
  const prevStep = activeIndex > 0 ? STEPS_ASESOR[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_ASESOR.length - 1 ? STEPS_ASESOR[activeIndex + 1] : null;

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
      {/* Banner Principal Asesor */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <UserCheck className="w-3.5 h-3.5" />
                Flujo de Trabajo: Asesor / Coasesor (4 Actividades Secuenciales)
              </span>
              <span className="text-xs text-blue-200">
                Docente Renacyt UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Supervisión Científica, Firma de V°B° de Proyecto, Calificación de Informes de 90 días e Informe Final
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Inbox className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD</span>
            </button>
          </div>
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

      {/* LÍNEA DE FLUJO DE ACTIVIDADES DEL ASESOR */}
      <div className="space-y-4">
        {/* ========================================================================= */}
        {/* PASO A1: Revisión y Firma de Propuesta / Formato A1 */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-a1') && (
          <FlujoActividadCard
            id="paso-a1"
            metadatos={{
              pasoCodigo: 'Paso A1',
              tipo: 'Gestión',
              fase: 'Evaluación Inicial',
              actividad: 'Revisión y Firma de Propuesta / Formato A1',
              descripcion:
                'Revisión de la formulación del problema, justificación y objetivos preliminares del tesista. Firma del Formato A1 de solicitud de designación formal.',
              responsable: 'Asesor / Coasesor',
              recursoRegla: 'Formato A1 Institucional',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Tesista Asignado: <span className="text-undc-primary font-black">{selectedExp.tesista_nombre}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tema propuesto: {selectedExp.titulo}
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Formato A1 Aceptado y Firmado
              </span>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO A2: Otorgar Visto Bueno y Firma al Proyecto de Tesis */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-a2') && (
          <FlujoActividadCard
            id="paso-a2"
            metadatos={{
              pasoCodigo: 'Paso A2',
              tipo: 'Gestión',
              fase: 'Visto Bueno Proyecto',
              actividad: 'Otorgar Visto Bueno y Firma al Proyecto de Tesis',
              descripcion:
                'Verificación de rigor metodológico, hipótesis y plan de trabajo. Otorgamiento del V°B° en la Plataforma Institucional para habilitar la solicitud de jurados.',
              responsable: 'Asesor / Coasesor',
              recursoRegla: 'Plataforma Institucional / V°B° Asesor',
              estado: vbProyectoOtorgado ? 'COMPLETADO' : 'EN_CURSO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Proyecto de Tesis Registrado en la Plataforma Institucional
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                  <CheckCircle className="w-3.5 h-3.5" />
                  V°B° y Firma Digital del Asesor Otorgada • Habilitado para pase a Etapa 3
                </p>
              </div>
              <button
                onClick={handleOtorgarVbProyecto}
                className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-undc-accent" />
                <span>{vbProyectoOtorgado ? 'V°B° Otorgado' : 'Otorgar V°B° Proyecto'}</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO A3: Monitoreo y Conformidad de Informes Parciales (90, 180, 270 días) */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-a3') && (
          <FlujoActividadCard
            id="paso-a3"
            metadatos={{
              pasoCodigo: 'Paso A3',
              tipo: 'Gestión',
              fase: 'Monitoreo de Avances',
              actividad: 'Monitoreo y Conformidad de Informes Parciales (90, 180, 270 días)',
              descripcion:
                'Calificación periódica cada 90 días del avance de ejecución de tesis. El asesor debe emitir conformidad favorable u observaciones para continuar.',
              responsable: 'Asesor / Coasesor',
              recursoRegla: 'Plataforma Institucional / Informes Parciales',
              estado: 'COMPLETADO'
            }}
          >
            <div className="space-y-4">
              {/* Indicador Visual de Plazo Reglamentario (90 Días / 3 Meses por Informe) */}
              <IndicadorPlazosTrimestrales
                inf1Aprobado={informes[0]?.conformidad_asesor === 'APROBADO'}
                inf2Aprobado={informes[1]?.conformidad_asesor === 'APROBADO'}
                inf3Aprobado={informes[2]?.conformidad_asesor === 'APROBADO'}
                diasTranscurridos={138}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {informes.map(inf => (
                <div
                  key={inf.id}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black uppercase text-slate-400">
                        Informe {inf.numero_informe}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-600 bg-white px-1.5 py-0.2 rounded border">
                        {inf.plazo_dias} Días
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      Avance de Ejecución {inf.avance_porcentaje}%
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Estado: <strong className={inf.conformidad_asesor === 'APROBADO' ? 'text-emerald-700' : 'text-amber-700'}>
                        {inf.conformidad_asesor}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-200">
                    <button
                      onClick={() => handleAprobarInforme(inf)}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <CheckCircle className="w-3 h-3" />
                      <span>Aprobar</span>
                    </button>
                    <button
                      onClick={() => handleObservarInforme(inf)}
                      className="px-2 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-bold rounded-lg transition-colors"
                    >
                      Observar
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO A4: Otorgar Visto Bueno y Firma al Informe Final de Tesis */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-a4') && (
          <FlujoActividadCard
            id="paso-a4"
            metadatos={{
              pasoCodigo: 'Paso A4',
              tipo: 'Gestión',
              fase: 'Revisión Final',
              actividad: 'Otorgar Visto Bueno y Firma al Informe Final de Tesis',
              descripcion:
                'Una vez culminados y aprobados los 3 informes parciales, el asesor otorga la firma y V°B° final certificando que la tesis está lista para el dictamen del jurado evaluador.',
              responsable: 'Asesor / Coasesor',
              recursoRegla: 'Plataforma Institucional / Informe Final',
              estado: vbInformeFinalOtorgado ? 'COMPLETADO' : 'EN_CURSO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Informe Final Completo: <span className="font-mono text-undc-primary font-bold">Tesis_Final_Completa_UNDC.pdf</span>
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                  <CheckCircle className="w-3.5 h-3.5" />
                  V°B° Final Otorgado • Tesis remitida a los 3 jurados para Declaración de Aptitud
                </p>
              </div>
              <button
                onClick={handleOtorgarVbInformeFinal}
                className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Award className="w-3.5 h-3.5 text-undc-accent" />
                <span>{vbInformeFinalOtorgado ? 'V°B° Final Registrado' : 'Firmar V°B° Final'}</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {!isResumen && renderBottomNavigationBar()}
      </div>
    </div>
  );
};
