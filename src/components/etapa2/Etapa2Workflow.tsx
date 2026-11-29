import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  FileText,
  GitPullRequest,
  Users,
  Award,
  Inbox,
  CheckCircle,
  Clock,
  ChevronRight,
  Info,
  ArrowRight,
  ShieldAlert,
  Building2,
  RefreshCw,
  Lock
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, SubactividadEtapa2 } from '../../types';
import { dbService } from '../../services/db';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { VboAsesorPanel } from './VboAsesorPanel';
import { SubidaProyectoTesistaPanel } from './SubidaProyectoTesistaPanel';
import { SolicitudJuradoSTDForm } from './SolicitudJuradoSTDForm';
import { DerivacionComiteSTDPanel } from './DerivacionComiteSTDPanel';
import { SesionComiteTernaForm } from './SesionComiteTernaForm';
import { ResolucionDecanatoJuradosForm } from './ResolucionDecanatoJuradosForm';
import { RecepcionResolucionUnidadPanel } from './RecepcionResolucionUnidadPanel';

interface Etapa2WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa3: () => void;
}

export const Etapa2Workflow: React.FC<Etapa2WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa3
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(
    dbService.getExpedientes()
  );

  // Seleccionar expediente en Etapa 2 o el primero disponible
  const expedientesEtapa2 = expedientes.filter(
    e => e.etapa_actual === 2 || e.subactividad_etapa2
  );
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(
    expedientesEtapa2.length > 0 ? expedientesEtapa2[0].id : expedientes[0]?.id || ''
  );

  const expedienteActivo =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  // Subactividad activa dentro de Etapa 2 (1 a 6)
  const [actividadIndex, setActividadIndex] = useState<number>(1);

  // Pestaña dentro de la actividad 1 (Tesista vs Asesor)
  const [tabActividad1, setTabActividad1] = useState<'tesista' | 'asesor'>(
    currentUser.rol === 'Asesor / Coasesor' ? 'asesor' : 'tesista'
  );

  useEffect(() => {
    const unsubscribe = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
    });
    return () => unsubscribe();
  }, []);

  // Determinar la subactividad por defecto según el estado del expediente
  useEffect(() => {
    if (!expedienteActivo) return;

    if (expedienteActivo.etapa_actual >= 3) {
      setActividadIndex(6);
    } else if (expedienteActivo.resolucion_jurados_data) {
      setActividadIndex(6);
    } else if (expedienteActivo.acta_comite_data) {
      setActividadIndex(5);
    } else if (expedienteActivo.subactividad_etapa2 === 'SESION_COMITE_TERNA') {
      setActividadIndex(4);
    } else if (
      expedienteActivo.subactividad_etapa2 === 'FUT_DERIVADO_UI' ||
      expedienteActivo.subactividad_etapa2 === 'DERIVACION_COMITE'
    ) {
      setActividadIndex(3);
    } else if (
      expedienteActivo.vbo_asesor_proyecto?.emitido ||
      expedienteActivo.subactividad_etapa2 === 'FUT_INGRESADO_STD'
    ) {
      setActividadIndex(2);
    } else {
      setActividadIndex(1);
    }
  }, [expedienteActivo?.id, expedienteActivo?.subactividad_etapa2]);

  const pasosEtapa2 = [
    {
      numero: 1,
      titulo: '2.1 V°B° del Asesor y Proyecto',
      rol: 'Asesor / Tesista',
      completado: Boolean(expedienteActivo?.vbo_asesor_proyecto?.emitido)
    },
    {
      numero: 2,
      titulo: '2.2 Solicitud Jurado FUT',
      rol: 'Tesista (STD)',
      completado:
        expedienteActivo?.subactividad_etapa2 === 'FUT_DERIVADO_UI' ||
        expedienteActivo?.subactividad_etapa2 === 'DERIVACION_COMITE' ||
        expedienteActivo?.subactividad_etapa2 === 'SESION_COMITE_TERNA' ||
        expedienteActivo?.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
        expedienteActivo?.etapa_actual >= 3
    },
    {
      numero: 3,
      titulo: '2.3 Derivar al Comité',
      rol: 'Unidad de Inv.',
      completado:
        expedienteActivo?.subactividad_etapa2 === 'SESION_COMITE_TERNA' ||
        expedienteActivo?.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
        expedienteActivo?.etapa_actual >= 3
    },
    {
      numero: 4,
      titulo: '2.4 Proponer Terna Jurado',
      rol: 'Comité de Inv.',
      completado:
        Boolean(expedienteActivo?.acta_comite_data) ||
        expedienteActivo?.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
        expedienteActivo?.etapa_actual >= 3
    },
    {
      numero: 5,
      titulo: '2.5 Oficializar Jurado RD',
      rol: 'Decanato',
      completado:
        Boolean(expedienteActivo?.resolucion_jurados_data) ||
        expedienteActivo?.etapa_actual >= 3
    },
    {
      numero: 6,
      titulo: '2.6 Recepción y Pase Etapa 3',
      rol: 'Unidad de Inv.',
      completado: expedienteActivo?.etapa_actual >= 3
    }
  ];

  return (
    <div className="space-y-6">
      {/* Banner Principal de la Etapa 2 */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                ETAPA 2 DE 7
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC (Arts. 38 - 45)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              Registro de Proyecto y Solicitud de Jurado Evaluador
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Flujo reglamentario: Con el Visto Bueno (V°B°) del docente asesor, el tesista sube el proyecto formal y tramita la solicitud ante Mesa de Partes (STD). La Unidad deriva al Comité de Investigación para proponer la terna de jurados (Presidente, Secretario, Vocal) libre de incompatibilidades, oficializándose mediante Resolución Decanal.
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
              <span>Asesor:</span>
              <strong className="text-white">{expedienteActivo?.asesor_nombre}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Banner de Turno y Responsable Actual */}
      {expedienteActivo && (
        <TurnoEstadoBanner currentUser={currentUser} expediente={expedienteActivo} />
      )}

      {/* Sub-stepper interactivo de las 6 actividades de Etapa 2 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Flujo Reglamentario de la Etapa 2 (6 Actividades):
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Actividad activa: <strong className="text-undc-primary">{actividadIndex} de 6</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {pasosEtapa2.map((paso, idx) => {
            const isActivo = actividadIndex === paso.numero;
            const isCompletado = paso.completado;
            const isLocked = idx > 0 && !pasosEtapa2[idx - 1].completado && !isCompletado;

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
        <div className="space-y-4">
          {/* Sub-tabs restringidos al rol autenticado */}
          <div className="flex border-b border-slate-200 bg-white rounded-t-2xl px-4 pt-3 gap-2">
            <button
              onClick={() => setTabActividad1('tesista')}
              className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                tabActividad1 === 'tesista'
                  ? 'border-undc-primary text-undc-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Vista Tesista: Subir Proyecto PDF</span>
            </button>
            <button
              disabled={currentUser.rol !== 'Asesor / Coasesor'}
              onClick={() => currentUser.rol === 'Asesor / Coasesor' && setTabActividad1('asesor')}
              className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                currentUser.rol !== 'Asesor / Coasesor'
                  ? 'border-transparent text-slate-400 cursor-not-allowed'
                  : tabActividad1 === 'asesor'
                  ? 'border-undc-primary text-undc-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {currentUser.rol !== 'Asesor / Coasesor' ? (
                <Lock className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <FileCheck className="w-4 h-4 text-undc-accent" />
              )}
              <span>Vista Docente Asesor: Otorgar Visto Bueno (V°B°)</span>
              {expedienteActivo?.vbo_asesor_proyecto?.emitido && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 ml-1"></span>
              )}
            </button>
          </div>

          {tabActividad1 === 'tesista' ? (
            <SubidaProyectoTesistaPanel
              expediente={expedienteActivo}
              currentUser={currentUser}
              onRefresh={() => setExpedientes(dbService.getExpedientes())}
              onProceedToSTD={() => setActividadIndex(2)}
            />
          ) : (
            <VboAsesorPanel
              expediente={expedienteActivo}
              currentUser={currentUser}
              onRefresh={() => setExpedientes(dbService.getExpedientes())}
            />
          )}
        </div>
      )}

      {actividadIndex === 2 && (
        <SolicitudJuradoSTDForm
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(3)}
        />
      )}

      {actividadIndex === 3 && (
        <DerivacionComiteSTDPanel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(4)}
        />
      )}

      {actividadIndex === 4 && (
        <SesionComiteTernaForm
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(5)}
        />
      )}

      {actividadIndex === 5 && (
        <ResolucionDecanatoJuradosForm
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvance={() => setActividadIndex(6)}
        />
      )}

      {actividadIndex === 6 && (
        <RecepcionResolucionUnidadPanel
          expediente={expedienteActivo}
          currentUser={currentUser}
          onRefresh={() => setExpedientes(dbService.getExpedientes())}
          onAdvanceToEtapa3={onAdvanceToEtapa3}
        />
      )}
    </div>
  );
};

