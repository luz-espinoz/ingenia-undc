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
  Loader2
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
import { EmbeddedPdfPreview, EmbeddedPdfTabItem } from '../common/EmbeddedPdfPreview';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { emitAppToast } from '../common/ToastContainer';
import { AsignarAsesorModal, DocenteDisponibilidadItem } from './AsignarAsesorModal';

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
  | 'ui-revisar-requisitos'
  | 'ui-elevar-comite'
  | 'ui-todos-proyectos';

interface PrioritarioItem {
  id: string;
  codigo: string;
  solicitante: string;
  descripcion: string;
  diasRestantes: number;
  accionLabel: 'Crear cuenta' | 'Revisar expediente' | 'Elevar a Comité' | 'Notificar RD' | 'Consolidar y Elevar a Decanato' | 'Emitir Constancia Final';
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

  // Todos los proyectos: filtro + seguimiento individual
  const [filtroProyectos, setFiltroProyectos] = useState<'TODOS' | 'ESPERANDO_RD' | 'ACTIVOS' | 'CONCLUIDOS'>('TODOS');
  const [busquedaProyectos, setBusquedaProyectos] = useState('');
  const [verProyectoDetalle, setVerProyectoDetalle] = useState<ExpedienteTitulacion | null>(null);

  const section: UiSection = useMemo(() => {
    if (
      activeStepId === 'ui-solicitudes-usuario' ||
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
        exp.etapa_actual === 2 &&
        !exp.acta_comite_data &&
        (exp.estado_eleccion_jurado === 'EN_UI' ||
          (exp.solicitud_jurado_fut_data?.derivado_a_ui &&
            exp.estado_eleccion_jurado !== 'EN_COMITE_INVESTIGACION' &&
            exp.estado_eleccion_jurado !== 'EN_DECANATO_RD' &&
            exp.estado_eleccion_jurado !== 'JURADO_DESIGNADO'))
    );
  }, [expedientes]);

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
        exp.etapa_actual === 5 &&
        sust?.aptitud_jurado === 'APTO' &&
        sust?.pago_tasas_validado &&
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

  const notificarAsesorYTesista = (exp: ExpedienteTitulacion, asunto: string, mensaje: string) => {
    const cod = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
    dbService.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: cod,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Tesista',
      tipo_documento: 'NOTIFICACION',
      canal: 'Correo Electrónico',
      asunto,
      mensaje,
      leido: false,
      prioridad: 'ALTA'
    });
    dbService.agregarNotificacion({
      expediente_id: exp.id,
      codigo_std: cod,
      origen_rol: 'Unidad de Investigación',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Asesor / Coasesor',
      tipo_documento: 'NOTIFICACION',
      canal: 'Correo Electrónico',
      asunto,
      mensaje,
      leido: false,
      prioridad: 'ALTA'
    });
  };

  const handleNotificarRdPendiente = (exp: ExpedienteTitulacion) => {
    try {
      const sust = dbService.getSustentacionByExpediente(exp.id);
      if (exp.etapa_actual === 1 && exp.resolucion_asesor_nro) {
        if (!exp.resolucion_asesor_data?.recepcionada_ui && exp.subactividad_etapa1 !== 'RD_ASESOR_RECEPCIONADA_UI') {
          dbService.recepcionarResolucionAsesorUnidad(exp.id);
        }
        dbService.notificarResolucionYPasarEtapa2(exp.id);
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d1', exp.resolucion_asesor_nro);
        notificarAsesorYTesista(
          exp,
          `Notificación de Resolución de Designación de Asesor (${exp.resolucion_asesor_nro})`,
          `La Unidad de Investigación recepcionó la ${exp.resolucion_asesor_nro} emitida por Decanato. Queda habilitada la Etapa 2 (Presentación de Anteproyecto).`
        );
        emitAppToast({
          title: 'Resolución de Asesor notificada',
          message: 'Se notificó al asesor y al tesista. El proyecto avanzó a Etapa 2 (Anteproyecto).',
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
        emitAppToast({
          title: 'RD de Proyecto notificada',
          message: 'Se notificó al asesor y tesista. Se habilitó la Etapa 4 (Informes Parciales).',
          variant: 'success'
        });
      } else if (exp.etapa_actual === 5 && (sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro)) {
        const rdSust = sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro || 'RD-SUST';
        marcarResolucionRecepcionadaUi(exp.id, 'paso-d4', rdSust);
        notificarAsesorYTesista(
          exp,
          `Notificación de Autorización de Sustentación (${rdSust})`,
          `La Unidad de Investigación recepcionó la ${rdSust} que aprueba el Informe Final y autoriza el acto público de sustentación.`
        );
        dbService.updateExpediente({
          ...exp,
          etapa_actual: 6,
          turno_rol: 'Jurado Evaluador',
          turno_descripcion: 'Realizar acto público de sustentación y registrar Acta de Sustentación.'
        });
        emitAppToast({
          title: 'RD de Sustentación notificada',
          message: 'Se notificó al asesor y al tesista. Queda habilitada la Etapa 6 (Sustentación Pública).',
          variant: 'success'
        });
      }
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({ title: 'Atención', message: err?.message || 'Acción no disponible.', variant: 'warning' });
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
        accionLabel: 'Elevar a Comité',
        onAction: () => void handleElevarComite(exp)
      });
    }

    for (const exp of expedientes) {
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const listoNotificarRdAsesor =
        exp.etapa_actual === 1 &&
        Boolean(exp.resolucion_asesor_nro) &&
        (Boolean(exp.resolucion_asesor_data?.derivado_a_ui_por) ||
          exp.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
          !exp.resolucion_asesor_data?.recepcionada_ui);
      const listoEnviarJurados =
        exp.etapa_actual === 2 && Boolean(exp.resolucion_jurado_nro);
      const listoNotificarRdProyecto =
        exp.etapa_actual === 3 && Boolean(exp.resolucion_aprobacion_proyecto);
      const listoNotificarRdSustentacion =
        exp.etapa_actual === 5 && Boolean(sust?.resolucion_sustentacion || exp.resolucion_sustentacion_nro);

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
          accionLabel: 'Notificar RD',
          onAction: () => handleNotificarRdPendiente(exp)
        });
      }

      // 5. Consolidar expediente final de Etapa 5 (FUT Sustentación derivado por STD + pago TUPA aprobado) y elevar a Decanato
      const listoConsolidarSust =
        exp.etapa_actual === 5 &&
        sust?.aptitud_jurado === 'APTO' &&
        Boolean(sust?.pago_tasas_validado) &&
        !sust?.resolucion_sustentacion &&
        !exp.resolucion_sustentacion_nro &&
        exp.subactividad_etapa5 !== 'RESOLUCION_PROGRAMACION_SUSTENTACION' &&
        (exp.turno_rol === 'Unidad de Investigación' ||
          dbService
            .getTramitesMesaPartes()
            .some(t => t.expediente_id === exp.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION' && t.estado_std === 'DERIVADO_A_UI'));

      if (listoConsolidarSust) {
        items.push({
          id: `consolidar-sust-${exp.id}`,
          codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
          solicitante: exp.tesista_nombre,
          descripcion: 'Consolidar expediente final (FUT de sustentación + pago TUPA aprobado) y elevar a Decanato para RD',
          diasRestantes: 3,
          accionLabel: 'Consolidar y Elevar a Decanato',
          onAction: () => {
            const res = dbService.enviarSolicitudSustentacionTesista(exp.id, true);
            if (!res.ok) {
              emitAppToast({ title: 'No se pudo consolidar', message: res.error || 'Error', variant: 'warning' });
            } else {
              emitAppToast({
                title: 'Expediente consolidado y elevado a Decanato',
                message: `${exp.codigo_proyecto_institucional || exp.codigo_std} pasó a Decanato para firma de la RD de Sustentación.`,
                variant: 'success'
              });
              setExpedientes(dbService.getExpedientes());
            }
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
    return tabs;
  }, [revisandoExp, docsRevision, tramitesRevision]);

  const handleAprobarRequisitos = async (exp: ExpedienteTitulacion, docente: DocenteDisponibilidadItem) => {
    setBusyActionId(exp.id);
    try {
      // 1. Asignar / confirmar Docente Asesor en PostgreSQL (valida tope máximo 3/3)
      await proyectosApi.asignarAsesorUI(exp.id, docente.id);

      // 2. Marcar documentos cargados como verificados
      for (const doc of docsRevision) {
        if (doc.archivo_url && doc.estado_verificacion !== 'VERIFICADO') {
          try {
            dbService.verificarDocumentoRequisitoEtapa1(doc.id, 'VERIFICADO');
          } catch {
            // continuar
          }
        }
      }

      // 3. Aprobar Fase 1
      await proyectosApi
        .avanzarFase(
          exp.id,
          'VERIFICAR_REQUISITOS',
          'APROBAR',
          `Requisitos verificados conformes. Asesor asignado: ${docente.nombre}. Pase a Decanato para emisión de Resolución de Asesor.`
        )
        .catch(() => {});

      const num = Math.floor(100 + Math.random() * 899);
      try {
        dbService.emitirInformeTecnico(exp.id, {
          numero_informe: `INF-UI-${num}-2026`,
          fecha_emision: new Date().toISOString().substring(0, 10),
          expediente_id: exp.id,
          pronunciamiento: 'PROCEDENTE',
          analisis_viabilidad: `Requisitos completos y asesor asignado (${docente.nombre}) disponible dentro del tope reglamentario (máx. 3 tesistas).`,
          verificacion_renacyt: Boolean(docente.es_renacyt),
          linea_pertinencia: true,
          resolucion_propuesta: `Emitir Resolución Decanal de designación de asesor a favor de ${docente.nombre}.`,
          firma_directora: currentUser.nombre
        });
      } catch {
        // sincronizado con backend
      }

      emitAppToast({
        title: 'Requisitos aprobados y asesor asignado',
        message: `Se asignó a ${docente.nombre} y el expediente continuó su proceso hacia Decanato.`,
        variant: 'success'
      });
      setAsesorModalExp(null);
      setRevisandoExpId(null);
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo asignar / aprobar',
        message: err?.message || 'Verifique la disponibilidad del asesor y los documentos.',
        variant: 'warning'
      });
    } finally {
      setBusyActionId(null);
    }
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
          Apruebe cuentas de acceso, verifique requisitos de proyectos y derive expedientes al Comité.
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
        label: 'Por elevar a Comité',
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
              <p className="text-slate-500">
                Asesor propuesto:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {revisandoExp.asesor_nombre || 'Por asignar'}
                </strong>
              </p>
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
                  placeholder="Indique con claridad qué documento o firma debe corregir el tesista..."
                  className="w-full p-3 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            {/* Botones principales claros: Aprobar / Observar */}
            <div className="pt-2 space-y-2">
              {!mostrarObservar ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busyActionId === revisandoExp.id}
                    onClick={() => setAsesorModalExp(revisandoExp)}
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    {busyActionId === revisandoExp.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>Aprobar</span>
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
        </div>

        {asesorModalExp && (
          <AsignarAsesorModal
            expediente={asesorModalExp}
            isSubmitting={busyActionId === asesorModalExp.id}
            onClose={() => setAsesorModalExp(null)}
            onConfirm={docente => handleAprobarRequisitos(asesorModalExp, docente)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // VISTA DETALLE DE PROYECTO EN "TODOS LOS PROYECTOS"
  // =========================================================================
  if (verProyectoDetalle) {
    return (
      <div className="space-y-4">
        {renderHeader()}
        <ExpedienteSeguimientoView
          expediente={verProyectoDetalle}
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

      {/* 2. SOLICITUDES DE USUARIO */}
      {section === 'ui-solicitudes-usuario' && (
        <SolicitudesUsuarioUiPanel onUpdated={() => setDbVersion(v => v + 1)} />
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

      {/* 4. ELEVAR A COMITÉ */}
      {section === 'ui-elevar-comite' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Solicitudes listas para elevar al Comité de Investigación
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyectos con visto bueno del asesor derivados por Mesa de Partes para designación de jurado
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {expedientesPorElevarComite.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-1.5" />
                No hay solicitudes pendientes de elevación al Comité.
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
                  <button
                    type="button"
                    disabled={busyActionId === exp.id}
                    onClick={() => void handleElevarComite(exp)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    {busyActionId === exp.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Elevar a Comité</span>
                  </button>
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
                {proyectosFiltrados.map(exp => (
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
                      <button
                        type="button"
                        onClick={() => setVerProyectoDetalle(exp)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                        <span>Ver seguimiento</span>
                      </button>
                    </td>
                  </tr>
                ))}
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
    </div>
  );
};
