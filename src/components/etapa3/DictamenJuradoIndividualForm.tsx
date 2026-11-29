import React, { useState } from 'react';
import {
  FileCheck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Send,
  UserCheck,
  Award,
  Plus,
  Trash2,
  Download,
  FileText
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface DictamenJuradoIndividualFormProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const DictamenJuradoIndividualForm: React.FC<DictamenJuradoIndividualFormProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const cargoAsignadoUsuario =
    currentUser.rol === 'Jurado Evaluador'
      ? dbService.obtenerCargoJuradoUsuario(currentUser, expediente)
      : null;

  const [cargoActivo, setCargoActivo] = useState<'Presidente' | 'Secretario' | 'Vocal'>(
    cargoAsignadoUsuario && cargoAsignadoUsuario !== 'Accesitario' ? cargoAsignadoUsuario : 'Presidente'
  );

  React.useEffect(() => {
    if (cargoAsignadoUsuario && cargoAsignadoUsuario !== 'Accesitario') {
      setCargoActivo(cargoAsignadoUsuario);
    }
  }, [cargoAsignadoUsuario, expediente.id]);

  const dictamenes = expediente.dictamenes_detallados;
  const dictamenActual =
    cargoActivo === 'Presidente'
      ? dictamenes?.presidente
      : cargoActivo === 'Secretario'
      ? dictamenes?.secretario
      : dictamenes?.vocal;

  // Estado del formulario
  const [sentido, setSentido] = useState<'APROBADO' | 'OBSERVADO' | 'DESAPROBADO'>(
    dictamenActual?.sentido !== 'PENDIENTE' ? dictamenActual?.sentido || 'APROBADO' : 'APROBADO'
  );

  const [criterio1, setCriterio1] = useState(dictamenActual?.criterios?.coherencia_titulo_problema ?? true);
  const [criterio2, setCriterio2] = useState(dictamenActual?.criterios?.referencias_actualizadas ?? true);
  const [criterio3, setCriterio3] = useState(dictamenActual?.criterios?.metodologia_adecuada ?? true);
  const [criterio4, setCriterio4] = useState(dictamenActual?.criterios?.viabilidad_recursos ?? true);
  const [criterio5, setCriterio5] = useState(true);

  const [nuevaObservacion, setNuevaObservacion] = useState('');
  const [observacionesList, setObservacionesList] = useState<string[]>(
    dictamenActual?.observaciones && dictamenActual.observaciones.length > 0
      ? dictamenActual.observaciones
      : []
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [showDocModal, setShowDocModal] = useState(false);

  // Nombres de los jurados
  const juradoNombres = {
    Presidente: expediente.acta_comite_data?.presidente.nombre || 'Dr. Roberto Carlos Flores Díaz',
    Secretario: expediente.acta_comite_data?.secretario.nombre || 'Mg. Ana Belén Solano Vera',
    Vocal: expediente.acta_comite_data?.vocal.nombre || 'Dr. Jorge Luis Carrión Prado'
  };

  const handleAgregarObservacion = () => {
    if (nuevaObservacion.trim()) {
      setObservacionesList([...observacionesList, nuevaObservacion.trim()]);
      setNuevaObservacion('');
    }
  };

  const handleEliminarObservacion = (idx: number) => {
    setObservacionesList(observacionesList.filter((_, i) => i !== idx));
  };

  const permisoDictamen = validarPermisoYPrecondicion('E3_EMITIR_DICTAMEN_JURADO', currentUser.rol, expediente);

  const handleEmitirDictamen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoDictamen.permitido) {
      alert(permisoDictamen.motivo);
      return;
    }
    setIsSubmitting(true);

    const criterios = {
      coherencia_titulo_problema: criterio1,
      metodologia_adecuada: criterio3,
      viabilidad_recursos: criterio4,
      referencias_actualizadas: criterio2
    };

    setTimeout(() => {
      try {
        dbService.emitirDictamenIndividualJurado(
          expediente.id,
          cargoActivo,
          sentido,
          observacionesList,
          criterios
        );
        setMensajeExito(
          `¡Dictamen individual emitido con éxito por el ${cargoActivo} con sentido "${sentido}"!`
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 700);
  };

  // Contar cuántos jurados han emitido y si todos aprobaron
  const dicts = expediente.dictamenes_detallados;
  const juradosEmitidosCount = [
    dicts?.presidente?.sentido !== 'PENDIENTE' && Boolean(dicts?.presidente),
    dicts?.secretario?.sentido !== 'PENDIENTE' && Boolean(dicts?.secretario),
    dicts?.vocal?.sentido !== 'PENDIENTE' && Boolean(dicts?.vocal)
  ].filter(Boolean).length;

  const hayObservaciones = [
    dicts?.presidente?.sentido,
    dicts?.secretario?.sentido,
    dicts?.vocal?.sentido
  ].includes('OBSERVADO');

  const todosAprobados =
    dicts?.presidente?.sentido === 'APROBADO' &&
    dicts?.secretario?.sentido === 'APROBADO' &&
    dicts?.vocal?.sentido === 'APROBADO';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <UserCheck className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 3.2
              </span>
              <span className="text-xs text-blue-200">
                Rol: Jurado Evaluador • Dictamen Técnico Reglamentario
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Emisión de Formato de Dictamen Individual del Proyecto
            </h3>
          </div>
        </div>

        <span className="text-xs text-white/90 font-mono font-bold bg-white/10 px-3 py-1 rounded-full border border-white/20">
          {juradosEmitidosCount} de 3 jurados dictaminaron
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* Documento del Proyecto sujeto a Dictamen */}
        {(() => {
          const docUrl = expediente.proyecto_subsanado_url || expediente.proyecto_url;
          const docNombre =
            expediente.proyecto_subsanado_nombre ||
            expediente.proyecto_nombre ||
            getPdfDisplayName(docUrl, `Anteproyecto_${expediente.codigo_std}.pdf`);
          return (
            <div className="border border-blue-200 bg-blue-50/50 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-undc-primary text-white rounded-lg shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {expediente.proyecto_subsanado_url ? 'Anteproyecto Subsanado (PDF): ' : 'Anteproyecto (PDF): '}
                    {isRealPdfUrl(docUrl) ? docNombre : 'Sin archivo PDF adjunto en el servidor'}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Revise el documento original completo antes de emitir su dictamen individual.
                  </p>
                </div>
              </div>
              {isRealPdfUrl(docUrl) && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void openRealPdfInNewTab(docUrl)}
                    className="px-3 py-1.5 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadRealPdf(docUrl, docNombre)}
                    className="px-3 py-1.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar PDF</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* Selector de Jurado Evaluador (Tabs Presidente, Secretario, Vocal) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['Presidente', 'Secretario', 'Vocal'] as const).map(cargo => {
            const isSelected = cargoActivo === cargo;
            const dic =
              cargo === 'Presidente'
                ? dicts?.presidente
                : cargo === 'Secretario'
                ? dicts?.secretario
                : dicts?.vocal;

            const estado = dic?.sentido || 'PENDIENTE';

            const esOtroJuradoBloqueado =
              currentUser.rol === 'Jurado Evaluador' &&
              cargoAsignadoUsuario !== cargo;

            return (
              <button
                key={cargo}
                type="button"
                disabled={esOtroJuradoBloqueado}
                onClick={() => {
                  if (esOtroJuradoBloqueado) return;
                  setCargoActivo(cargo);
                  setSentido(dic?.sentido !== 'PENDIENTE' ? dic?.sentido || 'APROBADO' : 'APROBADO');
                  setObservacionesList(dic?.observaciones || []);
                  setMensajeExito('');
                }}
                className={`p-4 rounded-xl border text-left transition-all relative ${
                  isSelected
                    ? 'border-undc-primary bg-blue-50/70 shadow-sm ring-2 ring-undc-primary/20'
                    : esOtroJuradoBloqueado
                    ? 'border-slate-200 bg-slate-100/70 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-undc-primary">
                    {cargo}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                      estado === 'APROBADO'
                        ? 'bg-emerald-100 text-emerald-800'
                        : estado === 'OBSERVADO'
                        ? 'bg-amber-100 text-amber-800'
                        : estado === 'DESAPROBADO'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {estado}
                  </span>
                </div>
                <p className="font-bold text-xs text-slate-900 truncate">
                  {juradoNombres[cargo]}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {isSelected ? 'Evaluando en este momento' : 'Clic para dictaminar como este jurado'}
                </p>
              </button>
            );
          })}
        </div>

        {/* Formulario de Evaluación por Rúbrica */}
        <form onSubmit={handleEmitirDictamen} className="space-y-6">
          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
              Rúbrica de Criterios Reglamentarios (Evaluador: {cargoActivo} - {juradoNombres[cargoActivo]}):
            </h4>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                <input
                  type="checkbox"
                  checked={criterio1}
                  onChange={e => setCriterio1(e.target.checked)}
                  className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                />
                <span className="text-slate-800 font-medium">
                  <strong>1. Coherencia:</strong> Estricta correspondencia entre el título, formulación del problema y objetivos.
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                <input
                  type="checkbox"
                  checked={criterio2}
                  onChange={e => setCriterio2(e.target.checked)}
                  className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                />
                <span className="text-slate-800 font-medium">
                  <strong>2. Marco Teórico:</strong> Antecedentes nacionales e internacionales actualizados (últimos 5 años) de fuentes indizadas (Scopus/WoS/SciELO).
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                <input
                  type="checkbox"
                  checked={criterio3}
                  onChange={e => setCriterio3(e.target.checked)}
                  className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                />
                <span className="text-slate-800 font-medium">
                  <strong>3. Metodología:</strong> Diseño experimental, población, tamaño de muestra y técnicas de recolección válidas.
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                <input
                  type="checkbox"
                  checked={criterio4}
                  onChange={e => setCriterio4(e.target.checked)}
                  className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                />
                <span className="text-slate-800 font-medium">
                  <strong>4. Viabilidad y Cronograma:</strong> Presupuesto autofinanciado y cronograma alcanzable en la fase de 90 días.
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:bg-blue-50/40">
                <input
                  type="checkbox"
                  checked={criterio5}
                  onChange={e => setCriterio5(e.target.checked)}
                  className="w-4 h-4 text-undc-primary rounded border-slate-300 focus:ring-undc-accent"
                />
                <span className="text-slate-800 font-medium">
                  <strong>5. Citas y Bibliografía:</strong> Aplicación rigurosa de estilo APA (o Vancouver en salud).
                </span>
              </label>
            </div>
          </div>

          {/* Sentido del Dictamen */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase">
              Sentido del Dictamen Individual:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label
                className={`p-3.5 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                  sentido === 'APROBADO'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="sentido-dictamen"
                  value="APROBADO"
                  checked={sentido === 'APROBADO'}
                  onChange={() => setSentido('APROBADO')}
                  className="hidden"
                />
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="font-bold text-xs block">APROBADO</span>
                  <span className="text-[10px] text-slate-500">Sin observaciones de fondo</span>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                  sentido === 'OBSERVADO'
                    ? 'border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="sentido-dictamen"
                  value="OBSERVADO"
                  checked={sentido === 'OBSERVADO'}
                  onChange={() => setSentido('OBSERVADO')}
                  className="hidden"
                />
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <span className="font-bold text-xs block">OBSERVADO</span>
                  <span className="text-[10px] text-slate-500">Requiere subsanación (15 días)</span>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                  sentido === 'DESAPROBADO'
                    ? 'border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="sentido-dictamen"
                  value="DESAPROBADO"
                  checked={sentido === 'DESAPROBADO'}
                  onChange={() => setSentido('DESAPROBADO')}
                  className="hidden"
                />
                <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                <div>
                  <span className="font-bold text-xs block">DESAPROBADO</span>
                  <span className="text-[10px] text-slate-500">Rechazo fundamentado</span>
                </div>
              </label>
            </div>
          </div>

          {/* Bloque de Observaciones */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-700 uppercase">
                Observaciones y Recomendaciones Técnicas ({observacionesList.length}):
              </label>
              <span className="text-[10px] text-slate-400">
                {sentido === 'OBSERVADO' ? 'Obligatorio detallar observaciones' : 'Opcional'}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={nuevaObservacion}
                onChange={e => setNuevaObservacion(e.target.value)}
                placeholder="Ejemplo: Precisar los criterios de inclusión de la muestra en el sector Quilmaná..."
                className="flex-1 text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
              />
              <button
                type="button"
                onClick={handleAgregarObservacion}
                className="flex items-center gap-1 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </div>

            {observacionesList.length > 0 && (
              <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3 space-y-2">
                {observacionesList.map((obs, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 text-xs text-slate-800 bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                    <span className="leading-relaxed">
                      <strong>{idx + 1}.</strong> {obs}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleEliminarObservacion(idx)}
                      className="text-slate-400 hover:text-rose-600 p-0.5"
                      title="Eliminar observación"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!permisoDictamen.permitido && <CandadoAccionAlert permiso={permisoDictamen} />}

          {/* Botones de pie */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Dictamen Individual</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !permisoDictamen.permitido || (sentido === 'OBSERVADO' && observacionesList.length === 0)}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>
                {isSubmitting
                  ? 'Registrando dictamen...'
                  : `Emitir Dictamen como ${cargoActivo}`}
              </span>
            </button>
          </div>
        </form>

        {/* Notificación de flujo siguiente */}
        {hayObservaciones ? (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-900">
              <p className="font-bold">⚠️ Se han registrado observaciones en el proyecto</p>
              <p>El tesista debe cargar la Matriz de Absolución y Proyecto Subsanado en la Actividad 3.3.</p>
            </div>
            <button
              type="button"
              onClick={onAdvance}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <span>Ir a Subsanación (Tesista)</span>
              <span>→</span>
            </button>
          </div>
        ) : todosAprobados ? (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <p className="font-bold">✓ ¡Los 3 miembros del jurado han emitido Dictamen Aprobatorio!</p>
              <p>El proyecto queda expedito para la emisión de la Resolución Decanal de Aprobación de Proyecto.</p>
            </div>
            <button
              type="button"
              onClick={onAdvance}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <span>Ir a Resolución Decanal (Decanato)</span>
              <span>→</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Modal Visor de Dictamen */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="FORMATO_DICTAMEN"
          data={{
            cargo: cargoActivo,
            jurado_nombre: juradoNombres[cargoActivo],
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            sentido: sentido,
            fecha_dictamen: new Date().toISOString(),
            observaciones: observacionesList
          }}
        />
      )}
    </div>
  );
};

