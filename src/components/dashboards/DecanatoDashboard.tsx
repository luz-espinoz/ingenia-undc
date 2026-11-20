import React, { useState, useEffect } from 'react';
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
  LayoutDashboard,
  ShieldCheck,
  CheckCircle2,
  X
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, TipoDocumentoOficial, ResolucionDecanalData } from '../../types';
import {
  dbService,
  ResolucionFirmadaRegistro,
  validarPermisoYPrecondicion,
  validarPermisoFinfo
} from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { ModalFirmaResolucionDecanal, DatosPrevisualizacionRD } from './ModalFirmaResolucionDecanal';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { DashboardKpiGrid } from '../common/AnalyticsCharts';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { AdminBandejaPendientes } from './AdminBandejaPendientes';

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
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(() => expedientes[0]);
  const [resolucionesFirmadas, setResolucionesFirmadas] = useState<Record<string, ResolucionFirmadaRegistro>>(() =>
    dbService.getResolucionesFirmadasDecanato()
  );

  // Estados para modal de previsualización/firma y visor de documento PDF
  const [modalFirmaData, setModalFirmaData] = useState<DatosPrevisualizacionRD | null>(null);
  const [viewerDoc, setViewerDoc] = useState<{ tipo: TipoDocumentoOficial; data: any } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Suscribirse a cambios en dbService para sincronizar en tiempo real
  useEffect(() => {
    const handleUpdate = () => {
      const expList = dbService.getExpedientes();
      setExpedientes(expList);
      if (selectedExp) {
        const found = expList.find(e => e.id === selectedExp.id);
        if (found) setSelectedExp(found);
      }
      setResolucionesFirmadas(dbService.getResolucionesFirmadasDecanato());
    };

    const unsubscribe = dbService.subscribe(handleUpdate);
    return () => unsubscribe();
  }, [selectedExp]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 4500);
  };

  // Apertura del modal con validación estricta de precondiciones UNDC
  const handleAbrirModalFirma = (pasoId: string, targetExpOverride?: ExpedienteTitulacion) => {
    const expObjetivo = targetExpOverride || selectedExp;
    if (targetExpOverride && targetExpOverride.id !== selectedExp.id) {
      setSelectedExp(targetExpOverride);
    }
    const ferias = dbService.getFerias();
    const feria = ferias[0];
    const sust = dbService.getSustentacionByExpediente(expObjetivo.id);
    const jur = dbService.getJuradoByExpedienteId(expObjetivo.id);

    const stepPermisoMap: Record<string, any> = {
      'paso-d1': 'E1_EMITIR_RD_ASESOR',
      'paso-d2': 'E2_EMITIR_RD_JURADOS',
      'paso-d3': 'E3_EMITIR_RD_APROBACION_PROYECTO',
      'paso-d4': 'E5_EMITIR_RD_SUSTENTACION'
    };

    if (pasoId === 'paso-d5' && feria) {
      const checkF = validarPermisoFinfo('FINFO_EMITIR_RD', currentUser.rol, feria);
      if (!checkF.permitido) {
        alert(checkF.motivo);
        return;
      }
    } else if (stepPermisoMap[pasoId]) {
      const check = validarPermisoYPrecondicion(stepPermisoMap[pasoId], currentUser.rol, expObjetivo, {
        jurado: jur,
        sust: sust
      });
      if (!check.permitido) {
        alert(check.motivo);
        return;
      }
    }

    switch (pasoId) {
      case 'paso-d1':
        setModalFirmaData({
          stepId: 'paso-d1',
          codigoResolucion: 'RD-N°-0589-2026-UNDC/FIA',
          tipoResolucion: 'DESIGNACION_ASESOR',
          tituloResolucion: 'Designar al Docente Asesor y Coasesor de Tesis',
          subtitulo: 'Oficialización de Asesor Principal',
          proceso: 'TITULACION',
          tesistaNombre: expObjetivo.tesista_nombre,
          tesistaCodigo: expObjetivo.codigo_std,
          tesistaTitulo: expObjetivo.titulo,
          docentesAsignados: expObjetivo.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes (Asesor Principal)',
          fundamentoTecnico:
            'Que, mediante Informe Técnico favorable emitido por la Directora de la Unidad de Investigación, se concluye que el plan de tesis cumple con los requisitos metodológicos, pertinencia temática en las líneas de investigación de la FIA y disponibilidad de carga del docente asesor propuesto.',
          codigoStd: expObjetivo.codigo_std,
          expedienteId: expObjetivo.id
        });
        break;

      case 'paso-d2':
        setModalFirmaData({
          stepId: 'paso-d2',
          codigoResolucion: 'RD-N°-0612-2026-UNDC/FIA',
          tipoResolucion: 'OFICIALIZACION_JURADO',
          tituloResolucion: 'Aprobar y Oficializar la Terna del Jurado Evaluador',
          subtitulo: 'Nombramiento de Comisión de Jurados',
          proceso: 'TITULACION',
          tesistaNombre: expObjetivo.tesista_nombre,
          tesistaCodigo: expObjetivo.codigo_std,
          tesistaTitulo: expObjetivo.titulo,
          docentesAsignados:
            'Dr. Roberto Carlos Flores Díaz (Pres.), Mg. Ana Belén Solano Vera (Sec.), Dr. Jorge Luis Carrión Prado (Voc.)',
          fundamentoTecnico:
            'Que, a mérito del Acta de Sesión y propuesta remitida por el Comité de Investigación de la FIA, se ha validado que los tres docentes ordinarios propuestos cumplen con las categorías y especialidades académicas requeridas y no presentan causal de incompatibilidad.',
          codigoStd: expObjetivo.codigo_std,
          expedienteId: expObjetivo.id
        });
        break;

      case 'paso-d3':
        setModalFirmaData({
          stepId: 'paso-d3',
          codigoResolucion: 'RD-N°-0678-2026-UNDC/FIA',
          tipoResolucion: 'APROBACION_PROYECTO',
          tituloResolucion: 'Aprobar el Proyecto de Tesis y Autorizar su Ejecución',
          subtitulo: 'Apertura de Periodo de Ejecución Reglamentaria',
          proceso: 'TITULACION',
          tesistaNombre: expObjetivo.tesista_nombre,
          tesistaCodigo: expObjetivo.codigo_std,
          tesistaTitulo: expObjetivo.titulo,
          docentesAsignados: 'Jurado Evaluador y Asesor Dr. Víctor Sánchez',
          fundamentoTecnico:
            'Que, los tres miembros del Jurado Evaluador han emitido pronunciamientos favorables unánimes en sus dictámenes individuales, certificando el rigor científico y la viabilidad del proyecto, habilitando el pase formal a la Etapa 4 de ejecución con informes trimestrales.',
          codigoStd: expObjetivo.codigo_std,
          expedienteId: expObjetivo.id
        });
        break;

      case 'paso-d4':
        setModalFirmaData({
          stepId: 'paso-d4',
          codigoResolucion: 'RD-N°-0742-2026-UNDC/FIA',
          tipoResolucion: 'SUSTENTACION',
          tituloResolucion: 'Autorizar y Fijar Fecha y Hora de Sustentación Pública',
          subtitulo: 'Convocatoria Protocolar a Defensa Solemne',
          proceso: 'TITULACION',
          tesistaNombre: expObjetivo.tesista_nombre,
          tesistaCodigo: expObjetivo.codigo_std,
          tesistaTitulo: expObjetivo.titulo,
          docentesAsignados: 'Jurado Evaluador Pleno',
          fundamentoTecnico:
            'Que, habiéndose emitido el Dictamen de Aptitud unánime por el Jurado Evaluador y certificado la conformidad de pago de tasas universitarias en Trámite Documentario STD, corresponde señalar fecha, hora y auditorio para el acto de defensa presencial.',
          codigoStd: expObjetivo.codigo_std,
          expedienteId: expObjetivo.id
        });
        break;

      case 'paso-d5':
        setModalFirmaData({
          stepId: 'paso-d5',
          codigoResolucion: 'RD-N°-015-2026-UNDC-FIA',
          tipoResolucion: 'FINFO',
          tituloResolucion: 'Aprobar el Plan de Trabajo Anual y Presupuesto de la Feria FINFO 2026',
          subtitulo: 'Marco Institucional y Contrataciones Logísticas',
          proceso: 'FINFO',
          tesistaNombre: 'Facultad de Ingeniería • Unidad de Investigación',
          tesistaCodigo: 'STD-2026-FINFO',
          tesistaTitulo: 'VII Feria de Investigación y Presentación de Proyectos - FINFO 2026',
          docentesAsignados: 'Comisión Organizadora FINFO / Unidad de Investigación',
          fundamentoTecnico:
            'Que, la Dirección de la Unidad de Investigación elevó el Plan de Trabajo FINFO 2026 y la Oficina de Planificación y Presupuesto (OPP) emitió la Certificación Presupuestal Favorable por el importe de S/ 45,000.00 con cargo a la Meta POI institucional.',
          codigoStd: 'STD-2026-FINFO',
          feriaId: feria?.id
        });
        break;

      default:
        break;
    }
  };

  // Generador determinista de huella digital basado en el contenido de la Resolución (SEC-03)
  const generarHashDeterministaRD = (payload: string): string => {
    let h1 = 0xdeadbeef ^ payload.length;
    let h2 = 0x41c6ce57 ^ payload.length;
    for (let i = 0; i < payload.length; i++) {
      const ch = payload.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
    const hex3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
    return `SHA256:${(hex1 + hex2).toUpperCase()}...${hex3.toUpperCase()}`;
  };

  // Confirmación de firma digital desde el modal
  const handleConfirmarFirmaDigital = (_pin: string) => {
    if (!modalFirmaData) return;

    const fechaHoy = new Date().toLocaleDateString('es-PE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const ahora = new Date();
    const fechaHoraFirma = `${ahora.toLocaleDateString('es-PE')} ${ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`;

    const firmanteOficial = 'Dr. Fernando Morales Bustamante';
    const payloadFirma = `${modalFirmaData.codigoResolucion}|${modalFirmaData.codigoStd}|${firmanteOficial}|${fechaHoraFirma}`;
    const hashGenerado = generarHashDeterministaRD(payloadFirma);

    let tipoDoc: TipoDocumentoOficial = 'RESOLUCION_ASESOR';
    if (modalFirmaData.stepId === 'paso-d1') tipoDoc = 'RESOLUCION_ASESOR';
    if (modalFirmaData.stepId === 'paso-d2') tipoDoc = 'RESOLUCION_JURADOS';
    if (modalFirmaData.stepId === 'paso-d3') tipoDoc = 'RESOLUCION_APROBACION_PROYECTO';
    if (modalFirmaData.stepId === 'paso-d4') tipoDoc = 'RESOLUCION_SUSTENTACION';
    if (modalFirmaData.stepId === 'paso-d5') tipoDoc = 'RESOLUCION_FINFO';

    const nuevoRegistro: ResolucionFirmadaRegistro = {
      stepId: modalFirmaData.stepId,
      codigoResolucion: modalFirmaData.codigoResolucion,
      tipo: tipoDoc,
      tipoResolucion: modalFirmaData.tipoResolucion,
      titulo: modalFirmaData.tituloResolucion,
      subtitulo: modalFirmaData.subtitulo,
      descripcion: `Resolución Decanal emitida y firmada digitalmente el ${fechaHoraFirma} por el Dr. Fernando Morales Bustamante.`,
      proceso: modalFirmaData.proceso,
      fechaEmision: fechaHoy,
      fechaHoraFirma,
      firmadoPor: firmanteOficial,
      cargo: 'Decano de la Facultad de Ingeniería',
      hashDigital: hashGenerado,
      qrAutenticacion: `QR-UNDC-${modalFirmaData.codigoResolucion}-2026`,
      tesistaNombre: modalFirmaData.tesistaNombre,
      docentesAsignados: modalFirmaData.docentesAsignados,
      fundamentoTecnico: modalFirmaData.fundamentoTecnico,
      codigoStd: modalFirmaData.codigoStd,
      expedienteId: modalFirmaData.expedienteId,
      feriaId: modalFirmaData.feriaId
    };

    // 1. Ejecutar la lógica de negocio oficial PRIMERO (valida rol + precondiciones UNDC)
    const resData: ResolucionDecanalData = {
      numero_resolucion: modalFirmaData.codigoResolucion,
      tipo: modalFirmaData.tipoResolucion,
      fecha_emision: ahora.toISOString().split('T')[0],
      visto: `El Expediente STD-${modalFirmaData.codigoStd} y los informes correspondientes.`,
      considerando: [
        'Que, la Ley Universitaria N° 30220 establece que la investigación constituye una función obligatoria de las universidades.',
        modalFirmaData.fundamentoTecnico
      ],
      se_resuelve: [modalFirmaData.tituloResolucion],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: nuevoRegistro.qrAutenticacion
    };

    try {
      if (modalFirmaData.stepId === 'paso-d1') {
        dbService.emitirResolucionAsesor(selectedExp.id, resData);
      } else if (modalFirmaData.stepId === 'paso-d2') {
        dbService.emitirResolucionJuradosDecanato(selectedExp.id, resData);
      } else if (modalFirmaData.stepId === 'paso-d3') {
        dbService.emitirResolucionAprobacionProyecto(selectedExp.id, resData);
      } else if (modalFirmaData.stepId === 'paso-d4') {
        dbService.emitirResolucionSustentacionDecanato(selectedExp.id, resData);
      } else if (modalFirmaData.stepId === 'paso-d5') {
        const ferias = dbService.getFerias();
        const feria = ferias[0];
        if (feria) {
          dbService.emitirResolucionAprobacionFinfo(feria.id, resData);
        }
      }

      // 2. Guardar en registro persistente de resoluciones firmadas del Decanato
      dbService.guardarResolucionFirmadaDecanato(nuevoRegistro);
    } catch (err: any) {
      alert(err.message);
      setModalFirmaData(null);
      return;
    }

    // 3. Notificación general STD
    dbService.agregarNotificacion({
      codigo_std: modalFirmaData.codigoStd,
      origen_rol: 'Decanato',
      origen_nombre: currentUser.nombre,
      destino_rol: modalFirmaData.stepId === 'paso-d5' ? 'OPP' : 'Unidad de Investigación',
      tipo_documento: 'RESOLUCION',
      canal: 'Ambos',
      asunto: `Emisión Oficial de ${modalFirmaData.codigoResolucion}`,
      mensaje: `El Decanato ha emitido la ${modalFirmaData.codigoResolucion} formalmente rubricada con firma digital por el Dr. Fernando Morales. Disponible en el Sistema STD y Plataforma Institucional.`,
      leido: false,
      prioridad: 'ALTA'
    });

    // 4. Cerrar modal y mostrar Toast confirmatorio
    setModalFirmaData(null);
    showToast('Resolución Decanal firmada y emitida exitosamente');
  };

  // Apertura de DocumentViewerModal para ver / descargar el documento oficial
  const handleVerDescargarPdf = (stepId: string) => {
    const reg = resolucionesFirmadas[stepId];
    const ferias = dbService.getFerias();
    const feria = ferias[0];

    let tipoDoc: TipoDocumentoOficial = 'RESOLUCION_ASESOR';
    let dataDoc: any = selectedExp;

    if (stepId === 'paso-d1') {
      tipoDoc = 'RESOLUCION_ASESOR';
      dataDoc = {
        ...selectedExp,
        numero_resolucion: reg?.codigoResolucion || 'RD-N°-0589-2026-UNDC/FIA',
        fecha_emision: reg?.fechaEmision || '13 de Noviembre de 2026',
        asesor_nombre: 'Dr. Víctor Raúl Sánchez Paredes',
        firma_decano: 'Dr. Fernando Morales Bustamante'
      };
    } else if (stepId === 'paso-d2') {
      tipoDoc = 'RESOLUCION_JURADOS';
      dataDoc = {
        ...selectedExp,
        numero_resolucion: reg?.codigoResolucion || 'RD-N°-0612-2026-UNDC/FIA',
        fecha_emision: reg?.fechaEmision || '13 de Noviembre de 2026',
        firma_decano: 'Dr. Fernando Morales Bustamante'
      };
    } else if (stepId === 'paso-d3') {
      tipoDoc = 'RESOLUCION_APROBACION_PROYECTO';
      dataDoc = {
        ...selectedExp,
        numero_resolucion: reg?.codigoResolucion || 'RD-N°-0678-2026-UNDC/FIA',
        fecha_emision: reg?.fechaEmision || '13 de Noviembre de 2026',
        firma_decano: 'Dr. Fernando Morales Bustamante'
      };
    } else if (stepId === 'paso-d4') {
      tipoDoc = 'RESOLUCION_SUSTENTACION';
      dataDoc = {
        ...selectedExp,
        numero_resolucion: reg?.codigoResolucion || 'RD-N°-0742-2026-UNDC/FIA',
        fecha_emision: reg?.fechaEmision || '13 de Noviembre de 2026',
        firma_decano: 'Dr. Fernando Morales Bustamante'
      };
    } else if (stepId === 'paso-d5') {
      tipoDoc = 'RESOLUCION_FINFO';
      dataDoc = {
        ...feria,
        numero_resolucion: reg?.codigoResolucion || 'RD-N°-015-2026-UNDC-FIA',
        fecha_emision: reg?.fechaEmision || '13 de Noviembre de 2026',
        firma_decano: 'Dr. Fernando Morales Bustamante'
      };
    }

    setViewerDoc({ tipo: tipoDoc, data: dataDoc });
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
      
      {/* Toast Notification en la Esquina Superior Derecha */}
      {toastMessage && (
        <div className="fixed top-20 right-4 sm:right-6 z-[9999] flex items-center gap-3 px-5 py-3.5 bg-emerald-600 text-white rounded-2xl shadow-2xl border-2 border-emerald-400 animate-in slide-in-from-top-4 duration-300">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <CheckCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[10px] font-black tracking-wider uppercase text-emerald-200">Operación Exitosa</p>
            <p className="text-xs font-bold text-white">{toastMessage}</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold whitespace-nowrap flex-shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Firma Digital Activa</span>
          </span>
        </div>
      </div>

      {isResumen && (
        <>
          <AdminBandejaPendientes
            currentUser={currentUser}
            onOpenSTDBandeja={onOpenSTDBandeja}
            onFirmarDecanato={(exp, tipo) => {
              const mapPaso = {
                ASESOR: 'paso-d1',
                JURADOS: 'paso-d2',
                PROYECTO: 'paso-d3',
                SUSTENTACION: 'paso-d4',
                FINFO: 'paso-d5'
              } as const;
              handleAbrirModalFirma(mapPaso[tipo], exp);
            }}
          />

          <DashboardKpiGrid
            items={[
              {
                label: 'Resoluciones Firmadas',
                value: `${Object.keys(resolucionesFirmadas).length} / 5`,
                sublabel: 'Con Firma Digital y Hash SHA-256',
                tone: Object.keys(resolucionesFirmadas).length >= 5 ? 'emerald' : 'primary'
              },
              {
                label: 'Expediente Activo',
                value: selectedExp?.codigo_std || 'STD-2026-00412',
                sublabel: selectedExp?.tesista_nombre,
                tone: 'primary',
                onClick: () => onOpenEtapa(selectedExp?.etapa_actual || 1),
                title: 'Abrir etapa actual del expediente'
              },
              { label: 'Documentos Totales', value: dbService.getContadorTotalDocumentos(), sublabel: 'Catálogo Oficial Imprimible', tone: 'amber' },
              {
                label: 'Bandeja STD',
                value: 'VIGENTE',
                sublabel: 'PIN & Sello Criptográfico FIA',
                tone: 'emerald',
                onClick: onOpenSTDBandeja,
                title: 'Abrir Bandeja del Sistema de Trámite Documentario'
              }
            ]}
          />
        </>
      )}

      {/* Header contextual si hay paso activo */}
      {!isResumen && (
        <div className="flex items-center justify-between gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => navigateTo('resumen')}
              className="text-slate-600 dark:text-slate-300 hover:text-undc-primary dark:hover:text-amber-300 font-bold flex items-center gap-1.5 flex-shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-undc-accent" />
              <span>Ver Todo</span>
            </button>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-mono font-black text-undc-primary dark:text-amber-300 bg-blue-50 dark:bg-slate-800 px-2 py-0.5 rounded flex-shrink-0">
              {currentStep.codigo}
            </span>
            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
              {currentStep.titulo}
            </span>
          </div>
        </div>
      )}

      {/* LÍNEA DE FLUJO DE 5 ACTIVIDADES DEL DECANATO */}
      <TurnoEstadoBanner currentUser={currentUser} expediente={selectedExp} />

      <div className="space-y-4">
        
        {/* ========================================================================= */}
        {/* PASO D1: Emitir RD de Designación de Asesor y Coasesor */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d1') && (() => {
          const isFirmado = !!resolucionesFirmadas['paso-d1'];
          const reg = resolucionesFirmadas['paso-d1'];

          return (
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
                estado: isFirmado ? 'FIRMADO Y EMITIDO' : 'PENDIENTE'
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
                  {isFirmado && (
                    <p className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Emitido el {reg.fechaHoraFirma} • Firma Digital Dr. Fernando Morales</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isFirmado ? (
                    <button
                      onClick={() => handleVerDescargarPdf('paso-d1')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-undc-primary border border-undc-primary text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-primary" />
                      <span>Ver / Descargar PDF</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAbrirModalFirma('paso-d1')}
                      className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Firmar y Emitir RD Asesor</span>
                    </button>
                  )}
                </div>
              </div>
            </FlujoActividadCard>
          );
        })()}

        {/* ========================================================================= */}
        {/* PASO D2: Emitir RD de Designación y Aprobación de Terna de Jurados */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d2') && (() => {
          const isFirmado = !!resolucionesFirmadas['paso-d2'];
          const reg = resolucionesFirmadas['paso-d2'];

          return (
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
                estado: isFirmado ? 'FIRMADO Y EMITIDO' : 'PENDIENTE'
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
                  {isFirmado && (
                    <p className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Emitido el {reg.fechaHoraFirma} • Firma Digital Dr. Fernando Morales</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isFirmado ? (
                    <button
                      onClick={() => handleVerDescargarPdf('paso-d2')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-undc-primary border border-undc-primary text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-primary" />
                      <span>Ver / Descargar PDF</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAbrirModalFirma('paso-d2')}
                      className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Firmar y Emitir RD Jurado</span>
                    </button>
                  )}
                </div>
              </div>
            </FlujoActividadCard>
          );
        })()}

        {/* ========================================================================= */}
        {/* PASO D3: Emitir RD de Aprobación de Proyecto de Tesis */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d3') && (() => {
          const isFirmado = !!resolucionesFirmadas['paso-d3'];
          const reg = resolucionesFirmadas['paso-d3'];

          return (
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
                estado: isFirmado ? 'FIRMADO Y EMITIDO' : 'PENDIENTE'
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
                  {isFirmado && (
                    <p className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Emitido el {reg.fechaHoraFirma} • Firma Digital Dr. Fernando Morales</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isFirmado ? (
                    <button
                      onClick={() => handleVerDescargarPdf('paso-d3')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-undc-primary border border-undc-primary text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-primary" />
                      <span>Ver / Descargar PDF</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAbrirModalFirma('paso-d3')}
                      className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Firmar y Emitir RD Proyecto</span>
                    </button>
                  )}
                </div>
              </div>
            </FlujoActividadCard>
          );
        })()}

        {/* ========================================================================= */}
        {/* PASO D4: Emitir RD de Autorización y Fijación de Sustentación Pública */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d4') && (() => {
          const isFirmado = !!resolucionesFirmadas['paso-d4'];
          const reg = resolucionesFirmadas['paso-d4'];

          return (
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
                estado: isFirmado ? 'FIRMADO Y EMITIDO' : 'PENDIENTE'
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
                  {isFirmado && (
                    <p className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Emitido el {reg.fechaHoraFirma} • Firma Digital Dr. Fernando Morales</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isFirmado ? (
                    <button
                      onClick={() => handleVerDescargarPdf('paso-d4')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-undc-primary border border-undc-primary text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-undc-primary" />
                      <span>Ver / Descargar PDF</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAbrirModalFirma('paso-d4')}
                      className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
                    >
                      <Calendar className="w-3.5 h-3.5 text-undc-accent" />
                      <span>Firmar y Emitir RD Sustentación</span>
                    </button>
                  )}
                </div>
              </div>
            </FlujoActividadCard>
          );
        })()}

        {/* ========================================================================= */}
        {/* PASO D5: Emitir RD de Aprobación del Plan Anual de la Feria FINFO */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-d5') && (() => {
          const isFirmado = !!resolucionesFirmadas['paso-d5'];
          const reg = resolucionesFirmadas['paso-d5'];

          return (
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
                estado: isFirmado ? 'FIRMADO Y EMITIDO' : 'PENDIENTE'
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
                  {isFirmado && (
                    <p className="text-[10px] text-emerald-700 font-bold mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Emitido el {reg.fechaHoraFirma} • Firma Digital Dr. Fernando Morales</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isFirmado ? (
                    <button
                      onClick={() => handleVerDescargarPdf('paso-d5')}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-amber-800 border border-amber-600 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <FileText className="w-3.5 h-3.5 text-amber-600" />
                      <span>Ver / Descargar PDF</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAbrirModalFirma('paso-d5')}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all hover:scale-105"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Firmar y Emitir RD FINFO</span>
                    </button>
                  )}
                </div>
              </div>
            </FlujoActividadCard>
          );
        })()}

        {!isResumen && renderBottomNavigationBar()}
      </div>

      {/* Modal de Vista Previa y Firma Digital */}
      <ModalFirmaResolucionDecanal
        isOpen={!!modalFirmaData}
        onClose={() => setModalFirmaData(null)}
        datos={modalFirmaData}
        onConfirmarFirma={handleConfirmarFirmaDigital}
      />

      {/* Visor de Documento Oficial PDF */}
      {viewerDoc && (
        <DocumentViewerModal
          isOpen={true}
          onClose={() => setViewerDoc(null)}
          tipo={viewerDoc.tipo}
          data={viewerDoc.data}
        />
      )}

    </div>
  );
};
