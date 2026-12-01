import React, { useState, useEffect, useMemo, startTransition } from 'react';
import {
  LayoutDashboard,
  CheckCircle2,
  Inbox,
  PanelLeftClose,
  PanelLeftOpen,
  FileBadge,
  BarChart3,
  FolderKanban,
  FilePlus2,
  Upload,
  FileCheck,
  ClipboardCheck,
  Users,
  UserPlus,
  AlertTriangle,
  Send,
  Clock,
  BookOpen,
  ArrowRightLeft
} from 'lucide-react';
import { RolUsuario, EtapaTitulacion, SolicitudUsuarioApiItem, TramiteMesaPartesItem } from '../../types';
import {
  dbService,
  validarPermisoYPrecondicion,
  validarPermisoFinfo
} from '../../services/db';
import { proyectosApi, ContadoresTesistaResponse } from '../../services/proyectosApi';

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
  | 'formatos'
  | 'investigacion-docente'
  | 'tramites-especiales'
  | 'reportes';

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
  id: string;
  codigo: string;
  titulo: string;
  fase: string;
  recurso: string;
}

export const FLUJOS_POR_ROL: Record<string, FlujoItemMenu[]> = {
  'Tesista': [
    { id: 'est-mis-proyectos', codigo: '01', titulo: 'MIS PROYECTOS', fase: '', recurso: '' },
    { id: 'est-nuevo-proyecto', codigo: '02', titulo: 'INICIAR UN NUEVO PROYECTO', fase: '', recurso: '' },
    { id: 'est-presentar-proyecto', codigo: '03', titulo: 'PRESENTAR PROYECTO', fase: '', recurso: '' },
    { id: 'est-presentar-parcial', codigo: '04', titulo: 'PRESENTAR INFORME PARCIAL', fase: '', recurso: '' },
    { id: 'est-presentar-final', codigo: '05', titulo: 'PRESENTAR INFORME FINAL', fase: '', recurso: '' }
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
    { id: 'doc-por-revisar', codigo: '01', titulo: 'Por Revisar / Evaluar', fase: '', recurso: '' },
    { id: 'doc-mis-asesorados', codigo: '02', titulo: 'Mis Asesorados', fase: '', recurso: '' },
    { id: 'doc-historial', codigo: '03', titulo: 'Historial', fase: '', recurso: '' }
  ],
  'Comité de Investigación': [
    { id: 'paso-c1', codigo: '01', titulo: 'Evaluación Temática', fase: '', recurso: '' },
    { id: 'paso-c2', codigo: '02', titulo: 'Propuesta de Jurados', fase: '', recurso: '' }
  ],
  'Jurado Evaluador': [
    { id: 'doc-por-revisar', codigo: '01', titulo: 'Por Revisar / Evaluar', fase: '', recurso: '' },
    { id: 'doc-mis-asesorados', codigo: '02', titulo: 'Mis Asesorados', fase: '', recurso: '' },
    { id: 'doc-historial', codigo: '03', titulo: 'Historial', fase: '', recurso: '' }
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

interface ExclusiveMenuOption {
  id: string;
  label: string;
  count: number | null;
  icon: React.ComponentType<{ className?: string }>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  currentUserRole,
  activeStepId,
  onSelectStepId
}) => {
  const [dbVersion, setDbVersion] = useState(0);
  const [apiCounters, setApiCounters] = useState<ContadoresTesistaResponse | null>(null);
  const [mpTramitesLive, setMpTramitesLive] = useState<TramiteMesaPartesItem[] | null>(null);
  const [solUsuariosLive, setSolUsuariosLive] = useState<SolicitudUsuarioApiItem[] | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gedipi_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const unsub = dbService.subscribe(() => setDbVersion(v => v + 1));
    const onProyUpdated = () => setDbVersion(v => v + 1);
    window.addEventListener('gedipi:proyectos-updated', onProyUpdated);
    return () => {
      unsub();
      window.removeEventListener('gedipi:proyectos-updated', onProyUpdated);
    };
  }, []);

  useEffect(() => {
    if (currentUserRole !== 'Tesista') return;
    let mounted = true;
    proyectosApi
      .fetchContadoresTesista()
      .then(res => {
        if (mounted && res?.ok) setApiCounters(res);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [currentUserRole, dbVersion]);

  useEffect(() => {
    if (currentUserRole !== 'Mesa de Partes (STD)' && currentUserRole !== 'Unidad de Investigación') return;
    let mounted = true;
    if (currentUserRole === 'Mesa de Partes (STD)') {
      proyectosApi
        .fetchMesaPartesBandeja()
        .then(res => {
          if (mounted && res?.ok && Array.isArray(res.tramites)) {
            setMpTramitesLive(res.tramites);
          }
        })
        .catch(() => {});
    }
    proyectosApi
      .fetchSolicitudesUsuarioRol()
      .then(res => {
        if (mounted && res?.ok && Array.isArray(res.solicitudes)) {
          setSolUsuariosLive(res.solicitudes);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [currentUserRole, dbVersion]);

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem('gedipi_sidebar_collapsed', String(next));
    } catch {
      // ignore
    }
  };

  const expedientes = dbService.getExpedientes();
  const currentUser = dbService.getCurrentUser();

  const handleStepClick = (stepId: string) => {
    startTransition(() => {
      onSelectStepId?.(stepId);
      if (activeView !== 'dashboard') {
        onSelectView('dashboard');
      }
    });
  };

  const renderExclusiveSidebar = (
    headerLabel: string,
    options: ExclusiveMenuOption[],
    activeOptionId: string,
    ariaLabel: string
  ) => (
    <aside
      className={`${
        isCollapsed ? 'w-16' : 'w-64'
      } bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 h-[calc(100vh-72px)] select-none transition-all duration-200`}
    >
      <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        {!isCollapsed && (
          <span className="text-[11px] font-black uppercase tracking-wider text-[#0b5394] dark:text-sky-400 truncate">
            {headerLabel}
          </span>
        )}
        <button
          type="button"
          onClick={toggleCollapse}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
          title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2.5 space-y-1.5" aria-label={ariaLabel}>
        {options.map(opt => {
          const isActive = activeView === 'dashboard' && activeOptionId === opt.id;
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleStepClick(opt.id)}
              title={opt.label}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
              } py-2.5 rounded-xl text-xs font-bold transition-colors border ${
                isActive
                  ? 'bg-[#0b5394] text-white border-[#0b5394] shadow-2xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0 text-left">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0b5394] dark:text-sky-400'}`} />
                {!isCollapsed && <span className="leading-snug truncate">{opt.label}</span>}
              </span>

              {!isCollapsed && opt.count !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-black shrink-0 ${
                    isActive
                      ? 'bg-white text-[#0b5394]'
                      : opt.count > 0
                      ? 'bg-blue-100 text-[#0b5394] dark:bg-slate-800 dark:text-sky-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );

  // =========================================================================
  // 1. TESISTA
  // =========================================================================
  const studentCounts = useMemo(() => {
    const misExp = expedientes;
    const puedePresentarProyecto = misExp.some(exp => {
      const check = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', 'Tesista', exp);
      return check.permitido || Boolean(exp.proyecto_url);
    });
    const presentarProyectoHabilitado = misExp.some(exp => {
      const check = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', 'Tesista', exp);
      return check.permitido && !exp.proyecto_url;
    })
      ? 1
      : 0;

    const presentarParcialPendiente = misExp.some(exp => {
      const infs = dbService.getInformesByExpediente(exp.id);
      return ([1, 2, 3] as const).some(num => {
        const inf = infs.find(i => i.numero_informe === num);
        const check = validarPermisoYPrecondicion('E4_SUBIR_INFORME_PARCIAL', 'Tesista', exp, {
          informes: infs,
          numeroInforme: num
        });
        return check.permitido && (!inf || inf.conformidad_asesor === 'PENDIENTE' || inf.conformidad_asesor === 'OBSERVADO') && !inf?.archivo_url;
      });
    })
      ? 1
      : 0;

    const presentarFinalHabilitado = misExp.some(exp => {
      const infs = dbService.getInformesByExpediente(exp.id);
      const check = validarPermisoYPrecondicion('E5_SUBIR_INFORME_FINAL', 'Tesista', exp, { informes: infs });
      return check.permitido && !exp.informe_final_url;
    })
      ? 1
      : 0;

    return {
      misProyectos: apiCounters ? apiCounters.mis_proyectos : misExp.length,
      puedePresentarProyecto,
      presentarProyecto: presentarProyectoHabilitado,
      presentarParcial: apiCounters ? apiCounters.presentar_informe_parcial : presentarParcialPendiente,
      presentarFinal: apiCounters ? apiCounters.presentar_informe_final : presentarFinalHabilitado
    };
  }, [expedientes, dbVersion, apiCounters]);

  if (currentUserRole === 'Tesista') {
    const activeId = activeStepId && activeStepId.startsWith('est-') ? activeStepId : 'est-mis-proyectos';
    const studentItems = [
      { id: 'est-mis-proyectos', label: 'Mis Proyectos', count: studentCounts.misProyectos, icon: FolderKanban },
      { id: 'est-nuevo-proyecto', label: 'Iniciar un Nuevo Proyecto', count: null, icon: FilePlus2 },
      ...(studentCounts.puedePresentarProyecto
        ? [{ id: 'est-presentar-proyecto', label: 'Presentar Proyecto', count: studentCounts.presentarProyecto, icon: Upload }]
        : []),
      { id: 'est-presentar-parcial', label: 'Presentar Informe Parcial', count: studentCounts.presentarParcial, icon: FileCheck },
      { id: 'est-presentar-final', label: 'Presentar Informe Final', count: studentCounts.presentarFinal, icon: CheckCircle2 }
    ];
    return renderExclusiveSidebar(
      'MENÚ ESTUDIANTE',
      studentItems,
      activeId,
      'Menú del Tesista'
    );
  }

  // =========================================================================
  // 2. UNIDAD DE INVESTIGACIÓN (5 ACCESOS EXCLUSIVOS)
  // =========================================================================
  if (currentUserRole === 'Unidad de Investigación') {
    const cuentasPorAprobar =
      solUsuariosLive !== null
        ? solUsuariosLive.filter(s => s.estado_flujo === 'DERIVADO_A_UI').length
        : dbService
            .getSolicitudesUsuario()
            .filter(s => s.estado_flujo === 'DERIVADO_A_UI' || (!s.estado_flujo && s.estado === 'PENDIENTE')).length;

    const requisitosPorRevisar = expedientes.filter(exp => {
      if (exp.etapa_actual !== 1) return false;
      const docsExp = dbService.getDocumentosPorExpediente(exp.id);
      const extraDocs = docsExp.length > 0 || exp.requiere_checklist_etapa1 ? docsExp : undefined;
      return (
        exp.estado_std_etapa1 === 'DERIVADO_A_UI' ||
        (!exp.informe_tecnico_data &&
          validarPermisoYPrecondicion('E1_INFORME_TECNICO_ASESOR', 'Unidad de Investigación', exp, {
            documentos: extraDocs
          }).permitido)
      );
    }).length;

    const porElevarComite = expedientes.filter(
      exp =>
        (exp.etapa_actual === 2 || exp.etapa_actual === 3) &&
        !exp.acta_comite_data &&
        !exp.resolucion_jurado_nro &&
        (exp.estado_eleccion_jurado === 'EN_UI' ||
          exp.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
          (exp.solicitud_jurado_fut_data?.derivado_a_ui &&
            exp.estado_eleccion_jurado !== 'EN_DECANATO_RD' &&
            exp.estado_eleccion_jurado !== 'JURADO_DESIGNADO'))
    ).length;

    const activeUiId =
      activeStepId && activeStepId.startsWith('ui-') ? activeStepId : 'ui-resumen';

    return renderExclusiveSidebar(
      'UNIDAD DE INVESTIGACIÓN',
      [
        { id: 'ui-resumen', label: 'Resumen General', count: null, icon: LayoutDashboard },
        { id: 'ui-solicitudes-usuario', label: 'Solicitudes de Acceso (FUT)', count: cuentasPorAprobar, icon: UserPlus },
        { id: 'ui-gestion-usuarios', label: 'Gestión de Usuarios', count: null, icon: Users },
        { id: 'ui-revisar-requisitos', label: 'Revisar Requisitos', count: requisitosPorRevisar, icon: FileCheck },
        { id: 'ui-elevar-comite', label: 'Designar Jurados', count: porElevarComite, icon: Send },
        { id: 'ui-todos-proyectos', label: 'Todos los Proyectos', count: expedientes.length, icon: FolderKanban }
      ],
      activeUiId,
      'Menú Unidad de Investigación'
    );
  }

  // =========================================================================
  // 3. DECANATO (2 ACCESOS EXCLUSIVOS: Por Firmar y Resoluciones Emitidas)
  // =========================================================================
  if (currentUserRole === 'Decanato') {
    const porFirmarCount = expedientes.filter(exp => {
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const p1 = validarPermisoYPrecondicion('E1_EMITIR_RD_ASESOR', 'Decanato', exp).permitido && !exp.resolucion_asesor_nro;
      const p2 =
        (exp.estado_eleccion_jurado === 'EN_DECANATO_RD' ||
          validarPermisoYPrecondicion('E2_EMITIR_RD_JURADOS', 'Decanato', exp, { jurado: jur }).permitido) &&
        !exp.resolucion_jurado_nro;
      const p3 =
        validarPermisoYPrecondicion('E3_EMITIR_RD_APROBACION_PROYECTO', 'Decanato', exp, { jurado: jur }).permitido &&
        !exp.resolucion_aprobacion_proyecto;
      const p4 =
        validarPermisoYPrecondicion('E5_EMITIR_RD_SUSTENTACION', 'Decanato', exp, { sust }).permitido &&
        !sust?.resolucion_sustentacion;
      return p1 || p2 || p3 || p4;
    }).length;

    const emitidasCount = Object.keys(dbService.getResolucionesFirmadasDecanato()).length;
    const activeDecId =
      activeStepId && activeStepId.startsWith('dec-') ? activeStepId : 'dec-por-firmar';

    return renderExclusiveSidebar(
      'DECANATO',
      [
        { id: 'dec-por-firmar', label: 'Por Firmar', count: porFirmarCount, icon: FileBadge },
        { id: 'dec-emitidas', label: 'Resoluciones Emitidas', count: emitidasCount, icon: CheckCircle2 }
      ],
      activeDecId,
      'Menú Decanato'
    );
  }

  // =========================================================================
  // 4. ASESOR / COASESOR Y JURADO EVALUADOR (3 ACCESOS EXCLUSIVOS)
  // =========================================================================
  if (currentUserRole === 'Asesor / Coasesor' || currentUserRole === 'Jurado Evaluador') {
    let porRevisarCount = 0;
    let misAsesoradosCount = 0;
    let misJuradosCount = 0;
    let historialCount = 0;

    for (const exp of expedientes) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const esAsesor = dbService.esAsesorDelExpediente(currentUser, exp);
      const miCargo = dbService.obtenerCargoJuradoUsuario(currentUser, exp, jur);
      const esJuradoActivo = !esAsesor && Boolean(miCargo && miCargo !== 'Accesitario');

      if (!esAsesor && !esJuradoActivo) continue;
      if (esAsesor) misAsesoradosCount += 1;
      if (esJuradoActivo) misJuradosCount += 1;

      if (esAsesor) {
        const expAny = exp as any;
        const f01Pend =
          expAny.formato01_firma_asesor_pendiente === true &&
          Boolean(expAny.asesor_autorizado_ui || expAny.asesor_asignado_ui || exp.resolucion_asesor_nro);
        const vboPend =
          validarPermisoYPrecondicion('E2_VBO_ASESOR', currentUserRole, exp).permitido &&
          !exp.vbo_asesor_proyecto?.emitido;
        const infPend = infs.some(i => i.archivo_url && i.conformidad_asesor === 'PENDIENTE');
        const finPend =
          validarPermisoYPrecondicion('E5_VBO_ASESOR_INFORME_FINAL', currentUserRole, exp, { informes: infs }).permitido &&
          Boolean(exp.informe_final_url) &&
          sust?.aptitud_jurado !== 'APTO';

        if (f01Pend || vboPend || infPend || finPend) porRevisarCount += 1;
        if (exp.vbo_asesor_proyecto?.emitido || infs.some(i => i.conformidad_asesor === 'APROBADO')) historialCount += 1;
      }

      if (esJuradoActivo && miCargo) {
        const votoActual =
          miCargo === 'Presidente'
            ? exp.dictamenes_detallados?.presidente?.sentido || jur?.dictamen_presidente || 'PENDIENTE'
            : miCargo === 'Secretario'
            ? exp.dictamenes_detallados?.secretario?.sentido || jur?.dictamen_secretario || 'PENDIENTE'
            : exp.dictamenes_detallados?.vocal?.sentido || jur?.dictamen_vocal || 'PENDIENTE';

        const dictPend =
          validarPermisoYPrecondicion('E3_EMITIR_DICTAMEN_JURADO', currentUserRole, exp, { jurado: jur }).permitido &&
          votoActual === 'PENDIENTE';
        const aptPend =
          validarPermisoYPrecondicion('E5_DICTAMINAR_APTITUD_JURADO', currentUserRole, exp, { sust }).permitido &&
          Boolean(exp.informe_final_url) &&
          sust?.aptitud_jurado !== 'APTO';
        const sustPend =
          validarPermisoYPrecondicion('E6_CALIFICAR_SUSTENTACION', currentUserRole, exp, { sust }).permitido &&
          !sust?.acta_sustentacion_data &&
          !sust?.nota_acta;

        if (dictPend || aptPend || sustPend) porRevisarCount += 1;
        if (votoActual !== 'PENDIENTE' || Boolean(sust?.nota_acta)) historialCount += 1;
      }
    }

    const activeDocId =
      activeStepId && activeStepId.startsWith('doc-') ? activeStepId : 'doc-por-revisar';

    return renderExclusiveSidebar(
      'PORTAL DOCENTE',
      [
        { id: 'doc-por-revisar', label: 'Por Revisar / Evaluar', count: porRevisarCount, icon: ClipboardCheck },
        { id: 'doc-mis-asesorados', label: 'Mis Asesorados', count: misAsesoradosCount, icon: Users },
        { id: 'doc-mis-jurados', label: 'Mis Jurados', count: misJuradosCount, icon: FileCheck },
        { id: 'doc-historial', label: 'Historial', count: historialCount, icon: Clock }
      ],
      activeDocId,
      'Menú Docente'
    );
  }

  // =========================================================================
  // 5. BIBLIOTECA CENTRAL (2 ACCESOS EXCLUSIVOS)
  // =========================================================================
  if (currentUserRole === 'Biblioteca Central') {
    const sustentaciones = dbService.getSustentaciones();
    const porValidar = expedientes.filter(exp => {
      const sust = sustentaciones.find(s => s.expediente_id === exp.id);
      const yaPublicada = Boolean(sust?.constancia_repositorio_url || exp.constancia_repositorio_data);
      return !yaPublicada && (exp.etapa_actual >= 6 || Boolean(exp.informe_final_url));
    }).length;

    const publicadas = expedientes.filter(exp => {
      const sust = sustentaciones.find(s => s.expediente_id === exp.id);
      return Boolean(sust?.constancia_repositorio_url || exp.constancia_repositorio_data);
    }).length;

    const activeBibId =
      activeStepId && activeStepId.startsWith('bib-') ? activeStepId : 'bib-por-validar';

    return renderExclusiveSidebar(
      'BIBLIOTECA CENTRAL',
      [
        { id: 'bib-por-validar', label: 'Por Validar para Repositorio', count: porValidar, icon: BookOpen },
        { id: 'bib-publicadas', label: 'Tesis Publicadas', count: publicadas, icon: CheckCircle2 }
      ],
      activeBibId,
      'Menú Biblioteca Central'
    );
  }

  // =========================================================================
  // 6. MESA DE PARTES (STD) (3 ACCESOS EXCLUSIVOS)
  // =========================================================================
  if (currentUserRole === 'Mesa de Partes (STD)') {
    const mpSource = mpTramitesLive ?? dbService.getTramitesMesaPartes();
    const solMpList = solUsuariosLive ?? [];
    const solIngresos = solMpList.filter(s => s.estado_flujo === 'EN_MESA_PARTES').length;
    const solDerivados = solMpList.filter(
      s => s.estado_flujo === 'DERIVADO_A_UI' || s.estado_flujo === 'APROBADO' || s.estado_flujo === 'RECHAZADO'
    ).length;
    const solObservados = solMpList.filter(s => s.estado_flujo === 'OBSERVADO_STD').length;

    const ingresosCount =
      mpSource.filter(
        t => t.estado_std === 'INGRESADO' || t.estado_std === 'SUBSANADO' || t.estado_std === 'EN_REVISION_STD'
      ).length + solIngresos;
    const derivadosCount = mpSource.filter(t => t.estado_std === 'DERIVADO_A_UI').length + solDerivados;
    const observadosCount = mpSource.filter(t => t.estado_std === 'OBSERVADO').length + solObservados;

    const activeMpId =
      activeStepId && activeStepId.startsWith('mp-') ? activeStepId : 'mp-ingresos';
    const derivacionStdCount = dbService.getNotificacionesVisiblesUsuario(currentUserRole).length;

    return renderExclusiveSidebar(
      'MESA DE PARTES',
      [
        { id: 'mp-ingresos', label: 'Bandeja de Ingresos', count: ingresosCount, icon: Inbox },
        { id: 'mp-derivacion-std', label: 'Módulo de Derivación', count: derivacionStdCount, icon: ArrowRightLeft },
        { id: 'mp-derivados', label: 'Derivados a UI', count: derivadosCount, icon: Send },
        { id: 'mp-observados', label: 'Observados', count: observadosCount, icon: AlertTriangle }
      ],
      activeMpId,
      'Accesos de Mesa de Partes'
    );
  }

  // =========================================================================
  // 7. COMITÉ DE INVESTIGACIÓN (3 ACCESOS EXCLUSIVOS)
  // =========================================================================
  if (currentUserRole === 'Comité de Investigación') {
    const porAsignarCount = expedientes.filter(
      e =>
        e.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
        (e.etapa_actual === 2 &&
          !e.acta_comite_data &&
          !e.resolucion_jurado_nro &&
          validarPermisoYPrecondicion('E2_PROPONER_TERNA_COMITE', 'Comité de Investigación', e).permitido)
    ).length;

    const enviadosDecanatoCount = expedientes.filter(
      e =>
        e.estado_eleccion_jurado === 'EN_DECANATO_RD' ||
        (Boolean(e.acta_comite_data) && !e.resolucion_jurado_nro && e.estado_eleccion_jurado !== 'JURADO_DESIGNADO')
    ).length;

    const historialComiteCount = expedientes.filter(
      e => e.estado_eleccion_jurado === 'JURADO_DESIGNADO' || Boolean(e.resolucion_jurado_nro)
    ).length;

    const activeComId =
      activeStepId && activeStepId.startsWith('com-') ? activeStepId : 'com-por-asignar';

    return renderExclusiveSidebar(
      'COMITÉ DE INVESTIGACIÓN',
      [
        { id: 'com-por-asignar', label: 'Por Asignar Jurado', count: porAsignarCount, icon: Users },
        { id: 'com-enviados-decanato', label: 'Enviados a Decanato', count: enviadosDecanatoCount, icon: Send },
        { id: 'com-historial', label: 'Historial', count: historialComiteCount, icon: Clock }
      ],
      activeComId,
      'Accesos del Comité de Investigación'
    );
  }

  // =========================================================================
  // 8. ROLES ADMINISTRATIVOS FINFO (OPP, DGA, ABASTECIMIENTO, TESORERÍA)
  // =========================================================================
  const ferias = dbService.getFeriasFinfo();
  const finfoPorAtender = ferias.filter(f => {
    if (currentUserRole === 'OPP') return validarPermisoFinfo('FINFO_EVALUAR_OPP', 'OPP', f).permitido && f.presupuesto_ceplan_opp?.estado !== 'APROBADO';
    if (currentUserRole === 'DGA') return Boolean(f.resolucion_decanato) && f.requerimiento_tdr_poi?.estado !== 'VALIDADO_DGA';
    if (currentUserRole === 'Oficina de Abastecimiento') return validarPermisoFinfo('FINFO_ORDEN_SERVICIO', 'Oficina de Abastecimiento', f).permitido && f.orden_compra_servicio?.estado !== 'EMITIDA';
    if (currentUserRole === 'Contabilidad / Tesorería') return validarPermisoFinfo('FINFO_SIAF_PAGO', 'Contabilidad / Tesorería', f).permitido && f.estado_pago_siaf !== 'PAGADO';
    return f.estado_pago_siaf !== 'PAGADO';
  }).length;

  const finfoCompletados = ferias.length - finfoPorAtender;
  const activeFinfoId =
    activeStepId && activeStepId.startsWith('finfo-') ? activeStepId : 'finfo-por-atender';

  return renderExclusiveSidebar(
    currentUserRole.toUpperCase(),
    [
      { id: 'finfo-por-atender', label: 'Por Atender', count: finfoPorAtender, icon: Inbox },
      { id: 'finfo-eventos', label: 'Solicitudes de Eventos', count: ferias.length, icon: BarChart3 },
      { id: 'finfo-historial', label: 'Aprobados', count: finfoCompletados, icon: CheckCircle2 }
    ],
    activeFinfoId,
    'Menú Administrativo FINFO'
  );
};
