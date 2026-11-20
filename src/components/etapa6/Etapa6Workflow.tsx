import React, { useState, useEffect } from 'react';
import {
  Award,
  FileCheck,
  Library,
  CheckCircle,
  Inbox,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Clock,
  MapPin,
  Lock
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { ActoSustentacionCalificacionPanel } from './ActoSustentacionCalificacionPanel';
import { HojaConformidadObservacionesPanel } from './HojaConformidadObservacionesPanel';
import { PaseEtapa7RepositorioPanel } from './PaseEtapa7RepositorioPanel';

interface Etapa6WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa7: () => void;
}

export const Etapa6Workflow: React.FC<Etapa6WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa7
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(
    dbService.getExpedientes()
  );

  const expedientesEtapa6 = expedientes.filter(
    e => e.etapa_actual === 6 || e.subactividad_etapa6 || e.estado_expediente === 'SUSTENTADO'
  );
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(
    expedientesEtapa6.length > 0 ? expedientesEtapa6[0].id : expedientes[0]?.id || ''
  );

  const expedienteActivo =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  const [sustentacion, setSustentacion] = useState<SustentacionesYCierre | undefined>(
    expedienteActivo ? dbService.getSustentacionByExpediente(expedienteActivo.id) : undefined
  );

  // Subactividad activa dentro de Etapa 6 (1 a 3)
  const [actividadIndex, setActividadIndex] = useState<number>(1);

  useEffect(() => {
    const unsubscribe = dbService.subscribe(() => {
      const updatedList = dbService.getExpedientes();
      setExpedientes(updatedList);
      const current = updatedList.find(e => e.id === selectedExpedienteId) || updatedList[0];
      if (current) {
        setSustentacion(dbService.getSustentacionByExpediente(current.id));
      }
    });
    return () => unsubscribe();
  }, [selectedExpedienteId]);

  useEffect(() => {
    if (expedienteActivo) {
      setSustentacion(dbService.getSustentacionByExpediente(expedienteActivo.id));
    }
  }, [expedienteActivo?.id]);

  useEffect(() => {
    if (!expedienteActivo) return;

    if (expedienteActivo.etapa_actual >= 7) {
      setActividadIndex(3);
    } else if (expedienteActivo.hoja_conformidad_data?.firmada || sustentacion?.hoja_conformidad_firmada) {
      setActividadIndex(3);
    } else if (expedienteActivo.acta_sustentacion_data || sustentacion?.acta_sustentacion_data) {
      setActividadIndex(2);
    } else {
      setActividadIndex(1);
    }
  }, [expedienteActivo?.id, expedienteActivo?.subactividad_etapa6, sustentacion?.hoja_conformidad_firmada]);

  const pasosEtapa6 = [
    {
      numero: 1,
      titulo: '6.1 Sustentación y Acta',
      rol: 'Jurado Evaluador',
      completado: Boolean(expedienteActivo?.acta_sustentacion_data || sustentacion?.acta_sustentacion_data)
    },
    {
      numero: 2,
      titulo: '6.2 Hoja de Conformidad',
      rol: 'Jurados / Tesista',
      completado: Boolean(expedienteActivo?.hoja_conformidad_data?.firmada || sustentacion?.hoja_conformidad_firmada)
    },
    {
      numero: 3,
      titulo: '6.3 Derivar a Repositorio',
      rol: 'Unidad de Inv.',
      completado: expedienteActivo?.etapa_actual >= 7
    }
  ];

  return (
    <div className="space-y-6">
      {/* Banner Principal de la Etapa 6 */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                ETAPA 6 DE 7 • DEFENSA PROTOCOLAR
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC (Arts. 63 - 70)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              Sustentación Pública y Levantamiento de Observaciones
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Acto protocolar solemne de defensa de tesis. El jurado evaluador califica la exposición y respuestas (cuantitativa 0-20 y mención cualitativa), suscribe el Acta Oficial de Sustentación y firma la Hoja de Conformidad para dar pase a la Biblioteca Central (Etapa 7).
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

        {/* Selector de Expediente y Modalidad */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-blue-200 font-semibold">Expediente en Defensa:</span>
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

          <div className="flex items-center gap-3">
            <span className="text-blue-200">
              Resolución Decanal: <strong className="text-white font-mono">{expedienteActivo?.resolucion_sustentacion_data?.numero_resolucion || sustentacion?.resolucion_sustentacion || 'RD-N°-0512-2026-UNDC'}</strong>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-mono font-bold text-[10px]">
              Rol Activo: {currentUser.rol}
            </span>
          </div>
        </div>
      </div>

      {/* Banner de Turno y Responsable Actual */}
      {expedienteActivo && (
        <TurnoEstadoBanner currentUser={currentUser} expediente={expedienteActivo} sust={sustentacion} />
      )}

      {/* Sub-stepper de las 3 Actividades de Etapa 6 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Flujo Reglamentario de la Etapa 6 (3 Actividades):
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Actividad activa: <strong className="text-undc-primary">{actividadIndex} de 3</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {pasosEtapa6.map((paso, idx) => {
            const isActivo = actividadIndex === paso.numero;
            const isCompletado = paso.completado;
            const isLocked = idx > 0 && !pasosEtapa6[idx - 1].completado && !isCompletado;

            return (
              <button
                key={paso.numero}
                disabled={isLocked}
                title={isLocked ? 'Bloqueado (Requiere paso anterior)' : paso.titulo}
                onClick={() => !isLocked && setActividadIndex(paso.numero)}
                className={`p-3.5 rounded-xl text-left border transition-all ${
                  isLocked
                    ? 'border-slate-200 bg-slate-100 opacity-55 cursor-not-allowed'
                    : isActivo
                    ? 'border-undc-primary bg-blue-50/70 shadow-sm ring-2 ring-undc-primary/20'
                    : isCompletado
                    ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/80'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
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

      {/* Renderizado de Actividad Activa */}
      {actividadIndex === 1 && (
        <ActoSustentacionCalificacionPanel
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(2)}
        />
      )}

      {actividadIndex === 2 && (
        <HojaConformidadObservacionesPanel
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(3)}
        />
      )}

      {actividadIndex === 3 && (
        <PaseEtapa7RepositorioPanel
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvanceToEtapa7={onAdvanceToEtapa7}
        />
      )}
    </div>
  );
};

