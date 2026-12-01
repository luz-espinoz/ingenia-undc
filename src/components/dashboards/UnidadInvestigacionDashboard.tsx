import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  FileCheck,
  Send,
  Scroll,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Search,
  Eye,
  Loader2,
  Upload,
  Download,
  FileEdit,
  Users,
  X
} from 'lucide-react';
import {
  DocumentoExpediente,
  ExpedienteTitulacion,
  SolicitudUsuarioApiItem,
  TramiteMesaPartesItem,
  Usuario
} from '../../types';
import {
  dbService,
  REQUISITOS_OBLIGATORIOS_ETAPA1,
  validarPermisoYPrecondicion
} from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { SolicitudesUsuarioUiPanel } from '../etapa1/SolicitudesUsuarioUiPanel';
import { GestionUsuariosUiPanel } from '../etapa1/GestionUsuariosUiPanel';
import { EmbeddedPdfPreview, EmbeddedPdfTabItem } from '../common/EmbeddedPdfPreview';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { emitAppToast } from '../common/ToastContainer';
import { AsignarAsesorModal, DocenteDisponibilidadItem } from './AsignarAsesorModal';
import { DesignarJuradosModal } from './DesignarJuradosModal';
import {
  DocumentoOficialEditorModal,
  TipoDocumentoOficialEditable
} from '../common/DocumentoOficialEditorModal';
import { downloadRealPdf } from '../../utils/pdfViewer';

interface UnidadInvestigacionDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenFinfo: (subseccion: 'ceplan' | 'siaf') => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

type UiSection =
  | 'ui-resumen'
  | 'ui-solicitudes-usuario'
  | 'ui-gestion-usuarios'
  | 'ui-revisar-requisitos'
  | 'ui-elevar-comite'
  | 'ui-todos-proyectos';

interface PrioritarioItem {
  id: string;
  codigo: string;
  solicitante: string;
  descripcion: string;
  diasRestantes: number;
  accionLabel: 'Crear cuenta' | 'Revisar expediente' | 'Designar Jurados' | 'Elevar a Decanato' | 'Ver RD y Notificar' | 'Notificar RD' | 'Emitir Doc. de Apto y Notificar' | 'Programar Fecha y Elevar a Decanato' | 'Confirmar Fecha y Habilitar Fase 6' | 'Consolidar y Elevar a Decanato' | 'Emitir Constancia Final';
  onAction: () => void;
}

function getDeadlineBadge(dias: number): { text: string; cls: string } {
  if (dias <= 3) {
    return {
      text: `${Math.max(1, dias)} días restantes`,
      cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
    };
  }
  if (dias <= 7) {
    return {
      text: `${dias} días restantes`,
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
    };
  }
  return {
    text: `${dias} días restantes`,
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
  };
}

function estimateDaysRemaining(dateIso?: string | null, totalSlaDays = 15): number {
  if (!dateIso) return 12;
  const parsed = new Date(dateIso).getTime();
  if (Number.isNaN(parsed)) return 10;
  const elapsedDays = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  return Math.max(1, totalSlaDays - Math.max(0, elapsedDays));
}

export const UnidadInvestigacionDashboard: React.FC<UnidadInvestigacionDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [solicitudesLive, setSolicitudesLive] = useState<SolicitudUsuarioApiItem[] | null>(null);
  const [dbVersion, setDbVersion] = useState(0);

  // Split-screen: expediente abierto para revisar requisitos
  const [revisandoExpId, setRevisandoExpId] = useState<string | null>(null);
  const [docsRevision, setDocsRevision] = useState<DocumentoExpediente[]>([]);
  const [tramitesRevision, setTramitesRevision] = useState<TramiteMesaPartesItem[]>([]);
  const [mostrarObservar, setMostrarObservar] = useState(false);
  const [motivoObservacion, setMotivoObservacion] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [asesorModalExp, setAsesorModalExp] = useState<ExpedienteTitulacion | null>(null);
  const [juradoModalExp, setJuradoModalExp] = useState<ExpedienteTitulacion | null>(null);
  const [revisandoRdExp, setRevisandoRdExp] = useState<ExpedienteTitulacion | null>(null);
  const [elevandoProyExp, setElevandoProyExp] = useState<ExpedienteTitulacion | null>(null);
  const [confirmandoSustExp, setConfirmandoSustExp] = useState<ExpedienteTitulacion | null>(null);
  const [fechaSustInput, setFechaSustInput] = useState('2026-12-10');
  const [horaSustInput, setHoraSustInput] = useState('10:00 AM');
  const [lugarSustInput, setLugarSustInput] = useState('Auditorio Central UNDC');
  const [modSustInput, setModSustInput] = useState<'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA'>('PRESENCIAL');
  const [editorDocUi, setEditorDocUi] = useState<{
    expediente: ExpedienteTitulacion;
    tipo: TipoDocumentoOficialEditable;
  } | null>(null);

  // Todos los proyectos: filtro + seguimiento individual
  const [filtroProyectos, setFiltroProyectos] = useState<'TODOS' | 'ESPERANDO_RD' | 'ACTIVOS' | 'CONCLUIDOS'>('TODOS');
  const [busquedaProyectos, setBusquedaProyectos] = useState('');
  const [verProyectoDetalle, setVerProyectoDetalle] = useState<ExpedienteTitulacion | null>(null);

  const section: UiSection = useMemo(() => {
    if (
      activeStepId === 'ui-solicitudes-usuario' ||
      activeStepId === 'ui-gestion-usuarios' ||
      activeStepId === 'ui-revisar-requisitos' ||
      activeStepId === 'ui-elevar-comite' ||
      activeStepId === 'ui-todos-proyectos'
    ) {
      return activeStepId;
    }
    return 'ui-resumen';
  }, [activeStepId]);

  const navigateSection = (target: UiSection) => {
    setVerProyectoDetalle(null);
    if (target !== 'ui-revisar-requisitos') {
      setRevisandoExpId(null);
    }
    onSelectStepId?.(target);
  };

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
      setDbVersion(v => v + 1);
    });
    return () => unsub();
  }, []);

  const loadSolicitudes = useCallback(async () => {
    try {
      const res = await proyectosApi.fetchSolicitudesUsuarioRol();
      if (res?.ok && Array.isArray(res.solicitudes)) {
        setSolicitudesLive(res.solicitudes);
      }
    } catch {
      // fallback local
    }
  }, []);

  useEffect(() => {
    void loadSolicitudes();
  }, [loadSolicitudes, dbVersion]);

  const revisandoExp = useMemo(
    () => (revisandoExpId ? expedientes.find(e => e.id === revisandoExpId) || null : null),
    [expedientes, revisandoExpId]
  );

  // Cargar documentos reales cuando se abre un expediente en vista dividida
  useEffect(() => {
    if (!revisandoExp) return;
    let mounted = true;
    setMostrarObservar(false);
    setMotivoObservacion('');
    setDocsRevision(dbService.ensureChecklistEtapa1(revisandoExp.id));
    setTramitesRevision(dbService.getTramitesMesaPartesPorExpediente(revisandoExp.id));

    proyectosApi
      .fetchProyectoExpediente(revisandoExp.id)
      .then(det => {
        if (!mounted || !det?.ok) return;
        if (Array.isArray(det.documentos_checklist) && det.documentos_checklist.length > 0) {
          setDocsRevision(det.documentos_checklist as DocumentoExpediente[]);
        }
        if (Array.isArray(det.tramites_mesa_partes)) {
          setTramitesRevision(det.tramites_mesa_partes);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [revisandoExp?.id]);

  // =========================================================================
  // CLASIFICACIÓN EN VIVO PARA LAS 4 TARJETAS KPI Y TABLA PRIORITARIA
  // =========================================================================
  const cuentasPorAprobarList = useMemo(() => {
    if (solicitudesLive !== null) {
      return solicitudesLive.filter(s => s.estado_flujo === 'DERIVADO_A_UI');
    }
    return dbService
      .getSolicitudesUsuario()
      .filter(s => s.estado_flujo === 'DERIVADO_A_UI' || (!s.estado_flujo && s.estado === 'PENDIENTE'))
      .map(s => ({
        id: s.id,
        codigo_std: s.codigo_std || s.id,
        dni_codigo: s.tesista_dni,
        nombres_apellidos: s.tesista_nombre,
        email_institucional: s.tesista_email,
        escuela_profesional: s.escuela_profesional,
        google_verificado: Boolean(s.google_verificado),
        sustento_pdf_url: s.sustento_pdf_url || s.documento_sustento_url || null,
        cargo_pdf_url: s.cargo_pdf_url || null,
        estado: s.estado,
        estado_flujo: s.estado_flujo || 'DERIVADO_A_UI',
        motivo_observacion: s.motivo_observacion || null,
        usuario_creado_id: s.usuario_creado_id || null,
        fecha_solicitud: s.fecha_solicitud
      })) as SolicitudUsuarioApiItem[];
  }, [solicitudesLive, dbVersion]);

  const expedientesPorRevisarReq = useMemo(() => {
    return expedientes.filter(exp => {
      if (exp.etapa_actual !== 1) return false;
      if (exp.informe_tecnico_data?.pronunciamiento === 'PROCEDENTE') return false;
      const docsExp = dbService.getDocumentosPorExpediente(exp.id);
      const extraDocs = docsExp.length > 0 || exp.requiere_checklist_etapa1 ? docsExp : undefined;
      return (
        exp.estado_std_etapa1 === 'DERIVADO_A_UI' ||
        validarPermisoYPrecondicion('E1_INFORME_TECNICO_ASESOR', 'Unidad de Investigación', exp, {
          documentos: extraDocs
        }).permitido
      );
    });
  }, [expedientes, dbVersion]);

  const expedientesPorElevarComite = useMemo(() => {
    return expedientes.filter(
      exp =>
        (exp.etapa_actual === 2 || exp.etapa_actual === 3) &&
        !exp.acta_comite_data &&
        !exp.resolucion_jurado_nro &&
        (exp.estado_eleccion_jurado === 'EN_UI' ||
          exp.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
          (exp.solicitud_jurado_fut_data?.derivado_a_ui &&
            exp.estado_eleccion_jurado !== 'EN_DECANATO_RD' &&
            exp.estado_eleccion_jurado !== 'JURADO_DESIGNADO'))
    );
  }, [expedientes]);

  const abrirModalDesignarJurado = (exp: ExpedienteTitulacion) => {
    setJuradoModalExp(exp);
  };

  const handleConfirmarTernaJuradoUi = async (payload: {
    presidente_id: string;
    secretario_id: string;
    vocal_id: string;
    accesitario_1_id?: string;
    accesitario_2_id?: string;
    numero_acta?: string;
  }) => {
    if (!juradoModalExp) return;
    setBusyActionId(juradoModalExp.id);
    try {
      await proyectosApi.elegirJuradoComite(juradoModalExp.id, {
        presidente_id: payload.presidente_id,
        secretario_id: payload.secretario_id,
        vocal_id: payload.vocal_id,
        accesitario_1_id: payload.accesitario_1_id,
        accesitario_2_id: payload.accesitario_2_id,
        numero_acta: payload.numero_acta,
        acta_criterio_comite:
          'Terna de Jurado Evaluador registrada por la Unidad de Investigación conforme a acuerdo del Comité de Investigación (Art. 25 y Art. 42).'
      });
      await dbService.syncFromPostgres().catch(() => {});
      setExpedientes(dbService.getExpedientes());
      emitAppToast({
        title: 'Terna de Jurados remitida a Decanato',
        message: `${juradoModalExp.codigo_proyecto_institucional || juradoModalExp.codigo_std} pasó a Decanato para la emisión de la Resolución Decanal de Jurado.`,
        variant: 'success'
      });
      setJuradoModalExp(null);
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo registrar la terna',
        message: err?.message || 'Verifique los docentes seleccionados.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const expedientesEsperandoRdDecanato = useMemo(() => {
    return expedientes.filter(exp => {
      const esperandoRdAsesor =
        exp.etapa_actual === 1 &&
        exp.informe_tecnico_data?.pronunciamiento === 'PROCEDENTE' &&
        !exp.resolucion_asesor_nro;
      const esperandoRdJurado =
        exp.estado_eleccion_jurado === 'EN_DECANATO_RD' ||
        (Boolean(exp.acta_comite_data) && !exp.resolucion_jurado_nro);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const esperandoRdSust =
        (exp.etapa_actual === 5 || exp.etapa_actual === 6) &&
        sust?.aptitud_jurado === 'APTO' &&
        (Boolean(sust?.pago_tasas_validado) || Boolean((sust as any)?.solicitud_sustentacion_enviada)) &&
        !sust?.resolucion_sustentacion;
      return esperandoRdAsesor || esperandoRdJurado || esperandoRdSust;
    });
  }, [expedientes]);

  const handleElevarComite = async (exp: ExpedienteTitulacion) => {
    setBusyActionId(exp.id);
    try {
      await proyectosApi
        .elevarJuradoAComite(
          exp.id,
          'Solicitud de designación de jurados verificada por la Unidad de Investigación. Se eleva al Comité de Investigación.'
        )
        .catch(err => {
          if (String(err?.message || '').includes('409')) throw err;
        });
      try {
        dbService.derivarComiteInvestigacionSTD(exp.id);
      } catch {
        // sincronizado
      }
      emitAppToast({
        title: 'Enviado al Comité de Investigación',
        message: `${exp.codigo_proyecto_institucional || exp.codigo_std} pasó a selección de terna de jurados.`,
        variant: 'success'
      });
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo elevar al Comité',
        message: err?.message || 'Verifique el estado del expediente.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const marcarResolucionRecepcionadaUi = (expId: string, pasoId: 'paso-d1' | 'paso-d2' | 'paso-d3' | 'paso-d4', nroRes: string) => {
    const resoluciones = dbService.getResolucionesFirmadasDecanato();
    const keyExacta = `${expId}__${pasoId}`;
    const existing = resoluciones[keyExacta] || Object.values(resoluciones).find(
      r => r.expedienteId === expId && r.stepId === pasoId
    );
    if (existing) {
      dbService.guardarResolucionFirmadaDecanato({
        ...existing,
        id: existing.id || keyExacta,
        stepId: pasoId,
        expedienteId: expId,
        recepcionadoUi: true,
        fechaRecepcionUi: new Date().toISOString(),
        usuarioReceptorUi: currentUser.nombre
      });
    } else {
      dbService.guardarResolucionFirmadaDecanato({
        id: keyExacta,
        stepId: pasoId,
        expedienteId: expId,
        codigoResolucion: nroRes,
        codigoStd: expId,
        firmadoPor: 'Decanato FIA',
        fechaFirma: new Date().toISOString(),
        hashDigital: `UI-REC-${Date.now()}`,
        recepcionadoUi: true,
        fechaRecepcionUi: new Date().toISOString(),
        usuarioReceptorUi: currentUser.nombre
      } as any);
    }
  };

  const notificarAsesorYTesista = (
    exp: ExpedienteTitulacion,
    asunto: string,
    mensajeTesista: string,
    pdfUrl?: string,
    pdfNombre?: string,
    mensajeAsesor?: string
  ) => {
    const cod = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
    dbService.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: cod,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Tesista',
      destinatario_usuario_id: exp.tesista_id,
      tipo_documento: 'RESOLUCION',
      canal: 'Correo Electrónico',
      asunto,
      mensaje: mensajeTesista,
      documento_url: pdfUrl,
      documento_nombre: pdfNombre,
      moduloDestinoId: 'est-presentar-proyecto',
      leido: false,
      prioridad: 'ALTA'
    });
    dbService.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: cod,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Asesor / Coasesor',
      destinatario_usuario_id: exp.asesor_id || undefined,
      tipo_documento: 'RESOLUCION',
      canal: 'Correo Electrónico',
      asunto,
      mensaje: mensajeAsesor || mensajeTesista,
      documento_url: pdfUrl,
      documento_nombre: pdfNombre,
      moduloDestinoId: 'doc-mis-asesorados',
      leido: false,
      prioridad: 'ALTA'
    });
  };

  const handleNotificarRdPendiente = (exp: ExpedienteTitulacion) => {
    try {
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const esRdAsesorPendiente =
        Boolean(exp.resolucion_asesor_nro) &&
        !exp.resolucion_asesor_data?.recepcionada_ui &&
        (exp.subactividad_etapa1 as string) !== 'RD_ASESOR_NOTIFICADA' &&
        (exp.etapa_actual === 1 ||
          exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
          Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por));

      if (esRdAsesorPendiente && exp.resolucion_asesor_nro) {
        if (exp.etapa_actual === 1) {
          try {
            if (!exp.resolucion_asesor_data?.recepcionada_ui && exp.subactividad_etapa1 !== 'RD_ASESOR_RECEPCIONADA_UI') {
              dbService.recepcionarResolucionAsesorUnidad(exp.id);
            }
            dbService.notificarResolucionYPasarEtapa2(exp.id);
          } catch {
            // fallback update below
          }
        }
        const freshExp = dbService.getExpedientes().find(e => e.id === exp.id) || exp;
        dbService.updateExpediente({
          ...freshExp,
          etapa_actual: Math.max(freshExp.etapa_actual, 2) as any,
          subactividad_etapa1: 'RD_ASESOR_RECEPCIONADA_UI',
          turno_rol: 'Tesista',
          turno_descripcion: 'Subir el Anteproyecto de Tesis para revisión del Asesor (Etapa 2).',
          resolucion_asesor_data: {
            ...(freshExp.resolucion_asesor_data || {
              numero_resolucion: exp.resolucion_asesor_nro,
              tipo: 'DESIGNACION_ASESOR',
              fecha_emision: new Date().toISOString().slice(0, 10),
              visto: '',
              considerando: [],
              se_resuelve: [],
              firma_decano: 'Decano FIA',
              firma_secretario_academico: 'Secretaría Académica',
              qr_autenticacion: exp.resolucion_asesor_nro
            }),
            recepcionada_ui: true,
            fecha_recepcion_ui: new Date().toISOString(),
            usuario_receptor_ui: currentUser.nombre
          }
        });
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d1', exp.resolucion_asesor_nro);
        notificarAsesorYTesista(
          exp,
          `Notificación de Resolución de Designación de Asesor (${exp.resolucion_asesor_nro})`,
          `Se le notifica la Resolución de Designación de Asesor (${exp.resolucion_asesor_nro}) emitida por Decanato (PDF adjunto), designando como asesor a ${exp.asesor_nombre || 'su docente asesor'}. Ya se encuentra habilitada la sección Presentar Proyecto para que pueda subir su Anteproyecto de Tesis.`,
          exp.resolucion_asesor_data?.archivo_pdf_url,
          exp.resolucion_asesor_data?.archivo_pdf_nombre || `${exp.resolucion_asesor_nro}.pdf`,
          `Se le notifica la Resolución de Designación de Asesor (${exp.resolucion_asesor_nro}) emitida por Decanato (PDF adjunto) para el proyecto de ${exp.tesista_nombre}. Queda habilitada la Etapa 2 para revisar el Anteproyecto cuando el tesista lo cargue.`
        );
        void proyectosApi.habilitarAnteproyecto(exp.id).catch(() => {});
        emitAppToast({
          title: 'Resolución de Asesor notificada',
          message: 'Se notificó al asesor y al tesista con el PDF oficial. Queda habilitada la Etapa 2.',
          variant: 'success'
        });
      } else if (exp.etapa_actual === 2 && exp.resolucion_jurado_nro) {
        dbService.recepcionarResolucionJuradoYPasarEtapa3(exp.id);
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d2', exp.resolucion_jurado_nro);
        emitAppToast({
          title: 'Proyecto remitido de oficio a Jurados',
          message: `Se recepcionó ${exp.resolucion_jurado_nro} y el expediente pasó a evaluación del Jurado (Etapa 3).`,
          variant: 'success'
        });
      } else if (exp.etapa_actual === 3 && exp.resolucion_aprobacion_proyecto) {
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d3', exp.resolucion_aprobacion_proyecto);
        notificarAsesorYTesista(
          exp,
          `Notificación de Aprobación de Proyecto (${exp.resolucion_aprobacion_proyecto})`,
          `La Unidad de Investigación recepcionó la ${exp.resolucion_aprobacion_proyecto}. Queda habilitada la Etapa 4 (Informes Parciales de Avance).`
        );
        dbService.updateExpediente({
          ...exp,
          etapa_actual: 4,
          turno_rol: 'Tesista',
          turno_descripcion: 'Registrar los 3 Informes Parciales de Avance (90, 180 y 270 días).'
        });
        void proyectosApi
          .avanzarFase(
            exp.id,
            'ASIGNAR_Y_EVALUAR_JURADO',
            'APROBAR',
            `Resolución de Aprobación de Proyecto (${exp.resolucion_aprobacion_proyecto}) notificada. Etapa 4 habilitada.`
          )
          .catch(() => {});
        emitAppToast({
          title: 'RD de Proyecto notificada',
          message: 'Se notificó al asesor y tesista. Se habilitó la Etapa 4 (Informes Parciales).',
          variant: 'success'
        });
      } else if ((exp.etapa_actual === 5 || exp.etapa_actual === 6) && (sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro)) {
        const rdSust = sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro || 'RD-SUST';
        dbService.notificarCitacionProtocolarYPasarEtapa6(exp.id);
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d4', rdSust);
        emitAppToast({
          title: 'RD de Sustentación notificada',
          message: 'Se notificó al asesor, tesista y jurados. Queda habilitada la calificación en la Etapa 6 (Sustentación Pública).',
          variant: 'success'
        });
      }
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({ title: 'Atención', message: err?.message || 'Acción no disponible.', variant: 'warning' });
    }
  };

  const handleConfirmarFechaSustentacionUi = async () => {
    if (!confirmandoSustExp) return;
    if (!fechaSustInput.trim() || !horaSustInput.trim() || !lugarSustInput.trim()) {
      emitAppToast({
        title: 'Campos obligatorios',
        message: 'Completa fecha, hora y lugar o auditorio de sustentación.',
        variant: 'warning'
      });
      return;
    }
    setBusyActionId(confirmandoSustExp.id);
    try {
      const apiRes = await proyectosApi
        .programarSustentacionYElevarDecanato(confirmandoSustExp.id, {
          fecha: fechaSustInput.trim(),
          hora: horaSustInput.trim(),
          lugar: lugarSustInput.trim(),
          modalidad: modSustInput
        })
        .catch(() => null);

      const res = dbService.confirmarFechaSustentacionYElevarDecanatoUI(confirmandoSustExp.id, {
        fecha: fechaSustInput.trim(),
        hora: horaSustInput.trim(),
        lugar: lugarSustInput.trim(),
        modalidad: modSustInput
      });
      if (!res.ok && !apiRes?.ok) {
        emitAppToast({
          title: 'No se pudo programar ni elevar',
          message: res.error || 'Verifica que Mesa de Partes haya derivado el expediente a la Unidad de Investigación.',
          variant: 'warning'
        });
        return;
      }
      setExpedientes(dbService.getExpedientes());
      emitAppToast({
        title: `Fecha programada e ${apiRes?.numeroInforme || 'Informe UI'} elevado a Decanato`,
        message: 'La programación se guardó en PostgreSQL y Decanato ya puede emitir la Resolución Decanal de Sustentación.',
        variant: 'success'
      });
      setConfirmandoSustExp(null);
    } catch (err: any) {
      emitAppToast({
        title: 'Error',
        message: err?.message || 'No se pudo programar la sustentación ni elevar el informe a Decanato.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const pendientesPrioritarios = useMemo<PrioritarioItem[]>(() => {
    const items: PrioritarioItem[] = [];

    for (const sol of cuentasPorAprobarList) {
      items.push({
        id: `sol-${sol.id}`,
        codigo: sol.codigo_std || sol.id,
        solicitante: sol.nombres_apellidos,
        descripcion: `Solicitud de acceso • ${sol.escuela_profesional} (${sol.email_institucional})`,
        diasRestantes: estimateDaysRemaining(sol.fecha_derivacion || sol.fecha_solicitud, 5),
        accionLabel: 'Crear cuenta',
        onAction: () => navigateSection('ui-solicitudes-usuario')
      });
    }

    for (const exp of expedientesPorRevisarReq) {
      items.push({
        id: `req-${exp.id}`,
        codigo: exp.codigo_tramite_std_externo || exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
        solicitante: exp.tesista_nombre,
        descripcion: `Revisión de requisitos iniciales • ${exp.titulo}`,
        diasRestantes: estimateDaysRemaining(exp.fecha_ingreso_std_externo || exp.fecha_creacion, 10),
        accionLabel: 'Revisar expediente',
        onAction: () => {
          setRevisandoExpId(exp.id);
          onSelectStepId?.('ui-revisar-requisitos');
        }
      });
    }

    for (const exp of expedientesPorElevarComite) {
      items.push({
        id: `com-${exp.id}`,
        codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
        solicitante: exp.tesista_nombre,
        descripcion: `Solicitud de terna de jurado • ${exp.titulo}`,
        diasRestantes: estimateDaysRemaining(exp.fecha_creacion, 7),
        accionLabel: 'Designar Jurados',
        onAction: () => void abrirModalDesignarJurado(exp)
      });
    }

    for (const exp of expedientes) {
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const jurExp = dbService.getJuradoByExpedienteId(exp.id);

      // 3b. Etapa 3: Jurados aprobaron el proyecto -> UI revisa y eleva a Decanato para RD de Aprobación
      if (
        exp.etapa_actual === 3 &&
        !exp.resolucion_aprobacion_proyecto &&
        !(exp as any).elevado_decanato_aprobacion_proyecto
      ) {
        const votosJur = [
          exp.dictamenes_detallados?.presidente?.sentido || jurExp?.dictamen_presidente || 'PENDIENTE',
          exp.dictamenes_detallados?.secretario?.sentido || jurExp?.dictamen_secretario || 'PENDIENTE',
          exp.dictamenes_detallados?.vocal?.sentido || jurExp?.dictamen_vocal || 'PENDIENTE'
        ];
        const todosVotaron = votosJur.every(v => v !== 'PENDIENTE');
        const aprobJur = votosJur.filter(v => v === 'APROBADO').length;
        const obsJur = votosJur.filter(v => v === 'OBSERVADO').length;
        if (todosVotaron && aprobJur >= 2 && obsJur === 0) {
          items.push({
            id: `elevar-proy-${exp.id}`,
            codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
            solicitante: exp.tesista_nombre,
            descripcion: `Proyecto aprobado por el Jurado (${aprobJur}/3) — remitir a Decanato para Resolución de Aprobación`,
            diasRestantes: 5,
            accionLabel: 'Elevar a Decanato',
            onAction: () => setElevandoProyExp(exp)
          });
        }
      }

      const listoNotificarRdAsesor =
        Boolean(exp.resolucion_asesor_nro) &&
        !exp.resolucion_asesor_data?.recepcionada_ui &&
        (exp.etapa_actual === 1 ||
          exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
          Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por));
      const listoEnviarJurados =
        !listoNotificarRdAsesor && exp.etapa_actual === 2 && Boolean(exp.resolucion_jurado_nro);
      const listoNotificarRdProyecto =
        exp.etapa_actual === 3 && Boolean(exp.resolucion_aprobacion_proyecto);
      const listoNotificarRdSustentacion =
        (exp.etapa_actual === 5 || exp.etapa_actual === 6) &&
        Boolean(sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro) &&
        !exp.resolucion_sustentacion_data?.recepcionada_ui;

      if (listoNotificarRdAsesor || listoEnviarJurados || listoNotificarRdProyecto || listoNotificarRdSustentacion) {
        const desc = listoNotificarRdAsesor
          ? `Resolución de Asesor firmada (${exp.resolucion_asesor_nro}) lista para notificar a asesor y tesista`
          : listoEnviarJurados
          ? `Resolución de Jurado firmada (${exp.resolucion_jurado_nro}) lista para remitir de oficio a jurados`
          : listoNotificarRdProyecto
          ? `Resolución de Aprobación de Proyecto (${exp.resolucion_aprobacion_proyecto}) lista para notificar`
          : `Resolución de Sustentación (${sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro}) lista para notificar a asesor y tesista`;
        items.push({
          id: `rd-${exp.id}`,
          codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
          solicitante: exp.tesista_nombre,
          descripcion: desc,
          diasRestantes: 5,
          accionLabel: 'Ver RD y Notificar',
          onAction: () => setRevisandoRdExp(exp)
        });
      }

      // 5. Paso 4: F.U.T. + TUPA N° 401 + Constancia Similitud derivado por STD a UI -> Programar fecha/hora/lugar y elevar Informe a Decanato
      const futSustDerivadoStd =
        dbService
          .getTramitesMesaPartes()
          .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION' && t.estado_std === 'DERIVADO_A_UI') ||
        Boolean((exp as any).fut_sustentacion_derivado_ui);
      const listoConsolidarSust =
        (exp.etapa_actual === 5 || exp.etapa_actual === 6) &&
        sust?.aptitud_jurado === 'APTO' &&
        !sust?.resolucion_sustentacion &&
        !exp.resolucion_sustentacion_nro &&
        exp.subactividad_etapa5 !== 'RESOLUCION_PROGRAMACION_SUSTENTACION' &&
        futSustDerivadoStd;

      if (listoConsolidarSust) {
        items.push({
          id: `consolidar-sust-${exp.id}`,
          codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
          solicitante: exp.tesista_nombre,
          descripcion: 'Expediente derivado por Mesa de Partes (F.U.T. + TUPA N° 401 + Similitud) — Asignar fecha/hora/lugar y elevar Informe a Decanato',
          diasRestantes: 2,
          accionLabel: 'Programar Fecha y Elevar a Decanato',
          onAction: () => {
            const defaultFecha = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
            setConfirmandoSustExp(exp);
            setFechaSustInput(sust?.fecha_defensa || defaultFecha);
            setHoraSustInput(sust?.hora_defensa || '10:00');
            setLugarSustInput(sust?.lugar_defensa || 'Auditorio Principal UNDC - Campus Académico');
            setModSustInput((sust?.modalidad_defensa as 'PRESENCIAL' | 'VIRTUAL') || 'PRESENCIAL');
          }
        });
      }

      // 6. Cierre Etapa 7 (PDF pág. 12): Biblioteca publicó en Repositorio -> UI emite Constancia de Entrega Final y concluye
      const listoConstanciaFinal =
        exp.etapa_actual === 7 &&
        exp.estado_expediente !== 'CONCLUIDO' &&
        Boolean(exp.constancia_repositorio_data || sust?.constancia_repositorio_url);

      if (listoConstanciaFinal) {
        items.push({
          id: `cierre-final-${exp.id}`,
          codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
          solicitante: exp.tesista_nombre,
          descripcion: 'Tesis publicada en Repositorio Institucional — Emitir Constancia de Entrega Final y concluir proceso',
          diasRestantes: 2,
          accionLabel: 'Emitir Constancia Final',
          onAction: () => {
            const nroConst = `CEF-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
            try {
              dbService.emitirConstanciaEntregaFinalYConcluir(exp.id, {
                numero_constancia: nroConst,
                fecha_emision: new Date().toISOString().slice(0, 10),
                expediente_id: exp.id,
                codigo_std: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
                tesista_nombre: exp.tesista_nombre,
                tesista_codigo: exp.formato_a1_data?.tesista_codigo || '-',
                tesista_dni: exp.formato_a1_data?.tesista_dni || '-',
                facultad: exp.facultad || 'Facultad de Ingeniería',
                escuela: exp.escuela_profesional || 'Ingeniería de Sistemas',
                titulo_tesis: exp.titulo,
                asesor_nombre: exp.asesor_nombre || 'Docente Asesor UNDC',
                numero_constancia_repositorio: exp.constancia_repositorio_data?.numero_constancia || 'CR-UNDC',
                directora_unidad_nombre: currentUser.nombre,
                resolucion_expediente_concluido: exp.resolucion_sustentacion_nro || sust?.resolucion_sustentacion || 'RD-SUST',
                qr_validacion: `QR-${nroConst}`,
                codigo_barras: nroConst
              });
              void proyectosApi
                .avanzarFase(exp.id, 'CIERRE_REPOSITORIO', 'APROBAR', `Constancia de Entrega Final ${nroConst} emitida por UI.`)
                .catch(() => {});
              emitAppToast({
                title: '¡Proceso de Titulación Concluido!',
                message: `Constancia de Entrega Final ${nroConst} emitida para ${exp.tesista_nombre}.`,
                variant: 'success'
              });
              setExpedientes(dbService.getExpedientes());
            } catch (err: any) {
              emitAppToast({
                title: 'No se pudo emitir la constancia final',
                message: err?.message || 'Verifique los requisitos de Etapa 7.',
                variant: 'warning'
              });
            }
          }
        });
      }
    }

    return items.sort((a, b) => a.diasRestantes - b.diasRestantes);
  }, [cuentasPorAprobarList, expedientesPorRevisarReq, expedientesPorElevarComite, expedientes]);

  // =========================================================================
  // LÓGICA SPLIT-SCREEN: APROBAR / OBSERVAR REQUISITOS DE ETAPA 1
  // =========================================================================
  const tabsPdfRevision = useMemo<EmbeddedPdfTabItem[]>(() => {
    if (!revisandoExp) return [];
    const tabs: EmbeddedPdfTabItem[] = [];
    const reqList = REQUISITOS_OBLIGATORIOS_ETAPA1.filter(
      r => r.obligatorioBase || (r.soloAsesorExterno && revisandoExp.es_asesor_externo)
    );
    reqList.forEach((reqItem, idx) => {
      const docMatch = docsRevision.find(d => d.tipo_documento === reqItem.tipo);
      const fallbackUrl =
        reqItem.tipo === 'FUT_DESIGNACION_ASESOR'
          ? revisandoExp.fut_designacion_url
          : reqItem.tipo === 'FORMATO_01_FIRMADO'
          ? revisandoExp.formato_f1_url
          : undefined;
      tabs.push({
        id: reqItem.tipo,
        label: reqItem.titulo,
        url: docMatch?.archivo_url || fallbackUrl || null,
        filename: docMatch?.nombre_archivo || `${reqItem.tipo}.pdf`,
        fallbackTitle: `${reqItem.titulo} — ${revisandoExp.tesista_nombre}`,
        fallbackSubtitle: `Proyecto: ${revisandoExp.titulo}`
      });
    });

    const tramE1 = tramitesRevision.find(t => t.tipo_tramite === 'FUT_DESIGNACION_ASESOR');
    const cargoUrl = tramE1?.cargo_pdf_url || revisandoExp.cargo_std_etapa1_url;
    if (cargoUrl) {
      tabs.push({
        id: 'cargo-std',
        label: 'Cargo STD',
        url: cargoUrl,
        filename: `Cargo_${revisandoExp.codigo_tramite_std_externo || 'STD'}.pdf`
      });
    }

    const expAny = revisandoExp as any;
    const infDoc = docsRevision.find(d => d.tipo_documento === 'INFORME_TECNICO_ASESOR');
    const infUrl = infDoc?.archivo_url || (expAny.informe_tecnico_subido_ui ? expAny.informe_tecnico_pdf_url : undefined);
    if (infUrl) {
      tabs.push({
        id: 'informe-tecnico-ui',
        label: 'Informe Técnico UI',
        url: infUrl,
        filename: infDoc?.nombre_archivo || expAny.informe_tecnico_nombre || 'Informe_Tecnico_UI.pdf'
      });
    }

    const constDoc = docsRevision.find(d => d.tipo_documento === 'CONSTANCIA_NO_DUPLICIDAD');
    const constUrl = constDoc?.archivo_url || (expAny.constancia_duplicidad_subida_ui ? expAny.constancia_duplicidad_pdf_url : undefined);
    if (constUrl) {
      tabs.push({
        id: 'constancia-duplicidad-ui',
        label: 'Constancia No Duplicidad',
        url: constUrl,
        filename: constDoc?.nombre_archivo || expAny.constancia_duplicidad_nombre || 'Constancia_No_Duplicidad.pdf'
      });
    }

    return tabs;
  }, [revisandoExp, docsRevision, tramitesRevision]);

  const handleSubirFormato01FirmadoUi = async (exp: ExpedienteTitulacion, file: File) => {
    setBusyActionId(exp.id);
    try {
      await proyectosApi.subirFormato01FirmadoAsesor(exp.id, file);
      setExpedientes(dbService.getExpedientes());
      emitAppToast({
        title: 'Formato N° 1 actualizado',
        message: `Se registró el Formato N° 1 firmado por el asesor para ${exp.codigo_proyecto_institucional || exp.codigo_std}.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo subir el Formato N° 1',
        message: err?.message || 'Verifique que el archivo sea un PDF válido.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleAsignarSoloAsesor = async (exp: ExpedienteTitulacion, docente: DocenteDisponibilidadItem) => {
    setBusyActionId(exp.id);
    try {
      const resAsesor = await proyectosApi.asignarAsesorUI(exp.id, docente.id);
      const pideFirmaAsesor = Boolean((resAsesor as any)?.formato01_firma_asesor_pendiente);
      setAsesorModalExp(null);
      setExpedientes(dbService.getExpedientes());
      emitAppToast({
        title: 'Asesor asignado',
        message: pideFirmaAsesor
          ? `Se asignó a ${docente.nombre} y se actualizó el Formato N° 1 con su nombre.`
          : `Se confirmó a ${docente.nombre} como asesor del proyecto.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo asignar el asesor',
        message: err?.message || 'Verifique la disponibilidad del docente.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSubirDocumentoUi = async (
    exp: ExpedienteTitulacion,
    tipoDoc: 'INFORME_TECNICO_ASESOR' | 'CONSTANCIA_NO_DUPLICIDAD' | 'INFORME_SUSTENTACION',
    file: File
  ) => {
    setBusyActionId(exp.id);
    try {
      const upRes = await proyectosApi.subirDocumentoUiPdf(exp.id, tipoDoc, file);
      const refreshedList = dbService.getExpedientes();
      setExpedientes(refreshedList);
      if (tipoDoc === 'INFORME_SUSTENTACION' && confirmandoSustExp?.id === exp.id) {
        const updatedExp = refreshedList.find(e => e.id === exp.id) || exp;
        setConfirmandoSustExp({
          ...updatedExp,
          ...(upRes?.archivo_url
            ? ({
                informe_sustentacion_pdf_url: upRes.archivo_url,
                informe_sustentacion_url: upRes.archivo_url,
                informe_sustentacion_nombre: upRes.nombre_archivo || file.name,
                informe_sustentacion_subido_ui: true
              } as any)
            : {})
        });
      }
      const det = await proyectosApi.fetchProyectoExpediente(exp.id).catch(() => null);
      if (Array.isArray(det?.documentos_checklist) && det.documentos_checklist.length > 0) {
        setDocsRevision(det.documentos_checklist as DocumentoExpediente[]);
      }
      emitAppToast({
        title:
          tipoDoc === 'INFORME_TECNICO_ASESOR'
            ? 'Informe Técnico adjuntado'
            : tipoDoc === 'INFORME_SUSTENTACION'
            ? 'Informe de Sustentación adjuntado'
            : 'Constancia adjuntada',
        message: `${file.name} quedó cargado en el expediente.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo subir el documento',
        message: err?.message || 'Verifique que sea un archivo PDF válido.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleEnviarADecanato = async (exp: ExpedienteTitulacion) => {
    setBusyActionId(exp.id);
    try {
      // 1. Marcar documentos cargados como verificados
      for (const doc of docsRevision) {
        if (doc.archivo_url && doc.estado_verificacion !== 'VERIFICADO') {
          try {
            dbService.verificarDocumentoRequisitoEtapa1(doc.id, 'VERIFICADO');
          } catch {
            // continuar
          }
        }
      }

      const expAny = exp as any;
      const infUrl =
        docsRevision.find(d => d.tipo_documento === 'INFORME_TECNICO_ASESOR')?.archivo_url ||
        expAny.informe_tecnico_pdf_url;

      // 2. Aprobar Fase 1 y derivar el expediente completo a Decanato
      await proyectosApi
        .avanzarFase(
          exp.id,
          'VERIFICAR_REQUISITOS',
          'APROBAR',
          `Requisitos verificados conformes. Asesor asignado: ${exp.asesor_nombre || 'Designado'}. Informe Técnico y Constancia de No Duplicidad adjuntos. Pase a Decanato.`
        )
        .catch(() => {});

      const num = Math.floor(100 + Math.random() * 899);
      try {
        dbService.emitirInformeTecnico(exp.id, {
          numero_informe: expAny.informe_tecnico_data?.numero_informe || `INF-UI-${num}-2026`,
          fecha_emision: new Date().toISOString().substring(0, 10),
          expediente_id: exp.id,
          pronunciamiento: 'PROCEDENTE',
          analisis_viabilidad: `Requisitos completos y asesor asignado (${exp.asesor_nombre || 'Docente UNDC'}).`,
          verificacion_renacyt: true,
          linea_pertinencia: true,
          resolucion_propuesta: `Emitir Resolución Decanal de designación de asesor a favor de ${exp.asesor_nombre || 'Docente UNDC'}.`,
          firma_directora: currentUser.nombre
        });
      } catch {
        // sincronizado con backend
      }

      emitAppToast({
        title: 'Expediente enviado a Decanato',
        message: `Se derivaron los requisitos, el Informe Técnico y la Constancia de No Duplicidad a Decanato.`,
        variant: 'success'
      });
      setRevisandoExpId(null);
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo enviar a Decanato',
        message: err?.message || 'Verifique los documentos adjuntos.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleAprobarRequisitos = async (exp: ExpedienteTitulacion, docente: DocenteDisponibilidadItem) => {
    await handleAsignarSoloAsesor(exp, docente);
  };

  const handleObservarRequisitos = async (exp: ExpedienteTitulacion) => {
    if (!motivoObservacion.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Indique qué documento o dato debe corregir el tesista.',
        variant: 'warning'
      });
      return;
    }
    setBusyActionId(exp.id);
    try {
      await proyectosApi
        .avanzarFase(exp.id, 'VERIFICAR_REQUISITOS', 'OBSERVAR', motivoObservacion.trim())
        .catch(() => {});

      const firstDoc = docsRevision.find(d => d.archivo_url);
      if (firstDoc) {
        try {
          dbService.verificarDocumentoRequisitoEtapa1(firstDoc.id, 'OBSERVADO', motivoObservacion.trim());
        } catch {
          // continuar
        }
      }

      emitAppToast({
        title: 'Observación enviada',
        message: 'El tesista recibirá el detalle para subsanar su expediente.',
        variant: 'info'
      });
      setRevisandoExpId(null);
      setMostrarObservar(false);
      setMotivoObservacion('');
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({
        title: 'Error al observar',
        message: err?.message || 'Intente nuevamente.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
  };

  // =========================================================================
  // CABECERA UNIVERSAL DE 1 LÍNEA
  // =========================================================================
  const renderHeader = () => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Unidad de Investigación
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Apruebe cuentas de acceso, verifique requisitos de proyectos y designe jurados evaluadores.
        </p>
      </div>
      {section !== 'ui-resumen' && (
        <button
          type="button"
          onClick={() => navigateSection('ui-resumen')}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al resumen</span>
        </button>
      )}
    </div>
  );

  // =========================================================================
  // FILA SUPERIOR DE 4 TARJETAS KPI CLICKEABLES
  // =========================================================================
  const renderFourKpis = () => {
    const cards = [
      {
        id: 'kpi-cuentas',
        label: 'Cuentas por aprobar',
        value: cuentasPorAprobarList.length,
        icon: UserPlus,
        circleCls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300',
        activeRing: section === 'ui-solicitudes-usuario' ? 'ring-2 ring-blue-500 border-blue-400' : '',
        onClick: () => navigateSection('ui-solicitudes-usuario')
      },
      {
        id: 'kpi-requisitos',
        label: 'Requisitos por revisar',
        value: expedientesPorRevisarReq.length,
        icon: FileCheck,
        circleCls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
        activeRing: section === 'ui-revisar-requisitos' ? 'ring-2 ring-amber-500 border-amber-400' : '',
        onClick: () => navigateSection('ui-revisar-requisitos')
      },
      {
        id: 'kpi-comite',
        label: 'Por designar jurados',
        value: expedientesPorElevarComite.length,
        icon: Send,
        circleCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
        activeRing: section === 'ui-elevar-comite' ? 'ring-2 ring-indigo-500 border-indigo-400' : '',
        onClick: () => navigateSection('ui-elevar-comite')
      },
      {
        id: 'kpi-decanato',
        label: 'Esperando RD Decanato',
        value: expedientesEsperandoRdDecanato.length,
        icon: Scroll,
        circleCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
        activeRing:
          section === 'ui-todos-proyectos' && filtroProyectos === 'ESPERANDO_RD'
            ? 'ring-2 ring-emerald-500 border-emerald-400'
            : '',
        onClick: () => {
          setFiltroProyectos('ESPERANDO_RD');
          navigateSection('ui-todos-proyectos');
        }
      }
    ];

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-3 ${card.activeRing}`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white mt-1 tracking-tight">
                  {card.value}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${card.circleCls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  // =========================================================================
  // PANTALLA DIVIDIDA (60% PDF / 40% CHECKLIST Y DECISIÓN) AL REVISAR EXPEDIENTE
  // =========================================================================
  if (revisandoExp) {
    const reqList = REQUISITOS_OBLIGATORIOS_ETAPA1.filter(
      r => r.obligatorioBase || (r.soloAsesorExterno && revisandoExp.es_asesor_externo)
    );

    return (
      <div className="space-y-4">
        {renderHeader()}

        <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setRevisandoExpId(null)}
              className="font-bold text-[#0b5394] dark:text-sky-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a la lista</span>
            </button>
            <span className="text-slate-300">|</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              {revisandoExp.codigo_proyecto_institucional || revisandoExp.codigo_std || revisandoExp.id}
            </span>
            <span className="text-slate-500 truncate hidden sm:inline">• {revisandoExp.titulo}</span>
          </div>
          {revisandoExp.codigo_tramite_std_externo && (
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-mono font-bold text-[11px] shrink-0">
              {revisandoExp.codigo_tramite_std_externo}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* IZQUIERDA (60% -> 7 columnas): Visor PDF embebido */}
          <div className="lg:col-span-7">
            <EmbeddedPdfPreview tabs={tabsPdfRevision} heightClass="h-[68vh]" />
          </div>

          {/* DERECHA (40% -> 5 columnas): Checklist y Decisión */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                Verificación de Requisitos
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-2 leading-snug">
                {revisandoExp.titulo}
              </h3>
              <p className="text-slate-500 mt-1">
                Tesista: <strong className="text-slate-800 dark:text-slate-200">{revisandoExp.tesista_nombre}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-slate-500">Asesor:</span>
                <strong className="text-slate-800 dark:text-slate-200">
                  {revisandoExp.asesor_nombre || 'Sin asignar'}
                </strong>
                {!revisandoExp.asesor_nombre ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[10px]">
                    Pendiente de designación por UI
                  </span>
                ) : (revisandoExp as any).asesor_autorizado_ui || (revisandoExp as any).asesor_asignado_ui ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                    Autorizado por UI
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]">
                    Propuesto por tesista (pendiente autorización UI)
                  </span>
                )}
              </div>
            </div>

            {/* Checklist limpio de requisitos */}
            <div className="space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-300">Documentos presentados</p>
              {reqList.map(r => {
                const doc = docsRevision.find(d => d.tipo_documento === r.tipo);
                const cargado = Boolean(
                  doc?.archivo_url ||
                    (r.tipo === 'FUT_DESIGNACION_ASESOR' && revisandoExp.fut_designacion_url) ||
                    (r.tipo === 'FORMATO_01_FIRMADO' && revisandoExp.formato_f1_url)
                );
                return (
                  <div
                    key={r.tipo}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {cargado ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {r.titulo}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        cargado
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {cargado ? 'Adjunto' : 'Pendiente'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Preparación y envío de documentos de Unidad de Investigación a Decanato */}
            {(() => {
              const expAny = revisandoExp as any;
              const asesorAutorizado = Boolean(expAny.asesor_autorizado_ui || expAny.asesor_asignado_ui);
              const infDoc = docsRevision.find(d => d.tipo_documento === 'INFORME_TECNICO_ASESOR');
              const constDoc = docsRevision.find(d => d.tipo_documento === 'CONSTANCIA_NO_DUPLICIDAD');
              const infAdjunto = Boolean(infDoc?.archivo_url || expAny.informe_tecnico_subido_ui);
              const constAdjunta = Boolean(constDoc?.archivo_url || expAny.constancia_duplicidad_subida_ui);
              const listoEnviarDecanato = asesorAutorizado && infAdjunto && constAdjunta;

              return (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      Documentos para Decanato
                    </p>
                    <button
                      type="button"
                      onClick={() => setAsesorModalExp(revisandoExp)}
                      className="px-2.5 py-1 rounded-lg border border-[#0b5394] text-[#0b5394] dark:text-sky-300 dark:border-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 text-[11px] font-bold"
                    >
                      {asesorAutorizado ? 'Cambiar asesor' : 'Asignar asesor'}
                    </button>
                  </div>

                  {/* Informe Técnico UI */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Informe Técnico de Asesor
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          infAdjunto
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {infAdjunto ? 'Adjunto' : 'Pendiente'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditorDocUi({ expediente: revisandoExp, tipo: 'INFORME_TECNICO' })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-[#0b5394]" />
                        <span>Editar / Descargar</span>
                      </button>
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{infAdjunto ? 'Reemplazar PDF' : 'Subir PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          disabled={busyActionId === revisandoExp.id}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) void handleSubirDocumentoUi(revisandoExp, 'INFORME_TECNICO_ASESOR', f);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Constancia de Verificación de No Duplicidad */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Constancia de No Duplicidad
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          constAdjunta
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {constAdjunta ? 'Adjunto' : 'Pendiente'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditorDocUi({ expediente: revisandoExp, tipo: 'CONSTANCIA_DUPLICIDAD' })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-[#0b5394]" />
                        <span>Editar / Descargar</span>
                      </button>
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{constAdjunta ? 'Reemplazar PDF' : 'Subir PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          disabled={busyActionId === revisandoExp.id}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) void handleSubirDocumentoUi(revisandoExp, 'CONSTANCIA_NO_DUPLICIDAD', f);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Cuadro de observación si pulsa Observar */}
                  {mostrarObservar && (
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <label className="block font-bold text-slate-700 dark:text-slate-300">
                        Detalle de las correcciones requeridas *
                      </label>
                      <textarea
                        rows={3}
                        value={motivoObservacion}
                        onChange={e => setMotivoObservacion(e.target.value)}
                        placeholder="Indique con claridad qué documento debe corregir el tesista..."
                        className="w-full p-3 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  )}

                  {/* Botones principales claros: Enviar a Decanato / Observar */}
                  <div className="pt-1 space-y-2">
                    {!mostrarObservar ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          disabled={!listoEnviarDecanato || busyActionId === revisandoExp.id}
                          onClick={() => void handleEnviarADecanato(revisandoExp)}
                          className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                        >
                          {busyActionId === revisandoExp.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                          <span>Enviar a Decanato</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyActionId === revisandoExp.id}
                          onClick={() => setMostrarObservar(true)}
                          className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          <span>Observar</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMostrarObservar(false)}
                          className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === revisandoExp.id}
                          onClick={() => void handleObservarRequisitos(revisandoExp)}
                          className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          {busyActionId === revisandoExp.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Enviar observación</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {asesorModalExp && (
          <AsignarAsesorModal
            expediente={asesorModalExp}
            isSubmitting={busyActionId === asesorModalExp.id}
            onClose={() => setAsesorModalExp(null)}
            onConfirm={docente => handleAprobarRequisitos(asesorModalExp, docente)}
          />
        )}

        {editorDocUi && (
          <DocumentoOficialEditorModal
            isOpen={Boolean(editorDocUi)}
            expedienteId={editorDocUi.expediente.id}
            codigoProyecto={
              editorDocUi.expediente.codigo_proyecto_institucional ||
              editorDocUi.expediente.codigo_std ||
              editorDocUi.expediente.id
            }
            tipo={editorDocUi.tipo}
            onClose={() => setEditorDocUi(null)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // VISTA DIVIDIDA (60/40): REVISAR DICTÁMENES DEL JURADO Y ELEVAR A DECANATO
  // =========================================================================
  if (elevandoProyExp) {
    const exp = expedientes.find(e => e.id === elevandoProyExp.id) || elevandoProyExp;
    const jur = dbService.getJuradoByExpedienteId(exp.id);
    const det = exp.dictamenes_detallados;
    const miembros = [
      {
        cargo: 'Presidente',
        nombre: jur?.presidente_nombre || det?.presidente?.jurado_nombre || 'Presidente',
        sentido: det?.presidente?.sentido || jur?.dictamen_presidente || 'PENDIENTE'
      },
      {
        cargo: 'Secretario',
        nombre: jur?.secretario_nombre || det?.secretario?.jurado_nombre || 'Secretario',
        sentido: det?.secretario?.sentido || jur?.dictamen_secretario || 'PENDIENTE'
      },
      {
        cargo: 'Vocal',
        nombre: jur?.vocal_nombre || det?.vocal?.jurado_nombre || 'Vocal',
        sentido: det?.vocal?.sentido || jur?.dictamen_vocal || 'PENDIENTE'
      }
    ];
    const pdfTabs: EmbeddedPdfTabItem[] = [];
    const proyUrl = exp.proyecto_subsanado_url || exp.proyecto_url;
    if (proyUrl) {
      pdfTabs.push({
        id: 'anteproyecto',
        label: 'Proyecto Evaluado',
        url: proyUrl,
        filename: exp.proyecto_subsanado_nombre || exp.proyecto_nombre || `Proyecto_${exp.codigo_proyecto_institucional || exp.codigo_std}.pdf`
      });
    }
    const rdJurUrl = exp.resolucion_jurados_data?.archivo_pdf_url;
    if (rdJurUrl) {
      pdfTabs.push({
        id: 'rd-jurado',
        label: 'Resolución de Jurado',
        url: rdJurUrl,
        filename: exp.resolucion_jurados_data?.archivo_pdf_nombre || 'Resolucion_Jurado.pdf'
      });
    }

    return (
      <div className="space-y-4">
        {renderHeader()}

        <button
          type="button"
          onClick={() => setElevandoProyExp(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-400 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a pendientes</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <EmbeddedPdfPreview
              tabs={pdfTabs}
              fallbackTitle="Proyecto de Tesis Evaluado"
              fallbackSubtitle={exp.titulo}
              heightClass="h-[68vh]"
            />
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                Aprobado por el Jurado Evaluador
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                Remitir a Decanato para Resolución de Aprobación
              </h3>
              <p className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                {exp.codigo_proyecto_institucional || exp.codigo_std}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white">{exp.tesista_nombre}</p>
              <p className="text-slate-600 dark:text-slate-300 leading-snug">{exp.titulo}</p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase text-slate-500">Dictámenes del Jurado</p>
              {miembros.map(m => (
                <div
                  key={m.cargo}
                  className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">{m.cargo}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{m.nombre}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{m.sentido === 'APROBADO' ? 'Aprobado' : m.sentido}</span>
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const res = dbService.elevarProyectoADecanato(exp.id);
                if (!res.ok) {
                  emitAppToast({ title: 'No se pudo elevar', message: res.error || 'Error', variant: 'warning' });
                  return;
                }
                emitAppToast({
                  title: 'Expediente remitido a Decanato',
                  message: `${exp.codigo_proyecto_institucional || exp.codigo_std} fue remitido a Decanato para la emisión de la Resolución de Aprobación de Proyecto.`,
                  variant: 'success'
                });
                setElevandoProyExp(null);
                setExpedientes(dbService.getExpedientes());
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Remitir a Decanato</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA DIVIDIDA (60/40): REVISAR RESOLUCIÓN DECANAL Y NOTIFICAR A TESISTA/ASESOR
  // =========================================================================
  if (revisandoRdExp) {
    const exp = expedientes.find(e => e.id === revisandoRdExp.id) || revisandoRdExp;
    const sust = dbService.getSustentacionByExpediente(exp.id);
    const resolucionesDec = dbService.getResolucionesFirmadasDecanato();

    const esRdAsesorPend =
      Boolean(exp.resolucion_asesor_nro) &&
      !exp.resolucion_asesor_data?.recepcionada_ui &&
      (exp.etapa_actual === 1 ||
        exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
        Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por));

    const stepIdRd: 'paso-d1' | 'paso-d2' | 'paso-d3' | 'paso-d4' =
      esRdAsesorPend || exp.etapa_actual === 1
        ? 'paso-d1'
        : exp.etapa_actual === 2
        ? 'paso-d2'
        : exp.etapa_actual === 3
        ? 'paso-d3'
        : 'paso-d4';

    const nroRd =
      stepIdRd === 'paso-d1'
        ? exp.resolucion_asesor_nro || exp.resolucion_asesor_data?.numero_resolucion || 'RD de Asesor'
        : stepIdRd === 'paso-d2'
        ? exp.resolucion_jurado_nro || exp.resolucion_jurados_data?.numero_resolucion || 'RD de Jurado'
        : stepIdRd === 'paso-d3'
        ? exp.resolucion_aprobacion_proyecto || exp.resolucion_aprobacion_proyecto_data?.numero_resolucion || 'RD de Proyecto'
        : sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro || exp.resolucion_sustentacion_data?.numero_resolucion || 'RD de Sustentación';

    const regDec = Object.values(resolucionesDec).find(r => r.expedienteId === exp.id && r.stepId === stepIdRd);
    const pdfUrlRd =
      (stepIdRd === 'paso-d1'
        ? exp.resolucion_asesor_data?.archivo_pdf_url
        : stepIdRd === 'paso-d2'
        ? exp.resolucion_jurados_data?.archivo_pdf_url
        : stepIdRd === 'paso-d3'
        ? exp.resolucion_aprobacion_proyecto_data?.archivo_pdf_url
        : exp.resolucion_sustentacion_data?.archivo_pdf_url) ||
      regDec?.archivoPdfUrl ||
      `/api/plantillas/resolucion-decanato-preview?expedienteId=${encodeURIComponent(exp.id)}&stepId=${stepIdRd}&numero=${encodeURIComponent(nroRd)}`;

    const pdfNameRd =
      (stepIdRd === 'paso-d1'
        ? exp.resolucion_asesor_data?.archivo_pdf_nombre
        : stepIdRd === 'paso-d2'
        ? exp.resolucion_jurados_data?.archivo_pdf_nombre
        : stepIdRd === 'paso-d3'
        ? exp.resolucion_aprobacion_proyecto_data?.archivo_pdf_nombre
        : exp.resolucion_sustentacion_data?.archivo_pdf_nombre) ||
      regDec?.archivoPdfNombre ||
      `${nroRd.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    const tituloRdLabel =
      stepIdRd === 'paso-d1'
        ? 'Resolución de Designación de Asesor'
        : stepIdRd === 'paso-d2'
        ? 'Resolución de Designación de Jurado'
        : stepIdRd === 'paso-d3'
        ? 'Resolución de Aprobación de Proyecto'
        : 'Resolución de Programación de Sustentación';

    const destinatariosTexto =
      stepIdRd === 'paso-d2'
        ? 'Jurado Evaluador (Presidente, Secretario y Vocal), Asesor y Tesista'
        : `Tesista (${exp.tesista_nombre}) y Docente Asesor (${exp.asesor_nombre || 'Designado'})`;

    const botonNotificarTexto =
      stepIdRd === 'paso-d2'
        ? 'Remitir a Jurados y Tesista'
        : 'Notificar al Tesista y al Asesor';

    return (
      <div className="space-y-4">
        {renderHeader()}

        <button
          type="button"
          onClick={() => setRevisandoRdExp(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-400 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a pendientes</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* IZQUIERDA (60%): PDF real de la Resolución emitida por Decanato */}
          <div className="lg:col-span-7">
            <EmbeddedPdfPreview
              url={pdfUrlRd}
              filename={pdfNameRd}
              fallbackTitle={`${tituloRdLabel} — ${nroRd}`}
              fallbackSubtitle={exp.titulo}
              heightClass="h-[68vh]"
            />
          </div>

          {/* DERECHA (40%): Detalle y envío oficial al Tesista y Asesor */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 space-y-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                Emitida por Decanato
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                {tituloRdLabel}
              </h3>
              <p className="font-mono font-black text-[#0b5394] dark:text-sky-300 text-sm">
                {nroRd}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Código de proyecto</span>
                <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                  {exp.codigo_proyecto_institucional || exp.codigo_std || exp.id}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">Proyecto</span>
                <p className="text-slate-800 dark:text-slate-200 font-semibold leading-snug mt-0.5">
                  {exp.titulo}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-semibold text-slate-500 block">Destinatarios de notificación</span>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {destinatariosTexto}
                </p>
              </div>
            </div>

            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={() => {
                  handleNotificarRdPendiente(exp);
                  setRevisandoRdExp(null);
                }}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{botonNotificarTexto}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISTA DETALLE DE PROYECTO EN "TODOS LOS PROYECTOS"
  // =========================================================================
  if (verProyectoDetalle) {
    const freshDetalle = expedientes.find(e => e.id === verProyectoDetalle.id) || verProyectoDetalle;
    return (
      <div className="space-y-4">
        {renderHeader()}
        <ExpedienteSeguimientoView
          expediente={freshDetalle}
          currentUser={currentUser}
          onBack={() => setVerProyectoDetalle(null)}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
        />
      </div>
    );
  }

  // =========================================================================
  // RENDER PRINCIPAL SEGÚN SECCIÓN ACTIVA
  // =========================================================================
  const proyectosFiltrados = expedientes.filter(exp => {
    if (filtroProyectos === 'ESPERANDO_RD') {
      if (!expedientesEsperandoRdDecanato.some(e => e.id === exp.id)) return false;
    } else if (filtroProyectos === 'CONCLUIDOS') {
      if ((exp.estado_expediente as string) !== 'CONCLUIDO') return false;
    } else if (filtroProyectos === 'ACTIVOS') {
      if ((exp.estado_expediente as string) === 'CONCLUIDO') return false;
    }
    if (!busquedaProyectos.trim()) return true;
    const q = busquedaProyectos.toLowerCase();
    return (
      (exp.codigo_proyecto_institucional || '').toLowerCase().includes(q) ||
      (exp.codigo_std || '').toLowerCase().includes(q) ||
      exp.tesista_nombre.toLowerCase().includes(q) ||
      exp.titulo.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {renderHeader()}
      {renderFourKpis()}

      {/* 1. RESUMEN GENERAL -> Tabla limpia "Pendientes prioritarios" */}
      {section === 'ui-resumen' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Pendientes prioritarios
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Solicitudes y expedientes que requieren atención de la Unidad de Investigación
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
              {pendientesPrioritarios.length} en cola
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-bold">Código</th>
                  <th className="py-3 px-4 font-bold">Solicitante / Trámite</th>
                  <th className="py-3 px-4 font-bold">Plazo</th>
                  <th className="py-3 px-4 font-bold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendientesPrioritarios.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 px-4 text-center text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Todo al día. No hay trámites pendientes en este momento.
                      </span>
                    </td>
                  </tr>
                ) : (
                  pendientesPrioritarios.map(item => {
                    const dl = getDeadlineBadge(item.diasRestantes);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300 whitespace-nowrap">
                          {item.codigo}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">{item.solicitante}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                            {item.descripcion}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${dl.cls}`}>
                            <Clock className="w-3 h-3" />
                            {dl.text}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={item.onAction}
                            className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs transition-colors shadow-2xs"
                          >
                            {item.accionLabel}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. SOLICITUDES DE ACCESO (FUT DE TESISTAS) */}
      {section === 'ui-solicitudes-usuario' && (
        <SolicitudesUsuarioUiPanel onUpdated={() => setDbVersion(v => v + 1)} />
      )}

      {/* 2B. GESTIÓN DE USUARIOS DEL SISTEMA */}
      {section === 'ui-gestion-usuarios' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Gestión de Usuarios del Sistema
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cree cuentas de Docentes (Asesor / Jurado), personal de oficinas o Tesistas, active/desactive cuentas o cambie contraseñas
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <GestionUsuariosUiPanel onUpdated={() => setDbVersion(v => v + 1)} />
          </div>
        </section>
      )}

      {/* 3. REVISAR REQUISITOS */}
      {section === 'ui-revisar-requisitos' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Expedientes por revisar requisitos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Abra un expediente para revisar sus documentos en pantalla dividida y aprobar o solicitar correcciones
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {expedientesPorRevisarReq.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
                No hay expedientes pendientes de revisión de requisitos.
              </div>
            ) : (
              expedientesPorRevisarReq.map(exp => {
                const dl = getDeadlineBadge(estimateDaysRemaining(exp.fecha_ingreso_std_externo || exp.fecha_creacion, 10));
                return (
                  <div
                    key={exp.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#0b5394] bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                          {exp.codigo_tramite_std_externo || exp.codigo_proyecto_institucional || exp.codigo_std}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${dl.cls}`}>
                          {dl.text}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-slate-900 dark:text-white">{exp.titulo}</p>
                      <p className="text-slate-500">
                        Tesista: {exp.tesista_nombre} • Asesor propuesto: {exp.asesor_nombre || 'Por definir'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevisandoExpId(exp.id)}
                      className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold shrink-0"
                    >
                      Revisar expediente
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* 4. DESIGNAR JURADOS (DIRECTO POR UNIDAD DE INVESTIGACIÓN -> DECANATO) */}
      {section === 'ui-elevar-comite' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Solicitudes listas para Designar Jurados Evaluadores
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyectos con V°B° del asesor y F.U.T. derivado por Mesa de Partes. Registre la terna (Presidente, Secretario y Vocal) para remitirla directo a Decanato.
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {expedientesPorElevarComite.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
                No hay solicitudes pendientes de designación de jurados.
              </div>
            ) : (
              expedientesPorElevarComite.map(exp => (
                <div
                  key={exp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                      {exp.codigo_proyecto_institucional || exp.codigo_std}
                    </span>
                    <p className="font-bold text-sm text-slate-900 dark:text-white mt-1">{exp.titulo}</p>
                    <p className="text-slate-500">
                      Tesista: {exp.tesista_nombre} • Asesor: {exp.asesor_nombre}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setVerProyectoDetalle(exp)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Ver expediente</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyActionId === exp.id}
                      onClick={() => void abrirModalDesignarJurado(exp)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      {busyActionId === exp.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Users className="w-3.5 h-3.5" />
                      )}
                      <span>Designar Jurados</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 5. TODOS LOS PROYECTOS */}
      {section === 'ui-todos-proyectos' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
              {(
                [
                  { id: 'TODOS', label: 'Todos' },
                  { id: 'ESPERANDO_RD', label: `Esperando RD (${expedientesEsperandoRdDecanato.length})` },
                  { id: 'ACTIVOS', label: 'En curso' },
                  { id: 'CONCLUIDOS', label: 'Concluidos' }
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltroProyectos(f.id)}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    filtroProyectos === f.id
                      ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busquedaProyectos}
                onChange={e => setBusquedaProyectos(e.target.value)}
                placeholder="Buscar código, tesista o título..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0b5394]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-bold">Código</th>
                  <th className="py-3 px-4 font-bold">Proyecto / Tesista</th>
                  <th className="py-3 px-4 font-bold">Etapa</th>
                  <th className="py-3 px-4 font-bold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {proyectosFiltrados.map(exp => {
                  const sustRow = dbService.getSustentacionByExpediente(exp.id);
                  const tieneRdPendiente =
                    (Boolean(exp.resolucion_asesor_nro) &&
                      !exp.resolucion_asesor_data?.recepcionada_ui &&
                      (exp.etapa_actual === 1 ||
                        exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
                        Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por))) ||
                    (exp.etapa_actual === 2 && Boolean(exp.resolucion_jurado_nro)) ||
                    (exp.etapa_actual === 3 && Boolean(exp.resolucion_aprobacion_proyecto)) ||
                    ((exp.etapa_actual === 5 || exp.etapa_actual === 6) &&
                      Boolean(sustRow?.resolucion_sustentacion || exp.resolucion_sustentacion_nro) &&
                      !exp.resolucion_sustentacion_data?.recepcionada_ui);

                  return (
                  <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300 whitespace-nowrap">
                      {exp.codigo_proyecto_institucional || exp.codigo_std || exp.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{exp.titulo}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Tesista: {exp.tesista_nombre} • {exp.escuela_profesional}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[11px]">
                        Etapa {exp.etapa_actual} de 7
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                        {tieneRdPendiente && (
                          <button
                            type="button"
                            onClick={() => setRevisandoRdExp(exp)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 shadow-2xs"
                          >
                            <FileCheck className="w-3.5 h-3.5" />
                            <span>Ver RD y Notificar</span>
                          </button>
                        )}
                        {(exp as any).formato01_firma_asesor_pendiente && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void downloadRealPdf(
                                  `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(exp.id)}`,
                                  `Formato_N01_${exp.codigo_proyecto_institucional || exp.codigo_std || exp.id}.pdf`
                                )
                              }
                              title="Descargar Formato N° 1 con nombre del asesor asignado"
                              className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Formato 01</span>
                            </button>
                            <label className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{busyActionId === exp.id ? 'Subiendo...' : 'Subir F01 firmado'}</span>
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                disabled={busyActionId === exp.id}
                                onChange={e => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) void handleSubirFormato01FirmadoUi(exp, f);
                                }}
                              />
                            </label>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setVerProyectoDetalle(exp)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                          <span>Ver seguimiento</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {asesorModalExp && (
        <AsignarAsesorModal
          expediente={asesorModalExp}
          isSubmitting={busyActionId === asesorModalExp.id}
          onClose={() => setAsesorModalExp(null)}
          onConfirm={docente => handleAprobarRequisitos(asesorModalExp, docente)}
        />
      )}

      {juradoModalExp && (
        <DesignarJuradosModal
          expediente={juradoModalExp}
          isSubmitting={busyActionId === juradoModalExp.id}
          onClose={() => setJuradoModalExp(null)}
          onConfirm={handleConfirmarTernaJuradoUi}
        />
      )}

      {confirmandoSustExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0b5394] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5" />
                <div>
                  <h3 className="text-sm font-black tracking-tight">Programar Sustentación y Elevar a Decanato</h3>
                  <p className="text-[11px] text-blue-100">
                    {confirmandoSustExp.codigo_proyecto_institucional || confirmandoSustExp.codigo_std || confirmandoSustExp.id} • {confirmandoSustExp.tesista_nombre}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmandoSustExp(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                Mesa de Partes (STD) derivó el expediente completo (<strong>F.U.T.</strong> + <strong>Voucher TUPA N° 401</strong> + <strong>Constancia de Similitud / Antiplagio</strong>). Asigne fecha, hora y lugar para generar el Informe de UI y elevarlo a <strong>Decanato</strong>.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Fecha de Sustentación</span>
                  <input
                    type="date"
                    value={fechaSustInput}
                    onChange={e => setFechaSustInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Hora de Inicio</span>
                  <input
                    type="time"
                    value={horaSustInput}
                    onChange={e => setHoraSustInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">Modalidad</span>
                <select
                  value={modSustInput}
                  onChange={e => setModSustInput(e.target.value as 'PRESENCIAL' | 'VIRTUAL')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="PRESENCIAL">Presencial (Auditorio / Campus UNDC)</option>
                  <option value="VIRTUAL">Virtual (Sala Institucional)</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {modSustInput === 'VIRTUAL' ? 'Enlace o Sala Virtual' : 'Auditorio / Lugar de Sustentación'}
                </span>
                <input
                  type="text"
                  value={lugarSustInput}
                  onChange={e => setLugarSustInput(e.target.value)}
                  placeholder="Ej. Auditorio Principal UNDC - Campus Académico"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </label>

              {/* Informe de Sustentación (UI -> Decanato) */}
              {(() => {
                const expAny = confirmandoSustExp as any;
                const infSubido = Boolean(expAny.informe_sustentacion_pdf_url || expAny.informe_sustentacion_subido_ui);
                return (
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Informe de Sustentación (UI -&gt; Decanato)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          infSubido
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-[#0b5394] border border-blue-200'
                        }`}
                      >
                        {infSubido ? 'PDF Adjunto' : 'Formato oficial listo'}
                      </span>
                    </div>
                    {infSubido && expAny.informe_sustentacion_nombre && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate font-medium">
                        {expAny.informe_sustentacion_nombre}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditorDocUi({ expediente: confirmandoSustExp, tipo: 'INFORME_SUSTENTACION' })}
                        disabled={busyActionId === confirmandoSustExp.id}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-[#0b5394]" />
                        <span>Editar / Descargar</span>
                      </button>
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{infSubido ? 'Reemplazar PDF' : 'Subir Informe PDF'}</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          disabled={busyActionId === confirmandoSustExp.id}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) void handleSubirDocumentoUi(confirmandoSustExp, 'INFORME_SUSTENTACION', f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmandoSustExp(null)}
                disabled={busyActionId === confirmandoSustExp.id}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmarFechaSustentacionUi()}
                disabled={busyActionId === confirmandoSustExp.id}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {busyActionId === confirmandoSustExp.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Programar Fecha y Elevar a Decanato</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {editorDocUi && (
        <DocumentoOficialEditorModal
          isOpen={Boolean(editorDocUi)}
          expedienteId={editorDocUi.expediente.id}
          codigoProyecto={
            editorDocUi.expediente.codigo_proyecto_institucional ||
            editorDocUi.expediente.codigo_std ||
            editorDocUi.expediente.id
          }
          tipo={editorDocUi.tipo}
          onClose={() => setEditorDocUi(null)}
        />
      )}
    </div>
  );
};
