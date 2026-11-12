import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Eye,
  CheckCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  Send,
  Download,
  AlertTriangle,
  Lock,
  Sparkles,
  UserCheck,
  Award,
  RefreshCw,
  AlertOctagon,
  ArrowRight,
  ArrowLeft,
  GraduationCap,
  Inbox,
  FileSearch,
  BookOpen,
  LayoutDashboard,
  Check,
  ChevronRight,
  FileCheck,
  ShieldAlert,
  Calendar,
  Layers,
  Scale
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, InformeParcial } from '../../types';
import { dbService } from '../../services/db';
import { TESIS_REPOSITORIO_UNDC } from '../../data/initialData';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { SolicitudUsuarioGedipiModal } from '../etapa1/SolicitudUsuarioGedipiModal';
import { PdfUploadPreview } from '../common/PdfUploadPreview';
import { IndicadorPlazosTrimestrales } from '../common/IndicadorPlazosTrimestrales';

interface TesistaDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const STEPS_TESISTA = [
  { id: 'paso-t1', codigo: 'T1', titulo: 'Solicitar creación de usuario', fase: 'Solicitud' },
  { id: 'paso-t2', codigo: 'T2', titulo: 'Se Registra el tesista', fase: 'Registro' },
  { id: 'paso-t3', codigo: 'T3', titulo: 'Solicitud de Asesor (Formato A1)', fase: 'Solicitud' },
  { id: 'paso-t4', codigo: 'T4', titulo: 'Registro de proyecto formal con V°B° Asesor', fase: 'Sube proyecto' },
  { id: 'paso-t5', codigo: 'T5', titulo: 'Solicitud de jurado dictaminante (FUT)', fase: 'Solicitud' },
  { id: 'paso-t6', codigo: 'T6', titulo: 'Registrar informes parciales (90, 180, 270 días)', fase: 'Ejecución' },
  { id: 'paso-t7', codigo: 'T7', titulo: 'Cargar Informe Final de Tesis', fase: 'Solicitud' },
  { id: 'paso-t8', codigo: 'T8', titulo: 'Solicitar sustentación y pago de tasas', fase: 'Recepción' },
  { id: 'paso-t9', codigo: 'T9', titulo: 'Sustentación y Correcciones de Observaciones', fase: 'Subsanación' },
  { id: 'paso-t10', codigo: 'T10', titulo: 'Inclusión en repositorio institucional y constancia', fase: 'Solicitud' }
];

export const TesistaDashboard: React.FC<TesistaDashboardProps> = ({
  currentUser,
  onOpenEtapa,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const expedientes = dbService.getExpedientes();
  const miExpediente = expedientes.find(e => e.tesista_id === currentUser.id) || expedientes[0];
  const informes = dbService.getInformesByExpediente(miExpediente.id);
  const jurado = dbService.getJuradoByExpedienteId(miExpediente.id);
  const sustentacion = dbService.getSustentacionByExpediente(miExpediente.id) || {
    expediente_id: miExpediente.id,
    aptitud_jurado: 'APTO',
    fecha_hora_defensa: '2026-11-20 10:00 AM',
    lugar_defensa: 'Auditorio Central Sede Casa Blanca - UNDC',
    pago_tasas_validado: true,
    nota_acta: 18.0,
    calificacion_cualitativa: 'APROBADO_CON_EXCELENCIA',
    hoja_conformidad_firmada: true
  };

  // State for forms and actions
  const [solicitudModalOpen, setSolicitudModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [modalTipo, setModalTipo] = useState<'FORMATO_A1' | 'FUT'>('FORMATO_A1');

  // Paso T2 states (Registro & BOT)
  const [titulo, setTitulo] = useState(miExpediente.titulo);
  const [resumen, setResumen] = useState(miExpediente.resumen);
  const [objetivos, setObjetivos] = useState(miExpediente.objetivos);
  const [problema, setProblema] = useState(miExpediente.problema);
  const [botDuplicidadResult, setBotDuplicidadResult] = useState(miExpediente.validacion_bot_duplicidad);
  const [verificandoBot, setVerificandoBot] = useState(false);

  // Paso T4: Subida de proyecto con VB asesor
  const [proyectoSubido, setProyectoSubido] = useState(Boolean(miExpediente.proyecto_url));
  const [archivoProyectoNombre, setArchivoProyectoNombre] = useState('Proyecto_Tesis_Firmado_Asesor_2026.pdf');

  // Paso T7: Subida Informe Final de Tesis
  const [informeFinalSubido, setInformeFinalSubido] = useState(true);
  const [archivoInformeFinal, setArchivoInformeFinal] = useState('Informe_Final_Tesis_UNDC_Carlos_Mendoza.pdf');

  // Paso T8: Tasas de sustentación
  const [reciboTasas, setReciboTasas] = useState('BN-REC-9041285');
  const [tasasAdjuntadas, setTasasAdjuntadas] = useState(sustentacion.pago_tasas_validado);

  // Paso T9: Corrección de observaciones
  const [archivoTesisSubsanada, setArchivoTesisSubsanada] = useState('Tesis_Subsanada_Levantamiento_Firmado_2026.pdf');

  // Paso T10: Metadatos para inclusión en repositorio
  const [orcid, setOrcid] = useState('0009-0004-1234-5678');
  const [keywords, setKeywords] = useState('Inteligencia Artificial, Agricultura de Precisión, Cañete');

  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  // Handler for BOT live verification in Paso T2
  const handleVerificarBotDuplicidad = (e: React.FormEvent) => {
    e.preventDefault();
    setVerificandoBot(true);

    setTimeout(() => {
      const repos = TESIS_REPOSITORIO_UNDC;
      const normalize = (s: string) =>
        s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

      const tituloNorm = normalize(titulo);
      const exactMatch = repos.some((r: any) => normalize(r.titulo) === tituloNorm);

      let nuevoEstado: 'APROBADO_SIN_DUPLICIDAD' | 'ALERTA_SIMILITUD' = 'APROBADO_SIN_DUPLICIDAD';
      let porcentaje = 4.2;
      let detalle = 'Título inédito. No se detectan duplicidades en el Repositorio Institucional ni en SUNEDU/ALICIA.';

      if (exactMatch) {
        nuevoEstado = 'ALERTA_SIMILITUD';
        porcentaje = 98.5;
        detalle = 'COINCIDENCIA EXACTA DETECTADA. El título ya existe en el repositorio institucional. Debe reformularlo para continuar.';
      } else if (tituloNorm.includes('plagas') && tituloNorm.includes('uvas')) {
        nuevoEstado = 'ALERTA_SIMILITUD';
        porcentaje = 68.0;
        detalle = 'Alta similitud temática detectada con tesis previa (Ing. Renzo Candela, 2024). Modifique las variables u objetivos.';
      }

      const updatedBot = {
        estado: nuevoEstado,
        similitud_porcentaje: porcentaje,
        fecha_analisis: new Date().toISOString().substring(0, 10),
        fuente_coincidencia: detalle
      };

      setBotDuplicidadResult(updatedBot);
      setVerificandoBot(false);

      const updatedExp = {
        ...miExpediente,
        titulo,
        resumen,
        objetivos,
        problema,
        validacion_bot_duplicidad: updatedBot
      };
      dbService.updateExpediente(updatedExp);

      showFeedback(
        nuevoEstado === 'APROBADO_SIN_DUPLICIDAD'
          ? 'Verificación de Originalidad superada: Título original y validado.'
          : 'Alerta de Similitud: Se detectó duplicidad o similitud temática.'
      );
    }, 600);
  };

  // Handler for Paso T4: Subida de proyecto con VB
  const handleSubirProyecto = (nombre: string, url: string) => {
    const updated = {
      ...miExpediente,
      proyecto_url: url || `/docs/proyectos/${nombre}`
    };
    dbService.updateExpediente(updated);
    setProyectoSubido(true);
    setArchivoProyectoNombre(nombre);
    showFeedback('Proyecto formal de tesis cargado con firma y visto bueno del Asesor.');
  };

  // Handler for Paso T6: Subir Informe Parcial
  const handleSubirInformeParcial = (num: 1 | 2 | 3, fileName?: string, fileUrl?: string) => {
    const target = informes.find(i => i.numero_informe === num);
    if (target) {
      const updated: InformeParcial = {
        ...target,
        fecha_subida: new Date().toISOString().substring(0, 10),
        archivo_url: fileUrl || `/docs/informes/${fileName || `Inf_Parcial_${num}_Tesista_Subido.pdf`}`,
        conformidad_asesor: 'PENDIENTE',
        avance_porcentaje: num === 1 ? 35 : num === 2 ? 65 : 100
      };
      dbService.updateInformeParcial(updated);

      dbService.agregarNotificacion({
        expediente_id: miExpediente.id,
        codigo_std: miExpediente.codigo_std,
        origen_rol: 'Tesista',
        origen_nombre: currentUser.nombre,
        destino_rol: 'Asesor / Coasesor',
        tipo_documento: 'SOLICITUD',
        canal: 'Ambos',
        asunto: `Tesista subió Informe Parcial ${num} (${target.plazo_dias} días) para revisión`,
        mensaje: `El tesista ${currentUser.nombre} ha subido el Informe Parcial ${num}. Requiere su evaluación y conformidad en la Plataforma Institucional.`,
        leido: false,
        prioridad: 'ALTA'
      });
      showFeedback(`Informe Parcial ${num} cargado exitosamente. Notificado al Asesor.`);
    }
  };

  const inf1 = informes.find(i => i.numero_informe === 1);
  const inf2 = informes.find(i => i.numero_informe === 2);
  const inf3 = informes.find(i => i.numero_informe === 3);

  const inf1Aprobado = inf1?.conformidad_asesor === 'APROBADO';
  const inf2Aprobado = inf2?.conformidad_asesor === 'APROBADO';
  const inf3Aprobado = inf3?.conformidad_asesor === 'APROBADO';

  // Navigation Logic
  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_TESISTA.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_TESISTA[activeIndex] : STEPS_TESISTA[0];
  const prevStep = activeIndex > 0 ? STEPS_TESISTA[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_TESISTA.length - 1 ? STEPS_TESISTA[activeIndex + 1] : null;

  const navigateTo = (stepId: string | null) => {
    if (onSelectStepId) {
      onSelectStepId(stepId);
    }
  };

  // Helper de estado para el grid de resumen
  const getStepStatusSummary = (codigo: string) => {
    const etapa = miExpediente.etapa_actual;
    switch (codigo) {
      case 'T1':
        return { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 };
      case 'T2':
        return botDuplicidadResult.estado === 'APROBADO_SIN_DUPLICIDAD'
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : { label: 'OBSERVADO', color: 'bg-amber-100 text-amber-800 border-amber-300', icon: AlertTriangle };
      case 'T3':
        return etapa >= 2
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : { label: 'EN CURSO', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock };
      case 'T4':
        return proyectoSubido
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : etapa >= 2
          ? { label: 'EN CURSO', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock }
          : { label: 'BLOQUEADO', color: 'bg-slate-100 text-slate-500 border-slate-300', icon: Lock };
      case 'T5':
        return etapa >= 4
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : { label: 'BLOQUEADO', color: 'bg-slate-100 text-slate-500 border-slate-300', icon: Lock };
      case 'T6':
        return inf3Aprobado
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : etapa >= 4
          ? { label: 'EN EJECUCIÓN', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock }
          : { label: 'BLOQUEADO', color: 'bg-slate-100 text-slate-500 border-slate-300', icon: Lock };
      case 'T7':
        return etapa >= 6
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : inf3Aprobado
          ? { label: 'HABILITADO', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock }
          : { label: 'BLOQUEADO (Requiere Inf 3)', color: 'bg-slate-100 text-slate-500 border-slate-300', icon: Lock };
      case 'T8':
        return tasasAdjuntadas
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : { label: 'EN TRÁMITE', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock };
      case 'T9':
        return etapa >= 7
          ? { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 }
          : { label: 'EN TRÁMITE', color: 'bg-blue-100 text-undc-primary border-blue-300', icon: Clock };
      case 'T10':
      default:
        return { label: 'COMPLETADO', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: CheckCircle2 };
    }
  };

  // Barra de Navegación Inferior de cada paso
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
        <span>Ver Resumen Ejecutivo</span>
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
      {/* Banner Principal del Tesista */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-5 sm:p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <GraduationCap className="w-3.5 h-3.5" />
                Flujo Oficial del Tesista — 10 Actividades Secuenciales
              </span>
              <span className="text-xs text-blue-200 font-mono font-bold bg-white/10 px-2 py-0.5 rounded">
                Exp. {miExpediente.codigo_std}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              {currentUser.escuela_profesional} • {currentUser.facultad} • Universidad Nacional de Cañete
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigateTo('resumen')}
              className={`px-3.5 py-2 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 ${
                isResumen
                  ? 'bg-undc-accent text-slate-950 font-black shadow-md ring-2 ring-undc-accent/50'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Resumen Ejecutivo</span>
            </button>
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5 shadow-xs"
            >
              <Inbox className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD</span>
            </button>
            <button
              onClick={() => onOpenEtapa(miExpediente.etapa_actual)}
              className="px-3.5 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-black rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>Etapa {miExpediente.etapa_actual} de 7</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* BUCLE 2: PROYECTO DESAPROBADO POR JURADO EVALUADOR */}
      {jurado?.dictamen_presidente === 'DESAPROBADO' && (
        <div className="p-4 bg-rose-50 border-2 border-rose-400 rounded-2xl text-rose-950 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-black text-rose-900 uppercase">
                Trámite Concluido: Proyecto Desaprobado por el Jurado Evaluador
              </h4>
              <p className="text-xs text-rose-800 mt-0.5 leading-relaxed">
                El dictamen colegiado de los jurados evaluadores ha declarado <strong>"Rechazado Definitivo"</strong> su proyecto de tesis. En cumplimiento del Reglamento General de Grados y Títulos de la UNDC, el expediente queda cerrado debiendo iniciar un tema nuevo desde el Paso 1.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (
                window.confirm(
                  '¿Desea cerrar el trámite anterior e iniciar un nuevo tema de investigación desde el Paso 1?'
                )
              ) {
                dbService.reiniciarExpedienteNuevoTema(miExpediente.id);
                showFeedback('Trámite reiniciado satisfactoriamente. Puede registrar su nuevo tema en el Paso T1/T2.');
              }
            }}
            className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-black shadow transition-all flex items-center gap-1.5 flex-shrink-0 hover:scale-105"
          >
            <RefreshCw className="w-3.5 h-3.5 text-undc-accent" />
            <span>Iniciar Tema Nuevo desde el Paso 1</span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VISTA A: RESUMEN EJECUTIVO (Si !activeStepId || activeStepId === 'resumen') */}
      {/* ========================================================================= */}
      {isResumen && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Fila de Tarjetas Ejecutivas de Estado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Avance Global */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avance Reglamentario</span>
                <Award className="w-4 h-4 text-undc-primary" />
              </div>
              <p className="text-xl font-black text-undc-primary">Etapa {miExpediente.etapa_actual} de 7</p>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-undc-accent h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.round((miExpediente.etapa_actual / 7) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-medium">
                {Math.round((miExpediente.etapa_actual / 7) * 100)}% Completado • {miExpediente.estado_expediente}
              </p>
            </div>

            {/* Card 2: Asesor Asignado */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Asesor de Tesis</span>
                <UserCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs font-black text-slate-900 truncate">{miExpediente.asesor_nombre}</p>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">
                {miExpediente.resolucion_asesor_data?.numero_resolucion || 'RD-0589-2026-UNDC'}
              </p>
              <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <Check className="w-3 h-3" /> V°B° Registrado en Plataforma Institucional
              </span>
            </div>

            {/* Card 3: Jurados Dictaminantes */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Jurados Dictaminantes</span>
                <Scale className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xs font-bold text-slate-900 truncate">
                Pres: {jurado?.presidente_nombre?.split(' ')[1] || 'Dr. Carlos Solís'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                Dictamen: <strong className="text-emerald-700">{jurado?.dictamen_presidente || 'APROBADO'}</strong>
              </p>
              <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                RD-0612-2026-UNDC Oficial
              </span>
            </div>

            {/* Card 4: Trámite STD */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Trámite STD</span>
                <Inbox className="w-4 h-4 text-undc-secondary" />
              </div>
              <p className="text-xs font-black text-slate-900 font-mono">{miExpediente.codigo_std}</p>
              <p className="text-[11px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Estado: Derivado Conforme
              </p>
              <button
                onClick={onOpenSTDBandeja}
                className="mt-2 text-[11px] font-bold text-undc-primary hover:underline flex items-center gap-1"
              >
                Abrir Seguimiento STD →
              </button>
            </div>
          </div>

          {/* Grid Interactivo de las 10 Actividades */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-undc-accent"></span>
                  Línea de Actividades Secuenciales del Tesista (Seleccione una actividad)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Haga clic en cualquiera de los 10 pasos para visualizar y trabajar exclusivamente en ese módulo sin scroll largo.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                10 Módulos Oficiales
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STEPS_TESISTA.map((step, idx) => {
                const status = getStepStatusSummary(step.codigo);
                const StatusIcon = status.icon;

                return (
                  <div
                    key={step.id}
                    onClick={() => navigateTo(step.id)}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-undc-accent/80 hover:bg-slate-50/80 transition-all cursor-pointer group flex items-start justify-between gap-3 shadow-2xs hover:shadow-xs"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="w-8 h-8 rounded-lg bg-undc-primary text-undc-accent font-mono font-black text-xs flex items-center justify-center flex-shrink-0 group-hover:bg-undc-primaryDark transition-colors">
                        {step.codigo}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-undc-primary transition-colors truncate">
                            {step.titulo}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Fase: <strong className="text-slate-700">{step.fase}</strong> • Paso {idx + 1} de 10
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${status.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                      </span>
                      <span className="text-[10px] font-bold text-undc-primary group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                        Abrir <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VISTA B: MÓDULO EXCLUSIVO SELECCIONADO (1 solo paso a la vez) */}
      {/* ========================================================================= */}
      {!isResumen && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Header de navegación contextual */}
          <div className="flex items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => navigateTo('resumen')}
                className="text-slate-500 hover:text-undc-primary font-bold flex items-center gap-1 flex-shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Resumen</span>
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
              <span>Volver a la vista general</span>
            </button>
          </div>

          {/* ========================================================================= */}
          {/* PASO T1: Solicitar creación de usuario */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t1' && (
            <FlujoActividadCard
              id="paso-t1"
              metadatos={{
                pasoCodigo: 'Paso T1',
                tipo: 'Gestión',
                fase: 'Solicitud',
                actividad: 'Solicitar creación de usuario',
                descripcion:
                  'Formulario oficial para solicitar a la Unidad de Investigación la habilitación de credenciales en el sistema una vez egresado.',
                responsable: 'Tesista',
                recursoRegla: 'Correo electrónico',
                estado: 'COMPLETADO'
              }}
            >
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Estado de la Cuenta: <span className="text-emerald-700 font-black">ACTIVO (Aprobado)</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Usuario institucional: <span className="font-mono text-undc-primary font-bold">{currentUser.email}</span> • DNI: {currentUser.dni || '74125896'}
                    </p>
                  </div>
                  <button
                    onClick={() => setSolicitudModalOpen(true)}
                    className="px-3.5 py-2 bg-white hover:bg-slate-100 text-undc-primary text-xs font-bold rounded-lg border border-slate-300 shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-undc-accent" />
                    <span>Ver / Reenviar Solicitud de Usuario</span>
                  </button>
                </div>
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T2: Se Registra el tesista (Con Verificación de originalidad en vivo) */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t2' && (
            <FlujoActividadCard
              id="paso-t2"
              metadatos={{
                pasoCodigo: 'Paso T2',
                tipo: 'Gestión',
                fase: 'Registra',
                actividad: 'Se Registra el tesista',
                descripcion:
                  'Registro formal de datos, propuesta de título, resumen, objetivos y problema en la Plataforma Institucional, conectado en vivo a la verificación de originalidad ("Verificar duplicidad: El sistema filtra automáticamente que el título no se duplique").',
                responsable: 'Tesista',
                recursoRegla: 'Plataforma Institucional / Verificación de Originalidad',
                estado: botDuplicidadResult.estado === 'APROBADO_SIN_DUPLICIDAD' ? 'COMPLETADO' : 'OBSERVADO'
              }}
            >
              <form onSubmit={handleVerificarBotDuplicidad} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título del Proyecto de Tesis:
                  </label>
                  <input
                    type="text"
                    required
                    value={titulo}
                    onChange={e => setTitulo(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-undc-primary"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Problema General:
                    </label>
                    <textarea
                      rows={2}
                      value={problema}
                      onChange={e => setProblema(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Objetivo General:
                    </label>
                    <textarea
                      rows={2}
                      value={objetivos}
                      onChange={e => setObjetivos(e.target.value)}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Resultado del BOT en vivo */}
                <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                  botDuplicidadResult.estado === 'APROBADO_SIN_DUPLICIDAD'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}>
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase">
                          Dictamen de Originalidad: {botDuplicidadResult.estado.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-black font-mono px-1.5 py-0.2 bg-white rounded border">
                          {botDuplicidadResult.similitud_porcentaje}% similitud
                        </span>
                      </div>
                      <p className="text-[11px] mt-0.5 leading-snug">
                        {botDuplicidadResult.fuente_coincidencia || 'Verificación algorítmica completada.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={verificandoBot}
                    className="px-4 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all flex-shrink-0"
                  >
                    {verificandoBot ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Filtrando Repositorios...</span>
                      </>
                    ) : (
                      <>
                        <FileSearch className="w-4 h-4 text-undc-accent" />
                        <span>Guardar y Verificar Originalidad</span>
                      </>
                    )}
                  </button>
                </div>

                {/* BUCLE 1: Alerta y Bloqueo por Duplicidad */}
                {botDuplicidadResult.estado !== 'APROBADO_SIN_DUPLICIDAD' && (
                  <div className="p-3.5 bg-rose-50 border-2 border-rose-300 rounded-xl text-rose-900 text-xs space-y-2 animate-in fade-in">
                    <div className="flex items-center gap-2 font-black text-rose-700 uppercase">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>BLOQUEO DE SEGURIDAD: Similitud Temática Detectada</span>
                    </div>
                    <p className="leading-relaxed">
                      El sistema de verificación de originalidad ha detectado alta coincidencia con una tesis previa en el repositorio institucional de la UNDC. Modifique el título o sus variables de estudio y presione "Guardar y Verificar Originalidad" para desbloquear los siguientes pasos.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTitulo('Optimización del Rendimiento Agrícola en Cultivos de Vid Mediante Algoritmos de Deep Learning y Sensores IoT en Cañete');
                          setProblema('¿De qué manera los algoritmos de visión por computadora optimizados reducen la pérdida de cosechas en Cañete?');
                        }}
                        className="px-3 py-1 bg-white border border-rose-300 hover:bg-rose-100 rounded-lg text-xs font-bold text-rose-800 transition-colors"
                      >
                        Cargar Propuesta Alternativa Inédita de Prueba
                      </button>
                    </div>
                  </div>
                )}
              </form>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T3: Ingresa solicitud para asignación de Asesor y coasesor */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t3' && (
            <FlujoActividadCard
              id="paso-t3"
              metadatos={{
                pasoCodigo: 'Paso T3',
                tipo: 'Gestión',
                fase: 'Solicitud',
                actividad: 'Ingresa solicitud para asignación de Asesor y coasesor',
                descripcion:
                  'Descargar el Formato A1 oficial autocompletado e ingresar la solicitud formal por Mesa de Partes (STD).',
                responsable: 'Tesista',
                recursoRegla: 'Mesa de Partes (STD)',
                estado: botDuplicidadResult.estado !== 'APROBADO_SIN_DUPLICIDAD' ? 'OBSERVADO' : 'COMPLETADO'
              }}
            >
              {botDuplicidadResult.estado !== 'APROBADO_SIN_DUPLICIDAD' ? (
                <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl text-center text-xs text-slate-500 font-semibold space-y-1">
                  <Lock className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-slate-700 font-bold">Actividad Bloqueada por Observación de Duplicidad</p>
                  <p className="text-[11px] text-slate-500">Debe subsanar la originalidad de su título en el Paso T2 para habilitar la descarga del Formato A1 y derivación STD.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Asesor Designado por Decanato: <span className="text-undc-primary font-black">{miExpediente.asesor_nombre}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Resolución Decanal Oficial: <span className="font-mono font-bold text-slate-700">{miExpediente.resolucion_asesor_data?.numero_resolucion || 'RD-0589-2026-UNDC/FIA'}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setModalTipo('FORMATO_A1');
                          setDocModalOpen(true);
                        }}
                        className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-undc-primary text-xs font-bold rounded-lg border border-blue-300 flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar Formato A1 (PDF)</span>
                      </button>
                      <button
                        onClick={onOpenSTDBandeja}
                        className="px-3.5 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Send className="w-3.5 h-3.5 text-undc-accent" />
                        <span>Mesa de Partes STD</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T4: Registro de proyecto con V°B° Asesor (Con subida real de PDF) */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t4' && (
            <FlujoActividadCard
              id="paso-t4"
              metadatos={{
                pasoCodigo: 'Paso T4',
                tipo: 'Gestión',
                fase: 'Sube su proyecto',
                actividad: 'Registro de proyecto formal con V°B° Asesor',
                descripcion:
                  'Subida del proyecto formal en formato PDF a la Plataforma Institucional, verificando que cuente con la firma y visto bueno del asesor.',
                responsable: 'Tesista',
                recursoRegla: 'Plataforma Institucional / Firma y V°B° del Asesor',
                estado: proyectoSubido ? 'COMPLETADO' : 'EN_CURSO'
              }}
            >
              <div className="space-y-4">
                <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    Visto Bueno del Asesor otorgado en la Plataforma Institucional (Dr. Víctor Sánchez)
                  </p>
                  <p className="text-[11px] text-blue-800 mt-1">
                    Cargue el documento PDF completo de su proyecto de tesis formal desde su equipo o use la simulación con 1 clic.
                  </p>
                </div>

                <PdfUploadPreview
                  label="Documento del Proyecto Formal de Tesis (PDF)"
                  currentFileName={archivoProyectoNombre}
                  currentFileUrl={miExpediente.proyecto_url || '/docs/proyectos/Proyecto_Tesis_Firmado_Asesor_2026.pdf'}
                  onFileUploaded={(name, url) => handleSubirProyecto(name, url)}
                  helperText="Seleccione su archivo PDF desde su PC o use el botón de simulación rápida institucional."
                  defaultSimulatedFile="Proyecto_Tesis_Firmado_Asesor_2026.pdf"
                />
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T5: Solicitud del jurado */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t5' && (
            <FlujoActividadCard
              id="paso-t5"
              metadatos={{
                pasoCodigo: 'Paso T5',
                tipo: 'Gestión',
                fase: 'Solicitud',
                actividad: 'Solicitud del jurado dictaminante (FUT)',
                descripcion:
                  'Descargar el Formulario Único de Trámite (FUT) e ingresar la solicitud formal de designación de jurado evaluador por Mesa de Partes (STD).',
                responsable: 'Tesista',
                recursoRegla: 'Mesa de Partes (STD)',
                estado: 'COMPLETADO'
              }}
            >
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Jurado Evaluador Designado (RD-0612-2026-UNDC):
                    </p>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Pres: <strong>{jurado?.presidente_nombre}</strong> • Sec: <strong>{jurado?.secretario_nombre}</strong> • Voc: <strong>{jurado?.vocal_nombre}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setModalTipo('FUT');
                        setDocModalOpen(true);
                      }}
                      className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-lg border border-amber-300 flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar FUT Oficial (PDF)</span>
                    </button>
                    <button
                      onClick={onOpenSTDBandeja}
                      className="px-3.5 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Mesa de Partes STD</span>
                    </button>
                  </div>
                </div>
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T6: Registrar informes parciales (90, 180, 270 días con selector PDF) */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t6' && (
            <FlujoActividadCard
              id="paso-t6"
              metadatos={{
                pasoCodigo: 'Paso T6',
                tipo: 'Gestión',
                fase: 'Ejecución',
                actividad: 'Registrar informes parciales (90, 180, 270 días)',
                descripcion:
                  'Carga progresiva de los 3 informes de avance cada 3 meses o 90 días (90, 180 y 270 días). Requiere conformidad secuencial del Asesor para desbloquear el siguiente informe.',
                responsable: 'Tesista',
                recursoRegla: 'Plataforma Institucional / Bloqueo Secuencial 90d',
                estado: inf3Aprobado ? 'COMPLETADO' : 'EN_CURSO'
              }}
            >
              <div className="space-y-4">
                {/* Indicador Visual de Plazo Reglamentario (90 Días / 3 Meses por Informe) */}
                <IndicadorPlazosTrimestrales
                  inf1Aprobado={inf1Aprobado}
                  inf2Aprobado={inf2Aprobado}
                  inf3Aprobado={inf3Aprobado}
                  diasTranscurridos={138}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Tarjeta 1: Informe 90 días */}
                  <div className="p-4 rounded-xl border-2 bg-slate-50 border-slate-200 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Informe 1 (Mes 3)
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                          Plazo: 90 Días
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">Avance Inicial de Campo</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Conformidad Asesor: <strong className="text-emerald-700">{inf1?.conformidad_asesor}</strong>
                      </p>
                    </div>

                    <PdfUploadPreview
                      label="Cargar Informe 1 (90d)"
                      currentFileName={inf1?.archivo_url ? 'Informe_Parcial_1_90d_UNDC.pdf' : ''}
                      currentFileUrl={inf1?.archivo_url}
                      onFileUploaded={(name, url) => handleSubirInformeParcial(1, name, url)}
                      defaultSimulatedFile="Informe_Parcial_1_90d_UNDC.pdf"
                    />
                  </div>

                  {/* Tarjeta 2: Informe 180 días */}
                  <div className={`p-4 rounded-xl border-2 flex flex-col justify-between space-y-3 ${
                    inf1Aprobado ? 'bg-slate-50 border-slate-200' : 'bg-slate-100 border-slate-300 opacity-80'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Informe 2 (Mes 6)
                        </span>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.2 rounded">
                          Plazo: 180 Días
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">Análisis y Resultados Parciales</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Conformidad Asesor: <strong className="text-blue-700">{inf2?.conformidad_asesor}</strong>
                      </p>
                    </div>

                    <PdfUploadPreview
                      label="Cargar Informe 2 (180d)"
                      currentFileName={inf2?.archivo_url ? 'Informe_Parcial_2_180d_UNDC.pdf' : ''}
                      currentFileUrl={inf2?.archivo_url}
                      isLocked={!inf1Aprobado}
                      lockMessage="Requiere conformidad del Informe 1"
                      onFileUploaded={(name, url) => handleSubirInformeParcial(2, name, url)}
                      defaultSimulatedFile="Informe_Parcial_2_180d_UNDC.pdf"
                    />
                  </div>

                  {/* Tarjeta 3: Informe 270 días */}
                  <div className={`p-4 rounded-xl border-2 flex flex-col justify-between space-y-3 ${
                    inf2Aprobado ? 'bg-slate-50 border-slate-200' : 'bg-slate-100 border-slate-300 opacity-80'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          Informe 3 (Mes 9)
                        </span>
                        <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.2 rounded">
                          Plazo: 270 Días
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">Resultados Finales y Conclusiones</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Conformidad Asesor: <strong className="text-purple-700">{inf3?.conformidad_asesor}</strong>
                      </p>
                    </div>

                    <PdfUploadPreview
                      label="Cargar Informe 3 (270d)"
                      currentFileName={inf3?.archivo_url ? 'Informe_Parcial_3_270d_UNDC.pdf' : ''}
                      currentFileUrl={inf3?.archivo_url}
                      isLocked={!inf2Aprobado}
                      lockMessage="Requiere conformidad del Informe 2"
                      onFileUploaded={(name, url) => handleSubirInformeParcial(3, name, url)}
                      defaultSimulatedFile="Informe_Parcial_3_270d_UNDC.pdf"
                    />
                  </div>
                </div>
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T7: Cargar Informe Final de Tesis */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t7' && (
            <FlujoActividadCard
              id="paso-t7"
              metadatos={{
                pasoCodigo: 'Paso T7',
                tipo: 'Gestión',
                fase: 'Solicitud',
                actividad: 'Cargar Informe Final de Tesis',
                descripcion:
                  'Subida de la tesis completa en formato PDF a la Plataforma Institucional, verificando que cuente con la firma y visto bueno del asesor.',
                responsable: 'Tesista',
                recursoRegla: 'Plataforma Institucional / Desbloqueo tras Informe 3',
                estado: (sustentacion.aptitud_jurado === 'NO_APTO' || (sustentacion.observaciones_aptitud && sustentacion.observaciones_aptitud.length > 0)) ? 'OBSERVADO' : informeFinalSubido ? 'COMPLETADO' : 'PENDIENTE'
              }}
            >
              <div className="space-y-4">
                {/* BUCLE 3: Subsanación de Observaciones al Informe Final */}
                {(sustentacion.aptitud_jurado === 'NO_APTO' || (sustentacion.observaciones_aptitud && sustentacion.observaciones_aptitud.length > 0)) && (
                  <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-xl space-y-3 animate-in fade-in">
                    <div className="flex items-center gap-2 font-black text-rose-700 text-xs uppercase">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>PLIEGO DE OBSERVACIONES DEL JURADO EVALUADOR (ETAPA 5)</span>
                    </div>
                    <p className="text-xs text-rose-900 leading-relaxed">
                      <strong>Observaciones:</strong> {sustentacion.observaciones_aptitud?.join('; ') || 'Se requiere subsanar observaciones de contenido antes de autorizar la sustentación.'}
                    </p>

                    <div className="pt-2">
                      <PdfUploadPreview
                        label="Cargar Tesis Subsanada en PDF"
                        currentFileName={archivoTesisSubsanada}
                        onFileUploaded={(name) => {
                          setArchivoTesisSubsanada(name);
                          showFeedback('Tesis subsanada cargada exitosamente. Visto bueno del asesor registrado y remitido al Jurado.');
                        }}
                        defaultSimulatedFile="Tesis_Subsanada_Levantamiento_Firmado_2026.pdf"
                      />
                    </div>
                  </div>
                )}

                <PdfUploadPreview
                  label="Informe Final de Tesis Completo (PDF con V°B° Asesor)"
                  currentFileName={archivoInformeFinal}
                  currentFileUrl="/docs/informes/Informe_Final_Tesis_UNDC_Carlos_Mendoza.pdf"
                  isLocked={!inf3Aprobado}
                  lockMessage="Requisito Reglamentario: Debe contar con la aprobación del 3er Informe Parcial (270 días) para habilitar el Informe Final."
                  onFileUploaded={(name) => {
                    setArchivoInformeFinal(name);
                    setInformeFinalSubido(true);
                    showFeedback('Informe Final de Tesis cargado satisfactoriamente.');
                  }}
                  helperText="Archivo oficial para dictamen de aptitud por el Jurado Evaluador."
                  defaultSimulatedFile="Informe_Final_Tesis_UNDC_Carlos_Mendoza.pdf"
                />
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T8: Solicitar sustentación y pago de tasas */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t8' && (
            <FlujoActividadCard
              id="paso-t8"
              metadatos={{
                pasoCodigo: 'Paso T8',
                tipo: 'Gestión',
                fase: 'Recepción',
                actividad: 'Solicitar sustentación y adjuntar tasas',
                descripcion:
                  'Una vez notificada la aptitud unánime por el jurado evaluador, el tesista adjunta el recibo de pago de tasas de sustentación y solicita formalmente la fecha de defensa.',
                responsable: 'Tesista',
                recursoRegla: 'Correo Electrónico / Banco de la Nación',
                estado: tasasAdjuntadas ? 'COMPLETADO' : 'EN_CURSO'
              }}
            >
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Comprobante de Pago de Tasas: <span className="font-mono text-emerald-700 font-bold">{reciboTasas}</span> (Banco de la Nación)
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Concepto: Derecho de Sustentación y Grado Académico • Validado STD: <strong className="text-emerald-700">CONFORME</strong>
                    </p>
                  </div>

                  <PdfUploadPreview
                    label="Voucher de Pago Banco de la Nación (PDF/Comprobante)"
                    currentFileName="Voucher_BN_Tasas_Sustentacion_2026.pdf"
                    onFileUploaded={(name) => {
                      setTasasAdjuntadas(true);
                      showFeedback(`Comprobante ${name} validado y derivado a Decanato para RD de sustentación.`);
                    }}
                    defaultSimulatedFile="Voucher_BN_Tasas_Sustentacion_2026.pdf"
                  />
                </div>
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T9: Sustentación y Corrección de observaciones */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t9' && (
            <FlujoActividadCard
              id="paso-t9"
              metadatos={{
                pasoCodigo: 'Paso T9',
                tipo: 'Gestión',
                fase: 'Ejecución / Subsanación',
                actividad: 'Realizar sustentación pública y Corregir observaciones',
                descripcion:
                  'Visualización de la calificación oficial en el Acta de Sustentación (nota y mención) y envío del ejemplar final con las observaciones levantadas firmadas por los jurados.',
                responsable: 'Tesista',
                recursoRegla: 'Acta de Sustentación / Correo Electrónico',
                estado: 'COMPLETADO'
              }}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Calificación del Jurado</span>
                    <p className="text-2xl font-black text-undc-primary mt-0.5">{sustentacion.nota_acta} / 20</p>
                    <span className="text-[10px] text-slate-500 font-medium">Nota Vigesimal Oficial</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Mención Cualitativa</span>
                    <p className="text-xs font-black text-emerald-700 mt-1 uppercase">Aprobado con Excelencia</p>
                    <span className="text-[10px] text-slate-500 font-medium">Unánime (Cum Laude)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Hoja de Conformidad</span>
                    <p className="text-xs font-black text-slate-800 mt-1">3/3 Jurados Firmantes</p>
                    <span className="text-[10px] text-emerald-600 font-bold">Levantamiento Aprobado</span>
                  </div>
                </div>

                <PdfUploadPreview
                  label="Hoja de Conformidad de Levantamiento de Observaciones (Firmada por Jurados)"
                  currentFileName="Hoja_Conformidad_Observaciones_Sustentacion_Firmada.pdf"
                  onFileUploaded={() => showFeedback('Hoja de conformidad verificada.')}
                  defaultSimulatedFile="Hoja_Conformidad_Observaciones_Sustentacion_Firmada.pdf"
                />
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}

          {/* ========================================================================= */}
          {/* PASO T10: Inclusión en repositorio institucional y constancia */}
          {/* ========================================================================= */}
          {activeStepId === 'paso-t10' && (
            <FlujoActividadCard
              id="paso-t10"
              metadatos={{
                pasoCodigo: 'Paso T10',
                tipo: 'Gestión',
                fase: 'Solicitud',
                actividad: 'Solicitar inclusión en repositorio y constancias finales',
                descripcion:
                  'Solicitud formal de publicación en el repositorio institucional de la UNDC (ALICIA / RENATI / SUNEDU) y descarga de las constancias finales para la titulación.',
                responsable: 'Tesista',
                recursoRegla: 'Correo Electrónico / Mesa de Partes',
                estado: 'COMPLETADO'
              }}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Handle / URI ALICIA</span>
                    <p className="font-mono text-xs font-bold text-undc-primary mt-0.5">https://repositorio.undc.edu.pe/handle/undc/10482</p>
                    <span className="text-[10px] text-slate-500 font-medium">Código ORCID: {orcid}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Palabras Clave (Keywords)</span>
                    <p className="text-xs font-semibold text-slate-800 mt-0.5">{keywords}</p>
                    <span className="text-[10px] text-emerald-700 font-bold">Cosechado por SUNEDU/RENATI</span>
                  </div>
                </div>

                <PdfUploadPreview
                  label="Constancia de Autorización para Publicación en Repositorio (PDF)"
                  currentFileName="Constancia_Autorizacion_Repositorio_UNDC.pdf"
                  onFileUploaded={() => showFeedback('Constancia de depósito validada.')}
                  defaultSimulatedFile="Constancia_Autorizacion_Repositorio_UNDC.pdf"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => alert('Descargando Constancia_Repositorio_UNDC_2026.pdf')}
                      className="px-3.5 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Constancia de Repositorio (ALICIA)</span>
                    </button>
                    <button
                      onClick={() => alert('Descargando Constancia_Entrega_Final_Titulacion.pdf')}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Constancia de Entrega Final</span>
                    </button>
                  </div>

                  <span className="text-[11px] font-black text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                    ✓ Trámite de Titulación Culminado
                  </span>
                </div>
              </div>
              {renderBottomNavigationBar()}
            </FlujoActividadCard>
          )}
        </div>
      )}

      {/* Modales Compartidos */}
      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        tipo={modalTipo}
        data={miExpediente}
      />

      <SolicitudUsuarioGedipiModal
        isOpen={solicitudModalOpen}
        onClose={() => setSolicitudModalOpen(false)}
        onSuccess={() => {
          setSolicitudModalOpen(false);
          showFeedback('Solicitud de usuario enviada a la Unidad de Investigación.');
        }}
      />
    </div>
  );
};
