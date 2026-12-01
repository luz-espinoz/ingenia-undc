import React, { useState } from 'react';
import {
  X,
  Search,
  PlusCircle,
  FolderOpen,
  UserCheck,
  CheckCircle,
  RefreshCw,
  GraduationCap,
  Building2,
  FileText,
  AlertCircle
} from 'lucide-react';
import { ExpedienteTitulacion, ModalidadTitulacionUNDC, NivelAcademicoUNDC } from '../../types';
import { dbService } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC, CATALOGO_MODALIDADES_RCU068 } from '../../data/undcCatalogos';

interface GestionExpedientesModalProps {
  isOpen: boolean;
  onClose: () => void;
  expedienteActivoId?: string;
  onSelectExpediente: (expedienteId: string) => void;
}

export const GestionExpedientesModal: React.FC<GestionExpedientesModalProps> = ({
  isOpen,
  onClose,
  expedienteActivoId,
  onSelectExpediente
}) => {
  const [activeTab, setActiveTab] = useState<'LISTA' | 'NUEVO'>('LISTA');
  const [busqueda, setBusqueda] = useState('');
  const [soloActivos, setSoloActivos] = useState(true);

  // Form state for new expediente
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoDni, setNuevoDni] = useState('');
  const [nuevoCodigo, setNuevoCodigo] = useState('');
  const [nuevaFacultad, setNuevaFacultad] = useState('Facultad de Ingeniería');
  const [nuevaEscuela, setNuevaEscuela] = useState('Ingeniería de Sistemas');
  const [nuevoNivel, setNuevoNivel] = useState<NivelAcademicoUNDC>('PREGRADO');
  const [nuevaModalidad, setNuevaModalidad] = useState<ModalidadTitulacionUNDC>('Tesis de Pregrado');
  const [coautorNombre, setCoautorNombre] = useState('');
  const [expAniosTsp, setExpAniosTsp] = useState(3);
  const [paginasTsp, setPaginasTsp] = useState(55);
  const [radarCode, setRadarCode] = useState('');
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevaLinea, setNuevaLinea] = useState('Inteligencia Artificial y Transformación Digital');
  const [nuevoAsesor, setNuevoAsesor] = useState('Dr. Víctor Raúl Sánchez Paredes');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const expedientes = dbService.getExpedientes();

  const expedientesFiltrados = expedientes.filter(exp => {
    if (soloActivos && exp.estado_expediente === 'CONCLUIDO') {
      return false;
    }
    const q = busqueda.toLowerCase();
    return (
      exp.codigo_std.toLowerCase().includes(q) ||
      exp.tesista_nombre.toLowerCase().includes(q) ||
      (exp.titulo && exp.titulo.toLowerCase().includes(q)) ||
      (exp.escuela_profesional && exp.escuela_profesional.toLowerCase().includes(q)) ||
      (exp.formato_a1_data?.tesista_dni && exp.formato_a1_data.tesista_dni.includes(q))
    );
  });

  const handleCrearExpediente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim() || !nuevoTitulo.trim()) {
      alert('Por favor complete los campos obligatorios del expediente.');
      return;
    }

    const validacionModalidad = dbService.validarReglasModalidadUNDC({
      modalidad: nuevaModalidad,
      nivel: nuevoNivel,
      tieneCoautor: Boolean(coautorNombre.trim()),
      experienciaAniosTSP: expAniosTsp,
      paginasInformeTSP: paginasTsp
    });
    if (!validacionModalidad.valido) {
      alert(validacionModalidad.errores.join('\n'));
      return;
    }

    const created = dbService.crearNuevoExpediente({
      tesista_nombre: nuevoNombre.trim(),
      tesista_dni: nuevoDni.trim() || '7' + Math.floor(1000000 + Math.random() * 9000000),
      tesista_codigo: nuevoCodigo.trim() || '2026' + Math.floor(10000 + Math.random() * 90000),
      facultad: nuevaFacultad,
      escuela_profesional: nuevaEscuela,
      titulo: nuevoTitulo.trim(),
      linea_investigacion: nuevaLinea,
      asesor_nombre: nuevoAsesor,
      nivel_academico: nuevoNivel,
      modalidad_titulacion: nuevaModalidad,
      coautor_nombre: coautorNombre.trim() || undefined,
      radar_codigo_publicacion: radarCode.trim() || undefined,
      experiencia_laboral_anios: nuevaModalidad === 'Trabajo de Suficiencia Profesional (TSP)' ? expAniosTsp : undefined,
      paginas_informe_tsp: nuevaModalidad === 'Trabajo de Suficiencia Profesional (TSP)' ? paginasTsp : undefined
    });

    onSelectExpediente(created.id);
    setFeedbackMsg(`¡Expediente ${created.codigo_std} aperturado exitosamente para ${created.tesista_nombre}!`);
    setTimeout(() => {
      setFeedbackMsg(null);
      setActiveTab('LISTA');
      onClose();
    }, 1500);
  };

  const handleReiniciarExpediente = (expId: string) => {
    if (
      window.confirm(
        '¿Desea reiniciar este expediente desde el Paso 1 para ingresar un nuevo tema de tesis?'
      )
    ) {
      dbService.reiniciarExpedienteNuevoTema(expId);
      onSelectExpediente(expId);
      setFeedbackMsg('Expediente reiniciado con éxito. Habilitado para nuevo registro en Paso 1.');
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border-2 border-undc-accent">
        {/* Header */}
        <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] px-6 py-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-undc-accent/20 border-2 border-undc-accent flex items-center justify-center text-undc-accent shadow">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wide text-white uppercase font-serif">
                  Gestión y Selección Multi-Expediente UNDC
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-black bg-undc-accent text-slate-950 rounded-full">
                  {expedientes.length} Registrados
                </span>
              </div>
              <p className="text-xs text-blue-200">
                Plataforma INGENIA UNDC • Control simultáneo de trámites de titulación y trazabilidad STD
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls & Search */}
        <div className="bg-slate-100 p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center bg-white border border-slate-300 rounded-lg p-0.5 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('LISTA')}
              className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'LISTA'
                  ? 'bg-undc-primary text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Bandeja de Expedientes ({expedientes.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('NUEVO')}
              className={`flex-1 sm:flex-none px-4 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'NUEVO'
                  ? 'bg-undc-primary text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5 text-undc-accent" />
              <span>+ Aperturar Nuevo Expediente</span>
            </button>
          </div>

          {activeTab === 'LISTA' && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="inline-flex rounded-lg bg-white border border-slate-300 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSoloActivos(true)}
                  className={`px-2.5 py-1 rounded ${soloActivos ? 'bg-undc-primary text-white' : 'text-slate-600'}`}
                >
                  Solo Activos ({expedientes.filter(e => e.estado_expediente !== 'CONCLUIDO').length})
                </button>
                <button
                  type="button"
                  onClick={() => setSoloActivos(false)}
                  className={`px-2.5 py-1 rounded ${!soloActivos ? 'bg-undc-primary text-white' : 'text-slate-600'}`}
                >
                  Todos ({expedientes.length})
                </button>
              </div>
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por STD, DNI, tesista o título..."
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-undc-primary"
                />
              </div>
            </div>
          )}
        </div>

        {/* Feedback Alert */}
        {feedbackMsg && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 flex items-center gap-2 text-xs font-bold text-emerald-800">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
          {activeTab === 'LISTA' ? (
            <div className="space-y-3">
              {expedientesFiltrados.length === 0 ? (
                <div className="text-center py-12 text-slate-500 bg-white rounded-xl border border-dashed border-slate-300 p-8">
                  <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-bold">No se encontraron expedientes con el criterio ingresado.</p>
                  <p className="text-xs text-slate-400 mt-1">Pruebe con otro código STD o nombre de estudiante.</p>
                </div>
              ) : (
                expedientesFiltrados.map(exp => {
                  const isActive = exp.id === expedienteActivoId;
                  return (
                    <div
                      key={exp.id}
                      className={`bg-white rounded-xl border p-4 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                        isActive
                          ? 'border-undc-primary ring-2 ring-undc-primary/20 shadow-md bg-blue-50/20'
                          : 'border-slate-200 hover:border-slate-300 shadow-sm'
                      }`}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-undc-primary/10 text-undc-primary border border-undc-primary/30">
                            {exp.codigo_std}
                          </span>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                            Etapa {exp.etapa_actual} de 7
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {exp.estado_expediente}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500 text-white flex items-center gap-1 shadow-sm">
                              <CheckCircle className="w-3 h-3" />
                              ACTIVO EN PANTALLA
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm font-black text-slate-900 truncate">
                          {exp.tesista_nombre}
                        </h4>

                        <p className="text-xs text-slate-600 line-clamp-1 italic">
                          "{exp.titulo}"
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                          <span>
                            <strong>Facultad:</strong> {exp.facultad} • {exp.escuela_profesional}
                          </span>
                          <span>
                            <strong>Asesor:</strong> {exp.asesor_nombre}
                          </span>
                          <span>
                            <strong>Apertura:</strong> {exp.fecha_creacion}
                          </span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-shrink-0">
                        <button
                          onClick={() => handleReiniciarExpediente(exp.id)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 border border-slate-300 hover:border-rose-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          title="Reiniciar expediente a Paso 1 (Nuevo Tema)"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span className="hidden lg:inline">Reiniciar Tema</span>
                        </button>

                        <button
                          onClick={() => {
                            onSelectExpediente(exp.id);
                            onClose();
                          }}
                          disabled={isActive}
                          className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                            isActive
                              ? 'bg-emerald-600 text-white cursor-default'
                              : 'bg-undc-primary hover:bg-undc-primaryDark text-white hover:scale-105'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{isActive ? 'Seleccionado' : 'Cargar en Paneles'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            /* TAB: NUEVO EXPEDIENTE */
            <form onSubmit={handleCrearExpediente} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-sm font-black text-undc-primary uppercase tracking-wide">
                  Apertura de Nuevo Expediente de Titulación en INGENIA UNDC
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingrese los datos oficiales del graduando para asignar un nuevo código STD e inicializar su flujo de 10 pasos.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Apellidos y Nombres del Tesista: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Bach. Fiorella Stephany Quispe Lévano"
                    value={nuevoNombre}
                    onChange={e => setNuevoNombre(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-undc-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      DNI (8 dígitos):
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      placeholder="75896321"
                      value={nuevoDni}
                      onChange={e => setNuevoDni(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-undc-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cód. Universitario:
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      placeholder="202020311"
                      value={nuevoCodigo}
                      onChange={e => setNuevoCodigo(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:border-undc-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Facultad:
                  </label>
                  <select
                    value={nuevaFacultad}
                    onChange={e => setNuevaFacultad(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-undc-primary"
                  >
                    <option value="Facultad de Ingeniería">Facultad de Ingeniería</option>
                    <option value="Facultad de Ciencias Empresariales">Facultad de Ciencias Empresariales</option>
                    <option value="Facultad de Humanidades y Ciencias Sociales">Facultad de Humanidades y Ciencias Sociales</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Escuela Profesional de Pregrado (6 Escuelas UNDC):
                  </label>
                  <select
                    value={nuevaEscuela}
                    onChange={e => {
                      const sel = ESCUELAS_Y_PROGRAMAS_UNDC.find(p => p.nombre === e.target.value);
                      setNuevaEscuela(e.target.value);
                      if (sel) {
                        setNuevaFacultad(sel.facultad);
                        setNuevoNivel(sel.nivel);
                      }
                    }}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-undc-primary"
                  >
                    {ESCUELAS_Y_PROGRAMAS_UNDC.filter(ep => ep.nivel === 'PREGRADO').map(ep => (
                      <option key={ep.id} value={ep.nombre}>
                        {ep.nombre} ({ep.nivel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Modalidad de Graduación / Titulación (RCU N° 068-2026):
                  </label>
                  <select
                    value={nuevaModalidad}
                    onChange={e => setNuevaModalidad(e.target.value as ModalidadTitulacionUNDC)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-undc-primary"
                  >
                    {CATALOGO_MODALIDADES_RCU068.filter(m => m.nivelPermitido.includes('PREGRADO')).map(m => (
                      <option key={m.modalidad} value={m.modalidad}>
                        {m.modalidad} (Similitud &le; {m.umbralSimilitudMaximo}% • Jurado {m.juradosTitulares}+{m.juradosAccesitarios})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Coautor (Opcional — máx. 2 autores; no aplica TSP):
                  </label>
                  <input
                    type="text"
                    disabled={nuevaModalidad === 'Trabajo de Suficiencia Profesional (TSP)'}
                    value={coautorNombre}
                    onChange={e => setCoautorNombre(e.target.value)}
                    placeholder="Nombre del segundo autor (si aplica)"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs disabled:bg-slate-100"
                  />
                </div>

                {nuevaModalidad === 'Trabajo de Suficiencia Profesional (TSP)' && (
                  <div className="md:col-span-2 grid grid-cols-2 gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <div>
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        Años Experiencia Post-Bachiller (&ge; 3 años):
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={expAniosTsp}
                        onChange={e => setExpAniosTsp(Number(e.target.value))}
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        Páginas del Informe TSP (&ge; 50 pág., Anexos 7-8):
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={paginasTsp}
                        onChange={e => setPaginasTsp(Number(e.target.value))}
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Código Radar de Pertinencia (Opcional, ej. RAD-2026-001):
                  </label>
                  <input
                    type="text"
                    value={radarCode}
                    onChange={e => setRadarCode(e.target.value.toUpperCase())}
                    placeholder="RAD-2026-001"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título Inicial Propuesto de la Tesis: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Sistema Inteligente Basado en Machine Learning para la Optimización del Riego Tecnificado en San Vicente de Cañete"
                    value={nuevoTitulo}
                    onChange={e => setNuevoTitulo(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-undc-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Línea de Investigación Institucional:
                  </label>
                  <input
                    type="text"
                    value={nuevaLinea}
                    onChange={e => setNuevaLinea(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-undc-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Docente Asesor Asignado:
                  </label>
                  <select
                    value={nuevoAsesor}
                    onChange={e => setNuevoAsesor(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-undc-primary"
                  >
                    <option value="Dr. Víctor Raúl Sánchez Paredes">Dr. Víctor Raúl Sánchez Paredes (Renacyt)</option>
                    <option value="Dra. María Elena Ramos Candela">Dra. María Elena Ramos Candela (Principal)</option>
                    <option value="Mg. Jorge Luis Chumpitaz Cárdenas">Mg. Jorge Luis Chumpitaz Cárdenas (Asociado)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('LISTA')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white rounded-lg text-xs font-bold shadow-md flex items-center gap-1.5 transition-all hover:scale-105"
                >
                  <PlusCircle className="w-4 h-4 text-undc-accent" />
                  <span>Crear y Activar Expediente</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Persistencia permanente sincronizada en tiempo real con localStorage.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

