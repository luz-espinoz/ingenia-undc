import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Eye
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { EmbeddedPdfPreview } from '../common/EmbeddedPdfPreview';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { emitAppToast } from '../common/ToastContainer';

export interface DocentePortalViewProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

type DocenteMenuSection = 'doc-por-revisar' | 'doc-mis-asesorados' | 'doc-historial';

interface EvaluacionItem {
  key: string;
  expediente: ExpedienteTitulacion;
  tipoEvaluacion:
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
  if (s === 'APROBADO' || s === 'FAVORABLE' || s === 'APTO') {
    return {
      label: 'Aprobado',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
    };
  }
  if (s === 'OBSERVADO' || s === 'NO_APTO' || s === 'DESFAVORABLE') {
    return {
      label: 'Observado',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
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

  const esJuradoRol = currentUser.rol === 'Jurado Evaluador';
  const esModoJuradoUnico = useMemo(
    () => esJuradoRol && dbService.getUsers().filter(u => u.rol === 'Jurado Evaluador').length <= 1,
    [esJuradoRol, expedientes]
  );

  const section: DocenteMenuSection = useMemo(() => {
    if (activeSection === 'doc-mis-asesorados' || activeSection === 'doc-estudiantes-cargo') {
      return 'doc-mis-asesorados';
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
      .filter(it => (esJuradoRol ? Boolean(it.cargoJurado && it.cargoJurado !== 'Accesitario') : it.esAsesor || Boolean(it.cargoJurado)));
  }, [expedientes, currentUser, esJuradoRol, esModoJuradoUnico]);

  const pendientesEvaluacion = useMemo<EvaluacionItem[]>(() => {
    const out: EvaluacionItem[] = [];

    for (const exp of expedientes) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);

      if (!esJuradoRol) {
        if (!dbService.esAsesorDelExpediente(currentUser, exp)) continue;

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
        if (permFinal.permitido && exp.informe_final_url && !exp.vbo_asesor_informe_final?.emitido && sust?.aptitud_jurado !== 'APTO') {
          out.push({
            key: `${exp.id}::E5_VBO_FINAL`,
            expediente: exp,
            tipoEvaluacion: 'E5_VBO_FINAL',
            etiquetaFase: 'Informe Final de Tesis',
            pdfUrl: exp.informe_final_url,
            archivoBloqueado: true
          });
        }
      } else {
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
        if (permApt.permitido && exp.informe_final_url && sust?.aptitud_jurado !== 'APTO') {
          out.push({
            key: `${exp.id}::E5_APTITUD`,
            expediente: exp,
            tipoEvaluacion: 'E5_APTITUD_JURADO',
            etiquetaFase: 'Declaración de Aptitud — Informe Final',
            pdfUrl: exp.informe_final_url,
            archivoBloqueado: true,
            miCargoJurado: miCargo
          });
        }

        const permSust = validarPermisoYPrecondicion('E6_CALIFICAR_SUSTENTACION', currentUser.rol, exp, { sust });
        if (permSust.permitido && !sust?.acta_sustentacion_data && !exp.acta_sustentacion_data) {
          out.push({
            key: `${exp.id}::E6_SUSTENTACION`,
            expediente: exp,
            tipoEvaluacion: 'E6_SUSTENTACION',
            etiquetaFase: 'Calificación de Sustentación Pública',
            pdfUrl: exp.informe_final_url || '',
            archivoBloqueado: true,
            miCargoJurado: miCargo
          });
        }

        const permHc = validarPermisoYPrecondicion('E6_FIRMAR_HOJA_CONFORMIDAD', currentUser.rol, exp, { sust });
        if (permHc.permitido && !sust?.hoja_conformidad_firmada && !exp.hoja_conformidad_data) {
          out.push({
            key: `${exp.id}::E6_HOJA_CONFORMIDAD`,
            expediente: exp,
            tipoEvaluacion: 'E6_HOJA_CONFORMIDAD',
            etiquetaFase: 'Firma de Hoja de Conformidad (Post-Sustentación)',
            pdfUrl: exp.informe_final_url || '',
            archivoBloqueado: true,
            miCargoJurado: miCargo
          });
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

    for (const { expediente: exp, jurado: jur, cargoJurado } of misExpedientesAsignados) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);
      const cod = exp.codigo_proyecto_institucional || exp.codigo_std || exp.id;

      if (!esJuradoRol) {
        if (exp.vbo_asesor_proyecto?.emitido) {
          out.push({
            id: `h-vbo-${exp.id}`,
            codigo: cod,
            tesista: exp.tesista_nombre,
            titulo: exp.titulo,
            detalle: 'Revisión de Anteproyecto',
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
              detalle: `Informe Parcial N° ${inf.numero_informe}`,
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
        dbService.evaluarInformeParcialAsesor(
          expediente.id,
          numeroInforme || 1,
          aprobado ? 'APROBADO' : 'OBSERVADO',
          textoEfectivo
        );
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
        const notaNum = aprobado ? Math.max(11, Math.min(20, Number(notaSustentacion) || 18)) : 9;
        dbService.calificarActoSustentacion(expediente.id, {
          notaCuantitativa: notaNum,
          calificacionCualitativa: aprobado
            ? notaNum >= 18
              ? 'APROBADO_CON_EXCELENCIA'
              : 'APROBADO_POR_UNANIMIDAD'
            : 'DESAPROBADO',
          numeroActa: `ACTA-SUST-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
          acuerdos: [textoEfectivo]
        });
      } else if (tipoEvaluacion === 'E6_HOJA_CONFORMIDAD') {
        dbService.firmarHojaConformidadJurados(expediente.id, textoEfectivo);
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
          {esJuradoRol ? 'Portal del Jurado Evaluador' : 'Portal del Asesor de Tesis'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {esJuradoRol
            ? 'Revise los proyectos e informes asignados y emita su dictamen colegiado.'
            : 'Revise los avances de sus tesistas y otorgue su visto bueno o solicite correcciones.'}
        </p>
      </div>

      {/* 3 Tarjetas KPI clickeables */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mis asesorados / asignados</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">
              {misExpedientesAsignados.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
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
                  {esJuradoRol ? 'Tu Dictamen' : 'Revisión de Asesor'}
                </h2>
                <p className="text-slate-600 dark:text-slate-300 font-semibold mt-1 leading-snug">
                  {activeEvalItem.expediente.titulo}
                </p>
                <p className="text-slate-500 mt-1">
                  Tesista: <strong className="text-slate-800 dark:text-slate-200">{activeEvalItem.expediente.tesista_nombre}</strong>
                </p>
              </div>

              {/* Si es Jurado Evaluador: 3 pills visuales con el voto en vivo de Presidente, Secretario y Vocal */}
              {esJuradoRol && (() => {
                const exp = activeEvalItem.expediente;
                const jur = dbService.getJuradoByExpedienteId(exp.id);
                const miembros = [
                  {
                    cargo: 'Presidente' as const,
                    nombre: jur?.presidente_nombre || 'Presidente',
                    voto: exp.dictamenes_detallados?.presidente?.sentido || jur?.dictamen_presidente || 'PENDIENTE'
                  },
                  {
                    cargo: 'Secretario' as const,
                    nombre: jur?.secretario_nombre || 'Secretario',
                    voto: exp.dictamenes_detallados?.secretario?.sentido || jur?.dictamen_secretario || 'PENDIENTE'
                  },
                  {
                    cargo: 'Vocal' as const,
                    nombre: jur?.vocal_nombre || 'Vocal',
                    voto: exp.dictamenes_detallados?.vocal?.sentido || jur?.dictamen_vocal || 'PENDIENTE'
                  }
                ];

                return (
                  <div className="space-y-2">
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      Estado de votación del Jurado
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

              {/* Si está en fase de Sustentación (Etapa 6): Formulario limpio de nota */}
              {activeEvalItem.tipoEvaluacion === 'E6_SUSTENTACION' && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nota de sustentación (0 a 20)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={notaSustentacion}
                    onChange={e => setNotaSustentacion(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-black text-base text-[#0b5394]"
                  />
                </div>
              )}

              {/* Campo de comentarios / observaciones */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {esJuradoRol ? 'Observaciones o comentarios' : 'Comentarios para el tesista'}
                </label>
                <textarea
                  rows={4}
                  value={comentarioInput}
                  onChange={e => setComentarioInput(e.target.value)}
                  placeholder={
                    esJuradoRol
                      ? 'Escriba sus apreciaciones o las observaciones que el tesista debe levantar...'
                      : 'Ingrese sus recomendaciones o puntos a corregir antes de continuar...'
                  }
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0b5394]"
                />
              </div>

              {/* 2 botones claros según rol */}
              {esJuradoRol ? (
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
              Entregas pendientes de {esJuradoRol ? 'dictamen' : 'revisión'}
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
              pendientesEvaluacion.map(item => (
                <div
                  key={item.key}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                        {item.expediente.codigo_proyecto_institucional || item.expediente.codigo_std}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                        {item.etiquetaFase}
                      </span>
                      {item.miCargoJurado && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px]">
                          Cargo: {item.miCargoJurado}
                        </span>
                      )}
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
                    <span>{esJuradoRol ? 'Evaluar entrega' : 'Revisar entrega'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      ) : section === 'doc-mis-asesorados' ? (
        /* MIS ASESORADOS / PROYECTOS ASIGNADOS */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Proyectos asignados a mi cargo
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {misExpedientesAsignados.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                No registra proyectos asignados actualmente.
              </div>
            ) : (
              misExpedientesAsignados.map(({ expediente: exp, funciones }) => (
                <div
                  key={exp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                        {exp.codigo_proyecto_institucional || exp.codigo_std}
                      </span>
                      {funciones.map(fn => (
                        <span
                          key={fn}
                          className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[10px]"
                        >
                          {fn}
                        </span>
                      ))}
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        Etapa {exp.etapa_actual} de 7
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{exp.titulo}</p>
                    <p className="text-slate-500">Tesista: {exp.tesista_nombre}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedExpSeguimiento(exp)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                    <span>Ver seguimiento</span>
                  </button>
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
    </div>
  );
};
