import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Search,
  Download,
  Eye,
  X,
  ArrowRight,
  ArrowLeft,
  Lock,
  Clock,
  Loader2,
  UploadCloud,
  ExternalLink,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  ModalidadTitulacionUNDC,
  TipoDocumentoOficial,
  TipoTramiteMesaPartes,
  Usuario
} from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import {
  proyectosApi,
  CatalogosAcademicosResponse,
  ProyectoResumenRow,
  ValidacionDuplicidadResponse
} from '../../services/proyectosApi';
import { CATALOGO_DOCENTES_UNDC, DocenteInvestigador } from '../../data/docentesCatalog';
import { TESIS_REPOSITORIO_UNDC } from '../../data/initialData';
import { calcularSimilitudPropuesta } from '../../utils/similitud';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { ModalPreventivoRegistro } from '../gedipi/ModalPreventivoRegistro';
import { PerfilUsuarioModal } from '../common/PerfilUsuarioModal';
import { TooltipAyuda } from '../common/TooltipAyuda';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';
import { isRealPdfUrl, openRealPdfInNewTab, downloadRealPdf } from '../../utils/pdfViewer';
import { MesaPartesVirtualView } from '../gedipi/MesaPartesVirtualView';

interface EstudianteGedipiPortalProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

type NuevoWizardStep = 'DATOS_PRINCIPALES' | 'AUTORES_ASESOR' | 'FINANCIAMIENTO_RESUMEN' | 'COMPLETADO';

function formatEstadoBadge(estado?: string): { label: string; className: string } {
  const e = String(estado || 'VERIFICAR_REQUISITOS').toUpperCase();
  const labels: Record<string, string> = {
    VERIFICAR_REQUISITOS: '1. VERIFICAR REQUISITOS',
    PRESENTACION_ANTEPROYECTO: '2. PRESENTACIÓN ANTEPROYECTO',
    ASIGNAR_Y_EVALUAR_JURADO: '3. ASIGNAR Y EVALUAR JURADO',
    INFORMES_PARCIALES: '4. INFORMES PARCIALES',
    INFORME_FINAL: '5. INFORME FINAL',
    SUSTENTACION: '6. SUSTENTACIÓN',
    CIERRE_REPOSITORIO: '7. CIERRE Y REPOSITORIO',
    CONCLUIDO: 'CONCLUIDO'
  };
  if (e === 'CONCLUIDO') {
    return { label: labels[e], className: 'bg-emerald-100 text-emerald-800 border border-emerald-200' };
  }
  if (e === 'OBSERVADO') {
    return { label: 'OBSERVADO', className: 'bg-amber-100 text-amber-800 border border-amber-200' };
  }
  if (e === 'ASIGNAR_Y_EVALUAR_JURADO' || e === 'ASIGNAR_JURADO') {
    return { label: labels.ASIGNAR_Y_EVALUAR_JURADO, className: 'bg-indigo-100 text-indigo-800 border border-indigo-200' };
  }
  return { label: labels[e] || e.replace(/_/g, ' '), className: 'bg-blue-100 text-[#0b5394] border border-blue-200' };
}

export const EstudianteGedipiPortal: React.FC<EstudianteGedipiPortalProps> = ({
  currentUser,
  activeSection,
  onSelectSection
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [soloActivos, setSoloActivos] = useState(true);
  const [apiProyectos, setApiProyectos] = useState<ProyectoResumenRow[] | null>(null);
  const [loadingProyectos, setLoadingProyectos] = useState(false);
  const [isCleaningProcesos, setIsCleaningProcesos] = useState(false);
  const [selectedExpForVer, setSelectedExpForVer] = useState<ExpedienteTitulacion | null>(null);
  const [mpContext, setMpContext] = useState<{
    expedienteId?: string;
    tipoTramite?: TipoTramiteMesaPartes;
    tramiteId?: string;
  }>({});

  const ownExpedientes = expedientes.filter(
    e =>
      e.tesista_id === currentUser.id ||
      (!e.tesista_id && e.tesista_nombre.toLowerCase() === currentUser.nombre.toLowerCase())
  );

  // Modal de selección de modalidad (Pregrado), requisitos post-duplicidad y perfil
  const [modalidadModalStep, setModalidadModalStep] = useState<'SUBMODALIDAD' | 'CLOSED'>('SUBMODALIDAD');
  const nivelAcademico = 'PREGRADO' as const;
  const [submodalidadLabel, setSubmodalidadLabel] = useState<string>('TÍTULO PROFESIONAL');
  const [modalidadTitulacion, setModalidadTitulacion] = useState<ModalidadTitulacionUNDC>('Tesis de Pregrado');
  const [tipoProyectoNombreSel, setTipoProyectoNombreSel] = useState<string>('Tesis de Pregrado');
  const [requisitosModalOpen, setRequisitosModalOpen] = useState(false);
  const [duplicidadResult, setDuplicidadResult] = useState<ValidacionDuplicidadResponse | null>(null);
  const [checkingDuplicidad, setCheckingDuplicidad] = useState(false);
  const [perfilModalOpen, setPerfilModalOpen] = useState(false);
  const [perfilRefreshCounter, setPerfilRefreshCounter] = useState(0);

  // Catálogos desde PostgreSQL
  const [catalogos, setCatalogos] = useState<CatalogosAcademicosResponse | null>(null);

  // Estados del Wizard (Paso 1: Datos Principales, Paso 2: Autores/Asesor, Paso 3: Financiamiento/Confirmación)
  const [wizardStep, setWizardStep] = useState<NuevoWizardStep>('DATOS_PRINCIPALES');
  const [escuelaId, setEscuelaId] = useState('ep-sistemas');
  const [tipoProyectoId, setTipoProyectoId] = useState('tp-tesis');
  const [areaId, setAreaId] = useState('ar-2');
  const [lineaId, setLineaId] = useState('lin-1');
  const [sublineaId, setSublineaId] = useState('sub-11');
  const [tipoDisenoId, setTipoDisenoId] = useState('td-tecnologica');
  const [tipoInvestigacionId, setTipoInvestigacionId] = useState('ti-aplicada');
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevoResumen, setNuevoResumen] = useState('');
  const [objetivoGeneral, setObjetivoGeneral] = useState('');
  const [objetivosEspecificos, setObjetivosEspecificos] = useState('');
  const [duracionMeses, setDuracionMeses] = useState('12');
  const [radarCode, setRadarCode] = useState('');

  // Paso 2: Autores y Asesor
  const [coautorNombre, setCoautorNombre] = useState('');
  const [coautorDni, setCoautorDni] = useState('');
  const [asesoresLive, setAsesoresLive] = useState<DocenteInvestigador[]>(() => dbService.getCatalogoDocentes());
  const [modoAsesor, setModoAsesor] = useState<'DESIGNACION_UI' | 'PROPONER_DISPONIBLE'>('DESIGNACION_UI');
  const [asesorSeleccionado, setAsesorSeleccionado] = useState<DocenteInvestigador | null>(null);
  const [coasesorNombre, setCoasesorNombre] = useState('');
  const [docentePickerOpen, setDocentePickerOpen] = useState(false);
  const [docenteQuery, setDocenteQuery] = useState('');

  // Paso 3: Financiamiento opcional
  const [tipoFinanciamientoId, setTipoFinanciamientoId] = useState('tf-auto');
  const [montoFinanciamiento, setMontoFinanciamiento] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [proyectoCreadoInfo, setProyectoCreadoInfo] = useState<{
    id: string;
    codigo: string;
    codigo_std: string;
    formato_f1_url?: string;
    formato_f1_filename?: string;
    fut_designacion_url?: string;
    fut_designacion_filename?: string;
    expediente: ExpedienteTitulacion;
  } | null>(null);

  // Subida archivo modal (Presentar Proyecto / Informe Parcial / Informe Final)
  const [uploadModalTarget, setUploadModalTarget] = useState<{
    tipo: 'PROYECTO' | 'PARCIAL' | 'FINAL';
    expediente: ExpedienteTitulacion;
    numeroInforme?: 1 | 2 | 3;
  } | null>(null);
  const [uploadFileName, setUploadFileName] = useState('Documento_Tesis_UNDC_2026.pdf');
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);
  const [uploadResumen, setUploadResumen] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  const [docModal, setDocModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
    pdfUrl?: string | null;
    pdfNombre?: string;
  }>({ isOpen: false, tipo: 'FORMATO_A1', data: null });

  const MAX_PDF_SIZE_BYTES = 25 * 1024 * 1024;
  const section = activeSection && activeSection.startsWith('est-') ? activeSection : 'est-mis-proyectos';

  // Cargar catálogos jerárquicos e investigadores reales desde PostgreSQL
  useEffect(() => {
    let active = true;
    proyectosApi
      .fetchCatalogos()
      .then(res => {
        if (!active || !res?.ok) return;
        setCatalogos(res);
      })
      .catch(() => { });

    proyectosApi
      .buscarInvestigadores('')
      .then(res => {
        if (active && Array.isArray(res?.investigadores) && res.investigadores.length > 0) {
          setAsesoresLive(res.investigadores);
        }
      })
      .catch(() => { });

    return () => {
      active = false;
    };
  }, []);

  const loadMisProyectos = async (onlyActive: boolean) => {
    setLoadingProyectos(true);
    try {
      const res = await proyectosApi.fetchMisProyectos(onlyActive);
      if (res?.ok && Array.isArray(res.proyectos)) {
        setApiProyectos(res.proyectos);
      }
    } catch {
      setApiProyectos(null);
    } finally {
      setLoadingProyectos(false);
    }
  };

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      const fresh = dbService.getExpedientes();
      setExpedientes(fresh);
      if (selectedExpForVer) {
        const updated = fresh.find(e => e.id === selectedExpForVer.id);
        if (updated) setSelectedExpForVer(updated);
      }
    });
    const onProyUpdated = () => {
      void loadMisProyectos(soloActivos);
    };
    window.addEventListener('gedipi:proyectos-updated', onProyUpdated);
    return () => {
      unsub();
      window.removeEventListener('gedipi:proyectos-updated', onProyUpdated);
    };
  }, [selectedExpForVer, soloActivos]);

  useEffect(() => {
    if (section === 'est-mis-proyectos') {
      void loadMisProyectos(soloActivos);
    }
  }, [section, soloActivos, currentUser.id]);

  useEffect(() => {
    setSelectedExpForVer(null);
    if (section === 'est-nuevo-proyecto') {
      setModalidadModalStep('SUBMODALIDAD');
      setRequisitosModalOpen(false);
      setDuplicidadResult(null);
      setWizardStep('DATOS_PRINCIPALES');
      setProyectoCreadoInfo(null);
    }
  }, [section]);

  // Validación en vivo debounced (500ms) contra POST /api/expedientes/validar-duplicidad
  useEffect(() => {
    if (section !== 'est-nuevo-proyecto' || wizardStep !== 'DATOS_PRINCIPALES') return;
    const tTrim = nuevoTitulo.trim();
    if (tTrim.length < 8) {
      setDuplicidadResult(null);
      setCheckingDuplicidad(false);
      return;
    }
    let active = true;
    setCheckingDuplicidad(true);
    const timer = setTimeout(() => {
      proyectosApi
        .validarDuplicidad({
          titulo: tTrim,
          resumen: nuevoResumen.trim() || undefined,
          objetivo_general: objetivoGeneral.trim() || undefined,
          objetivos_especificos: objetivosEspecificos.trim() || undefined
        })
        .then(res => {
          if (active) setDuplicidadResult(res);
        })
        .catch(() => {
          if (!active) return;
          const localSim = calcularSimilitudPropuesta(tTrim, TESIS_REPOSITORIO_UNDC);
          const pct = Number(localSim.similitud || 0);
          setDuplicidadResult({
            ok: true,
            porcentaje_maximo: pct,
            originalidad: Number(Math.max(0, 100 - pct).toFixed(1)),
            nivel: pct >= 50 ? 'BLOQUEADO' : pct >= 35 ? 'ADVERTENCIA' : 'APROBADO',
            bloqueado: pct >= 50,
            mensaje: localSim.mensaje,
            umbral_bloqueo: 50,
            umbral_advertencia: 35,
            coincidencias: localSim.tesisCoincidente
              ? [
                {
                  codigo: localSim.tesisCoincidente.id,
                  titulo: localSim.tesisCoincidente.titulo,
                  autor: localSim.tesisCoincidente.autor,
                  anio: localSim.tesisCoincidente.ano,
                  origen: 'REPOSITORIO_HISTORICO',
                  similitud: pct
                }
              ]
              : []
          });
        })
        .finally(() => {
          if (active) setCheckingDuplicidad(false);
        });
    }, 500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [section, wizardStep, nuevoTitulo, nuevoResumen, objetivoGeneral, objetivosEspecificos]);

  // Cascada estricta Área -> Línea -> Sublínea
  const lineasFiltradas = useMemo(() => {
    if (!catalogos?.lineas_investigacion) return [];
    return catalogos.lineas_investigacion.filter(l => l.area_id === areaId);
  }, [catalogos, areaId]);

  const sublineasFiltradas = useMemo(() => {
    if (!catalogos?.sublineas_investigacion) return [];
    return catalogos.sublineas_investigacion.filter(s => s.linea_id === lineaId);
  }, [catalogos, lineaId]);

  const handleAreaChange = (newAreaId: string) => {
    setAreaId(newAreaId);
    const nextLineas = (catalogos?.lineas_investigacion || []).filter(l => l.area_id === newAreaId);
    const firstLineaId = nextLineas[0]?.id || '';
    setLineaId(firstLineaId);
    const nextSubs = (catalogos?.sublineas_investigacion || []).filter(s => s.linea_id === firstLineaId);
    setSublineaId(nextSubs[0]?.id || '');
  };

  const handleLineaChange = (newLineaId: string) => {
    setLineaId(newLineaId);
    const nextSubs = (catalogos?.sublineas_investigacion || []).filter(s => s.linea_id === newLineaId);
    setSublineaId(nextSubs[0]?.id || '');
  };

  const refresh = () => {
    const fresh = dbService.getExpedientes();
    setExpedientes(fresh);
    if (selectedExpForVer) {
      const updated = fresh.find(e => e.id === selectedExpForVer.id);
      if (updated) setSelectedExpForVer(updated);
    }
    void loadMisProyectos(soloActivos);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const validateAndSelectPdfFile = (file: File | null) => {
    setUploadError(null);
    if (!file) {
      setSelectedUploadFile(null);
      return;
    }
    const isPdfName = file.name.toLowerCase().endsWith('.pdf');
    const isPdfMime = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    if (!isPdfName || !isPdfMime) {
      setSelectedUploadFile(null);
      setUploadError(`Archivo no permitido ("${file.name}"). Solo se acepta formato PDF (.pdf).`);
      return;
    }
    if (file.size <= 0) {
      setSelectedUploadFile(null);
      setUploadError('El archivo PDF seleccionado está vacío (0 bytes).');
      return;
    }
    if (file.size > MAX_PDF_SIZE_BYTES) {
      setSelectedUploadFile(null);
      setUploadError(`El archivo pesa ${formatFileSize(file.size)} y excede el límite de 25 MB.`);
      return;
    }
    setSelectedUploadFile(file);
    setUploadFileName(file.name);
  };

  const openSeguimientoById = (id: string) => {
    const found = dbService.getExpedienteById(id) || ownExpedientes.find(e => e.id === id);
    if (found) {
      setSelectedExpForVer(found);
      return;
    }
    const row = apiProyectos?.find(p => p.id === id);
    const placeholder: ExpedienteTitulacion = {
      id,
      codigo_std: row?.codigo_std || row?.codigo || id,
      codigo_proyecto_institucional: row?.codigo,
      tesista_id: currentUser.id,
      tesista_nombre: currentUser.nombre,
      asesor_id: '',
      asesor_nombre: '',
      titulo: row?.titulo || 'Expediente UNDC',
      resumen: '',
      objetivos: '',
      problema: '',
      linea_investigacion: '',
      validacion_bot_duplicidad: { similitud_porcentaje: 0, estado: 'APROBADO_SIN_DUPLICIDAD', fecha_analisis: '' },
      etapa_actual: (row?.etapa_actual as any) || 1,
      estado_expediente: 'EN_TRAMITE',
      fecha_creacion: row?.fecha_inicio || '',
      facultad: currentUser.facultad,
      escuela_profesional: row?.escuela_nombre || ''
    };
    setSelectedExpForVer(placeholder);
  };

  const navigateToMesaPartes = (
    expedienteId?: string,
    tipoTramite?: TipoTramiteMesaPartes,
    tramiteId?: string
  ) => {
    setMpContext({ expedienteId, tipoTramite, tramiteId });
    onSelectSection?.('est-mesa-partes');
  };

  // =========================================================================
  // SECCIÓN EXTRA: MÓDULO INTERNO DE MESA DE PARTES VIRTUAL
  // =========================================================================
  if (section === 'est-mesa-partes') {
    return (
      <MesaPartesVirtualView
        currentUser={currentUser}
        initialExpedienteId={mpContext.expedienteId}
        initialTipoTramite={mpContext.tipoTramite}
        initialTramiteId={mpContext.tramiteId}
        onSuccessSubmit={() => {
          refresh();
        }}
        onBackToProyecto={expId => {
          onSelectSection?.('est-mis-proyectos');
          if (expId) openSeguimientoById(expId);
        }}
      />
    );
  }

  const handleLimpiarTodosProcesos = async () => {
    const confirmed = window.confirm(
      '¿Seguro que deseas eliminar TODOS los procesos, expedientes, trámites y notificaciones de prueba? (Los 12 usuarios y catálogos se conservarán intactos).'
    );
    if (!confirmed) return;
    setIsCleaningProcesos(true);
    try {
      await proyectosApi.limpiarTodosLosProcesos();
      setSelectedExpForVer(null);
      setApiProyectos([]);
      emitAppToast({
        title: 'Procesos eliminados',
        message: 'La base de datos quedó limpia para continuar tus pruebas desde cero.',
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo limpiar la base de datos',
        message: err?.message || 'Verifique que el servidor backend esté activo.',
        variant: 'warning'
      });
    } finally {
      setIsCleaningProcesos(false);
    }
  };

  // =========================================================================
  // SECCIÓN 1: MIS PROYECTOS (BANDEJA LIMPIA + SWITCH ACTIVOS/TODOS)
  // =========================================================================
  if (section === 'est-mis-proyectos') {
    if (selectedExpForVer) {
      return (
        <ExpedienteSeguimientoView
          expediente={selectedExpForVer}
          currentUser={currentUser}
          onOpenMesaPartes={navigateToMesaPartes}
          onBack={() => {
            setSelectedExpForVer(null);
            void loadMisProyectos(soloActivos);
          }}
          onRefresh={refresh}
        />
      );
    }

    const fallbackRows: ProyectoResumenRow[] = (
      soloActivos
        ? ownExpedientes.filter(e => (e.estado_expediente as string) !== 'CONCLUIDO' && e.estado_expediente !== 'APROBADO')
        : ownExpedientes
    ).map(e => ({
      id: e.id,
      codigo: e.codigo_proyecto_institucional || e.codigo_std,
      codigo_std: e.codigo_std,
      titulo: e.titulo,
      nivel_academico: e.nivel_academico || 'PREGRADO',
      modalidad: e.modalidad_titulacion || 'Tesis de Pregrado',
      tipo_proyecto_nombre: e.modalidad_titulacion || 'Tesis',
      estado_actual:
        e.estado_expediente === 'CONCLUIDO'
          ? 'CONCLUIDO'
          : e.etapa_actual === 1
            ? 'VERIFICAR_REQUISITOS'
            : e.etapa_actual === 2
              ? e.solicitud_jurado_fut_data?.derivado_a_ui || e.anteproyecto_bloqueado
                ? 'ASIGNAR_Y_EVALUAR_JURADO'
                : 'PRESENTACION_ANTEPROYECTO'
              : e.etapa_actual === 3
                ? 'ASIGNAR_Y_EVALUAR_JURADO'
                : e.etapa_actual === 4
                  ? 'INFORMES_PARCIALES'
                  : e.etapa_actual === 5
                    ? 'INFORME_FINAL'
                    : e.etapa_actual === 6
                      ? 'SUSTENTACION'
                      : 'CIERRE_REPOSITORIO',
      activo: (e.estado_expediente as string) !== 'CONCLUIDO',
      fecha_inicio: e.fecha_creacion,
      etapa_actual: e.etapa_actual
    }));

    const rowsToRender = apiProyectos !== null ? apiProyectos : fallbackRows;

    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-black tracking-wide uppercase flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>MIS PROYECTOS</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isCleaningProcesos}
                onClick={() => void handleLimpiarTodosProcesos()}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                title="Elimina todos los procesos y expedientes de prueba manteniendo usuarios y catálogos"
              >
                {isCleaningProcesos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>{isCleaningProcesos ? 'Limpiando...' : 'Eliminar todos los procesos'}</span>
              </button>

              {/* Switch Solo los activos / Todos los proyectos */}
              <div className="inline-flex rounded-lg bg-white/15 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSoloActivos(true)}
                  className={`px-3.5 py-1.5 rounded-md transition-colors ${soloActivos ? 'bg-white text-[#0b5394] shadow-xs' : 'text-white/90 hover:bg-white/10'
                    }`}
                >
                  Solo los activos
                </button>
                <button
                  type="button"
                  onClick={() => setSoloActivos(false)}
                  className={`px-3.5 py-1.5 rounded-md transition-colors ${!soloActivos ? 'bg-white text-[#0b5394] shadow-xs' : 'text-white/90 hover:bg-white/10'
                    }`}
                >
                  Todos los proyectos
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loadingProyectos && apiProyectos === null ? (
              <div className="p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#0b5394]" />
                <span>Cargando proyectos...</span>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
                    <th className="py-3 px-4 font-black w-14">N°</th>
                    <th className="py-3 px-4 font-black">Título</th>
                    <th className="py-3 px-4 font-black">Tipo de Proyecto</th>
                    <th className="py-3 px-4 font-black">Estado</th>
                    <th className="py-3 px-4 font-black">Fecha de Inicio</th>
                    <th className="py-3 px-4 font-black text-right">Seguimiento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {rowsToRender.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-slate-500">
                        No hay proyectos registrados bajo el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    rowsToRender.map((row, idx) => {
                      const expRow = ownExpedientes.find(e => e.id === row.id);
                      const rdAsesorNotificada = Boolean(
                        expRow?.resolucion_asesor_nro &&
                        (expRow.resolucion_asesor_data?.recepcionada_ui ||
                          expRow.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
                          expRow.etapa_actual >= 3)
                      );
                      const estadoEfectivo =
                        row.estado_actual === 'PRESENTACION_ANTEPROYECTO' && !rdAsesorNotificada && !expRow?.proyecto_url
                          ? 'VERIFICAR_REQUISITOS'
                          : row.estado_actual;
                      const badge = formatEstadoBadge(estadoEfectivo);
                      return (
                        <tr key={row.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-500">{idx + 1}</td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900 dark:text-white leading-snug">{row.titulo}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="font-mono text-[11px] font-bold text-[#0b5394] dark:text-sky-300">
                                {row.codigo}
                              </span>
                              {row.escuela_nombre && (
                                <span className="text-[11px] text-slate-500">• {row.escuela_nombre}</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                            <span className="block">{row.modalidad || row.tipo_proyecto_nombre}</span>
                            {row.nivel_academico && (
                              <span className="text-[10px] font-bold uppercase text-slate-400">
                                {row.nivel_academico}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase whitespace-nowrap ${badge.className}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {row.fecha_inicio}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openSeguimientoById(row.id)}
                              className="px-4 py-1.5 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Seguimiento</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {docModal.isOpen && (
          <DocumentViewerModal
            isOpen={docModal.isOpen}
            onClose={() => setDocModal(prev => ({ ...prev, isOpen: false }))}
            tipo={docModal.tipo}
            data={docModal.data}
            pdfUrl={docModal.pdfUrl}
            pdfNombre={docModal.pdfNombre}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // SECCIÓN 2: INICIAR UN NUEVO PROYECTO (ENTRADA DIRECTA -> FILTRO DUPLICIDAD -> MODAL REQUISITOS -> WIZARD)
  // =========================================================================
  if (section === 'est-nuevo-proyecto') {
    const selectedDiseno = catalogos?.tipos_diseno?.find(d => d.id === tipoDisenoId);
    const selectedInvest = catalogos?.tipos_investigacion?.find(i => i.id === tipoInvestigacionId);
    const selectedFinan = catalogos?.tipos_financiamiento?.find(f => f.id === tipoFinanciamientoId);

    const filteredDocentes = asesoresLive.filter(
      d =>
        !docenteQuery.trim() ||
        d.nombre.toLowerCase().includes(docenteQuery.toLowerCase()) ||
        (d.escuela || '').toLowerCase().includes(docenteQuery.toLowerCase()) ||
        (d.lineas_especialidad || []).some(l => l.toLowerCase().includes(docenteQuery.toLowerCase()))
    );

    const handleNextStep1 = async () => {
      if (!nuevoTitulo.trim() || !nuevoResumen.trim() || !objetivoGeneral.trim() || !objetivosEspecificos.trim()) {
        emitAppToast({
          title: 'Campos obligatorios',
          message: 'Complete Título, Resumen, Objetivo General y Objetivos Específicos antes de continuar.',
          variant: 'warning'
        });
        return;
      }
      const dur = parseInt(duracionMeses, 10);
      if (!Number.isFinite(dur) || dur <= 0 || dur > 60) {
        emitAppToast({
          title: 'Duración inválida',
          message: 'Ingrese una duración válida en meses (número entero entre 1 y 60).',
          variant: 'warning'
        });
        return;
      }
      if (!areaId || !lineaId || !sublineaId) {
        emitAppToast({
          title: 'Taxonomía incompleta',
          message: 'Seleccione Área, Línea y Sublínea de Investigación en cascada.',
          variant: 'warning'
        });
        return;
      }

      setCheckingDuplicidad(true);
      try {
        const res = await proyectosApi.validarDuplicidad({
          titulo: nuevoTitulo.trim(),
          resumen: nuevoResumen.trim(),
          objetivo_general: objetivoGeneral.trim(),
          objetivos_especificos: objetivosEspecificos.trim()
        });
        setDuplicidadResult(res);
        if (res.bloqueado) {
          emitAppToast({
            title: 'Título duplicado o muy similar (>= 50%)',
            message: res.mensaje || 'Modifique su título y objetivos antes de continuar.',
            variant: 'warning'
          });
          return;
        }
        // Recién al aprobar anti-duplicidad se abre el modal de requisitos y contacto
        setRequisitosModalOpen(true);
      } catch (err: any) {
        emitAppToast({
          title: 'Error de validación anti-duplicidad',
          message: err?.message || 'No se pudo verificar originalidad con el servidor.',
          variant: 'warning'
        });
      } finally {
        setCheckingDuplicidad(false);
      }
    };

    const handleConfirmarCreacionProyecto = async () => {
      if (isCreatingProject) return;
      if (modoAsesor === 'PROPONER_DISPONIBLE') {
        if (!asesorSeleccionado) {
          emitAppToast({
            title: 'Seleccione el asesor coordinado',
            message: 'Elija el docente disponible o marque la opción de designación por Unidad de Investigación.',
            variant: 'warning'
          });
          return;
        }
        if (asesorSeleccionado.disponible === false) {
          emitAppToast({
            title: 'Docente no disponible',
            message: `${asesorSeleccionado.nombre} no está disponible actualmente.`,
            variant: 'warning'
          });
          return;
        }
      }
      setIsCreatingProject(true);
      try {
        const res = await proyectosApi.crearProyecto({
          titulo: nuevoTitulo.trim(),
          resumen: nuevoResumen.trim(),
          objetivo_general: objetivoGeneral.trim(),
          objetivos_especificos: objetivosEspecificos.trim(),
          duracion_meses: parseInt(duracionMeses, 10),
          codigo_publicacion: radarCode.trim() || undefined,
          escuela_id: escuelaId,
          escuela_profesional_id: escuelaId,
          nivel_academico: nivelAcademico,
          modalidad: modalidadTitulacion,
          modalidad_titulacion: modalidadTitulacion,
          submodalidad: submodalidadLabel,
          tipo_proyecto: tipoProyectoNombreSel,
          tipo_proyecto_id: tipoProyectoId,
          tipo_diseno_id: tipoDisenoId,
          tipo_investigacion_id: tipoInvestigacionId,
          area_id: areaId,
          linea_id: lineaId,
          sublinea_id: sublineaId,
          tipo_financiamiento_id: tipoFinanciamientoId || null,
          monto_financiamiento:
            selectedFinan?.requiere_monto && montoFinanciamiento ? Number(montoFinanciamiento) : null,
          solicitar_designacion_ui: modoAsesor === 'DESIGNACION_UI',
          asesor_id:
            modoAsesor === 'PROPONER_DISPONIBLE'
              ? (asesorSeleccionado?.id || asesorSeleccionado?.usuario_id)
              : undefined,
          coasesor_nombre: coasesorNombre.trim() || undefined,
          coautor_nombre: coautorNombre.trim() || undefined,
          coautor_dni: coautorDni.trim() || undefined
        });

        setProyectoCreadoInfo({
          id: res.id,
          codigo: res.codigo,
          codigo_std: res.codigo_tramite_std_externo || '',
          formato_f1_url: res.formato_f1_url || res.expediente?.formato_f1_url,
          formato_f1_filename: res.formato_f1_filename || `Formato_N01_${res.codigo}.pdf`,
          fut_designacion_url: res.fut_designacion_url || res.expediente?.fut_designacion_url,
          fut_designacion_filename: res.fut_designacion_filename || `FUT_Designacion_Asesor_${res.codigo}.pdf`,
          expediente: {
            ...(res.expediente || {}),
            formato_f1_url: res.formato_f1_url || res.expediente?.formato_f1_url,
            fut_designacion_url: res.fut_designacion_url || res.expediente?.fut_designacion_url,
            codigo_tramite_std_externo: null,
            estado_std_etapa1: 'PENDIENTE_MESA_PARTES'
          }
        });
        setWizardStep('COMPLETADO');
        emitAppToast({
          title: `Proyecto ${res.codigo} registrado`,
          message: `Sus formatos están listos para descargar y firmar.`,
          variant: 'success'
        });
      } catch (err: any) {
        if (err?.status === 409 && err?.payload?.duplicidad) {
          setDuplicidadResult(err.payload.duplicidad);
          setWizardStep('DATOS_PRINCIPALES');
        }
        emitAppToast({
          title: err?.status === 409 ? 'Similitud detectada' : 'Error al registrar proyecto',
          message: err?.message || 'No se pudo completar el registro del proyecto.',
          variant: 'warning'
        });
      } finally {
        setIsCreatingProject(false);
      }
    };

    const stepNumber =
      wizardStep === 'DATOS_PRINCIPALES'
        ? 1
        : wizardStep === 'AUTORES_ASESOR'
          ? 2
          : wizardStep === 'FINANCIAMIENTO_RESUMEN'
            ? 3
            : 4;

    const submodalidadOpciones = [
      {
        label: 'BACHILLER',
        modalidad: 'Trabajo de Investigación (Bachiller)' as ModalidadTitulacionUNDC,
        tipoProyecto: 'Trabajo de Investigación (Bachiller)',
        tipoProyectoId: 'tp-bachiller',
        btnClass: 'bg-[#0b5394] hover:bg-[#083e70] text-white'
      },
      {
        label: 'TÍTULO PROFESIONAL',
        modalidad: 'Tesis de Pregrado' as ModalidadTitulacionUNDC,
        tipoProyecto: 'Tesis de Pregrado',
        tipoProyectoId: 'tp-tesis',
        btnClass: 'bg-[#7c4a1d] hover:bg-[#613813] text-white'
      },
      {
        label: 'SEMILLERO DE INVESTIGACIÓN',
        modalidad: 'Semillero de Investigación' as ModalidadTitulacionUNDC,
        tipoProyecto: 'Semillero de Investigación',
        tipoProyectoId: 'tp-semillero',
        btnClass: 'bg-teal-700 hover:bg-teal-800 text-white'
      }
    ];

    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Modal — ELIJA MODALIDAD (Solo Pregrado UNDC) */}
        {modalidadModalStep === 'SUBMODALIDAD' && (
          <div className="fixed inset-0 z-[9994] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-2">
                <h3 className="text-sm font-black uppercase tracking-wider">ELIJA MODALIDAD — PREGRADO</h3>
                <button
                  type="button"
                  onClick={() => onSelectSection?.('est-mis-proyectos')}
                  aria-label="Cerrar selector de modalidad"
                  className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 flex flex-col gap-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-500 dark:text-slate-400">
                  Seleccione la modalidad de investigación (Pregrado):
                </p>
                {submodalidadOpciones.map(op => (
                  <button
                    key={op.label}
                    type="button"
                    onClick={() => {
                      setSubmodalidadLabel(op.label);
                      setModalidadTitulacion(op.modalidad);
                      setTipoProyectoNombreSel(op.tipoProyecto);
                      setTipoProyectoId(op.tipoProyectoId);
                      if (escuelaId.startsWith('pg-') || escuelaId === 'se-01') {
                        setEscuelaId('ep-sistemas');
                      }
                      setModalidadModalStep('CLOSED');
                      setWizardStep('DATOS_PRINCIPALES');
                    }}
                    className={`w-full py-3.5 px-5 rounded-lg font-black text-sm tracking-wide shadow transition-colors text-center ${op.btnClass}`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <ModalPreventivoRegistro
          isOpen={requisitosModalOpen}
          currentUser={currentUser}
          originalidadPct={duplicidadResult?.originalidad}
          similitudPct={duplicidadResult?.porcentaje_maximo}
          refreshTrigger={perfilRefreshCounter}
          onActualizarDatos={() => setPerfilModalOpen(true)}
          onAceptar={() => {
            setRequisitosModalOpen(false);
            setWizardStep('AUTORES_ASESOR');
          }}
          onCancelar={() => setRequisitosModalOpen(false)}
        />

        <PerfilUsuarioModal
          isOpen={perfilModalOpen}
          onClose={() => setPerfilModalOpen(false)}
          onSaved={() => setPerfilRefreshCounter(c => c + 1)}
          currentUser={currentUser}
        />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-sm font-black uppercase tracking-wide">
                  INICIAR UN NUEVO PROYECTO
                </h2>
                {wizardStep === 'DATOS_PRINCIPALES' && (
                  <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold">
                    <span>
                      {nivelAcademico} · {submodalidadLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalidadModalStep('SUBMODALIDAD')}
                      className="underline text-amber-200 hover:text-white font-semibold"
                    >
                      Cambiar
                    </button>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-blue-100">
                {wizardStep === 'DATOS_PRINCIPALES'
                  ? 'Paso 1 de 3 — Datos Principales y Taxonomía Académica'
                  : wizardStep === 'AUTORES_ASESOR'
                    ? 'Paso 2 de 3 — Autores y Designación de Asesor'
                    : wizardStep === 'FINANCIAMIENTO_RESUMEN'
                      ? 'Paso 3 de 3 — Financiamiento y Confirmación'
                      : 'Proyecto Registrado'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map(n => (
                <span
                  key={n}
                  className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center ${stepNumber >= n ? 'bg-white text-[#0b5394]' : 'bg-white/20 text-white'
                    }`}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>

          <div className="p-6">
            {/* PASO 1: DATOS PRINCIPALES */}
            {wizardStep === 'DATOS_PRINCIPALES' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Escuela Profesional *
                    </label>
                    <select
                      value={escuelaId}
                      onChange={e => setEscuelaId(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    >
                      {(catalogos?.escuelas_profesionales || [])
                        .filter(ep => !ep.id.startsWith('pg-') && ep.id !== 'se-01')
                        .map(ep => (
                          <option key={ep.id} value={ep.id}>
                            {ep.nombre} ({ep.prefijo})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tipo de Proyecto *
                    </label>
                    <select
                      value={tipoProyectoId}
                      onChange={e => {
                        const newId = e.target.value;
                        setTipoProyectoId(newId);
                        const found = catalogos?.tipos_proyecto?.find(tp => tp.id === newId);
                        if (found) setTipoProyectoNombreSel(found.nombre);
                      }}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    >
                      {(catalogos?.tipos_proyecto || []).map(tp => (
                        <option key={tp.id} value={tp.id}>
                          {tp.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Selects dependientes en cascada: Área -> Línea -> Sublínea */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                  <p className="text-[11px] font-black uppercase text-[#0b5394] dark:text-sky-300">
                    Clasificación Temática en Cascada (Área → Línea → Sublínea)
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Área de Investigación / Disciplina *
                      </label>
                      <select
                        value={areaId}
                        onChange={e => handleAreaChange(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      >
                        {(catalogos?.areas_investigacion || []).map(ar => (
                          <option key={ar.id} value={ar.id}>
                            {ar.codigo} — {ar.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Línea de Investigación *
                      </label>
                      <select
                        value={lineaId}
                        onChange={e => handleLineaChange(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      >
                        {lineasFiltradas.map(lin => (
                          <option key={lin.id} value={lin.id}>
                            {lin.codigo} — {lin.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Sublínea de Investigación *
                      </label>
                      <select
                        value={sublineaId}
                        onChange={e => setSublineaId(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      >
                        {sublineasFiltradas.map(sub => (
                          <option key={sub.id} value={sub.id}>
                            {sub.codigo} — {sub.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Tipo de Diseño & Tipo de Investigación con tooltips ? */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tipo de Diseño (Según su profundidad) *
                      <TooltipAyuda
                        titulo={selectedDiseno?.nombre || 'Tipo de Diseño'}
                        texto={
                          selectedDiseno?.descripcion_ayuda ||
                          'Clasificación metodológica según el grado de intervención sobre las variables o desarrollo tecnológico.'
                        }
                      />
                    </label>
                    <select
                      value={tipoDisenoId}
                      onChange={e => setTipoDisenoId(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    >
                      {(catalogos?.tipos_diseno || []).map(td => (
                        <option key={td.id} value={td.id}>
                          {td.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tipo de Investigación (Según su naturaleza) *
                      <TooltipAyuda
                        titulo={selectedInvest?.nombre || 'Tipo de Investigación'}
                        texto={
                          selectedInvest?.descripcion_ayuda ||
                          'Define si el estudio busca ampliar conocimiento teórico (básica), resolver problemas prácticos (aplicada) o construir soluciones tecnológicas.'
                        }
                      />
                    </label>
                    <select
                      value={tipoInvestigacionId}
                      onChange={e => setTipoInvestigacionId(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    >
                      {(catalogos?.tipos_investigacion || []).map(ti => (
                        <option key={ti.id} value={ti.id}>
                          {ti.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Título de Investigación */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Título de la Investigación *
                    <TooltipAyuda
                      titulo="Título de la Investigación"
                      texto="Debe expresar con claridad el qué, cómo, dónde y propósito del estudio (máximo 25 palabras recomendadas), alineado con la sublínea elegida."
                    />
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={nuevoTitulo}
                    onChange={e => setNuevoTitulo(e.target.value)}
                    placeholder="Ej. Sistema inteligente de monitoreo agrícola en el valle de Cañete..."
                    className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                  {checkingDuplicidad && (
                    <div className="mt-2 p-2.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-[11px] font-semibold flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Verificando originalidad contra repositorio y trámites activos...</span>
                    </div>
                  )}
                  {!checkingDuplicidad && duplicidadResult && (
                    <div
                      className={`mt-2 p-3 rounded-lg border text-[11px] space-y-2 ${duplicidadResult.bloqueado
                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 text-rose-900 dark:text-rose-200'
                        : duplicidadResult.nivel === 'ADVERTENCIA'
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 text-amber-900 dark:text-amber-200'
                          : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                        }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-black">
                        <span className="inline-flex items-center gap-1.5">
                          {duplicidadResult.bloqueado ? (
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          ) : (
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          <span>
                            {duplicidadResult.bloqueado
                              ? `BLOQUEADO (${duplicidadResult.porcentaje_maximo}% Similitud >= 50%)`
                              : duplicidadResult.nivel === 'ADVERTENCIA'
                                ? `ADVERTENCIA (${duplicidadResult.porcentaje_maximo}% Similitud | ${duplicidadResult.originalidad}% Originalidad)`
                                : `APROBADO (${duplicidadResult.originalidad}% Originalidad | ${duplicidadResult.porcentaje_maximo}% Similitud)`}
                          </span>
                        </span>
                      </div>
                      <p className="font-semibold">
                        {duplicidadResult.bloqueado
                          ? 'Título duplicado o demasiado similar. Modifica tu título y objetivos para continuar.'
                          : duplicidadResult.mensaje}
                      </p>
                      {duplicidadResult.coincidencias?.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-current/15">
                          <p className="text-[10px] font-bold uppercase opacity-80">
                            Coincidencias detectadas (Repositorio / Trámites):
                          </p>
                          {duplicidadResult.coincidencias.slice(0, 3).map((c, idx) => (
                            <div key={`${c.codigo}-${idx}`} className="flex items-start justify-between gap-2 text-[10px] bg-white/70 dark:bg-slate-900/60 px-2 py-1 rounded">
                              <span className="truncate font-semibold">
                                [{c.anio} • {c.origen === 'REPOSITORIO_HISTORICO' ? 'Histórico' : 'Activo'}] {c.titulo}
                              </span>
                              <span className="font-mono font-black shrink-0">{c.similitud}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Resumen */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Resumen *
                    <TooltipAyuda
                      titulo="Resumen del Proyecto"
                      texto="Síntesis breve (150-250 palabras) que describe la problemática, metodología propuesta y alcance esperado de la investigación."
                    />
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={nuevoResumen}
                    onChange={e => setNuevoResumen(e.target.value)}
                    placeholder="Describa de forma concisa la problemática, enfoque metodológico y contribución del proyecto..."
                    className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>

                {/* Objetivos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Objetivo General *
                      <TooltipAyuda
                        titulo="Objetivo General"
                        texto="Propósito central de la investigación redactado con un verbo en infinitivo (ej. Desarrollar, Determinar, Diseñar) y coherente con el título."
                      />
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={objetivoGeneral}
                      onChange={e => setObjetivoGeneral(e.target.value)}
                      placeholder="Ej. Desarrollar un modelo predictivo..."
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Objetivos Específicos *
                      <TooltipAyuda
                        titulo="Objetivos Específicos"
                        texto="Metas operativas secuenciales necesarias para alcanzar el objetivo general (diagnóstico, diseño/modelado, implementación y validación)."
                      />
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={objetivosEspecificos}
                      onChange={e => setObjetivosEspecificos(e.target.value)}
                      placeholder="1. Diagnosticar... 2. Diseñar... 3. Validar..."
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                {/* Duración y Código de publicación */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Duración en meses *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      step={1}
                      required
                      value={duracionMeses}
                      onChange={e => setDuracionMeses(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Código de publicación (Opcional - radar de pertinencia)
                    </label>
                    <input
                      type="text"
                      value={radarCode}
                      onChange={e => setRadarCode(e.target.value)}
                      placeholder="Ej. RAD-2026-001"
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {duplicidadResult?.bloqueado ? (
                    <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      Título duplicado o demasiado similar. Modifica tu título y objetivos para continuar.
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Al pulsar Siguiente se validará la originalidad y requisitos de la Fase 1.
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={Boolean(duplicidadResult?.bloqueado) || checkingDuplicidad}
                    onClick={handleNextStep1}
                    className="px-6 py-2.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-2 shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {checkingDuplicidad ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    <span>SIGUIENTE</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* PASO 2: AUTORES Y ASESOR */}
            {wizardStep === 'AUTORES_ASESOR' && (
              <div className="space-y-4 text-xs">
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-4 py-2 font-black uppercase">Autores del Proyecto</div>
                  <div className="p-4 space-y-3">
                    <p>
                      <strong>Autor Principal:</strong> {currentUser.nombre} ({currentUser.email})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                          Segundo Autor / Coautor (Opcional)
                        </label>
                        <input
                          type="text"
                          value={coautorNombre}
                          onChange={e => setCoautorNombre(e.target.value)}
                          placeholder="Dejar vacío si es investigación individual"
                          className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                          DNI del Coautor (Opcional)
                        </label>
                        <input
                          type="text"
                          value={coautorDni}
                          onChange={e => setCoautorDni(e.target.value)}
                          placeholder="8 dígitos"
                          className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-4 py-2 font-black uppercase">Designación de Docente Asesor</div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <label
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${modoAsesor === 'DESIGNACION_UI'
                          ? 'border-[#0b5394] bg-blue-50/70 dark:bg-sky-950/30 ring-1 ring-[#0b5394]'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50'
                          }`}
                      >
                        <input
                          type="radio"
                          name="modo_asesor"
                          checked={modoAsesor === 'DESIGNACION_UI'}
                          onChange={() => {
                            setModoAsesor('DESIGNACION_UI');
                            setAsesorSeleccionado(null);
                          }}
                          className="mt-0.5 accent-[#0b5394]"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-xs">
                            No tengo asesor aún (solicitar designación)
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            El F.U.T. solicitará designación de asesor y el Formato N° 1 saldrá con el campo de asesor en blanco hasta que la Unidad de Investigación lo asigne.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${modoAsesor === 'PROPONER_DISPONIBLE'
                          ? 'border-[#0b5394] bg-blue-50/70 dark:bg-sky-950/30 ring-1 ring-[#0b5394]'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50'
                          }`}
                      >
                        <input
                          type="radio"
                          name="modo_asesor"
                          checked={modoAsesor === 'PROPONER_DISPONIBLE'}
                          onChange={() => setModoAsesor('PROPONER_DISPONIBLE')}
                          className="mt-0.5 accent-[#0b5394]"
                        />
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-xs">
                            Ya coordiné con un docente disponible
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            Proponer al asesor con quien ya conversó para que figure en su F.U.T. y Formato N° 1 (sujeto a autorización de Unidad de Investigación).
                          </p>
                        </div>
                      </label>
                    </div>

                    {modoAsesor === 'PROPONER_DISPONIBLE' && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-sm">
                            {asesorSeleccionado ? asesorSeleccionado.nombre : 'Ningún docente seleccionado'}
                          </p>
                          {asesorSeleccionado ? (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {asesorSeleccionado.categoria} • {asesorSeleccionado.escuela} • Carga Art. 7:{' '}
                              {asesorSeleccionado.asesorias_activas}/{asesorSeleccionado.tope_asesorias ?? 3}
                            </p>
                          ) : (
                            <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                              Seleccione al docente disponible con quien ya coordinó.
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDocentePickerOpen(true)}
                          className="px-4 py-2 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-lg"
                        >
                          {asesorSeleccionado ? 'Cambiar Docente' : 'Seleccionar Docente'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-4 py-2 font-black uppercase">Co-Asesor (Opcional)</div>
                  <div className="p-4">
                    <input
                      type="text"
                      value={coasesorNombre}
                      onChange={e => setCoasesorNombre(e.target.value)}
                      placeholder="Nombre completo del Co-Asesor (Opcional)"
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setWizardStep('DATOS_PRINCIPALES')}
                    className="px-4 py-2 rounded-lg border border-slate-300 font-bold"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (modoAsesor === 'PROPONER_DISPONIBLE' && !asesorSeleccionado) {
                        emitAppToast({
                          title: 'Seleccione un docente',
                          message: 'Elija el docente disponible con quien coordinó o seleccione la opción de designación por Unidad de Investigación.',
                          variant: 'warning'
                        });
                        return;
                      }
                      setWizardStep('FINANCIAMIENTO_RESUMEN');
                    }}
                    className="px-6 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-2"
                  >
                    <span>Siguiente</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* PASO 3: FINANCIAMIENTO OPCIONAL Y CONFIRMACIÓN */}
            {wizardStep === 'FINANCIAMIENTO_RESUMEN' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <h4 className="font-black uppercase text-[#0b5394] dark:text-sky-300">
                    Financiamiento (Opcional)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold mb-1">Tipo de Financiamiento</label>
                      <select
                        value={tipoFinanciamientoId}
                        onChange={e => setTipoFinanciamientoId(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                      >
                        {(catalogos?.tipos_financiamiento || []).map(tf => (
                          <option key={tf.id} value={tf.id}>
                            {tf.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedFinan?.requiere_monto && (
                      <div>
                        <label className="block font-bold mb-1">Monto Estimado (S/)</label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={montoFinanciamiento}
                          onChange={e => setMontoFinanciamiento(e.target.value)}
                          placeholder="Ej. 5000.00"
                          className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <h4 className="font-black uppercase text-slate-700 dark:text-slate-200">Resumen del Proyecto a Registrar</h4>
                  <p><strong>Título:</strong> {nuevoTitulo}</p>
                  <p>
                    <strong>Escuela / Tipo:</strong>{' '}
                    {catalogos?.escuelas_profesionales.find(e => e.id === escuelaId)?.nombre} •{' '}
                    {catalogos?.tipos_proyecto.find(t => t.id === tipoProyectoId)?.nombre}
                  </p>
                  <p>
                    <strong>Taxonomía:</strong>{' '}
                    {catalogos?.areas_investigacion.find(a => a.id === areaId)?.nombre} →{' '}
                    {catalogos?.lineas_investigacion.find(l => l.id === lineaId)?.nombre} →{' '}
                    {catalogos?.sublineas_investigacion.find(s => s.id === sublineaId)?.nombre}
                  </p>
                  <p>
                    <strong>Asesor:</strong>{' '}
                    {modoAsesor === 'PROPONER_DISPONIBLE' && asesorSeleccionado
                      ? `${asesorSeleccionado.nombre} (Propuesto — sujeto a autorización de Unidad de Investigación)`
                      : 'Pendiente de designación por la Unidad de Investigación'}
                  </p>
                  <p><strong>Duración:</strong> {duracionMeses} meses</p>
                </div>

                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isCreatingProject}
                    onClick={() => setWizardStep('AUTORES_ASESOR')}
                    className="px-4 py-2 rounded-lg border border-slate-300 font-bold"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingProject}
                    onClick={handleConfirmarCreacionProyecto}
                    className="px-6 py-2.5 rounded-lg bg-[#146c43] hover:bg-[#105736] text-white font-black inline-flex items-center gap-2 shadow disabled:opacity-50"
                  >
                    {isCreatingProject ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>{isCreatingProject ? 'Registrando proyecto...' : 'Registrar Proyecto'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* PANTALLA PROYECTO REGISTRADO — TARJETA CENTRADA Y MINIMALISTA */}
            {wizardStep === 'COMPLETADO' && proyectoCreadoInfo && (
              <div className="max-w-2xl mx-auto py-6 px-2 space-y-6">
                {/* Cabecera centrada con check verde y pill de código */}
                <div className="text-center space-y-2.5">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-2xs">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                      Proyecto Registrado
                    </h3>
                    <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono text-xs font-extrabold">
                      {proyectoCreadoInfo.codigo}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Descargue su Formato 01 para recabar las firmas correspondientes.
                  </p>
                </div>

                {/* Tarjeta única limpia: Formato 01 (el F.U.T. oficial se edita y descarga en Mesa de Partes Virtual) */}
                <div className="max-w-md mx-auto">
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#0b5394] dark:text-sky-400 shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          Formato 01 (PDF)
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {modoAsesor === 'PROPONER_DISPONIBLE'
                            ? 'Propuesta prellenada para firma de Asesor y Tesista.'
                            : 'Propuesta prellenada para su firma (el campo de asesor queda libre hasta la designación por Unidad de Investigación).'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const expId = proyectoCreadoInfo.id || proyectoCreadoInfo.expediente?.id;
                        const f1Url = expId
                          ? `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(expId)}&inline=1`
                          : (proyectoCreadoInfo.formato_f1_url ||
                            proyectoCreadoInfo.expediente?.formato_f1_url ||
                            null);
                        setDocModal({
                          isOpen: true,
                          tipo: 'FORMATO_A1',
                          data: proyectoCreadoInfo.expediente,
                          pdfUrl: f1Url && isRealPdfUrl(f1Url) ? f1Url : null,
                          pdfNombre:
                            proyectoCreadoInfo.formato_f1_filename ||
                            `Formato_N01_${proyectoCreadoInfo.codigo}.pdf`
                        });
                      }}
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Eye className="w-4 h-4 text-[#0b5394] dark:text-sky-400" />
                      <span>Ver / Descargar</span>
                    </button>
                  </div>
                </div>

                {/* Nota suave en azul */}
                <div className="p-4 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/70 text-xs text-blue-900 dark:text-sky-200 leading-relaxed text-center">
                  Una vez firmados sus documentos, presente su solicitud junto a su Bachiller o Historial Académico en <strong>Mesa de Partes Virtual</strong>.
                </div>

                {/* Dos botones inferiores */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedExpForVer(null);
                      onSelectSection?.('est-mis-proyectos');
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition-colors"
                  >
                    Ver en Mis Proyectos
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToMesaPartes(proyectoCreadoInfo.id, 'FUT_DESIGNACION_ASESOR')}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <span>Ir a Mesa de Partes Virtual</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Seleccionar Docente Asesor */}
        {docentePickerOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-700">
              <div className="bg-[#0b5394] text-white px-4 py-3 flex items-center justify-between">
                <h4 className="font-black text-xs uppercase">Seleccionar Docente Asesor UNDC</h4>
                <button type="button" onClick={() => setDocentePickerOpen(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={docenteQuery}
                  onChange={e => setDocenteQuery(e.target.value)}
                  placeholder="Filtrar docente o especialidad..."
                  className="flex-1 text-xs bg-transparent focus:outline-none"
                />
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDocentes.map(doc => {
                  const noDisp = doc.disponible === false;
                  const excede = doc.asesorias_activas >= (doc.tope_asesorias ?? 3);
                  const bloqueado = noDisp || excede;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      disabled={bloqueado}
                      onClick={() => {
                        setAsesorSeleccionado(doc);
                        setDocentePickerOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-blue-50/60 dark:hover:bg-slate-800 flex items-center justify-between gap-2 disabled:opacity-45"
                    >
                      <div className="text-xs min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white">{doc.nombre}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {doc.escuela} • {doc.categoria} {doc.renacyt ? `• RENACYT ${doc.renacyt_codigo || ''}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold ${bloqueado ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                      >
                        {noDisp
                          ? 'NO DISPONIBLE'
                          : excede
                            ? `Tope ${doc.asesorias_activas}/${doc.tope_asesorias ?? 3}`
                            : `DISPONIBLE (${doc.asesorias_activas}/${doc.tope_asesorias ?? 3})`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {docModal.isOpen && (
          <DocumentViewerModal
            isOpen={docModal.isOpen}
            onClose={() => setDocModal(prev => ({ ...prev, isOpen: false }))}
            tipo={docModal.tipo}
            data={docModal.data}
            pdfUrl={docModal.pdfUrl}
            pdfNombre={docModal.pdfNombre}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // SECCIONES 3, 4 y 5: PRESENTAR PROYECTO / INFORME PARCIAL / INFORME FINAL
  // =========================================================================
  const mode: 'PROYECTO' | 'PARCIAL' | 'FINAL' =
    section === 'est-presentar-parcial'
      ? 'PARCIAL'
      : section === 'est-presentar-final'
        ? 'FINAL'
        : 'PROYECTO';

  const handleConfirmUploadAction = async () => {
    if (!uploadModalTarget || isUploadingFile) return;
    const { tipo, expediente: targetExp, numeroInforme } = uploadModalTarget;
    const expediente = dbService.getExpedienteById(targetExp.id) || targetExp;

    if (!selectedUploadFile) {
      const msg = 'Debe seleccionar un archivo PDF real (.pdf) antes de confirmar.';
      setUploadError(msg);
      emitAppToast({ title: 'Archivo PDF Requerido', message: msg, variant: 'warning' });
      return;
    }

    const cleanFileName = (uploadFileName.trim() || selectedUploadFile.name).endsWith('.pdf')
      ? uploadFileName.trim() || selectedUploadFile.name
      : `${uploadFileName.trim() || selectedUploadFile.name}.pdf`;

    setUploadError(null);
    setIsUploadingFile(true);

    try {
      const infs = dbService.getInformesByExpediente(expediente.id);
      if (tipo === 'PROYECTO') {
        if ((expediente as any).anteproyecto_bloqueado) {
          throw new Error('Archivo bloqueado: El anteproyecto ya fue confirmado y enviado a revisión del jurado.');
        }
        const check = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', currentUser.rol, expediente);
        if (!check.permitido) throw new Error(check.motivo || 'No tiene permisos para subir el anteproyecto.');
      } else if (tipo === 'PARCIAL') {
        const num = numeroInforme || 1;
        const check = validarPermisoYPrecondicion('E4_SUBIR_INFORME_PARCIAL', currentUser.rol, expediente, {
          informes: infs,
          numeroInforme: num
        });
        if (!check.permitido) throw new Error(check.motivo || 'No cumple el requisito para subir este informe parcial.');
      } else {
        const check = validarPermisoYPrecondicion('E5_SUBIR_INFORME_FINAL', currentUser.rol, expediente, {
          informes: infs
        });
        if (!check.permitido) throw new Error(check.motivo || 'No cumple los requisitos para subir el informe final.');
      }

      if (tipo === 'PROYECTO') {
        const upFase = await proyectosApi.subirDocumentoFase(expediente.id, 'PRESENTACION_ANTEPROYECTO', {
          file: selectedUploadFile,
          tipo_documento: 'ANTEPROYECTO'
        });
        dbService.subirProyectoTesista(expediente.id, cleanFileName, Number(Math.max(0.01, selectedUploadFile.size / (1024 * 1024)).toFixed(2)), {
          url: upFase.documento.archivo_url,
          hashSha256: upFase.documento.hash_sha256 || undefined,
          sizeBytes: selectedUploadFile.size,
          storedInBackend: true,
          notificarAsesor: true
        });
        emitAppToast({
          title: 'Anteproyecto Enviado al Asesor',
          message: `"${cleanFileName}" cargado correctamente. Ahora pasa a revisión de tu Asesor para otorgar el Visto Bueno (V°B°).`,
          variant: 'success'
        });
      } else {
        const categoria =
          tipo === 'PARCIAL' ? `INFORME_PARCIAL_${numeroInforme || 1}` : 'INFORME_FINAL_ETAPA5';
        const uploadRes = await dbService.subirArchivoRealServidor({
          file: selectedUploadFile,
          filename: cleanFileName,
          expedienteId: expediente.id,
          categoria,
          skipExpedienteUpdate: true
        });
        if (!uploadRes.ok || !uploadRes.url) {
          throw new Error(uploadRes.error || 'No se pudo subir el archivo PDF al servidor.');
        }

        if (tipo === 'PARCIAL') {
          const num = numeroInforme || 1;
          dbService.registrarInformeParcialTesista(expediente.id, num, {
            archivoNombre: cleanFileName,
            archivoUrl: uploadRes.url,
            avancePorcentaje: num === 1 ? 35 : num === 2 ? 70 : 100,
            descripcionActividades: uploadResumen || `Avance correspondiente al Informe Parcial N° ${num}.`
          });
          emitAppToast({
            title: 'Informe Parcial Registrado',
            message: `"${cleanFileName}" (Informe N° ${num}) enviado al Asesor.`,
            variant: 'success'
          });
        } else {
          const sustActual = dbService.getSustentacionByExpediente(expediente.id);
          const esSubsanacionFinal =
            sustActual?.aptitud_jurado === 'NO_APTO' ||
            expediente.subactividad_etapa5 === 'SUBSANACION_INFORME_FINAL';
          if (esSubsanacionFinal) {
            dbService.subsanarInformeFinalTesista(
              expediente.id,
              cleanFileName,
              uploadResumen || 'Subsanación de observaciones formuladas por el Jurado Evaluador.',
              uploadRes.url,
              uploadRes.hashSha256
            );
            emitAppToast({
              title: 'Subsanación Enviada al Jurado',
              message: `"${cleanFileName}" registrado para nueva revisión del Jurado Evaluador.`,
              variant: 'success'
            });
          } else {
            dbService.subirInformeFinalTesista(expediente.id, {
              archivoNombre: cleanFileName,
              archivoUrl: uploadRes.url,
              hashSha256: uploadRes.hashSha256,
              paginas: 98
            });
            emitAppToast({
              title: 'Informe Final Cargado',
              message: `"${cleanFileName}" registrado para evaluación.`,
              variant: 'success'
            });
          }
        }
      }

      setUploadModalTarget(null);
      setSelectedUploadFile(null);
      setUploadError(null);
      refresh();
    } catch (err: any) {
      const errMsg = err?.message || 'Ocurrió un error al subir el documento.';
      setUploadError(errMsg);
      emitAppToast({ title: 'Error / Bloqueo Reglamentario', message: errMsg, variant: 'warning' });
    } finally {
      setIsUploadingFile(false);
    }
  };

  const presentadosCount = ownExpedientes.filter(exp => {
    if (mode === 'PROYECTO') return Boolean(exp.proyecto_url);
    if (mode === 'FINAL') return Boolean(exp.informe_final_url);
    const infs = dbService.getInformesByExpediente(exp.id);
    return infs.some(i => Boolean(i.archivo_url));
  }).length;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="bg-[#0b5394] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black uppercase tracking-wide flex items-center gap-2">
            <Upload className="w-4 h-4" />
            <span>
              {mode === 'PROYECTO'
                ? 'PRESENTAR PROYECTO (ANTEPROYECTO)'
                : mode === 'PARCIAL'
                  ? 'PRESENTAR INFORME PARCIAL'
                  : 'PRESENTAR INFORME FINAL'}
            </span>
          </h2>
          <span className="font-mono text-xs bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full font-bold">
            {presentadosCount} / {ownExpedientes.length} Presentados
          </span>
        </div>

        {mode === 'PROYECTO' && (
          ownExpedientes.length > 0 && presentadosCount >= ownExpedientes.length ? (
            <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-[11px] flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-semibold">
                Anteproyecto enviado — En evaluación según etapa del proceso.
              </span>
            </div>
          ) : (
            <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="font-semibold">
                Verifique su archivo PDF antes de enviarlo; una vez registrado no podrá modificarse.
              </span>
            </div>
          )
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                <th className="py-2.5 px-4 font-black w-32">CÓDIGO</th>
                <th className="py-2.5 px-4 font-black">TÍTULO DEL PROYECTO Y ARCHIVO</th>
                <th className="py-2.5 px-4 font-black">ESTADO / REQUISITO</th>
                <th className="py-2.5 px-4 font-black text-right">ACCIÓN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {ownExpedientes.map(exp => {
                const infs = dbService.getInformesByExpediente(exp.id);
                let permiso = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', currentUser.rol, exp);
                const anteproyectoBloqueado = mode === 'PROYECTO' && Boolean((exp as any).anteproyecto_bloqueado);
                let yaSubido = Boolean(exp.proyecto_url);
                let archivoUrlActual: string | undefined = exp.proyecto_url;
                let archivoNombreActual: string | undefined =
                  exp.proyecto_nombre || (exp.proyecto_url ? exp.proyecto_url.split('/').pop() : undefined);
                let archivoHashActual: string | undefined = exp.proyecto_hash_sha256;
                let targetNum: 1 | 2 | 3 = 1;
                let observadoPorAsesor = false;
                let observacionAsesorTexto = '';
                let enRevisionAsesor = false;

                if (mode === 'PROYECTO') {
                  const vboProy = exp.vbo_asesor_proyecto;
                  if (vboProy && !vboProy.emitido && vboProy.comentarios) {
                    observadoPorAsesor = true;
                    observacionAsesorTexto = vboProy.comentarios;
                  } else if (exp.estado_expediente === 'OBSERVADO' && exp.etapa_actual === 2) {
                    observadoPorAsesor = true;
                    observacionAsesorTexto = vboProy?.comentarios || exp.comentarios_recientes || '';
                  }
                } else if (mode === 'PARCIAL') {
                  const pending = ([1, 2, 3] as const).find(n => {
                    const i = infs.find(x => x.numero_informe === n);
                    return !i || i.conformidad_asesor !== 'APROBADO';
                  });
                  targetNum = pending || 3;
                  permiso = validarPermisoYPrecondicion('E4_SUBIR_INFORME_PARCIAL', currentUser.rol, exp, {
                    informes: infs,
                    numeroInforme: targetNum
                  });
                  const inf = infs.find(x => x.numero_informe === targetNum);
                  yaSubido = Boolean(inf?.archivo_url && inf.conformidad_asesor === 'APROBADO');
                  observadoPorAsesor = inf?.conformidad_asesor === 'OBSERVADO';
                  observacionAsesorTexto = inf?.comentarios_asesor || '';
                  enRevisionAsesor = Boolean(inf?.archivo_url) && inf?.conformidad_asesor === 'PENDIENTE';
                  archivoUrlActual = inf?.archivo_url;
                  archivoNombreActual = inf?.nombre_archivo || (inf?.archivo_url ? inf.archivo_url.split('/').pop() : undefined);
                  archivoHashActual = undefined;
                } else if (mode === 'FINAL') {
                  const sust = dbService.getSustentacionByExpediente(exp.id);
                  permiso = validarPermisoYPrecondicion('E5_SUBIR_INFORME_FINAL', currentUser.rol, exp, { informes: infs, sust });
                  yaSubido = Boolean(exp.informe_final_url);
                  const vboFin = exp.vbo_asesor_informe_final;
                  if (vboFin && !vboFin.emitido && vboFin.comentarios) {
                    observadoPorAsesor = true;
                    observacionAsesorTexto = vboFin.comentarios;
                  } else if (sust?.aptitud_jurado === 'NO_APTO') {
                    observadoPorAsesor = true;
                    observacionAsesorTexto = sust.observaciones_aptitud?.[0] || 'Observado por el Jurado Evaluador. Debe presentar subsanación.';
                  } else if (yaSubido && !vboFin?.emitido) {
                    enRevisionAsesor = true;
                  }
                  archivoUrlActual = exp.informe_final_url;
                  archivoNombreActual =
                    exp.informe_final_nombre || (exp.informe_final_url ? exp.informe_final_url.split('/').pop() : undefined);
                  archivoHashActual = exp.informe_final_hash_sha256;
                }

                const botonDisabled = !permiso.permitido || anteproyectoBloqueado;

                return (
                  <tr key={exp.id} className="bg-white dark:bg-slate-900">
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-bold text-[#0b5394] dark:text-sky-300">
                        {exp.codigo_proyecto_institucional || exp.codigo_std}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{exp.titulo}</p>
                      {mode === 'PARCIAL' && exp.etapa_actual >= 4 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {([1, 2, 3] as const).map(n => {
                            const iNum = infs.find(x => x.numero_informe === n);
                            const st = iNum?.conformidad_asesor || 'PENDIENTE';
                            const cls =
                              st === 'APROBADO'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : st === 'OBSERVADO'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : iNum?.archivo_url
                                    ? 'bg-blue-50 text-[#0b5394] border-blue-200'
                                    : 'bg-slate-50 text-slate-500 border-slate-200';
                            const lbl =
                              st === 'APROBADO'
                                ? 'Aprobado'
                                : st === 'OBSERVADO'
                                  ? 'Observado'
                                  : iNum?.archivo_url
                                    ? 'En revisión'
                                    : 'Pendiente';
                            return (
                              <span
                                key={n}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${cls}`}
                              >
                                Inf. {n}: {lbl}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {observadoPorAsesor && observacionAsesorTexto && (
                        <div className="mt-2 px-2.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold">
                              Observación del Asesor{mode === 'PARCIAL' ? ` (Informe N° ${targetNum})` : ''}:{' '}
                            </span>
                            <span>{observacionAsesorTexto}</span>
                          </div>
                        </div>
                      )}
                      {archivoNombreActual && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            <FileText className="w-3 h-3 text-rose-600" />
                            <span>{archivoNombreActual}</span>
                          </span>
                          {archivoHashActual && (
                            <span className="font-mono text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              SHA-256: {archivoHashActual.slice(0, 12)}...
                            </span>
                          )}
                          {archivoUrlActual && isRealPdfUrl(archivoUrlActual) && (
                            <>
                              <button
                                type="button"
                                onClick={() => void openRealPdfInNewTab(archivoUrlActual)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b5394] hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Ver PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void downloadRealPdf(archivoUrlActual, archivoNombreActual)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                              >
                                <Download className="w-3 h-3" />
                                <span>Descargar</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {observadoPorAsesor ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-bold text-[10px]">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          {mode === 'PARCIAL' ? `INFORME N° ${targetNum} OBSERVADO` : mode === 'FINAL' && dbService.getSustentacionByExpediente(exp.id)?.aptitud_jurado === 'NO_APTO' ? 'OBSERVADO POR JURADO' : 'OBSERVADO POR ASESOR'}
                        </span>
                      ) : enRevisionAsesor ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]">
                          <Clock className="w-3 h-3" />
                          {mode === 'PARCIAL' ? `INFORME N° ${targetNum} • EN REVISIÓN` : 'EN REVISIÓN DEL ASESOR'}
                        </span>
                      ) : mode === 'FINAL' && !exp.vbo_asesor_informe_final?.emitido ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-bold text-[10px]">
                          <Clock className="w-3 h-3 text-amber-600" /> EN ESPERA DE V°B° Y FIRMA DEL ASESOR
                        </span>
                      ) : mode === 'FINAL' && yaSubido ? (
                        dbService.getSustentacionByExpediente(exp.id)?.aptitud_jurado === 'APTO' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> DECLARADO APTO PARA SUSTENTAR
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]">
                            <Clock className="w-3 h-3 text-[#0b5394]" /> PRESENTADO • EN EVALUACIÓN DE JURADOS
                          </span>
                        )
                      ) : mode === 'FINAL' && exp.vbo_asesor_informe_final?.emitido ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> V°B° ASESOR OTORGADO — HABILITADO
                        </span>
                      ) : mode === 'PROYECTO' && yaSubido ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {exp.etapa_actual >= 3 ? 'APROBADO POR ASESOR' : 'ENVIADO • EN REVISIÓN DEL ASESOR'}
                        </span>
                      ) : anteproyectoBloqueado ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> ENVIADO • EN REVISIÓN
                        </span>
                      ) : yaSubido ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" /> {mode === 'PARCIAL' ? '3/3 APROBADOS' : 'PRESENTADO'}
                        </span>
                      ) : permiso.permitido ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]">
                          {mode === 'PARCIAL' ? `INFORME N° ${targetNum} — HABILITADO` : 'HABILITADO PARA SUBIR'}
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10px]">
                            <Lock className="w-3 h-3" /> BLOQUEADO ({permiso.rolEsperado || 'Área UNDC'})
                          </span>
                          <p className="text-[11px] text-slate-500">{permiso.motivo}</p>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={botonDisabled}
                        onClick={() => {
                          setSelectedUploadFile(null);
                          setUploadError(null);
                          setUploadFileName(
                            mode === 'PROYECTO'
                              ? `Anteproyecto_${exp.codigo_std}.pdf`
                              : mode === 'PARCIAL'
                                ? `Informe_Parcial_${targetNum}_${exp.codigo_std}.pdf`
                                : `Informe_Final_${exp.codigo_std}.pdf`
                          );
                          setUploadResumen('');
                          setUploadModalTarget({
                            tipo: mode,
                            expediente: exp,
                            numeroInforme: mode === 'PARCIAL' ? targetNum : undefined
                          });
                        }}
                        className={`px-3.5 py-1.5 font-bold rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs text-white ${observadoPorAsesor
                          ? 'bg-amber-600 hover:bg-amber-700'
                          : 'bg-[#0b5394] hover:bg-[#083e70]'
                          }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {anteproyectoBloqueado || (mode === 'FINAL' && yaSubido && exp.vbo_asesor_informe_final?.emitido && !observadoPorAsesor)
                            ? 'BLOQUEADO'
                            : observadoPorAsesor
                              ? 'SUBSANAR PDF'
                              : mode === 'FINAL' && !exp.vbo_asesor_informe_final?.emitido
                                ? (yaSubido ? 'ACTUALIZAR BORRADOR' : 'SUBIR BORRADOR')
                                : enRevisionAsesor || yaSubido
                                  ? 'REEMPLAZAR PDF'
                                  : 'SUBIR ARCHIVO'}
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Carga PDF */}
      {uploadModalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <h4 className="font-black text-xs uppercase tracking-wide flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-amber-300" />
                <span>
                  CONFIRMAR CARGA —{' '}
                  {uploadModalTarget.tipo === 'PROYECTO'
                    ? 'ANTEPROYECTO'
                    : uploadModalTarget.tipo === 'PARCIAL'
                      ? `INFORME PARCIAL N° ${uploadModalTarget.numeroInforme}`
                      : 'INFORME FINAL'}
                </span>
              </h4>
              <button
                type="button"
                disabled={isUploadingFile}
                onClick={() => {
                  setUploadModalTarget(null);
                  setSelectedUploadFile(null);
                  setUploadError(null);
                }}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {uploadModalTarget.tipo === 'PROYECTO' && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    Verifique su archivo PDF antes de enviarlo; una vez registrado no podrá modificarse.
                  </span>
                </div>
              )}

              {(() => {
                let obsModal = '';
                if (uploadModalTarget.tipo === 'PARCIAL') {
                  const infM = dbService
                    .getInformesByExpediente(uploadModalTarget.expediente.id)
                    .find(x => x.numero_informe === (uploadModalTarget.numeroInforme || 1));
                  if (infM?.conformidad_asesor === 'OBSERVADO' && infM.comentarios_asesor) {
                    obsModal = infM.comentarios_asesor;
                  }
                } else if (uploadModalTarget.tipo === 'FINAL') {
                  const vf = uploadModalTarget.expediente.vbo_asesor_informe_final;
                  if (vf && !vf.emitido && vf.comentarios) obsModal = vf.comentarios;
                } else if (uploadModalTarget.tipo === 'PROYECTO') {
                  const vp = uploadModalTarget.expediente.vbo_asesor_proyecto;
                  if (vp && !vp.emitido && vp.comentarios) obsModal = vp.comentarios;
                }
                if (!obsModal) return null;
                return (
                  <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Observación del Asesor a subsanar:</p>
                      <p className="mt-0.5">{obsModal}</p>
                    </div>
                  </div>
                );
              })()}

              <div
                onDragOver={e => {
                  e.preventDefault();
                  if (!isUploadingFile) setIsDragOverUpload(true);
                }}
                onDragLeave={() => setIsDragOverUpload(false)}
                onDrop={e => {
                  e.preventDefault();
                  setIsDragOverUpload(false);
                  if (!isUploadingFile) validateAndSelectPdfFile(e.dataTransfer.files?.[0] || null);
                }}
                className={`rounded-xl border-2 border-dashed p-4 text-center ${isDragOverUpload
                  ? 'border-[#0b5ed7] bg-blue-50/70'
                  : selectedUploadFile
                    ? 'border-emerald-400 bg-emerald-50/50'
                    : 'border-slate-300 bg-slate-50 dark:bg-slate-800/50'
                  }`}
              >
                <input
                  ref={modalFileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={isUploadingFile}
                  onChange={e => validateAndSelectPdfFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#0b5394] file:text-white"
                />
              </div>

              {uploadModalTarget.tipo === 'PARCIAL' && (
                <textarea
                  rows={2}
                  disabled={isUploadingFile}
                  value={uploadResumen}
                  onChange={e => setUploadResumen(e.target.value)}
                  placeholder="Detalle actividades ejecutadas en el trimestre..."
                  className="w-full p-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                />
              )}

              {uploadError && (
                <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {uploadError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isUploadingFile}
                  onClick={() => {
                    setUploadModalTarget(null);
                    setSelectedUploadFile(null);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isUploadingFile || !selectedUploadFile}
                  onClick={handleConfirmUploadAction}
                  className="px-4 py-2 rounded-lg bg-[#146c43] hover:bg-[#105736] text-white font-black inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {isUploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{isUploadingFile ? 'Subiendo...' : 'Confirmar Carga'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {docModal.isOpen && (
        <DocumentViewerModal
          isOpen={docModal.isOpen}
          onClose={() => setDocModal(prev => ({ ...prev, isOpen: false }))}
          tipo={docModal.tipo}
          data={docModal.data}
          pdfUrl={docModal.pdfUrl}
          pdfNombre={docModal.pdfNombre}
        />
      )}
    </div>
  );
};
