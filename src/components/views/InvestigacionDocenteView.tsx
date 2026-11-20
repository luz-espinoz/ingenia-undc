import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  PlusCircle,
  CheckCircle,
  Clock,
  AlertTriangle,
  FileText,
  Send,
  Users,
  DollarSign
} from 'lucide-react';
import {
  Usuario,
  ProyectoInvestigacionDocente,
  ModalidadProyectoDocente,
  InformeTrimestralDocente
} from '../../types';
import { dbService } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';
import { LINEAS_INVESTIGACION_UNDC } from '../../data/docentesCatalog';
import { emitAppToast } from '../common/ToastContainer';

interface InvestigacionDocenteViewProps {
  currentUser: Usuario;
}

export const InvestigacionDocenteView: React.FC<InvestigacionDocenteViewProps> = ({ currentUser }) => {
  const [proyectos, setProyectos] = useState<ProyectoInvestigacionDocente[]>(() =>
    dbService.getProyectosDocentes()
  );
  const [soloActivos, setSoloActivos] = useState<boolean>(true);
  const [mostrarFormularioNuevo, setMostrarFormularioNuevo] = useState<boolean>(false);

  // Form states for nuevo proyecto docente
  const [titulo, setTitulo] = useState('');
  const [resumen, setResumen] = useState('');
  const [modalidad, setModalidad] = useState<ModalidadProyectoDocente>('Proyecto Docente Ordinario');
  const [tipoFinanciamiento, setTipoFinanciamiento] = useState<'Autofinanciado' | 'Financiamiento Interno'>('Autofinanciado');
  const [montoSoles, setMontoSoles] = useState<number>(0);
  const [escuela, setEscuela] = useState<string>(ESCUELAS_Y_PROGRAMAS_UNDC[3].nombre);
  const [linea, setLinea] = useState<string>(LINEAS_INVESTIGACION_UNDC[0].nombre);
  const [coautoresText, setCoautoresText] = useState<string>('');

  // Form states for informe trimestral
  const [proyectoSeleccionadoId, setProyectoSeleccionadoId] = useState<string>(proyectos[0]?.id || '');
  const [trimestre, setTrimestre] = useState<1 | 2 | 3 | 4>(1);
  const [tituloAvance, setTituloAvance] = useState('');
  const [resumenActividades, setResumenActividades] = useState('');
  const [porcentajeAvance, setPorcentajeAvance] = useState<number>(25);

  // Comité evaluation note
  const [obsComiteMap, setObsComiteMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setProyectos(dbService.getProyectosDocentes());
    });
    return () => unsub();
  }, []);

  const esComiteOUnidad =
    currentUser.rol === 'Comité de Investigación' || currentUser.rol === 'Unidad de Investigación';

  const proyectosFiltrados = soloActivos
    ? proyectos.filter(p => p.estado !== 'CONCLUIDO')
    : proyectos;

  const handleCrearProyectoDocente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;

    const coautores = coautoresText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const created = dbService.crearProyectoDocente({
      docente_lider_id: currentUser.id,
      docente_lider_nombre: currentUser.nombre,
      modalidad,
      tipo_financiamiento: tipoFinanciamiento,
      monto_soles: tipoFinanciamiento === 'Autofinanciado' ? 0 : Number(montoSoles || 0),
      coautores,
      escuela_profesional: escuela,
      linea_investigacion: linea,
      titulo: titulo.trim(),
      resumen: resumen.trim() || 'Proyecto de investigación institucional desarrollado bajo el Manual de Docentes UNDC.'
    });

    setProyectoSeleccionadoId(created.id);
    setTitulo('');
    setResumen('');
    setCoautoresText('');
    setMostrarFormularioNuevo(false);
    emitAppToast({
      title: 'Proyecto Docente Registrado',
      message: `${created.codigo_proyecto} (${created.modalidad}) creado correctamente.`,
      variant: 'success'
    });
  };

  const handleEntregarTrimestral = (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    if (!tituloAvance.trim()) return;
    dbService.entregarInformeTrimestralDocente(projectId, {
      trimestre,
      titulo_avance: tituloAvance.trim(),
      resumen_actividades: resumenActividades.trim() || 'Actividades ejecutadas conforme al cronograma.',
      porcentaje_avance: Number(porcentajeAvance || 25),
      archivo_url: `/uploads/Informe_Trimestral_T${trimestre}.pdf`
    });
    setTituloAvance('');
    setResumenActividades('');
    emitAppToast({
      title: 'Informe Trimestral Entregado',
      message: `Informe T${trimestre} enviado para revisión del Comité de Investigación.`,
      variant: 'success'
    });
  };

  const handleEvaluarInforme = (
    projectId: string,
    informe: InformeTrimestralDocente,
    estado: 'APROBADO_COMITE' | 'OBSERVADO_COMITE'
  ) => {
    const obs =
      obsComiteMap[informe.id] ||
      (estado === 'APROBADO_COMITE'
        ? 'Informe aprobado por cumplir metas e indicadores trimestrales.'
        : 'Se requiere precisar evidencias metodológicas.');
    dbService.evaluarInformeTrimestralComite(projectId, informe.id, estado, obs, currentUser.nombre);
    emitAppToast({
      title: estado === 'APROBADO_COMITE' ? 'Informe Aprobado' : 'Informe Observado',
      message: `Evaluación registrada para Trimestre ${informe.trimestre}.`,
      variant: estado === 'APROBADO_COMITE' ? 'success' : 'warning'
    });
  };

  return (
    <div className="space-y-6 pt-1">
      {/* Banner Header */}
      <div className="bg-gradient-to-r from-[#0B2545] via-[#071830] to-[#1E3A8A] rounded-2xl p-6 text-white shadow-xl border-b-4 border-[#D97706]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="bg-[#F59E0B] text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5" />
              Módulo de Investigación Docente • Manual UNDC
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1.5">
              Proyectos de Investigación Docente e Informes Trimestrales
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Modalidades: Docente Ordinario, Docente Investigador y Docente Contratado • Evaluación por Comité de Investigación
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMostrarFormularioNuevo(v => !v)}
            className="px-4 py-2.5 bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-black rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 self-start md:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{mostrarFormularioNuevo ? 'Ocultar Formulario' : 'Nuevo Proyecto Docente'}</span>
          </button>
        </div>
      </div>

      {/* Formulario Nuevo Proyecto Docente */}
      {mostrarFormularioNuevo && (
        <form
          onSubmit={handleCrearProyectoDocente}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 text-xs"
        >
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase">
            Registrar Proyecto de Investigación Docente
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Modalidad Docente:</label>
              <select
                value={modalidad}
                onChange={e => setModalidad(e.target.value as ModalidadProyectoDocente)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="Proyecto Docente Ordinario">Proyecto Docente Ordinario</option>
                <option value="Proyecto Docente Investigador">Proyecto Docente Investigador</option>
                <option value="Proyecto Docente Contratado">Proyecto Docente Contratado</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Tipo de Financiamiento:</label>
              <select
                value={tipoFinanciamiento}
                onChange={e => setTipoFinanciamiento(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="Autofinanciado">Autofinanciado</option>
                <option value="Financiamiento Interno">Financiamiento Interno (UNDC / Canon)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Monto (S/):</label>
              <input
                type="number"
                min={0}
                disabled={tipoFinanciamiento === 'Autofinanciado'}
                value={tipoFinanciamiento === 'Autofinanciado' ? 0 : montoSoles}
                onChange={e => setMontoSoles(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono disabled:opacity-50"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Título del Proyecto:</label>
              <input
                type="text"
                required
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                placeholder="Ej. Plataforma IoT para monitoreo hídrico agrícola en el Valle de Cañete..."
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Escuela / Programa:</label>
              <select
                value={escuela}
                onChange={e => setEscuela(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                  <option key={ep.id} value={ep.nombre}>
                    {ep.nombre} ({ep.nivel})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Línea de Investigación:</label>
              <select
                value={linea}
                onChange={e => setLinea(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {LINEAS_INVESTIGACION_UNDC.map(l => (
                  <option key={l.id} value={l.nombre}>
                    {l.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Coautores Docentes (separados por coma):
              </label>
              <input
                type="text"
                value={coautoresText}
                onChange={e => setCoautoresText(e.target.value)}
                placeholder="Dr. Jorge Carrión, Mg. Ana Solano"
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Resumen Ejecutivo:</label>
              <textarea
                rows={2}
                value={resumen}
                onChange={e => setResumen(e.target.value)}
                placeholder="Objetivos, metodología y productos científicos esperados..."
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMostrarFormularioNuevo(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4 text-[#F59E0B]" />
              <span>Guardar Proyecto en PostgreSQL</span>
            </button>
          </div>
        </form>
      )}

      {/* Switch "Solo los Activos / Todos los Proyectos" */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
          <Users className="w-4 h-4 text-[#0B2545] dark:text-amber-400" />
          <span>Proyectos Registrados ({proyectosFiltrados.length} visibles de {proyectos.length} totales)</span>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs">
          <button
            type="button"
            onClick={() => setSoloActivos(true)}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              soloActivos
                ? 'bg-[#0B2545] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Solo los Activos ({proyectos.filter(p => p.estado !== 'CONCLUIDO').length})
          </button>
          <button
            type="button"
            onClick={() => setSoloActivos(false)}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              !soloActivos
                ? 'bg-[#0B2545] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Todos los Proyectos ({proyectos.length})
          </button>
        </div>
      </div>

      {/* Listado de Proyectos Docentes y sus Informes Trimestrales */}
      <div className="space-y-4">
        {proyectosFiltrados.map(proy => (
          <div
            key={proy.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-black text-xs px-2.5 py-0.5 rounded bg-[#0B2545] text-[#F59E0B]">
                    {proy.codigo_proyecto}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-slate-800 text-[#0B2545] dark:text-sky-300 border border-blue-200 dark:border-slate-700">
                    {proy.modalidad}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 inline-flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />
                    {proy.tipo_financiamiento}
                    {proy.monto_soles > 0 ? ` • S/ ${proy.monto_soles.toLocaleString('es-PE')}` : ''}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug">{proy.titulo}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Responsable: <strong>{proy.docente_lider_nombre}</strong>
                  {proy.coautores.length > 0 ? ` • Coautores: ${proy.coautores.join(', ')}` : ''}
                  {' • '}
                  {proy.escuela_profesional}
                </p>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-[11px] font-black border self-start flex-shrink-0 ${
                  proy.estado === 'CONCLUIDO'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : proy.estado === 'OBSERVADO'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-blue-100 text-blue-900 border-blue-300'
                }`}
              >
                {proy.estado}
              </span>
            </div>

            {/* Informes Trimestrales */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#D97706]" />
                  Informes Trimestrales ({proy.informes_trimestrales.length})
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    setProyectoSeleccionadoId(prev => (prev === proy.id ? '' : proy.id))
                  }
                  className="text-xs font-bold text-[#0B2545] dark:text-amber-300 hover:underline"
                >
                  {proyectoSeleccionadoId === proy.id ? 'Cerrar entrega' : '+ Entregar Informe Trimestral'}
                </button>
              </div>

              {proy.informes_trimestrales.map(inf => (
                <div
                  key={inf.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white">
                        Trimestre {inf.trimestre}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{inf.titulo_avance}</span>
                      <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        {inf.porcentaje_avance}% avance
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{inf.resumen_actividades}</p>
                    {inf.observacion_comite && (
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                        Comité: {inf.observacion_comite} ({inf.evaluado_por})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                        inf.estado_comite === 'APROBADO_COMITE'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : inf.estado_comite === 'OBSERVADO_COMITE'
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-slate-200 text-slate-700 border-slate-300'
                      }`}
                    >
                      {inf.estado_comite === 'APROBADO_COMITE' ? (
                        <CheckCircle className="w-3 h-3" />
                      ) : inf.estado_comite === 'OBSERVADO_COMITE' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {inf.estado_comite.replace(/_/g, ' ')}
                    </span>

                    {esComiteOUnidad && inf.estado_comite === 'PENDIENTE_COMITE' && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={obsComiteMap[inf.id] || ''}
                          onChange={e => setObsComiteMap(prev => ({ ...prev, [inf.id]: e.target.value }))}
                          placeholder="Dictamen Comité..."
                          className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] w-36"
                        />
                        <button
                          type="button"
                          onClick={() => handleEvaluarInforme(proy.id, inf, 'APROBADO_COMITE')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px]"
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEvaluarInforme(proy.id, inf, 'OBSERVADO_COMITE')}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg font-bold text-[11px]"
                        >
                          Observar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Formulario de entrega de nuevo informe trimestral */}
              {proyectoSeleccionadoId === proy.id && (
                <form
                  onSubmit={e => handleEntregarTrimestral(e, proy.id)}
                  className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-slate-800/90 border border-blue-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs"
                >
                  <div>
                    <label className="block font-bold mb-1">Trimestre:</label>
                    <select
                      value={trimestre}
                      onChange={e => setTrimestre(Number(e.target.value) as 1 | 2 | 3 | 4)}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    >
                      <option value={1}>Trimestre 1</option>
                      <option value={2}>Trimestre 2</option>
                      <option value={3}>Trimestre 3</option>
                      <option value={4}>Trimestre 4 (Final)</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block font-bold mb-1">Título del Avance Trimestral:</label>
                    <input
                      type="text"
                      required
                      value={tituloAvance}
                      onChange={e => setTituloAvance(e.target.value)}
                      placeholder="Ej. Validación de resultados experimentales y manuscrito"
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">% Avance:</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={porcentajeAvance}
                      onChange={e => setPorcentajeAvance(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <input
                      type="text"
                      value={resumenActividades}
                      onChange={e => setResumenActividades(e.target.value)}
                      placeholder="Detalle de actividades ejecutadas e hitos alcanzados..."
                      className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-2 bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5 text-[#F59E0B]" />
                    <span>Enviar a Comité</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
