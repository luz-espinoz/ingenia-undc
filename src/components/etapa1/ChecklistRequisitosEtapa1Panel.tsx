import React, { useState, useEffect, useCallback } from 'react';
import {
  FileCheck2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Download,
  Loader2,
  ShieldCheck,
  XCircle,
  Send,
  Lock,
  ArrowRight
} from 'lucide-react';
import {
  DocumentoExpediente,
  EstadoStdEtapa1,
  ExpedienteTitulacion,
  TipoDocumentoRequisitoEtapa1,
  TipoTramiteMesaPartes,
  TramiteMesaPartesItem,
  Usuario
} from '../../types';
import {
  dbService,
  REQUISITOS_OBLIGATORIOS_ETAPA1,
  matchesRol
} from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { downloadRealPdf, isRealPdfUrl } from '../../utils/pdfViewer';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';

interface ChecklistRequisitosEtapa1PanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  modo?: 'TESISTA' | 'MESA_PARTES' | 'UNIDAD_INVESTIGACION' | 'LECTURA';
  asesorPropuestoNombre?: string;
  coasesorPropuestoNombre?: string;
  onChecklistChange?: () => void;
  onOpenMesaPartes?: (
    expedienteId: string,
    tipoTramite?: TipoTramiteMesaPartes,
    tramiteId?: string
  ) => void;
}

export const ChecklistRequisitosEtapa1Panel: React.FC<ChecklistRequisitosEtapa1PanelProps> = ({
  expediente,
  currentUser,
  modo,
  asesorPropuestoNombre,
  coasesorPropuestoNombre,
  onChecklistChange,
  onOpenMesaPartes
}) => {
  const [docsBackend, setDocsBackend] = useState<DocumentoExpediente[] | null>(null);
  const [tramiteEtapa1, setTramiteEtapa1] = useState<TramiteMesaPartesItem | null>(null);
  const [formatoF1UrlState, setFormatoF1UrlState] = useState<string>(expediente.formato_f1_url || '');
  const [futDesignacionUrlState, setFutDesignacionUrlState] = useState<string>(expediente.fut_designacion_url || '');
  const [estadoStdState, setEstadoStdState] = useState<EstadoStdEtapa1>(
    expediente.estado_std_etapa1 || 'PENDIENTE_MESA_PARTES'
  );
  const [codigoStdRealState, setCodigoStdRealState] = useState<string>(
    expediente.codigo_tramite_std_externo || ''
  );
  const [observacionStdMsg, setObservacionStdMsg] = useState<string>(
    expediente.observacion_std_etapa1 || ''
  );

  const [uploadingTipo, setUploadingTipo] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Estados de revisión por documento (UI / MP)
  const [obsTargetDocId, setObsTargetDocId] = useState<string | null>(null);
  const [obsMotivoDoc, setObsMotivoDoc] = useState('');

  // Estados de derivación / observación STD (Mesa de Partes)
  const [proveidoMp, setProveidoMp] = useState(
    'Cargo de recepción y expediente digital conformes en STD. Pase a la Unidad de Investigación para revisión y designación de asesor.'
  );
  const [showObsMpBox, setShowObsMpBox] = useState(false);
  const [motivoObsMp, setMotivoObsMp] = useState('');

  // Visor PDF embebido sin salir del sistema
  const [viewerModal, setViewerModal] = useState<{
    isOpen: boolean;
    pdfUrl: string;
    pdfNombre: string;
  }>({ isOpen: false, pdfUrl: '', pdfNombre: '' });

  const modoEfectivo: 'TESISTA' | 'MESA_PARTES' | 'UNIDAD_INVESTIGACION' | 'LECTURA' =
    modo ||
    (matchesRol('Tesista', currentUser.rol)
      ? 'TESISTA'
      : matchesRol('Mesa de Partes (STD)', currentUser.rol)
      ? 'MESA_PARTES'
      : matchesRol('Unidad de Investigación', currentUser.rol)
      ? 'UNIDAD_INVESTIGACION'
      : 'LECTURA');

  const codigoInstitucional =
    expediente.codigo_proyecto_institucional || expediente.id;

  const tesistaNombreCompleto = (
    expediente.tesista_nombre ||
    currentUser.nombre ||
    'TESISTA UNDC'
  ).trim();

  const asuntoOficialMpv = `SOLICITO DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN - ${tesistaNombreCompleto}`;

  const syncFromBackend = useCallback(async () => {
    try {
      const det = await proyectosApi.fetchProyectoExpediente(expediente.id);
      if (det?.ok) {
        if (Array.isArray(det.documentos_checklist) && det.documentos_checklist.length > 0) {
          setDocsBackend(det.documentos_checklist as DocumentoExpediente[]);
        }
        if (det.ficha_tecnica.formato_f1_url) {
          setFormatoF1UrlState(det.ficha_tecnica.formato_f1_url);
        }
        if (det.ficha_tecnica.fut_designacion_url) {
          setFutDesignacionUrlState(det.ficha_tecnica.fut_designacion_url);
        }
        const est = (det.ficha_tecnica.estado_std_etapa1 ||
          det.expediente_legacy?.estado_std_etapa1 ||
          'PENDIENTE_MESA_PARTES') as EstadoStdEtapa1;
        setEstadoStdState(est);
        const realStd =
          det.ficha_tecnica.codigo_tramite_std_externo ||
          det.expediente_legacy?.codigo_tramite_std_externo ||
          '';
        setCodigoStdRealState(realStd);
        if (det.expediente_legacy?.observacion_std_etapa1) {
          setObservacionStdMsg(det.expediente_legacy.observacion_std_etapa1);
        }
        const tramitesList = Array.isArray(det.tramites_mesa_partes)
          ? det.tramites_mesa_partes
          : dbService.getTramitesMesaPartesPorExpediente(expediente.id);
        const matchE1 = tramitesList.find(t => t.tipo_tramite === 'FUT_DESIGNACION_ASESOR') || null;
        setTramiteEtapa1(matchE1);
      }
    } catch {
      const localTram = dbService
        .getTramitesMesaPartesPorExpediente(expediente.id)
        .find(t => t.tipo_tramite === 'FUT_DESIGNACION_ASESOR') || null;
      setTramiteEtapa1(localTram);
    }
  }, [expediente.id]);

  useEffect(() => {
    void syncFromBackend();
  }, [syncFromBackend]);

  const localDocs = dbService.ensureChecklistEtapa1(expediente.id);
  const docsSource = docsBackend && docsBackend.length > 0 ? docsBackend : localDocs;

  const aplicables = REQUISITOS_OBLIGATORIOS_ETAPA1.filter(
    r => r.obligatorioBase || (r.soloAsesorExterno && expediente.es_asesor_externo)
  );

  const getDocForTipo = (tipo: TipoDocumentoRequisitoEtapa1): DocumentoExpediente | undefined =>
    docsSource.find(d => d.tipo_documento === tipo);

  const cargadosCount = aplicables.filter(r => {
    const d = getDocForTipo(r.tipo);
    return (
      Boolean(d?.archivo_url) &&
      d?.estado_verificacion !== 'PENDIENTE_CARGA' &&
      d?.estado_verificacion !== 'PENDIENTE'
    );
  }).length;

  const verificadosCount = aplicables.filter(r => {
    const d = getDocForTipo(r.tipo);
    return Boolean(d?.archivo_url) && d?.estado_verificacion === 'VERIFICADO';
  }).length;

  const observadosCount = aplicables.filter(r => {
    const d = getDocForTipo(r.tipo);
    return d?.estado_verificacion === 'OBSERVADO';
  }).length;

  const tieneObservacionActiva =
    estadoStdState === 'OBSERVADO_STD' ||
    expediente.estado_expediente === 'OBSERVADO' ||
    observadosCount > 0;

  const isLockedForTesista =
    ['INGRESADO_STD', 'DERIVADO_A_UI', 'VERIFICADO_UI'].includes(estadoStdState) &&
    !tieneObservacionActiva;

  const cargoPdfUrlEfectivo =
    tramiteEtapa1?.cargo_pdf_url || expediente.cargo_std_etapa1_url || '';

  const handleDescargarFutPlantilla = async () => {
    if (futDesignacionUrlState && isRealPdfUrl(futDesignacionUrlState)) {
      await downloadRealPdf(futDesignacionUrlState, `FUT_Designacion_Asesor_${codigoInstitucional}.pdf`);
      return;
    }
    setBusyAction('FUT_PLANTILLA');
    try {
      const gen = await dbService.generarPdfFutAsesorBackend({
        expedienteId: expediente.id,
        codigoProyecto: codigoInstitucional,
        codigoStd: codigoStdRealState || '',
        tesistaNombre: tesistaNombreCompleto,
        tesistaCodigo: currentUser.codigo_universitario || '-',
        tesistaDni: currentUser.dni || '-',
        celular: (currentUser as any).celular || '-',
        email: currentUser.email || '-',
        escuela: expediente.escuela_profesional,
        facultad: expediente.facultad,
        titulo: expediente.titulo,
        asesorNombre: asesorPropuestoNombre || expediente.asesor_nombre,
        coasesorNombre: coasesorPropuestoNombre || expediente.coasesor_nombre
      });
      if (!gen.ok || !gen.url) {
        emitAppToast({
          title: 'No se pudo descargar la plantilla F.U.T.',
          message: gen.error || 'Verifique la conexión con el servidor backend.',
          variant: 'warning'
        });
        return;
      }
      setFutDesignacionUrlState(gen.url);
      await downloadRealPdf(gen.url, `FUT_Designacion_Asesor_${codigoInstitucional}.pdf`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDescargarFormato01 = async () => {
    if (formatoF1UrlState && isRealPdfUrl(formatoF1UrlState)) {
      await downloadRealPdf(formatoF1UrlState, `Formato_N01_${codigoInstitucional}.pdf`);
      return;
    }
    setBusyAction('F01_PLANTILLA');
    try {
      const gen = await dbService.generarPdfFormatoF1Backend({
        expedienteId: expediente.id,
        codigoProyecto: codigoInstitucional,
        codigoStd: codigoStdRealState || '',
        tesistaNombre: tesistaNombreCompleto,
        tesistaCodigo: currentUser.codigo_universitario || '-',
        tesistaDni: currentUser.dni || '-',
        escuela: expediente.escuela_profesional,
        facultad: expediente.facultad,
        lineaInvestigacion: expediente.linea_investigacion,
        titulo: expediente.titulo,
        asesorNombre: asesorPropuestoNombre || expediente.asesor_nombre,
        coasesorNombre: coasesorPropuestoNombre || expediente.coasesor_nombre || '',
        descripcion: expediente.resumen
      });
      if (!gen.ok || !gen.url) {
        emitAppToast({
          title: 'No se pudo descargar el Formato 01',
          message: gen.error || 'Verifique la conexión con el servidor backend.',
          variant: 'warning'
        });
        return;
      }
      setFormatoF1UrlState(gen.url);
      await downloadRealPdf(gen.url, `Formato_N01_${codigoInstitucional}.pdf`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileUpload = async (tipo: TipoDocumentoRequisitoEtapa1, file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      emitAppToast({
        title: 'Formato inválido',
        message: 'Solo se admiten archivos en formato PDF.',
        variant: 'warning'
      });
      return;
    }
    setUploadingTipo(tipo);
    try {
      const res = await proyectosApi.subirDocumentoFase(expediente.id, 'VERIFICAR_REQUISITOS', {
        file,
        tipo_documento: tipo
      });
      dbService.registrarDocumentoRequisitoEtapa1({
        expedienteId: expediente.id,
        tipoDocumento: tipo,
        nombreArchivo: res.documento.nombre_archivo || file.name,
        archivoUrl: res.documento.archivo_url,
        hashSha256: res.documento.hash_sha256 || undefined,
        tamanoBytes: res.documento.tamano_bytes || file.size
      });
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: 'PDF cargado correctamente',
        message: `"${file.name}" quedó registrado en su expediente digital.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo subir el PDF',
        message: err?.message || 'Verifique el archivo o si el trámite se encuentra bloqueado.',
        variant: 'warning'
      });
    } finally {
      setUploadingTipo(null);
    }
  };

  const handleIrMesaPartesInterna = (overrideTramiteId?: string) => {
    if (onOpenMesaPartes) {
      onOpenMesaPartes(expediente.id, 'FUT_DESIGNACION_ASESOR', overrideTramiteId);
      return;
    }
    emitAppToast({
      title: 'Módulo Mesa de Partes Virtual',
      message: 'Abra la pestaña "MESA DE PARTES VIRTUAL" en el menú lateral para enviar los 3 PDFs de este expediente.',
      variant: 'info'
    });
  };

  const handleDerivarAUi = async () => {
    setBusyAction('DERIVAR_UI');
    try {
      if (tramiteEtapa1?.id) {
        await proyectosApi.derivarMesaPartesAUi(tramiteEtapa1.id, proveidoMp.trim());
      } else {
        await proyectosApi.derivarUiEtapa1(expediente.id, proveidoMp.trim());
      }
      try {
        dbService.derivarExpedienteSTD(
          expediente.id,
          'Mesa de Partes (STD)',
          'Unidad de Investigación',
          proveidoMp.trim()
        );
      } catch {
        // Sincronizado vía PostgreSQL
      }
      setEstadoStdState('DERIVADO_A_UI');
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: 'Derivado a Unidad de Investigación',
        message: `El trámite STD ${codigoStdRealState} fue derivado a la Unidad de Investigación.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'Error al derivar',
        message: err?.message || 'No se pudo derivar el trámite.',
        variant: 'warning'
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleObservarMp = async () => {
    if (!motivoObsMp.trim()) {
      emitAppToast({
        title: 'Indique el motivo',
        message: 'Describa por qué se observa el N° STD o el cargo adjunto.',
        variant: 'warning'
      });
      return;
    }
    setBusyAction('OBSERVAR_MP');
    try {
      if (tramiteEtapa1?.id) {
        await proyectosApi.observarMesaPartes(tramiteEtapa1.id, {
          motivo_observacion: motivoObsMp.trim()
        });
      } else {
        await proyectosApi.observarStdEtapa1(expediente.id, motivoObsMp.trim());
      }
      try {
        dbService.observarTramiteStdEtapa1Local(expediente.id, motivoObsMp.trim());
      } catch {
        // Sincronizado vía PostgreSQL
      }
      setEstadoStdState('OBSERVADO_STD');
      setObservacionStdMsg(motivoObsMp.trim());
      setShowObsMpBox(false);
      setMotivoObsMp('');
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: 'Trámite STD Observado',
        message: 'Se notificó al tesista para que subsane el cargo o número de trámite.',
        variant: 'info'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo registrar la observación',
        message: err?.message || 'Error en el servidor.',
        variant: 'warning'
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerificarDoc = async (doc: DocumentoExpediente, estado: 'VERIFICADO' | 'OBSERVADO') => {
    if (estado === 'OBSERVADO' && !obsMotivoDoc.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Indique el motivo de observación del PDF.',
        variant: 'warning'
      });
      return;
    }
    setBusyAction(`DOC_${doc.tipo_documento}`);
    try {
      await proyectosApi.verificarDocumentoEtapa1(
        expediente.id,
        doc.tipo_documento,
        estado,
        estado === 'OBSERVADO' ? obsMotivoDoc.trim() : ''
      );
      try {
        dbService.verificarDocumentoRequisitoEtapa1(
          doc.id,
          estado,
          estado === 'OBSERVADO' ? obsMotivoDoc.trim() : undefined
        );
      } catch {
        // Sincronizado vía PostgreSQL
      }
      setObsTargetDocId(null);
      setObsMotivoDoc('');
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: estado === 'VERIFICADO' ? 'PDF Verificado' : 'PDF Observado',
        message: `Requisito actualizado a ${estado}.`,
        variant: estado === 'VERIFICADO' ? 'success' : 'info'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo actualizar el documento',
        message: err?.message || 'Error al verificar requisito.',
        variant: 'warning'
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerificarTodosUi = async () => {
    setBusyAction('VERIFICAR_TODOS');
    try {
      for (const reqItem of aplicables) {
        const d = getDocForTipo(reqItem.tipo);
        if (d?.archivo_url && d.estado_verificacion !== 'VERIFICADO') {
          await proyectosApi.verificarDocumentoEtapa1(expediente.id, reqItem.tipo, 'VERIFICADO');
          try {
            dbService.verificarDocumentoRequisitoEtapa1(d.id, 'VERIFICADO');
          } catch {
            // ignore
          }
        }
      }
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: `${aplicables.length}/${aplicables.length} PDFs Verificados`,
        message: 'Todos los requisitos de Etapa 1 cuentan con conformidad de la Unidad de Investigación.',
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'Error al verificar documentos',
        message: err?.message || 'Intente verificar individualmente.',
        variant: 'warning'
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAprobarFase1Ui = async () => {
    setBusyAction('APROBAR_FASE1');
    try {
      const res = await proyectosApi.avanzarFase(expediente.id, 'VERIFICAR_REQUISITOS', 'APROBAR');
      setEstadoStdState('VERIFICADO_UI');
      await syncFromBackend();
      onChecklistChange?.();
      emitAppToast({
        title: 'Requisitos Aprobados (Fase 1)',
        message: `Fase 1 aprobada. Siguiente fase habilitada: ${res.siguiente_fase || 'PRESENTACION_ANTEPROYECTO'}.`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'Candado Etapa 1',
        message: err?.message || `Verifique la derivación de Mesa de Partes y los ${aplicables.length} PDFs.`,
        variant: 'warning'
      });
    } finally {
      setBusyAction(null);
    }
  };

  const renderStdStatusBadge = () => {
    switch (estadoStdState) {
      case 'VERIFICADO_UI':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verificado por UI {codigoStdRealState ? `• STD: ${codigoStdRealState}` : ''}</span>
          </span>
        );
      case 'DERIVADO_A_UI':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
            STD: {codigoStdRealState} • Derivado a Unidad de Investigación
          </span>
        );
      case 'INGRESADO_STD':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">
            STD: {codigoStdRealState} • En revisión por Mesa de Partes
          </span>
        );
      case 'OBSERVADO_STD':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            Trámite STD Observado — Subsanación requerida
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            Trámite STD: Pendiente de envío a Mesa de Partes Virtual
          </span>
        );
    }
  };

  const renderChecklistRows = () => (
    <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
      {aplicables.map((req, index) => {
        const doc = getDocForTipo(req.tipo);
        const hasRealPdf = Boolean(
          doc?.archivo_url &&
            isRealPdfUrl(doc.archivo_url) &&
            doc.estado_verificacion !== 'PENDIENTE_CARGA' &&
            doc.estado_verificacion !== 'PENDIENTE'
        );
        const estado = doc?.estado_verificacion || 'PENDIENTE_CARGA';
        const isUploading = uploadingTipo === req.tipo;
        const canTesistaReplaceThis =
          modoEfectivo === 'TESISTA' && estado === 'OBSERVADO' && !onOpenMesaPartes;
        const labelTitulo = /^\d+\./.test(req.titulo) ? req.titulo : `${index + 1}. ${req.titulo}`;

        return (
          <div key={req.tipo} className="p-3.5 flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {labelTitulo}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      estado === 'VERIFICADO'
                        ? 'bg-emerald-100 text-emerald-800'
                        : estado === 'PRESENTADO' && hasRealPdf
                        ? 'bg-blue-100 text-blue-800'
                        : estado === 'OBSERVADO'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {estado === 'VERIFICADO'
                      ? 'Verificado'
                      : estado === 'PRESENTADO' && hasRealPdf
                      ? 'Cargado'
                      : estado === 'OBSERVADO'
                      ? 'Observado'
                      : 'Pendiente de carga'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{req.descripcion}</p>
                {hasRealPdf && doc?.nombre_archivo && (
                  <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                    Archivo: {doc.nombre_archivo}
                    {doc.verificado_por ? ` • Revisado por ${doc.verificado_por}` : ''}
                  </p>
                )}
                {estado === 'OBSERVADO' && doc?.observacion && (
                  <p className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded border border-rose-200 dark:border-rose-800 mt-1">
                    Observación: {doc.observacion}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {hasRealPdf && doc?.archivo_url && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setViewerModal({
                          isOpen: true,
                          pdfUrl: doc.archivo_url!,
                          pdfNombre: doc.nombre_archivo || `${req.tipo}_${codigoInstitucional}.pdf`
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Ver PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadRealPdf(
                          doc.archivo_url!,
                          doc.nombre_archivo || `${req.tipo}_${codigoInstitucional}.pdf`
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 inline-flex items-center gap-1"
                      title="Descargar PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                {canTesistaReplaceThis && (
                  <label className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#0b5394] hover:bg-[#083e70] text-white cursor-pointer inline-flex items-center gap-1.5 shadow-2xs">
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{hasRealPdf ? 'Reemplazar PDF' : 'Subir PDF'}</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      disabled={isUploading}
                      onChange={e => {
                        const f = e.target.files?.[0];
                        void handleFileUpload(req.tipo, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}

                {modoEfectivo === 'UNIDAD_INVESTIGACION' && hasRealPdf && doc && (
                  <>
                    {estado !== 'VERIFICADO' && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleVerificarDoc(doc, 'VERIFICADO')}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verificar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => {
                        setObsTargetDocId(obsTargetDocId === doc.id ? null : doc.id);
                        setObsMotivoDoc(doc.observacion || '');
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Observar</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {obsTargetDocId === doc?.id && doc && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={obsMotivoDoc}
                  onChange={e => setObsMotivoDoc(e.target.value)}
                  placeholder="Indique el motivo de observación de este PDF (firma faltante, ilegible, etc.)..."
                  className="flex-1 px-2.5 py-1.5 text-xs rounded border border-rose-300 bg-white dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={() => void handleVerificarDoc(doc, 'OBSERVADO')}
                  className="px-3 py-1.5 rounded bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold"
                >
                  Confirmar Observación
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
      {/* Cabecera Oficial Etapa 1 */}
      <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <FileCheck2 className="w-5 h-5 text-[#0b5394] dark:text-sky-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
              REQUISITOS PARA SOLICITAR DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN
            </h4>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Unidad de Investigación de la {expediente.facultad || 'Facultad de Ingeniería'} • Proyecto{' '}
              <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">{codigoInstitucional}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
            Cargados: {cargadosCount}/{aplicables.length} • Verificados: {verificadosCount}/{aplicables.length}
          </span>
          {renderStdStatusBadge()}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {/* Alerta de Observación de Mesa de Partes */}
        {estadoStdState === 'OBSERVADO_STD' && observacionStdMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-black uppercase">Observación de Mesa de Partes (STD)</p>
              <p className="mt-0.5">{observacionStdMsg}</p>
            </div>
          </div>
        )}

        {/* FLUJO GUIADO EN 2 PASOS PARA EL TESISTA */}
        {modoEfectivo === 'TESISTA' && (
          <>
            {/* PASO 1: FORMATOS */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                  1. Formatos para recabar firmas
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Descargue sus formatos prellenados para firmarlos junto a su Asesor.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyAction === 'F01_PLANTILLA'}
                  onClick={() => void handleDescargarFormato01()}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {busyAction === 'F01_PLANTILLA' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#0b5394]" />
                  )}
                  <span>Formato 01 (PDF)</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction === 'FUT_PLANTILLA'}
                  onClick={() => void handleDescargarFutPlantilla()}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {busyAction === 'FUT_PLANTILLA' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>F.U.T. — Designación de Asesor</span>
                </button>
              </div>
            </div>

            {/* PASO 2: MESA DE PARTES VIRTUAL */}
            <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-bold text-[#0b5394] dark:text-sky-300">
                    2. Presentación en Mesa de Partes Virtual
                  </h5>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Presente su F.U.T. firmado, Formato 01 firmado y Grado de Bachiller o Historial Académico en PDF.
                  </p>
                </div>

                {!codigoStdRealState && !tramiteEtapa1 && (
                  <button
                    type="button"
                    onClick={() => handleIrMesaPartesInterna()}
                    className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs transition-colors"
                  >
                    <span>Ir a Mesa de Partes Virtual</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {(tramiteEtapa1?.estado_std === 'OBSERVADO' || estadoStdState === 'OBSERVADO_STD') && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-rose-900 dark:text-rose-200">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Expediente observado por Mesa de Partes
                    </p>
                    <p className="mt-0.5">
                      {tramiteEtapa1?.motivo_observacion || observacionStdMsg || 'Subsanar los documentos observados.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleIrMesaPartesInterna(tramiteEtapa1?.id)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Subsanar en Mesa de Partes Virtual</span>
                  </button>
                </div>
              )}

              {(codigoStdRealState || tramiteEtapa1) &&
                tramiteEtapa1?.estado_std !== 'OBSERVADO' &&
                estadoStdState !== 'OBSERVADO_STD' && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        Expediente presentado en Mesa de Partes Virtual
                      </span>
                      <p className="text-sm font-black font-mono text-slate-900 dark:text-white">
                        {codigoStdRealState || tramiteEtapa1?.codigo_std}
                      </p>
                    </div>
                    {cargoPdfUrlEfectivo && isRealPdfUrl(cargoPdfUrlEfectivo) && (
                      <button
                        type="button"
                        onClick={() =>
                          setViewerModal({
                            isOpen: true,
                            pdfUrl: cargoPdfUrlEfectivo,
                            pdfNombre: `Cargo_${codigoStdRealState || tramiteEtapa1?.codigo_std || 'STD'}.pdf`
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 text-emerald-800 dark:text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver / Descargar Cargo</span>
                      </button>
                    )}
                  </div>
                )}

              {renderChecklistRows()}
            </div>
          </>
        )}

        {/* VISTA MESA DE PARTES (STD) */}
        {modoEfectivo === 'MESA_PARTES' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300 block">
                  N° de Trámite STD Declarado por el Tesista
                </span>
                <span className="font-mono text-sm font-black text-indigo-950 dark:text-white">
                  {codigoStdRealState || 'Aún no vinculado por el tesista'}
                </span>
              </div>
              <span className="text-[11px] text-slate-600 dark:text-slate-300">
                Verifique el Cargo de Recepción PDF y derive el expediente a la Unidad de Investigación.
              </span>
            </div>

            {renderChecklistRows()}

            {estadoStdState === 'INGRESADO_STD' && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Proveído de Derivación a la Unidad de Investigación
                  </label>
                  <input
                    type="text"
                    value={proveidoMp}
                    onChange={e => setProveidoMp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => setShowObsMpBox(prev => !prev)}
                    className="px-3.5 py-2 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Observar Trámite STD</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null || cargadosCount < aplicables.length}
                    onClick={() => void handleDerivarAUi()}
                    className="px-4 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45"
                  >
                    {busyAction === 'DERIVAR_UI' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    <span>Derivar a Unidad de Investigación</span>
                  </button>
                </div>

                {showObsMpBox && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={motivoObsMp}
                      onChange={e => setMotivoObsMp(e.target.value)}
                      placeholder="Indique el motivo de observación (ej. N° STD no coincide con el cargo PDF)..."
                      className="flex-1 px-3 py-1.5 rounded border border-rose-300 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyAction === 'OBSERVAR_MP'}
                      onClick={() => void handleObservarMp()}
                      className="px-3.5 py-1.5 rounded bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold"
                    >
                      Confirmar Observación
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* VISTA UNIDAD DE INVESTIGACIÓN */}
        {modoEfectivo === 'UNIDAD_INVESTIGACION' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  Trámite STD: <span className="font-mono">{codigoStdRealState || 'Pendiente de Mesa de Partes'}</span>
                </span>
                {estadoStdState !== 'DERIVADO_A_UI' && estadoStdState !== 'VERIFICADO_UI' && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                    Candado activo: Mesa de Partes (STD) debe derivar primero el trámite para habilitar la aprobación de Fase 1.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {cargadosCount === aplicables.length && verificadosCount < aplicables.length && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleVerificarTodosUi()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {busyAction === 'VERIFICAR_TODOS' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>Verificar {aplicables.length} Documentos</span>
                  </button>
                )}

                {estadoStdState === 'DERIVADO_A_UI' && (
                  <button
                    type="button"
                    disabled={busyAction !== null || verificadosCount < aplicables.length}
                    onClick={() => void handleAprobarFase1Ui()}
                    className="px-4 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45"
                    title={
                      verificadosCount < aplicables.length
                        ? `Debe abrir y verificar los ${aplicables.length} PDFs obligatorios antes de aprobar Fase 1`
                        : 'Aprobar requisitos de Etapa 1'
                    }
                  >
                    {busyAction === 'APROBAR_FASE1' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Aprobar Requisitos (Fase 1)</span>
                  </button>
                )}
              </div>
            </div>

            {renderChecklistRows()}
          </div>
        )}

        {/* VISTA SOLO LECTURA */}
        {modoEfectivo === 'LECTURA' && renderChecklistRows()}
      </div>

      {/* Visor PDF embebido sin abandonar el portal */}
      <DocumentViewerModal
        isOpen={viewerModal.isOpen}
        onClose={() => setViewerModal({ isOpen: false, pdfUrl: '', pdfNombre: '' })}
        tipo="FORMATO_A1"
        data={expediente}
        pdfUrl={viewerModal.pdfUrl}
        pdfNombre={viewerModal.pdfNombre}
      />
    </div>
  );
};
