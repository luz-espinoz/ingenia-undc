import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Download,
  Award,
  Users,
  UserCheck,
  Calendar,
  ShieldCheck,
  Eye,
  Loader2,
  AlertTriangle,
  Lock,
  Mail,
  Phone,
  X,
  Send
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  Usuario,
  TipoDocumentoOficial,
  TipoTramiteMesaPartes,
  SelloDependenciaAnexo9
} from '../../types';
import {
  dbService,
  validarPermisoYPrecondicion,
  ANEXO9_DEPENDENCIA_ROLES,
  matchesRol,
  obtenerEstadoTurnoExpediente
} from '../../services/db';
import {
  proyectosApi,
  ProyectoExpedienteDetalle,
  ProyectoFaseItem,
  AutorDetalleItem,
  AsesorDetalleItem
} from '../../services/proyectosApi';
import { TurnoEstadoBanner, CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { Stepper } from '../layout/Stepper';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { TooltipAyuda } from '../common/TooltipAyuda';
import { emitAppToast } from '../common/ToastContainer';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';
import { ChecklistRequisitosEtapa1Panel } from '../etapa1/ChecklistRequisitosEtapa1Panel';
import { AsignarAsesorModal, DocenteDisponibilidadItem } from '../dashboards/AsignarAsesorModal';

interface ExpedienteSeguimientoViewProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onBack?: () => void;
  onRefresh?: () => void;
  onOpenMesaPartes?: (
    expedienteId: string,
    tipoTramite?: TipoTramiteMesaPartes,
    tramiteId?: string
  ) => void;
}

const ESTADO_FASE_BADGE: Record<string, string> = {
  APROBADO: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300',
  EN_PROCESO: 'bg-blue-100 text-[#0b5394] border-blue-200 dark:bg-blue-950/50 dark:text-sky-300',
  OBSERVADO: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300',
  PENDIENTE: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400'
};

export const ExpedienteSeguimientoView: React.FC<ExpedienteSeguimientoViewProps> = ({
  expediente,
  currentUser,
  onBack,
  onRefresh,
  onOpenMesaPartes
}) => {
  const [detalle, setDetalle] = useState<ProyectoExpedienteDetalle | null>(null);
  const [loadingDetalle, setLoadingDetalle] = useState(true);
  const [activeFaseDrawer, setActiveFaseDrawer] = useState<ProyectoFaseItem | null>(null);
  const [personaDetalleModal, setPersonaDetalleModal] = useState<{
    tipo: 'AUTOR' | 'ASESOR';
    data: AutorDetalleItem | AsesorDetalleItem;
  } | null>(null);

  const [docModal, setDocModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
    pdfUrl?: string | null;
    pdfNombre?: string;
  }>({ isOpen: false, tipo: 'FORMATO_A1', data: null });

  // Estados de subida / transición en modal de fase
  const [faseUploadFile, setFaseUploadFile] = useState<File | null>(null);
  const [faseTipoDoc, setFaseTipoDoc] = useState('ANTEPROYECTO_PDF');
  const [busyFaseAction, setBusyFaseAction] = useState(false);
  const [observacionInput, setObservacionInput] = useState('');
  const [showObsBox, setShowObsBox] = useState(false);
  const [showAsesorModal, setShowAsesorModal] = useState(false);
  const [pendingApproveFase, setPendingApproveFase] = useState<ProyectoFaseItem | null>(null);

  // Estados heredados para etapas posteriores
  const [archivoAutorizacionRepo, setArchivoAutorizacionRepo] = useState('Autorizacion_Repositorio_Firmada.pdf');
  const [orcidInput, setOrcidInput] = useState(expediente.solicitud_repositorio_data?.orcid || '0000-0002-1825-0097');
  const [voucherOpInput, setVoucherOpInput] = useState('BN-2026-401982');
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [descargoSubsanacion, setDescargoSubsanacion] = useState(
    'Se han levantado integralmente las observaciones metodológicas y de redacción indicadas por el Jurado Evaluador.'
  );
  const [subsanacionFile, setSubsanacionFile] = useState<File | null>(null);
  const [isUploadingSubsanacion, setIsUploadingSubsanacion] = useState(false);
  const [showFutForm, setShowFutForm] = useState(false);
  const [futPdfFile, setFutPdfFile] = useState<File | null>(null);
  const [futPetitorio, setFutPetitorio] = useState(
    'Solicito la conformación y designación oficial de Jurado Evaluador para mi Anteproyecto de Tesis, contando con V°B° de asesor.'
  );
  const [isSendingFut, setIsSendingFut] = useState(false);

  const loadDetalle = useCallback(async () => {
    setLoadingDetalle(true);
    try {
      const res = await proyectosApi.fetchProyectoExpediente(expediente.id);
      if (res?.ok) {
        setDetalle(res);
        setActiveFaseDrawer(prev => {
          if (!prev) return null;
          return res.fases.find(f => f.codigo_fase === prev.codigo_fase) || null;
        });
      }
    } catch {
      // Fallback limpio cuando el servidor no responde
    } finally {
      setLoadingDetalle(false);
    }
  }, [expediente.id]);

  useEffect(() => {
    void loadDetalle();
  }, [loadDetalle]);

  const jurado = dbService.getJuradoByExpedienteId(expediente.id);
  const informes = dbService.getInformesByExpediente(expediente.id);
  const sust = dbService.getSustentacionByExpediente(expediente.id);

  const isTesista = matchesRol('Tesista', currentUser.rol);

  const expConDetalle: ExpedienteTitulacion = {
    ...expediente,
    ...(detalle?.ficha_tecnica
      ? {
          turno_rol: detalle.ficha_tecnica.turno_rol || expediente.turno_rol,
          turno_descripcion: detalle.ficha_tecnica.turno_descripcion || expediente.turno_descripcion,
          estado_eleccion_jurado:
            detalle.ficha_tecnica.estado_eleccion_jurado || expediente.estado_eleccion_jurado,
          estado_std_etapa1:
            (detalle.ficha_tecnica.estado_std_etapa1 as any) || expediente.estado_std_etapa1,
          cargo_std_etapa1_url:
            detalle.ficha_tecnica.cargo_std_etapa1_url || expediente.cargo_std_etapa1_url
        }
      : {})
  };
  const turnoActual = obtenerEstadoTurnoExpediente(expConDetalle, currentUser.rol, {
    jurado,
    informes,
    sust
  });
  const tramitesMpExp =
    detalle?.tramites_mesa_partes && detalle.tramites_mesa_partes.length > 0
      ? detalle.tramites_mesa_partes
      : dbService.getTramitesMesaPartesPorExpediente(expediente.id);
  const tramiteObservadoMp = tramitesMpExp.find(t => t.estado_std === 'OBSERVADO') || null;

  const permSubsanarProy = validarPermisoYPrecondicion('E3_SUBSANAR_PROYECTO', currentUser.rol, expConDetalle, { jurado });
  const permSolicitarRepo = validarPermisoYPrecondicion('E7_SOLICITAR_INCLUSION_REPOSITORIO', currentUser.rol, expConDetalle, { sust });

  const openDoc = (tipo: TipoDocumentoOficial, data: any, pdfUrl?: string | null, pdfNombre?: string) => {
    setDocModal({ isOpen: true, tipo, data, pdfUrl, pdfNombre });
  };

  const handleUploadFasePdf = async (fase: ProyectoFaseItem) => {
    if (!faseUploadFile) {
      emitAppToast({ title: 'Archivo requerido', message: 'Seleccione un documento PDF válido.', variant: 'warning' });
      return;
    }
    setBusyFaseAction(true);
    try {
      await proyectosApi.subirDocumentoFase(expediente.id, fase.codigo_fase, {
        file: faseUploadFile,
        tipo_documento: fase.codigo_fase === 'PRESENTACION_ANTEPROYECTO' ? 'ANTEPROYECTO_PDF' : faseTipoDoc
      });
      setFaseUploadFile(null);
      emitAppToast({
        title: 'Documento guardado',
        message: 'El archivo PDF fue adjuntado correctamente a la fase.',
        variant: 'success'
      });
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Subida bloqueada', message: err?.message || 'Error al subir el PDF.', variant: 'warning' });
    } finally {
      setBusyFaseAction(false);
    }
  };

  const handleConfirmarEnvioFase = async (fase: ProyectoFaseItem) => {
    setBusyFaseAction(true);
    try {
      if (fase.codigo_fase === 'PRESENTACION_ANTEPROYECTO') {
        const res = await proyectosApi.confirmarEnvioAnteproyecto(expediente.id);
        emitAppToast({
          title: 'Anteproyecto Enviado e Inmutable',
          message: res.mensaje,
          variant: 'success'
        });
      } else {
        await proyectosApi.avanzarFase(expediente.id, fase.codigo_fase, 'APROBAR');
      }
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Validación', message: err?.message || 'No se pudo confirmar el envío.', variant: 'warning' });
    } finally {
      setBusyFaseAction(false);
    }
  };

  const handleAvanzarFase = async (fase: ProyectoFaseItem, accion: 'APROBAR' | 'OBSERVAR') => {
    if (accion === 'APROBAR' && fase.codigo_fase === 'VERIFICAR_REQUISITOS') {
      setPendingApproveFase(fase);
      setShowAsesorModal(true);
      return;
    }
    if (accion === 'OBSERVAR' && !observacionInput.trim()) {
      emitAppToast({ title: 'Observación requerida', message: 'Indique el motivo de la observación.', variant: 'warning' });
      return;
    }
    setBusyFaseAction(true);
    try {
      const res = await proyectosApi.avanzarFase(expediente.id, fase.codigo_fase, accion, observacionInput.trim());
      setObservacionInput('');
      setShowObsBox(false);
      emitAppToast({
        title: accion === 'APROBAR' ? 'Fase Aprobada' : 'Fase Observada',
        message:
          accion === 'APROBAR'
            ? `Transición registrada hacia ${res.siguiente_fase || res.estado_actual}.`
            : 'Se registró la observación para subsanación.',
        variant: accion === 'APROBAR' ? 'success' : 'info'
      });
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Permiso o precondición', message: err?.message || 'Acción rechazada.', variant: 'warning' });
    } finally {
      setBusyFaseAction(false);
    }
  };

  const handleConfirmarAsesorYAprobarFase1 = async (docente: DocenteDisponibilidadItem) => {
    if (!pendingApproveFase) return;
    setBusyFaseAction(true);
    try {
      await proyectosApi.asignarAsesorUI(expediente.id, docente.id);
      const res = await proyectosApi.avanzarFase(
        expediente.id,
        pendingApproveFase.codigo_fase,
        'APROBAR',
        `Requisitos verificados conformes. Asesor asignado: ${docente.nombre}.`
      );
      setShowAsesorModal(false);
      setPendingApproveFase(null);
      emitAppToast({
        title: 'Asesor asignado y Fase 1 aprobada',
        message: `Se asignó a ${docente.nombre}. Transición hacia ${res.siguiente_fase || res.estado_actual}.`,
        variant: 'success'
      });
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo asignar / aprobar',
        message: err?.message || 'Verifique la disponibilidad del asesor y los requisitos.',
        variant: 'warning'
      });
    } finally {
      setBusyFaseAction(false);
    }
  };

  const handleSubsanarAnteproyecto = async () => {
    if (!subsanacionFile) return;
    setIsUploadingSubsanacion(true);
    try {
      const up = await dbService.subirArchivoRealServidor({
        file: subsanacionFile,
        filename: subsanacionFile.name,
        expedienteId: expediente.id,
        categoria: 'PROYECTO_SUBSANADO_ETAPA3',
        skipExpedienteUpdate: true
      });
      if (!up.ok || !up.url) {
        emitAppToast({ title: 'Error al subir archivo', message: up.error || 'Error', variant: 'warning' });
        return;
      }
      dbService.subsanarObservacionesProyecto(
        expediente.id,
        up.originalName || subsanacionFile.name,
        descargoSubsanacion,
        up.url,
        up.hashSha256
      );
      setSubsanacionFile(null);
      emitAppToast({ title: 'Subsanación Registrada', message: 'Anteproyecto corregido enviado al Jurado.', variant: 'success' });
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    } finally {
      setIsUploadingSubsanacion(false);
    }
  };

  const handlePresentarFutFase2 = async () => {
    if (isSendingFut || !futPetitorio.trim()) return;
    setIsSendingFut(true);
    try {
      let futUrl = '';
      let futFilename = '';
      let futHash = '';

      if (futPdfFile) {
        const up = await dbService.subirArchivoRealServidor({
          file: futPdfFile,
          filename: futPdfFile.name,
          expedienteId: expediente.id,
          categoria: 'FUT_SOLICITUD_JURADOS',
          skipExpedienteUpdate: true
        });
        if (!up.ok || !up.url) {
          emitAppToast({ title: 'Error al subir FUT', message: up.error || 'Error', variant: 'warning' });
          return;
        }
        futUrl = up.url;
        futFilename = up.originalName || futPdfFile.name;
        futHash = up.hashSha256 || '';
      } else {
        const gen = await dbService.generarPdfFutBackend({
          expedienteId: expediente.id,
          codigoStd: expediente.codigo_std,
          tesistaNombre: expediente.tesista_nombre,
          tesistaCodigo: expediente.formato_a1_data?.tesista_codigo || currentUser.codigo_universitario,
          tesistaDni: currentUser.dni,
          escuela: expediente.escuela_profesional,
          titulo: expediente.titulo,
          asesorNombre: expediente.asesor_nombre,
          petitorio: futPetitorio
        });
        if (!gen.ok || !gen.url) {
          emitAppToast({ title: 'Error generando FUT', message: gen.error || 'Error', variant: 'warning' });
          return;
        }
        futUrl = gen.url;
        futFilename = gen.filename;
        futHash = gen.hashSha256 || '';
      }

      let mpStd = `FUT-${expediente.codigo_std || expediente.codigo_proyecto_institucional || expediente.id}`;
      try {
        const mpRes = await proyectosApi.ingresarMesaPartes({
          expediente_id: expediente.id,
          tipo_tramite: 'FUT_DESIGNACION_JURADO',
          dni_remitente: currentUser.dni || '00000000',
          remitente_nombre: currentUser.nombre,
          asunto: futPetitorio,
          archivos: [
            {
              tipo_documento: 'FUT_DESIGNACION_JURADO',
              nombre_archivo: futFilename || `FUT_Jurado_${expediente.codigo_proyecto_institucional || expediente.id}.pdf`,
              archivo_url: futUrl
            }
          ]
        });
        if (mpRes?.codigo_std) mpStd = mpRes.codigo_std;
      } catch {
        // Fallback local si backend no responde
      }
      try {
        dbService.solicitarJuradoMesaPartesSTD(expediente.id, futPetitorio, {
          url: futUrl,
          filename: futFilename,
          hashSha256: futHash,
          codigoFut: mpStd
        });
      } catch {
        // Sincronizado con PostgreSQL
      }
      setShowFutForm(false);
      setFutPdfFile(null);
      emitAppToast({ title: 'FUT Ingresado en Mesa de Partes (STD)', message: 'Solicitud registrada.', variant: 'success' });
      await loadDetalle();
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Candado Reglamentario', message: err?.message || 'Error', variant: 'warning' });
    } finally {
      setIsSendingFut(false);
    }
  };

  const handleSubirAutorizacionRepo = () => {
    try {
      dbService.solicitarInclusionRepositorioTesista(expediente.id, {
        archivo_tesis_final_url: `/uploads/${archivoAutorizacionRepo}`,
        autorizacion_acceso_abierto: true,
        tipo_publicacion_repositorio: 'ACCESO_ABIERTO',
        licencia: 'CC BY-NC-ND 4.0',
        orcid: orcidInput.trim() || '0000-0002-1825-0097',
        resumen_es: expediente.resumen || 'Tesis científica aprobada UNDC.',
        abstract_en: 'Approved scientific research thesis UNDC.',
        palabras_clave: ['Investigación', 'Ingeniería', 'UNDC'],
        canal: 'Mesa de Partes',
        fecha_solicitud: new Date().toISOString().substring(0, 10)
      });
      emitAppToast({ title: 'Autorización Enviada', message: 'Notificada a Unidad de Investigación.', variant: 'success' });
      await_refresh();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    }
  };

  const await_refresh = () => {
    void loadDetalle();
    onRefresh?.();
  };

  const ficha = detalle?.ficha_tecnica;
  const tramite = detalle?.datos_tramite;
  const autores: AutorDetalleItem[] = detalle?.autores || [
    {
      id: 'fallback-a1',
      orden: 1,
      rol_autor: 'AUTOR_PRINCIPAL',
      apellido_paterno: '-',
      apellido_materno: '-',
      nombres: expediente.tesista_nombre,
      escuela_nombre: expediente.escuela_profesional
    }
  ];
  const asesores: AsesorDetalleItem[] = detalle?.asesores || [
    {
      id: 'fallback-as1',
      rol_asesor: 'ASESOR',
      estado_designacion: expediente.resolucion_asesor_nro ? 'DESIGNADO_RD' : 'PROPUESTO',
      resolucion_nro: expediente.resolucion_asesor_nro,
      apellido_paterno: '-',
      apellido_materno: '-',
      nombres: expediente.asesor_nombre
    }
  ];
  const fases: ProyectoFaseItem[] = detalle?.fases || [];

  const canUploadInFase = (fase: ProyectoFaseItem): boolean => {
    if (fase.archivo_bloqueado) return false;
    if (!['EN_PROCESO', 'OBSERVADO'].includes(fase.estado_fase)) return false;
    if (!turnoActual.esTurnoUsuario && !matchesRol('SISTEMA', currentUser.rol)) return false;
    if (fase.codigo_fase === 'ASIGNAR_Y_EVALUAR_JURADO' && isTesista && fase.estado_fase !== 'OBSERVADO') {
      return false;
    }
    return isTesista || matchesRol('Unidad de Investigación', currentUser.rol) || matchesRol('Mesa de Partes (STD)', currentUser.rol);
  };

  const canApproveFase = (fase: ProyectoFaseItem): { allowed: boolean; label: string } => {
    if (!['EN_PROCESO', 'OBSERVADO'].includes(fase.estado_fase)) return { allowed: false, label: '' };
    if (!turnoActual.esTurnoUsuario && !matchesRol('SISTEMA', currentUser.rol)) {
      return { allowed: false, label: '' };
    }
    const r = currentUser.rol;
    switch (fase.codigo_fase) {
      case 'VERIFICAR_REQUISITOS':
        return {
          allowed: matchesRol('Unidad de Investigación', r),
          label: 'Aprobar Requisitos y Habilitar Anteproyecto'
        };
      case 'PRESENTACION_ANTEPROYECTO':
        return {
          allowed: matchesRol('Asesor / Coasesor', r) || matchesRol('Unidad de Investigación', r),
          label: 'Otorgar V°B° y Pasar a Asignar y Evaluar Jurado'
        };
      case 'ASIGNAR_Y_EVALUAR_JURADO':
        return {
          allowed:
            (matchesRol('Jurado Evaluador', r) ||
              matchesRol('Decanato', r) ||
              matchesRol('Unidad de Investigación', r)) &&
            (!expConDetalle.estado_eleccion_jurado ||
              expConDetalle.estado_eleccion_jurado === 'NO_INICIADO' ||
              expConDetalle.estado_eleccion_jurado === 'JURADO_DESIGNADO'),
          label: 'Aprobar Anteproyecto por Jurado y Pasar a Informes'
        };
      case 'INFORMES_PARCIALES':
        return {
          allowed: matchesRol('Asesor / Coasesor', r) || matchesRol('Unidad de Investigación', r),
          label: 'Aprobar Informes Parciales y Habilitar Informe Final'
        };
      case 'INFORME_FINAL':
        return {
          allowed: matchesRol('Jurado Evaluador', r) || matchesRol('Decanato', r) || matchesRol('Unidad de Investigación', r),
          label: 'Aprobar Aptitud y Pasar a Sustentación'
        };
      case 'SUSTENTACION':
        return {
          allowed: matchesRol('Jurado Evaluador', r) || matchesRol('Unidad de Investigación', r),
          label: 'Registrar Defensa Pública y Pasar a Repositorio'
        };
      case 'CIERRE_REPOSITORIO':
        return {
          allowed: matchesRol('Biblioteca Central', r) || matchesRol('Unidad de Investigación', r),
          label: 'Concluir Trámite de Titulación'
        };
      default:
        return { allowed: false, label: '' };
    }
  };

  const renderFaseExtras = (fase: ProyectoFaseItem) => {
    switch (fase.codigo_fase) {
      case 'VERIFICAR_REQUISITOS':
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <ChecklistRequisitosEtapa1Panel
              expediente={expConDetalle}
              currentUser={currentUser}
              onOpenMesaPartes={onOpenMesaPartes}
              onChecklistChange={() => {
                void loadDetalle();
                onRefresh?.();
              }}
            />
          </div>
        );

      case 'PRESENTACION_ANTEPROYECTO': {
        const futData = expediente.solicitud_jurado_fut_data;
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            {fase.archivo_bloqueado && fase.estado_fase !== 'OBSERVADO' && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-rose-900 dark:text-rose-200 font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  Documento inmutable: El Anteproyecto fue enviado oficialmente y bloqueado (HTTP 409 ante reemplazos).
                </span>
              </div>
            )}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">FUT Solicitud de Jurado / V°B° Asesor</p>
                <p className="font-bold">
                  {futData
                    ? `${futData.codigo_fut} — ${futData.derivado_a_ui ? 'Derivado a Unidad de Investigación' : 'En Mesa de Partes (STD)'}`
                    : expediente.vbo_asesor_proyecto?.emitido
                    ? 'V°B° de Asesor emitido — Listo para envío'
                    : 'Suba su Anteproyecto PDF para revisión y V°B° del Asesor'}
                </p>
              </div>
              {isTesista && expediente.vbo_asesor_proyecto?.emitido && !futData?.archivo_pdf_url && (
                <button
                  type="button"
                  onClick={() => setShowFutForm(v => !v)}
                  className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[11px] inline-flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Presentar FUT Jurado</span>
                </button>
              )}
            </div>
            {showFutForm && (
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 space-y-2">
                <textarea
                  rows={2}
                  value={futPetitorio}
                  onChange={e => setFutPetitorio(e.target.value)}
                  className="w-full p-2 rounded border border-slate-300 bg-white text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={e => setFutPdfFile(e.target.files?.[0] || null)}
                    className="text-[11px]"
                  />
                  <button
                    type="button"
                    disabled={isSendingFut}
                    onClick={handlePresentarFutFase2}
                    className="px-3 py-1.5 rounded bg-[#0b5394] text-white font-bold text-xs"
                  >
                    {isSendingFut ? 'Enviando FUT...' : 'Ingresar FUT en STD'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'ASIGNAR_Y_EVALUAR_JURADO':
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            <p>
              <strong>Resolución de Jurado Evaluador:</strong>{' '}
              <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                {tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro || jurado?.resolucion_jurado || 'Pendiente de propuesta por Comité / RD Decanato'}
              </span>
            </p>
            {jurado && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">PRESIDENTE</span>
                  <p className="font-bold">{jurado.presidente_nombre}</p>
                  <p className="text-[11px] font-semibold text-[#0b5394]">{jurado.dictamen_presidente || 'PENDIENTE'}</p>
                </div>
                <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">SECRETARIO</span>
                  <p className="font-bold">{jurado.secretario_nombre}</p>
                  <p className="text-[11px] font-semibold text-[#0b5394]">{jurado.dictamen_secretario || 'PENDIENTE'}</p>
                </div>
                <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">VOCAL</span>
                  <p className="font-bold">{jurado.vocal_nombre}</p>
                  <p className="text-[11px] font-semibold text-[#0b5394]">{jurado.dictamen_vocal || 'PENDIENTE'}</p>
                </div>
              </div>
            )}
            {isTesista && permSubsanarProy.permitido && (
              <div className="p-3 rounded border border-amber-300 bg-amber-50 space-y-2">
                <p className="font-bold text-amber-900">Subsanar Observaciones del Jurado</p>
                <textarea
                  rows={2}
                  value={descargoSubsanacion}
                  onChange={e => setDescargoSubsanacion(e.target.value)}
                  className="w-full p-2 rounded border border-amber-300 bg-white text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={e => setSubsanacionFile(e.target.files?.[0] || null)}
                    className="text-[11px]"
                  />
                  <button
                    type="button"
                    disabled={isUploadingSubsanacion || !subsanacionFile}
                    onClick={handleSubsanarAnteproyecto}
                    className="px-3 py-1.5 bg-[#0b5394] text-white font-bold rounded text-xs disabled:opacity-45"
                  >
                    {isUploadingSubsanacion ? 'Subiendo...' : 'Enviar Subsanación'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );

      case 'INFORMES_PARCIALES':
        return (
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            {[1, 2, 3].map(num => {
              const inf = informes.find(i => i.numero_informe === num);
              const tieneArchivo = Boolean(inf?.archivo_url);
              const conf = inf?.conformidad_asesor || 'PENDIENTE';
              const badge =
                conf === 'APROBADO'
                  ? { label: 'APROBADO', cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' }
                  : conf === 'OBSERVADO'
                  ? { label: 'OBSERVADO', cls: 'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' }
                  : tieneArchivo
                  ? { label: 'EN REVISIÓN (ASESOR)', cls: 'bg-blue-100 text-[#0b5394] border border-blue-200 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-800' }
                  : { label: 'PENDIENTE DE CARGA', cls: 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' };
              return (
                <div key={num} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white">Informe Parcial N° {num} ({num * 90} días)</p>
                    <p className="text-[11px] text-slate-500">
                      {inf?.comentarios_asesor || (tieneArchivo ? `Archivo cargado: ${inf?.nombre_archivo || 'Informe_Parcial.pdf'}` : 'Aún no se ha subido este informe')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {tieneArchivo && isRealPdfUrl(inf?.archivo_url) && (
                      <button
                        type="button"
                        onClick={() => void openRealPdfInNewTab(inf!.archivo_url!)}
                        className="px-2 py-0.5 rounded border border-blue-200 bg-blue-50 text-[#0b5394] hover:bg-blue-100 font-bold text-[10px]"
                      >
                        Ver PDF
                      </button>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'INFORME_FINAL': {
        const tieneVboFinal = Boolean(expConDetalle.vbo_asesor_informe_final?.emitido);
        const esApto = sust?.aptitud_jurado === 'APTO';
        const pagoOk = Boolean(sust?.pago_tasas_validado);
        const tieneVoucherPendiente = Boolean(sust?.comprobante_pago && !pagoOk);
        const solicitudEnviada =
          Boolean((sust as any)?.solicitud_sustentacion_enviada) ||
          expConDetalle.subactividad_etapa5 === 'RESOLUCION_PROGRAMACION_SUSTENTACION';
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold uppercase text-slate-400">V°B° Asesor</p>
                <p className={`font-bold mt-0.5 ${tieneVboFinal ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}`}>
                  {tieneVboFinal ? 'OTORGADO' : 'PENDIENTE'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold uppercase text-slate-400">Dictamen de Aptitud</p>
                <p className={`font-bold mt-0.5 ${esApto ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}`}>
                  {sust?.aptitud_jurado || 'PENDIENTE'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold uppercase text-slate-400">Pago Tasas TUPA N° 401</p>
                <p
                  className={`font-bold mt-0.5 ${
                    pagoOk
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : tieneVoucherPendiente
                      ? 'text-blue-700 dark:text-sky-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {pagoOk
                    ? `APROBADO (${sust?.comprobante_pago?.numero_operacion || 'TUPA'})`
                    : tieneVoucherPendiente
                    ? `EN VALIDACIÓN — TESORERÍA (${sust?.comprobante_pago?.numero_operacion})`
                    : 'PENDIENTE DE PAGO'}
                </p>
              </div>
            </div>

            {esApto && !pagoOk && !tieneVoucherPendiente && isTesista && (
              <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/20 space-y-2.5">
                <p className="font-bold text-[#0b5394] dark:text-sky-300">
                  Paso 1: Registrar Comprobante de Pago TUPA N° 401 (S/. 450.00)
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Ingresa el N° de operación de tu voucher. Primero será validado por <strong>Contabilidad / Tesorería</strong>; una vez aprobado, se habilitará el botón para solicitar tu sustentación.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={voucherOpInput}
                    onChange={e => setVoucherOpInput(e.target.value)}
                    placeholder="N° Operación Banco de la Nación"
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs w-56"
                  />
                  <button
                    type="button"
                    disabled={savingVoucher || !voucherOpInput.trim()}
                    onClick={() => {
                      setSavingVoucher(true);
                      try {
                        const res = dbService.registrarComprobantePagoTesista(expConDetalle.id, {
                          numeroOperacion: voucherOpInput.trim(),
                          monto: 450,
                          fechaPago: new Date().toISOString().slice(0, 10),
                          archivoVoucher: `Voucher_TUPA_401_${voucherOpInput.trim()}.pdf`
                        });
                        if (!res.ok) {
                          emitAppToast({ title: 'No se pudo registrar el voucher', message: res.error || 'Error', variant: 'warning' });
                        } else {
                          emitAppToast({
                            title: 'Voucher enviado a Contabilidad / Tesorería',
                            message: 'Espera la aprobación del pago para habilitar la Solicitud de Sustentación.',
                            variant: 'success'
                          });
                          onRefresh?.();
                          void loadDetalle();
                        }
                      } catch (err: any) {
                        emitAppToast({ title: 'Error', message: err?.message || 'No se pudo registrar el pago.', variant: 'warning' });
                      } finally {
                        setSavingVoucher(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs disabled:opacity-50"
                  >
                    {savingVoucher ? 'Enviando...' : 'Enviar Voucher a Tesorería'}
                  </button>
                </div>
              </div>
            )}

            {tieneVoucherPendiente && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold">
                Comprobante Op. N° <span className="font-mono">{sust?.comprobante_pago?.numero_operacion}</span> en revisión por <strong>Contabilidad / Tesorería</strong>. Una vez aprobado el pago se habilitará la Solicitud de Sustentación.
              </div>
            )}

            {pagoOk && !solicitudEnviada && isTesista && (() => {
              const tieneFutSust =
                dbService
                  .getTramitesMesaPartes()
                  .some(t => t.expediente_id === expConDetalle.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION') ||
                Boolean(
                  detalle?.fases?.some(
                    f =>
                      f.codigo_fase === 'INFORME_FINAL' &&
                      (f.documentos || []).some(d => String(d.tipo_documento || '').includes('FUT_FECHA_SUSTENTACION'))
                  )
                );
              return (
                <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20 space-y-2.5">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                    Paso 2: Pago Aprobado por Tesorería — Adjuntar F.U.T. y Solicitar Sustentación
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {tieneFutSust
                      ? 'F.U.T. de sustentación adjuntado correctamente. Ya puedes enviar tu solicitud formal a Decanato.'
                      : 'Primero debes adjuntar el F.U.T. firmado de Fecha y Hora de Sustentación (PDF) por Mesa de Partes Virtual para habilitar el envío a Decanato.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenMesaPartes && (
                      <button
                        type="button"
                        onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_FECHA_SUSTENTACION')}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs"
                      >
                        {tieneFutSust ? 'Ver / Reenviar F.U.T. en Mesa de Partes' : '1. Adjuntar F.U.T. en Mesa de Partes (PDF)'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingVoucher || !tieneFutSust}
                      onClick={() => {
                        setSavingVoucher(true);
                        try {
                          const res = dbService.enviarSolicitudSustentacionTesista(expConDetalle.id, tieneFutSust);
                          if (!res.ok) {
                            emitAppToast({ title: 'Documento requerido', message: res.error || 'Adjunte el F.U.T. primero.', variant: 'warning' });
                          } else {
                            emitAppToast({
                              title: 'Solicitud de Sustentación enviada',
                              message: 'El expediente pasó a Decanato para emitir la RD de Sustentación.',
                              variant: 'success'
                            });
                            onRefresh?.();
                            void loadDetalle();
                          }
                        } finally {
                          setSavingVoucher(false);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#146c43] hover:bg-[#105736] text-white font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      2. Enviar Solicitud de Sustentación
                    </button>
                  </div>
                </div>
              );
            })()}

            {pagoOk && solicitudEnviada && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold">
                Pago TUPA aprobado por Tesorería y Solicitud de Sustentación enviada. Expediente en bandeja de <strong>Decanato</strong> para firma de la RD de Sustentación.
              </div>
            )}
          </div>
        );
      }

      case 'CIERRE_REPOSITORIO': {
        const sellos = Object.keys(ANEXO9_DEPENDENCIA_ROLES) as SelloDependenciaAnexo9['dependencia_id'][];
        const solicitudRepoEnviada = Boolean(expConDetalle.solicitud_repositorio_data);
        const publicadaBib = Boolean(expConDetalle.constancia_repositorio_data || sust?.constancia_repositorio_url);
        const concluido = expConDetalle.estado_expediente === 'CONCLUIDO';
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            {concluido ? (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold">
                ¡Proceso de Titulación CONCLUIDO al 100%! Constancia de Repositorio y Constancia de Entrega Final emitidas.
              </div>
            ) : publicadaBib ? (
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[#0b5394] dark:text-sky-300 font-semibold">
                Tesis publicada en el Repositorio Institucional por <strong>Biblioteca Central</strong>. En bandeja de <strong>Unidad de Investigación</strong> para emitir la Constancia de Entrega Final.
              </div>
            ) : solicitudRepoEnviada ? (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold">
                Autorización y solicitud de Repositorio enviadas (ORCID: <span className="font-mono">{expConDetalle.solicitud_repositorio_data?.orcid}</span>). Ahora corresponde a <strong>Biblioteca Central</strong> publicar la tesis y emitir la Constancia de Repositorio.
              </div>
            ) : isTesista ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={orcidInput}
                  onChange={e => setOrcidInput(e.target.value)}
                  placeholder="ORCID"
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono w-40"
                />
                <input
                  type="text"
                  value={archivoAutorizacionRepo}
                  onChange={e => setArchivoAutorizacionRepo(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono w-56"
                />
                <button
                  type="button"
                  disabled={!permSolicitarRepo.permitido}
                  onClick={handleSubirAutorizacionRepo}
                  className="px-3 py-1.5 bg-[#0b5394] text-white font-bold rounded text-xs disabled:opacity-45"
                >
                  Enviar Autorización Repositorio
                </button>
              </div>
            ) : null}
            {!permSolicitarRepo.permitido && isTesista && <CandadoAccionAlert permiso={permSolicitarRepo} />}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sellos.map(depId => {
                const an9 = dbService.getAnexo9NoAdeudo(expediente.id);
                const firmado = Boolean(an9[depId]);
                return (
                  <div
                    key={depId}
                    className={`p-2 rounded border text-[11px] ${
                      firmado ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <p className="font-bold truncate">{depId.replace('_', ' ').toUpperCase()}</p>
                    <p className="text-[10px]">{firmado ? '✓ Sello Conforme' : 'Pendiente'}</p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-300 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>VOLVER AL LISTADO</span>
          </button>
        )}
        {ficha && (
          <span className="px-3 py-1 rounded-full bg-[#0b5394] text-white font-mono text-xs font-black">
            {ficha.codigo} • {ficha.estado_actual.replace(/_/g, ' ')}
          </span>
        )}
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <Stepper
          currentStage={expediente.etapa_actual}
          codigoExpediente={ficha?.codigo || expediente.codigo_std}
          expediente={expediente}
          onSelectStage={stage => {
            const stageMap: Record<number, string> = {
              1: 'VERIFICAR_REQUISITOS',
              2: 'PRESENTACION_ANTEPROYECTO',
              3: 'ASIGNAR_Y_EVALUAR_JURADO',
              4: 'INFORMES_PARCIALES',
              5: 'INFORME_FINAL',
              6: 'SUSTENTACION',
              7: 'CIERRE_REPOSITORIO'
            };
            const target = fases.find(f => f.codigo_fase === stageMap[stage]);
            if (target) setActiveFaseDrawer(target);
          }}
        />
      </div>

      <TurnoEstadoBanner currentUser={currentUser} expediente={expConDetalle} jurado={jurado} informes={informes} sust={sust} />

      {(tramiteObservadoMp || expConDetalle.estado_std_etapa1 === 'OBSERVADO_STD') && (
        <div className="p-4 rounded-xl border-2 border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-black uppercase">
                Trámite OBSERVADO en Mesa de Partes ({tramiteObservadoMp?.codigo_std || expConDetalle.codigo_tramite_std_externo || 'STD'})
              </p>
              <p className="mt-0.5">
                {tramiteObservadoMp?.motivo_observacion || expConDetalle.observacion_std_etapa1 || 'Subsanar los requisitos observados manteniendo el mismo código STD.'}
              </p>
            </div>
          </div>
          {isTesista && onOpenMesaPartes && (
            <button
              type="button"
              onClick={() =>
                onOpenMesaPartes(
                  expediente.id,
                  tramiteObservadoMp?.tipo_tramite || 'FUT_DESIGNACION_ASESOR',
                  tramiteObservadoMp?.id
                )
              }
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Subsanar en Mesa de Partes Virtual</span>
            </button>
          )}
        </div>
      )}

      {loadingDetalle && !detalle ? (
        <div className="p-10 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-[#0b5394]" />
          <span>Cargando expediente...</span>
        </div>
      ) : (
        <>
          {/* SECCIÓN 1 — FICHA TÉCNICA COMPLETA */}
          <section className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
            <div className="bg-[#0b5394] text-white px-4 py-2.5 font-black text-xs tracking-wide uppercase flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>DETALLES DEL PROYECTO — FICHA TÉCNICA</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] bg-emerald-500/20 text-emerald-100 border border-emerald-300/40 px-2 py-0.5 rounded font-bold">
                  Originalidad: {ficha?.originalidad_porcentaje ?? Number(Math.max(0, 100 - (ficha?.similitud_porcentaje ?? 0)).toFixed(1))}% ({ficha?.similitud_porcentaje ?? 0}% Sim.)
                </span>
                <span className="font-mono text-[11px] bg-white/15 px-2.5 py-0.5 rounded">
                  {ficha?.codigo || expediente.codigo_proyecto_institucional || expediente.codigo_std}
                </span>
              </div>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="md:col-span-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Título de la Investigación</span>
                <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                  {ficha?.titulo || expediente.titulo}
                </p>
              </div>

              <div className="md:col-span-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Resumen</span>
                <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {ficha?.resumen || expediente.resumen || 'No registrado'}
                </p>
              </div>

              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Objetivo General</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                    {ficha?.objetivo_general || expediente.objetivos || 'No registrado'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Objetivos Específicos</span>
                  <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                    {ficha?.objetivos_especificos || expediente.problema || 'No registrado'}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Código Institucional / Trámite STD</span>
                <p className="font-mono font-bold text-[#0b5394] dark:text-sky-300 mt-0.5">
                  {ficha?.codigo || expediente.codigo_proyecto_institucional || 'En asignación'} •{' '}
                  {ficha?.codigo_tramite_std_externo ||
                    expediente.codigo_tramite_std_externo ||
                    (expediente.requiere_checklist_etapa1 ? 'Pendiente de Mesa de Partes Virtual' : ficha?.codigo_std || expediente.codigo_std || 'Sin STD')}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Tipo de Proyecto</span>
                <p className="font-semibold mt-0.5">{ficha?.tipo_proyecto || expediente.modalidad_titulacion || 'Tesis'}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Escuela Profesional</span>
                <p className="font-semibold mt-0.5">{ficha?.escuela_profesional || expediente.escuela_profesional}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Tipo de Diseño
                  {ficha?.tipo_diseno_ayuda && <TooltipAyuda titulo={ficha.tipo_diseno} texto={ficha.tipo_diseno_ayuda} />}
                </span>
                <p className="font-semibold mt-0.5">{ficha?.tipo_diseno || 'Tecnológica Innovadora Total'}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Tipo de Investigación
                  {ficha?.tipo_investigacion_ayuda && (
                    <TooltipAyuda titulo={ficha.tipo_investigacion} texto={ficha.tipo_investigacion_ayuda} />
                  )}
                </span>
                <p className="font-semibold mt-0.5">{ficha?.tipo_investigacion || 'Investigación Aplicada'}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Duración / Inicio</span>
                <p className="font-semibold mt-0.5">
                  {ficha?.duracion_meses || 12} meses • Inicio: {ficha?.fecha_inicio || expediente.fecha_creacion}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Área de Investigación</span>
                <p className="font-semibold mt-0.5">
                  {ficha?.area_codigo ? `${ficha.area_codigo} — ` : ''}
                  {ficha?.area_nombre || 'Ingeniería y Tecnología'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Línea de Investigación</span>
                <p className="font-semibold mt-0.5">
                  {ficha?.linea_codigo ? `${ficha.linea_codigo} — ` : ''}
                  {ficha?.linea_nombre || expediente.linea_investigacion}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Sublínea de Investigación</span>
                <p className="font-semibold mt-0.5">
                  {ficha?.sublinea_codigo ? `${ficha.sublinea_codigo} — ` : ''}
                  {ficha?.sublinea_nombre || expediente.sublinea_investigacion || 'No especificada'}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Tipo de Financiamiento</span>
                <p className="font-semibold mt-0.5">{ficha?.tipo_financiamiento || 'Autofinanciado'}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Monto de Financiamiento</span>
                <p className="font-mono font-semibold mt-0.5">
                  {ficha?.monto_financiamiento !== null && ficha?.monto_financiamiento !== undefined
                    ? `S/ ${Number(ficha.monto_financiamiento).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`
                    : 'No aplica / S/ 0.00'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Código Radar de Pertinencia</span>
                <p className="font-mono font-semibold mt-0.5">
                  {ficha?.codigo_publicacion || expediente.radar_codigo_publicacion || 'No vinculado'}
                </p>
              </div>
            </div>
          </section>

          {/* SECCIÓN 2 — DATOS DEL TRÁMITE */}
          <section className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
            <div className="bg-[#0b5394] text-white px-4 py-2.5 font-black text-xs tracking-wide uppercase flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>DATOS DEL TRÁMITE</span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Archivo Final del Trámite</span>
                {tramite?.archivo_final_url && isRealPdfUrl(tramite.archivo_final_url) ? (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc(
                        'CONSTANCIA_ENTREGA_FINAL',
                        expediente,
                        tramite.archivo_final_url,
                        `Tesis_Final_${ficha?.codigo || expediente.codigo_std}.pdf`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b5394] text-white font-bold text-[11px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver Documento Final PDF</span>
                  </button>
                ) : (
                  <p className="font-semibold text-slate-500">No disponible</p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Calificación Final del Trámite</span>
                {tramite?.calificacion_final !== null && tramite?.calificacion_final !== undefined ? (
                  <p className="font-black text-emerald-700 dark:text-emerald-300 text-sm">
                    {tramite.calificacion_final} / 20{' '}
                    {tramite.calificacion_cualitativa ? `(${tramite.calificacion_cualitativa})` : ''}
                  </p>
                ) : (
                  <p className="font-semibold text-slate-500">No disponible</p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Trámite Expuesto</span>
                {tramite?.tramite_expuesto ? (
                  <p className="font-bold text-emerald-700 dark:text-emerald-300">
                    Sí — Sustentación Pública Realizada
                  </p>
                ) : (
                  <p className="font-semibold text-slate-500">No disponible</p>
                )}
              </div>

              <div className="sm:col-span-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                {(tramite?.formato_f1_url || ficha?.formato_f1_url) && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadRealPdf(
                        (tramite?.formato_f1_url || ficha?.formato_f1_url)!,
                        `Formato_N01_${ficha?.codigo || expediente.codigo_std}.pdf`
                      )
                    }
                    className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Formato N° 01</span>
                  </button>
                )}
                {(tramite?.resolucion_asesor_nro || expediente.resolucion_asesor_nro) && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc(
                        'RESOLUCION_ASESOR',
                        {
                          ...expediente,
                          numero_resolucion: tramite?.resolucion_asesor_nro || expediente.resolucion_asesor_nro
                        },
                        tramite?.rd_asesor_url || expediente.resolucion_asesor_data?.archivo_pdf_url,
                        `RD_Asesor_${ficha?.codigo || expediente.codigo_std}.pdf`
                      )
                    }
                    className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>RD Asesor ({tramite?.resolucion_asesor_nro || expediente.resolucion_asesor_nro})</span>
                  </button>
                )}
                {(tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro) && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc(
                        'RESOLUCION_JURADOS',
                        {
                          ...expediente,
                          numero_resolucion: tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro
                        },
                        tramite?.rd_jurado_url || expediente.resolucion_jurados_data?.archivo_pdf_url,
                        `RD_Jurado_${ficha?.codigo || expediente.codigo_std}.pdf`
                      )
                    }
                    className="px-3 py-1.5 rounded bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-[11px] inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>RD Jurado ({tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro})</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* SECCIÓN 3 — TABLAS AUTORES Y ASESOR DEL PROYECTO */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Tabla Autores del Proyecto */}
            <section className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
              <div className="bg-[#0b5394] text-white px-4 py-2.5 font-black text-xs tracking-wide uppercase flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>AUTORES DEL PROYECTO</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase text-slate-500">
                      <th className="py-2 px-3 font-black">N°</th>
                      <th className="py-2 px-3 font-black">Apellido Paterno</th>
                      <th className="py-2 px-3 font-black">Apellido Materno</th>
                      <th className="py-2 px-3 font-black">Nombres</th>
                      <th className="py-2 px-3 font-black text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {autores.map((a, idx) => (
                      <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold">{a.apellido_paterno}</td>
                        <td className="py-2.5 px-3 font-semibold">{a.apellido_materno}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{a.nombres}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPersonaDetalleModal({ tipo: 'AUTOR', data: a })}
                            className="px-2.5 py-1 rounded bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Detalles</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Tabla Asesor del Proyecto */}
            <section className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
              <div className="bg-[#0b5394] text-white px-4 py-2.5 font-black text-xs tracking-wide uppercase flex items-center gap-2">
                <UserCheck className="w-4 h-4" />
                <span>ASESOR DEL PROYECTO</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase text-slate-500">
                      <th className="py-2 px-3 font-black">N°</th>
                      <th className="py-2 px-3 font-black">Apellido Paterno</th>
                      <th className="py-2 px-3 font-black">Apellido Materno</th>
                      <th className="py-2 px-3 font-black">Nombres</th>
                      <th className="py-2 px-3 font-black text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {asesores.map((as, idx) => (
                      <tr key={as.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold">{as.apellido_paterno}</td>
                        <td className="py-2.5 px-3 font-semibold">{as.apellido_materno}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {as.nombres}
                          <span className="ml-1.5 text-[10px] font-normal text-slate-500">({as.rol_asesor})</span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPersonaDetalleModal({ tipo: 'ASESOR', data: as })}
                            className="px-2.5 py-1 rounded bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Detalles</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* SECCIÓN 4 — FASES DEL PROYECTO (HISTORIAL CRONOLÓGICO) */}
          <section className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
            <div className="bg-[#0b5394] text-white px-4 py-2.5 font-black text-xs tracking-wide uppercase flex items-center gap-2">
              <Award className="w-4 h-4" />
              <span>FASES DEL PROYECTO — TRAZABILIDAD Y PLAZOS</span>
            </div>

            <div className="p-4 space-y-3">
              {fases.map(fase => {
                const badgeClass = ESTADO_FASE_BADGE[fase.estado_fase] || ESTADO_FASE_BADGE.PENDIENTE;
                const fechaRegLabel = fase.fecha_registro
                  ? new Date(fase.fecha_registro).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                  : 'Pendiente de inicio';
                const fechaCierreLabel = fase.fecha_cierre
                  ? new Date(fase.fecha_cierre).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                  : null;

                return (
                  <div
                    key={fase.id}
                    className={`rounded-xl border p-4 transition-all space-y-2.5 ${
                      fase.estado_fase === 'EN_PROCESO'
                        ? 'border-[#0b5394] bg-blue-50/20 dark:bg-blue-950/15 shadow-xs'
                        : fase.estado_fase === 'APROBADO'
                        ? 'border-emerald-200 bg-emerald-50/20 dark:border-emerald-900/60 dark:bg-emerald-950/10'
                        : fase.estado_fase === 'OBSERVADO'
                        ? 'border-amber-300 bg-amber-50/30 dark:bg-amber-950/15'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {fase.estado_fase === 'APROBADO' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-[#0b5394] dark:text-sky-400 shrink-0" />
                          )}
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase">
                            {fase.orden}. {fase.nombre_fase}
                          </h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${badgeClass}`}>
                            {fase.estado_fase.replace('_', ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px] font-bold">
                            Plazo: {fase.plazo_dias_habiles} días hábiles
                          </span>
                          {fase.archivo_bloqueado && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 font-bold text-[10px] inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Archivo Inmutable</span>
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {fase.descripcion_institucional}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#0b5394]" />
                            <strong>Registro:</strong> {fechaRegLabel}
                          </span>
                          {fechaCierreLabel && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <strong>Cierre:</strong> {fechaCierreLabel}
                            </span>
                          )}
                          {fase.documentos.length > 0 && (
                            <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                              {fase.documentos.length} archivo(s) adjunto(s)
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setFaseUploadFile(null);
                          setShowObsBox(false);
                          setActiveFaseDrawer(fase);
                        }}
                        className="px-3.5 py-2 bg-[#0b5394] hover:bg-[#083e70] text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detalles</span>
                      </button>
                    </div>

                    {/* Alerta roja obligatoria en Presentación de Anteproyecto */}
                    {fase.advertencia_critica && (
                      <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <p className="font-bold leading-relaxed">{fase.advertencia_critica}</p>
                      </div>
                    )}

                    {fase.observaciones && (
                      <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                        <strong>Observación registrada:</strong> {fase.observaciones}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* MODAL DETALLES DE AUTOR / ASESOR */}
      {personaDetalleModal && (
        <div
          className="fixed inset-0 z-[9996] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPersonaDetalleModal(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <h4 className="font-black text-xs uppercase tracking-wider">
                {personaDetalleModal.tipo === 'AUTOR' ? 'Detalles del Autor' : 'Detalles del Asesor'}
              </h4>
              <button type="button" onClick={() => setPersonaDetalleModal(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 dark:text-slate-200">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Nombre Completo</span>
                <p className="font-black text-sm text-slate-900 dark:text-white mt-0.5">
                  {personaDetalleModal.data.nombres} {personaDetalleModal.data.apellido_paterno}{' '}
                  {personaDetalleModal.data.apellido_materno}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Correo Electrónico
                  </span>
                  <p className="font-semibold mt-0.5 break-all">{personaDetalleModal.data.email || 'No registrado'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Celular
                  </span>
                  <p className="font-mono font-semibold mt-0.5">{personaDetalleModal.data.celular || 'No registrado'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">DNI</span>
                  <p className="font-mono font-semibold mt-0.5">{personaDetalleModal.data.dni || 'No registrado'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">ORCID</span>
                  <p className="font-mono font-semibold mt-0.5">{personaDetalleModal.data.orcid || 'No registrado'}</p>
                </div>
              </div>

              {personaDetalleModal.tipo === 'AUTOR' ? (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p>
                    <strong>Código Universitario:</strong>{' '}
                    {(personaDetalleModal.data as AutorDetalleItem).codigo_universitario || 'No registrado'}
                  </p>
                  <p>
                    <strong>Escuela Profesional:</strong>{' '}
                    {(personaDetalleModal.data as AutorDetalleItem).escuela_nombre || ficha?.escuela_profesional}
                  </p>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p>
                    <strong>Especialidad:</strong>{' '}
                    {(personaDetalleModal.data as AsesorDetalleItem).especialidad || 'No especificada'}
                  </p>
                  <p>
                    <strong>Categoría Docente:</strong>{' '}
                    {(personaDetalleModal.data as AsesorDetalleItem).categoria_docente || 'Principal'}
                    {(personaDetalleModal.data as AsesorDetalleItem).es_renacyt
                      ? ` • RENACYT ${(personaDetalleModal.data as AsesorDetalleItem).codigo_renacyt || ''}`
                      : ''}
                  </p>
                  <p>
                    <strong>Designación:</strong>{' '}
                    {(personaDetalleModal.data as AsesorDetalleItem).resolucion_nro ||
                      (personaDetalleModal.data as AsesorDetalleItem).estado_designacion}
                  </p>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPersonaDetalleModal(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLES DE FASE (ARCHIVOS, INMUTABILIDAD Y ACCIONES CONTROLADAS) */}
      {activeFaseDrawer && (
        <div
          className="fixed inset-0 z-[9996] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveFaseDrawer(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h4 className="font-black text-xs sm:text-sm uppercase tracking-wide">
                  Fase {activeFaseDrawer.orden}: {activeFaseDrawer.nombre_fase}
                </h4>
                <p className="text-[11px] text-blue-100">
                  Estado: {activeFaseDrawer.estado_fase} • Plazo: {activeFaseDrawer.plazo_dias_habiles} días hábiles
                </p>
              </div>
              <button type="button" onClick={() => setActiveFaseDrawer(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeFaseDrawer.descripcion_institucional}
              </p>

              {activeFaseDrawer.advertencia_critica && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="font-bold">{activeFaseDrawer.advertencia_critica}</p>
                </div>
              )}

              {activeFaseDrawer.archivo_bloqueado && (
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center gap-2.5 text-slate-800 dark:text-slate-200 font-bold">
                  <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    Archivo bloqueado e inmutable: Ya fue enviado a revisión oficial y no admite modificaciones ni eliminaciones.
                  </span>
                </div>
              )}

              {/* Documentos de esta fase */}
              <div className="space-y-2">
                <h5 className="font-black text-[11px] uppercase text-slate-500">Documentos Registrados en esta Fase</h5>
                {activeFaseDrawer.documentos.length === 0 ? (
                  <p className="text-slate-500 italic p-3 rounded border border-dashed border-slate-300 dark:border-slate-700">
                    Aún no se han cargado archivos PDF en esta fase.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeFaseDrawer.documentos.map(doc => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{doc.nombre_archivo}</p>
                          <p className="text-[10px] font-mono text-slate-500">
                            {doc.tipo_documento} • Estado: {doc.estado_documento}
                            {doc.hash_sha256 ? ` • SHA256: ${doc.hash_sha256.slice(0, 12)}...` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDoc('FORMATO_A1', expediente, doc.archivo_url, doc.nombre_archivo)}
                            className="px-2.5 py-1 rounded bg-[#0b5394] text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void downloadRealPdf(doc.archivo_url, doc.nombre_archivo)}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>Descargar</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subida habilitada solo si el rol/estado lo permite y archivo_bloqueado === false */}
              {canUploadInFase(activeFaseDrawer) && (
                <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 space-y-3">
                  <h5 className="font-black text-xs text-[#0b5394] dark:text-sky-300 uppercase">
                    Subir Documento PDF a {activeFaseDrawer.nombre_fase}
                  </h5>
                  {activeFaseDrawer.codigo_fase === 'VERIFICAR_REQUISITOS' && (
                    <div>
                      <label className="block font-bold mb-1">Tipo de Requisito</label>
                      <select
                        value={faseTipoDoc}
                        onChange={e => setFaseTipoDoc(e.target.value)}
                        className="w-full sm:w-auto px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        <option value="FUT_DESIGNACION_ASESOR">1. F.U.T. presentado (Firmado)</option>
                        <option value="FORMATO_01_FIRMADO">2. FORMATO 01 – Firmado por Asesor, Coasesor y Tesistas</option>
                        <option value="BACHILLER_O_HISTORIAL">3. Grado Académico de Bachiller y/o Historial Académico</option>
                      </select>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={e => setFaseUploadFile(e.target.files?.[0] || null)}
                      className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#0b5394] file:text-white file:font-bold"
                    />
                    <button
                      type="button"
                      disabled={busyFaseAction || !faseUploadFile}
                      onClick={() => handleUploadFasePdf(activeFaseDrawer)}
                      className="px-4 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-45"
                    >
                      {busyFaseAction ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      <span>Subir PDF</span>
                    </button>
                  </div>

                  {/* Confirmación e Inmutabilidad de Anteproyecto */}
                  {activeFaseDrawer.codigo_fase === 'PRESENTACION_ANTEPROYECTO' &&
                    activeFaseDrawer.documentos.length > 0 &&
                    isTesista && (
                      <div className="pt-2 border-t border-blue-200 dark:border-blue-800 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Al confirmar, el archivo quedará bloqueado permanentemente para revisión.
                        </span>
                        <button
                          type="button"
                          disabled={busyFaseAction}
                          onClick={() => handleConfirmarEnvioFase(activeFaseDrawer)}
                          className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Confirmar y Enviar a Revisión</span>
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Paneles complementarios por etapa */}
              {renderFaseExtras(activeFaseDrawer)}

              {/* Controles de Aprobación / Observación según rol (Regla estricta de Turno Único) */}
              {(() => {
                const perm = canApproveFase(activeFaseDrawer);
                if (!perm.allowed) {
                  if (['EN_PROCESO', 'OBSERVADO'].includes(activeFaseDrawer.estado_fase)) {
                    return (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>
                          <strong>Vista de Solo Lectura ({currentUser.rol}):</strong>{' '}
                          {turnoActual.esTurnoUsuario
                            ? 'Complete los requisitos previos de esta fase para habilitar el cierre.'
                            : `El turno actual corresponde a ${turnoActual.rolEnTurno} (${turnoActual.accionPendiente}).`}
                        </span>
                      </div>
                    );
                  }
                  return null;
                }
                return (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
                    {showObsBox && (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={observacionInput}
                          onChange={e => setObservacionInput(e.target.value)}
                          placeholder="Escriba la observación detallada para el tesista..."
                          className="w-full p-2.5 rounded-lg border border-amber-300 bg-amber-50/40 text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowObsBox(false)}
                            className="px-3 py-1.5 rounded border border-slate-300 font-bold"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={busyFaseAction}
                            onClick={() => handleAvanzarFase(activeFaseDrawer, 'OBSERVAR')}
                            className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 font-black"
                          >
                            Confirmar Observación
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {!showObsBox && (
                        <button
                          type="button"
                          disabled={busyFaseAction}
                          onClick={() => setShowObsBox(true)}
                          className="px-3.5 py-2 rounded-lg border border-amber-400 text-amber-800 hover:bg-amber-50 font-bold"
                        >
                          Observar Fase
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyFaseAction}
                        onClick={() => handleAvanzarFase(activeFaseDrawer, 'APROBAR')}
                        className="px-4 py-2 rounded-lg bg-[#146c43] hover:bg-[#105736] text-white font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45"
                      >
                        {busyFaseAction ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        <span>{perm.label}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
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

      {showAsesorModal && (
        <AsignarAsesorModal
          expediente={expConDetalle}
          isSubmitting={busyFaseAction}
          onClose={() => {
            setShowAsesorModal(false);
            setPendingApproveFase(null);
          }}
          onConfirm={handleConfirmarAsesorYAprobarFase1}
        />
      )}
    </div>
  );
};
