import React, { useState, useEffect } from 'react';
import {
  Building2,
  FileText,
  Award,
  Sparkles,
  Send,
  CheckCircle,
  FileCheck,
  Search,
  UserPlus,
  Mail,
  Eye,
  Inbox,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, FeriaFinfoLogistica } from '../../types';
import { dbService } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { AprobacionUsuarioGedipiModal } from '../etapa1/AprobacionUsuarioGedipiModal';
import { IndicadorPlazosTrimestrales } from '../common/IndicadorPlazosTrimestrales';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { AdminBandejaPendientes } from './AdminBandejaPendientes';
import {
  DashboardKpiGrid,
  BottleneckBarChartSVG,
  OriginalityGaugeSVG
} from '../common/AnalyticsCharts';
import { emitAppToast } from '../common/ToastContainer';

const STEPS_UI = [
  { id: 'actividad-ui-1', codigo: 'UI-1', titulo: 'Informe Técnico de Asesor' },
  { id: 'actividad-ui-2', codigo: 'UI-2', titulo: 'Notificar Resolución de Asesor' },
  { id: 'actividad-ui-3', codigo: 'UI-3', titulo: 'Derivar al Comité de Investigación' },
  { id: 'actividad-ui-4', codigo: 'UI-4', titulo: 'Recepción de Resolución de Jurados' },
  { id: 'actividad-ui-5', codigo: 'UI-5', titulo: 'Enviar Proyecto a Jurados' },
  { id: 'actividad-ui-6', codigo: 'UI-6', titulo: 'Monitoreo Informes 90 días' },
  { id: 'actividad-ui-7', codigo: 'UI-7', titulo: 'Derivar Sustentación a Decanato' },
  { id: 'actividad-ui-8', codigo: 'UI-8', titulo: 'Registro y Custodia de Acta' },
  { id: 'actividad-ui-9', codigo: 'UI-9', titulo: 'Hoja de Levantamiento de Observaciones' },
  { id: 'actividad-ui-10', codigo: 'UI-10', titulo: 'Constancia de Entrega Final' }
];

interface UnidadInvestigacionDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenFinfo: (subseccion: 'ceplan' | 'siaf') => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const UnidadInvestigacionDashboard: React.FC<UnidadInvestigacionDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenFinfo,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const [activeTab, setActiveTab] = useState<'titulacion' | 'finfo'>('titulacion');
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [ferias, setFerias] = useState<FeriaFinfoLogistica[]>(() => dbService.getFeriasFinfo());
  const [selectedExpId, setSelectedExpId] = useState(expedientes[0]?.id || '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [aprobacionModalOpen, setAprobacionModalOpen] = useState(false);
  const [radarTitulo, setRadarTitulo] = useState('');
  const [radarLinea, setRadarLinea] = useState('Inteligencia Artificial y Agricultura de Precisión en la Costa Sur');
  const [radarEscuela, setRadarEscuela] = useState('Ingeniería de Sistemas');
  const [radarDesc, setRadarDesc] = useState('');
  const [, setDbVersion] = useState(0);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
      setFerias(dbService.getFeriasFinfo());
      setDbVersion(v => v + 1);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (activeStepId && activeStepId.startsWith('actividad-ui-')) {
      setActiveTab('titulacion');
    }
  }, [activeStepId]);

  const selectedExp = expedientes.find(e => e.id === selectedExpId) || expedientes[0];
  const solicitudesPendientes = dbService.getSolicitudesUsuario().filter(s => s.estado === 'PENDIENTE').length;
  const feriaActual = ferias[0] || dbService.getFerias()[0];
  const sustentaciones = dbService.getSustentaciones();
  const sust = sustentaciones.find(s => s.expediente_id === selectedExp?.id);
  const informesExp = selectedExp ? dbService.getInformesByExpediente(selectedExp.id) : [];
  const informesAprobadosCount = informesExp.filter(i => i.conformidad_asesor === 'APROBADO').length;
  const informeFinalObservado = sust?.aptitud_jurado === 'NO_APTO' || (sust?.observaciones_aptitud && sust.observaciones_aptitud.length > 0);

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeStepIndex = STEPS_UI.findIndex(s => s.id === activeStepId);
  const currentStep = activeStepIndex >= 0 ? STEPS_UI[activeStepIndex] : STEPS_UI[0];
  const prevStep = activeStepIndex > 0 ? STEPS_UI[activeStepIndex - 1] : null;
  const nextStep = activeStepIndex >= 0 && activeStepIndex < STEPS_UI.length - 1 ? STEPS_UI[activeStepIndex + 1] : null;

  const navigateStep = (stepId: string | null) => {
    onSelectStepId?.(stepId);
  };

  const showFeedback = (msg: string, variant: 'success' | 'warning' = 'success') => {
    setFeedback(msg);
    emitAppToast({ title: variant === 'success' ? 'Operación Registrada' : 'Validación Normativa', message: msg, variant });
    setTimeout(() => setFeedback(null), 4000);
  };

  // UI-1: Emitir Informe Técnico
  const handleEmitirInformeTecnico = () => {
    const num = Math.floor(100 + Math.random() * 899);
    try {
      dbService.emitirInformeTecnico(selectedExp.id, {
        numero_informe: `INF-TEC-UI-${num}-2026`,
        fecha_emision: new Date().toISOString().substring(0, 10),
        expediente_id: selectedExp.id,
        pronunciamiento: 'PROCEDENTE',
        analisis_viabilidad: 'Tema pertinente con las líneas de investigación UNDC y carga de asesor conforme.',
        verificacion_renacyt: true,
        linea_pertinencia: true,
        resolucion_propuesta: 'Se recomienda emisión de RD de designación de asesor.',
        firma_directora: currentUser.nombre
      });
      showFeedback(`Informe Técnico N° INF-TEC-UI-${num}-2026 emitido y derivado a Decanato vía STD.`);
    } catch (err: any) {
      showFeedback(err.message, 'warning');
    }
  };

  // UI-2: Recibir resolución y notificar (pase Etapa 2)
  const handleNotificarResolucionAsesor = () => {
    try {
      dbService.notificarResolucionYPasarEtapa2(selectedExp.id);
      showFeedback(`Resolución de Asesor notificada. ${selectedExp.codigo_std} habilitado en Etapa 2.`);
    } catch (err: any) {
      showFeedback(err.message, 'warning');
    }
  };

  // UI-3: Derivar al Comité de Investigación
  const handleDerivarAlComite = () => {
    try {
      dbService.derivarComiteInvestigacionSTD(selectedExp.id);
      showFeedback(`Expediente ${selectedExp.codigo_std} derivado al Comité de Investigación.`);
    } catch (err: any) {
      showFeedback(err.message, 'warning');
    }
  };

  // UI-5: Enviar proyecto a jurados y pasar a Etapa 3
  const handleEnviarProyectoAJurados = () => {
    try {
      dbService.recepcionarResolucionJuradoYPasarEtapa3(selectedExp.id);
      showFeedback(`Proyecto remitido a los 3 Jurados Evaluadores. ${selectedExp.codigo_std} avanzó a Etapa 3.`);
    } catch (err: any) {
      showFeedback(err.message, 'warning');
    }
  };

  // UI-7: Derivar a Decanato para fecha
  const handleDerivarSustentacionADecanato = () => {
    dbService.agregarNotificacion({
      expediente_id: selectedExp.id,
      codigo_std: selectedExp.codigo_std,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Decanato',
      tipo_documento: 'OFICIO',
      canal: 'STD',
      asunto: `Solicitud de RD de Autorización y Fecha de Sustentación (${selectedExp.codigo_std})`,
      mensaje: `Habiéndose verificado la aptitud unánime y la validación de recibos de tasas, se traslada a Decanato para expedición de la RD.`,
      leido: false,
      prioridad: 'ALTA'
    });
    showFeedback('Expediente de sustentación derivado formalmente a Decanato.');
  };

  // UI-10: Emitir Constancia de Entrega Final
  const handleEmitirConstanciaFinal = () => {
    const repoData = selectedExp.constancia_repositorio_data;
    if (repoData) {
      try {
        const ceif = `CEIF-2026-${Math.floor(1000 + Math.random() * 8999)}`;
        dbService.emitirConstanciaEntregaFinalYConcluir(selectedExp.id, {
          numero_constancia: ceif,
          fecha_emision: new Date().toISOString().substring(0, 10),
          expediente_id: selectedExp.id,
          codigo_std: selectedExp.codigo_std,
          tesista_nombre: selectedExp.tesista_nombre,
          tesista_codigo: '202010452',
          tesista_dni: '74125896',
          facultad: selectedExp.facultad,
          escuela: selectedExp.escuela_profesional,
          titulo_tesis: selectedExp.titulo,
          asesor_nombre: selectedExp.asesor_nombre,
          numero_constancia_repositorio: repoData.numero_constancia,
          directora_unidad_nombre: currentUser.nombre,
          resolucion_expediente_concluido: selectedExp.resolucion_aprobacion_proyecto || 'RD-CONCLUS-2026',
          qr_validacion: `QR-${ceif}`,
          codigo_barras: ceif
        });
        showFeedback(`Constancia de Entrega Final ${ceif} emitida y expediente concluido.`);
        return;
      } catch (err: any) {
        showFeedback(err.message, 'warning');
        return;
      }
    }
    showFeedback('Constancia CEIF pendiente de publicación previa en Biblioteca Central (Etapa 7).', 'warning');
  };

  return (
    <div className="space-y-6">
      {/* Banner Principal Dirección UI */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                Flujo Propio: Unidad de Investigación (Dirección)
              </span>
              <span className="text-xs text-blue-200">
                Vicerrectorado de Investigación UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Supervisión de Procesos de Titulación y Gestión Integral de Ferias de Investigación (FINFO)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {solicitudesPendientes > 0 ? (
              <button
                type="button"
                onClick={() => setAprobacionModalOpen(true)}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>{solicitudesPendientes} Solicitud(es) de Acceso</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Supervisión Activa</span>
              </span>
            )}
          </div>
        </div>

        {/* Selector de Pestañas de Flujo */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('titulacion');
              if (!isResumen) navigateStep('resumen');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'titulacion'
                ? 'bg-undc-accent text-slate-950 shadow-md ring-2 ring-undc-accent/50'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Pestaña 1: Flujo en Titulación (10 Actividades)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('finfo');
              if (!isResumen) navigateStep('resumen');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'finfo'
                ? 'bg-amber-500 text-white shadow-md ring-2 ring-amber-400'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Pestaña 2: Flujo en Ferias FINFO (5 Actividades)</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PESTAÑA 1: RESUMEN / TITULACIÓN (OCULTA CLUTTER SI HAY PASO ACTIVO O FINFO) */}
      {/* ========================================================================= */}
      {activeTab === 'titulacion' && !isResumen && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigateStep('resumen')}
              className="text-slate-600 dark:text-slate-300 hover:text-undc-primary font-bold flex items-center gap-1 flex-shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ver Todos los Módulos</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-mono font-black text-undc-primary bg-blue-50 px-2 py-0.5 rounded flex-shrink-0">
              {currentStep.codigo}
            </span>
            <span className="font-bold text-slate-800 dark:text-white truncate">{currentStep.titulo}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              disabled={!prevStep}
              onClick={() => prevStep && navigateStep(prevStep.id)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={!nextStep}
              onClick={() => nextStep && navigateStep(nextStep.id)}
              className="px-2.5 py-1 rounded-lg bg-undc-primary text-white font-bold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>Siguiente</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'titulacion' && selectedExp && (
        <TurnoEstadoBanner
          currentUser={currentUser}
          expediente={selectedExp}
          jurado={dbService.getJuradoByExpedienteId(selectedExp.id)}
          informes={informesExp}
          sust={sust}
        />
      )}

      {activeTab === 'titulacion' && isResumen && (
        <>
          <AdminBandejaPendientes currentUser={currentUser} onOpenSTDBandeja={onOpenSTDBandeja} />

          {/* Selector de Expediente Activo */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-undc-primary flex-shrink-0" />
              <span className="font-black text-slate-700 dark:text-slate-200 uppercase">Expediente en Supervisión:</span>
            </div>
            <select
              value={selectedExp?.id || ''}
              onChange={e => setSelectedExpId(e.target.value)}
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-xs flex-1 max-w-xl"
            >
              {expedientes.map(ex => (
                <option key={ex.id} value={ex.id}>
                  {ex.codigo_std} — {ex.tesista_nombre} (Etapa {ex.etapa_actual}/7)
                </option>
              ))}
            </select>
          </div>

          {/* Panel Analítico Ejecutivo de la Unidad de Investigación */}
          <DashboardKpiGrid
            items={[
              {
                label: 'Expedientes Activos',
                value: expedientes.length,
                sublabel: 'Titulación FIA-UNDC',
                tone: 'primary',
                onClick: () => onOpenEtapa(selectedExp?.etapa_actual || 1),
                title: 'Ir a la etapa actual del expediente'
              },
              {
                label: 'Solicitudes GEDIPI',
                value: solicitudesPendientes,
                sublabel: 'Gestionar accesos pendientes',
                tone: solicitudesPendientes > 0 ? 'amber' : 'emerald',
                onClick: () => setAprobacionModalOpen(true),
                title: 'Abrir gestión de solicitudes de usuario'
              },
              {
                label: 'Similitud BOT Activa',
                value: `${selectedExp?.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}%`,
                sublabel: 'Tope reglamentario <= 20%',
                tone: 'emerald'
              },
              {
                label: 'Feria FINFO Vigente',
                value: feriaActual?.estado_pago_siaf || 'DEVENGADO',
                sublabel: `Presupuesto S/ ${(feriaActual?.presupuesto_ceplan_opp?.monto || 45200).toLocaleString()}`,
                tone: 'primary',
                onClick: () => setActiveTab('finfo'),
                title: 'Cambiar a Pestaña 2: Flujo en Ferias FINFO'
              }
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <BottleneckBarChartSVG expedientes={expedientes} />
            </div>
            <OriginalityGaugeSVG
              similitudPorcentaje={selectedExp?.validacion_bot_duplicidad?.similitud_porcentaje ?? 4.2}
              limiteReglamentario={20}
              titulo={`Originalidad: ${selectedExp?.codigo_std || 'Expediente Activo'}`}
              compact
            />
          </div>

          {/* Publicar Problema Prioritario al Radar de Pertinencia UNDC */}
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!radarTitulo.trim()) return;
              const nextNum = String(dbService.getRadarPertinencia().length + 1).padStart(3, '0');
              const nuevo = dbService.publicarRadarPertinencia({
                codigo_publicacion: `RAD-2026-${nextNum}`,
                titulo_problema: radarTitulo.trim(),
                linea_investigacion: radarLinea,
                escuela_profesional: radarEscuela,
                descripcion: radarDesc.trim() || 'Problema prioritario institucional publicado en el Radar UNDC.',
                publicado_por: currentUser.nombre
              });
              setRadarTitulo('');
              setRadarDesc('');
              showFeedback(`Publicado en Portal Público Radar de Pertinencia: ${nuevo.codigo_publicacion}`);
            }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                Publicar Nuevo Problema en Radar de Pertinencia UNDC ({dbService.getRadarPertinencia().length} publicados)
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                value={radarTitulo}
                onChange={e => setRadarTitulo(e.target.value)}
                placeholder="Título del problema prioritario regional..."
                className="md:col-span-2 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <input
                type="text"
                value={radarEscuela}
                onChange={e => setRadarEscuela(e.target.value)}
                placeholder="Escuela Profesional"
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold rounded-xl"
              >
                Publicar en Radar
              </button>
              <input
                type="text"
                value={radarLinea}
                onChange={e => setRadarLinea(e.target.value)}
                placeholder="Línea de investigación"
                className="md:col-span-2 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <input
                type="text"
                value={radarDesc}
                onChange={e => setRadarDesc(e.target.value)}
                placeholder="Descripción corta para tesistas..."
                className="md:col-span-2 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </form>
        </>
      )}

      {/* ========================================================================= */}
      {/* PESTAÑA 1: FLUJO UNIDAD DE INVESTIGACIÓN EN TITULACIÓN (10 ACTIVIDADES)   */}
      {/* ========================================================================= */}
      {activeTab === 'titulacion' && (
        <div className="space-y-4">
          {/* UI-1 */}
          {(isResumen || activeStepId === 'actividad-ui-1') && (
          <FlujoActividadCard
            id="actividad-ui-1"
            metadatos={{
              pasoCodigo: 'Actividad UI-1',
              tipo: 'Gestión',
              fase: 'Evaluación',
              actividad: 'Emitir Informe Técnico de Asesor',
              descripcion:
                'Evalúa la solicitud del tesista y genera el informe técnico recomendando la asignación del asesor hacia Decanato.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Informe Técnico',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Informe Técnico Emitido: <span className="font-mono text-undc-primary font-bold">INF-TEC-042-2026-UI-FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Recomendación: Designar al Dr. Víctor Raúl Sánchez Paredes como Asesor Principal.
                </p>
              </div>
              <button
                onClick={handleEmitirInformeTecnico}
                className="px-3 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-undc-accent" />
                <span>Generar y Derivar a Decanato</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-2 */}
          {(isResumen || activeStepId === 'actividad-ui-2') && (
          <FlujoActividadCard
            id="actividad-ui-2"
            metadatos={{
              pasoCodigo: 'Actividad UI-2',
              tipo: 'Gestión',
              fase: 'Cierre',
              actividad: 'Recibe la resolución (Asesor)',
              descripcion:
                'Recibe la resolución de Decanato (RD Asesor) y notifica al asesor y al tesista formalmente por correo electrónico.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Correo electrónico',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Resolución Decanal Recibida: <span className="font-mono text-slate-700 font-bold">{selectedExp.resolucion_asesor_data?.numero_resolucion || 'RD-0589-2026-UNDC/FIA'}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Estado de notificación: Notificado con copia al correo institucional del asesor y tesista.
                </p>
              </div>
              <button
                onClick={handleNotificarResolucionAsesor}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-undc-primary" />
                <span>Reenviar Notificación</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-3 */}
          {(isResumen || activeStepId === 'actividad-ui-3') && (
          <FlujoActividadCard
            id="actividad-ui-3"
            metadatos={{
              pasoCodigo: 'Actividad UI-3',
              tipo: 'Gestión',
              fase: 'Tramitación',
              actividad: 'Derivar al Comité de Investigación',
              descripcion:
                'Traslada el expediente y proyecto formal al Comité de Investigación para la selección de los docentes evaluadores de la terna.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Sistema de Trámite Documentario (STD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Derivación a Comité FIA: <span className="font-mono text-undc-primary font-bold">OFICIO-089-2026-UI</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Expediente derivado con reporte de originalidad institucional adjunto.
                </p>
              </div>
              <button
                onClick={handleDerivarAlComite}
                className="px-3 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-undc-accent" />
                <span>Derivar al Comité vía STD</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-4 */}
          {(isResumen || activeStepId === 'actividad-ui-4') && (
          <FlujoActividadCard
            id="actividad-ui-4"
            metadatos={{
              pasoCodigo: 'Actividad UI-4',
              tipo: 'Gestión',
              fase: 'Cierre',
              actividad: 'Recibe la resolución (Jurado)',
              descripcion:
                'Recibe de Decanato la resolución de aprobación de los 3 jurados evaluadores designados para el proyecto.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Sistema de Trámite Documentario (STD)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Resolución de Jurado: <span className="font-mono font-bold text-slate-700">RD-0612-2026-UNDC/FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Terna aprobada: Presidente, Secretario, Vocal y Accesitario registrados en la Plataforma Institucional.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ Recibida en Bandeja STD
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-5 */}
          {(isResumen || activeStepId === 'actividad-ui-5') && (
          <FlujoActividadCard
            id="actividad-ui-5"
            metadatos={{
              pasoCodigo: 'Actividad UI-5',
              tipo: 'Gestión',
              fase: 'Notificación',
              actividad: 'Enviar proyecto a jurados',
              descripcion:
                'Con la resolución lista, remite de oficio el proyecto a los jurados para evaluación y dictamen formal en un plazo de 15 días.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Correo Electrónico / Oficio Circular',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Notificación a Jurados: <span className="text-emerald-700 font-bold">3 Notificaciones Enviadas</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Remitido al Dr. Roberto Flores, Mg. Ana Solano y Dr. Jorge Carrión con enlace a la plataforma institucional.
                </p>
              </div>
              <button
                onClick={handleEnviarProyectoAJurados}
                className="px-3 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-undc-accent" />
                <span>Reenviar a Jurados</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-6 */}
          {(isResumen || activeStepId === 'actividad-ui-6') && (
          <FlujoActividadCard
            id="actividad-ui-6"
            metadatos={{
              pasoCodigo: 'Actividad UI-6',
              tipo: 'Gestión',
              fase: 'Seguimiento',
              actividad: 'Monitoreo de Informes Parciales de Avance',
              descripcion:
                'Supervisa en la Plataforma Institucional los informes de avance cada 90 días (90, 180, 270 días) aprobados por el Asesor.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Plataforma Institucional',
              estado: 'COMPLETADO'
            }}
          >
            <div className="space-y-3">
              <IndicadorPlazosTrimestrales
                inf1Aprobado={informesExp.some(i => i.numero_informe === 1 && i.conformidad_asesor === 'APROBADO')}
                inf2Aprobado={informesExp.some(i => i.numero_informe === 2 && i.conformidad_asesor === 'APROBADO')}
                inf3Aprobado={informesExp.some(i => i.numero_informe === 3 && i.conformidad_asesor === 'APROBADO')}
                diasTranscurridos={informesAprobadosCount * 90}
              />

              <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Estado de Informes: <span className="text-emerald-700 font-black">{informesAprobadosCount} de 3 Aprobados con V°B° de Asesor</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Inf. 1 (90d): Conforme • Inf. 2 (180d): Conforme • Inf. 3 (270d): Conforme. Habilita Informe Final.
                </p>
              </div>
              <button
                onClick={() => onOpenEtapa(4)}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-undc-primary text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Inspeccionar Cronograma</span>
              </button>
            </div>
          </div>
        </FlujoActividadCard>
          )}

          {/* UI-7 */}
          {(isResumen || activeStepId === 'actividad-ui-7') && (
          <FlujoActividadCard
            id="actividad-ui-7"
            metadatos={{
              pasoCodigo: 'Actividad UI-7',
              tipo: 'Gestión',
              fase: 'Tramitación',
              actividad: 'Derivar Expediente de Sustentación a Decanato',
              descripcion:
                'Traslada la aptitud unánime emitida por los jurados y la validación de comprobantes de tasas para emisión de RD de fecha de defensa.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Sistema de Trámite Documentario (STD)',
              estado: informeFinalObservado ? 'OBSERVADO' : 'COMPLETADO'
            }}
          >
            <div className="space-y-3">
              {informeFinalObservado && (
                <div className="p-3.5 bg-rose-50 border-2 border-rose-300 rounded-xl text-rose-900 space-y-2">
                  <div className="flex items-center gap-2 font-black text-rose-700 text-xs uppercase">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>INFORME FINAL OBSERVADO POR EL JURADO EVALUADOR</span>
                  </div>
                  <p className="text-xs text-rose-800">
                    Pliego de Observaciones: {sust?.observaciones_aptitud?.join('; ') || 'Se requiere subsanar observaciones previas a la sustentación.'}
                  </p>
                  <button
                    onClick={() => {
                      dbService.agregarNotificacion({
                        expediente_id: selectedExp.id,
                        codigo_std: selectedExp.codigo_std,
                        origen_rol: 'Unidad de Investigación',
                        origen_nombre: currentUser.nombre,
                        destino_rol: 'Tesista',
                        tipo_documento: 'OFICIO',
                        canal: 'Ambos',
                        asunto: `Reenvío de Pliego de Observaciones al Informe Final (${selectedExp.codigo_std})`,
                        mensaje: `Estimado(a) ${selectedExp.tesista_nombre} y asesor ${selectedExp.asesor_nombre}, la Unidad de Investigación traslada las observaciones formuladas por el Jurado Evaluador. Disponen de 15 días hábiles para ingresar la subsanación en la Plataforma Institucional.`,
                        leido: false,
                        prioridad: 'URGENTE'
                      });
                      showFeedback('Pliego de observaciones remitido formalmente al Tesista y Asesor vía Plataforma Institucional.');
                    }}
                    className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 text-undc-accent" />
                    <span>Remitir Pliego a Asesor y Tesista para Subsanación en la Plataforma</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Aptitud y Tasas Consolidadas: <span className={informeFinalObservado ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>{informeFinalObservado ? 'Observado por Jurado' : '100% Conforme'}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {informeFinalObservado
                      ? 'Expediente retenido en la Unidad hasta que el tesista y asesor subsanen observaciones.'
                      : 'Dictamen Unánime de APTO + Recibo Banco de la Nación BN-REC-9041285.'}
                  </p>
                </div>
                <button
                  onClick={handleDerivarSustentacionADecanato}
                  disabled={Boolean(informeFinalObservado)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                    informeFinalObservado
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-undc-primary text-white hover:bg-undc-primaryDark'
                  }`}
                >
                  <Send className="w-3.5 h-3.5 text-undc-accent" />
                  <span>Derivar a Decanato vía STD</span>
                </button>
              </div>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-8 */}
          {(isResumen || activeStepId === 'actividad-ui-8') && (
          <FlujoActividadCard
            id="actividad-ui-8"
            metadatos={{
              pasoCodigo: 'Actividad UI-8',
              tipo: 'Gestión',
              fase: 'Coordinación',
              actividad: 'Registro y Custodia de Acta de Sustentación',
              descripcion:
                'Recibe el acta oficial firmada por los 3 jurados evaluadores con la nota vigesimal y mención cualitativa.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Acta de Sustentación',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Acta Oficial N° 018-2026-UNDC: <span className="text-undc-primary font-black">Calificación: 18.0 / 20</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mención: Aprobado con Excelencia (Cum Laude). Custodiada en archivo institucional UI.
                </p>
              </div>
              <button
                onClick={() => alert('Visualizando Acta Oficial N° 018-2026-UNDC')}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Acta</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-9 */}
          {(isResumen || activeStepId === 'actividad-ui-9') && (
          <FlujoActividadCard
            id="actividad-ui-9"
            metadatos={{
              pasoCodigo: 'Actividad UI-9',
              tipo: 'Gestión',
              fase: 'Supervisión',
              actividad: 'Verificación de Levantamiento de Observaciones',
              descripcion:
                'Verifica el visto bueno final y la firma de la Hoja de Conformidad de los 3 jurados para autorizar el pase a repositorio.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Hoja de Levantamiento de Observaciones',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Hoja de Conformidad: <span className="text-emerald-700 font-bold">3 de 3 Firmas de Jurados Registradas</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Se autoriza formalmente al Tesista para el trámite de depósito digital en Biblioteca Central.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ V°B° Final Otorgado
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {/* UI-10 */}
          {(isResumen || activeStepId === 'actividad-ui-10') && (
          <FlujoActividadCard
            id="actividad-ui-10"
            metadatos={{
              pasoCodigo: 'Actividad UI-10',
              tipo: 'Gestión',
              fase: 'Cierre Final',
              actividad: 'Emisión de Constancia de Entrega Final de Tesis',
              descripcion:
                'Otorga la constancia oficial de entrega final para que el tesista tramite su diploma de título profesional ante Secretaría General.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Constancia de Entrega Final',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Constancia N° 089-2026-UI-UNDC: <span className="text-emerald-700 font-bold">EMITIDA Y FIRMADA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Acreditación de publicación en Repositorio Institucional (ALICIA / RENATI) completada.
                </p>
              </div>
              <button
                onClick={handleEmitirConstanciaFinal}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Emitir / Descargar Constancia</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* PESTAÑA 2: FLUJO UNIDAD DE INVESTIGACIÓN EN FERIAS FINFO (5 ACTIVIDADES)  */}
      {/* ========================================================================= */}
      {activeTab === 'finfo' && (
        <div className="space-y-4">
          {feriaActual && <TurnoEstadoBanner currentUser={currentUser} feria={feriaActual} />}

          <DashboardKpiGrid
            items={[
              {
                label: 'Feria FINFO Activa',
                value: feriaActual?.edicion || '2026',
                sublabel: feriaActual?.nombre_feria || 'FINFO UNDC',
                tone: 'primary'
              },
              {
                label: 'Presupuesto OPP',
                value: `S/ ${(feriaActual?.presupuesto_ceplan_opp?.monto || 45000).toLocaleString('es-PE')}`,
                sublabel: `Estado: ${feriaActual?.presupuesto_ceplan_opp?.estado || 'PENDIENTE'}`,
                tone: feriaActual?.presupuesto_ceplan_opp?.estado === 'APROBADO' ? 'emerald' : 'amber'
              },
              {
                label: 'Resolución Decanato',
                value: feriaActual?.resolucion_decanato || 'PENDIENTE',
                sublabel: 'Aprobación Plan FINFO',
                tone: feriaActual?.resolucion_decanato ? 'emerald' : 'amber'
              },
              {
                label: 'Fase SIAF-SP',
                value: feriaActual?.estado_pago_siaf || 'PENDIENTE',
                sublabel: 'Módulo Logístico FINFO',
                tone: 'primary',
                onClick: () => onOpenFinfo('siaf'),
                title: 'Abrir Proceso FINFO completo'
              }
            ]}
          />

          {/* F1 */}
          <FlujoActividadCard
            id="actividad-f1"
            metadatos={{
              pasoCodigo: 'Actividad F1',
              tipo: 'Gestión',
              fase: 'Planificación',
              actividad: 'Elaborar Plan de Trabajo de la Feria',
              descripcion:
                'Diseño y redacción del Plan Anual de la Feria FINFO 2026 incluyendo cronograma de actividades, metas de investigación y presupuesto estimado.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Plan de Trabajo FINFO',
              estado: feriaActual.presupuesto_ceplan_opp.estado === 'RECHAZADO' ? 'OBSERVADO' : 'COMPLETADO'
            }}
          >
            <div className="space-y-3">
              {feriaActual.presupuesto_ceplan_opp.estado === 'RECHAZADO' && (
                <div className="p-3.5 bg-amber-50 border-2 border-amber-300 rounded-xl text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-black text-amber-900 text-xs uppercase">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>REAJUSTE PRESUPUESTAL SOLICITADO POR OPP (CEPLAN / POI)</span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    <strong>Observación de la OPP:</strong> "{feriaActual.presupuesto_ceplan_opp.observacion_opp || 'Se requiere ajustar montos.'}"
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <div className="flex items-center gap-1.5 bg-white border border-amber-300 rounded-lg px-2.5 py-1 text-xs">
                      <span className="text-slate-500 font-bold">S/</span>
                      <input
                        type="number"
                        defaultValue={18500}
                        id="input-finfo-reajuste-monto"
                        className="w-24 font-mono font-bold text-slate-900 outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      defaultValue="Reajuste técnico de stands (20 módulos) conforme al techo de la genérica 2.3."
                      id="input-finfo-reajuste-desc"
                      className="flex-1 px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs outline-none"
                    />
                    <button
                      onClick={() => {
                        const elMonto = document.getElementById('input-finfo-reajuste-monto') as HTMLInputElement;
                        const elDesc = document.getElementById('input-finfo-reajuste-desc') as HTMLInputElement;
                        const m = parseFloat(elMonto?.value || '18500');
                        const d = elDesc?.value || 'Ajuste de presupuesto solicitado por OPP';
                        dbService.reajustarPresupuestoFinfo(feriaActual.id, m, d);
                        showFeedback('Presupuesto FINFO reajustado exitosamente. Reenviado a OPP para Certificación CCP.');
                      }}
                      className="px-4 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg transition-all shadow-sm flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Reajustar y Reenviar a OPP</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Plan FINFO: <span className="text-undc-primary font-bold">Plan Anual FINFO 2026 (Presupuesto S/ {feriaActual.presupuesto_ceplan_opp.monto.toLocaleString('es-PE', { minimumFractionDigits: 2 })})</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Articulado a la Meta POI-2026-UNDC-INV-04 de la Universidad Nacional de Cañete.
                  </p>
                </div>
                <button
                  onClick={() => onOpenFinfo('ceplan')}
                  className="px-3 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-undc-accent" />
                  <span>Ver Plan en FINFO 2.1</span>
                </button>
              </div>
            </div>
          </FlujoActividadCard>

          {/* F2 */}
          <FlujoActividadCard
            id="actividad-f2"
            metadatos={{
              pasoCodigo: 'Actividad F2',
              tipo: 'Gestión',
              fase: 'Derivación',
              actividad: 'Derivar Expediente FINFO a Decanato',
              descripcion:
                'Remite el plan de trabajo con proveído formal hacia Decanato para emisión de la Resolución Decanal de aprobación.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Proveído Decanato / STD',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Resolución Obtenida: <span className="font-mono font-bold text-slate-700">RD-015-2026-UNDC-FIA</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Aprobación unánime del Consejo de Facultad para la ejecución de la Feria FINFO.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ RD Emitida
              </span>
            </div>
          </FlujoActividadCard>

          {/* F3 */}
          <FlujoActividadCard
            id="actividad-f3"
            metadatos={{
              pasoCodigo: 'Actividad F3',
              tipo: 'Gestión',
              fase: 'Logística',
              actividad: 'Elaborar TDR de Bienes y Servicios',
              descripcion:
                'Elabora los Términos de Referencia (TDR) con especificaciones técnicas detalladas para montaje de stands, sonido, banners y premiación.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Términos de Referencia (TDR)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Documento Técnico: <span className="font-mono text-undc-primary font-bold">TDR-FINFO-2026-001.pdf</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Remitido a DGA y Oficina de Abastecimiento para cotización y orden de servicio.
                </p>
              </div>
              <button
                onClick={() => onOpenFinfo('siaf')}
                className="px-3 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-undc-accent" />
                <span>Ver TDR en FINFO 2.2</span>
              </button>
            </div>
          </FlujoActividadCard>

          {/* F4 */}
          <FlujoActividadCard
            id="actividad-f4"
            metadatos={{
              pasoCodigo: 'Actividad F4',
              tipo: 'Gestión',
              fase: 'Verificación',
              actividad: 'Verificar Montaje y Recepción de Stands',
              descripcion:
                'Inspección in situ de los 30 módulos de exhibición, equipos multimedia y acreditaciones entregados por el proveedor.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Acta de Entrega y Recepción',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Acta de Inspección: <span className="text-emerald-700 font-bold">30 Módulos de Stand Conformes</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Proveedor: Logística & Eventos del Sur S.A.C. Cumple al 100% con las especificaciones técnicas.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ Recepción Conforme
              </span>
            </div>
          </FlujoActividadCard>

          {/* F5 */}
          <FlujoActividadCard
            id="actividad-f5"
            metadatos={{
              pasoCodigo: 'Actividad F5',
              tipo: 'Gestión',
              fase: 'Liquidación',
              actividad: 'Emitir Informe de Conformidad Técnica para Pago SIAF',
              descripcion:
                'Otorga el Informe de Conformidad de la prestación a la Dirección General de Administración para el devengado y giro en el SIAF.',
              responsable: 'Unidad de Investigación',
              recursoRegla: 'Informe de Conformidad / SIAF-SP',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Informe de Conformidad: <span className="font-mono text-emerald-700 font-bold">INF-CONF-UI-004-2026</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Habilita a Contabilidad y Tesorería para devengar, girar el cheque CUT y abonar al CCI del proveedor.
                </p>
              </div>
              <button
                onClick={() => onOpenFinfo('siaf')}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Ver Liquidación SIAF</span>
              </button>
            </div>
          </FlujoActividadCard>
        </div>
      )}

      {/* Modal para aprobación de cuentas de egresados */}
      <AprobacionUsuarioGedipiModal
        isOpen={aprobacionModalOpen}
        onClose={() => setAprobacionModalOpen(false)}
      />
    </div>
  );
};
