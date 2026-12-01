import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  FileText,
  Upload,
  Check,
  CheckCircle2,
  Clock,
  CircleDashed,
  Download,
  Award,
  User,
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
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { Stepper } from '../layout/Stepper';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { FutEditorModal } from '../common/FutEditorModal';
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
  const [futJuradoEditorOpen, setFutJuradoEditorOpen] = useState(false);
  const [pendingApproveFase, setPendingApproveFase] = useState<ProyectoFaseItem | null>(null);

  // Estados heredados para etapas posteriores
  const [archivoAutorizacionRepo, setArchivoAutorizacionRepo] = useState('Autorizacion_Repositorio_Firmada.pdf');
  const [autorizacionRepoFile, setAutorizacionRepoFile] = useState<File | null>(null);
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
  const [asesorVboObsInput, setAsesorVboObsInput] = useState('Conforme y aprobado con firma digital del asesor.');
  const [juradoAptObsInput, setJuradoAptObsInput] = useState('');
  const [juradoDefensaFecha, setJuradoDefensaFecha] = useState('2026-12-05');
  const [juradoDefensaHora, setJuradoDefensaHora] = useState('10:00 AM');
  const [juradoDefensaLugar, setJuradoDefensaLugar] = useState('Auditorio de la Facultad de Ingeniería');
  const [busyEtapa5Action, setBusyEtapa5Action] = useState(false);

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
        tipo_documento:
          fase.codigo_fase === 'PRESENTACION_ANTEPROYECTO'
            ? 'ANTEPROYECTO_PDF'
            : fase.codigo_fase === 'INFORME_FINAL'
            ? 'INFORME_FINAL'
            : faseTipoDoc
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

  const handleSubirAutorizacionRepo = async () => {
    setBusyFaseAction(true);
    try {
      let archivoUrl = expConDetalle.informe_final_url || `/uploads/${archivoAutorizacionRepo}`;
      if (autorizacionRepoFile) {
        try {
          const upRes = await proyectosApi.subirDocumentoFase(expediente.id, 'CIERRE_REPOSITORIO', {
            file: autorizacionRepoFile,
            tipo_documento: 'AUTORIZACION_REPOSITORIO'
          });
          if (upRes?.documento?.archivo_url) {
            archivoUrl = upRes.documento.archivo_url;
          }
        } catch {
          archivoUrl = URL.createObjectURL(autorizacionRepoFile);
        }
      }
      dbService.solicitarInclusionRepositorioTesista(expediente.id, {
        archivo_tesis_final_url: archivoUrl,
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
      emitAppToast({ title: 'Autorización Enviada', message: 'Remitida a Biblioteca Central / UI.', variant: 'success' });
      await_refresh();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    } finally {
      setBusyFaseAction(false);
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
    if (fase.codigo_fase === 'INFORME_FINAL' && isTesista) {
      return true;
    }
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
        const vbo = expediente.vbo_asesor_proyecto;
        const asesorLabel =
          expConDetalle.asesor_nombre ||
          (asesores[0]
            ? `${asesores[0].nombres} ${asesores[0].apellido_paterno} ${asesores[0].apellido_materno}`.trim()
            : 'Docente Asesor');
        const tieneAnteproyecto = fase.documentos.length > 0 || Boolean(expConDetalle.proyecto_url);
        const fechaRev =
          vbo?.fecha ||
          (fase.fecha_cierre
            ? new Date(fase.fecha_cierre).toLocaleDateString('es-PE')
            : null);

        if (vbo?.emitido || fase.estado_fase === 'APROBADO') {
          return (
            <div className="px-3 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-[11px] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">
                  Revisado y aprobado por el Asesor ({asesorLabel})
                  {fechaRev ? ` • ${fechaRev}` : ''}
                </p>
                {vbo?.comentarios && (
                  <p className="text-emerald-800/90 dark:text-emerald-300">{vbo.comentarios}</p>
                )}
              </div>
            </div>
          );
        }

        if (fase.estado_fase === 'OBSERVADO') {
          return (
            <div className="px-3 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">Observado por el Asesor ({asesorLabel})</p>
                {fase.observaciones && <p>{fase.observaciones}</p>}
              </div>
            </div>
          );
        }

        if (tieneAnteproyecto) {
          return (
            <div className="px-3 py-2.5 rounded-lg bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800 text-[#0b5394] dark:text-sky-200 text-[11px] flex items-center gap-2 font-semibold">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>En revisión por el Asesor ({asesorLabel}) — Pendiente de Visto Bueno (V°B°).</span>
            </div>
          );
        }

        return null;
      }

      case 'ASIGNAR_Y_EVALUAR_JURADO':
        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            {(() => {
              const tramiteFutJurado = dbService
                .getTramitesMesaPartes()
                .find(t => t.expediente_id === expConDetalle.id && t.tipo_tramite === 'FUT_DESIGNACION_JURADO');
              const estadoJurNorm = String(expConDetalle.estado_eleccion_jurado || '').toUpperCase();
              const tieneEstadoJuradoEnviado = [
                'EN_MESA_PARTES',
                'EN_UI',
                'EN_COMITE_INVESTIGACION',
                'EN_DECANATO_RD',
                'JURADO_DESIGNADO'
              ].includes(estadoJurNorm);
              const tieneFutJurado = Boolean(
                tramiteFutJurado ||
                  expConDetalle.fut_jurado_url ||
                  expConDetalle.solicitud_jurado_fut_data?.archivo_pdf_url ||
                  tieneEstadoJuradoEnviado
              );
              const tieneRdJurado = Boolean(
                tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro || jurado?.resolucion_jurado
              );
              const fase2Aprobada =
                fases.some(f => (f.codigo_fase === 'PRESENTACION_ANTEPROYECTO' || f.orden === 2) && f.estado_fase === 'APROBADO') ||
                Boolean(expConDetalle.vbo_asesor_proyecto?.emitido);

              return (
                <>
                  {isTesista && fase2Aprobada && !tieneFutJurado && !tieneRdJurado && (
                    <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2.5">
                      <p className="font-bold text-[#0b5394] dark:text-sky-300">
                        Siguiente paso: Solicitar Designación de Jurado por Mesa de Partes Virtual
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        Tu asesor ya aprobó tu anteproyecto. Descarga tu <strong>F.U.T. de Designación de Jurado</strong> (prellenado con tus datos), fírmalo e ingrésalo por <strong>Mesa de Partes Virtual</strong> para que la Unidad de Investigación designe a tus 3 jurados.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setFutJuradoEditorOpen(true)}
                          className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 border border-blue-300 dark:border-blue-700 text-[#0b5394] dark:text-sky-300 font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descargar / Editar F.U.T. de Jurado</span>
                        </button>
                        {onOpenMesaPartes && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFaseDrawer(null);
                              onOpenMesaPartes(expConDetalle.id, 'FUT_DESIGNACION_JURADO');
                            }}
                            className="px-4 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Ir a Mesa de Partes Virtual</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {tieneFutJurado && !tieneRdJurado && (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {expConDetalle.estado_eleccion_jurado === 'EN_DECANATO_RD'
                            ? 'Terna de jurados registrada — En Decanato para emisión de Resolución Decanal'
                            : expConDetalle.estado_eleccion_jurado === 'EN_UI' ||
                              expConDetalle.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
                              expConDetalle.solicitud_jurado_fut_data?.derivado_a_ui
                            ? 'F.U.T. de Jurado derivado — En Unidad de Investigación para designación de jurados'
                            : 'F.U.T. de Jurado ingresado — En revisión por Mesa de Partes (STD)'}
                        </span>
                      </p>
                      {(tramiteFutJurado?.codigo_std || expConDetalle.solicitud_jurado_fut_data?.codigo_fut) && (
                        <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                          Registro STD: {tramiteFutJurado?.codigo_std || expConDetalle.solicitud_jurado_fut_data?.codigo_fut}
                        </p>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <strong>Resolución de Jurado Evaluador:</strong>{' '}
                <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                  {tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro || jurado?.resolucion_jurado || 'Pendiente de designación por Unidad de Investigación / Decanato'}
                </span>
              </p>
              {(tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro) && (
                <button
                  type="button"
                  onClick={() =>
                    openDoc(
                      'RESOLUCION_JURADOS',
                      { ...expConDetalle, numero_resolucion: tramite?.resolucion_jurado_nro || expediente.resolucion_jurado_nro },
                      expConDetalle.resolucion_jurados_data?.archivo_pdf_url || null,
                      expConDetalle.resolucion_jurados_data?.archivo_pdf_nombre ||
                        `RD_Jurado_${expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std}.pdf`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ver RD Jurado</span>
                </button>
              )}
            </div>
            {jurado && (() => {
              const det = expConDetalle.dictamenes_detallados;
              const miembros = [
                {
                  cargo: 'PRESIDENTE',
                  nombre: jurado.presidente_nombre,
                  sentido: det?.presidente?.sentido || jurado.dictamen_presidente || 'PENDIENTE',
                  comentario: det?.presidente?.observaciones || '',
                  fecha: (det?.presidente as any)?.fecha_emision || (det?.presidente as any)?.fecha_dictamen || (det?.presidente as any)?.fecha || ''
                },
                {
                  cargo: 'SECRETARIO',
                  nombre: jurado.secretario_nombre,
                  sentido: det?.secretario?.sentido || jurado.dictamen_secretario || 'PENDIENTE',
                  comentario: det?.secretario?.observaciones || '',
                  fecha: (det?.secretario as any)?.fecha_emision || (det?.secretario as any)?.fecha_dictamen || (det?.secretario as any)?.fecha || ''
                },
                {
                  cargo: 'VOCAL',
                  nombre: jurado.vocal_nombre,
                  sentido: det?.vocal?.sentido || jurado.dictamen_vocal || 'PENDIENTE',
                  comentario: det?.vocal?.observaciones || '',
                  fecha: (det?.vocal as any)?.fecha_emision || (det?.vocal as any)?.fecha_dictamen || (det?.vocal as any)?.fecha || ''
                }
              ];
              const aprobados = miembros.filter(m => m.sentido === 'APROBADO').length;
              const observados = miembros.filter(m => m.sentido === 'OBSERVADO').length;
              const revisados = aprobados + observados;

              return (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-600 dark:text-slate-300 uppercase">
                      Estado de revisión del Jurado
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold border ${
                        observados > 0
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : aprobados === 3
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-blue-50 text-[#0b5394] border-blue-200'
                      }`}
                    >
                      {observados > 0
                        ? `${observados} con observación`
                        : aprobados === 3
                        ? '3/3 aprobados'
                        : `${revisados}/3 revisados`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {miembros.map(m => {
                      const esAprob = m.sentido === 'APROBADO';
                      const esObs = m.sentido === 'OBSERVADO';
                      return (
                        <div
                          key={m.cargo}
                          className={`p-2.5 rounded-lg border space-y-1 ${
                            esAprob
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                              : esObs
                              ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className="text-[10px] font-bold text-slate-400">{m.cargo}</span>
                          <p className="font-bold text-slate-900 dark:text-white leading-snug">{m.nombre}</p>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              esAprob
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : esObs
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : 'bg-blue-50 text-[#0b5394] border-blue-200'
                            }`}
                          >
                            {esAprob ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Aprobado</span>
                              </>
                            ) : esObs ? (
                              <>
                                <AlertTriangle className="w-3 h-3" />
                                <span>Observado</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>En revisión</span>
                              </>
                            )}
                          </span>
                          {m.fecha && (
                            <p className="text-[10px] text-slate-400">
                              {(() => {
                                const d = new Date(m.fecha);
                                return Number.isNaN(d.getTime())
                                  ? m.fecha
                                  : d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
                              })()}
                            </p>
                          )}
                          {m.comentario && (
                            <p className="text-[10px] text-slate-600 dark:text-slate-300 line-clamp-2 pt-0.5">
                              {m.comentario}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {((jurado as any).accesitario_1_nombre || (jurado as any).accesitario_2_nombre) && (
                    <p className="text-[11px] text-slate-500">
                      <strong>Accesitarios:</strong>{' '}
                      {[(jurado as any).accesitario_1_nombre, (jurado as any).accesitario_2_nombre]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                </div>
              );
            })()}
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
                <div
                  key={num}
                  className={`p-3 rounded-lg border flex items-start justify-between gap-2 ${
                    conf === 'OBSERVADO'
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                      : conf === 'APROBADO'
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-slate-900 dark:text-white">Informe Parcial N° {num} ({num * 90} días)</p>
                    {conf === 'OBSERVADO' && inf?.comentarios_asesor ? (
                      <p className="text-[11px] text-amber-900 dark:text-amber-200">
                        <strong>Observación del Asesor:</strong> {inf.comentarios_asesor}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        {inf?.comentarios_asesor || (tieneArchivo ? `Archivo cargado: ${inf?.nombre_archivo || 'Informe_Parcial.pdf'}` : 'Aún no se ha subido este informe')}
                      </p>
                    )}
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
        const faseDocFinal =
          fase.documentos?.find(d => String(d.tipo_documento || '').toUpperCase().includes('INFORME_FINAL')) ||
          fase.documentos?.[0];
        const pdfFinalUrl = expConDetalle.informe_final_url || faseDocFinal?.archivo_url || '';
        const pdfFinalNombre =
          expConDetalle.informe_final_nombre || faseDocFinal?.nombre_archivo || 'Informe_final.pdf';
        const rawFechaFinal =
          faseDocFinal?.created_at ||
          (expConDetalle as any).fecha_informe_final ||
          expConDetalle.fecha_creacion;
        const pdfFinalFecha = rawFechaFinal ? new Date(rawFechaFinal).toLocaleDateString('es-PE') : '';
        const pdfFinalTamano = faseDocFinal?.tamano_bytes
          ? `${(faseDocFinal.tamano_bytes / (1024 * 1024)).toFixed(1)} MB`
          : '';
        const tieneInformePdf = Boolean(pdfFinalUrl);
        const dictsAptPanel = (expConDetalle as any).dictamenes_aptitud_detallados;
        const tieneObsJurado =
          sust?.aptitud_jurado === 'NO_APTO' ||
          expConDetalle.subactividad_etapa5 === 'SUBSANACION_INFORME_FINAL' ||
          dictsAptPanel?.presidente?.sentido === 'OBSERVADO' ||
          dictsAptPanel?.secretario?.sentido === 'OBSERVADO' ||
          dictsAptPanel?.vocal?.sentido === 'OBSERVADO';
        const tieneObsAsesor =
          !tieneVboFinal && Boolean(expConDetalle.vbo_asesor_informe_final?.comentarios);
        const puedeReemplazarPdf =
          isTesista &&
          tieneInformePdf &&
          !esApto &&
          (!tieneVboFinal || tieneObsJurado || tieneObsAsesor);
        const isAsesor =
          dbService.esAsesorDelExpediente(currentUser, expConDetalle) ||
          matchesRol('Asesor / Coasesor', currentUser.rol);
        const miCargoJurado = dbService.obtenerCargoJuradoUsuario(currentUser, expConDetalle, jurado);
        const esJurado = Boolean(miCargoJurado) || matchesRol('Jurado Evaluador', currentUser.rol);

        return (
          <div className="space-y-3 text-xs">
            {/* BLOQUE 1: INFORME FINAL */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  INFORME FINAL
                </p>
                {puedeReemplazarPdf ? (
                  <label
                    className={`cursor-pointer text-[11px] font-bold hover:underline inline-flex items-center gap-1 ${
                      tieneObsJurado || tieneObsAsesor
                        ? 'px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white !no-underline'
                        : 'text-[#0b5394] dark:text-sky-300'
                    }`}
                  >
                    <Upload className="w-3 h-3" />
                    <span>
                      {tieneObsJurado || tieneObsAsesor ? 'Subsanar PDF' : 'Reemplazar borrador'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setBusyFaseAction(true);
                        try {
                          const upRes = await proyectosApi.subirDocumentoFase(expediente.id, 'INFORME_FINAL', {
                            file,
                            tipo_documento: 'INFORME_FINAL'
                          });
                          if (tieneObsJurado) {
                            try {
                              dbService.subsanarInformeFinalTesista(
                                expediente.id,
                                file.name,
                                'Subsanación de observaciones del Jurado Evaluador cargada desde INGENIA UNDC.',
                                upRes?.documento?.archivo_url || pdfFinalUrl,
                                upRes?.documento?.hash_sha256 || undefined
                              );
                            } catch {
                              // Sincronización local opcional si ya fue manejado en backend
                            }
                          }
                          emitAppToast({
                            title: tieneObsJurado ? 'Subsanación enviada al Jurado' : 'Informe Final actualizado',
                            message: `"${file.name}" cargado correctamente.`,
                            variant: 'success'
                          });
                          await loadDetalle();
                          onRefresh?.();
                        } catch (err: any) {
                          emitAppToast({ title: 'Error al subir', message: err?.message || 'No se pudo subir el PDF.', variant: 'warning' });
                        } finally {
                          setBusyFaseAction(false);
                        }
                      }}
                    />
                  </label>
                ) : tieneInformePdf && tieneVboFinal ? (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      esApto
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Lock className="w-3 h-3" />
                    <span>{esApto ? 'Documento aprobado' : 'En revisión del Jurado'}</span>
                  </span>
                ) : null}
              </div>

              {tieneInformePdf ? (
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-11 rounded-lg bg-rose-600 text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                      <FileText className="w-4 h-4" />
                      <span className="text-[8px] font-black tracking-wider mt-0.5 leading-none">PDF</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                        {pdfFinalNombre}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {[pdfFinalTamano, pdfFinalFecha ? `Subido: ${pdfFinalFecha}` : ''].filter(Boolean).join(' • ') || 'Documento presentado para evaluación'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void openRealPdfInNewTab(pdfFinalUrl)}
                      className="px-3.5 py-1.5 rounded-lg border border-blue-300 dark:border-sky-500/40 text-[#0b5394] dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void downloadRealPdf(pdfFinalUrl, pdfFinalNombre)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-11 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 flex flex-col items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                      <span className="text-[8px] font-black tracking-wider mt-0.5 leading-none">PDF</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-700 dark:text-slate-200 text-xs">
                        Pendiente de presentación del Informe Final
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tieneVboFinal
                          ? 'El asesor ya firmó. Adjunta el PDF oficial del Informe Final.'
                          : 'Requiere visto bueno y firma del Asesor para su presentación oficial.'}
                      </p>
                    </div>
                  </div>
                  {isTesista && (
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={e => setFaseUploadFile(e.target.files?.[0] || null)}
                        className="text-[11px] max-w-[200px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#0b5394] file:text-white file:font-bold"
                      />
                      <button
                        type="button"
                        disabled={busyFaseAction || !faseUploadFile}
                        onClick={() => handleUploadFasePdf(fase)}
                        className="px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-45"
                      >
                        {busyFaseAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>Subir PDF</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* BLOQUE 2: ASESOR */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  ASESOR
                </p>
                {expConDetalle.asesor_nombre && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {expConDetalle.asesor_nombre}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {tieneVboFinal ? (
                  <div className="inline-flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                      Firmado
                    </span>
                    {expConDetalle.vbo_asesor_informe_final?.fecha && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        • {new Date(expConDetalle.vbo_asesor_informe_final.fecha).toLocaleDateString('es-PE')}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                    <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-xs">
                      Pendiente
                    </span>
                  </div>
                )}
              </div>

              {!tieneVboFinal && (isAsesor || matchesRol('SISTEMA', currentUser.rol)) && (
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2">
                  <input
                    type="text"
                    value={asesorVboObsInput}
                    onChange={e => setAsesorVboObsInput(e.target.value)}
                    placeholder="Comentarios o conformidad del asesor..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyEtapa5Action}
                      onClick={async () => {
                        setBusyEtapa5Action(true);
                        try {
                          dbService.emitirVboAsesorInformeFinal(
                            expConDetalle.id,
                            asesorVboObsInput.trim() || 'Conforme y aprobado con firma digital del asesor.',
                            true
                          );
                          emitAppToast({
                            title: 'V°B° y Firma Digital Emitidos',
                            message: 'Se ha otorgado el Visto Bueno formal al Informe Final.',
                            variant: 'success'
                          });
                          await loadDetalle();
                          onRefresh?.();
                        } catch (err: any) {
                          emitAppToast({ title: 'Error', message: err?.message || 'No se pudo emitir V°B°', variant: 'warning' });
                        } finally {
                          setBusyEtapa5Action(false);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Otorgar V°B° y Firmar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* BLOQUE 2B: CONSTANCIA DE VERIFICACIÓN DE SIMILITUD Y ORIGINALIDAD (F-M02.02-VRI-029 - RCO 503-2025) */}
            {(expConDetalle.constancia_similitud_anexo2_emitida ||
              ((matchesRol('Unidad de Investigación', currentUser.rol) || matchesRol('SISTEMA', currentUser.rol)) &&
                tieneInformePdf)) && (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    CONSTANCIA DE SIMILITUD Y ORIGINALIDAD (F-M02.02-VRI-029)
                  </p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    {expConDetalle.constancia_similitud_anexo2_emitida
                      ? `Emitida por Unidad de Investigación (${expConDetalle.validacion_bot_duplicidad?.similitud_porcentaje ?? 12}% similitud • Tope ≤ 20%)`
                      : 'Pendiente emisión oficial por la Unidad de Investigación (Anexo 2 RCO 503-2025)'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {expConDetalle.constancia_similitud_anexo2_emitida ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void openRealPdfInNewTab(
                            `/api/plantillas/constancia-similitud-anexo2?expedienteId=${encodeURIComponent(expConDetalle.id)}&inline=1`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-sky-500/40 text-[#0b5394] dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-blue-50 font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver F-M02.02-VRI-029</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadRealPdf(
                            `/api/plantillas/constancia-similitud-anexo2?expedienteId=${encodeURIComponent(expConDetalle.id)}`,
                            `Constancia_Similitud_F-M02.02-VRI-029_${expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std}.pdf`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          dbService.emitirConstanciaSimilitudAnexo2(
                            expConDetalle.id,
                            expConDetalle.validacion_bot_duplicidad?.similitud_porcentaje ?? 9.2,
                            'Originalidad verificada según RCO N° 503-2025-UNDC/CO.'
                          );
                          emitAppToast({
                            title: 'Constancia F-M02.02-VRI-029 emitida',
                            message: 'Constancia de Similitud y Originalidad habilitada.',
                            variant: 'success'
                          });
                          await loadDetalle();
                          onRefresh?.();
                        } catch (err: any) {
                          emitAppToast({ title: 'Bloqueo', message: err?.message || 'Error', variant: 'warning' });
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Emitir Constancia Similitud</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* BLOQUE 3: JURADO EVALUADOR */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  JURADO EVALUADOR
                </p>
                {esApto && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                    APTO PARA SUSTENTAR
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    cargo: 'Presidente',
                    nombre:
                      jurado?.presidente_nombre ||
                      expConDetalle.acta_comite_data?.presidente?.nombre ||
                      'Presidente del Jurado'
                  },
                  {
                    cargo: 'Secretario',
                    nombre:
                      jurado?.secretario_nombre ||
                      expConDetalle.acta_comite_data?.secretario?.nombre ||
                      'Secretario del Jurado'
                  },
                  {
                    cargo: 'Vocal',
                    nombre:
                      jurado?.vocal_nombre ||
                      expConDetalle.acta_comite_data?.vocal?.nombre ||
                      'Vocal del Jurado'
                  }
                ].map(j => {
                  const dictsApt = (expConDetalle as any).dictamenes_aptitud_detallados;
                  const votoJ =
                    dictsApt?.[j.cargo.toLowerCase() as 'presidente' | 'secretario' | 'vocal']?.sentido ||
                    (esApto ? 'APTO' : 'PENDIENTE');
                  const isVb = votoJ === 'APTO';
                  const isObs = votoJ === 'OBSERVADO';
                  const cardCls = isVb
                    ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                    : isObs
                    ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                    : 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60';
                  const iconBoxCls = isVb
                    ? 'bg-emerald-100 dark:bg-emerald-900/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : isObs
                    ? 'bg-rose-100 dark:bg-rose-900/50 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                    : 'bg-amber-100 dark:bg-amber-900/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300';
                  return (
                    <div
                      key={j.cargo}
                      title={j.nombre}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 ${cardCls}`}
                    >
                      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 shadow-sm ${iconBoxCls}`}>
                        {isVb ? <UserCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white text-xs leading-tight">
                          {j.cargo}
                        </p>
                        <div className="mt-1">
                          {isVb ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold text-[10px]">
                              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span>Visto bueno</span>
                            </span>
                          ) : isObs ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 font-bold text-[10px]">
                              <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                              <span>Observado</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold text-[10px]">
                              <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              <span>Pendiente</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {sust?.aptitud_jurado === 'NO_APTO' && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 space-y-1">
                  <p className="font-bold">Observación del Jurado Evaluador:</p>
                  <p className="text-xs">
                    {sust?.observaciones_aptitud?.[0] ||
                      'Se requiere subsanar observaciones antes de autorizar la sustentación.'}
                  </p>
                </div>
              )}

              {(() => {
                const miVotoAptPanel = miCargoJurado
                  ? dictsAptPanel?.[miCargoJurado.toLowerCase() as 'presidente' | 'secretario' | 'vocal']?.sentido
                  : undefined;
                const miVotoPendientePanel = !miVotoAptPanel || miVotoAptPanel === 'PENDIENTE';
                const mostrarFormJurado =
                  tieneInformePdf &&
                  (esJurado || matchesRol('SISTEMA', currentUser.rol)) &&
                  (miCargoJurado ? miVotoPendientePanel : !esApto);
                if (!mostrarFormJurado) return null;
                return (
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-[11px] font-bold text-[#0b5394] dark:text-sky-300">
                    Evaluación de Aptitud (Cargo: {miCargoJurado || 'Presidente'})
                  </p>
                  {esApto && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800 text-[11px] text-[#0b5394] dark:text-sky-200">
                      La tesis ya fue declarada <strong>APTA por mayoría (2/3)</strong>. Puedes revisar el documento y registrar tu visto bueno para completar la unanimidad del acta.
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="date"
                      value={juradoDefensaFecha}
                      onChange={e => setJuradoDefensaFecha(e.target.value)}
                      className="px-2.5 py-1 rounded border text-xs bg-white dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      value={juradoDefensaHora}
                      onChange={e => setJuradoDefensaHora(e.target.value)}
                      placeholder="Hora (ej. 10:00 AM)"
                      className="px-2.5 py-1 rounded border text-xs bg-white dark:bg-slate-800"
                    />
                    <input
                      type="text"
                      value={juradoDefensaLugar}
                      onChange={e => setJuradoDefensaLugar(e.target.value)}
                      placeholder="Lugar de defensa"
                      className="px-2.5 py-1 rounded border text-xs bg-white dark:bg-slate-800"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={juradoAptObsInput}
                    onChange={e => setJuradoAptObsInput(e.target.value)}
                    placeholder={esApto ? 'Nota u observación menor en acta (opcional)...' : 'Observaciones (solo si declara NO APTO / Subsanar)...'}
                    className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyEtapa5Action}
                      onClick={async () => {
                        setBusyEtapa5Action(true);
                        try {
                          const cargo = (miCargoJurado as any) || 'Presidente';
                          dbService.dictaminarAptitudJurado(expConDetalle.id, cargo, true, {
                            fecha: juradoDefensaFecha,
                            hora: juradoDefensaHora,
                            lugar: juradoDefensaLugar,
                            modalidad: 'PRESENCIAL'
                          });
                          emitAppToast({
                            title: 'Visto Bueno Registrado',
                            message: 'Se registró el voto favorable de Aptitud para sustentación.',
                            variant: 'success'
                          });
                          await loadDetalle();
                          onRefresh?.();
                        } catch (err: any) {
                          emitAppToast({ title: 'Error', message: err?.message || 'No se pudo dictaminar aptitud.', variant: 'warning' });
                        } finally {
                          setBusyEtapa5Action(false);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Dar Visto Bueno (Apto)</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyEtapa5Action || !juradoAptObsInput.trim()}
                      onClick={async () => {
                        setBusyEtapa5Action(true);
                        try {
                          const cargo = (miCargoJurado as any) || 'Presidente';
                          dbService.dictaminarAptitudJurado(
                            expConDetalle.id,
                            cargo,
                            false,
                            undefined,
                            juradoAptObsInput.trim()
                          );
                          emitAppToast({
                            title: esApto ? 'Nota Registrada en Acta' : 'Observaciones Notificadas',
                            message: esApto
                              ? 'Se registró la nota en acta manteniendo el dictamen APTO por mayoría (2/3).'
                              : 'Se notificó el pliego de observaciones al tesista para su subsanación.',
                            variant: 'warning'
                          });
                          await loadDetalle();
                          onRefresh?.();
                        } catch (err: any) {
                          emitAppToast({ title: 'Error', message: err?.message || 'Error al observar.', variant: 'warning' });
                        } finally {
                          setBusyEtapa5Action(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{esApto ? 'Registrar Nota en Acta' : 'Observar / Mandar a Subsanar'}</span>
                    </button>
                  </div>
                </div>
                );
              })()}

              {esApto && (() => {
                const tramitesMp5 = dbService
                  .getTramitesMesaPartes()
                  .filter(t => t.expediente_id === expConDetalle.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION');
                const tieneFut5 = tramitesMp5.length > 0;
                const obsFut5 = tramitesMp5.find(t => t.estado_std === 'OBSERVADO');
                const derivFut5 =
                  tramitesMp5.some(t => t.estado_std === 'DERIVADO_A_UI') ||
                  Boolean((expConDetalle as any).fut_sustentacion_derivado_ui);
                const infElevado5 =
                  Boolean((sust as any)?.solicitud_sustentacion_enviada) ||
                  expConDetalle.subactividad_etapa5 === 'RESOLUCION_PROGRAMACION_SUSTENTACION';
                const rdEmitida5 = Boolean(expConDetalle.resolucion_sustentacion_nro || sust?.resolucion_sustentacion);

                if (obsFut5 && isTesista) {
                  return (
                    <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 text-[11px] text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Observado por Mesa de Partes (STD):</span>{' '}
                          {obsFut5.motivo_observacion || 'Corrige y vuelve a subir los requisitos solicitados.'}
                        </div>
                      </div>
                      {onOpenMesaPartes && (
                        <button
                          type="button"
                          onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_FECHA_SUSTENTACION', obsFut5.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0"
                        >
                          Subsanar en Mesa de Partes
                        </button>
                      )}
                    </div>
                  );
                }

                if (!tieneFut5) {
                  return (
                    <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20 text-[11px] text-emerald-900 dark:text-emerald-200 space-y-2.5">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Tesis declarada APTA — Siguiente paso:</span> Presenta en{' '}
                          <strong>Mesa de Partes Virtual (STD)</strong> tu{' '}
                          <strong>1) F.U.T. de Fecha y Hora de Sustentación</strong>,{' '}
                          <strong>2) Comprobante / Voucher TUPA N° 401</strong>,{' '}
                          <strong>3) Constancia de Similitud (F-M02.02-VRI-029)</strong>
                          {!String(expConDetalle.modalidad_titulacion || '').toLowerCase().includes('bachiller') && (
                            <> y <strong>4) Constancia de Grado de Bachiller en SUNEDU</strong></>
                          )}.
                        </div>
                      </div>
                      {isTesista && onOpenMesaPartes && (
                        <div className="pl-6">
                          <button
                            type="button"
                            onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_FECHA_SUSTENTACION')}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Ir a Mesa de Partes (Presentar F.U.T. y Requisitos)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                if (!derivFut5 && !infElevado5 && !rdEmitida5) {
                  return (
                    <div className="p-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/20 text-[11px] text-[#0b5394] dark:text-sky-300 flex items-start gap-2">
                      <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">En verificación por Mesa de Partes (STD):</span> Tu F.U.T., Voucher TUPA N° 401 y Constancia de Similitud están siendo validados para derivarlos a la <strong>Unidad de Investigación</strong>.
                      </div>
                    </div>
                  );
                }

                if (derivFut5 && !infElevado5 && !rdEmitida5) {
                  return (
                    <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                      <Calendar className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Derivado a Unidad de Investigación:</span> Mesa de Partes derivó el expediente completo. La <strong>Unidad de Investigación</strong> asignará fecha, hora y lugar y elevará el Informe a <strong>Decanato</strong>.
                      </div>
                    </div>
                  );
                }

                return null;
              })()}
            </div>
          </div>
        );
      }

      case 'SUSTENTACION': {
        const tramitesMpSust = dbService
          .getTramitesMesaPartes()
          .filter(t => t.expediente_id === expConDetalle.id && t.tipo_tramite === 'FUT_FECHA_SUSTENTACION');
        const tieneFutSust =
          tramitesMpSust.length > 0 ||
          Boolean(
            detalle?.fases?.some(
              f =>
                f.codigo_fase === 'SUSTENTACION' &&
                (f.documentos || []).some(d => String(d.tipo_documento || '').includes('FUT_FECHA_SUSTENTACION'))
            )
          );
        const tramiteObs = tramitesMpSust.find(t => t.estado_std === 'OBSERVADO');
        const futDerivadoUi =
          tramitesMpSust.some(t => t.estado_std === 'DERIVADO_A_UI') ||
          Boolean((expConDetalle as any).fut_sustentacion_derivado_ui);
        const solicitudEnviada =
          Boolean((sust as any)?.solicitud_sustentacion_enviada) ||
          expConDetalle.subactividad_etapa5 === 'RESOLUCION_PROGRAMACION_SUSTENTACION' ||
          Boolean(expConDetalle.resolucion_sustentacion_nro || sust?.resolucion_sustentacion);
        const informeUiNro =
          (sust as any)?.informe_sustentacion_nro || (expConDetalle as any)?.informe_sustentacion_nro || '';
        const informeUiUrl =
          (sust as any)?.informe_sustentacion_url ||
          (expConDetalle as any)?.informe_sustentacion_url ||
          `/api/plantillas/informe-sustentacion?expedienteId=${encodeURIComponent(expConDetalle.id)}&inline=1`;
        const rdSustNro = expConDetalle.resolucion_sustentacion_nro || sust?.resolucion_sustentacion || '';
        const rdSustData = expConDetalle.resolucion_sustentacion_data || sust?.resolucion_sustentacion_data;
        const rdSustEmitida = Boolean(rdSustNro);
        const rdNotificadaUi = Boolean(rdSustData?.recepcionada_ui);
        const actaSustData = expConDetalle.acta_sustentacion_data || sust?.acta_sustentacion_data;
        const actaSustFirmada = Boolean(actaSustData);
        const fechaConfirmada = Boolean(sust?.fecha_defensa || (sust as any)?.fecha_confirmada_ui);

        const horaRaw = String(sust?.hora_defensa || '').trim();
        const horaLimpia = !horaRaw
          ? '--:--'
          : /am|pm|hrs/i.test(horaRaw)
          ? horaRaw
          : `${horaRaw} hrs`;

        return (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
            {/* 1. Franja única de Programación de Sustentación */}
            <div
              className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 ${
                fechaConfirmada
                  ? 'border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/25'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className={`w-4 h-4 shrink-0 ${fechaConfirmada ? 'text-[#0b5394] dark:text-sky-300' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#0b5394] dark:text-sky-300 block">
                    Programación de Sustentación
                  </span>
                  {fechaConfirmada ? (
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {sust?.fecha_defensa || 'Por confirmar'} • {horaLimpia} • {sust?.lugar_defensa || 'Auditorio UNDC'} ({sust?.modalidad_defensa || 'PRESENCIAL'})
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      La Unidad de Investigación asignará fecha, hora y lugar tras recibir el F.U.T. de Mesa de Partes.
                    </p>
                  )}
                </div>
              </div>
              {fechaConfirmada && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 shrink-0">
                  Programada
                </span>
              )}
            </div>

            {/* 2. Lista única ordenada de hitos y documentos */}
            {(() => {
              const puedeVerInformeInterno =
                matchesRol('Unidad de Investigación', currentUser.rol) ||
                matchesRol('Decanato', currentUser.rol) ||
                matchesRol('SISTEMA', currentUser.rol);
              const puedeVerRdPdf = rdSustEmitida && (rdNotificadaUi || puedeVerInformeInterno);
              return (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 divide-y divide-slate-100 dark:divide-slate-700/70">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">1. Mesa de Partes (STD)</span>
                    <span
                      className={`font-bold ${
                        futDerivadoUi || solicitudEnviada
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : tramiteObs
                          ? 'text-rose-700 dark:text-rose-300'
                          : tieneFutSust
                          ? 'text-blue-700 dark:text-sky-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {futDerivadoUi || solicitudEnviada
                        ? 'Conforme — Derivado a UI'
                        : tramiteObs
                        ? 'Observado (requiere subsanación)'
                        : tieneFutSust
                        ? 'En validación STD'
                        : 'Pendiente de envío'}
                    </span>
                  </div>

                  {puedeVerInformeInterno && (
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">2. Informe de Unidad de Investigación</span>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`font-bold truncate ${solicitudEnviada ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                          {solicitudEnviada ? (informeUiNro || 'Elevado a Decanato') : 'Pendiente'}
                        </span>
                        {solicitudEnviada && (
                          <button
                            type="button"
                            onClick={() => void openRealPdfInNewTab(informeUiUrl)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-[10px] inline-flex items-center gap-1 shrink-0"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver Informe</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {puedeVerInformeInterno ? '3. Resolución Decanal' : '2. Resolución Decanal'}
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-bold truncate ${rdSustEmitida ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
                        {!rdSustEmitida
                          ? 'Pendiente de Decanato'
                          : !puedeVerRdPdf
                          ? 'Emitida — Pendiente notificación de UI'
                          : rdSustNro}
                      </span>
                      {puedeVerRdPdf && (
                        <button
                          type="button"
                          onClick={() => {
                            if (rdSustData?.archivo_pdf_url && isRealPdfUrl(rdSustData.archivo_pdf_url)) {
                              void openRealPdfInNewTab(rdSustData.archivo_pdf_url);
                            } else if (rdSustData) {
                              setDocModal({
                                isOpen: true,
                                tipo: 'RESOLUCION_SUSTENTACION' as TipoDocumentoOficial,
                                data: rdSustData,
                                pdfUrl: rdSustData.archivo_pdf_url,
                                pdfNombre: rdSustData.archivo_pdf_nombre || `${rdSustNro}.pdf`
                              });
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-[10px] inline-flex items-center gap-1 shrink-0"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver RD</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {puedeVerInformeInterno ? '4. Acta de Sustentación' : '3. Acta de Sustentación'}
                    </span>
                    <div className="flex items-center gap-2 min-w-0 justify-end">
                      <div className="text-right">
                        {(() => {
                          const califDet = expConDetalle.calificaciones_sustentacion_detalladas;
                          const nCalif = [califDet?.presidente, califDet?.secretario, califDet?.vocal].filter(Boolean).length;
                          if (actaSustFirmada) {
                            return (
                              <>
                                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                  {`Nota: ${actaSustData?.nota_cuantitativa ?? sust?.nota_acta ?? '--'}/20 (${String(actaSustData?.calificacion_cualitativa || sust?.calificacion_cualitativa || 'APROBADO').replace(/_/g, ' ')})`}
                                </span>
                                {califDet?.presidente && califDet?.secretario && califDet?.vocal && (
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                    Pres: {califDet.presidente.nota}/20 • Sec: {califDet.secretario.nota}/20 • Voc: {califDet.vocal.nota}/20
                                  </p>
                                )}
                              </>
                            );
                          }
                          if (rdNotificadaUi && nCalif > 0) {
                            return (
                              <span className="font-bold text-[#0b5394] dark:text-sky-300">
                                Calificando ({nCalif}/3 jurados)
                              </span>
                            );
                          }
                          return (
                            <span className="font-bold text-slate-500 dark:text-slate-400">
                              Pendiente de defensa
                            </span>
                          );
                        })()}
                      </div>
                      {actaSustFirmada && actaSustData && (
                        <button
                          type="button"
                          onClick={() =>
                            openDoc('ACTA_SUSTENTACION', {
                              ...actaSustData,
                              codigo_std: expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-[10px] inline-flex items-center gap-1 shrink-0"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver Acta</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {puedeVerInformeInterno ? '5. Hoja de Conformidad (Post-Sustentación)' : '4. Hoja de Conformidad (Post-Sustentación)'}
                    </span>
                    {(() => {
                      const hcFirmada = Boolean(expConDetalle.hoja_conformidad_data?.firmada || sust?.hoja_conformidad_firmada);
                      const obsPost = expConDetalle.observacion_post_sustentacion;
                      const firmasDet = expConDetalle.firmas_conformidad_detalladas;
                      const nFirmas = [firmasDet?.presidente, firmasDet?.secretario, firmasDet?.vocal].filter(
                        f => f?.estado === 'FIRMADO'
                      ).length;
                      if (hcFirmada) {
                        return (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">Firmada (3/3)</span>
                            <button
                              type="button"
                              onClick={() =>
                                openDoc('HOJA_CONFORMIDAD', {
                                  ...(expConDetalle.hoja_conformidad_data || {}),
                                  codigo_std: expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std,
                                  titulo: expConDetalle.titulo,
                                  tesista_nombre: expConDetalle.tesista_nombre,
                                  presidente_nombre:
                                    expConDetalle.hoja_conformidad_data?.presidente_firma || jurado?.presidente_nombre
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-[10px] inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Ver Hoja</span>
                            </button>
                          </div>
                        );
                      }
                      if (obsPost && !obsPost.subsanado) {
                        return (
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            Corrección solicitada{obsPost.plazo_limite ? ` (hasta ${obsPost.plazo_limite})` : ''}
                          </span>
                        );
                      }
                      if (actaSustFirmada) {
                        return (
                          <span className="font-bold text-[#0b5394] dark:text-sky-300">
                            Pendiente de firmas ({nFirmas}/3)
                          </span>
                        );
                      }
                      return <span className="font-bold text-slate-500 dark:text-slate-400">Pendiente</span>;
                    })()}
                  </div>
                </div>
              );
            })()}

            {tramiteObs && isTesista && (
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 space-y-2">
                <p className="font-bold text-amber-900 dark:text-amber-200">
                  Trámite Observado por Mesa de Partes (STD)
                </p>
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  <strong>Motivo:</strong> {tramiteObs.motivo_observacion || 'Revisa y corrige tus requisitos adjuntos.'}
                </p>
                {onOpenMesaPartes && (
                  <button
                    type="button"
                    onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_FECHA_SUSTENTACION', tramiteObs.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Subsanar en Mesa de Partes Virtual</span>
                  </button>
                )}
              </div>
            )}

            {!tieneFutSust && !solicitudEnviada && isTesista && (
              <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20 space-y-2.5">
                <p className="font-bold text-emerald-800 dark:text-emerald-300">
                  Presentar F.U.T. y Requisitos en Mesa de Partes Virtual (STD)
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Ingresa a <strong>Mesa de Partes Virtual</strong> para preparar/descargar tu F.U.T. y subir en PDF: <strong>1) F.U.T. firmado</strong>, <strong>2) Comprobante / Voucher TUPA N° 401 (S/. 450.00)</strong>, <strong>3) Constancia de Similitud (F-M02.02-VRI-029)</strong>
                  {!String(expConDetalle.modalidad_titulacion || '').toLowerCase().includes('bachiller') && (
                    <> y <strong>4) Constancia de Grado de Bachiller en SUNEDU (Art. 28.d)</strong></>
                  )}.
                </p>
                {onOpenMesaPartes && (
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_FECHA_SUSTENTACION')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ir a Mesa de Partes Virtual (STD)</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {tieneFutSust && !tramiteObs && !futDerivadoUi && !solicitudEnviada && (
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[#0b5394] dark:text-sky-300 font-semibold">
                Solicitud presentada en <strong>Mesa de Partes (STD)</strong>. Validando F.U.T., Voucher TUPA N° 401 y Constancia de Similitud / Antiplagio para derivar a la <strong>Unidad de Investigación</strong>.
              </div>
            )}

            {futDerivadoUi && !solicitudEnviada && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold">
                Expediente derivado por Mesa de Partes a la <strong>Unidad de Investigación</strong> para programar Fecha, Hora y Lugar y tramitar la Resolución Decanal ante <strong>Decanato</strong>.
              </div>
            )}

            {solicitudEnviada && !rdSustEmitida && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold">
                Fecha programada por la Unidad de Investigación y expediente elevado a <strong>Decanato</strong> para emitir la Resolución Decanal de Sustentación.
              </div>
            )}

            {rdSustEmitida && !rdNotificadaUi && (
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[#0b5394] dark:text-sky-300 font-semibold">
                Resolución Decanal emitida. Pendiente notificación oficial de la <strong>Unidad de Investigación</strong> al Tesista, Asesor y Jurados.
              </div>
            )}

            {rdSustEmitida && rdNotificadaUi && !actaSustFirmada && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold">
                Citación oficial notificada (<strong>{rdSustNro}</strong>) a Tesista, Asesor y Jurados. El <strong>Jurado Evaluador</strong> registrará las calificaciones individuales (3/3) para emitir el Acta de Sustentación.
              </div>
            )}

            {expConDetalle.observacion_post_sustentacion && !expConDetalle.observacion_post_sustentacion.subsanado && isTesista && (
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 space-y-2.5">
                <p className="font-bold text-amber-900 dark:text-amber-200">
                  Correcciones Post-Sustentación solicitadas por el Jurado (Art. 31° RCU 068-2026)
                </p>
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  <strong>{expConDetalle.observacion_post_sustentacion.observador}:</strong>{' '}
                  {expConDetalle.observacion_post_sustentacion.motivo}
                  {expConDetalle.observacion_post_sustentacion.plazo_limite && (
                    <> • <strong>Plazo máximo (15 días calendario):</strong> {expConDetalle.observacion_post_sustentacion.plazo_limite}</>
                  )}
                </p>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{busyFaseAction ? 'Subiendo versión corregida...' : 'Subir Versión Final Corregida (PDF)'}</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={busyFaseAction}
                    className="hidden"
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setBusyFaseAction(true);
                      try {
                        let archivoUrl = '';
                        try {
                          const upRes = await proyectosApi.subirDocumentoFase(expediente.id, 'INFORME_FINAL', {
                            file,
                            tipo_documento: 'INFORME_FINAL'
                          });
                          archivoUrl = upRes?.documento?.archivo_url || '';
                        } catch {
                          archivoUrl = URL.createObjectURL(file);
                        }
                        dbService.subsanarObservacionPostSustentacion(
                          expediente.id,
                          archivoUrl || expConDetalle.informe_final_url || '',
                          file.name
                        );
                        emitAppToast({
                          title: 'Subsanación enviada al Jurado',
                          message: `"${file.name}" cargado para firma de Hoja de Conformidad.`,
                          variant: 'success'
                        });
                        await loadDetalle();
                        onRefresh?.();
                      } catch (err: any) {
                        emitAppToast({
                          title: 'Error al subir',
                          message: err?.message || 'No se pudo cargar la versión corregida.',
                          variant: 'warning'
                        });
                      } finally {
                        setBusyFaseAction(false);
                      }
                    }}
                  />
                </label>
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
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 space-y-2">
                <p className="font-bold">
                  ¡Proceso de Titulación CONCLUIDO al 100%! Constancia de Repositorio y Constancia de Entrega Final emitidas.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {(expConDetalle.constancia_repositorio_data || sust?.constancia_repositorio_url) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (expConDetalle.constancia_repositorio_data) {
                          openDoc('CONSTANCIA_REPOSITORIO', expConDetalle.constancia_repositorio_data);
                        } else if (sust?.constancia_repositorio_url) {
                          void openRealPdfInNewTab(sust.constancia_repositorio_url);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-emerald-100/60"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Constancia de Repositorio</span>
                    </button>
                  )}
                  {expConDetalle.constancia_entrega_final_data && (
                    <button
                      type="button"
                      onClick={() => openDoc('CONSTANCIA_ENTREGA_FINAL', expConDetalle.constancia_entrega_final_data)}
                      className="px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Constancia de Entrega Final</span>
                    </button>
                  )}
                </div>
              </div>
            ) : publicadaBib ? (
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[#0b5394] dark:text-sky-300 space-y-2">
                <p className="font-semibold">
                  Tesis publicada en el Repositorio Institucional por <strong>Biblioteca Central</strong>. En bandeja de <strong>Unidad de Investigación</strong> para emitir la Constancia de Entrega Final.
                </p>
                {(expConDetalle.constancia_repositorio_data || sust?.constancia_repositorio_url) && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        if (expConDetalle.constancia_repositorio_data) {
                          openDoc('CONSTANCIA_REPOSITORIO', expConDetalle.constancia_repositorio_data);
                        } else if (sust?.constancia_repositorio_url) {
                          void openRealPdfInNewTab(sust.constancia_repositorio_url);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-blue-300 dark:border-sky-600 text-[#0b5394] dark:text-sky-300 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-blue-100/50"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Constancia de Repositorio</span>
                    </button>
                  </div>
                )}
              </div>
            ) : solicitudRepoEnviada ? (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold">
                Autorización y solicitud de Repositorio enviadas (ORCID: <span className="font-mono">{expConDetalle.solicitud_repositorio_data?.orcid}</span>). Ahora corresponde a <strong>Biblioteca Central</strong> publicar la tesis y emitir la Constancia de Repositorio.
              </div>
            ) : isTesista ? (
              <div className="space-y-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    Autorización de Publicación en Repositorio Institucional UNDC (Manual INGENIA UNDC)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void downloadRealPdf(
                        `/api/plantillas/autorizacion-repositorio?expedienteId=${encodeURIComponent(expConDetalle.id)}`,
                        `Autorizacion_Repositorio_UNDC_${expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std}.pdf`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-blue-300 dark:border-sky-500/40 text-[#0b5394] dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-blue-50 font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Autorización (PDF)</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={orcidInput}
                    onChange={e => setOrcidInput(e.target.value)}
                    placeholder="ORCID (0000-0000-0000-0000)"
                    className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-xs font-mono w-48"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#0b5394]" />
                    <span className="truncate max-w-[190px]">
                      {autorizacionRepoFile ? autorizacionRepoFile.name : 'Adjuntar Autorización Firmada (PDF)'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0] || null;
                        setAutorizacionRepoFile(f);
                        if (f) setArchivoAutorizacionRepo(f.name);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!permSolicitarRepo.permitido || busyFaseAction}
                    onClick={() => void handleSubirAutorizacionRepo()}
                    className="px-3.5 py-1.5 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-45"
                  >
                    {busyFaseAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Enviar Autorización Repositorio</span>
                  </button>
                </div>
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
                {(expediente.id || tramite?.formato_f1_url || ficha?.formato_f1_url) && (
                  <button
                    type="button"
                    onClick={() =>
                      void downloadRealPdf(
                        `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(expediente.id)}`,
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
                const isAnteproyectoFase =
                  fase.codigo_fase === 'PRESENTACION_ANTEPROYECTO' || fase.orden === 2;
                const isJuradoFase =
                  fase.codigo_fase === 'ASIGNAR_Y_EVALUAR_JURADO' || fase.orden === 3;
                const tramiteFutJuradoCard = isJuradoFase
                  ? dbService
                      .getTramitesMesaPartes()
                      .find(t => t.expediente_id === expConDetalle.id && t.tipo_tramite === 'FUT_DESIGNACION_JURADO')
                  : null;
                const estadoJurCardNorm = String(expConDetalle.estado_eleccion_jurado || '').toUpperCase();
                const tieneEstadoJuradoCardEnviado = [
                  'EN_MESA_PARTES',
                  'EN_UI',
                  'EN_COMITE_INVESTIGACION',
                  'EN_DECANATO_RD',
                  'JURADO_DESIGNADO'
                ].includes(estadoJurCardNorm);
                const tieneFutJuradoCard =
                  isJuradoFase &&
                  Boolean(
                    tramiteFutJuradoCard ||
                      expConDetalle.fut_jurado_url ||
                      expConDetalle.solicitud_jurado_fut_data?.archivo_pdf_url ||
                      tieneEstadoJuradoCardEnviado
                  );
                const tieneRdJuradoCard =
                  isJuradoFase &&
                  Boolean(
                    tramite?.resolucion_jurado_nro ||
                      expConDetalle.resolucion_jurado_nro ||
                      jurado?.resolucion_jurado
                  );
                const juradoPendienteFutTesista =
                  isJuradoFase &&
                  fase.estado_fase === 'EN_PROCESO' &&
                  !tieneFutJuradoCard &&
                  !tieneRdJuradoCard;
                const juradoFutEnTramite =
                  isJuradoFase &&
                  fase.estado_fase === 'EN_PROCESO' &&
                  tieneFutJuradoCard &&
                  !tieneRdJuradoCard;

                const anteproyectoDoc = isAnteproyectoFase ? (fase.documentos[0] || null) : null;
                const anteproyectoUrl =
                  anteproyectoDoc?.archivo_url || expConDetalle.proyecto_url || null;
                const anteproyectoNombre =
                  anteproyectoDoc?.nombre_archivo ||
                  expConDetalle.proyecto_nombre ||
                  'Anteproyecto.pdf';
                const anteproyectoEnviado =
                  isAnteproyectoFase &&
                  fase.estado_fase === 'EN_PROCESO' &&
                  (fase.documentos.length > 0 || Boolean(expConDetalle.proyecto_url));
                const anteproyectoPendienteEnvio =
                  isAnteproyectoFase &&
                  fase.estado_fase === 'EN_PROCESO' &&
                  !anteproyectoEnviado;
                const anteproyectoObservado =
                  isAnteproyectoFase && fase.estado_fase === 'OBSERVADO';
                const asesorNombre =
                  expConDetalle.asesor_nombre ||
                  (asesores[0]
                    ? `${asesores[0].nombres} ${asesores[0].apellido_paterno} ${asesores[0].apellido_materno}`.trim()
                    : 'tu docente asesor');

                const votosJurCard =
                  isJuradoFase && jurado
                    ? [
                        expConDetalle.dictamenes_detallados?.presidente?.sentido || jurado.dictamen_presidente || 'PENDIENTE',
                        expConDetalle.dictamenes_detallados?.secretario?.sentido || jurado.dictamen_secretario || 'PENDIENTE',
                        expConDetalle.dictamenes_detallados?.vocal?.sentido || jurado.dictamen_vocal || 'PENDIENTE'
                      ]
                    : [];
                const jurAprobCard = votosJurCard.filter(v => v === 'APROBADO').length;
                const jurObsCard = votosJurCard.filter(v => v === 'OBSERVADO').length;
                const jurRevCard = jurAprobCard + jurObsCard;

                const badgeClass =
                  anteproyectoEnviado || juradoFutEnTramite || (isJuradoFase && jurAprobCard === 3)
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700'
                    : isJuradoFase && jurObsCard > 0
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : ESTADO_FASE_BADGE[fase.estado_fase] || ESTADO_FASE_BADGE.PENDIENTE;
                const badgeText = anteproyectoEnviado
                  ? 'ENVIADO • EN REVISIÓN DEL ASESOR'
                  : anteproyectoPendienteEnvio
                  ? 'PENDIENTE DE ENVÍO'
                  : anteproyectoObservado
                  ? 'OBSERVADO POR ASESOR'
                  : juradoPendienteFutTesista
                  ? 'PENDIENTE DE F.U.T. DE JURADO'
                  : juradoFutEnTramite
                  ? expConDetalle.estado_eleccion_jurado === 'EN_DECANATO_RD'
                    ? 'TERNA EN DECANATO (RD)'
                    : expConDetalle.estado_eleccion_jurado === 'EN_UI' ||
                      expConDetalle.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
                      expConDetalle.solicitud_jurado_fut_data?.derivado_a_ui
                    ? 'EN UNIDAD DE INVESTIGACIÓN'
                    : 'F.U.T. EN MESA DE PARTES'
                  : isJuradoFase && tieneRdJuradoCard && fase.estado_fase === 'EN_PROCESO'
                  ? jurObsCard > 0
                    ? 'OBSERVADO POR JURADO'
                    : Boolean(expConDetalle.resolucion_aprobacion_proyecto)
                    ? 'RESOLUCIÓN EMITIDA • POR NOTIFICAR'
                    : Boolean((expConDetalle as any).elevado_decanato_aprobacion_proyecto)
                    ? 'EN DECANATO (APROBACIÓN)'
                    : jurAprobCard === 3
                    ? '3/3 APROBADOS • EN UNIDAD DE INV.'
                    : `EN REVISIÓN (${jurRevCard}/3 JURADOS)`
                  : fase.estado_fase.replace('_', ' ');

                const fechaRegLabel = fase.fecha_registro
                  ? new Date(fase.fecha_registro).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                  : 'Pendiente de inicio';
                const fechaCierreLabel = fase.fecha_cierre
                  ? new Date(fase.fecha_cierre).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' })
                  : null;

                const esTesistaActual = currentUser.rol === 'Tesista';
                const ctaLabel =
                  esTesistaActual && anteproyectoPendienteEnvio
                    ? 'Subir Anteproyecto'
                    : esTesistaActual && anteproyectoObservado
                    ? 'Subir corregido'
                    : anteproyectoEnviado
                    ? 'Ver detalles'
                    : 'Detalles';

                return (
                  <div
                    key={fase.id}
                    className={`rounded-xl border p-4 transition-all space-y-2.5 ${
                      anteproyectoEnviado || juradoFutEnTramite
                        ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20 shadow-xs'
                        : fase.estado_fase === 'EN_PROCESO'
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
                          {fase.estado_fase === 'APROBADO' || anteproyectoEnviado ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-[#0b5394] dark:text-sky-400 shrink-0" />
                          )}
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase">
                            {fase.orden}. {fase.nombre_fase}
                          </h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${badgeClass}`}>
                            {badgeText}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px] font-bold">
                            Plazo: {fase.plazo_dias_habiles} días hábiles
                          </span>
                          {fase.archivo_bloqueado && !anteproyectoEnviado && (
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
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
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
                        className={`px-3.5 py-2 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shrink-0 shadow-xs ${
                          esTesistaActual && anteproyectoObservado
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-[#0b5394] hover:bg-[#083e70]'
                        }`}
                      >
                        {esTesistaActual && (anteproyectoPendienteEnvio || anteproyectoObservado) ? (
                          <Upload className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>{ctaLabel}</span>
                      </button>
                    </div>

                    {/* Confirmación verde compacta cuando el Anteproyecto ya fue enviado */}
                    {anteproyectoEnviado && (
                      <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-[11px] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            <strong>Anteproyecto enviado</strong> — En revisión por {asesorNombre}.
                          </span>
                        </div>
                        {anteproyectoUrl && (
                          <button
                            type="button"
                            onClick={() => openDoc('FORMATO_A1', expConDetalle, anteproyectoUrl, anteproyectoNombre)}
                            className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] inline-flex items-center gap-1 shrink-0"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver PDF</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Acciones directas para el Tesista en Fase 3: F.U.T. de Designación de Jurado */}
                    {esTesistaActual && juradoPendienteFutTesista && (
                      <div className="px-3 py-2 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[11px] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700 dark:text-slate-200">
                          Presente su <strong>F.U.T. de Designación de Jurado</strong> por Mesa de Partes Virtual.
                        </span>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setFutJuradoEditorOpen(true)}
                            className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-50 border border-blue-300 dark:border-blue-700 text-[#0b5394] dark:text-sky-300 font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>F.U.T. de Jurado</span>
                          </button>
                          {onOpenMesaPartes && (
                            <button
                              type="button"
                              onClick={() => onOpenMesaPartes(expConDetalle.id, 'FUT_DESIGNACION_JURADO')}
                              className="px-3 py-1 rounded-md bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-[11px] inline-flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" />
                              <span>Mesa de Partes</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Confirmación verde compacta cuando el F.U.T. de Jurado ya fue enviado */}
                    {juradoFutEnTramite && (
                      <div className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-[11px] flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          <strong>F.U.T. de Jurado registrado</strong> —{' '}
                          {expConDetalle.estado_eleccion_jurado === 'EN_DECANATO_RD'
                            ? 'En Decanato para emisión de Resolución.'
                            : expConDetalle.estado_eleccion_jurado === 'EN_UI' ||
                              expConDetalle.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
                              expConDetalle.solicitud_jurado_fut_data?.derivado_a_ui
                            ? 'En Unidad de Investigación para designación de jurados.'
                            : 'En revisión en Mesa de Partes (STD).'}
                        </span>
                      </div>
                    )}

                    {/* Aviso preventivo compacto SOLO antes de subir el Anteproyecto */}
                    {fase.advertencia_critica && (!isAnteproyectoFase || anteproyectoPendienteEnvio) && (
                      <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-semibold">
                          Verifique su archivo PDF antes de enviarlo; una vez registrado no podrá modificarse.
                        </span>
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
            <div className="bg-[#0b5394] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="shrink-0">
                  <FileText className="w-8 h-8 text-white stroke-[1.75]" />
                </div>
                <div className="w-px h-10 bg-white/25 shrink-0" />
                <div className="min-w-0">
                  <h4 className="font-black text-sm sm:text-base uppercase tracking-wide leading-tight truncate">
                    Fase {activeFaseDrawer.orden}: {activeFaseDrawer.nombre_fase}
                  </h4>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs">
                    {(() => {
                      const est = String(activeFaseDrawer.estado_fase || 'PENDIENTE').toUpperCase();
                      if (est === 'APROBADO') {
                        return (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprobado</span>
                          </span>
                        );
                      }
                      if (est === 'OBSERVADO') {
                        return (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Observado</span>
                          </span>
                        );
                      }
                      if (est === 'PENDIENTE') {
                        return (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[11px]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pendiente</span>
                          </span>
                        );
                      }
                      return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-200 text-[#0b5394] font-bold text-[11px]">
                          <CircleDashed className="w-3.5 h-3.5" />
                          <span>En proceso</span>
                        </span>
                      );
                    })()}
                    <span className="text-white/35 select-none">|</span>
                    <span className="inline-flex items-center gap-1.5 text-blue-100 font-medium text-xs">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{activeFaseDrawer.plazo_dias_habiles} días hábiles</span>
                    </span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setActiveFaseDrawer(null)} className="text-white/80 hover:text-white shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {activeFaseDrawer.codigo_fase !== 'INFORME_FINAL' &&
                activeFaseDrawer.advertencia_critica &&
                activeFaseDrawer.documentos.length === 0 && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="font-semibold">
                    Verifique su archivo PDF antes de enviarlo; una vez registrado no podrá modificarse.
                  </span>
                </div>
              )}

              {activeFaseDrawer.codigo_fase !== 'INFORME_FINAL' && activeFaseDrawer.archivo_bloqueado && (
                <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-600 dark:text-slate-300 text-[11px] font-semibold">
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Documento cerrado en expediente (no admite modificaciones).</span>
                </div>
              )}

              {/* Documentos de esta fase: mostrar solo si hay archivos cargados o si el usuario puede subir aquí */}
              {activeFaseDrawer.codigo_fase !== 'INFORME_FINAL' &&
                (activeFaseDrawer.documentos.length > 0 || canUploadInFase(activeFaseDrawer)) && (
              <div className="space-y-1.5">
                <h5 className="font-bold text-[11px] uppercase text-slate-500">Documentos</h5>
                {activeFaseDrawer.documentos.length === 0 ? (
                  <p className="text-slate-400 text-[11px]">Sin archivos cargados aún.</p>
                ) : (
                  <div className="space-y-1.5">
                    {activeFaseDrawer.documentos.map(doc => {
                      const tipoLegibleMap: Record<string, string> = {
                        FUT_DESIGNACION_ASESOR: 'F.U.T. — Designación de Asesor',
                        FORMATO_01_FIRMADO: 'Formato N° 01',
                        BACHILLER_O_HISTORIAL: 'Bachiller / Historial Académico',
                        DJ_ASESOR_EXTERNO: 'Declaración Jurada de Asesor Externo',
                        ANTEPROYECTO_PDF: 'Anteproyecto de Tesis',
                        FUT_DESIGNACION_JURADO: 'F.U.T. — Designación de Jurado',
                        COPIA_DNI: 'Copia de DNI',
                        RESOLUCION_ASESOR: 'Resolución Decanal de Asesor'
                      };
                      const tipoLegible =
                        tipoLegibleMap[String(doc.tipo_documento || '').toUpperCase()] ||
                        String(doc.tipo_documento || 'Documento PDF').replace(/_/g, ' ');
                      return (
                        <div
                          key={doc.id}
                          className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">{doc.nombre_archivo}</p>
                            <p className="text-[11px] text-slate-500">{tipoLegible}</p>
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
                      );
                    })}
                  </div>
                )}
              </div>
              )}

              {/* Resolución de Decanato asociada a esta fase */}
              {activeFaseDrawer.codigo_fase === 'VERIFICAR_REQUISITOS' &&
                (tramite?.resolucion_asesor_nro || expediente.resolucion_asesor_nro) && (
                  <div className="p-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/20 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-indigo-900 dark:text-indigo-200">
                        Resolución de Decanato — Designación de Asesor ({tramite?.resolucion_asesor_nro || expediente.resolucion_asesor_nro})
                      </p>
                      <p className="text-[10px] text-indigo-700/80 dark:text-indigo-300/80">
                        {expediente.resolucion_asesor_data?.archivo_pdf_nombre || 'Emitida por Decanato'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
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
                            expediente.resolucion_asesor_data?.archivo_pdf_nombre ||
                              `RD_Asesor_${ficha?.codigo || expediente.codigo_std}.pdf`
                          )
                        }
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Ver PDF</span>
                      </button>
                      {(tramite?.rd_asesor_url || expediente.resolucion_asesor_data?.archivo_pdf_url) && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadRealPdf(
                              (tramite?.rd_asesor_url || expediente.resolucion_asesor_data?.archivo_pdf_url)!,
                              expediente.resolucion_asesor_data?.archivo_pdf_nombre ||
                                `RD_Asesor_${ficha?.codigo || expediente.codigo_std}.pdf`
                            )
                          }
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Descargar</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

              {/* Subida habilitada solo si el rol/estado lo permite y archivo_bloqueado === false */}
              {activeFaseDrawer.codigo_fase !== 'INFORME_FINAL' && canUploadInFase(activeFaseDrawer) && (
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
                    if (
                      (activeFaseDrawer.codigo_fase === 'ASIGNAR_Y_EVALUAR_JURADO' || activeFaseDrawer.orden === 3) &&
                      jurado
                    ) {
                      const votosFoot = [
                        expConDetalle.dictamenes_detallados?.presidente?.sentido || jurado.dictamen_presidente || 'PENDIENTE',
                        expConDetalle.dictamenes_detallados?.secretario?.sentido || jurado.dictamen_secretario || 'PENDIENTE',
                        expConDetalle.dictamenes_detallados?.vocal?.sentido || jurado.dictamen_vocal || 'PENDIENTE'
                      ];
                      const aprobFoot = votosFoot.filter(v => v === 'APROBADO').length;
                      const obsFoot = votosFoot.filter(v => v === 'OBSERVADO').length;
                      const elevadoDec = Boolean((expConDetalle as any).elevado_decanato_aprobacion_proyecto);
                      const tieneRdProy = Boolean(expConDetalle.resolucion_aprobacion_proyecto);
                      const msgJur =
                        tieneRdProy
                          ? 'Resolución de Aprobación emitida. En atención por la Unidad de Investigación para su notificación.'
                          : elevadoDec
                          ? 'Remitido a Decanato para la emisión de la Resolución de Aprobación de Proyecto.'
                          : aprobFoot >= 2 && obsFoot === 0 && votosFoot.every(v => v !== 'PENDIENTE')
                          ? 'Dictamen aprobado por el Jurado. En atención por la Unidad de Investigación para remitir a Decanato.'
                          : 'En evaluación por el Jurado Evaluador (Presidente, Secretario y Vocal).';
                      return (
                        <div className="px-3 py-2 rounded-lg bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800 text-[11px] text-[#0b5394] dark:text-sky-200 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{msgJur}</span>
                        </div>
                      );
                    }
                    if (
                      activeFaseDrawer.codigo_fase === 'INFORME_FINAL' ||
                      activeFaseDrawer.codigo_fase === 'SUSTENTACION'
                    ) {
                      return null;
                    }
                    return (
                      <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {turnoActual.esTurnoUsuario
                            ? 'Complete los requisitos de esta fase para continuar.'
                            : `En atención por ${turnoActual.rolEnTurno}.`}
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

      {futJuradoEditorOpen && (
        <FutEditorModal
          isOpen={futJuradoEditorOpen}
          expedienteId={expConDetalle.id}
          codigoProyecto={expConDetalle.codigo_proyecto_institucional || expConDetalle.codigo_std}
          tipoFut="JURADO"
          onClose={() => setFutJuradoEditorOpen(false)}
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
