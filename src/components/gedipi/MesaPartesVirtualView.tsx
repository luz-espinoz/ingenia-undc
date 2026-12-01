import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Download,
  Eye,
  Loader2,
  Building2,
  Clock,
  RefreshCw,
  FileEdit
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  TipoTramiteMesaPartes,
  TramiteMesaPartesItem,
  Usuario
} from '../../types';
import { dbService, matchesRol } from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { downloadRealPdf, isRealPdfUrl } from '../../utils/pdfViewer';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { FutEditorModal } from '../common/FutEditorModal';
import { emitAppToast } from '../common/ToastContainer';

export interface MesaPartesVirtualViewProps {
  currentUser: Usuario;
  initialExpedienteId?: string;
  initialTipoTramite?: TipoTramiteMesaPartes;
  initialTramiteId?: string;
  onSuccessSubmit?: (res: { expedienteId: string; codigoStd: string; cargoPdfUrl: string }) => void;
  onBackToProyecto?: (expedienteId?: string) => void;
}

interface PdfSlotState {
  tipo_documento: string;
  titulo: string;
  obligatorio: boolean;
  nombre_archivo?: string;
  contentBase64?: string;
  archivo_url?: string;
  tamano_bytes?: number;
  precargado?: boolean;
}

interface ReciboConfirmacion {
  codigo_std: string;
  cargo_pdf_url: string;
  cargo_filename: string;
  expediente_id: string;
  codigo_proyecto: string;
  tipo_tramite: TipoTramiteMesaPartes;
  asunto: string;
  fecha: string;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024;

function getNombreTramiteCorto(tipo: TipoTramiteMesaPartes): string {
  if (tipo === 'FUT_DESIGNACION_ASESOR') return 'Solicitud de Designación de Asesor';
  if (tipo === 'FUT_DESIGNACION_JURADO') return 'Solicitud de Designación de Jurado';
  return 'Solicitud de Fecha de Sustentación';
}

function inferDefaultTipoTramite(exp?: ExpedienteTitulacion): TipoTramiteMesaPartes {
  if (!exp) return 'FUT_DESIGNACION_ASESOR';
  if ((exp.etapa_actual || 1) >= 5) return 'FUT_FECHA_SUSTENTACION';
  if ((exp.etapa_actual || 1) >= 2 && exp.resolucion_asesor_nro) return 'FUT_DESIGNACION_JURADO';
  return 'FUT_DESIGNACION_ASESOR';
}

function buildOfficialAsunto(tipo: TipoTramiteMesaPartes, exp?: ExpedienteTitulacion, tesistaNombre?: string): string {
  const nombre = (exp?.tesista_nombre || tesistaNombre || 'TESISTA UNDC').trim();
  const cod = exp?.codigo_proyecto_institucional || exp?.id || '';
  if (tipo === 'FUT_DESIGNACION_ASESOR') {
    return `SOLICITO DESIGNACIÓN DE ASESOR Y COASESOR DE PROYECTO DE INVESTIGACIÓN - ${nombre}`;
  }
  if (tipo === 'FUT_DESIGNACION_JURADO') {
    return `SOLICITO DESIGNACIÓN DE JURADO EVALUADOR DE PROYECTO DE TESIS (${cod}) - ${nombre}`;
  }
  return `SOLICITO DESIGNACIÓN DE FECHA Y HORA DE SUSTENTACIÓN DE TESIS (${cod}) - ${nombre}`;
}

function getRequisitosPorTramite(
  tipo: TipoTramiteMesaPartes,
  esAsesorExterno?: boolean,
  requiereBachillerSunedu: boolean = true
): PdfSlotState[] {
  if (tipo === 'FUT_DESIGNACION_ASESOR') {
    const base: PdfSlotState[] = [
      {
        tipo_documento: 'FUT_DESIGNACION_ASESOR',
        titulo: '1. F.U.T.',
        obligatorio: true
      },
      {
        tipo_documento: 'FORMATO_01_FIRMADO',
        titulo: '2. Formato 01 firmado por Asesor y Tesista',
        obligatorio: true
      },
      {
        tipo_documento: 'BACHILLER_O_HISTORIAL',
        titulo: '3. Bachiller o Historial Académico',
        obligatorio: true
      }
    ];
    if (esAsesorExterno) {
      base.push({
        tipo_documento: 'DJ_ASESOR_EXTERNO',
        titulo: '4. Declaración Jurada de Asesor Externo',
        obligatorio: true
      });
    }
    return base;
  }
  if (tipo === 'FUT_DESIGNACION_JURADO') {
    return [
      {
        tipo_documento: 'FUT_DESIGNACION_JURADO',
        titulo: '1. F.U.T. (Designación de Jurado Evaluador)',
        obligatorio: true
      },
      {
        tipo_documento: 'COPIA_DNI',
        titulo: '2. Copia de DNI (opcional si ya está incluido en el F.U.T.)',
        obligatorio: false
      }
    ];
  }
  const sustSlots: PdfSlotState[] = [
    {
      tipo_documento: 'FUT_FECHA_SUSTENTACION',
      titulo: '1. F.U.T. firmado (Solicitud de Fecha y Hora de Sustentación)',
      obligatorio: true
    },
    {
      tipo_documento: 'VOUCHER_TUPA_401',
      titulo: '2. Comprobante / Voucher de Pago TUPA N° 401 (S/. 450.00)',
      obligatorio: true
    },
    {
      tipo_documento: 'CONSTANCIA_SIMILITUD',
      titulo: '3. Constancia de Similitud / Antiplagio (F-M02.02-VRI-029)',
      obligatorio: true
    }
  ];
  if (requiereBachillerSunedu) {
    sustSlots.push({
      tipo_documento: 'CONSTANCIA_BACHILLER_SUNEDU',
      titulo: '4. Constancia de Grado de Bachiller en SUNEDU (Art. 28.d)',
      obligatorio: true
    });
  }
  return sustSlots;
}

function readPdfAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo PDF seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo el archivo PDF.'));
    reader.readAsDataURL(file);
  });
}

function formatEstadoStdLabel(estado: string): { label: string; badgeClass: string } {
  switch (estado) {
    case 'DERIVADO_A_UI':
      return { label: 'Derivado a UI', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' };
    case 'OBSERVADO':
      return { label: 'Observado', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' };
    case 'SUBSANADO':
      return { label: 'Subsanado', badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800' };
    case 'EN_REVISION_STD':
      return { label: 'En revisión', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' };
    default:
      return { label: 'Presentado', badgeClass: 'bg-blue-50 text-[#0b5394] border-blue-200 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-800' };
  }
}

export const MesaPartesVirtualView: React.FC<MesaPartesVirtualViewProps> = ({
  currentUser,
  initialExpedienteId,
  initialTipoTramite,
  initialTramiteId,
  onSuccessSubmit,
  onBackToProyecto
}) => {
  const [paso, setPaso] = useState<1 | 2>(initialExpedienteId ? 2 : 1);
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>([]);
  const [misTramites, setMisTramites] = useState<TramiteMesaPartesItem[]>([]);
  const [loadingBandeja, setLoadingBandeja] = useState(false);

  // Paso 1: Remitente
  const [tipoPersona, setTipoPersona] = useState<'PERSONA_NATURAL' | 'PERSONA_JURIDICA'>('PERSONA_NATURAL');
  const [dniRemitente, setDniRemitente] = useState<string>(currentUser.dni || '');
  const [remitenteNombre, setRemitenteNombre] = useState<string>(currentUser.nombre || '');
  const [remitenteEmail, setRemitenteEmail] = useState<string>(currentUser.email || '');
  const [remitenteCelular, setRemitenteCelular] = useState<string>(currentUser.celular || '');

  // Paso 2: Documentos del trámite
  const [expedienteId, setExpedienteId] = useState<string>(initialExpedienteId || '');
  const [tipoTramite, setTipoTramite] = useState<TipoTramiteMesaPartes>(
    initialTipoTramite || 'FUT_DESIGNACION_ASESOR'
  );
  const [pdfSlots, setPdfSlots] = useState<PdfSlotState[]>(() =>
    getRequisitosPorTramite(initialTipoTramite || 'FUT_DESIGNACION_ASESOR')
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recibo, setRecibo] = useState<ReciboConfirmacion | null>(null);

  // Modo Subsanar para trámite OBSERVADO
  const [tramiteSubsanando, setTramiteSubsanando] = useState<TramiteMesaPartesItem | null>(null);
  const [subsanarSlots, setSubsanarSlots] = useState<PdfSlotState[]>([]);
  const [submittingSubsanar, setSubmittingSubsanar] = useState(false);

  // Visor PDF embebido
  const [futEditorOpen, setFutEditorOpen] = useState(false);
  const [viewerModal, setViewerModal] = useState<{
    isOpen: boolean;
    pdfUrl: string;
    pdfNombre: string;
  }>({ isOpen: false, pdfUrl: '', pdfNombre: '' });

  const expedientesRef = React.useRef<ExpedienteTitulacion[]>(expedientes);
  expedientesRef.current = expedientes;
  const expedienteIdRef = React.useRef<string>(expedienteId);
  expedienteIdRef.current = expedienteId;

  const openSubsanarMode = useCallback((tramite: TramiteMesaPartesItem, expList?: ExpedienteTitulacion[]) => {
    setTramiteSubsanando(tramite);
    setRecibo(null);
    setErrorMsg(null);
    const sourceExps = expList || expedientesRef.current;
    const expMatch = sourceExps.find(e => e.id === tramite.expediente_id);
    const reqs = getRequisitosPorTramite(
      tramite.tipo_tramite,
      expMatch?.es_asesor_externo,
      !String(expMatch?.modalidad_titulacion || '').toLowerCase().includes('bachiller')
    );
    const existingArchivos = Array.isArray(tramite.archivos_json) ? tramite.archivos_json : [];
    setSubsanarSlots(
      reqs.map(r => {
        const prev = existingArchivos.find(a => a.tipo_documento === r.tipo_documento);
        return {
          ...r,
          obligatorio: false,
          nombre_archivo: prev?.nombre_archivo,
          archivo_url: prev?.archivo_url
        };
      })
    );
  }, []);

  const loadData = useCallback(async () => {
    setLoadingBandeja(true);
    try {
      const allExps = dbService.getExpedientes();
      const propios = matchesRol('Tesista', currentUser.rol)
        ? allExps.filter(
            e =>
              e.tesista_id === currentUser.id ||
              e.tesista_nombre.toLowerCase() === (currentUser.nombre || '').toLowerCase()
          )
        : allExps;
      const listToUse = propios.length > 0 ? propios : allExps;
      setExpedientes(listToUse);

      if (!expedienteIdRef.current && listToUse.length > 0) {
        const firstExp = initialExpedienteId
          ? listToUse.find(x => x.id === initialExpedienteId) || listToUse[0]
          : listToUse[0];
        setExpedienteId(firstExp.id);
        if (!initialTipoTramite) {
          setTipoTramite(inferDefaultTipoTramite(firstExp));
        }
      }

      try {
        const res = await proyectosApi.fetchMesaPartesBandeja();
        if (res?.ok && Array.isArray(res.tramites)) {
          setMisTramites(res.tramites);
          if (initialTramiteId) {
            const target = res.tramites.find(t => t.id === initialTramiteId && t.estado_std === 'OBSERVADO');
            if (target) openSubsanarMode(target, listToUse);
          }
          return;
        }
      } catch {
        // Fallback local
      }
      setMisTramites(dbService.getTramitesMesaPartes());
    } finally {
      setLoadingBandeja(false);
    }
  }, [currentUser.id, currentUser.nombre, currentUser.rol, initialExpedienteId, initialTipoTramite, initialTramiteId, openSubsanarMode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialExpedienteId) {
      setExpedienteId(initialExpedienteId);
      setPaso(2);
    }
  }, [initialExpedienteId]);

  useEffect(() => {
    if (initialTipoTramite) {
      setTipoTramite(initialTipoTramite);
    }
  }, [initialTipoTramite]);

  const selectedExp = useMemo(
    () => expedientes.find(e => e.id === expedienteId || e.codigo_proyecto_institucional === expedienteId),
    [expedientes, expedienteId]
  );

  const asuntoOficial = useMemo(
    () => buildOfficialAsunto(tipoTramite, selectedExp, remitenteNombre),
    [tipoTramite, selectedExp, remitenteNombre]
  );

  useEffect(() => {
    setPdfSlots(prev => {
      const nuevos = getRequisitosPorTramite(
        tipoTramite,
        selectedExp?.es_asesor_externo,
        !String(selectedExp?.modalidad_titulacion || '').toLowerCase().includes('bachiller')
      );
      const docsExp = selectedExp ? dbService.getDocumentosPorExpediente(selectedExp.id) : [];
      const codigoCorto = selectedExp?.codigo_proyecto_institucional || selectedExp?.codigo_std || 'UNDC';

      const resolverPrecargado = (
        tipoDoc: string
      ): { archivo_url: string; nombre_archivo: string } | null => {
        if (!selectedExp) return null;
        if (tipoDoc === 'CONSTANCIA_SIMILITUD' && selectedExp.constancia_similitud_anexo2_emitida) {
          return {
            archivo_url: `/api/plantillas/constancia-similitud-anexo2?expedienteId=${encodeURIComponent(selectedExp.id)}&inline=1`,
            nombre_archivo: `Constancia_Similitud_F-M02.02-VRI-029_${codigoCorto}.pdf`
          };
        }
        if (tipoDoc === 'ANTEPROYECTO_PDF') {
          const url = selectedExp.proyecto_subsanado_url || selectedExp.proyecto_url;
          if (url && isRealPdfUrl(url)) {
            return {
              archivo_url: url,
              nombre_archivo: selectedExp.proyecto_nombre || `Anteproyecto_${codigoCorto}.pdf`
            };
          }
        }
        if (tipoDoc === 'RESOLUCION_ASESOR') {
          const savedUrl = selectedExp.resolucion_asesor_data?.archivo_pdf_url;
          if (savedUrl && isRealPdfUrl(savedUrl)) {
            return {
              archivo_url: savedUrl,
              nombre_archivo:
                selectedExp.resolucion_asesor_data?.archivo_pdf_nombre ||
                `RD_Asesor_${codigoCorto}.pdf`
            };
          }
          if (selectedExp.resolucion_asesor_nro) {
            return {
              archivo_url: `/api/plantillas/resolucion-decanato-preview?expedienteId=${encodeURIComponent(selectedExp.id)}&stepId=paso-d1&numero=${encodeURIComponent(selectedExp.resolucion_asesor_nro)}`,
              nombre_archivo: `RD_Asesor_${selectedExp.resolucion_asesor_nro.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`
            };
          }
        }
        if (tipoDoc === 'COPIA_DNI') {
          const dniDoc = docsExp.find(
            d =>
              (d.tipo_documento === 'COPIA_DNI' || (d.tipo_documento as string) === 'DNI') &&
              d.archivo_url &&
              isRealPdfUrl(d.archivo_url)
          );
          if (dniDoc?.archivo_url) {
            return {
              archivo_url: dniDoc.archivo_url,
              nombre_archivo: dniDoc.nombre_archivo || `DNI_${codigoCorto}.pdf`
            };
          }
        }
        return null;
      };

      return nuevos.map(n => {
        const existing = prev.find(p => p.tipo_documento === n.tipo_documento);
        if (existing?.contentBase64) {
          return {
            ...n,
            nombre_archivo: existing.nombre_archivo,
            contentBase64: existing.contentBase64,
            archivo_url: existing.archivo_url,
            tamano_bytes: existing.tamano_bytes,
            precargado: false
          };
        }
        const autoDoc = resolverPrecargado(n.tipo_documento);
        if (autoDoc) {
          return {
            ...n,
            nombre_archivo: autoDoc.nombre_archivo,
            archivo_url: autoDoc.archivo_url,
            precargado: true
          };
        }
        return existing?.archivo_url && !existing.precargado
          ? {
              ...n,
              nombre_archivo: existing.nombre_archivo,
              archivo_url: existing.archivo_url,
              tamano_bytes: existing.tamano_bytes,
              precargado: false
            }
          : n;
      });
    });
  }, [tipoTramite, selectedExp]);

  // Opciones combinadas para un único selector limpio: IS-2026-XXXX — Solicitud de Designación de Asesor
  const selectorOpciones = useMemo(() => {
    const out: Array<{ key: string; expId: string; tipo: TipoTramiteMesaPartes; label: string }> = [];
    for (const exp of expedientes) {
      const cod = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
      out.push({
        key: `${exp.id}::FUT_DESIGNACION_ASESOR`,
        expId: exp.id,
        tipo: 'FUT_DESIGNACION_ASESOR',
        label: `${cod} — Solicitud de Designación de Asesor`
      });
      if ((exp.etapa_actual || 1) >= 2 || exp.resolucion_asesor_nro || initialTipoTramite === 'FUT_DESIGNACION_JURADO') {
        out.push({
          key: `${exp.id}::FUT_DESIGNACION_JURADO`,
          expId: exp.id,
          tipo: 'FUT_DESIGNACION_JURADO',
          label: `${cod} — Solicitud de Designación de Jurado`
        });
      }
      if ((exp.etapa_actual || 1) >= 5 || initialTipoTramite === 'FUT_FECHA_SUSTENTACION') {
        out.push({
          key: `${exp.id}::FUT_FECHA_SUSTENTACION`,
          expId: exp.id,
          tipo: 'FUT_FECHA_SUSTENTACION',
          label: `${cod} — Solicitud de Fecha de Sustentación`
        });
      }
    }
    return out;
  }, [expedientes, initialTipoTramite]);

  const currentSelectorKey = `${expedienteId}::${tipoTramite}`;

  const tramitesObservados = useMemo(
    () => misTramites.filter(t => t.estado_std === 'OBSERVADO'),
    [misTramites]
  );

  const handleFileChange = async (tipoDoc: string, file: File | null, isSubsanar = false) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      emitAppToast({
        title: 'Formato no válido',
        message: 'Seleccione únicamente archivos en formato PDF (.pdf).',
        variant: 'warning'
      });
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      emitAppToast({
        title: 'Archivo demasiado grande',
        message: 'El documento PDF no debe superar los 15 MB.',
        variant: 'warning'
      });
      return;
    }
    try {
      const b64 = await readPdfAsBase64(file);
      const setter = isSubsanar ? setSubsanarSlots : setPdfSlots;
      setter(prev =>
        prev.map(slot =>
          slot.tipo_documento === tipoDoc
            ? {
                ...slot,
                nombre_archivo: file.name,
                contentBase64: b64,
                tamano_bytes: file.size,
                precargado: false
              }
            : slot
        )
      );
      setErrorMsg(null);
    } catch (err: any) {
      emitAppToast({
        title: 'Error de lectura',
        message: err?.message || 'No se pudo procesar el archivo PDF.',
        variant: 'warning'
      });
    }
  };

  const handleContinuarPaso2 = () => {
    if (!dniRemitente.trim() || dniRemitente.trim().length < 8) {
      setErrorMsg('Ingrese un número de DNI válido (8 dígitos).');
      return;
    }
    if (!remitenteNombre.trim()) {
      setErrorMsg('Ingrese sus apellidos y nombres completos.');
      return;
    }
    setErrorMsg(null);
    setPaso(2);
  };

  const handleSubmitMesaPartes = async () => {
    setErrorMsg(null);
    if (!selectedExp) {
      setErrorMsg('Seleccione su proyecto de investigación.');
      return;
    }
    const faltantes = pdfSlots.filter(s => s.obligatorio && !s.contentBase64 && !s.archivo_url);
    if (faltantes.length > 0) {
      setErrorMsg('Adjunte todos los documentos en formato PDF antes de enviar el expediente.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await proyectosApi.ingresarMesaPartes({
        expediente_id: selectedExp.id,
        tipo_tramite: tipoTramite,
        tipo_persona: tipoPersona,
        dni_remitente: dniRemitente.trim(),
        remitente_nombre: remitenteNombre.trim(),
        asunto: asuntoOficial,
        archivos: pdfSlots
          .filter(s => Boolean(s.contentBase64 || s.archivo_url))
          .map(s => ({
            tipo_documento: s.tipo_documento,
            nombre_archivo: s.nombre_archivo || `${s.tipo_documento}.pdf`,
            contentBase64: s.contentBase64,
            archivo_url: s.archivo_url
          }))
      });

      setRecibo({
        codigo_std: res.codigo_std,
        cargo_pdf_url: res.cargo_pdf_url,
        cargo_filename: res.cargo_filename || `Cargo_${res.codigo_std}.pdf`,
        expediente_id: selectedExp.id,
        codigo_proyecto: selectedExp.codigo_proyecto_institucional || selectedExp.id,
        tipo_tramite: tipoTramite,
        asunto: asuntoOficial,
        fecha: res.tramite?.fecha_ingreso || new Date().toISOString()
      });

      emitAppToast({
        title: `Expediente enviado (${res.codigo_std})`,
        message: 'Su solicitud fue registrada en Mesa de Partes Virtual.',
        variant: 'success'
      });

      await loadData();
      onSuccessSubmit?.({
        expedienteId: selectedExp.id,
        codigoStd: res.codigo_std,
        cargoPdfUrl: res.cargo_pdf_url
      });
    } catch (err: any) {
      const msg = err?.message || 'No se pudo enviar el expediente.';
      setErrorMsg(msg);
      emitAppToast({ title: 'No se pudo enviar', message: msg, variant: 'warning' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSubsanar = async () => {
    if (!tramiteSubsanando) return;
    const obsSet = new Set((tramiteSubsanando.tipos_observados || []).map(x => String(x).toUpperCase()));
    const tieneObsEspecifica = obsSet.size > 0;
    const obsSlots = tieneObsEspecifica
      ? subsanarSlots.filter(s => obsSet.has(String(s.tipo_documento || '').toUpperCase()))
      : subsanarSlots;

    if (tieneObsEspecifica) {
      const faltanObs = obsSlots.filter(s => !s.contentBase64);
      if (faltanObs.length > 0) {
        setErrorMsg(`Adjunte el PDF corregido de: ${faltanObs.map(f => f.titulo).join(', ')}.`);
        return;
      }
    } else if (subsanarSlots.filter(s => Boolean(s.contentBase64)).length === 0) {
      setErrorMsg('Adjunte al menos un documento PDF corregido.');
      return;
    }

    setSubmittingSubsanar(true);
    setErrorMsg(null);
    try {
      const res = await proyectosApi.subsanarMesaPartes(tramiteSubsanando.id, {
        archivos: subsanarSlots
          .filter(s => Boolean(s.contentBase64 || s.archivo_url))
          .map(s => ({
            tipo_documento: s.tipo_documento,
            nombre_archivo: s.nombre_archivo || `${s.tipo_documento}.pdf`,
            contentBase64: s.contentBase64,
            archivo_url: s.archivo_url
          }))
      });
      emitAppToast({
        title: `Subsanación enviada (${res.codigo_std})`,
        message: 'Sus documentos corregidos fueron remitidos a Mesa de Partes.',
        variant: 'success'
      });
      setTramiteSubsanando(null);
      await loadData();
    } catch (err: any) {
      const msg = err?.message || 'No se pudo enviar la subsanación.';
      setErrorMsg(msg);
      emitAppToast({ title: 'Error al subsanar', message: msg, variant: 'warning' });
    } finally {
      setSubmittingSubsanar(false);
    }
  };

  const abrirPdf = (url: string | null | undefined, nombre: string) => {
    if (!url || !isRealPdfUrl(url)) {
      emitAppToast({
        title: 'Archivo no disponible',
        message: 'El documento PDF aún no está disponible para visualización.',
        variant: 'warning'
      });
      return;
    }
    setViewerModal({
      isOpen: true,
      pdfUrl: url,
      pdfNombre: nombre
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabecera Limpia */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/15 shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                Mesa de Partes Virtual
              </h2>
              <p className="text-xs text-blue-100">
                Recepción de solicitudes y requisitos académicos en formato PDF
              </p>
            </div>
          </div>

          {onBackToProyecto && (
            <button
              type="button"
              onClick={() => onBackToProyecto(selectedExp?.id)}
              className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Mis Proyectos</span>
            </button>
          )}
        </div>

        {/* Barra limpia de 2 pasos */}
        {!recibo && !tramiteSubsanando && (
          <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => setPaso(1)}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-colors ${
                paso === 1
                  ? 'bg-[#0b5394] text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              1. Remitente
            </button>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <button
              type="button"
              onClick={handleContinuarPaso2}
              className={`px-3.5 py-1.5 rounded-full font-bold transition-colors ${
                paso === 2
                  ? 'bg-[#0b5394] text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
              }`}
            >
              2. Documentos del trámite
            </button>
          </div>
        )}
      </div>

      {/* Alerta de Trámites Observados (Turno del Tesista) */}
      {tramitesObservados.length > 0 && !tramiteSubsanando && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Trámite observado por Mesa de Partes
              </h3>
              <p className="text-xs text-rose-700 dark:text-rose-300">
                Reemplace los documentos indicados para continuar con su mismo número de expediente.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {tramitesObservados.map(t => (
              <div
                key={t.id}
                className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-rose-700 dark:text-rose-300">{t.codigo_std}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {t.codigo_proyecto || t.expediente_id}
                    </span>
                  </div>
                  <p className="text-rose-700 dark:text-rose-300 mt-1">
                    {t.motivo_observacion || 'Revisar documentos adjuntos.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openSubsanarMode(t)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 transition-colors"
                >
                  Subsanar documentos
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FLUJO DE SUBSANACIÓN */}
      {tramiteSubsanando && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-xs">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                Subsanación de expediente
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5 font-mono">
                {tramiteSubsanando.codigo_std}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setTramiteSubsanando(null);
                setErrorMsg(null);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
            <strong>Motivo:</strong> {tramiteSubsanando.motivo_observacion || 'Adjunte el documento corregido en PDF.'}
          </div>

          {/* Accesos rápidos para corregir F.U.T. o Formato 01 solo si fueron observados */}
          {(() => {
            const obsSetBar = new Set(
              (tramiteSubsanando.tipos_observados || []).map(x => String(x).toUpperCase())
            );
            const tieneObsEspBar = obsSetBar.size > 0;
            const futFueObservado = !tieneObsEspBar || Array.from(obsSetBar).some(k => k.includes('FUT'));
            const f01FueObservado = !tieneObsEspBar || obsSetBar.has('FORMATO_01_FIRMADO');
            const esTramiteConFut =
              tramiteSubsanando.tipo_tramite === 'FUT_DESIGNACION_ASESOR' ||
              tramiteSubsanando.tipo_tramite === 'FUT_DESIGNACION_JURADO' ||
              tramiteSubsanando.tipo_tramite === 'FUT_FECHA_SUSTENTACION';
            if (!esTramiteConFut || (!futFueObservado && !(tramiteSubsanando.tipo_tramite === 'FUT_DESIGNACION_ASESOR' && f01FueObservado))) {
              return null;
            }
            return (
              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div>
                  <p className="font-bold text-[#0b5394] dark:text-sky-300">
                    ¿Necesitas corregir alguno de tus formatos antes de subirlo?
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Prepara y descarga tu formato oficial aquí antes de adjuntar el PDF corregido.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {futFueObservado && (
                    <button
                      type="button"
                      onClick={() => setFutEditorOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Preparar y Descargar F.U.T.</span>
                    </button>
                  )}
                  {tramiteSubsanando.tipo_tramite === 'FUT_DESIGNACION_ASESOR' && f01FueObservado && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadRealPdf(
                          `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(tramiteSubsanando.expediente_id)}`,
                          `Formato_N01_${tramiteSubsanando.codigo_proyecto || tramiteSubsanando.codigo_std}.pdf`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Formato 01 (PDF)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {(() => {
            const obsSetList = new Set(
              (tramiteSubsanando.tipos_observados || []).map(x => String(x).toUpperCase())
            );
            const tieneObsEsp = obsSetList.size > 0;
            return (
              <div className="space-y-2.5">
                {subsanarSlots.map(slot => {
                  const esObservado = !tieneObsEsp || obsSetList.has(String(slot.tipo_documento || '').toUpperCase());
                  return (
                    <div
                      key={slot.tipo_documento}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        esObservado
                          ? tieneObsEsp
                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                          : 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/15'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{slot.titulo}</p>
                          {tieneObsEsp && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                esObservado
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                              }`}
                            >
                              {esObservado ? 'Observado' : 'Conforme'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {slot.contentBase64
                            ? `Nuevo archivo seleccionado: ${slot.nombre_archivo}`
                            : slot.nombre_archivo
                            ? `Archivo actual: ${slot.nombre_archivo}`
                            : 'Sin archivo'}
                        </p>
                      </div>
                      {esObservado ? (
                        <label className="cursor-pointer px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
                          <Upload className="w-3.5 h-3.5 text-[#0b5394]" />
                          <span>{slot.contentBase64 ? 'Cambiar PDF' : 'Adjuntar PDF corregido'}</span>
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={e => {
                              const f = e.target.files?.[0] || null;
                              void handleFileChange(slot.tipo_documento, f, true);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Se conserva sin cambios</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={submittingSubsanar}
              onClick={() => void handleSubmitSubsanar()}
              className="px-5 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              {submittingSubsanar && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Enviar subsanación</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* CONFIRMACIÓN TRAS ENVÍO */}
      {recibo && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-xs text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Expediente recibido
            </span>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {recibo.codigo_std}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyecto {recibo.codigo_proyecto} · Turno actual: Mesa de Partes (STD)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => abrirPdf(recibo.cargo_pdf_url, recibo.cargo_filename)}
              className="px-5 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Ver / Descargar Cargo (PDF)</span>
            </button>
            {onBackToProyecto && (
              <button
                type="button"
                onClick={() => onBackToProyecto(recibo.expediente_id)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Ver en Mis Proyectos
              </button>
            )}
          </div>
        </div>
      )}

      {/* FORMULARIO EN 2 PASOS */}
      {!recibo && !tramiteSubsanando && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
          {paso === 1 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Datos del remitente
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Confirme sus datos personales para el cargo de recepción.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tipo de persona
                  </label>
                  <select
                    value={tipoPersona}
                    onChange={e => setTipoPersona(e.target.value as 'PERSONA_NATURAL' | 'PERSONA_JURIDICA')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="PERSONA_NATURAL">Persona Natural</option>
                    <option value="PERSONA_JURIDICA">Persona Jurídica</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    DNI / Documento de identidad *
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={dniRemitente}
                    onChange={e => setDniRemitente(e.target.value)}
                    placeholder="71234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Apellidos y nombres *
                  </label>
                  <input
                    type="text"
                    value={remitenteNombre}
                    onChange={e => setRemitenteNombre(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={remitenteEmail}
                      onChange={e => setRemitenteEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Celular
                    </label>
                    <input
                      type="text"
                      value={remitenteCelular}
                      onChange={e => setRemitenteCelular(e.target.value)}
                      placeholder="999888777"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleContinuarPaso2}
                  className="px-5 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Continuar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {paso === 2 && (
            <div className="space-y-5 text-xs">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  2. Documentos del trámite
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Remitente: {remitenteNombre} (DNI {dniRemitente || '—'})
                </p>
              </div>

              {/* Selector único del proyecto y trámite */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Proyecto y trámite
                </label>
                <select
                  value={currentSelectorKey}
                  onChange={e => {
                    const [selExpId, selTipo] = e.target.value.split('::');
                    if (selExpId) setExpedienteId(selExpId);
                    if (selTipo) setTipoTramite(selTipo as TipoTramiteMesaPartes);
                    setErrorMsg(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  {selectorOpciones.length === 0 && (
                    <option value="">No registra proyectos disponibles</option>
                  )}
                  {selectorOpciones.map(opt => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Asunto en solo lectura */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Asunto del trámite
                </label>
                <input
                  type="text"
                  readOnly
                  value={asuntoOficial}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 font-medium cursor-default focus:outline-none"
                />
              </div>

              {/* Descarga directa del FUT oficial prellenado */}
              {(tipoTramite === 'FUT_DESIGNACION_JURADO' ||
                tipoTramite === 'FUT_DESIGNACION_ASESOR' ||
                tipoTramite === 'FUT_FECHA_SUSTENTACION') && (
                <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#0b5394] dark:text-sky-300">
                      {tipoTramite === 'FUT_FECHA_SUSTENTACION'
                        ? 'Plantilla oficial: F.U.T. de Solicitud de Fecha y Hora de Sustentación'
                        : tipoTramite === 'FUT_DESIGNACION_JURADO'
                        ? 'Plantilla oficial: F.U.T. de Solicitud de Jurado Evaluador'
                        : 'Plantilla oficial: F.U.T. de Designación de Asesor'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Edita los datos de tu F.U.T. si lo necesitas, descárgalo en PDF, fírmalo y adjúntalo abajo.
                    </p>
                  </div>
                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setFutEditorOpen(true)}
                      className="px-3.5 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Preparar y Descargar F.U.T.</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Filas limpias de Adjuntar PDF */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Requisitos en PDF
                  </span>
                  <span className="text-[11px] text-slate-400">Máx. 15 MB por archivo</span>
                </div>

                {pdfSlots.map(slot => {
                  const uploaded = Boolean(slot.contentBase64 || slot.archivo_url);
                  const esPrecargado = Boolean(slot.precargado && !slot.contentBase64 && slot.archivo_url);
                  return (
                    <div
                      key={slot.tipo_documento}
                      className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        uploaded
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {uploaded ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{slot.titulo}</p>
                            {esPrecargado && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                                Precargado de tu expediente
                              </span>
                            )}
                          </div>
                          {uploaded && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                              {slot.nombre_archivo}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {esPrecargado && slot.archivo_url && (
                          <button
                            type="button"
                            onClick={() => abrirPdf(slot.archivo_url, slot.nombre_archivo || `${slot.tipo_documento}.pdf`)}
                            className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver PDF</span>
                          </button>
                        )}
                        <label
                          className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                            uploaded
                              ? 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                              : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[#0b5394] dark:text-sky-300 hover:bg-blue-50/60'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{esPrecargado ? 'Reemplazar' : uploaded ? 'Cambiar PDF' : 'Adjuntar PDF'}</span>
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={e => {
                              const f = e.target.files?.[0] || null;
                              void handleFileChange(slot.tipo_documento, f, false);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              {/* Botón único de envío */}
              <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={submitting || !selectedExp}
                  onClick={() => void handleSubmitMesaPartes()}
                  className="px-6 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Enviar expediente</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MIS ENVÍOS EN MESA DE PARTES */}
      {misTramites.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Solicitudes enviadas ({misTramites.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Actualizar"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBandeja ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-3 font-semibold">N° STD</th>
                  <th className="py-2 px-3 font-semibold">Trámite / Proyecto</th>
                  <th className="py-2 px-3 font-semibold">Estado</th>
                  <th className="py-2 px-3 font-semibold text-right">Cargo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {misTramites.map(t => {
                  const st = formatEstadoStdLabel(t.estado_std);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#0b5394] dark:text-sky-300">
                        {t.codigo_std}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200">
                        <span className="font-semibold">{t.codigo_proyecto || t.expediente_id}</span>
                        <span className="text-slate-400"> · </span>
                        <span>{getNombreTramiteCorto(t.tipo_tramite)}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.badgeClass}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {t.cargo_pdf_url ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirPdf(t.cargo_pdf_url, `Cargo_${t.codigo_std}.pdf`)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                              <span>Cargo</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void downloadRealPdf(t.cargo_pdf_url || '', `Cargo_${t.codigo_std}.pdf`)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-600 dark:text-slate-300"
                              title="Descargar Cargo PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewerModal.isOpen && (
        <DocumentViewerModal
          isOpen={viewerModal.isOpen}
          onClose={() => setViewerModal({ isOpen: false, pdfUrl: '', pdfNombre: '' })}
          tipo="FUT"
          data={{
            titulo: viewerModal.pdfNombre,
            codigo: recibo?.codigo_std || 'STD'
          }}
          pdfUrl={viewerModal.pdfUrl}
          pdfNombre={viewerModal.pdfNombre}
        />
      )}

      <FutEditorModal
        isOpen={futEditorOpen}
        expedienteId={tramiteSubsanando?.expediente_id || expedienteId}
        codigoProyecto={
          tramiteSubsanando?.codigo_proyecto ||
          selectedExp?.codigo_proyecto_institucional ||
          selectedExp?.codigo_std ||
          ''
        }
        tipoFut={
          (tramiteSubsanando?.tipo_tramite || tipoTramite) === 'FUT_FECHA_SUSTENTACION'
            ? 'SUSTENTACION'
            : (tramiteSubsanando?.tipo_tramite || tipoTramite) === 'FUT_DESIGNACION_JURADO'
            ? 'JURADO'
            : 'ASESOR'
        }
        onClose={() => setFutEditorOpen(false)}
      />
    </div>
  );
};
