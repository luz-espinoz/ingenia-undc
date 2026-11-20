import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Upload,
  Eye,
  CheckCircle2,
  Download,
  ClipboardCheck,
  Filter,
  ArrowLeft,
  PlusCircle,
  Lock
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  ModalidadProyectoDocente,
  ProyectoInvestigacionDocente,
  Usuario,
  TipoDocumentoOficial
} from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';
import { ExpedienteSeguimientoView } from '../gedipi/ExpedienteSeguimientoView';
import { TurnoEstadoBanner, CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';

interface DocenteGedipiPortalProps {
  currentUser: Usuario;
  activeSection?: string | null;
  onSelectSection?: (sec: string) => void;
}

type EvaluacionTarget = {
  expediente: ExpedienteTitulacion;
  tipoEvaluacion:
    | 'E2_VBO_PROYECTO'
    | 'E4_INFORME_PARCIAL'
    | 'E5_VBO_FINAL'
    | 'E3_DICTAMEN_PROYECTO'
    | 'E5_APTITUD_JURADO'
    | 'E6_SUSTENTACION';
  etiquetaFase: string;
  numeroInforme?: 1 | 2 | 3;
  pdfReferencia: string;
};

export const DocenteGedipiPortal: React.FC<DocenteGedipiPortalProps> = ({
  currentUser,
  activeSection,
  onSelectSection
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [proyectosDoc, setProyectosDoc] = useState<ProyectoInvestigacionDocente[]>(() =>
    dbService.getProyectosDocentes()
  );

  // Ver seguimiento de estudiante
  const [selectedExpForVer, setSelectedExpForVer] = useState<ExpedienteTitulacion | null>(null);
  const [filtroFuncion, setFiltroFuncion] = useState<
    'TODAS' | 'ASESOR' | 'JURADO PRESIDENTE' | 'JURADO SECRETARIO' | 'JURADO VOCAL'
  >('TODAS');

  // Evaluar proyecto de estudiante (Manual: Sí / No + Observación)
  const [evalTarget, setEvalTarget] = useState<EvaluacionTarget | null>(null);
  const [evalDecision, setEvalDecision] = useState<'SI' | 'NO'>('SI');
  const [evalObservacion, setEvalObservacion] = useState(
    'Cumple con la estructura metodológica y las normas de citación vigentes UNDC.'
  );
  const [cargoJurado, setCargoJurado] = useState<'Presidente' | 'Secretario' | 'Vocal'>('Presidente');
  const [notaSustentacion, setNotaSustentacion] = useState('18');

  // Proyecto Docente propio states
  const [modalidadDocente, setModalidadDocente] = useState<ModalidadProyectoDocente>('Proyecto Docente Investigador');
  const [tituloDoc, setTituloDoc] = useState('');
  const [escuelaDoc, setEscuelaDoc] = useState('Ingeniería de Sistemas');
  const [lineaDoc, setLineaDoc] = useState('Inteligencia Artificial y Agricultura de Precisión en la Costa Sur');
  const [resumenDoc, setResumenDoc] = useState('');
  const [financiamientoDoc, setFinanciamientoDoc] = useState<'Autofinanciado' | 'Financiamiento Interno'>('Financiamiento Interno');

  // Subida archivo/trimestral/final docente propio
  const [selectedDocProjectId, setSelectedDocProjectId] = useState<string>(proyectosDoc[0]?.id || '');
  const [trimestreNum, setTrimestreNum] = useState<1 | 2 | 3 | 4>(3);
  const [trimTitulo, setTrimTitulo] = useState('Avance Metodológico y Validación de Campo');
  const [trimArchivo, setTrimArchivo] = useState('Informe_Trimestral_Docente_2026.pdf');
  const [docModal, setDocModal] = useState<{ isOpen: boolean; tipo: TipoDocumentoOficial; data: any }>({
    isOpen: false,
    tipo: 'FORMATO_A1',
    data: null
  });

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      const freshExp = dbService.getExpedientes();
      const freshPDoc = dbService.getProyectosDocentes();
      setExpedientes(freshExp);
      setProyectosDoc(freshPDoc);
      if (selectedExpForVer) {
        const up = freshExp.find(e => e.id === selectedExpForVer.id);
        if (up) setSelectedExpForVer(up);
      }
    });
    return () => unsub();
  }, [selectedExpForVer]);

  const section = activeSection && activeSection.startsWith('doc-') ? activeSection : 'doc-evaluar-estudiantes';

  useEffect(() => {
    setSelectedExpForVer(null);
    setEvalTarget(null);
  }, [section]);

  const refresh = () => {
    setExpedientes(dbService.getExpedientes());
    setProyectosDoc(dbService.getProyectosDocentes());
  };

  // Identificar función del usuario en cada expediente de estudiantes
  const expedientesConFuncion = useMemo(() => {
    const nameLower = currentUser.nombre.toLowerCase();
    return expedientes.map(exp => {
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const funciones: string[] = [];
      if (exp.asesor_id === currentUser.id || exp.asesor_nombre.toLowerCase() === nameLower || currentUser.rol === 'Asesor / Coasesor') {
        funciones.push('ASESOR');
      }
      if (jur?.presidente_nombre?.toLowerCase().includes(nameLower.split(' ').slice(-1)[0]) || currentUser.rol === 'Jurado Evaluador') {
        funciones.push('JURADO PRESIDENTE');
      }
      if (jur?.secretario_nombre?.toLowerCase().includes(nameLower.split(' ').slice(-1)[0])) {
        funciones.push('JURADO SECRETARIO');
      }
      if (jur?.vocal_nombre?.toLowerCase().includes(nameLower.split(' ').slice(-1)[0])) {
        funciones.push('JURADO VOCAL');
      }
      return { expediente: exp, jurado: jur, funciones };
    });
  }, [expedientes, currentUser]);

  // Calcular evaluaciones pendientes para "EVALUAR PROYECTOS DE ESTUDIANTES"
  const evaluacionesPendientes = useMemo<EvaluacionTarget[]>(() => {
    const out: EvaluacionTarget[] = [];
    for (const exp of expedientes) {
      const infs = dbService.getInformesByExpediente(exp.id);
      const jur = dbService.getJuradoByExpedienteId(exp.id);
      const sust = dbService.getSustentacionByExpediente(exp.id);

      if (currentUser.rol === 'Asesor / Coasesor') {
        const permVbo = validarPermisoYPrecondicion('E2_VBO_ASESOR', currentUser.rol, exp);
        if (permVbo.permitido && !exp.vbo_asesor_proyecto?.emitido) {
          out.push({
            expediente: exp,
            tipoEvaluacion: 'E2_VBO_PROYECTO',
            etiquetaFase: 'V°B° de Anteproyecto de Tesis',
            pdfReferencia: exp.proyecto_url || `/docs/proyectos/Anteproyecto_${exp.codigo_std}.pdf`
          });
        }
        for (const inf of infs) {
          if (inf.archivo_url && inf.conformidad_asesor === 'PENDIENTE') {
            out.push({
              expediente: exp,
              tipoEvaluacion: 'E4_INFORME_PARCIAL',
              etiquetaFase: `Revisión de Informe Parcial N° ${inf.numero_informe} (${inf.plazo_dias}d)`,
              numeroInforme: inf.numero_informe,
              pdfReferencia: inf.archivo_url
            });
          }
        }
        const permFinal = validarPermisoYPrecondicion('E5_VBO_ASESOR_INFORME_FINAL', currentUser.rol, exp, { informes: infs });
        if (permFinal.permitido && exp.informe_final_url && sust?.aptitud_jurado !== 'APTO') {
          out.push({
            expediente: exp,
            tipoEvaluacion: 'E5_VBO_FINAL',
            etiquetaFase: 'Visto Bueno a Informe Final de Tesis',
            pdfReferencia: exp.informe_final_url
          });
        }
      } else {
        // Jurado Evaluador
        const permDict = validarPermisoYPrecondicion('E3_EMITIR_DICTAMEN_JURADO', currentUser.rol, exp, { jurado: jur });
        if (
          permDict.permitido &&
          jur &&
          (jur.dictamen_presidente === 'PENDIENTE' ||
            jur.dictamen_secretario === 'PENDIENTE' ||
            jur.dictamen_vocal === 'PENDIENTE')
        ) {
          out.push({
            expediente: exp,
            tipoEvaluacion: 'E3_DICTAMEN_PROYECTO',
            etiquetaFase: 'Dictamen de Revisión de Anteproyecto (Etapa 3)',
            pdfReferencia: exp.proyecto_url || `/docs/proyectos/Anteproyecto_${exp.codigo_std}.pdf`
          });
        }
        const permApt = validarPermisoYPrecondicion('E5_DICTAMINAR_APTITUD_JURADO', currentUser.rol, exp, { sust });
        if (permApt.permitido && exp.informe_final_url && sust?.aptitud_jurado !== 'APTO') {
          out.push({
            expediente: exp,
            tipoEvaluacion: 'E5_APTITUD_JURADO',
            etiquetaFase: 'Dictamen de Aptitud de Informe Final (Etapa 5)',
            pdfReferencia: exp.informe_final_url
          });
        }
        const permSust = validarPermisoYPrecondicion('E6_CALIFICAR_SUSTENTACION', currentUser.rol, exp, { sust });
        if (permSust.permitido && !sust?.acta_sustentacion_data && !sust?.nota_acta) {
          out.push({
            expediente: exp,
            tipoEvaluacion: 'E6_SUSTENTACION',
            etiquetaFase: 'Calificación de Sustentación y Acta Final (Etapa 6)',
            pdfReferencia: exp.informe_final_url || `/docs/informe_final/${exp.codigo_std}.pdf`
          });
        }
      }
    }
    return out;
  }, [expedientes, currentUser.rol]);

  // =========================================================================
  // 1. MIS PROYECTOS (DOCENTE)
  // =========================================================================
  if (section === 'doc-mis-proyectos') {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-xs overflow-hidden">
        <div className="bg-[#0b5394] text-white px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-black uppercase tracking-wide flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span>MIS PROYECTOS DE INVESTIGACIÓN DOCENTE</span>
          </h2>
          <button
            type="button"
            onClick={() => onSelectSection?.('doc-nuevo-proyecto')}
            className="px-3 py-1 bg-white text-[#0b5394] text-xs font-black rounded hover:bg-blue-50"
          >
            + INICIAR PROYECTO
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                <th className="py-2.5 px-4 font-black">CÓDIGO</th>
                <th className="py-2.5 px-4 font-black">TÍTULO</th>
                <th className="py-2.5 px-4 font-black">MODALIDAD</th>
                <th className="py-2.5 px-4 font-black">AVANCES</th>
                <th className="py-2.5 px-4 font-black">ESTADO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {proyectosDoc.map(p => (
                <tr key={p.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/60">
                  <td className="py-3 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300">{p.codigo_proyecto}</td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{p.titulo}</td>
                  <td className="py-3 px-4">{p.modalidad}</td>
                  <td className="py-3 px-4 font-mono">{p.informes_trimestrales?.length || 0} / 4 Trim.</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-[#0b5394]">
                      {p.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. INICIAR UN NUEVO PROYECTO (DOCENTE ORDINARIO / INVESTIGADOR / CONTRATADO)
  // =========================================================================
  if (section === 'doc-nuevo-proyecto') {
    const handleCrearProyectoDocente = (e: React.FormEvent) => {
      e.preventDefault();
      if (!tituloDoc.trim()) {
        emitAppToast({ title: 'Título Requerido', message: 'Ingrese el título del proyecto docente.', variant: 'warning' });
        return;
      }
      const created = dbService.crearProyectoDocente({
        docente_lider_id: currentUser.id,
        docente_lider_nombre: currentUser.nombre,
        modalidad: modalidadDocente,
        tipo_financiamiento: financiamientoDoc,
        monto_soles: financiamientoDoc === 'Financiamiento Interno' ? 25000 : 0,
        coautores: [],
        escuela_profesional: escuelaDoc,
        linea_investigacion: lineaDoc,
        titulo: tituloDoc.trim(),
        resumen: resumenDoc.trim() || 'Proyecto de investigación institucional formulado según normativa UNDC.'
      });
      emitAppToast({
        title: 'Proyecto Docente Registrado',
        message: `${created.codigo_proyecto} creado exitosamente.`,
        variant: 'success'
      });
      setTituloDoc('');
      setResumenDoc('');
      refresh();
      onSelectSection?.('doc-mis-proyectos');
    };

    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-sm overflow-hidden">
        <div className="bg-[#0b5394] text-white px-5 py-3 font-black text-sm uppercase flex items-center gap-2">
          <PlusCircle className="w-4 h-4" />
          <span>INICIAR UN NUEVO PROYECTO DOCENTE</span>
        </div>

        <form onSubmit={handleCrearProyectoDocente} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold uppercase text-slate-600 dark:text-slate-300 mb-1.5">
              Tipo / Categoría Docente:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  'Proyecto Docente Ordinario',
                  'Proyecto Docente Investigador',
                  'Proyecto Docente Contratado'
                ] as ModalidadProyectoDocente[]
              ).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModalidadDocente(m)}
                  className={`p-3 rounded border text-left font-bold transition-colors ${
                    modalidadDocente === m
                      ? 'border-[#0b5394] bg-blue-50 text-[#0b5394]'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.replace('Proyecto ', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Título del Proyecto *</label>
            <input
              type="text"
              required
              value={tituloDoc}
              onChange={e => setTituloDoc(e.target.value)}
              placeholder="Ej. Modelamiento predictivo de calidad hídrica en la cuenca de Cañete..."
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Escuela Profesional</label>
              <select
                value={escuelaDoc}
                onChange={e => setEscuelaDoc(e.target.value)}
                className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
              >
                {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                  <option key={ep.id} value={ep.nombre}>
                    {ep.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Financiamiento</label>
              <select
                value={financiamientoDoc}
                onChange={e => setFinanciamientoDoc(e.target.value as any)}
                className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
              >
                <option value="Financiamiento Interno">Financiamiento Interno UNDC</option>
                <option value="Autofinanciado">Autofinanciado</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Línea de Investigación</label>
            <input
              type="text"
              value={lineaDoc}
              onChange={e => setLineaDoc(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Resumen Ejecutivo</label>
            <textarea
              rows={3}
              value={resumenDoc}
              onChange={e => setResumenDoc(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#146c43] hover:bg-[#105736] text-white font-black rounded shadow-xs"
            >
              REGISTRAR PROYECTO DOCENTE
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // 3, 4 y 5. SUBIR ARCHIVO PROYECTO / INFORME TRIMESTRAL / INFORME FINAL DOCENTE
  // =========================================================================
  if (section === 'doc-subir-proyecto' || section === 'doc-subir-trimestral' || section === 'doc-subir-final') {
    const modoDoc: 'ARCHIVO' | 'TRIMESTRAL' | 'FINAL' =
      section === 'doc-subir-trimestral'
        ? 'TRIMESTRAL'
        : section === 'doc-subir-final'
        ? 'FINAL'
        : 'ARCHIVO';

    const handleSubirAvanceDocente = (e: React.FormEvent) => {
      e.preventDefault();
      const targetId = selectedDocProjectId || proyectosDoc[0]?.id;
      if (!targetId) return;
      dbService.entregarInformeTrimestralDocente(targetId, {
        trimestre: modoDoc === 'FINAL' ? 4 : trimestreNum,
        titulo_avance:
          modoDoc === 'ARCHIVO'
            ? `Proyecto Completo — ${trimTitulo}`
            : modoDoc === 'FINAL'
            ? `Informe Final de Investigación Docente — ${trimTitulo}`
            : `Informe Trimestral ${trimestreNum} — ${trimTitulo}`,
        resumen_actividades: 'Entrega formal registrada desde Portal Docente GEDIPI para revisión del Comité.',
        porcentaje_avance: modoDoc === 'FINAL' ? 100 : trimestreNum * 25,
        archivo_url: `/uploads/${trimArchivo}`
      });
      emitAppToast({
        title: 'Documento Registrado',
        message: 'Entrega cargada y notificada al Comité de Investigación.',
        variant: 'success'
      });
      refresh();
    };

    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-sm overflow-hidden">
        <div className="bg-[#0b5394] text-white px-5 py-3 font-black text-sm uppercase flex items-center gap-2">
          <Upload className="w-4 h-4" />
          <span>
            {modoDoc === 'ARCHIVO'
              ? 'SUBIR ARCHIVO DE PROYECTO DOCENTE'
              : modoDoc === 'TRIMESTRAL'
              ? 'SUBIR INFORME TRIMESTRAL DOCENTE'
              : 'SUBIR INFORME FINAL DOCENTE'}
          </span>
        </div>

        <form onSubmit={handleSubirAvanceDocente} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Proyecto Docente Seleccionado:</label>
            <select
              value={selectedDocProjectId}
              onChange={e => setSelectedDocProjectId(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-semibold"
            >
              {proyectosDoc.map(p => (
                <option key={p.id} value={p.id}>
                  {p.codigo_proyecto} — {p.titulo}
                </option>
              ))}
            </select>
          </div>

          {modoDoc === 'TRIMESTRAL' && (
            <div>
              <label className="block font-bold mb-1">Trimestre a Reportar:</label>
              <select
                value={trimestreNum}
                onChange={e => setTrimestreNum(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
              >
                <option value={1}>Trimestre 1 (25%)</option>
                <option value={2}>Trimestre 2 (50%)</option>
                <option value={3}>Trimestre 3 (75%)</option>
                <option value={4}>Trimestre 4 (100%)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block font-bold mb-1">Descripción / Título del Entregable:</label>
            <input
              type="text"
              value={trimTitulo}
              onChange={e => setTrimTitulo(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Archivo PDF:</label>
            <input
              type="text"
              value={trimArchivo}
              onChange={e => setTrimArchivo(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-mono"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-black rounded shadow-xs inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>SUBIR ARCHIVO</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // 6. PROYECTOS DE ESTUDIANTES A CARGO (FILTRO NOMBRE DE LA FUNCIÓN + VER)
  // =========================================================================
  if (section === 'doc-estudiantes-cargo') {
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

    const listaFiltrada = expedientesConFuncion.filter(item => {
      if (filtroFuncion === 'TODAS') return true;
      return item.funciones.includes(filtroFuncion);
    });

    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-xs overflow-hidden">
        <div className="bg-[#0b5394] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-black uppercase tracking-wide">
            PROYECTOS DE ESTUDIANTES A CARGO
          </h2>

          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5" />
            <label htmlFor="filtro-funcion-docente" className="font-bold uppercase">
              NOMBRE DE LA FUNCIÓN:
            </label>
            <select
              id="filtro-funcion-docente"
              value={filtroFuncion}
              onChange={e => setFiltroFuncion(e.target.value as any)}
              className="bg-white text-slate-900 font-bold rounded px-2.5 py-1 text-xs"
            >
              <option value="TODAS">TODAS LAS FUNCIONES</option>
              <option value="ASESOR">ASESOR</option>
              <option value="JURADO PRESIDENTE">JURADO PRESIDENTE</option>
              <option value="JURADO SECRETARIO">JURADO SECRETARIO</option>
              <option value="JURADO VOCAL">JURADO VOCAL</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                <th className="py-2.5 px-4 font-black">CÓDIGO</th>
                <th className="py-2.5 px-4 font-black">TESISTA Y TÍTULO</th>
                <th className="py-2.5 px-4 font-black">FUNCIÓN</th>
                <th className="py-2.5 px-4 font-black">ETAPA</th>
                <th className="py-2.5 px-4 font-black text-right">DETALLE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {listaFiltrada.map(({ expediente, funciones }) => (
                <tr key={expediente.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300">
                    {expediente.codigo_std}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900 dark:text-white">{expediente.titulo}</p>
                    <p className="text-[11px] text-slate-500">Tesista: {expediente.tesista_nombre}</p>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {(funciones.length > 0 ? funciones : ['MIEMBRO']).map(f => (
                        <span key={f} className="px-2 py-0.5 rounded bg-blue-100 text-[#0b5394] font-bold text-[10px]">
                          {f}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-bold">Etapa {expediente.etapa_actual} / 7</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedExpForVer(expediente)}
                      className="px-3.5 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded text-xs inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>VER</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. EVALUAR PROYECTOS DE ESTUDIANTES (FILA VERDE + BOTÓN EVALUAR + SÍ / NO)
  // =========================================================================
  const handleEnviarEvaluacionManual = () => {
    if (!evalTarget) return;
    const { expediente, tipoEvaluacion, numeroInforme } = evalTarget;
    const aprobado = evalDecision === 'SI';

    try {
      if (tipoEvaluacion === 'E2_VBO_PROYECTO') {
        dbService.emitirVboAsesorProyecto(expediente.id, evalObservacion, aprobado);
      } else if (tipoEvaluacion === 'E4_INFORME_PARCIAL') {
        dbService.evaluarInformeParcialAsesor(
          expediente.id,
          numeroInforme || 1,
          aprobado ? 'APROBADO' : 'OBSERVADO',
          evalObservacion
        );
      } else if (tipoEvaluacion === 'E5_VBO_FINAL') {
        dbService.emitirVboAsesorInformeFinal(expediente.id, evalObservacion, aprobado);
      } else if (tipoEvaluacion === 'E3_DICTAMEN_PROYECTO') {
        dbService.emitirDictamenIndividualJurado(
          expediente.id,
          cargoJurado,
          aprobado ? 'APROBADO' : 'OBSERVADO',
          aprobado ? [] : [evalObservacion],
          {
            coherencia_titulo_problema: aprobado,
            metodologia_adecuada: aprobado,
            viabilidad_recursos: true,
            referencias_actualizadas: true
          }
        );
      } else if (tipoEvaluacion === 'E5_APTITUD_JURADO') {
        dbService.dictaminarAptitudJurado(
          expediente.id,
          cargoJurado,
          aprobado,
          {
            fecha: '2026-11-24',
            hora: '10:00 AM',
            lugar: 'Auditorio Central UNDC — Sede Casa Blanca',
            modalidad: 'PRESENCIAL'
          },
          aprobado ? undefined : evalObservacion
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
          acuerdos: [evalObservacion]
        });
      }

      emitAppToast({
        title: aprobado ? 'Visto Bueno / Aprobación Registrada' : 'Observación Registrada',
        message: `Evaluación guardada para ${expediente.codigo_std}. Se desbloquea la fase correspondiente en el portal del Estudiante.`,
        variant: 'success'
      });
      setEvalTarget(null);
      refresh();
    } catch (err: any) {
      emitAppToast({ title: 'Candado Reglamentario', message: err.message, variant: 'warning' });
    }
  };

  if (evalTarget) {
    const exp = evalTarget.expediente;
    const permCheck = validarPermisoYPrecondicion(
      evalTarget.tipoEvaluacion === 'E2_VBO_PROYECTO'
        ? 'E2_VBO_ASESOR'
        : evalTarget.tipoEvaluacion === 'E4_INFORME_PARCIAL'
        ? 'E4_EVALUAR_INFORME_PARCIAL'
        : evalTarget.tipoEvaluacion === 'E5_VBO_FINAL'
        ? 'E5_VBO_ASESOR_INFORME_FINAL'
        : evalTarget.tipoEvaluacion === 'E3_DICTAMEN_PROYECTO'
        ? 'E3_EMITIR_DICTAMEN_JURADO'
        : evalTarget.tipoEvaluacion === 'E5_APTITUD_JURADO'
        ? 'E5_DICTAMINAR_APTITUD_JURADO'
        : 'E6_CALIFICAR_SUSTENTACION',
      currentUser.rol,
      exp,
      {
        jurado: dbService.getJuradoByExpedienteId(exp.id),
        informes: dbService.getInformesByExpediente(exp.id),
        sust: dbService.getSustentacionByExpediente(exp.id)
      }
    );

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setEvalTarget(null)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>VOLVER A EVALUACIONES PENDIENTES</span>
        </button>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-sm overflow-hidden">
          <div className="bg-[#0b5394] text-white px-5 py-3 font-black text-sm uppercase">
            EVALUACIÓN DE FASE — {evalTarget.etiquetaFase}
          </div>

          <div className="p-5 space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded border border-slate-200 dark:border-slate-700">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Expediente / Tesista:</span>
                <p className="font-bold text-slate-900 dark:text-white">
                  {exp.codigo_std} — {exp.tesista_nombre}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Título del Proyecto:</span>
                <p className="font-bold text-slate-900 dark:text-white">{exp.titulo}</p>
              </div>
              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="font-mono text-[#0b5394] dark:text-sky-300">
                  Documento adjunto: {evalTarget.pdfReferencia}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDocModal({
                      isOpen: true,
                      tipo: 'FORMATO_A1',
                      data: {
                        codigo_std: exp.codigo_std,
                        tesista_nombre: exp.tesista_nombre,
                        tesista_codigo: '202010452',
                        facultad: exp.facultad,
                        escuela_profesional: exp.escuela_profesional,
                        linea_investigacion: exp.linea_investigacion,
                        titulo: exp.titulo,
                        asesor_nombre: exp.asesor_nombre,
                        resumen: exp.resumen
                      }
                    })
                  }
                  className="px-3.5 py-1.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>DESCARGAR / VER PDF ADJUNTO</span>
                </button>
              </div>
            </div>

            {!permCheck.permitido && <CandadoAccionAlert permiso={permCheck} />}

            {currentUser.rol === 'Jurado Evaluador' &&
              (evalTarget.tipoEvaluacion === 'E3_DICTAMEN_PROYECTO' ||
                evalTarget.tipoEvaluacion === 'E5_APTITUD_JURADO') && (
                <div>
                  <label className="block font-bold mb-1">Cargo en el Jurado Evaluador:</label>
                  <select
                    value={cargoJurado}
                    onChange={e => setCargoJurado(e.target.value as any)}
                    className="p-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="Presidente">Presidente</option>
                    <option value="Secretario">Secretario</option>
                    <option value="Vocal">Vocal</option>
                  </select>
                </div>
              )}

            {evalTarget.tipoEvaluacion === 'E6_SUSTENTACION' && (
              <div>
                <label className="block font-bold mb-1">Calificación Vigesimal (0 - 20):</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={notaSustentacion}
                  onChange={e => setNotaSustentacion(e.target.value)}
                  className="w-32 p-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 font-bold"
                />
              </div>
            )}

            {/* PREGUNTA EXACTA DEL MANUAL DOCENTE */}
            <div className="p-4 rounded-md border-2 border-[#0b5394]/30 bg-blue-50/40 dark:bg-slate-800/50 space-y-3">
              <p className="text-sm font-black text-[#0b5394] dark:text-sky-300 uppercase">
                ¿REALIZÓ CORRECTAMENTE EL ALUMNO SU ANTEPROYECTO / INFORME?
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-1">
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="evalDecision"
                    checked={evalDecision === 'SI'}
                    onChange={() => setEvalDecision('SI')}
                    className="w-4 h-4 accent-[#146c43]"
                  />
                  <span>Sí — Conforme para continuar el trámite</span>
                </label>

                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="evalDecision"
                    checked={evalDecision === 'NO'}
                    onChange={() => setEvalDecision('NO')}
                    className="w-4 h-4 accent-rose-600"
                  />
                  <span>No (Registrar observación para subsanación)</span>
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {evalDecision === 'SI' ? 'Comentario / Fundamento Técnico:' : 'Observaciones detalladas para el Estudiante:'}
                </label>
                <textarea
                  rows={3}
                  value={evalObservacion}
                  onChange={e => setEvalObservacion(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                />
              </div>

              <div className="pt-1">
                {evalDecision === 'SI' ? (
                  <button
                    type="button"
                    disabled={!permCheck.permitido}
                    onClick={handleEnviarEvaluacionManual}
                    className="px-5 py-2.5 bg-[#146c43] hover:bg-[#105736] text-white font-black rounded shadow-sm inline-flex items-center gap-2 disabled:opacity-45"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>DAR EL VISTO BUENO AL PROYECTO</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!permCheck.permitido}
                    onClick={handleEnviarEvaluacionManual}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded shadow-sm inline-flex items-center gap-2 disabled:opacity-45"
                  >
                    <Lock className="w-4 h-4" />
                    <span>REGISTRAR OBSERVACIÓN AL ESTUDIANTE</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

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

  const expContextoDocente = evaluacionesPendientes[0]?.expediente || expedientes[0];

  return (
    <div className="space-y-4">
      {expContextoDocente && (
        <TurnoEstadoBanner currentUser={currentUser} expediente={expContextoDocente} />
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
      <div className="bg-[#0b5394] text-white px-4 py-3 flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wide flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4" />
          <span>EVALUAR PROYECTOS DE ESTUDIANTES</span>
        </h2>
        <span className="text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded">
          {evaluacionesPendientes.length} Pendiente(s)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 uppercase">
              <th className="py-2.5 px-4 font-black">CÓDIGO</th>
              <th className="py-2.5 px-4 font-black">TESISTA Y PROYECTO</th>
              <th className="py-2.5 px-4 font-black">EVALUACIÓN PENDIENTE</th>
              <th className="py-2.5 px-4 font-black text-right">ACCIÓN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {evaluacionesPendientes.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 px-4 text-center text-slate-500">
                  No tiene evaluaciones pendientes de estudiantes en este momento. Puede revisar sus expedientes en &ldquo;PROYECTOS DE ESTUDIANTES A CARGO&rdquo;.
                </td>
              </tr>
            ) : (
              evaluacionesPendientes.map((item, idx) => (
                <tr
                  key={`${item.expediente.id}-${item.tipoEvaluacion}-${idx}`}
                  className="bg-emerald-50/90 dark:bg-emerald-950/30 border-l-4 border-l-emerald-500 hover:bg-emerald-100/70 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300">
                    {item.expediente.codigo_std}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900 dark:text-white">{item.expediente.titulo}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Tesista: {item.expediente.tesista_nombre}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-bold text-emerald-800 dark:text-emerald-300">
                    {item.etiquetaFase}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEvalDecision('SI');
                        setEvalObservacion('Cumple con los criterios académicos y normativos de la UNDC.');
                        setEvalTarget(item);
                      }}
                      className="px-4 py-1.5 bg-[#146c43] hover:bg-[#105736] text-white font-black rounded text-xs shadow-xs"
                    >
                      EVALUAR
                    </button>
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
};
