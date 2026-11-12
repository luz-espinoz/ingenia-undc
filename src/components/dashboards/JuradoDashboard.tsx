import React, { useState } from 'react';
import {
  Scale,
  CheckCircle,
  FileCheck,
  Award,
  Calendar,
  Clock,
  Send,
  AlertCircle,
  Inbox,
  FileText,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, JuradosAsignados, SustentacionesYCierre } from '../../types';
import { dbService } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';

interface JuradoDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

const STEPS_JURADO = [
  { id: 'paso-j1', codigo: 'J1', titulo: 'Emitir Dictamen de Proyecto de Tesis' },
  { id: 'paso-j2', codigo: 'J2', titulo: 'Dictaminar Aptitud y Fijar Fecha de Defensa Pública' },
  { id: 'paso-j3', codigo: 'J3', titulo: 'Calificar Defensa Pública y Redactar Acta' },
  { id: 'paso-j4', codigo: 'J4', titulo: 'Firmar Hoja de Conformidad Final' }
];

export const JuradoDashboard: React.FC<JuradoDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const expedientes = dbService.getExpedientes();
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(expedientes[0]);
  const jurado = dbService.getJuradoByExpedienteId(selectedExp.id);
  const sustentacion = dbService.getSustentacionByExpediente(selectedExp.id);

  // States
  const [dictamen, setDictamen] = useState<'APROBADO' | 'OBSERVADO' | 'DESAPROBADO'>('APROBADO');
  const [observacion, setObservacion] = useState('Proyecto metodológicamente consistente y viable.');
  const [sentidoAptitud, setSentidoAptitud] = useState<'APTO' | 'OBSERVADO'>('APTO');
  const [obsAptitud, setObsAptitud] = useState('Se requiere reajustar las conclusiones del capítulo IV y contrastar con la literatura internacional.');
  const [fechaDefensa, setFechaDefensa] = useState('2026-11-20 10:00 AM');
  const [lugarDefensa, setLugarDefensa] = useState('Auditorio Central Sede Casa Blanca - UNDC');
  const [notaActa, setNotaActa] = useState('18.0');
  const [hojaFirmada, setHojaFirmada] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleEmitirDictamenProyecto = (e: React.FormEvent) => {
    e.preventDefault();
    if (jurado) {
      const updated: JuradosAsignados = {
        ...jurado,
        dictamen_presidente: dictamen,
        observaciones: [observacion]
      };
      dbService.updateJurado(updated);

      dbService.agregarNotificacion({
        expediente_id: selectedExp.id,
        codigo_std: selectedExp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: currentUser.nombre,
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'DICTAMEN',
        canal: 'Ambos',
        asunto: `Dictamen de Proyecto de Tesis: ${dictamen}`,
        mensaje: `El Jurado ${currentUser.nombre} ha emitido el dictamen "${dictamen}" para el proyecto de ${selectedExp.tesista_nombre}. Registrado en la Plataforma Institucional.`,
        leido: false,
        prioridad: dictamen === 'DESAPROBADO' ? 'ALTA' : 'NORMAL'
      });

      showFeedback(`Dictamen de Proyecto (${dictamen}) registrado en la Plataforma Institucional.`);
    }
  };

  const handleDeclararAptoYSustentacion = () => {
    const aptitudResult = sentidoAptitud === 'APTO' ? 'APTO' : 'NO_APTO';
    const obsList = sentidoAptitud === 'OBSERVADO' ? [obsAptitud] : [];

    const updatedSust: SustentacionesYCierre = {
      ...(sustentacion || {}),
      expediente_id: selectedExp.id,
      aptitud_jurado: aptitudResult,
      observaciones_aptitud: obsList,
      fecha_hora_defensa: fechaDefensa,
      lugar_defensa: lugarDefensa,
      pago_tasas_validado: sustentacion?.pago_tasas_validado ?? true,
      nota_acta: parseFloat(notaActa) || 18.0,
      calificacion_cualitativa: parseFloat(notaActa) >= 18 ? 'APROBADO_CON_EXCELENCIA' : 'APROBADO_POR_UNANIMIDAD',
      hoja_conformidad_firmada: hojaFirmada
    };

    dbService.updateSustentacion(updatedSust);

    if (aptitudResult === 'NO_APTO') {
      dbService.agregarNotificacion({
        expediente_id: selectedExp.id,
        codigo_std: selectedExp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: currentUser.nombre,
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: 'OBSERVACIONES AL INFORME FINAL (BUCLE 3)',
        mensaje: `El jurado evaluador ha observado el informe final del tesista ${selectedExp.tesista_nombre}. Trasladado para subsanación con el Asesor.`,
        leido: false,
        prioridad: 'ALTA'
      });
      showFeedback('Informe Final observado y pliego remitido a la Unidad de Investigación.');
    } else {
      dbService.agregarNotificacion({
        expediente_id: selectedExp.id,
        codigo_std: selectedExp.codigo_std,
        origen_rol: 'Jurado Evaluador',
        origen_nombre: currentUser.nombre,
        destino_rol: 'Decanato',
        tipo_documento: 'OFICIO',
        canal: 'Ambos',
        asunto: 'DECLARACIÓN DE APTO: Solicitud de RD de Sustentación',
        mensaje: `El tesista ${selectedExp.tesista_nombre} fue declarado APTO. Se propone fecha ${fechaDefensa} en ${lugarDefensa}.`,
        leido: false,
        prioridad: 'ALTA'
      });
      showFeedback('Declaración de APTO oficializada y propuesta remitida a Decanato.');
    }
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_JURADO.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_JURADO[activeIndex] : STEPS_JURADO[0];
  const prevStep = activeIndex > 0 ? STEPS_JURADO[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_JURADO.length - 1 ? STEPS_JURADO[activeIndex + 1] : null;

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
      {/* Banner Principal Jurado */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <Scale className="w-3.5 h-3.5" />
                Flujo de Trabajo: Jurado Evaluador (4 Actividades Secuenciales)
              </span>
              <span className="text-xs text-blue-200">
                Presidente, Secretario y Vocal de Jurado
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Dictamen de Proyecto, Declaración de Aptitud, Calificación de Defensa Pública y Acta Oficial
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

      {/* LÍNEA DE FLUJO DE 4 ACTIVIDADES DEL JURADO */}
      <div className="space-y-4">
        {/* ========================================================================= */}
        {/* PASO J1: Emitir Dictamen de Proyecto de Tesis */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-j1') && (
          <FlujoActividadCard
            id="paso-j1"
            metadatos={{
              pasoCodigo: 'Paso J1',
              tipo: 'Gestión',
              fase: 'Evaluación de Proyecto',
              actividad: 'Emitir Dictamen de Proyecto de Tesis',
              descripcion:
                'Los 3 miembros del jurado evalúan la metodología, consistencia científica y viabilidad técnica. Emiten el Formato de Dictamen favorable u observaciones.',
              responsable: 'Jurado Evaluador',
              recursoRegla: 'Formato de Dictamen Individual / Plataforma Institucional',
              estado: 'COMPLETADO'
            }}
          >
            <form onSubmit={handleEmitirDictamenProyecto} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sentido del Dictamen:</label>
                  <select
                    value={dictamen}
                    onChange={e => setDictamen(e.target.value as any)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-undc-primary"
                  >
                    <option value="APROBADO">Aprobado Unánime (Favorable)</option>
                    <option value="OBSERVADO">Observado (Con Pliego de Observaciones subsanables)</option>
                    <option value="DESAPROBADO">Rechazado Definitivo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fundamentación / Observación:</label>
                  <input
                    type="text"
                    value={observacion}
                    onChange={e => setObservacion(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5 text-undc-accent" />
                  <span>Firmar y Emitir Dictamen de Proyecto</span>
                </button>
              </div>
            </form>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO J2: Dictaminar Aptitud y Fijar Fecha de Defensa Pública */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-j2') && (
          <FlujoActividadCard
            id="paso-j2"
            metadatos={{
              pasoCodigo: 'Paso J2',
              tipo: 'Gestión',
              fase: 'Evaluación de Informe Final',
              actividad: 'Dictaminar Aptitud y Fijar Fecha de Defensa Pública',
              descripcion:
                'Revisión final de la tesis culminada. Al dictaminar unánimemente la Declaración de Apto, los jurados proponen día, hora y auditorio para la sustentación.',
              responsable: 'Jurado Evaluador',
              recursoRegla: 'Plataforma Institucional / Declaración de Apto',
              estado: sentidoAptitud === 'OBSERVADO' ? 'OBSERVADO' : 'COMPLETADO'
            }}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dictamen de Aptitud:</label>
                  <select
                    value={sentidoAptitud}
                    onChange={e => setSentidoAptitud(e.target.value as any)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-undc-primary"
                  >
                    <option value="APTO">Apto (Expedito para Defensa Pública)</option>
                    <option value="OBSERVADO">No Apto / Observado (Requiere Subsanación)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha y Hora Propuesta:</label>
                  <input
                    type="text"
                    disabled={sentidoAptitud === 'OBSERVADO'}
                    value={fechaDefensa}
                    onChange={e => setFechaDefensa(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lugar / Modalidad:</label>
                  <input
                    type="text"
                    disabled={sentidoAptitud === 'OBSERVADO'}
                    value={lugarDefensa}
                    onChange={e => setLugarDefensa(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              {sentidoAptitud === 'OBSERVADO' && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl space-y-1.5">
                  <label className="block text-xs font-bold text-amber-900">
                    Pliego de Observaciones al Informe Final:
                  </label>
                  <textarea
                    rows={2}
                    value={obsAptitud}
                    onChange={e => setObsAptitud(e.target.value)}
                    className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs text-slate-800"
                    placeholder="Detalle los puntos metodológicos o bibliográficos que el tesista debe subsanar..."
                  />
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={handleDeclararAptoYSustentacion}
                  className={`px-4 py-2 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all ${
                    sentidoAptitud === 'OBSERVADO'
                      ? 'bg-rose-700 hover:bg-rose-800'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>
                    {sentidoAptitud === 'OBSERVADO'
                      ? 'Emitir Observaciones y Trasladar a Unidad'
                      : 'Declarar APTO y Solicitar RD de Sustentación'}
                  </span>
                </button>
              </div>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO J3: Calificar Defensa Pública, Asignar Nota y Redactar Acta */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-j3') && (
          <FlujoActividadCard
            id="paso-j3"
            metadatos={{
              pasoCodigo: 'Paso J3',
              tipo: 'Gestión',
              fase: 'Sustentación Pública',
              actividad: 'Calificar Defensa Pública, Asignar Nota y Redactar Acta',
              descripcion:
                'Evaluación protocolar de la exposición y absolución de preguntas. Calificación en escala vigesimal (0-20), mención y firma del Acta de Sustentación Oficial.',
              responsable: 'Jurado Evaluador',
              recursoRegla: 'Acta de Sustentación Oficial',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Nota Asignada en Acta: <span className="font-black text-undc-primary text-sm">{sustentacion?.nota_acta ?? 18.0} / 20</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mención: <strong className="text-emerald-700 uppercase">Aprobado con Excelencia (Unánime)</strong> • Firmada por Pres., Sec. y Voc.
                </p>
              </div>
              <button
                onClick={() => alert(`Acta Oficial N° 018-2026-UNDC registrada con nota ${sustentacion?.nota_acta ?? 18.0}`)}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Award className="w-3.5 h-3.5 text-undc-accent" />
                <span>Ver Acta Oficial Firmada</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO J4: Firmar Levantamiento de Observaciones y Hoja de Conformidad */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-j4') && (
          <FlujoActividadCard
            id="paso-j4"
            metadatos={{
              pasoCodigo: 'Paso J4',
              tipo: 'Gestión',
              fase: 'Visto Bueno Final',
              actividad: 'Firmar Levantamiento de Observaciones y Hoja de Conformidad',
              descripcion:
                'Verificación de las subsanaciones metodológicas y de formato requeridas en la defensa. Firma de la Hoja de Conformidad para habilitar el depósito en el Repositorio Digital.',
              responsable: 'Jurado Evaluador',
              recursoRegla: 'Hoja de Conformidad Firmada por Jurados',
              estado: hojaFirmada ? 'COMPLETADO' : 'EN_CURSO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Estado de la Hoja de Conformidad: <span className="text-emerald-700 font-black">FIRMADA (3/3 Jurados)</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Habilita a la Biblioteca Central para la publicación en ALICIA/RENATI y entrega de título.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Hoja de Conformidad Oficializada
              </span>
            </div>
          </FlujoActividadCard>
        )}

        {!isResumen && renderBottomNavigationBar()}
      </div>
    </div>
  );
};
