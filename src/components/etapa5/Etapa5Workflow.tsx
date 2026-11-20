import React, { useState, useEffect } from 'react';
import {
  FileText,
  UserCheck,
  CreditCard,
  Award,
  CheckCircle,
  Clock,
  Inbox,
  ArrowRight,
  Lock
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { SubidaInformeFinalPanel } from './SubidaInformeFinalPanel';
import { DictamenAptitudJuradoPanel } from './DictamenAptitudJuradoPanel';
import { ValidacionTasasSTDPanel } from './ValidacionTasasSTDPanel';
import { ResolucionProgramacionSustentacionForm } from './ResolucionProgramacionSustentacionForm';

interface Etapa5WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa6: () => void;
}

export const Etapa5Workflow: React.FC<Etapa5WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa6
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(
    dbService.getExpedientes()
  );

  const expedientesEtapa5 = expedientes.filter(
    e => e.etapa_actual === 5 || e.subactividad_etapa5 || e.habilitado_informe_final
  );
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(
    expedientesEtapa5.length > 0 ? expedientesEtapa5[0].id : expedientes[0]?.id || ''
  );

  const expedienteActivo =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  const [sustentacion, setSustentacion] = useState<SustentacionesYCierre | undefined>(
    expedienteActivo ? dbService.getSustentacionByExpediente(expedienteActivo.id) : undefined
  );

  // Subactividad activa dentro de Etapa 5 (1 a 4)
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

  // Determinar la subactividad por defecto según el estado del expediente
  useEffect(() => {
    if (!expedienteActivo) return;

    if (expedienteActivo.etapa_actual >= 6) {
      setActividadIndex(4);
    } else if (expedienteActivo.resolucion_sustentacion_data || sustentacion?.resolucion_sustentacion) {
      setActividadIndex(4);
    } else if (sustentacion?.pago_tasas_validado) {
      setActividadIndex(4);
    } else if (sustentacion?.aptitud_jurado === 'APTO') {
      setActividadIndex(3);
    } else if (expedienteActivo.informe_final_url) {
      setActividadIndex(2);
    } else {
      setActividadIndex(1);
    }
  }, [expedienteActivo?.id, expedienteActivo?.subactividad_etapa5, sustentacion?.aptitud_jurado, sustentacion?.pago_tasas_validado]);

  const pasosEtapa5 = [
    {
      numero: 1,
      titulo: '5.1 Informe Final & Anexo 2',
      rol: 'Asesor / Tesista / UI',
      completado:
        Boolean(expedienteActivo?.informe_final_url) &&
        (Boolean(expedienteActivo?.constancia_similitud_anexo2_emitida) ||
          (expedienteActivo?.validacion_bot_duplicidad?.similitud_porcentaje ?? 0) <= 20)
    },
    {
      numero: 2,
      titulo: '5.2 Dictamen de Aptitud',
      rol: 'Jurado Evaluador',
      completado: sustentacion?.aptitud_jurado === 'APTO'
    },
    {
      numero: 3,
      titulo: '5.3 Pago de Tasas (TUPA)',
      rol: 'Tesista / STD',
      completado: Boolean(sustentacion?.pago_tasas_validado)
    },
    {
      numero: 4,
      titulo: '5.4 RD de Sustentación',
      rol: 'Decanato',
      completado:
        Boolean(
          expedienteActivo?.resolucion_sustentacion_nro ||
            expedienteActivo?.resolucion_sustentacion_data ||
            sustentacion?.resolucion_sustentacion
        ) || expedienteActivo?.etapa_actual >= 6
    }
  ];

  return (
    <div className="space-y-6">
      {/* Banner Principal de la Etapa 5 */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                ETAPA 5 DE 7
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC (Arts. 57 - 62)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              Evaluación del Informe Final y Programación de Sustentación
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Flujo reglamentario: Con el Visto Bueno del asesor, el tesista sube el Informe Final de Tesis. Los 3 jurados evalúan la aptitud y proponen la fecha y recinto de defensa pública. Tras validar el recibo de pago de derechos de titulación (TUPA N° 401: S/. 450.00), Decanato emite la Resolución Decanal de Sustentación.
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

        {/* Selector de Expediente y Asesor */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-blue-200 font-semibold">Expediente en Trámite:</span>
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
              Asesor: <strong className="text-white">{expedienteActivo?.asesor_nombre}</strong>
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

      {/* Sub-stepper de las 4 Actividades de Etapa 5 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Flujo Reglamentario de la Etapa 5 (4 Actividades):
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Actividad activa: <strong className="text-undc-primary">{actividadIndex} de 4</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {pasosEtapa5.map((paso, idx) => {
            const isActivo = actividadIndex === paso.numero;
            const isCompletado = paso.completado;
            const isLocked = idx > 0 && !pasosEtapa5[idx - 1].completado && !isCompletado;

            return (
              <button
                key={paso.numero}
                disabled={isLocked}
                title={isLocked ? 'Bloqueado (Requiere paso anterior)' : paso.titulo}
                onClick={() => !isLocked && setActividadIndex(paso.numero)}
                className={`p-3 rounded-xl text-left border transition-all ${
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
        <SubidaInformeFinalPanel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(2)}
        />
      )}

      {actividadIndex === 2 && (
        <DictamenAptitudJuradoPanel
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(3)}
        />
      )}

      {actividadIndex === 3 && (
        <ValidacionTasasSTDPanel
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(4)}
        />
      )}

      {actividadIndex === 4 && (
        <ResolucionProgramacionSustentacionForm
          expediente={expedienteActivo}
          sustentacion={sustentacion}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvanceToEtapa6={onAdvanceToEtapa6}
        />
      )}
    </div>
  );
};

