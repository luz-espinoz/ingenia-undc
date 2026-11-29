import React, { useEffect, useMemo, useState } from 'react';
import {
  FileBadge,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Download,
  Eye,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  ResolucionDecanalData,
  TipoDocumentoOficial,
  Usuario
} from '../../types';
import {
  dbService,
  ResolucionFirmadaRegistro,
  validarPermisoYPrecondicion
} from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import {
  EmbeddedPdfPreview,
  buildResolucionDraftPdfDataUrl
} from '../common/EmbeddedPdfPreview';
import { downloadRealPdf, isRealPdfUrl } from '../../utils/pdfViewer';
import { emitAppToast } from '../common/ToastContainer';

interface DecanatoDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

type DecanatoSection = 'dec-por-firmar' | 'dec-emitidas';

interface SolicitudFirmaItem {
  key: string;
  stepId: 'paso-d1' | 'paso-d2' | 'paso-d3' | 'paso-d4' | 'paso-d5';
  tipoCorto: 'RD de Asesor' | 'RD de Jurado' | 'RD de Proyecto' | 'RD de Sustentación' | 'RD de Feria FINFO';
  tipoResolucion: ResolucionDecanalData['tipo'];
  tipoDocOficial: TipoDocumentoOficial;
  tituloResolucion: string;
  codigoSugerido: string;
  expediente: ExpedienteTitulacion;
  feriaId?: string;
  codigoProyecto: string;
  validadoPorTexto: string;
  asignacionLabel: string;
  asignacionDetalle: string;
  fundamentoTecnico: string;
}

export const DecanatoDashboard: React.FC<DecanatoDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [resolucionesFirmadas, setResolucionesFirmadas] = useState<Record<string, ResolucionFirmadaRegistro>>(() =>
    dbService.getResolucionesFirmadasDecanato()
  );

  const [selectedFirmaKey, setSelectedFirmaKey] = useState<string | null>(null);
  const [numeroResolucionInput, setNumeroResolucionInput] = useState('');
  const [signing, setSigning] = useState(false);

  // Devolver con observación
  const [mostrarDevolver, setMostrarDevolver] = useState(false);
  const [motivoDevolucion, setMotivoDevolucion] = useState('');

  // Vista previa en Resoluciones Emitidas
  const [selectedEmitida, setSelectedEmitida] = useState<ResolucionFirmadaRegistro | null>(null);

  const section: DecanatoSection =
    activeStepId === 'dec-emitidas' ? 'dec-emitidas' : 'dec-por-firmar';

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
      setResolucionesFirmadas(dbService.getResolucionesFirmadasDecanato());
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    setSelectedEmitida(null);
    if (section !== 'dec-por-firmar') {
      setSelectedFirmaKey(null);
    }
  }, [section]);

  // =========================================================================
  // CONSTRUCCIÓN DE BANDEJA DE SOLICITUDES LISTAS PARA FIRMA
  // =========================================================================
  const solicitudesPorFirmar = useMemo<SolicitudFirmaItem[]>(() => {
    const out: SolicitudFirmaItem[] = [];

    for (const exp of expedientes) {
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const codProy = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;
      const corrSuffix = codProy.slice(-4).replace(/[^0-9A-Z]/gi, '01');

      // 1. RD de Asesor
      if (
        !exp.resolucion_asesor_nro &&
        validarPermisoYPrecondicion('E1_EMITIR_RD_ASESOR', 'Decanato', exp).permitido
      ) {
        out.push({
          key: `${exp.id}::paso-d1`,
          stepId: 'paso-d1',
          tipoCorto: 'RD de Asesor',
          tipoResolucion: 'DESIGNACION_ASESOR',
          tipoDocOficial: 'RESOLUCION_ASESOR',
          tituloResolucion: 'Designar al Docente Asesor y Coasesor de Proyecto de Investigación',
          codigoSugerido: `RD-N°-${corrSuffix}-2026-UNDC/FIA`,
          expediente: exp,
          codigoProyecto: codProy,
          validadoPorTexto: 'Validado por Unidad de Investigación',
          asignacionLabel: 'Asesor propuesto',
          asignacionDetalle: [exp.asesor_nombre, exp.coasesor_nombre ? `Coasesor: ${exp.coasesor_nombre}` : '']
            .filter(Boolean)
            .join(' • ') || 'Docente Asesor UNDC',
          fundamentoTecnico:
            'Que, mediante revisión favorable de la Unidad de Investigación, el proyecto cumple con los requisitos académicos y disponibilidad de asesoría.'
        });
      }

      // 2. RD de Jurado
      if (
        !exp.resolucion_jurado_nro &&
        (exp.estado_eleccion_jurado === 'EN_DECANATO_RD' ||
          validarPermisoYPrecondicion('E2_EMITIR_RD_JURADOS', 'Decanato', exp, { jurado: jur }).permitido)
      ) {
        const ternaTexto = jur
          ? `Presidente: ${jur.presidente_nombre} • Secretario: ${jur.secretario_nombre} • Vocal: ${jur.vocal_nombre}`
          : exp.acta_comite_data
          ? `Presidente: ${exp.acta_comite_data.presidente?.nombre || '-'} • Secretario: ${exp.acta_comite_data.secretario?.nombre || '-'} • Vocal: ${exp.acta_comite_data.vocal?.nombre || '-'}`
          : 'Terna propuesta por el Comité de Investigación';

        out.push({
          key: `${exp.id}::paso-d2`,
          stepId: 'paso-d2',
          tipoCorto: 'RD de Jurado',
          tipoResolucion: 'OFICIALIZACION_JURADO',
          tipoDocOficial: 'RESOLUCION_JURADOS',
          tituloResolucion: 'Oficializar la Terna del Jurado Evaluador de Proyecto de Tesis',
          codigoSugerido: `RD-JUR-${corrSuffix}-2026-UNDC/FIA`,
          expediente: exp,
          codigoProyecto: codProy,
          validadoPorTexto: 'Validado por UI / Comité',
          asignacionLabel: 'Terna elegida por el Comité',
          asignacionDetalle: ternaTexto,
          fundamentoTecnico:
            'Que, el Comité de Investigación propuso la terna de docentes evaluadores verificando especialidad, categoría docente e inexistencia de incompatibilidad.'
        });
      }

      // 3. RD de Aprobación de Proyecto
      if (
        !exp.resolucion_aprobacion_proyecto &&
        validarPermisoYPrecondicion('E3_EMITIR_RD_APROBACION_PROYECTO', 'Decanato', exp, { jurado: jur }).permitido
      ) {
        out.push({
          key: `${exp.id}::paso-d3`,
          stepId: 'paso-d3',
          tipoCorto: 'RD de Proyecto',
          tipoResolucion: 'APROBACION_PROYECTO',
          tipoDocOficial: 'RESOLUCION_APROBACION_PROYECTO',
          tituloResolucion: 'Aprobar el Proyecto de Tesis y Autorizar su Ejecución',
          codigoSugerido: `RD-PROY-${corrSuffix}-2026-UNDC/FIA`,
          expediente: exp,
          codigoProyecto: codProy,
          validadoPorTexto: 'Dictamen favorable del Jurado',
          asignacionLabel: 'Asesor y Jurado',
          asignacionDetalle: exp.asesor_nombre || 'Jurado Evaluador UNDC',
          fundamentoTecnico:
            'Que, el Jurado Evaluador emitió dictamen aprobatorio habilitando el inicio del periodo reglamentario de ejecución del proyecto.'
        });
      }

      // 4. RD de Sustentación (solo cuando el pago TUPA fue aprobado por Tesorería y el tesista envió la solicitud)
      const solicitudSustEnviada =
        Boolean((sust as any)?.solicitud_sustentacion_enviada) ||
        exp.subactividad_etapa5 === 'RESOLUCION_PROGRAMACION_SUSTENTACION';
      if (
        !sust?.resolucion_sustentacion &&
        solicitudSustEnviada &&
        validarPermisoYPrecondicion('E5_EMITIR_RD_SUSTENTACION', 'Decanato', exp, { sust }).permitido
      ) {
        out.push({
          key: `${exp.id}::paso-d4`,
          stepId: 'paso-d4',
          tipoCorto: 'RD de Sustentación',
          tipoResolucion: 'SUSTENTACION',
          tipoDocOficial: 'RESOLUCION_SUSTENTACION',
          tituloResolucion: 'Autorizar y Programar Fecha y Hora de Sustentación Pública',
          codigoSugerido: `RD-SUST-${corrSuffix}-2026-UNDC/FIA`,
          expediente: exp,
          codigoProyecto: codProy,
          validadoPorTexto: 'Aptitud unánime y tasas validadas',
          asignacionLabel: 'Programación de defensa',
          asignacionDetalle: `${sust?.fecha_defensa || 'Próxima fecha hábil'} • ${sust?.lugar_defensa || 'Auditorio Central UNDC'}`,
          fundamentoTecnico:
            'Que, habiéndose declarado la aptitud del informe final y verificado los requisitos administrativos, corresponde fijar fecha y hora para el acto público de sustentación.'
        });
      }
    }

    // 5. RD de Feria de Investigación FINFO (Proceso 2.1 — tras aprobación presupuestal OPP/CEPLAN)
    const ferias = dbService.getFeriasFinfo();
    for (const f of ferias) {
      const fAny = f as any;
      const oppAprobado =
        Boolean(fAny.certificacion_presupuestal_opp) ||
        fAny.ceplan_data?.estado_evaluacion === 'APROBADO' ||
        fAny.estado_ceplan === 'APROBADO';
      const yaTieneRd = Boolean(fAny.resolucion_aprobacion_data?.numero_resolucion || fAny.resolucion_decanato_finfo || fAny.resolucion_finfo_data?.numero_resolucion);
      if (oppAprobado && !yaTieneRd) {
        const codFeria = String(fAny.codigo_feria || f.id);
        const nombreEv = String(fAny.nombre_evento || fAny.nombre_feria || 'Feria de Investigación Científica FINFO UNDC');
        const monto = Number(fAny.presupuesto_estimado || fAny.presupuesto_solicitado || fAny.plan_trabajo_detalle?.presupuesto_estimado || 0);
        const fakeExp = {
          id: f.id,
          codigo_std: codFeria,
          codigo_proyecto_institucional: codFeria,
          tesista_nombre: 'Unidad de Investigación — FIA',
          titulo: nombreEv,
          escuela_profesional: 'Facultad de Ingeniería',
          facultad: 'Facultad de Ingeniería',
          etapa_actual: 1
        } as ExpedienteTitulacion;
        out.push({
          key: `${f.id}::paso-d5`,
          stepId: 'paso-d5',
          tipoCorto: 'RD de Feria FINFO',
          tipoResolucion: 'FINFO',
          tipoDocOficial: 'RESOLUCION_FINFO',
          tituloResolucion: 'Aprobar Plan de Trabajo y Presupuesto de Feria de Investigación FINFO',
          codigoSugerido: `RD-FINFO-${codFeria.replace(/[^0-9]/g, '').slice(-4) || '001'}-2026-UNDC/FIA`,
          expediente: fakeExp,
          feriaId: f.id,
          codigoProyecto: codFeria,
          validadoPorTexto: 'Presupuesto validado por OPP / CEPLAN',
          asignacionLabel: 'Evento y presupuesto',
          asignacionDetalle: `${nombreEv} • S/ ${monto.toLocaleString('es-PE')}`,
          fundamentoTecnico:
            'Que, la Oficina de Planeamiento y Presupuesto (OPP) confirmó la disponibilidad presupuestal en CEPLAN/POI para la ejecución del Plan de Trabajo de la Feria FINFO.'
        });
      }
    }

    return out;
  }, [expedientes]);

  const selectedItem = useMemo(
    () => solicitudesPorFirmar.find(it => it.key === selectedFirmaKey) || null,
    [solicitudesPorFirmar, selectedFirmaKey]
  );

  useEffect(() => {
    if (selectedItem) {
      setNumeroResolucionInput(selectedItem.codigoSugerido);
      setMostrarDevolver(false);
      setMotivoDevolucion('');
    }
  }, [selectedItem?.key]);

  const emitidasList = useMemo(
    () => Object.values(resolucionesFirmadas).reverse(),
    [resolucionesFirmadas]
  );

  const draftPdfPreviewUrl = useMemo(() => {
    if (!selectedItem) return null;
    const nro = numeroResolucionInput.trim() || selectedItem.codigoSugerido;
    if (
      selectedItem.stepId === 'paso-d1' ||
      selectedItem.stepId === 'paso-d2' ||
      selectedItem.stepId === 'paso-d3' ||
      selectedItem.stepId === 'paso-d4'
    ) {
      return `/api/plantillas/resolucion-decanato-preview?expedienteId=${encodeURIComponent(selectedItem.expediente.id)}&stepId=${selectedItem.stepId}&numero=${encodeURIComponent(nro)}`;
    }
    return buildResolucionDraftPdfDataUrl({
      numeroResolucion: nro,
      titulo: selectedItem.tituloResolucion,
      tesista: selectedItem.expediente.tesista_nombre,
      codigoProyecto: selectedItem.codigoProyecto,
      asignacionLabel: selectedItem.asignacionLabel,
      asignacionDetalle: selectedItem.asignacionDetalle,
      codigoQr: `QR-UNDC-${nro}`
    });
  }, [selectedItem, numeroResolucionInput]);

  // =========================================================================
  // FIRMAR Y EMITIR RESOLUCIÓN
  // =========================================================================
  const handleFirmarYEmitir = async () => {
    if (!selectedItem) return;
    const nroResolucion = (numeroResolucionInput || selectedItem.codigoSugerido).trim();
    if (!nroResolucion) return;

    setSigning(true);
    try {
      const targetExp = selectedItem.expediente;
      const ahora = new Date();
      const fechaHoy = ahora.toLocaleDateString('es-PE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      const fechaHoraFirma = `${ahora.toLocaleDateString('es-PE')} ${ahora.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit'
      })}`;
      const firmanteOficial = currentUser.nombre || 'Dr. Fernando Morales Bustamante';

      let pdfUrl = '';
      let pdfFilename = '';
      let pdfSha256 = '';

      // Si es RD de Jurado y el expediente está en turno de Decanato en PostgreSQL, usar el endpoint transaccional oficial
      if (selectedItem.stepId === 'paso-d2' && targetExp.estado_eleccion_jurado === 'EN_DECANATO_RD') {
        const rdJurBackend = await proyectosApi.emitirRdJuradoDecanato(targetExp.id, {
          numero_resolucion: nroResolucion,
          firmante: firmanteOficial
        });
        pdfUrl = rdJurBackend.archivo_pdf_url || '';
        pdfFilename = `RD_Jurado_${nroResolucion}.pdf`;
      }

      if (!pdfUrl) {
        const genRes = await dbService.generarPdfResolucionBackend({
          stepId: selectedItem.stepId,
          expedienteId: targetExp.id,
          codigoResolucion: nroResolucion,
          numero_resolucion: nroResolucion,
          codigoStd: selectedItem.codigoProyecto,
          tituloResolucion: selectedItem.tituloResolucion,
          tesistaNombre: targetExp.tesista_nombre,
          tesistaTitulo: targetExp.titulo,
          docentesAsignados: selectedItem.asignacionDetalle,
          fundamentoTecnico: selectedItem.fundamentoTecnico,
          fechaEmision: fechaHoy,
          firmadoPor: firmanteOficial,
          qrAutenticacion: `QR-UNDC-${nroResolucion}`
        });
        pdfUrl = genRes.url || draftPdfPreviewUrl || '';
        pdfFilename = genRes.filename || `${nroResolucion}.pdf`;
        pdfSha256 = genRes.hashSha256 || '';
      }

      const qrCode = `QR-UNDC-${nroResolucion}-2026`;
      const resKey = `${targetExp.id}__${selectedItem.stepId}`;

      const nuevoRegistro: ResolucionFirmadaRegistro = {
        id: resKey,
        stepId: selectedItem.stepId,
        codigoResolucion: nroResolucion,
        tipo: selectedItem.tipoDocOficial,
        tipoResolucion: selectedItem.tipoResolucion,
        titulo: selectedItem.tituloResolucion,
        subtitulo: selectedItem.tipoCorto,
        descripcion: `Resolución Decanal firmada el ${fechaHoraFirma} por ${firmanteOficial}.`,
        proceso: 'TITULACION',
        fechaEmision: fechaHoy,
        fechaHoraFirma,
        firmadoPor: firmanteOficial,
        cargo: 'Decano de la Facultad',
        hashDigital: pdfSha256 ? `SHA256:${pdfSha256.slice(0, 16).toUpperCase()}` : `QR:${nroResolucion}`,
        qrAutenticacion: qrCode,
        tesistaNombre: targetExp.tesista_nombre,
        docentesAsignados: selectedItem.asignacionDetalle,
        fundamentoTecnico: selectedItem.fundamentoTecnico,
        codigoStd: selectedItem.codigoProyecto,
        expedienteId: targetExp.id,
        archivoPdfUrl: pdfUrl,
        archivoPdfNombre: pdfFilename,
        hashPdfSha256: pdfSha256
      };

      const resData: ResolucionDecanalData = {
        numero_resolucion: nroResolucion,
        tipo: selectedItem.tipoResolucion,
        fecha_emision: ahora.toISOString().split('T')[0],
        visto: `El expediente ${selectedItem.codigoProyecto} y los informes favorables adjuntos.`,
        considerando: [selectedItem.fundamentoTecnico],
        se_resuelve: [selectedItem.tituloResolucion],
        firma_decano: firmanteOficial,
        firma_secretario_academico: 'Secretaría Académica',
        qr_autenticacion: qrCode,
        archivo_pdf_url: pdfUrl,
        archivo_pdf_nombre: pdfFilename,
        hash_pdf_sha256: pdfSha256
      };

      if (selectedItem.stepId === 'paso-d1') {
        dbService.emitirResolucionAsesor(targetExp.id, resData);
        try {
          dbService.derivarResolucionAsesorAUnidad(targetExp.id);
        } catch {
          // continuar
        }
      } else if (selectedItem.stepId === 'paso-d2') {
        try {
          dbService.emitirResolucionJuradosDecanato(targetExp.id, resData);
        } catch {
          // ya sincronizado por emitirRdJuradoDecanato
        }
      } else if (selectedItem.stepId === 'paso-d3') {
        dbService.emitirResolucionAprobacionProyecto(targetExp.id, resData);
      } else if (selectedItem.stepId === 'paso-d4') {
        dbService.emitirResolucionSustentacionDecanato(targetExp.id, resData);
      } else if (selectedItem.stepId === 'paso-d5' && selectedItem.feriaId) {
        dbService.emitirResolucionAprobacionFinfo(selectedItem.feriaId, resData);
      }

      dbService.guardarResolucionFirmadaDecanato(nuevoRegistro);

      emitAppToast({
        title: `Resolución ${nroResolucion} emitida`,
        message: 'Documento firmado digitalmente y remitido a la Unidad de Investigación.',
        variant: 'success'
      });

      setSelectedFirmaKey(null);
      setExpedientes(dbService.getExpedientes());
      setResolucionesFirmadas(dbService.getResolucionesFirmadasDecanato());
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo firmar la resolución',
        message: err?.message || 'Verifique los requisitos previos del expediente.',
        variant: 'warning'
      });
    } finally {
      setSigning(false);
    }
  };

  const handleDevolverConObservacion = () => {
    if (!selectedItem) return;
    if (!motivoDevolucion.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Indique el motivo de la devolución.',
        variant: 'warning'
      });
      return;
    }

    dbService.agregarNotificacion({
      expediente_id: selectedItem.expediente.id,
      codigo_std: selectedItem.codigoProyecto,
      origen_rol: 'Decanato',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'NOTIFICACION',
      canal: 'STD',
      asunto: `Devolución para subsanación — ${selectedItem.codigoProyecto}`,
      mensaje: motivoDevolucion.trim(),
      leido: false,
      prioridad: 'ALTA'
    });

    emitAppToast({
      title: 'Expediente devuelto con observación',
      message: 'Se notificó al área correspondiente para su revisión.',
      variant: 'info'
    });
    setMostrarDevolver(false);
    setMotivoDevolucion('');
    setSelectedFirmaKey(null);
  };

  return (
    <div className="space-y-5">
      {/* Cabecera limpia de 1 línea */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Bandeja de Firma — Resoluciones Decanales
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Revise los expedientes validados y firme las resoluciones de asesor, jurado o sustentación.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onSelectStepId?.('dec-por-firmar')}
            className={`px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              section === 'dec-por-firmar'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <span>Por Firmar</span>
            <span className="px-2 py-0.2 rounded-full bg-blue-100 text-[#0b5394] text-[10px] font-black">
              {solicitudesPorFirmar.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectStepId?.('dec-emitidas')}
            className={`px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              section === 'dec-emitidas'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <span>Resoluciones Emitidas</span>
            <span className="px-2 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
              {emitidasList.length}
            </span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PANTALLA DIVIDIDA (60/40) AL SELECCIONAR UNA SOLICITUD PARA FIRMAR    */}
      {/* ===================================================================== */}
      {section === 'dec-por-firmar' && selectedItem ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedFirmaKey(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-400 hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a solicitudes por firmar</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* IZQUIERDA (60%): Vista previa embebida del Informe Técnico UI + Borrador de Resolución Decanal */}
            <div className="lg:col-span-7">
              {selectedItem.stepId === 'paso-d1' ? (
                <EmbeddedPdfPreview
                  tabs={[
                    {
                      id: 'informe-tecnico-ui',
                      label: 'Informe Técnico UI (Asignación de Asesor)',
                      url:
                        (selectedItem.expediente as any).informe_tecnico_pdf_url ||
                        (selectedItem.expediente.informe_tecnico_data as any)?.archivo_pdf_url ||
                        `/api/plantillas/informe-tecnico-asesor?expedienteId=${encodeURIComponent(selectedItem.expediente.id)}`,
                      filename: `Informe_Tecnico_Asesor_${selectedItem.codigoProyecto}.pdf`
                    },
                    {
                      id: 'borrador-rd',
                      label: 'Borrador Resolución Decanal',
                      url: draftPdfPreviewUrl,
                      filename: `${numeroResolucionInput || selectedItem.codigoSugerido}.pdf`
                    }
                  ]}
                  heightClass="h-[68vh]"
                />
              ) : (
                <EmbeddedPdfPreview
                  url={draftPdfPreviewUrl}
                  filename={`${numeroResolucionInput || selectedItem.codigoSugerido}.pdf`}
                  heightClass="h-[68vh]"
                />
              )}
            </div>

            {/* DERECHA (40%): Tarjeta limpia "Detalle para Firma" */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Detalle para Firma
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Validado por UI / Comité</span>
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">Código de proyecto</span>
                    <span className="font-mono font-black text-[#0b5394] dark:text-sky-300">
                      {selectedItem.codigoProyecto}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 block">Tesista</span>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {selectedItem.expediente.tesista_nombre}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 block">Título del proyecto</span>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedItem.expediente.titulo}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      {selectedItem.asignacionLabel}
                    </span>
                    <p className="font-bold text-slate-900 dark:text-white mt-0.5 leading-relaxed">
                      {selectedItem.asignacionDetalle}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Número de Resolución Decanal
                  </label>
                  <input
                    type="text"
                    value={numeroResolucionInput}
                    onChange={e => setNumeroResolucionInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-xs text-[#0b5394] dark:text-sky-300 focus:outline-none focus:border-[#0b5394]"
                  />
                </div>
              </div>

              {mostrarDevolver ? (
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    Motivo de la devolución *
                  </label>
                  <textarea
                    rows={3}
                    value={motivoDevolucion}
                    onChange={e => setMotivoDevolucion(e.target.value)}
                    placeholder="Indique qué dato o sustento debe revisarse antes de la firma..."
                    className="w-full p-3 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMostrarDevolver(false)}
                      className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleDevolverConObservacion}
                      className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
                    >
                      Confirmar devolución
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 space-y-2.5">
                  <button
                    type="button"
                    disabled={signing}
                    onClick={() => void handleFirmarYEmitir()}
                    className="w-full py-3 px-4 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    {signing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileBadge className="w-4 h-4" />
                    )}
                    <span>{signing ? 'Firmando resolución...' : 'Firmar y Emitir Resolución'}</span>
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setMostrarDevolver(true)}
                      className="text-xs font-semibold text-slate-500 hover:text-amber-700 hover:underline inline-flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Devolver con observación</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : section === 'dec-por-firmar' ? (
        /* LISTA COMPACTA DE SOLICITUDES LISTAS PARA FIRMA */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Solicitudes listas para firma
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seleccione una solicitud para abrir la vista previa del documento y firmarlo
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {solicitudesPorFirmar.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                No hay resoluciones pendientes de firma en este momento.
              </div>
            ) : (
              solicitudesPorFirmar.map(item => (
                <div
                  key={item.key}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors text-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[11px]">
                        {item.tipoCorto}
                      </span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                        {item.codigoProyecto}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10px]">
                        {item.validadoPorTexto}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {item.expediente.titulo}
                    </p>
                    <p className="text-slate-500 line-clamp-1">
                      Tesista: <strong className="text-slate-700 dark:text-slate-300">{item.expediente.tesista_nombre}</strong> • {item.asignacionDetalle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFirmaKey(item.key)}
                    className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0 shadow-2xs transition-colors"
                  >
                    <FileBadge className="w-4 h-4" />
                    <span>Revisar y firmar</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      ) : selectedEmitida ? (
        /* VISTA DIVIDIDA DE RESOLUCIÓN YA EMITIDA */
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedEmitida(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a resoluciones emitidas</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <EmbeddedPdfPreview
                url={selectedEmitida.archivoPdfUrl}
                filename={selectedEmitida.archivoPdfNombre || `${selectedEmitida.codigoResolucion}.pdf`}
                fallbackTitle={`Resolución Decanal ${selectedEmitida.codigoResolucion}`}
                fallbackSubtitle={selectedEmitida.titulo}
                lockedBadge
              />
            </div>
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Firmada y emitida
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-mono">
                {selectedEmitida.codigoResolucion}
              </h3>
              <p className="text-slate-700 dark:text-slate-300 font-semibold">{selectedEmitida.titulo}</p>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1.5">
                <p><strong>Tesista:</strong> {selectedEmitida.tesistaNombre}</p>
                <p><strong>Designación:</strong> {selectedEmitida.docentesAsignados}</p>
                <p><strong>Fecha de firma:</strong> {selectedEmitida.fechaHoraFirma}</p>
                <p className="font-mono text-[11px] text-slate-500">{selectedEmitida.qrAutenticacion}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* HISTORIAL DE RESOLUCIONES EMITIDAS */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Resoluciones Decanales Emitidas
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {emitidasList.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                Aún no se han emitido resoluciones en este periodo.
              </div>
            ) : (
              emitidasList.map(reg => (
                <div
                  key={reg.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-[#0b5394] dark:text-sky-300">
                        {reg.codigoResolucion}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                        Firmada
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white">{reg.titulo}</p>
                    <p className="text-slate-500">
                      {reg.tesistaNombre} • {reg.fechaHoraFirma}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedEmitida(reg)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Ver documento</span>
                    </button>
                    {isRealPdfUrl(reg.archivoPdfUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          void downloadRealPdf(
                            reg.archivoPdfUrl!,
                            reg.archivoPdfNombre || `${reg.codigoResolucion}.pdf`
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
