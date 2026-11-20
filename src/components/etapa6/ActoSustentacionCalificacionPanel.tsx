import React, { useState } from 'react';
import {
  Award,
  FileCheck,
  CheckCircle,
  Eye,
  Send,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Plus,
  Trash2,
  Users
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ActoSustentacionCalificacionPanelProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const ActoSustentacionCalificacionPanel: React.FC<ActoSustentacionCalificacionPanelProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [notaCuantitativa, setNotaCuantitativa] = useState<number>(
    sustentacion?.nota_acta || expediente.acta_sustentacion_data?.nota_cuantitativa || 18.5
  );
  const [calificacionCualitativa, setCalificacionCualitativa] = useState<
    'APROBADO_CON_EXCELENCIA' | 'APROBADO_POR_UNANIMIDAD' | 'APROBADO_POR_MAYORIA' | 'DESAPROBADO'
  >(
    sustentacion?.calificacion_cualitativa ||
      expediente.acta_sustentacion_data?.calificacion_cualitativa ||
      'APROBADO_CON_EXCELENCIA'
  );

  const [numeroActa, setNumeroActa] = useState(
    expediente.acta_sustentacion_data?.numero_acta ||
      `ACTA-SUST-2026-0${Math.floor(Math.random() * 80 + 20)}`
  );

  const [acuerdos, setAcuerdos] = useState<string[]>([
    'El tesista expuso con solvencia metodológica y dominio técnico el problema de investigación y sus resultados.',
    'Se recomienda difundir los hallazgos en congresos científicos y revistas indizadas de la especialidad.',
    'Se suscribe la presente acta por los tres miembros titulares del jurado evaluador para los fines de expedición del Título Profesional.'
  ]);
  const [nuevoAcuerdo, setNuevoAcuerdo] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoCalificar = validarPermisoYPrecondicion('E6_CALIFICAR_SUSTENTACION', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const yaSustentado =
    Boolean(expediente.acta_sustentacion_data) ||
    Boolean(sustentacion?.acta_sustentacion_data) ||
    expediente.estado_expediente === 'SUSTENTADO';

  const terna = expediente.acta_comite_data || {
    presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
    secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
    vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
  };

  const handleNotaChange = (val: number) => {
    setNotaCuantitativa(val);
    if (val >= 18) {
      setCalificacionCualitativa('APROBADO_CON_EXCELENCIA');
    } else if (val >= 14) {
      setCalificacionCualitativa('APROBADO_POR_UNANIMIDAD');
    } else if (val >= 11) {
      setCalificacionCualitativa('APROBADO_POR_MAYORIA');
    } else {
      setCalificacionCualitativa('DESAPROBADO');
    }
  };

  const handleAgregarAcuerdo = () => {
    if (nuevoAcuerdo.trim()) {
      setAcuerdos([...acuerdos, nuevoAcuerdo.trim()]);
      setNuevoAcuerdo('');
    }
  };

  const handleEliminarAcuerdo = (idx: number) => {
    setAcuerdos(acuerdos.filter((_, i) => i !== idx));
  };

  const handleFirmarActa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoCalificar.permitido) {
      alert(permisoCalificar.motivo);
      return;
    }
    setIsSubmitting(true);

    setTimeout(() => {
      try {
        dbService.calificarActoSustentacion(expediente.id, {
          notaCuantitativa: notaCuantitativa,
          calificacionCualitativa: calificacionCualitativa,
          numeroActa: numeroActa,
          acuerdos: acuerdos
        });
        setMensajeExito(
          `¡Acta de Sustentación N° ${numeroActa} registrada con éxito! Calificación: ${notaCuantitativa}/20 (${calificacionCualitativa}).`
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Award className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 6.1
              </span>
              <span className="text-xs text-blue-200">
                Rol: Jurado Evaluador • Acto Protocolar Solemne
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Desarrollo del Acto de Sustentación y Suscripción del Acta Oficial
            </h3>
          </div>
        </div>

        {yaSustentado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Acta Registrada ({notaCuantitativa}/20)
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de la Mesa Directiva */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-undc-primary" /> Mesa Directiva de Sustentación Pública:
            </span>
            <span className="font-mono text-slate-500 font-bold">
              Expediente STD: {expediente.codigo_std}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-undc-primary block">PRESIDENTE:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.presidente.nombre}</p>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-undc-primary block">SECRETARIO:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.secretario.nombre}</p>
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-undc-primary block">VOCAL:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.vocal.nombre}</p>
            </div>
          </div>
        </div>

        {/* Formulario de Calificación */}
        <form onSubmit={handleFirmarActa} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número de Acta Oficial de Sustentación:
              </label>
              <input
                type="text"
                value={numeroActa}
                onChange={e => setNumeroActa(e.target.value)}
                disabled={yaSustentado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl font-mono font-bold bg-white focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Grado Académico / Título a Optar:
              </label>
              <input
                type="text"
                value={`Título Profesional de Ingeniero en ${expediente.escuela_profesional}`}
                disabled
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-slate-100 text-slate-700 font-medium"
              />
            </div>
          </div>

          {/* Calificación Cuantitativa y Cualitativa */}
          <div className="bg-emerald-50/60 border-2 border-emerald-300 rounded-2xl p-5 space-y-4">
            <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wide border-b border-emerald-200 pb-2">
              Calificación Final Emitida por el Jurado Evaluador:
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Nota Numérica (Escala Vigesimal 0 - 20):
                  </label>
                  <span className="text-2xl font-black text-emerald-800 font-mono">
                    {notaCuantitativa} / 20
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="0.5"
                  value={notaCuantitativa}
                  onChange={e => handleNotaChange(Number(e.target.value))}
                  disabled={yaSustentado}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 pt-1">
                  <span>0 (Desaprobado)</span>
                  <span>11 (Mínimo aprobatorio)</span>
                  <span>20 (Máxima distinción)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mención Cualitativa Reglamentaria:
                </label>
                <select
                  value={calificacionCualitativa}
                  onChange={e => setCalificacionCualitativa(e.target.value as any)}
                  disabled={yaSustentado}
                  className="w-full text-xs p-2.5 border border-emerald-400 rounded-xl bg-white font-bold text-emerald-950 focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                >
                  <option value="APROBADO_CON_EXCELENCIA">APROBADO CON EXCELENCIA (18 - 20)</option>
                  <option value="APROBADO_POR_UNANIMIDAD">APROBADO POR UNANIMIDAD (14 - 17)</option>
                  <option value="APROBADO_POR_MAYORIA">APROBADO POR MAYORÍA (11 - 13)</option>
                  <option value="DESAPROBADO">DESAPROBADO (0 - 10)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Acuerdos y Conclusiones de la Mesa */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
              Acuerdos y Recomendaciones de la Mesa Directiva:
            </label>

            {!yaSustentado && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nuevoAcuerdo}
                  onChange={e => setNuevoAcuerdo(e.target.value)}
                  placeholder="Agregar acuerdo o felicitación..."
                  className="flex-1 text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
                />
                <button
                  type="button"
                  onClick={handleAgregarAcuerdo}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all"
                >
                  <Plus className="w-4 h-4 inline mr-1" />
                  Agregar
                </button>
              </div>
            )}

            <div className="space-y-2">
              {acuerdos.map((acuerdo, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <span className="leading-relaxed">
                    <strong>{idx + 1}.</strong> {acuerdo}
                  </span>
                  {!yaSustentado && (
                    <button
                      type="button"
                      onClick={() => handleEliminarAcuerdo(idx)}
                      className="text-slate-400 hover:text-rose-600 p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaSustentado && !permisoCalificar.permitido && (
            <CandadoAccionAlert permiso={permisoCalificar} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Acta de Sustentación Oficial</span>
            </button>

            {!yaSustentado ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoCalificar.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Firmando Acta los 3 Jurados...'
                    : 'Suscribir Acta Oficial de Sustentación'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 6.2: Hoja de Conformidad</span>
                <span className="text-undc-accent">→</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Visor de Acta */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="ACTA_SUSTENTACION"
          data={{
            codigo_std: expediente.codigo_std,
            numero_acta: numeroActa,
            fecha_sustentacion: new Date().toLocaleDateString('es-PE'),
            hora_inicio: '10:00',
            lugar: 'Auditorio de la Facultad de Ingeniería',
            presidente_nombre: terna.presidente.nombre,
            secretario_nombre: terna.secretario.nombre,
            vocal_nombre: terna.vocal.nombre,
            asesor_nombre: expediente.asesor_nombre,
            tesista_nombre: expediente.tesista_nombre,
            titulo_tesis: expediente.titulo,
            grado_optado: `Título Profesional de Ingeniero en ${expediente.escuela_profesional}`,
            nota_cuantitativa: notaCuantitativa,
            calificacion_cualitativa: calificacionCualitativa
          }}
        />
      )}
    </div>
  );
};

