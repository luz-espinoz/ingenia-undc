import React, { useState, useEffect } from 'react';
import {
  Clock,
  UserCheck,
  FileEdit,
  Award,
  Layers,
  CheckCircle,
  Inbox,
  ArrowRight,
  Info,
  Lock
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { NotificacionPlazo15DiasPanel } from './NotificacionPlazo15DiasPanel';
import { DictamenJuradoIndividualForm } from './DictamenJuradoIndividualForm';
import { SubsanacionObservacionesPanel } from './SubsanacionObservacionesPanel';
import { ResolucionAprobacionProyectoForm } from './ResolucionAprobacionProyectoForm';
import { PaseEtapa4Panel } from './PaseEtapa4Panel';

interface Etapa3WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa4: () => void;
}

export const Etapa3Workflow: React.FC<Etapa3WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa4
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(
    dbService.getExpedientes()
  );

  // Seleccionar expediente en Etapa 3 o relacionado
  const expedientesEtapa3 = expedientes.filter(
    e => e.etapa_actual === 3 || e.subactividad_etapa3
  );
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(
    expedientesEtapa3.length > 0 ? expedientesEtapa3[0].id : expedientes[0]?.id || ''
  );

  const expedienteActivo =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  // Actividad activa dentro de Etapa 3 (1 a 5)
  const [actividadIndex, setActividadIndex] = useState<number>(1);

  useEffect(() => {
    const unsubscribe = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
    });
    return () => unsubscribe();
  }, []);

  // Determinar la subactividad por defecto según el estado del expediente
  useEffect(() => {
    if (!expedienteActivo) return;

    if (expedienteActivo.etapa_actual >= 4) {
      setActividadIndex(5);
    } else if (expedienteActivo.resolucion_aprobacion_proyecto_data) {
      setActividadIndex(5);
    } else if (expedienteActivo.subactividad_etapa3 === 'PASE_ETAPA4') {
      setActividadIndex(5);
    } else if (expedienteActivo.subactividad_etapa3 === 'RESOLUCION_APROBACION_PROYECTO') {
      setActividadIndex(4);
    } else if (expedienteActivo.subactividad_etapa3 === 'OBSERVACIONES_SUBSANACION') {
      setActividadIndex(3);
    } else if (expedienteActivo.subactividad_etapa3 === 'DICTAMEN_INDIVIDUAL') {
      setActividadIndex(2);
    } else {
      setActividadIndex(1);
    }
  }, [expedienteActivo?.id, expedienteActivo?.subactividad_etapa3]);

  const dicts = expedienteActivo?.dictamenes_detallados;
  const juradosEmitieron =
    Boolean(dicts?.presidente && dicts?.presidente?.sentido !== 'PENDIENTE') &&
    Boolean(dicts?.secretario && dicts?.secretario?.sentido !== 'PENDIENTE') &&
    Boolean(dicts?.vocal && dicts?.vocal?.sentido !== 'PENDIENTE');
  const hayObservacionesPendientes =
    expedienteActivo?.estado_expediente === 'OBSERVADO' ||
    [dicts?.presidente?.sentido, dicts?.secretario?.sentido, dicts?.vocal?.sentido].includes('OBSERVADO');

  const pasosEtapa3 = [
    {
      numero: 1,
      titulo: '3.1 Plazo 15 Días Hábiles',
      rol: 'Jurado',
      completado: true
    },
    {
      numero: 2,
      titulo: '3.2 Dictámenes Individuales',
      rol: 'Pres. / Sec. / Voc.',
      completado: Boolean(juradosEmitieron)
    },
    {
      numero: 3,
      titulo: '3.3 Subsanación Observaciones',
      rol: 'Tesista',
      completado: Boolean(expedienteActivo?.proyecto_subsanado_url) || (Boolean(juradosEmitieron) && !hayObservacionesPendientes)
    },
    {
      numero: 4,
      titulo: '3.4 RD Aprobación Proyecto',
      rol: 'Decanato',
      completado:
        Boolean(expedienteActivo?.resolucion_aprobacion_proyecto_data) ||
        Boolean(expedienteActivo?.resolucion_aprobacion_proyecto) ||
        expedienteActivo?.etapa_actual >= 4
    },
    {
      numero: 5,
      titulo: '3.5 Pase a Etapa 4 (90 Días)',
      rol: 'Unidad de Inv.',
      completado: expedienteActivo?.etapa_actual >= 4
    }
  ];

  return (
    <div className="space-y-6">
      {/* Banner Principal de la Etapa 3 */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                ETAPA 3 DE 7
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC (Arts. 46 - 51)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              Revisión y Dictamen del Proyecto de Tesis
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Flujo reglamentario: Los 3 jurados designados (Presidente, Secretario, Vocal) cuentan con 15 días hábiles para evaluar y emitir sus dictámenes individuales en INGENIA UNDC. De existir observaciones, el tesista las subsana con matriz de absolución. Al contar con aprobación unánime, Decanato expide la Resolución Decanal de Aprobación de Proyecto, abriendo la fase de ejecución de 90 días.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <Inbox className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD</span>
            </button>
          </div>
        </div>

        {/* Selector de Expediente */}
        {expedientes.length > 1 && (
          <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-blue-200 font-semibold">Expediente en trámite:</span>
              <select
                value={selectedExpedienteId}
                onChange={e => setSelectedExpedienteId(e.target.value)}
                className="bg-white/10 hover:bg-white/20 border border-white/30 rounded-lg px-3 py-1.5 text-xs text-white font-medium focus:outline-none focus:ring-2 focus:ring-undc-accent"
              >
                {expedientes.map(exp => (
                  <option key={exp.id} value={exp.id} className="text-slate-900">
                    {exp.codigo_std} — {exp.tesista_nombre} (Etapa {exp.etapa_actual})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-blue-200">
              <span>Resolución de Jurados:</span>
              <strong className="text-white font-mono">
                {expedienteActivo?.resolucion_jurados_data?.numero_resolucion || 'RD-N°-0384-2026-UNDC'}
              </strong>
            </div>
          </div>
        )}
      </div>

      {/* Banner de Turno y Responsable Actual */}
      {expedienteActivo && (
        <TurnoEstadoBanner currentUser={currentUser} expediente={expedienteActivo} />
      )}

      {/* Sub-stepper interactivo de las 5 actividades de Etapa 3 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Flujo Reglamentario de la Etapa 3 (5 Actividades):
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Actividad activa: <strong className="text-undc-primary">{actividadIndex} de 5</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {pasosEtapa3.map((paso, idx) => {
            const isActivo = actividadIndex === paso.numero;
            const isCompletado = paso.completado;
            const isLocked = idx > 0 && !pasosEtapa3[idx - 1].completado && !isCompletado;

            return (
              <button
                key={paso.numero}
                disabled={isLocked}
                title={isLocked ? 'Bloqueado (Requiere paso anterior)' : paso.titulo}
                onClick={() => !isLocked && setActividadIndex(paso.numero)}
                className={`p-3 rounded-xl text-left border transition-all relative ${
                  isLocked
                    ? 'border-slate-200 bg-slate-100 opacity-55 cursor-not-allowed'
                    : isActivo
                    ? 'border-undc-primary bg-blue-50/70 shadow-sm ring-2 ring-undc-primary/20'
                    : isCompletado
                    ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/80'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      isLocked
                        ? 'bg-slate-300 text-slate-600'
                        : isCompletado
                        ? 'bg-emerald-600 text-white'
                        : isActivo
                        ? 'bg-undc-primary text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {isLocked ? <Lock className="w-3 h-3" /> : isCompletado ? '✓' : paso.numero}
                  </span>
                  <span className="text-[9px] text-slate-500 font-medium">{paso.rol}</span>
                </div>
                <p
                  className={`text-xs font-bold truncate ${
                    isActivo ? 'text-undc-primary' : isCompletado ? 'text-emerald-900' : 'text-slate-700'
                  }`}
                >
                  {paso.titulo}
                </p>
                {isLocked && (
                  <span className="text-[8px] font-bold text-amber-700 block mt-0.5 truncate">
                    Bloqueado (Paso anterior)
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Renderizado de la Actividad Seleccionada */}
      {actividadIndex === 1 && (
        <NotificacionPlazo15DiasPanel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onProceedToDictamen={() => setActividadIndex(2)}
        />
      )}

      {actividadIndex === 2 && (
        <DictamenJuradoIndividualForm
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => {
            const hayObs = [
              expedienteActivo?.dictamenes_detallados?.presidente?.sentido,
              expedienteActivo?.dictamenes_detallados?.secretario?.sentido,
              expedienteActivo?.dictamenes_detallados?.vocal?.sentido
            ].includes('OBSERVADO');

            setActividadIndex(hayObs ? 3 : 4);
          }}
        />
      )}

      {actividadIndex === 3 && (
        <SubsanacionObservacionesPanel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(4)}
        />
      )}

      {actividadIndex === 4 && (
        <ResolucionAprobacionProyectoForm
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(5)}
        />
      )}

      {actividadIndex === 5 && (
        <PaseEtapa4Panel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvanceToEtapa4={onAdvanceToEtapa4}
        />
      )}
    </div>
  );
};

