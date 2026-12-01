import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Eye,
  Download,
  Upload,
  Loader2,
  FileText
} from 'lucide-react';
import { ExpedienteTitulacion, TipoDocumentoOficial, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { EmbeddedPdfPreview } from '../common/EmbeddedPdfPreview';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { emitAppToast } from '../common/ToastContainer';
import { downloadRealPdf } from '../../utils/pdfViewer';

export interface DocentePortalViewProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

type DocenteMenuSection = 'doc-por-revisar' | 'doc-mis-asesorados' | 'doc-mis-jurados' | 'doc-historial';

interface EvaluacionItem {
  key: string;
  expediente: ExpedienteTitulacion;
  tipoEvaluacion:
    | 'E1_FIRMA_FORMATO_01'
    | 'E2_VBO_PROYECTO'
    | 'E4_INFORME_PARCIAL'
    | 'E5_VBO_FINAL'
    | 'E3_DICTAMEN_PROYECTO'
    | 'E5_APTITUD_JURADO'
    | 'E6_SUSTENTACION'
    | 'E6_HOJA_CONFORMIDAD';
  etiquetaFase: string;
  numeroInforme?: 1 | 2 | 3;
  pdfUrl: string;
  archivoBloqueado: boolean;
  miCargoJurado?: 'Presidente' | 'Secretario' | 'Vocal';
}

function getVotoBadge(sentido?: string | null): { label: string; cls: string } {
  const s = String(sentido || 'PENDIENTE').toUpperCase();
  if (s === 'APROBADO' || s === 'FAVORABLE' || s === 'APTO' || s === 'FIRMADO') {
    return {
      label: s === 'FIRMADO' ? 'Firmado' : s === 'APTO' ? 'Apto' : 'Aprobado',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
    };
  }
  if (s === 'OBSERVADO' || s === 'NO_APTO' || s === 'DESFAVORABLE' || s === 'DESAPROBADO') {
    return {
      label: s === 'DESAPROBADO' ? 'Desaprobado' : 'Observado',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
    };
  }
  if (s.startsWith('NOTA:')) {
    const nota = Number(s.replace('NOTA:', ''));
    return {
      label: `${nota}/20`,
      cls:
        nota >= 11
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
    };
  }
  return {
    label: 'Pendiente',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
  };
}

export const DocentePortalView: React.FC<DocentePortalViewProps> = ({
  currentUser,
  activeSection,
  onSelectSection
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [selectedEvalKey, setSelectedEvalKey] = useState<string | null>(null);
  const [comentarioInput, setComentarioInput] = useState('');
  const [notaSustentacion, setNotaSustentacion] = useState('18');
  const [selectedExpSeguimiento, setSelectedExpSeguimiento] = useState<ExpedienteTitulacion | null>(null);
  const [uploadingF01, setUploadingF01] = useState(false);
  const [docModal, setDocModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
    pdfUrl?: string | null;
    pdfNombre?: string;
  }>({ isOpen: false, tipo: 'RESOLUCION_ASESOR', data: null, pdfUrl: null });

  const esJuradoRol = currentUser.rol === 'Jurado Evaluador';
  const esModoJuradoUnico = useMemo(
    () => esJuradoRol && dbService.getUsers().filter(u => u.rol === 'Jurado Evaluador').length <= 1,
    [esJuradoRol, expedientes]
  );

  const section: DocenteMenuSection = useMemo(() => {
    if (activeSection === 'doc-mis-asesorados' || activeSection === 'doc-estudiantes-cargo') {
      return 'doc-mis-asesorados';
    }
    if (activeSection === 'doc-mis-jurados') {
      return 'doc-mis-jurados';
    }
    if (activeSection === 'doc-historial') {
      return 'doc-historial';
    }
    return 'doc-por-revisar';
  }, [activeSection]);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      const fresh = dbService.getExpedientes();
      setExpedientes(fresh);
      if (selectedExpSeguimiento) {
        const up = fresh.find(e => e.id === selectedExpSeguimiento.id);
        if (up) setSelectedExpSeguimiento(up);
      }
    });
    return () => unsub();
  }, [selectedExpSeguimiento]);

  useEffect(() => {
    setSelectedExpSeguimiento(null);
    if (section !== 'doc-por-revisar') {
      setSelectedEvalKey(null);
    }
  }, [section]);

  const navigateSection = (sec: DocenteMenuSection) => {
    onSelectSection?.(sec);
  };

  // =========================================================================
  // AISLAMIENTO ESTRICTO DE EXPEDIENTES ASIGNADOS AL DOCENTE CONECTADO
  // =========================================================================
  const misExpedientesAsignados = useMemo(() => {
    return expedientes
      .map(exp => {
        const jur = dbService.getJuradoByExpedienteId(exp.id);
        const esAsesor = dbService.esAsesorDelExpediente(currentUser, exp);
        const cargoJurado =
          dbService.obtenerCargoJuradoUsuario(currentUser, exp, jur) ||
          (esModoJuradoUnico && (jur || exp.resolucion_jurado_nro) ? 'Presidente' : null);
        const funciones: string[] = [];
        if (esAsesor) funciones.push('Asesor');
        if (cargoJurado) funciones.push(`Jurado (${cargoJurado})`);
        return { expediente: exp, jurado: jur, esAsesor, cargoJurado, funciones };
      })
      .filter(it => it.esAsesor || Boolean(it.cargoJurado && it.cargoJurado !== 'Accesitario'))
      .sort((a, b) => {
        const aHasRealRd = a.esAsesor && Boolean(a.expediente.resolucion_asesor_data?.archivo_pdf_url) ? 1 : 0;
        const bHasRealRd = b.esAsesor && Boolean(b.expediente.resolucion_asesor_data?.archivo_pdf_url) ? 1 : 0;
        if (bHasRealRd !== aHasRealRd) return bHasRealRd - aHasRealRd;
        const aAsesor = a.esAsesor ? 1 : 0;
        const bAsesor = b.esAsesor ? 1 : 0;
        if (bAsesor !== aAsesor) return bAsesor - aAsesor;
        return String(b.expediente.fecha_creacion || '').localeCompare(String(a.expediente.fecha_creacion || ''));
      });
  }, [expedientes, currentUser, esJuradoRol, esModoJuradoUnico]);

  const misAsesorados = useMemo(
    () => misExpedientesAsignados.filter(it => it.esAsesor),
    [misExpedientesAsignados]
  );

  const misJurados = useMemo(
    () => misExpedientesAsignados.filter(it => !it.esAsesor && Boolean(it.cargoJurado && it.cargoJurado !== 'Accesitario')),
    [misExpedientesAsignados]
  );

  const pendientesEvaluacion = useMemo<EvaluacionItem[]>(() => {
    const out: EvaluacionItem[] = [];

    for (const exp of expedientes) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);

      if (dbService.esAsesorDelExpediente(currentUser, exp)) {
        const expAny = exp as any;
        if (
          expAny.formato01_firma_asesor_pendiente === true &&
          (expAny.asesor_autorizado_ui || expAny.asesor_asignado_ui || exp.resolucion_asesor_nro)
        ) {
          out.push({
            key: `${exp.id}::E1_FIRMA_FORMATO_01`,
            expediente: exp,
            tipoEvaluacion: 'E1_FIRMA_FORMATO_01',
            etiquetaFase: 'Formato N° 1 pendiente de firma',
            pdfUrl: `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(exp.id)}&inline=1`,
            archivoBloqueado: false
          });
        }

        const permVbo = validarPermisoYPrecondicion('E2_VBO_ASESOR', currentUser.rol, exp);
        if (permVbo.permitido && !exp.vbo_asesor_proyecto?.emitido) {
          out.push({
            key: `${exp.id}::E2_VBO_PROYECTO`,
            expediente: exp,
            tipoEvaluacion: 'E2_VBO_PROYECTO',
            etiquetaFase: 'Anteproyecto de Tesis',
            pdfUrl: exp.proyecto_url || '',
            archivoBloqueado: Boolean((exp as any).archivo_bloqueado || exp.proyecto_url)
          });
        }

        for (const inf of infs) {
          if (inf.archivo_url && inf.conformidad_asesor === 'PENDIENTE') {
            out.push({
              key: `${exp.id}::E4_INF_${inf.numero_informe}`,
              expediente: exp,
              tipoEvaluacion: 'E4_INFORME_PARCIAL',
              etiquetaFase: `Informe Parcial N° ${inf.numero_informe} (${inf.plazo_dias} días)`,
              numeroInforme: inf.numero_informe,
              pdfUrl: inf.archivo_url,
              archivoBloqueado: true
            });
          }
        }

        const permFinal = validarPermisoYPrecondicion('E5_VBO_ASESOR_INFORME_FINAL', currentUser.rol, exp, {
          informes: infs
        });
        const inf3 = infs.find(i => i.numero_informe === 3);
        const pdfParaAsesor = exp.informe_final_url || inf3?.archivo_url || exp.proyecto_subsanado_url || exp.proyecto_url || '';
        if (permFinal.permitido && !exp.vbo_asesor_informe_final?.emitido && sust?.aptitud_jurado !== 'APTO') {
          out.push({
            key: `${exp.id}::E5_VBO_FINAL`,
            expediente: exp,
            tipoEvaluacion: 'E5_VBO_FINAL',
            etiquetaFase: 'Validación y Firma — Informe Final de Tesis',
            pdfUrl: pdfParaAsesor,
            archivoBloqueado: true
          });
        }
      }

      if (!dbService.esAsesorDelExpediente(currentUser, exp)) {
        const cargoDirecto = dbService.obtenerCargoJuradoUsuario(currentUser, exp, jur);
        const miCargo =
          cargoDirecto && cargoDirecto !== 'Accesitario'
            ? cargoDirecto
            : esModoJuradoUnico && (jur || exp.resolucion_jurado_nro)
            ? 'Presidente'
            : null;
        if (!miCargo) continue;

        const permDict = validarPermisoYPrecondicion('E3_EMITIR_DICTAMEN_JURADO', currentUser.rol, exp, {
          jurado: jur
        });
        const vPres = exp.dictamenes_detallados?.presidente?.sentido || jur?.dictamen_presidente || 'PENDIENTE';
        const vSec = exp.dictamenes_detallados?.secretario?.sentido || jur?.dictamen_secretario || 'PENDIENTE';
        const vVoc = exp.dictamenes_detallados?.vocal?.sentido || jur?.dictamen_vocal || 'PENDIENTE';
        const miVotoActual =
          miCargo === 'Presidente' ? vPres : miCargo === 'Secretario' ? vSec : vVoc;
        const algunPendiente = vPres === 'PENDIENTE' || vSec === 'PENDIENTE' || vVoc === 'PENDIENTE';
        const cargoPendienteActual: 'Presidente' | 'Secretario' | 'Vocal' =
          esModoJuradoUnico
            ? vPres === 'PENDIENTE'
              ? 'Presidente'
              : vSec === 'PENDIENTE'
              ? 'Secretario'
              : 'Vocal'
            : miCargo;

        if (permDict.permitido && (esModoJuradoUnico ? algunPendiente : miVotoActual === 'PENDIENTE')) {
          out.push({
            key: `${exp.id}::E3_DICTAMEN`,
            expediente: exp,
            tipoEvaluacion: 'E3_DICTAMEN_PROYECTO',
            etiquetaFase: 'Evaluación de Anteproyecto',
            pdfUrl: exp.proyecto_subsanado_url || exp.proyecto_url || '',
            archivoBloqueado: true,
            miCargoJurado: cargoPendienteActual
          });
        }

        const permApt = validarPermisoYPrecondicion('E5_DICTAMINAR_APTITUD_JURADO', currentUser.rol, exp, { sust });
        const votosApt = (exp as any).dictamenes_aptitud_detallados;
        const miVotoApt = miCargo === 'Presidente' ? votosApt?.presidente?.sentido : miCargo === 'Secretario' ? votosApt?.secretario?.sentido : votosApt?.vocal?.sentido;
        const miVotoPendiente = !miVotoApt || miVotoApt === 'PENDIENTE';
        if (
          permApt.permitido &&
          exp.informe_final_url &&
          exp.etapa_actual === 5 &&
          (esModoJuradoUnico ? sust?.aptitud_jurado !== 'APTO' : miVotoPendiente)
        ) {
          out.push({
            key: `${exp.id}::E5_APTITUD`,
            expediente: exp,
            tipoEvaluacion: 'E5_APTITUD_JURADO',
            etiquetaFase:
              sust?.aptitud_jurado === 'APTO'
                ? 'Declaración de Aptitud — Visto Bueno (Apto 2/3)'
                : 'Declaración de Aptitud — Informe Final',
            pdfUrl: exp.informe_final_url,
            archivoBloqueado: true,
            miCargoJurado: miCargo
          });
        }

        const permSust = validarPermisoYPrecondicion('E6_CALIFICAR_SUSTENTACION', currentUser.rol, exp, { sust });
        if (permSust.permitido && !sust?.acta_sustentacion_data && !exp.acta_sustentacion_data) {
          const califDet = exp.calificaciones_sustentacion_detalladas;
          const miCalif =
            miCargo === 'Presidente'
              ? califDet?.presidente
              : miCargo === 'Secretario'
              ? califDet?.secretario
              : califDet?.vocal;
          const cargoCalifPendiente: 'Presidente' | 'Secretario' | 'Vocal' =
            esModoJuradoUnico
              ? !califDet?.presidente
                ? 'Presidente'
                : !califDet?.secretario
                ? 'Secretario'
                : 'Vocal'
              : (miCargo as 'Presidente' | 'Secretario' | 'Vocal');
          const faltaMiCalif = esModoJuradoUnico
            ? !califDet?.presidente || !califDet?.secretario || !califDet?.vocal
            : !miCalif;
          if (faltaMiCalif) {
            out.push({
              key: `${exp.id}::E6_SUSTENTACION`,
              expediente: exp,
              tipoEvaluacion: 'E6_SUSTENTACION',
              etiquetaFase: 'Calificación de Sustentación Pública',
              pdfUrl: exp.informe_final_url || '',
              archivoBloqueado: true,
              miCargoJurado: cargoCalifPendiente
            });
          }
        }

        const permHc = validarPermisoYPrecondicion('E6_FIRMAR_HOJA_CONFORMIDAD', currentUser.rol, exp, { sust });
        const esperandoSubsanacionPost = Boolean(
          exp.observacion_post_sustentacion && !exp.observacion_post_sustentacion.subsanado
        );
        if (
          permHc.permitido &&
          !sust?.hoja_conformidad_firmada &&
          !exp.hoja_conformidad_data?.firmada &&
          !esperandoSubsanacionPost
        ) {
          const firmasDet = exp.firmas_conformidad_detalladas;
          const miFirma =
            miCargo === 'Presidente'
              ? firmasDet?.presidente
              : miCargo === 'Secretario'
              ? firmasDet?.secretario
              : firmasDet?.vocal;
          const cargoFirmaPendiente: 'Presidente' | 'Secretario' | 'Vocal' =
            esModoJuradoUnico
              ? firmasDet?.presidente?.estado !== 'FIRMADO'
                ? 'Presidente'
                : firmasDet?.secretario?.estado !== 'FIRMADO'
                ? 'Secretario'
                : 'Vocal'
              : (miCargo as 'Presidente' | 'Secretario' | 'Vocal');
          const faltaMiFirma = esModoJuradoUnico
            ? firmasDet?.presidente?.estado !== 'FIRMADO' ||
              firmasDet?.secretario?.estado !== 'FIRMADO' ||
              firmasDet?.vocal?.estado !== 'FIRMADO'
            : miFirma?.estado !== 'FIRMADO';
          if (faltaMiFirma) {
            out.push({
              key: `${exp.id}::E6_HOJA_CONFORMIDAD`,
              expediente: exp,
              tipoEvaluacion: 'E6_HOJA_CONFORMIDAD',
              etiquetaFase: 'Firma de Hoja de Conformidad (Post-Sustentación)',
              pdfUrl: exp.informe_final_url || '',
              archivoBloqueado: true,
              miCargoJurado: cargoFirmaPendiente
            });
          }
        }
      }
    }

    return out;
  }, [expedientes, currentUser, esJuradoRol]);

  const historialEvaluaciones = useMemo(() => {
    const out: Array<{
      id: string;
      codigo: string;
      tesista: string;
      titulo: string;
      detalle: string;
      estadoLabel: string;
      aprobado: boolean;
    }> = [];

    for (const { expediente: exp, jurado: jur, esAsesor, cargoJurado } of misExpedientesAsignados) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const cod = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;

      if (esAsesor) {
        if (exp.vbo_asesor_proyecto?.emitido) {
          out.push({
            id: `h-vbo-${exp.id}`,
            codigo: cod,
            tesista: exp.tesista_nombre,
            titulo: exp.titulo,
            detalle: 'Revisión de Anteproyecto (Asesor)',
            estadoLabel: 'Visto Bueno otorgado',
            aprobado: true
          });
        }
        for (const inf of infs) {
          if (inf.conformidad_asesor === 'APROBADO' || inf.conformidad_asesor === 'OBSERVADO') {
            out.push({
              id: `h-inf-${exp.id}-${inf.numero_informe}`,
              codigo: cod,
              tesista: exp.tesista_nombre,
              titulo: exp.titulo,
              detalle: `Informe Parcial N° ${inf.numero_informe} (Asesor)`,
              estadoLabel: inf.conformidad_asesor === 'APROBADO' ? 'Aprobado' : 'Correcciones solicitadas',
              aprobado: inf.conformidad_asesor === 'APROBADO'
            });
          }
        }
      } else if (cargoJurado && cargoJurado !== 'Accesitario') {
        const voto =
          cargoJurado === 'Presidente'
            ? exp.dictamenes_detallados?.presidente?.sentido || jur?.dictamen_presidente
            : cargoJurado === 'Secretario'
            ? exp.dictamenes_detallados?.secretario?.sentido || jur?.dictamen_secretario
            : exp.dictamenes_detallados?.vocal?.sentido || jur?.dictamen_vocal;
        if (voto && voto !== 'PENDIENTE') {
          out.push({
            id: `h-jur-${exp.id}`,
            codigo: cod,
            tesista: exp.tesista_nombre,
            titulo: exp.titulo,
            detalle: `Dictamen como ${cargoJurado}`,
            estadoLabel: voto === 'APROBADO' ? 'Aprobado' : 'Con observaciones',
            aprobado: voto === 'APROBADO'
          });
        }
        if (sust?.nota_acta) {
          out.push({
            id: `h-sust-${exp.id}`,
            codigo: cod,
            tesista: exp.tesista_nombre,
            titulo: exp.titulo,
            detalle: 'Sustentación Pública',
            estadoLabel: `Calificado (${sust.nota_acta}/20)`,
            aprobado: sust.nota_acta >= 11
          });
        }
      }
    }

    return out;
  }, [misExpedientesAsignados, esJuradoRol]);

  const activeEvalItem = useMemo(
    () => pendientesEvaluacion.find(it => it.key === selectedEvalKey) || null,
    [pendientesEvaluacion, selectedEvalKey]
  );

  const handleRegistrarDecision = (aprobado: boolean, aprobarTodosJurados: boolean = false) => {
    if (!activeEvalItem) return;
    const { expediente, tipoEvaluacion, numeroInforme } = activeEvalItem;
    const comentarioLimpio = comentarioInput.trim();

    if (!aprobado && !comentarioLimpio) {
      emitAppToast({
        title: 'Indique las observaciones',
        message: 'Escriba brevemente qué puntos debe subsanar el tesista.',
        variant: 'warning'
      });
      return;
    }

    const textoEfectivo =
      comentarioLimpio ||
      (aprobado
        ? 'Conforme con la estructura metodológica y el rigor académico requerido.'
        : 'Se solicitan correcciones metodológicas.');

    try {
      if (tipoEvaluacion === 'E2_VBO_PROYECTO') {
        dbService.emitirVboAsesorProyecto(expediente.id, textoEfectivo, aprobado);
        if (aprobado) {
          void proyectosApi.confirmarEnvioAnteproyecto(expediente.id).catch(() => {});
        }
      } else if (tipoEvaluacion === 'E4_INFORME_PARCIAL') {
        const numInf = numeroInforme || 1;
        dbService.evaluarInformeParcialAsesor(
          expediente.id,
          numInf,
          aprobado ? 'APROBADO' : 'OBSERVADO',
          textoEfectivo
        );
        if (aprobado && numInf === 3) {
          void proyectosApi
            .avanzarFase(
              expediente.id,
              'INFORMES_PARCIALES',
              'APROBAR',
              'Los 3 Informes Parciales fueron aprobados por el Asesor. Etapa 5 (Informe Final) habilitada.'
            )
            .catch(() => {});
        }
      } else if (tipoEvaluacion === 'E5_VBO_FINAL') {
        dbService.emitirVboAsesorInformeFinal(expediente.id, textoEfectivo, aprobado);
      } else if (tipoEvaluacion === 'E3_DICTAMEN_PROYECTO') {
        const criterios = {
          coherencia_titulo_problema: aprobado,
          metodologia_adecuada: aprobado,
          viabilidad_recursos: true,
          referencias_actualizadas: true
        };
        if (esModoJuradoUnico && aprobarTodosJurados) {
          const jurActual = dbService.getJuradoByExpedienteId(expediente.id);
          const cargos: Array<'Presidente' | 'Secretario' | 'Vocal'> = ['Presidente', 'Secretario', 'Vocal'];
          for (const c of cargos) {
            const votoPrev =
              c === 'Presidente'
                ? expediente.dictamenes_detallados?.presidente?.sentido || jurActual?.dictamen_presidente
                : c === 'Secretario'
                ? expediente.dictamenes_detallados?.secretario?.sentido || jurActual?.dictamen_secretario
                : expediente.dictamenes_detallados?.vocal?.sentido || jurActual?.dictamen_vocal;
            if (votoPrev !== 'APROBADO') {
              dbService.emitirDictamenIndividualJurado(
                expediente.id,
                c,
                'APROBADO',
                [],
                criterios
              );
            }
          }
        } else {
          const cargoAsignado =
            (esModoJuradoUnico ? activeEvalItem.miCargoJurado : dbService.obtenerCargoJuradoUsuario(currentUser, expediente)) ||
            (esModoJuradoUnico ? 'Presidente' : null);
          if (!cargoAsignado || cargoAsignado === 'Accesitario') {
            throw new Error('Su usuario no registra cargo titular de jurado en este proyecto.');
          }
          dbService.emitirDictamenIndividualJurado(
            expediente.id,
            cargoAsignado,
            aprobado ? 'APROBADO' : 'OBSERVADO',
            aprobado ? [] : [textoEfectivo],
            criterios
          );
        }
      } else if (tipoEvaluacion === 'E5_APTITUD_JURADO') {
        const cargoAsignado =
          dbService.obtenerCargoJuradoUsuario(currentUser, expediente) ||
          (esModoJuradoUnico ? 'Presidente' : null);
        if (!cargoAsignado || cargoAsignado === 'Accesitario') {
          throw new Error('Su usuario no registra cargo titular de jurado en este proyecto.');
        }
        dbService.dictaminarAptitudJurado(
          expediente.id,
          cargoAsignado,
          aprobado,
          {
            fecha: '2026-11-28',
            hora: '10:00 AM',
            lugar: 'Auditorio Central UNDC',
            modalidad: 'PRESENCIAL'
          },
          aprobado ? undefined : textoEfectivo
        );
      } else if (tipoEvaluacion === 'E6_SUSTENTACION') {
        const notaRaw = Number(notaSustentacion);
        if (Number.isNaN(notaRaw) || notaRaw < 0 || notaRaw > 20) {
          emitAppToast({
            title: 'Nota inválida',
            message: 'Ingresa una calificación válida entre 0 y 20.',
            variant: 'warning'
          });
          return;
        }
        if (aprobado && notaRaw < 11) {
          emitAppToast({
            title: 'Calificación aprobatoria mínima: 11',
            message: 'Ingresa una nota de 11 a 20 para aprobar, o usa "Desaprobar Sustentación".',
            variant: 'warning'
          });
          return;
        }
        if (!aprobado && notaRaw >= 11) {
          emitAppToast({
            title: 'Calificación desaprobatoria: 0 a 10',
            message: 'Para registrar nota desaprobatoria ingresa un puntaje menor a 11 (0 a 10).',
            variant: 'warning'
          });
          return;
        }
        const cargoAsignado =
          (esModoJuradoUnico
            ? activeEvalItem.miCargoJurado
            : dbService.obtenerCargoJuradoUsuario(currentUser, expediente)) ||
          (esModoJuradoUnico ? 'Presidente' : null);
        if (!cargoAsignado || cargoAsignado === 'Accesitario') {
          throw new Error('Su usuario no registra cargo titular de jurado en este proyecto.');
        }
        const resCalif = dbService.registrarCalificacionJuradoSustentacion(
          expediente.id,
          cargoAsignado,
          notaRaw,
          comentarioInput.trim() || undefined
        );
        emitAppToast({
          title: resCalif.completado
            ? 'Acta de Sustentación generada (3/3)'
            : `Calificación registrada (${resCalif.registradas}/3 jurados)`,
          message: resCalif.completado
            ? `Promedio final del jurado: ${resCalif.promedio}/20.`
            : `Tu nota (${Math.round(notaRaw)}/20 como ${cargoAsignado}) fue registrada. Esperando a los demás jurados.`,
          variant: 'success'
        });
        setSelectedEvalKey(null);
        setComentarioInput('');
        setExpedientes(dbService.getExpedientes());
        return;
      } else if (tipoEvaluacion === 'E6_HOJA_CONFORMIDAD') {
        const cargoAsignado =
          (esModoJuradoUnico
            ? activeEvalItem.miCargoJurado
            : dbService.obtenerCargoJuradoUsuario(currentUser, expediente)) ||
          (esModoJuradoUnico ? 'Presidente' : null);
        if (!cargoAsignado || cargoAsignado === 'Accesitario') {
          throw new Error('Su usuario no registra cargo titular de jurado en este proyecto.');
        }
        const resFirma = dbService.registrarFirmaConformidadJurado(
          expediente.id,
          cargoAsignado,
          aprobado,
          textoEfectivo
        );
        emitAppToast({
          title: resFirma.observado
            ? 'Correcciones post-sustentación enviadas'
            : resFirma.completado
            ? 'Hoja de Conformidad completada (3/3)'
            : `Firma registrada (${resFirma.firmas}/3 jurados)`,
          message: resFirma.observado
            ? 'El tesista dispone de hasta 15 días calendario para subir la versión corregida (Art. 31°).'
            : resFirma.completado
            ? 'Los 3 jurados firmaron la Hoja de Conformidad. Expediente listo para Etapa 7 (Repositorio).'
            : `Tu firma como ${cargoAsignado} fue registrada. Pendiente firma de los demás jurados.`,
          variant: 'success'
        });
        setSelectedEvalKey(null);
        setComentarioInput('');
        setExpedientes(dbService.getExpedientes());
        return;
      }

      emitAppToast({
        title: aprobado
          ? esJuradoRol
            ? 'Dictamen favorable registrado'
            : 'Visto bueno otorgado'
          : 'Observaciones enviadas al tesista',
        message: `${expediente.codigo_proyecto_institucional || expediente.codigo_std} actualizado.`,
        variant: 'success'
      });

      setSelectedEvalKey(null);
      setComentarioInput('');
      setExpedientes(dbService.getExpedientes());
    } catch (err: any) {
      emitAppToast({
        title: 'Acción no disponible',
        message: err?.message || 'Verifique el estado actual del proyecto.',
        variant: 'warning'
      });
    }
  };

  if (selectedExpSeguimiento) {
    return (
      <ExpedienteSeguimientoView
        expediente={selectedExpSeguimiento}
        currentUser={currentUser}
        onBack={() => setSelectedExpSeguimiento(null)}
        onRefresh={() => setExpedientes(dbService.getExpedientes())}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabecera universal de 1 línea */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Portal del Docente
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Gestione sus proyectos asesorados y las evaluaciones donde participa como jurado de otros tesistas.
        </p>
      </div>

      {/* 4 Tarjetas KPI clickeables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => navigateSection('doc-por-revisar')}
          className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between ${
            section === 'doc-por-revisar' ? 'ring-2 ring-blue-500 border-blue-400' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Por revisar / evaluar</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
              {pendientesEvaluacion.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateSection('doc-mis-asesorados')}
          className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between ${
            section === 'doc-mis-asesorados' ? 'ring-2 ring-indigo-500 border-indigo-400' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mis asesorados</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
              {misAsesorados.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateSection('doc-mis-jurados')}
          className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between ${
            section === 'doc-mis-jurados' ? 'ring-2 ring-purple-500 border-purple-400' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mis jurados</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
              {misJurados.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateSection('doc-historial')}
          className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between ${
            section === 'doc-historial' ? 'ring-2 ring-emerald-500 border-emerald-400' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Historial atendido</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
              {historialEvaluaciones.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* VISTA DIVIDIDA (60/40) AL EVALUAR UN DOCUMENTO DE TESISTA             */}
      {/* ===================================================================== */}
      {section === 'doc-por-revisar' && activeEvalItem ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setSelectedEvalKey(null);
              setComentarioInput('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-400 hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a entregas por revisar</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* IZQUIERDA (60%): Visor PDF embebido con badge de candado */}
            <div className="lg:col-span-7">
              <EmbeddedPdfPreview
                tabs={
                  activeEvalItem.tipoEvaluacion === 'E6_SUSTENTACION' ||
                  activeEvalItem.tipoEvaluacion === 'E6_HOJA_CONFORMIDAD'
                    ? [
                        {
                          id: 'informe-final',
                          label: activeEvalItem.expediente.observacion_post_sustentacion?.archivo_corregido_url
                            ? 'Versión Final Corregida'
                            : 'Informe Final de Tesis',
                          url: activeEvalItem.pdfUrl,
                          filename:
                            activeEvalItem.expediente.informe_final_nombre ||
                            `Informe_Final_${activeEvalItem.expediente.codigo_proyecto_institucional || activeEvalItem.expediente.codigo_std}.pdf`,
                          fallbackTitle: `Informe Final — ${activeEvalItem.expediente.tesista_nombre}`,
                          fallbackSubtitle: activeEvalItem.expediente.titulo
                        },
                        ...(activeEvalItem.expediente.resolucion_sustentacion_data?.archivo_pdf_url
                          ? [
                              {
                                id: 'rd-sust',
                                label: 'RD de Sustentación',
                                url: activeEvalItem.expediente.resolucion_sustentacion_data.archivo_pdf_url,
                                filename:
                                  activeEvalItem.expediente.resolucion_sustentacion_data.archivo_pdf_nombre ||
                                  `${activeEvalItem.expediente.resolucion_sustentacion_nro || 'RD_Sustentacion'}.pdf`,
                                fallbackTitle: activeEvalItem.expediente.resolucion_sustentacion_nro || 'RD Sustentación',
                                fallbackSubtitle: 'Resolución Decanal de Autorización de Sustentación'
                              }
                            ]
                          : [])
                      ]
                    : undefined
                }
                url={activeEvalItem.pdfUrl}
                filename={`${activeEvalItem.etiquetaFase} — ${activeEvalItem.expediente.codigo_proyecto_institucional || activeEvalItem.expediente.codigo_std}.pdf`}
                fallbackTitle={`${activeEvalItem.etiquetaFase} — ${activeEvalItem.expediente.tesista_nombre}`}
                fallbackSubtitle={activeEvalItem.expediente.titulo}
                lockedBadge={activeEvalItem.archivoBloqueado}
                heightClass="h-[68vh]"
              />
            </div>

            {/* DERECHA (40%): Panel de Decisión limpio según rol (Asesor vs Jurado) */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[11px]">
                  {activeEvalItem.etiquetaFase}
                </span>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                  {activeEvalItem.miCargoJurado
                    ? activeEvalItem.tipoEvaluacion === 'E6_SUSTENTACION'
                      ? `Tu Calificación (${activeEvalItem.miCargoJurado})`
                      : activeEvalItem.tipoEvaluacion === 'E6_HOJA_CONFORMIDAD'
                      ? `Conformidad Post-Sustentación (${activeEvalItem.miCargoJurado})`
                      : `Tu Dictamen (${activeEvalItem.miCargoJurado})`
                    : 'Revisión de Asesor'}
                </h2>
                <p className="text-slate-600 dark:text-slate-300 font-semibold mt-1 leading-snug">
                  {activeEvalItem.expediente.titulo}
                </p>
                <p className="text-slate-500 mt-1">
                  Tesista: <strong className="text-slate-800 dark:text-slate-200">{activeEvalItem.expediente.tesista_nombre}</strong>
                </p>
              </div>

              {/* Si evalúa como Jurado Evaluador: 3 pills visuales con el estado real de la fase actual */}
              {Boolean(activeEvalItem.miCargoJurado) && (() => {
                const exp = activeEvalItem.expediente;
                const jur = dbService.getJuradoByExpedienteId(exp.id);
                const tipoEv = activeEvalItem.tipoEvaluacion;

                const getEstadoMiembro = (cargo: 'Presidente' | 'Secretario' | 'Vocal') => {
                  const k = cargo.toLowerCase() as 'presidente' | 'secretario' | 'vocal';
                  if (tipoEv === 'E6_SUSTENTACION') {
                    const c = exp.calificaciones_sustentacion_detalladas?.[k];
                    return c ? `NOTA:${c.nota}` : 'PENDIENTE';
                  }
                  if (tipoEv === 'E6_HOJA_CONFORMIDAD') {
                    const f = exp.firmas_conformidad_detalladas?.[k];
                    return f?.estado || 'PENDIENTE';
                  }
                  if (tipoEv === 'E5_APTITUD_JURADO') {
                    const a = (exp as any).dictamenes_aptitud_detallados?.[k];
                    return a?.sentido || 'PENDIENTE';
                  }
                  return (
                    exp.dictamenes_detallados?.[k]?.sentido ||
                    (cargo === 'Presidente'
                      ? jur?.dictamen_presidente
                      : cargo === 'Secretario'
                      ? jur?.dictamen_secretario
                      : jur?.dictamen_vocal) ||
                    'PENDIENTE'
                  );
                };

                const tituloVotacion =
                  tipoEv === 'E6_SUSTENTACION'
                    ? 'Estado de calificación del Jurado (3/3)'
                    : tipoEv === 'E6_HOJA_CONFORMIDAD'
                    ? 'Firmas de Hoja de Conformidad (3/3)'
                    : tipoEv === 'E5_APTITUD_JURADO'
                    ? 'Votación de Aptitud — Informe Final'
                    : 'Estado de votación del Jurado';

                const miembros = [
                  {
                    cargo: 'Presidente' as const,
                    nombre: jur?.presidente_nombre || 'Presidente',
                    voto: getEstadoMiembro('Presidente')
                  },
                  {
                    cargo: 'Secretario' as const,
                    nombre: jur?.secretario_nombre || 'Secretario',
                    voto: getEstadoMiembro('Secretario')
                  },
                  {
                    cargo: 'Vocal' as const,
                    nombre: jur?.vocal_nombre || 'Vocal',
                    voto: getEstadoMiembro('Vocal')
                  }
                ];

                return (
                  <div className="space-y-2">
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      {tituloVotacion}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {miembros.map(m => {
                        const badge = getVotoBadge(m.voto);
                        const esMiCargo = activeEvalItem.miCargoJurado === m.cargo;
                        return (
                          <div
                            key={m.cargo}
                            className={`p-2.5 rounded-xl border text-center space-y-1 ${
                              esMiCargo
                                ? 'border-[#0b5394] bg-blue-50/40 dark:bg-slate-800'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
                            }`}
                          >
                            <p className="font-bold text-[11px] text-slate-800 dark:text-white">
                              {m.cargo}
                              {esMiCargo ? ' (Tú)' : ''}
                            </p>
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {activeEvalItem.tipoEvaluacion === 'E6_HOJA_CONFORMIDAD' && activeEvalItem.expediente.acta_sustentacion_data && (
                <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
                  <p className="font-bold text-emerald-900 dark:text-emerald-200">
                    Acta N° {activeEvalItem.expediente.acta_sustentacion_data.numero_acta} — Nota promedio:{' '}
                    <span className="font-mono">{activeEvalItem.expediente.acta_sustentacion_data.nota_cuantitativa}/20</span>
                  </p>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    Resultado: <strong>{activeEvalItem.expediente.acta_sustentacion_data.calificacion_cualitativa.replace(/_/g, ' ')}</strong>
                    {activeEvalItem.expediente.observacion_post_sustentacion?.archivo_corregido_nombre
                      ? ` • Versión subsanada: ${activeEvalItem.expediente.observacion_post_sustentacion.archivo_corregido_nombre}`
                      : ''}
                  </p>
                </div>
              )}

              {/* Si está en fase de Sustentación (Etapa 6): Formulario limpio de nota */}
              {activeEvalItem.tipoEvaluacion === 'E6_SUSTENTACION' && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tu nota individual de sustentación (0 a 20)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={notaSustentacion}
                    onChange={e => setNotaSustentacion(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-black text-base text-[#0b5394]"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Al completar los 3 jurados sus notas, el sistema promediará y emitirá automáticamente el Acta de Sustentación.
                  </p>
                </div>
              )}

              {/* Campo de comentarios / observaciones (no requerido para subida de Formato N° 1 firmado) */}
              {activeEvalItem.tipoEvaluacion !== 'E1_FIRMA_FORMATO_01' && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {activeEvalItem.miCargoJurado ? 'Observaciones o comentarios' : 'Comentarios para el tesista'}
                  </label>
                  <textarea
                    rows={4}
                    value={comentarioInput}
                    onChange={e => setComentarioInput(e.target.value)}
                    placeholder={
                      activeEvalItem.miCargoJurado
                        ? 'Escriba sus apreciaciones o las observaciones que el tesista debe levantar...'
                        : 'Ingrese sus recomendaciones o puntos a corregir antes de continuar...'
                    }
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0b5394]"
                  />
                </div>
              )}

              {/* 2 botones claros según rol o subida de Formato N° 1 firmado por Asesor */}
              {activeEvalItem.tipoEvaluacion === 'E1_FIRMA_FORMATO_01' ? (
                <div className="space-y-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-800 text-slate-700 dark:text-slate-200 space-y-1.5">
                    <p className="font-bold text-[#0b5394] dark:text-sky-300">
                      Designación autorizada por Unidad de Investigación
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      Descargue el Formato N° 1 (ya sea la versión con firma del tesista o el formato actualizado con su nombre), estampe su firma y súbalo en PDF.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    {(() => {
                      const expDoc = dbService
                        .getDocumentosPorExpediente(activeEvalItem.expediente.id)
                        .find(d => d.tipo_documento === 'FORMATO_01_FIRMADO');
                      const tesistaUrl = (activeEvalItem.expediente as any).formato01_tesista_previo_url || expDoc?.archivo_url;
                      return tesistaUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadRealPdf(
                              tesistaUrl,
                              `Formato_N01_Tesista_${activeEvalItem.expediente.codigo_proyecto_institucional || activeEvalItem.expediente.codigo_std}.pdf`
                            )
                          }
                          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-100 font-bold text-xs inline-flex items-center justify-center gap-2"
                        >
                          <Download className="w-4 h-4 text-[#0b5394]" />
                          <span>Descargar Formato N° 1 subido por el tesista</span>
                        </button>
                      ) : null;
                    })()}

                    <button
                      type="button"
                      onClick={() =>
                        void downloadRealPdf(
                          `/api/plantillas/formato-01-blanco?expedienteId=${encodeURIComponent(activeEvalItem.expediente.id)}`,
                          `Formato_N01_${activeEvalItem.expediente.codigo_proyecto_institucional || activeEvalItem.expediente.codigo_std}.pdf`
                        )
                      }
                      className="w-full py-2.5 px-4 rounded-xl border border-blue-200 dark:border-sky-800 bg-blue-50/50 dark:bg-slate-800 hover:bg-blue-100/60 text-[#0b5394] dark:text-sky-300 font-bold text-xs inline-flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar Formato N° 1 actualizado con su nombre</span>
                    </button>

                    <label className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors">
                      {uploadingF01 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      <span>{uploadingF01 ? 'Subiendo PDF firmado...' : 'Subir Formato N° 1 firmado (PDF)'}</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        disabled={uploadingF01}
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingF01(true);
                          try {
                            await proyectosApi.subirFormato01FirmadoAsesor(activeEvalItem.expediente.id, file);
                            emitAppToast({
                              title: 'Formato N° 1 firmado enviado',
                              message: 'El documento firmado quedó registrado y se notificó a la Unidad de Investigación.',
                              variant: 'success'
                            });
                            setSelectedEvalKey(null);
                            setExpedientes(dbService.getExpedientes());
                          } catch (err: any) {
                            emitAppToast({
                              title: 'No se pudo subir el archivo',
                              message: err?.message || 'Verifique que el archivo sea un PDF válido.',
                              variant: 'warning'
                            });
                          } finally {
                            setUploadingF01(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              ) : esJuradoRol ? (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleRegistrarDecision(true)}
                      className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Aprobar ({activeEvalItem.miCargoJurado || 'Presidente'})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(false)}
                    className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Enviar Observaciones</span>
                  </button>
                  </div>
                  {esModoJuradoUnico && activeEvalItem.tipoEvaluacion === 'E3_DICTAMEN_PROYECTO' && (
                    <button
                      type="button"
                      onClick={() => handleRegistrarDecision(true, true)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Aprobar por los 3 Jurados (Presidente, Secretario y Vocal)</span>
                    </button>
                  )}
                </div>
              ) : activeEvalItem.tipoEvaluacion === 'E6_SUSTENTACION' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(true)}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Registrar Calificación (≥ 11)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(false)}
                    className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Desaprobar Sustentación (&lt; 11)</span>
                  </button>
                </div>
              ) : activeEvalItem.tipoEvaluacion === 'E6_HOJA_CONFORMIDAD' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(true)}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Firmar Hoja de Conformidad</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(false)}
                    className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Solicitar Correcciones (Art. 31°)</span>
                  </button>
                </div>
              ) : activeEvalItem.tipoEvaluacion === 'E5_APTITUD_JURADO' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(true)}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Declarar APTO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(false)}
                    className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Observar Informe Final</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(true)}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Dar Visto Bueno (V°B°)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegistrarDecision(false)}
                    className="py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Solicitar Correcciones</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : section === 'doc-por-revisar' ? (
        /* LISTA DE ENTREGAS PENDIENTES DE REVISIÓN / DICTAMEN */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Entregas pendientes por revisar / evaluar
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Seleccione un proyecto para abrir el documento PDF y registrar su decisión
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendientesEvaluacion.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-slate-500">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                No tiene entregas pendientes por revisar en este momento.
              </div>
            ) : (
              pendientesEvaluacion.map(item => {
                const esTareaJurado = Boolean(item.miCargoJurado);
                return (
                <div
                  key={item.key}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                        {item.expediente.codigo_proyecto_institucional || item.expediente.codigo_std}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border font-bold text-[10px] ${
                          esTareaJurado
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {esTareaJurado ? `Como Jurado (${item.miCargoJurado})` : 'Como Asesor'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                        {item.etiquetaFase}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {item.expediente.titulo}
                    </p>
                    <p className="text-slate-500">
                      Tesista: <strong className="text-slate-700 dark:text-slate-300">{item.expediente.tesista_nombre}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedEvalKey(item.key)}
                    className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-1.5 shrink-0 shadow-2xs transition-colors"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>{esTareaJurado ? 'Evaluar como Jurado' : 'Revisar como Asesor'}</span>
                  </button>
                </div>
                );
              })
            )}
          </div>
        </section>
      ) : section === 'doc-mis-asesorados' ? (
        /* MIS ASESORADOS (EXCLUSIVO COMO ASESOR) */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Mis Asesorados
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyectos de tesis donde usted ha sido designado como Docente Asesor
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {misAsesorados.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                No registra proyectos asesorados actualmente.
              </div>
            ) : (
              misAsesorados.map(({ expediente: exp }) => {
                const rdAsesorNotificada = Boolean(
                  exp.resolucion_asesor_nro &&
                    (exp.resolucion_asesor_data?.recepcionada_ui ||
                      exp.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
                      exp.etapa_actual >= 3)
                );
                return (
                <div
                  key={exp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                        {exp.codigo_proyecto_institucional || exp.codigo_std}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px]">
                        Asesor
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        Etapa {exp.etapa_actual} de 7
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{exp.titulo}</p>
                    <p className="text-slate-500">Tesista: {exp.tesista_nombre}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rdAsesorNotificada && (
                      <button
                        type="button"
                        onClick={() =>
                          setDocModal({
                            isOpen: true,
                            tipo: 'RESOLUCION_ASESOR',
                            data: {
                              ...exp,
                              numero_resolucion: exp.resolucion_asesor_nro
                            },
                            pdfUrl: exp.resolucion_asesor_data?.archivo_pdf_url || null,
                            pdfNombre:
                              exp.resolucion_asesor_data?.archivo_pdf_nombre ||
                              `RD_Asesor_${exp.codigo_proyecto_institucional || exp.codigo_std}.pdf`
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Ver RD Asesor</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedExpSeguimiento(exp)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Ver seguimiento</span>
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>
        </section>
      ) : section === 'doc-mis-jurados' ? (
        /* MIS JURADOS (EXCLUSIVO COMO JURADO DE OTROS TESISTAS) */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Mis Jurados
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyectos de otros tesistas donde participa como miembro del Jurado Evaluador
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {misJurados.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                No registra proyectos asignados como Jurado Evaluador actualmente.
              </div>
            ) : (
              misJurados.map(({ expediente: exp, cargoJurado }) => (
                <div
                  key={exp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                        {exp.codigo_proyecto_institucional || exp.codigo_std}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-bold text-[10px]">
                        Jurado ({cargoJurado})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        Etapa {exp.etapa_actual} de 7
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{exp.titulo}</p>
                    <p className="text-slate-500">
                      Tesista: {exp.tesista_nombre} • Asesor: {exp.asesor_nombre || 'No asignado'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(exp.proyecto_subsanado_url || exp.proyecto_url) && (
                      <button
                        type="button"
                        onClick={() =>
                          setDocModal({
                            isOpen: true,
                            tipo: 'FORMATO_A1',
                            data: exp,
                            pdfUrl: exp.proyecto_subsanado_url || exp.proyecto_url || null,
                            pdfNombre:
                              exp.proyecto_nombre ||
                              `Anteproyecto_${exp.codigo_proyecto_institucional || exp.codigo_std}.pdf`
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Ver Anteproyecto</span>
                      </button>
                    )}
                    {exp.resolucion_jurado_nro && (
                      <button
                        type="button"
                        onClick={() =>
                          setDocModal({
                            isOpen: true,
                            tipo: 'RESOLUCION_JURADOS',
                            data: {
                              ...exp,
                              numero_resolucion: exp.resolucion_jurado_nro
                            },
                            pdfUrl: exp.resolucion_jurados_data?.archivo_pdf_url || null,
                            pdfNombre:
                              exp.resolucion_jurados_data?.archivo_pdf_nombre ||
                              `RD_Jurado_${exp.codigo_proyecto_institucional || exp.codigo_std}.pdf`
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold inline-flex items-center gap-1.5 shadow-2xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Ver RD Jurado</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedExpSeguimiento(exp)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                      <span>Ver seguimiento</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : (
        /* HISTORIAL */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Historial de revisiones y dictámenes
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {historialEvaluaciones.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                Aún no se registran evaluaciones en el historial.
              </div>
            ) : (
              historialEvaluaciones.map(h => (
                <div
                  key={h.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394]">{h.codigo}</span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-600">{h.detalle}</span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{h.titulo}</p>
                    <p className="text-slate-500">Tesista: {h.tesista}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full border font-bold text-[11px] shrink-0 ${
                      h.aprobado
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {h.estadoLabel}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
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
