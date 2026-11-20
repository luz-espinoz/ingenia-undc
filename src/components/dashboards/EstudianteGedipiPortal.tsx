import React, { useState, useEffect, useRef } from 'react';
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
  Lock,
  Loader2,
  UploadCloud,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  ModalidadTitulacionUNDC,
  NivelAcademicoUNDC,
  TipoDocumentoOficial,
  Usuario
} from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CATALOGO_DOCENTES_UNDC, DocenteInvestigador } from '../../data/docentesCatalog';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';
import { TESIS_REPOSITORIO_UNDC } from '../../data/initialData';
import { calcularSimilitudPropuesta } from '../../utils/similitud';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { TurnoEstadoBanner, CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';

interface EstudianteGedipiPortalProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

type NuevoWizardStep =
  | 'MODALIDAD'
  | 'SUBMODALIDAD'
  | 'DATOS_PRINCIPALES'
  | 'ADVERTENCIA'
  | 'AUTORES_ASESOR'
  | 'COMPLETADO';

export const EstudianteGedipiPortal: React.FC<EstudianteGedipiPortalProps> = ({
  currentUser,
  activeSection,
  onSelectSection
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [soloActivos, setSoloActivos] = useState(true);
  const [selectedExpForVer, setSelectedExpForVer] = useState<ExpedienteTitulacion | null>(null);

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

  const MAX_PDF_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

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
      setUploadError(`Archivo no permitido ("${file.name}"). Debe seleccionar un documento en formato PDF (.pdf).`);
      return;
    }
    if (file.size <= 0) {
      setSelectedUploadFile(null);
      setUploadError('El archivo PDF seleccionado está vacío (0 bytes). Seleccione un documento válido.');
      return;
    }
    if (file.size > MAX_PDF_SIZE_BYTES) {
      setSelectedUploadFile(null);
      setUploadError(
        `El archivo pesa ${formatFileSize(file.size)} y excede el límite reglamentario de 25 MB.`
      );
      return;
    }
    setSelectedUploadFile(file);
    setUploadFileName(file.name);
  };

  const isRealDownloadableUrl = (url?: string) =>
    Boolean(url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/api/files/')));

  const handleOpenOrDownloadFile = (url?: string, filename?: string, forceDownload = false) => {
    if (!url) return;
    const cleanName = filename || url.split('/').pop() || 'Documento_UNDC.pdf';

    if (url.startsWith('data:')) {
      try {
        const [meta, b64] = url.split(',');
        const mime = meta.match(/data:([^;]+)/)?.[1] || 'application/pdf';
        const bin = atob(b64 || '');
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
        if (forceDownload) {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = cleanName;
          a.click();
        } else {
          window.open(blobUrl, '_blank', 'noopener,noreferrer');
        }
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        return;
      } catch {
        // Fallback directo
      }
    }

    const finalUrl =
      forceDownload && url.includes('/api/files/') && !url.includes('download=')
        ? `${url}${url.includes('?') ? '&' : '?'}download=1`
        : url;

    if (forceDownload) {
      const a = document.createElement('a');
      a.href = finalUrl;
      a.download = cleanName;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } else {
      window.open(finalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Wizard Iniciar Nuevo Proyecto
  const [wizardStep, setWizardStep] = useState<NuevoWizardStep>('MODALIDAD');
  const [nivelSeleccionado, setNivelSeleccionado] = useState<NivelAcademicoUNDC>('PREGRADO');
  const [tipoProyectoLabel, setTipoProyectoLabel] = useState('TÍTULO PROFESIONAL');
  const [modalidadMapped, setModalidadMapped] = useState<ModalidadTitulacionUNDC>('Tesis de Pregrado');
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevaEscuela, setNuevaEscuela] = useState('Ingeniería de Sistemas');
  const [nuevaLinea, setNuevaLinea] = useState('Inteligencia Artificial y Agricultura de Precisión en la Costa Sur');
  const [radarCode, setRadarCode] = useState('');
  const [coautorNombre, setCoautorNombre] = useState('');
  const [asesorSeleccionado, setAsesorSeleccionado] = useState<DocenteInvestigador | null>(CATALOGO_DOCENTES_UNDC[0]);
  const [coasesorNombre, setCoasesorNombre] = useState('');
  const [docentePickerOpen, setDocentePickerOpen] = useState(false);
  const [docenteQuery, setDocenteQuery] = useState('');
  const [expedienteCreado, setExpedienteCreado] = useState<ExpedienteTitulacion | null>(null);

  // Formato N° 01 viewer modal
  const [docModal, setDocModal] = useState<{ isOpen: boolean; tipo: TipoDocumentoOficial; data: any }>({
    isOpen: false,
    tipo: 'FORMATO_A1',
    data: null
  });

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      const fresh = dbService.getExpedientes();
      setExpedientes(fresh);
      if (selectedExpForVer) {
        const updated = fresh.find(e => e.id === selectedExpForVer.id);
        if (updated) setSelectedExpForVer(updated);
      }
    });
    return () => unsub();
  }, [selectedExpForVer]);

  // Reset detail view when sidebar option switches
  const section = activeSection && activeSection.startsWith('est-') ? activeSection : 'est-mis-proyectos';
  useEffect(() => {
    setSelectedExpForVer(null);
    if (section === 'est-nuevo-proyecto') {
      setWizardStep('MODALIDAD');
      setExpedienteCreado(null);
    }
  }, [section]);

  const refresh = () => {
    const fresh = dbService.getExpedientes();
    setExpedientes(fresh);
    if (selectedExpForVer) {
      const updated = fresh.find(e => e.id === selectedExpForVer.id);
      if (updated) setSelectedExpForVer(updated);
    }
  };

  // =========================================================================
  // SECCIÓN 1: MIS PROYECTOS (+ VER / SEGUIMIENTO VERTICAL)
  // =========================================================================
  if (section === 'est-mis-proyectos') {
    if (selectedExpForVer) {
      return (
        <ExpedienteSeguimientoView
          expediente={selectedExpForVer}
          currentUser={currentUser}
          onBack={() => setSelectedExpForVer(null)}
          onRefresh={refresh}
        />
      );
    }

    const listaFiltrada = soloActivos
      ? expedientes.filter(e => (e.estado_expediente as string) !== 'CONCLUIDO' && e.estado_expediente !== 'APROBADO')
      : expedientes;
    const expedientePrincipal = listaFiltrada[0] || expedientes[0];

    return (
      <div className="space-y-4">
        {/* Header de Contexto del Expediente Activo + Tarjeta Siguiente Acción */}
        {expedientePrincipal && (
          <div className="space-y-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-indigo-950 dark:text-sky-300 font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    {expedientePrincipal.codigo_std}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Etapa {expedientePrincipal.etapa_actual} de 7
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Asesor: <strong className="text-slate-800 dark:text-slate-200">{expedientePrincipal.asesor_nombre}</strong>
                  </span>
                </div>
                <h3 className="tracking-tight font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base mt-1 truncate">
                  {expedientePrincipal.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExpForVer(expedientePrincipal)}
                className="px-3.5 py-2 bg-indigo-950 hover:bg-blue-900 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shrink-0 shadow-xs transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Abrir Máquina de Estados (Etapas 1-7)</span>
              </button>
            </div>

            <TurnoEstadoBanner currentUser={currentUser} expediente={expedientePrincipal} />
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-black tracking-wide uppercase flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>MIS PROYECTOS DE INVESTIGACIÓN</span>
            </h2>

            {/* Switch SOLO LOS ACTIVOS / TODOS LOS PROYECTOS */}
            <div className="inline-flex rounded bg-white/15 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSoloActivos(true)}
                className={`px-3 py-1 rounded transition-colors ${
                  soloActivos ? 'bg-white text-[#0b5394]' : 'text-white/90 hover:bg-white/10'
                }`}
              >
                SOLO LOS ACTIVOS
              </button>
              <button
                type="button"
                onClick={() => setSoloActivos(false)}
                className={`px-3 py-1 rounded transition-colors ${
                  !soloActivos ? 'bg-white text-[#0b5394]' : 'text-white/90 hover:bg-white/10'
                }`}
              >
                TODOS LOS PROYECTOS
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                  <th className="py-2.5 px-4 font-black w-14">N°</th>
                  <th className="py-2.5 px-4 font-black">TÍTULO</th>
                  <th className="py-2.5 px-4 font-black">TIPO DE PROYECTO</th>
                  <th className="py-2.5 px-4 font-black">ESTADO</th>
                  <th className="py-2.5 px-4 font-black">FECHA DE INICIO</th>
                  <th className="py-2.5 px-4 font-black text-right">SEGUIMIENTO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {listaFiltrada.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                      No hay proyectos registrados bajo el filtro actual.
                    </td>
                  </tr>
                ) : (
                  listaFiltrada.map((exp, idx) => (
                    <tr key={exp.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 dark:text-white leading-snug">{exp.titulo}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[11px] font-mono text-[#0b5394] dark:text-sky-300">
                            {exp.codigo_std} • Etapa {exp.etapa_actual} de 7
                          </span>
                          {exp.proyecto_url && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              <FileText className="w-3 h-3" />
                              <span className="max-w-[190px] truncate">
                                {exp.proyecto_nombre || exp.proyecto_url.split('/').pop()}
                              </span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        {exp.modalidad_titulacion || 'Tesis de Pregrado'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            exp.estado_expediente === 'CONCLUIDO'
                              ? 'bg-emerald-100 text-emerald-800'
                              : exp.estado_expediente === 'OBSERVADO'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-[#0b5394]'
                          }`}
                        >
                          {exp.estado_expediente}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                        {exp.fecha_creacion}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                          {exp.proyecto_url && isRealDownloadableUrl(exp.proyecto_url) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenOrDownloadFile(
                                  exp.proyecto_url,
                                  exp.proyecto_nombre || `Anteproyecto_${exp.codigo_std}.pdf`,
                                  true
                                )
                              }
                              title="Descargar Anteproyecto PDF subido"
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded text-xs inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedExpForVer(exp)}
                            className="px-3.5 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded text-xs inline-flex items-center gap-1.5 shadow-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>SEGUIMIENTO / VER</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SECCIÓN 2: INICIAR UN NUEVO PROYECTO (WIZARD OFICIAL MANUAL 001)
  // =========================================================================
  if (section === 'est-nuevo-proyecto') {
    const similitud =
      nuevoTitulo.trim().length > 10
        ? calcularSimilitudPropuesta(nuevoTitulo, TESIS_REPOSITORIO_UNDC)
        : null;

    const submodalidades =
      nivelSeleccionado === 'PREGRADO'
        ? [
            { label: 'BACHILLER', mod: 'Trabajo de Investigación (Bachiller)' as ModalidadTitulacionUNDC },
            { label: 'TÍTULO PROFESIONAL', mod: 'Tesis de Pregrado' as ModalidadTitulacionUNDC },
            { label: 'SEMILLERO DE INVESTIGACIÓN', mod: 'Semillero de Investigación' as ModalidadTitulacionUNDC }
          ]
        : [
            { label: 'SEGUNDA ESPECIALIDAD', mod: 'Tesis de Pregrado' as ModalidadTitulacionUNDC },
            { label: 'MAESTRÍA', mod: 'Tesis de Posgrado' as ModalidadTitulacionUNDC },
            { label: 'DOCTORADO', mod: 'Tesis de Posgrado' as ModalidadTitulacionUNDC },
            { label: 'DIPLOMADO', mod: 'Trabajo de Suficiencia Profesional (TSP)' as ModalidadTitulacionUNDC }
          ];

    const filteredDocentes = CATALOGO_DOCENTES_UNDC.filter(
      d =>
        !docenteQuery.trim() ||
        d.nombre.toLowerCase().includes(docenteQuery.toLowerCase()) ||
        d.escuela.toLowerCase().includes(docenteQuery.toLowerCase())
    );

    const handleConfirmarCreacionProyecto = () => {
      if (!nuevoTitulo.trim()) {
        emitAppToast({ title: 'Título Requerido', message: 'Ingrese el título de su investigación.', variant: 'warning' });
        return;
      }
      const created = dbService.crearNuevoExpediente({
        tesista_nombre: currentUser.nombre,
        tesista_dni: '74125896',
        tesista_codigo: '202010452',
        facultad: 'Facultad de Ingeniería',
        escuela_profesional: nuevaEscuela,
        titulo: nuevoTitulo.trim(),
        linea_investigacion: nuevaLinea,
        asesor_nombre: asesorSeleccionado?.nombre || 'Dr. Víctor Raúl Sánchez Paredes',
        nivel_academico: nivelSeleccionado,
        modalidad_titulacion: modalidadMapped,
        coautor_nombre: coautorNombre.trim() || undefined,
        radar_codigo_publicacion: radarCode.trim() || undefined
      });
      if (coasesorNombre.trim()) {
        dbService.updateExpediente({ ...created, coasesor_nombre: coasesorNombre.trim() });
      }
      setExpedienteCreado(created);
      setWizardStep('COMPLETADO');
      refresh();
      emitAppToast({
        title: 'Proyecto Registrado',
        message: `Expediente ${created.codigo_std} aperturado en PostgreSQL / GEDIPI.`,
        variant: 'success'
      });
    };

    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wide">
              INICIAR UN NUEVO PROYECTO — REGISTRO OFICIAL
            </h2>
            <span className="text-[11px] font-mono bg-white/15 px-2.5 py-0.5 rounded">
              Paso: {wizardStep.replace('_', ' ')}
            </span>
          </div>

          <div className="p-6">
            {wizardStep === 'MODALIDAD' && (
              <div className="space-y-4 text-center">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase">
                  ELIJA MODALIDAD
                </h3>
                <p className="text-xs text-slate-500">
                  Seleccione el nivel académico al que pertenece su proyecto de investigación.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNivelSeleccionado('PREGRADO');
                      setWizardStep('SUBMODALIDAD');
                    }}
                    className="p-6 rounded-md border-2 border-[#0b5394] bg-blue-50/70 hover:bg-[#0b5394] hover:text-white text-[#0b5394] font-black text-base transition-colors"
                  >
                    PREGRADO
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNivelSeleccionado('POSGRADO');
                      setWizardStep('SUBMODALIDAD');
                    }}
                    className="p-6 rounded-md border-2 border-[#146c43] bg-emerald-50/70 hover:bg-[#146c43] hover:text-white text-[#146c43] font-black text-base transition-colors"
                  >
                    POSTGRADO
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 'SUBMODALIDAD' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase text-center">
                  ELIJA TIPO DE PROYECTO ({nivelSeleccionado})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {submodalidades.map(op => (
                    <button
                      key={op.label}
                      type="button"
                      onClick={() => {
                        setTipoProyectoLabel(op.label);
                        setModalidadMapped(op.mod);
                        setWizardStep('DATOS_PRINCIPALES');
                      }}
                      className="p-4 rounded-md border border-slate-300 dark:border-slate-700 hover:border-[#0b5394] hover:bg-blue-50/60 dark:hover:bg-slate-800 text-left font-black text-xs text-slate-800 dark:text-slate-100 flex items-center justify-between"
                    >
                      <span>{op.label}</span>
                      <ArrowRight className="w-4 h-4 text-[#0b5394]" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setWizardStep('MODALIDAD')}
                  className="text-xs font-bold text-slate-500 hover:underline"
                >
                  ← Cambiar Nivel (Pregrado / Postgrado)
                </button>
              </div>
            )}

            {wizardStep === 'DATOS_PRINCIPALES' && (
              <div className="space-y-4 text-xs">
                <div className="bg-[#0b5394] text-white px-3.5 py-2 rounded font-black uppercase">
                  DATOS PRINCIPALES ({nivelSeleccionado} — {tipoProyectoLabel})
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Título Tentativo de la Investigación *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={nuevoTitulo}
                    onChange={e => setNuevoTitulo(e.target.value)}
                    placeholder="Ej. Sistema de monitoreo inteligente de riego tecnificado en el valle de Cañete..."
                    className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
                  />
                  {similitud && (
                    <div
                      className={`mt-2 p-2.5 rounded border text-[11px] font-bold ${
                        similitud.similitud <= 20
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      BOT GEDIPI Similitud: {similitud.similitud}% —{' '}
                      {similitud.similitud <= 20 ? 'Título Original Apto' : 'Alerta de Similitud (> 20%)'}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Escuela / Programa Académico
                    </label>
                    <select
                      value={nuevaEscuela}
                      onChange={e => setNuevaEscuela(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
                    >
                      {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                        <option key={ep.id} value={ep.nombre}>
                          {ep.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Código Radar de Pertinencia (Opcional)
                    </label>
                    <input
                      type="text"
                      value={radarCode}
                      onChange={e => setRadarCode(e.target.value)}
                      placeholder="Ej. RAD-2026-001"
                      className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Línea de Investigación Institucional
                  </label>
                  <input
                    type="text"
                    value={nuevaLinea}
                    onChange={e => setNuevaLinea(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
                  />
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep('SUBMODALIDAD')}
                    className="px-4 py-2 rounded border border-slate-300 font-bold text-slate-600"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevoTitulo.trim()) {
                        emitAppToast({ title: 'Campo obligatorio', message: 'Ingrese el título de investigación.', variant: 'warning' });
                        return;
                      }
                      setWizardStep('ADVERTENCIA');
                    }}
                    className="px-5 py-2 rounded bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold"
                  >
                    CONTINUAR →
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 'ADVERTENCIA' && (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-md border-2 border-amber-400 bg-amber-50 text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-black text-sm uppercase">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <span>ADVERTENCIA / INFORMACIÓN DEL PROYECTO</span>
                  </div>
                  <p>Verifique cuidadosamente los datos consignados antes de asignar autores y docente asesor:</p>
                  <ul className="space-y-1 bg-white p-3 rounded border border-amber-200">
                    <li><strong>Modalidad:</strong> {nivelSeleccionado} — {tipoProyectoLabel}</li>
                    <li><strong>Escuela:</strong> {nuevaEscuela}</li>
                    <li><strong>Título:</strong> {nuevoTitulo}</li>
                    <li><strong>Línea:</strong> {nuevaLinea}</li>
                  </ul>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setWizardStep('DATOS_PRINCIPALES')}
                    className="px-4 py-2 rounded border border-slate-300 font-bold"
                  >
                    Corregir Datos
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep('AUTORES_ASESOR')}
                    className="px-5 py-2 rounded bg-[#0b5ed7] text-white font-bold"
                  >
                    CONFIRMAR Y SELECCIONAR ASESOR →
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 'AUTORES_ASESOR' && (
              <div className="space-y-4 text-xs">
                <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-3.5 py-2 font-black uppercase">AUTORES</div>
                  <div className="p-3.5 space-y-2">
                    <p><strong>Autor Principal:</strong> {currentUser.nombre}</p>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Segundo Autor (Opcional):</label>
                      <input
                        type="text"
                        value={coautorNombre}
                        onChange={e => setCoautorNombre(e.target.value)}
                        placeholder="Dejar en blanco si es tesis individual"
                        className="w-full p-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-3.5 py-2 font-black uppercase">ASESOR</div>
                  <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {asesorSeleccionado ? asesorSeleccionado.nombre : 'Ningún docente seleccionado'}
                      </p>
                      {asesorSeleccionado && (
                        <p className="text-[11px] text-slate-500">
                          {asesorSeleccionado.categoria} • Carga Art. 7: {asesorSeleccionado.asesorias_activas}/3 asesorías
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocentePickerOpen(true)}
                      className="px-4 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded"
                    >
                      SELECCIONAR
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-3.5 py-2 font-black uppercase">
                    CO ASESOR (OPCIONAL)
                  </div>
                  <div className="p-3.5">
                    <input
                      type="text"
                      value={coasesorNombre}
                      onChange={e => setCoasesorNombre(e.target.value)}
                      placeholder="Nombre completo del Co-Asesor (Opcional)"
                      className="w-full p-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep('ADVERTENCIA')}
                    className="px-4 py-2 rounded border border-slate-300 font-bold"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmarCreacionProyecto}
                    className="px-5 py-2.5 rounded bg-[#146c43] hover:bg-[#105736] text-white font-black shadow"
                  >
                    FINALIZAR REGISTRO DEL PROYECTO
                  </button>
                </div>
              </div>
            )}

            {wizardStep === 'COMPLETADO' && expedienteCreado && (
              <div className="text-center space-y-4 py-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-emerald-800 dark:text-emerald-300 uppercase">
                  REGISTRO COMPLETADO
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Su expediente <strong className="font-mono">{expedienteCreado.codigo_std}</strong> ha sido registrado. Genere el Formato N° 01 en PDF y preséntelo por Mesa de Partes (STD) dentro del plazo de 15 días.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDocModal({
                        isOpen: true,
                        tipo: 'FORMATO_A1',
                        data: {
                          codigo_std: expedienteCreado.codigo_std,
                          tesista_nombre: expedienteCreado.tesista_nombre,
                          tesista_codigo: '202010452',
                          facultad: expedienteCreado.facultad,
                          escuela_profesional: expedienteCreado.escuela_profesional,
                          linea_investigacion: expedienteCreado.linea_investigacion,
                          titulo: expedienteCreado.titulo,
                          asesor_nombre: expedienteCreado.asesor_nombre,
                          resumen: expedienteCreado.resumen
                        }
                      })
                    }
                    className="px-4 py-2.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white text-xs font-black rounded inline-flex items-center gap-2 shadow"
                  >
                    <Download className="w-4 h-4" />
                    <span>GENERAR FORMATO N° 01 (PDF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSection?.('est-mis-proyectos')}
                    className="px-4 py-2.5 border border-slate-300 text-xs font-bold rounded hover:bg-slate-50"
                  >
                    IR A MIS PROYECTOS
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Buscador de Docentes Modal (Art. 7) */}
        {docentePickerOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-slate-700">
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
                  const excede = doc.asesorias_activas > 3;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      disabled={excede}
                      onClick={() => {
                        setAsesorSeleccionado(doc);
                        setDocentePickerOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-blue-50/60 dark:hover:bg-slate-800 flex items-center justify-between gap-2 disabled:opacity-45"
                    >
                      <div className="text-xs">
                        <p className="font-bold text-slate-900 dark:text-white">{doc.nombre}</p>
                        <p className="text-[11px] text-slate-500">{doc.escuela} • {doc.categoria}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          excede ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {excede ? 'Límite 4/3 (Bloqueado)' : `${doc.asesorias_activas}/3 Disp.`}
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
    // Leer la versión más fresca del expediente desde dbService
    const expediente = dbService.getExpedienteById(targetExp.id) || targetExp;

    if (!selectedUploadFile) {
      const msg = 'Debe seleccionar un archivo PDF real (.pdf) desde su equipo antes de confirmar la carga.';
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

      const categoria =
        tipo === 'PROYECTO'
          ? 'PROYECTO_TESIS_ETAPA2'
          : tipo === 'PARCIAL'
          ? `INFORME_PARCIAL_${numeroInforme || 1}`
          : 'INFORME_FINAL_ETAPA5';

      const uploadRes = await dbService.subirArchivoRealServidor({
        file: selectedUploadFile,
        filename: cleanFileName,
        expedienteId: expediente.id,
        categoria,
        skipExpedienteUpdate: true
      });

      if (!uploadRes.ok || !uploadRes.url) {
        const errMsg = uploadRes.error || 'No se pudo subir el archivo PDF al servidor.';
        setUploadError(errMsg);
        emitAppToast({ title: 'Error al Subir Archivo', message: errMsg, variant: 'warning' });
        return;
      }

      const sizeMb = Number(Math.max(0.01, selectedUploadFile.size / (1024 * 1024)).toFixed(2));

      if (tipo === 'PROYECTO') {
        dbService.subirProyectoTesista(expediente.id, cleanFileName, sizeMb, {
          url: uploadRes.url,
          hashSha256: uploadRes.hashSha256,
          sizeBytes: uploadRes.sizeBytes ?? selectedUploadFile.size,
          storedInBackend: uploadRes.storedInBackend,
          notificarAsesor: true
        });
        emitAppToast({
          title: uploadRes.storedInBackend ? 'Anteproyecto Subido al Servidor' : 'Anteproyecto Guardado (Modo Resiliente)',
          message: uploadRes.storedInBackend
            ? `"${cleanFileName}" cargado en ${expediente.codigo_std} y sincronizado con PostgreSQL.`
            : `"${cleanFileName}" registrado en ${expediente.codigo_std}. ${uploadRes.warning || ''}`,
          variant: 'success'
        });
      } else if (tipo === 'PARCIAL') {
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
        dbService.subirInformeFinalTesista(expediente.id, {
          archivoNombre: cleanFileName,
          archivoUrl: uploadRes.url,
          hashSha256: uploadRes.hashSha256,
          paginas: 98
        });
        emitAppToast({
          title: 'Informe Final Cargado',
          message: `"${cleanFileName}" registrado para evaluación del Jurado y UI.`,
          variant: 'success'
        });
      }

      setUploadModalTarget(null);
      setSelectedUploadFile(null);
      setUploadError(null);
      refresh();
    } catch (err: any) {
      const errMsg = err?.message || 'Ocurrió un error inesperado al subir el documento.';
      setUploadError(errMsg);
      emitAppToast({ title: 'Error / Bloqueo Reglamentario', message: errMsg, variant: 'warning' });
    } finally {
      setIsUploadingFile(false);
    }
  };

  const presentadosCount = expedientes.filter(exp => {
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
              PROYECTOS PENDIENTES —{' '}
              {mode === 'PROYECTO'
                ? 'PRESENTAR PROYECTO (ANTEPROYECTO)'
                : mode === 'PARCIAL'
                ? 'PRESENTAR INFORME PARCIAL'
                : 'PRESENTAR INFORME FINAL'}
            </span>
          </h2>
          <span className="font-mono text-xs bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full font-bold">
            {presentadosCount} / {expedientes.length} Presentados
          </span>
        </div>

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
              {expedientes.map(exp => {
                const infs = dbService.getInformesByExpediente(exp.id);
                let permiso = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', currentUser.rol, exp);
                let yaSubido = Boolean(exp.proyecto_url);
                let archivoUrlActual: string | undefined = exp.proyecto_url;
                let archivoNombreActual: string | undefined =
                  exp.proyecto_nombre || (exp.proyecto_url ? exp.proyecto_url.split('/').pop() : undefined);
                let archivoHashActual: string | undefined = exp.proyecto_hash_sha256;
                let targetNum: 1 | 2 | 3 = 1;

                if (mode === 'PARCIAL') {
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
                  archivoUrlActual = inf?.archivo_url;
                  archivoNombreActual = inf?.nombre_archivo || (inf?.archivo_url ? inf.archivo_url.split('/').pop() : undefined);
                  archivoHashActual = undefined;
                } else if (mode === 'FINAL') {
                  permiso = validarPermisoYPrecondicion('E5_SUBIR_INFORME_FINAL', currentUser.rol, exp, { informes: infs });
                  yaSubido = Boolean(exp.informe_final_url);
                  archivoUrlActual = exp.informe_final_url;
                  archivoNombreActual =
                    exp.informe_final_nombre || (exp.informe_final_url ? exp.informe_final_url.split('/').pop() : undefined);
                  archivoHashActual = exp.informe_final_hash_sha256;
                }

                const habilitadoPendiente = permiso.permitido && !yaSubido;
                const rowClass = habilitadoPendiente
                  ? mode === 'PARCIAL'
                    ? 'bg-amber-50/90 dark:bg-amber-950/30 border-l-4 border-l-amber-400'
                    : 'bg-emerald-50/90 dark:bg-emerald-950/30 border-l-4 border-l-emerald-500'
                  : 'bg-white dark:bg-slate-900';

                return (
                  <tr key={exp.id} className={rowClass}>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-bold text-[#0b5394] dark:text-sky-300">
                        {exp.codigo_std}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{exp.titulo}</p>
                      {mode === 'PARCIAL' && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold mt-0.5">
                          Informe Parcial correspondiente: N° {targetNum} ({targetNum * 90} días)
                        </p>
                      )}
                      {archivoNombreActual && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            <FileText className="w-3 h-3 text-rose-600" />
                            <span>{archivoNombreActual}</span>
                          </span>
                          {archivoHashActual && (
                            <span className="font-mono text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              SHA-256: {archivoHashActual.slice(0, 12)}...
                            </span>
                          )}
                          {archivoUrlActual && isRealDownloadableUrl(archivoUrlActual) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenOrDownloadFile(archivoUrlActual, archivoNombreActual, false)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b5394] dark:text-sky-300 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Ver PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenOrDownloadFile(archivoUrlActual, archivoNombreActual, true)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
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
                      {yaSubido ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3" /> PRESENTADO
                          </span>
                          {mode === 'PROYECTO' && exp.proyecto_fecha_subida && (
                            <p className="text-[10px] text-slate-500 font-mono">
                              Actualizado: {new Date(exp.proyecto_fecha_subida).toLocaleString('es-PE')}
                            </p>
                          )}
                        </div>
                      ) : permiso.permitido ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]">
                          HABILITADO PARA SUBIR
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
                        disabled={!permiso.permitido}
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
                        className="px-3.5 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{yaSubido ? 'REEMPLAZAR PDF' : 'SUBIR ARCHIVO'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Real de Carga PDF: CONFIRMAR CARGA — ANTEPROYECTO / PARCIAL / FINAL */}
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
                className="p-1 rounded hover:bg-white/10 disabled:opacity-40"
                aria-label="Cerrar modal de carga"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200">
                <strong>Información:</strong> Al confirmar, el documento PDF seleccionado será cargado al servidor, asociado al expediente{' '}
                <span className="font-mono font-bold bg-white/80 dark:bg-slate-900 px-1.5 py-0.5 rounded">
                  {uploadModalTarget.expediente.codigo_std}
                </span>{' '}
                y notificado al área correspondiente.
              </div>

              {/* Zona accesible y visible para seleccionar archivo PDF real */}
              <div className="space-y-2">
                <label htmlFor="input-modal-pdf-file" className="block font-bold text-slate-800 dark:text-slate-200">
                  Seleccionar Archivo PDF Real (.pdf — Máx. 25 MB) *
                </label>

                <div
                  onDragOver={e => {
                    e.preventDefault();
                    if (!isUploadingFile) setIsDragOverUpload(true);
                  }}
                  onDragLeave={() => setIsDragOverUpload(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDragOverUpload(false);
                    if (isUploadingFile) return;
                    const droppedFile = e.dataTransfer.files?.[0] || null;
                    validateAndSelectPdfFile(droppedFile);
                  }}
                  className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                    isDragOverUpload
                      ? 'border-[#0b5ed7] bg-blue-50/70 dark:bg-blue-950/30'
                      : selectedUploadFile
                      ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                  }`}
                >
                  <input
                    ref={modalFileInputRef}
                    id="input-modal-pdf-file"
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={isUploadingFile}
                    onChange={e => {
                      const file = e.target.files?.[0] || null;
                      validateAndSelectPdfFile(file);
                    }}
                    className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#0b5394] file:text-white hover:file:bg-[#083e70] file:cursor-pointer cursor-pointer"
                  />

                  {selectedUploadFile ? (
                    <div className="mt-3 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 text-left">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-mono font-bold text-slate-900 dark:text-white truncate">
                            {selectedUploadFile.name}
                          </p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                            PDF válido • {formatFileSize(selectedUploadFile.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isUploadingFile}
                        onClick={() => {
                          setSelectedUploadFile(null);
                          setUploadError(null);
                          if (modalFileInputRef.current) modalFileInputRef.current.value = '';
                        }}
                        className="text-[11px] font-bold text-rose-600 hover:underline shrink-0"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      Arrastre su documento aquí o use el selector superior. Nombre sugerido:{' '}
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {uploadFileName}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Nombre de registro editable (solo sugerencia / etiqueta final) */}
              <div>
                <label htmlFor="input-modal-pdf-name" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nombre de Registro del Documento (sugerencia):
                </label>
                <input
                  id="input-modal-pdf-name"
                  type="text"
                  disabled={isUploadingFile}
                  value={uploadFileName}
                  onChange={e => setUploadFileName(e.target.value)}
                  placeholder={`Anteproyecto_${uploadModalTarget.expediente.codigo_std}.pdf`}
                  className="w-full p-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono text-xs"
                />
              </div>

              {uploadModalTarget.tipo === 'PARCIAL' && (
                <div>
                  <label className="block font-bold mb-1">Descripción del Avance:</label>
                  <textarea
                    rows={2}
                    disabled={isUploadingFile}
                    value={uploadResumen}
                    onChange={e => setUploadResumen(e.target.value)}
                    placeholder="Detalle actividades ejecutadas en el trimestre..."
                    className="w-full p-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
                  />
                </div>
              )}

              {/* Mensaje explícito de error (nunca falla en silencio) */}
              {uploadError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-snug">{uploadError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isUploadingFile}
                  onClick={() => {
                    setUploadModalTarget(null);
                    setSelectedUploadFile(null);
                    setUploadError(null);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold disabled:opacity-45"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isUploadingFile || !selectedUploadFile}
                  onClick={handleConfirmUploadAction}
                  className="px-4 py-2 rounded-lg bg-[#146c43] hover:bg-[#105736] text-white font-black inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  {isUploadingFile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Subiendo archivo...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>SUBIR PROYECTO</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
