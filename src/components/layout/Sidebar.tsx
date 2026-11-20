import React, { useState, useEffect, useMemo, startTransition } from 'react';
import {
  LayoutDashboard,
  CheckCircle2,
  Lock,
  Inbox,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  FlaskConical,
  FileBadge,
  BarChart3,
  FolderKanban,
  FilePlus2,
  Upload,
  FileCheck,
  ClipboardCheck,
  Users
} from 'lucide-react';
import { RolUsuario, EtapaTitulacion } from '../../types';
import {
  dbService,
  matchesRol,
  validarPermisoYPrecondicion
} from '../../services/db';
import { buildAdminPendientesRows } from '../dashboards/AdminBandejaPendientes';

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
    { id: 'doc-mis-proyectos', codigo: '01', titulo: 'MIS PROYECTOS', fase: '', recurso: '' },
    { id: 'doc-nuevo-proyecto', codigo: '02', titulo: 'INICIAR UN NUEVO PROYECTO', fase: '', recurso: '' },
    { id: 'doc-subir-proyecto', codigo: '03', titulo: 'SUBIR ARCHIVO DE PROYECTO', fase: '', recurso: '' },
    { id: 'doc-subir-trimestral', codigo: '04', titulo: 'SUBIR INFORME TRIMESTRAL', fase: '', recurso: '' },
    { id: 'doc-subir-final', codigo: '05', titulo: 'SUBIR INFORME FINAL', fase: '', recurso: '' },
    { id: 'doc-estudiantes-cargo', codigo: '06', titulo: 'PROYECTOS DE ESTUDIANTES A CARGO', fase: '', recurso: '' },
    { id: 'doc-evaluar-estudiantes', codigo: '07', titulo: 'EVALUAR PROYECTOS DE ESTUDIANTES', fase: '', recurso: '' }
  ],
  'Comité de Investigación': [
    { id: 'paso-c1', codigo: '01', titulo: 'Evaluación Temática', fase: '', recurso: '' },
    { id: 'paso-c2', codigo: '02', titulo: 'Propuesta de Jurados', fase: '', recurso: '' }
  ],
  'Jurado Evaluador': [
    { id: 'doc-mis-proyectos', codigo: '01', titulo: 'MIS PROYECTOS', fase: '', recurso: '' },
    { id: 'doc-nuevo-proyecto', codigo: '02', titulo: 'INICIAR UN NUEVO PROYECTO', fase: '', recurso: '' },
    { id: 'doc-subir-proyecto', codigo: '03', titulo: 'SUBIR ARCHIVO DE PROYECTO', fase: '', recurso: '' },
    { id: 'doc-subir-trimestral', codigo: '04', titulo: 'SUBIR INFORME TRIMESTRAL', fase: '', recurso: '' },
    { id: 'doc-subir-final', codigo: '05', titulo: 'SUBIR INFORME FINAL', fase: '', recurso: '' },
    { id: 'doc-estudiantes-cargo', codigo: '06', titulo: 'PROYECTOS DE ESTUDIANTES A CARGO', fase: '', recurso: '' },
    { id: 'doc-evaluar-estudiantes', codigo: '07', titulo: 'EVALUAR PROYECTOS DE ESTUDIANTES', fase: '', recurso: '' }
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

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  currentUserRole,
  activeStepId,
  onSelectStepId
}) => {
  const [dbVersion, setDbVersion] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gedipi_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const unsub = dbService.subscribe(() => setDbVersion(v => v + 1));
    return () => unsub();
  }, []);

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
      if (onSelectStepId) {
        onSelectStepId(stepId);
      }
      if (activeView !== 'dashboard') {
        onSelectView('dashboard');
      }
    });
  };

  // =========================================================================
  // CONTADORES DINÁMICOS PARA ESTUDIANTE Y DOCENTE (MANUALES GEDIPI)
  // =========================================================================
  const studentCounts = useMemo(() => {
    const misExp = expedientes;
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
      misProyectos: misExp.length,
      presentarProyecto: presentarProyectoHabilitado,
      presentarParcial: presentarParcialPendiente,
      presentarFinal: presentarFinalHabilitado
    };
  }, [expedientes, dbVersion]);

  const docenteCounts = useMemo(() => {
    const pDocs = dbService.getProyectosDocentes();
    const propios = pDocs.filter(
      p => p.docente_lider_nombre === currentUser.nombre || p.docente_lider_id === currentUser.id
    );
    const proyectosLista = propios.length > 0 ? propios : pDocs;

    const subirProyectoCount = proyectosLista.filter(p => p.estado === 'ACTIVO' && (p.informes_trimestrales?.length || 0) === 0).length;
    const subirTrimestralCount = proyectosLista.filter(p => p.estado === 'ACTIVO').length;
    const subirFinalCount = proyectosLista.filter(p => (p.informes_trimestrales?.length || 0) >= 3 && p.estado !== 'CONCLUIDO').length;

    let evaluarPendientes = 0;
    for (const exp of expedientes) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);

      if (currentUserRole === 'Asesor / Coasesor') {
        const needsVboProy = Boolean(exp.proyecto_url) && !exp.vbo_asesor_proyecto?.emitido;
        const needsParcial = infs.some(i => i.archivo_url && i.conformidad_asesor === 'PENDIENTE');
        const needsVboFinal = Boolean(exp.informe_final_url) && exp.etapa_actual === 5 && !sust?.aptitud_jurado;
        if (needsVboProy || needsParcial || needsVboFinal) evaluarPendientes++;
      } else if (currentUserRole === 'Jurado Evaluador') {
        const needsDictamenProy =
          exp.etapa_actual === 3 &&
          jur &&
          (jur.dictamen_presidente === 'PENDIENTE' || jur.dictamen_secretario === 'PENDIENTE' || jur.dictamen_vocal === 'PENDIENTE');
        const needsAptitud =
          exp.etapa_actual === 5 &&
          Boolean(exp.informe_final_url) &&
          sust?.aptitud_jurado !== 'APTO';
        const needsCalif =
          exp.etapa_actual === 6 && !sust?.acta_sustentacion_data && !sust?.nota_acta;
        if (needsDictamenProy || needsAptitud || needsCalif) evaluarPendientes++;
      }
    }

    return {
      misProyectos: proyectosLista.length,
      subirProyecto: subirProyectoCount,
      subirTrimestral: subirTrimestralCount,
      subirFinal: subirFinalCount,
      estudiantesCargo: expedientes.length,
      evaluarEstudiantes: evaluarPendientes
    };
  }, [expedientes, currentUserRole, currentUser.id, currentUser.nombre, dbVersion]);

  const ferias = dbService.getFeriasFinfo();
  const pendientesAdminCount = useMemo(
    () =>
      buildAdminPendientesRows({
        currentUser,
        expedientes,
        ferias
      }).length,
    [currentUser, expedientes, ferias, dbVersion]
  );

  // =========================================================================
  // 1. SIDEBAR BLANCO MANUAL GEDIPI PARA ESTUDIANTE (5 OPCIONES EXACTAS)
  // =========================================================================
  if (currentUserRole === 'Tesista') {
    const activeId = activeStepId && activeStepId.startsWith('est-') ? activeStepId : 'est-mis-proyectos';
    const studentOptions = [
      { id: 'est-mis-proyectos', label: 'MIS PROYECTOS', count: studentCounts.misProyectos, icon: FolderKanban },
      { id: 'est-nuevo-proyecto', label: 'INICIAR UN NUEVO PROYECTO', count: null as number | null, icon: FilePlus2 },
      { id: 'est-presentar-proyecto', label: 'PRESENTAR PROYECTO', count: studentCounts.presentarProyecto, icon: Upload },
      { id: 'est-presentar-parcial', label: 'PRESENTAR INFORME PARCIAL', count: studentCounts.presentarParcial, icon: FileCheck },
      { id: 'est-presentar-final', label: 'PRESENTAR INFORME FINAL', count: studentCounts.presentarFinal, icon: CheckCircle2 }
    ];

    return (
      <aside
        className={`${
          isCollapsed ? 'w-16' : 'w-64'
        } bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 h-[calc(100vh-72px)] select-none transition-all duration-200`}
      >
        <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          {!isCollapsed && (
            <span className="text-[11px] font-black uppercase tracking-wider text-[#0b5394] dark:text-sky-400">
              MENÚ ESTUDIANTE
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

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1.5" aria-label="Opciones del Estudiante GEDIPI">
          {studentOptions.map(opt => {
            const isActive = activeView === 'dashboard' && activeId === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStepClick(opt.id)}
                title={opt.label}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded-md text-xs font-bold transition-colors border ${
                  isActive
                    ? 'bg-[#0b5394] text-white border-[#0b5394] shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 text-left">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0b5394] dark:text-sky-400'}`} />
                  {!isCollapsed && <span className="leading-snug">{opt.label}</span>}
                </span>

                {!isCollapsed && opt.count !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black shrink-0 ${
                      isActive
                        ? 'bg-white text-[#0b5394]'
                        : 'bg-[#0b5ed7] text-white'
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
  }

  // =========================================================================
  // 2. SIDEBAR BLANCO MANUAL GEDIPI PARA DOCENTE / ASESOR / JURADO (7 OPCIONES)
  // =========================================================================
  if (currentUserRole === 'Asesor / Coasesor' || currentUserRole === 'Jurado Evaluador') {
    const defaultDocId = 'doc-evaluar-estudiantes';
    const activeId = activeStepId && activeStepId.startsWith('doc-') ? activeStepId : defaultDocId;
    const docenteOptions = [
      { id: 'doc-mis-proyectos', label: 'MIS PROYECTOS', count: docenteCounts.misProyectos, icon: FolderKanban },
      { id: 'doc-nuevo-proyecto', label: 'INICIAR UN NUEVO PROYECTO', count: null as number | null, icon: FilePlus2 },
      { id: 'doc-subir-proyecto', label: 'SUBIR ARCHIVO DE PROYECTO', count: docenteCounts.subirProyecto, icon: Upload },
      { id: 'doc-subir-trimestral', label: 'SUBIR INFORME TRIMESTRAL', count: docenteCounts.subirTrimestral, icon: FileCheck },
      { id: 'doc-subir-final', label: 'SUBIR INFORME FINAL', count: docenteCounts.subirFinal, icon: CheckCircle2 },
      { id: 'doc-estudiantes-cargo', label: 'PROYECTOS DE ESTUDIANTES A CARGO', count: docenteCounts.estudiantesCargo, icon: Users },
      { id: 'doc-evaluar-estudiantes', label: 'EVALUAR PROYECTOS DE ESTUDIANTES', count: docenteCounts.evaluarEstudiantes, icon: ClipboardCheck }
    ];

    return (
      <aside
        className={`${
          isCollapsed ? 'w-16' : 'w-64'
        } bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 h-[calc(100vh-72px)] select-none transition-all duration-200`}
      >
        <div className="px-3 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          {!isCollapsed && (
            <span className="text-[11px] font-black uppercase tracking-wider text-[#0b5394] dark:text-sky-400">
              MENÚ {currentUserRole === 'Jurado Evaluador' ? 'JURADO' : 'DOCENTE / ASESOR'}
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

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1.5" aria-label="Opciones del Docente GEDIPI">
          {docenteOptions.map(opt => {
            const isActive = activeView === 'dashboard' && activeId === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStepClick(opt.id)}
                title={opt.label}
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded-md text-xs font-bold transition-colors border ${
                  isActive
                    ? 'bg-[#0b5394] text-white border-[#0b5394] shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 text-left">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0b5394] dark:text-sky-400'}`} />
                  {!isCollapsed && <span className="leading-snug">{opt.label}</span>}
                </span>

                {!isCollapsed && opt.count !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black shrink-0 ${
                      isActive ? 'bg-white text-[#0b5394]' : 'bg-[#0b5ed7] text-white'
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
  }

  // =========================================================================
  // 3. SIDEBAR PARA ROLES ADMINISTRATIVOS Y LOGÍSTICA FINFO
  // =========================================================================
  const itemsFlujo = FLUJOS_POR_ROL[currentUserRole] || FLUJOS_POR_ROL['Unidad de Investigación'];
  const notifs = dbService.getNotificaciones();
  const unreadStdCount = notifs.filter(n => !n.leido && matchesRol(n.destino_rol, currentUserRole)).length;
  const proyectosDocentesActivos = dbService.getProyectosDocentes().filter(p => p.estado !== 'CONCLUIDO').length;
  const tramitesEspecialesPendientes = dbService.getTramitesEspeciales().filter(t => t.estado !== 'APROBADO').length;
  const excedenciasPendientes = dbService
    .getRegistrosGobernanzaSimilitud()
    .filter(g => g.tipo_registro === 'EXCEDENCIA_ETICA' && g.dictamen_comite_etica === 'PENDIENTE').length;

  const isResumenActive = activeView === 'dashboard' && (!activeStepId || activeStepId === 'resumen');

  const getStepStatus = (item: FlujoItemMenu, index: number): 'COMPLETADO' | 'ACTUAL' | 'BLOQUEADO' => {
    if (currentUserRole === 'Decanato') {
      const decanatoFirmas = dbService.getResolucionesFirmadasDecanato();
      const d2Firmado = !!decanatoFirmas['paso-d2'];
      const d3Firmado = !!decanatoFirmas['paso-d3'];
      const d4Firmado = !!decanatoFirmas['paso-d4'];
      const d5Firmado = !!decanatoFirmas['paso-d5'];

      if (item.id === 'paso-d1') return 'COMPLETADO';
      if (item.id === 'paso-d2') return d2Firmado ? 'COMPLETADO' : 'ACTUAL';
      if (item.id === 'paso-d3') return d3Firmado ? 'COMPLETADO' : 'ACTUAL';
      if (item.id === 'paso-d4') return d4Firmado ? 'COMPLETADO' : d3Firmado ? 'ACTUAL' : 'BLOQUEADO';
      if (item.id === 'paso-d5') return d5Firmado ? 'COMPLETADO' : 'ACTUAL';
    }
    if (index === 0) return 'ACTUAL';
    return index <= 2 ? 'ACTUAL' : 'BLOQUEADO';
  };

  return (
    <aside
      className={`${
        isCollapsed ? 'w-20' : 'w-72'
      } bg-[#0B2545] dark:bg-slate-950 text-white flex-shrink-0 flex flex-col border-r border-slate-700/50 dark:border-slate-800 h-[calc(100vh-72px)] select-none transition-all duration-300 ease-in-out`}
    >
      <div className="p-3 border-b border-white/10 flex items-center gap-2">
        <button
          onClick={() =>
            startTransition(() => {
              onSelectStepId?.('resumen');
              onSelectView('dashboard');
            })
          }
          title="Bandeja de Trámites Pendientes"
          className={`flex-1 flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
          } py-2.5 rounded-xl font-bold transition-all text-xs ${
            isResumenActive
              ? 'bg-[#F59E0B] text-slate-950 shadow-md font-extrabold ring-2 ring-[#F59E0B]/50'
              : 'text-slate-200 hover:bg-white/10 border border-white/10'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <LayoutDashboard className={`w-4 h-4 flex-shrink-0 ${isResumenActive ? 'text-slate-950' : 'text-[#F59E0B]'}`} />
            {!isCollapsed && <span className="truncate">Trámites Pendientes</span>}
          </span>
          {!isCollapsed && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black flex-shrink-0 ${
                isResumenActive
                  ? 'bg-slate-950 text-amber-300'
                  : pendientesAdminCount > 0
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 text-slate-300'
              }`}
              title="Trámites pendientes de su área"
            >
              {pendientesAdminCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={toggleCollapse}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-colors flex-shrink-0"
          title={isCollapsed ? 'Expandir barra lateral' : 'Colapsar'}
        >
          {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar text-xs">
        {itemsFlujo.map((item, idx) => {
          const status = getStepStatus(item, idx);
          const isSelected = activeView === 'dashboard' && activeStepId === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleStepClick(item.id)}
              title={`${item.codigo} — ${item.titulo}`}
              className={`w-full text-left ${
                isCollapsed ? 'px-2 justify-center' : 'px-3 justify-between'
              } py-2.5 rounded-xl transition-all flex items-center gap-2 border ${
                isSelected
                  ? 'border-[#F59E0B] bg-[#1E3A8A] text-white font-extrabold shadow-md ring-1 ring-[#F59E0B]/60'
                  : 'bg-white/5 hover:bg-white/15 text-slate-200 border-white/5 hover:border-[#F59E0B]/40'
              }`}
            >
              <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? '' : 'flex-1'}`}>
                <span
                  className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded flex-shrink-0 ${
                    isSelected ? 'bg-[#F59E0B] text-slate-950 font-black' : 'text-[#F59E0B] bg-black/35'
                  }`}
                >
                  {item.codigo}
                </span>
                {!isCollapsed && (
                  <span className={`text-xs truncate leading-normal ${isSelected ? 'text-white font-bold' : 'text-slate-200 font-medium'}`}>
                    {item.titulo}
                  </span>
                )}
              </div>
              {!isCollapsed && (
                <div className="flex-shrink-0 ml-1">
                  {status === 'COMPLETADO' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  {status === 'ACTUAL' && (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F59E0B]" />
                    </span>
                  )}
                  {status === 'BLOQUEADO' && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-2.5 border-t border-white/10 space-y-1.5">
        <button
          onClick={() => startTransition(() => onSelectView('std-bandeja'))}
          className={`w-full text-left ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
          } py-2 rounded-xl text-slate-300 hover:bg-white/10 flex items-center text-xs transition-colors ${
            activeView === 'std-bandeja' ? 'bg-white/20 text-white font-bold ring-1 ring-[#F59E0B]' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Inbox className="w-4 h-4 text-[#F59E0B] flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Bandeja Trámite STD</span>}
          </div>
          {!isCollapsed && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${unreadStdCount > 0 ? 'bg-rose-500 text-white' : 'bg-[#F59E0B]/20 text-[#F59E0B]'}`}>
              {unreadStdCount > 0 ? `${unreadStdCount} nuevo` : 'Al día'}
            </span>
          )}
        </button>

        {(currentUserRole === 'Comité de Investigación' || currentUserRole === 'Unidad de Investigación') && (
          <button
            onClick={() => startTransition(() => onSelectView('investigacion-docente'))}
            className={`w-full text-left ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-xl text-slate-300 hover:bg-white/10 flex items-center text-xs transition-colors ${
              activeView === 'investigacion-docente' ? 'bg-white/20 text-white font-bold ring-1 ring-[#F59E0B]' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FlaskConical className="w-4 h-4 text-sky-400 flex-shrink-0" />
              {!isCollapsed && <span className="truncate">Proyectos Docentes</span>}
            </div>
            {!isCollapsed && (
              <span className="text-[10px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full font-black">
                {proyectosDocentesActivos}
              </span>
            )}
          </button>
        )}

        {(currentUserRole === 'Mesa de Partes (STD)' ||
          currentUserRole === 'Unidad de Investigación' ||
          currentUserRole === 'Decanato') && (
          <button
            onClick={() => startTransition(() => onSelectView('tramites-especiales'))}
            className={`w-full text-left ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-xl text-slate-300 hover:bg-white/10 flex items-center text-xs transition-colors ${
              activeView === 'tramites-especiales' ? 'bg-white/20 text-white font-bold ring-1 ring-[#F59E0B]' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileBadge className="w-4 h-4 text-amber-300 flex-shrink-0" />
              {!isCollapsed && <span className="truncate">Trámites Especiales</span>}
            </div>
            {!isCollapsed && tramitesEspecialesPendientes > 0 && (
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-black">
                {tramitesEspecialesPendientes}
              </span>
            )}
          </button>
        )}

        {(currentUserRole === 'Unidad de Investigación' || currentUserRole === 'Decanato') && (
          <>
            <button
              onClick={() => startTransition(() => onSelectView('reportes'))}
              className={`w-full text-left ${
                isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
              } py-2 rounded-xl text-slate-300 hover:bg-white/10 flex items-center text-xs transition-colors ${
                activeView === 'reportes' ? 'bg-white/20 text-white font-bold ring-1 ring-[#F59E0B]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <BarChart3 className="w-4 h-4 text-[#F59E0B] flex-shrink-0" />
                {!isCollapsed && <span className="truncate">Reportes SUNEDU/VRI</span>}
              </div>
            </button>

            <button
              onClick={() => startTransition(() => onSelectView('auditoria'))}
              className={`w-full text-left ${
                isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
              } py-2 rounded-xl text-slate-300 hover:bg-white/10 flex items-center text-xs transition-colors ${
                activeView === 'auditoria' ? 'bg-white/20 text-white font-bold ring-1 ring-[#F59E0B]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                {!isCollapsed && <span className="truncate">Matriz Auditoría</span>}
              </div>
              {!isCollapsed && (
                <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-bold">
                  {excedenciasPendientes > 0 ? `${excedenciasPendientes} Ética` : 'OTI'}
                </span>
              )}
            </button>
          </>
        )}
      </div>
    </aside>
  );
};
