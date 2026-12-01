import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  FileText,
  Sparkles,
  Users,
  Send,
  FileCheck,
  Award,
  Mail,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Building,
  UserCheck,
  Lock
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion } from '../../types';
import { dbService } from '../../services/db';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { SolicitudUsuarioGedipiModal } from './SolicitudUsuarioGedipiModal';
import { AprobacionUsuarioGedipiModal } from './AprobacionUsuarioGedipiModal';
import { RegistroPropuestaForm } from './RegistroPropuestaForm';
import { SolicitudAsesorSTDForm } from './SolicitudAsesorSTDForm';
import { DerivacionMesaPartesPanel } from './DerivacionMesaPartesPanel';
import { InformeTecnicoAsesorForm } from './InformeTecnicoAsesorForm';
import { ResolucionDecanatoAsesorForm } from './ResolucionDecanatoAsesorForm';

interface Etapa1WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa2?: () => void;
}

export const Etapa1Workflow: React.FC<Etapa1WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa2
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(dbService.getExpedientes());
  // Find an expediente currently in Stage 1, or default to exp-004 / exp-001
  const targetExp =
    expedientes.find(e => e.etapa_actual === 1) ||
    expedientes.find(e => e.id === 'exp-undc-2026-004') ||
    expedientes[0];

  const getStepFromSubactividad = (exp: ExpedienteTitulacion): number => {
    switch (exp.subactividad_etapa1) {
      case 'SOLICITUD_USUARIO':
        return 1;
      case 'REGISTRO_PROPUESTA':
        return 2;
      case 'VERIFICACION_BOT':
        return 3;
      case 'INGRESADO_STD':
      case 'PENDIENTE_DERIVACION_STD':
        return 5;
      case 'DERIVADO_UNIDAD':
      case 'EN_EVALUACION_ASESOR_UI':
        return 6;
      case 'INFORME_TECNICO_EMITIDO':
      case 'PENDIENTE_RD_ASESOR':
        return 7;
      case 'RESOLUCION_EMITIDA':
      case 'NOTIFICADO_ETAPA2':
        return 8;
      default:
        return exp.etapa_actual >= 2 ? 8 : 4;
    }
  };

  const [activeSubStep, setActiveSubStep] = useState<number>(() => getStepFromSubactividad(targetExp));

  const [solicitudUserModalOpen, setSolicitudUserModalOpen] = useState(false);
  const [aprobacionUserModalOpen, setAprobacionUserModalOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      setExpedientes(dbService.getExpedientes());
    };
    const unsub = dbService.subscribe(update);
    return () => unsub();
  }, []);

  const currentExpediente = dbService.getExpedienteById(targetExp.id) || targetExp;

  const activities = [
    {
      num: 1,
      titulo: '1. Solicitar Usuario INGENIA UNDC',
      rol: 'Tesista ➔ Unidad',
      recurso: 'Correo Electrónico',
      icon: UserPlus
    },
    {
      num: 2,
      titulo: '2. Registro de Tesis y Datos',
      rol: 'Tesista',
      recurso: 'INGENIA UNDC',
      icon: FileText
    },
    {
      num: 3,
      titulo: '3. Verificar Duplicidad BOT',
      rol: 'BOT INGENIA UNDC',
      recurso: 'Motor AI en Vivo',
      icon: Sparkles
    },
    {
      num: 4,
      titulo: '4. Solicitud de Asesor (A1)',
      rol: 'Tesista',
      recurso: 'Formato A1 & FUT',
      icon: Users
    },
    {
      num: 5,
      titulo: '5. Derivar Solicitud a Unidad',
      rol: 'Mesa de Partes',
      recurso: 'Bandeja STD',
      icon: Send
    },
    {
      num: 6,
      titulo: '6. Emitir Informe Técnico',
      rol: 'Unidad de Inv.',
      recurso: 'Informe Técnico',
      icon: FileCheck
    },
    {
      num: 7,
      titulo: '7. Emitir Resolución Decanal',
      rol: 'Decanato',
      recurso: 'Resolución de Asesor',
      icon: Award
    },
    {
      num: 8,
      titulo: '8. Notificar y Pase a Etapa 2',
      rol: 'Unidad / Decanato',
      recurso: 'STD + Correo Oficial',
      icon: Mail
    }
  ];

  return (
    <div className="space-y-6">
      {/* Banner de Cabecera Etapa 1 */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-secondary to-blue-950 rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                PROCESO 1: TITULACIÓN • ETAPA 1
              </span>
              <span className="bg-white/10 text-slate-200 text-xs font-mono px-2 py-0.5 rounded">
                Expediente: {currentExpediente.codigo_std || 'STD-2026-00498'}
              </span>
              <span className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Reglamento General de Grados y Títulos UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Etapa 1: Solicitud y Designación Oficial de Asesor
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Flujo reglamentario de 8 actividades integradas: Creación de usuario INGENIA UNDC, registro de propuesta, verificación automatizada de duplicidad con BOT, Formato A1 y FUT institucional, despacho por Mesa de Partes (STD), Informe Técnico de la Unidad y Resolución de Decanato.
            </p>
          </div>

          {/* Botones de Acción Rápida para Actividad 1 */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setSolicitudUserModalOpen(true)}
              className="px-3.5 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-bold rounded-xl text-xs shadow transition-colors flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>Solicitar Cuenta INGENIA UNDC</span>
            </button>
            <button
              onClick={() => setAprobacionUserModalOpen(true)}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-colors flex items-center justify-center gap-1.5"
            >
              <UserCheck className="w-4 h-4 text-undc-accent" />
              <span>Aprobar Usuarios</span>
            </button>
          </div>
        </div>
      </div>

      {/* Banner de Turno y Responsable Actual */}
      <TurnoEstadoBanner currentUser={currentUser} expediente={currentExpediente} />

      {/* Stepper Horizontal de las 8 Actividades de Etapa 1 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
          <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-undc-primary" />
            Flujo de Actividades Reglamentarias (Etapa 1):
          </span>
          <span className="text-xs text-slate-400">
            Los pasos futuros se desbloquean secuencialmente al aprobar el paso anterior
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {activities.map(act => {
            const maxUnlocked = Math.max(4, getStepFromSubactividad(currentExpediente));
            const isLocked = act.num > maxUnlocked;
            const isCurrent = activeSubStep === act.num;
            const isCompleted = !isLocked && maxUnlocked > act.num;
            const Icon = act.icon;

            return (
              <button
                key={act.num}
                disabled={isLocked}
                title={isLocked ? 'Bloqueado (Requiere paso anterior)' : act.titulo}
                onClick={() => !isLocked && setActiveSubStep(act.num)}
                className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between group ${
                  isLocked
                    ? 'bg-slate-100 border-slate-200 opacity-55 cursor-not-allowed'
                    : isCurrent
                    ? 'bg-blue-50/80 border-undc-primary ring-2 ring-undc-primary/30 shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50/40 border-emerald-200 hover:bg-emerald-50'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                        isLocked
                          ? 'bg-slate-300 text-slate-600'
                          : isCurrent
                          ? 'bg-undc-primary text-white'
                          : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isLocked ? <Lock className="w-3 h-3" /> : isCompleted ? '✓' : act.num}
                    </div>
                    <Icon className={`w-3.5 h-3.5 ${isCurrent ? 'text-undc-primary' : 'text-slate-400'}`} />
                  </div>

                  <p className={`text-[11px] font-bold leading-tight ${isCurrent ? 'text-undc-primary font-black' : 'text-slate-800'}`}>
                    {act.titulo}
                  </p>
                  {isLocked && (
                    <span className="text-[8px] font-bold text-amber-700 block mt-0.5">
                      Bloqueado (Requiere paso anterior)
                    </span>
                  )}
                </div>

                <div className="mt-2 pt-1 border-t border-slate-200/50">
                  <span className="text-[9px] text-undc-secondary font-bold block truncate">
                    {act.rol}
                  </span>
                  <span className="text-[8px] text-slate-400 block truncate">
                    {act.recurso}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Content of the Active SubStep */}
      <div className="space-y-4">
        {/* Actividad 1: Solicitar y Aprobar Usuario INGENIA UNDC */}
        {activeSubStep === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="border-b pb-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
                  Actividad 1.1: Creación de Cuenta INGENIA UNDC
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  Solicitud y Acreditación de Usuario Tesista en INGENIA UNDC
                </h3>
                <p className="text-xs text-slate-500">
                  El egresado solicita sus credenciales oficiales por correo electrónico y la Unidad de Investigación valida su expediente académico.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-undc-primary" />
                  <h4 className="font-bold text-xs uppercase tracking-wide text-slate-800">
                    Paso 1: Solicitud del Tesista
                  </h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  El egresado completa sus datos personales, código universitario y adjunta constancia de egreso, disparando una notificación por correo electrónico.
                </p>
                <button
                  onClick={() => setSolicitudUserModalOpen(true)}
                  className="w-full py-2 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg text-xs shadow flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4 text-undc-accent" />
                  <span>Abrir Formulario de Solicitud de Usuario</span>
                </button>
              </div>

              <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-bold text-xs uppercase tracking-wide text-emerald-900">
                    Paso 2: Aprobación de la Unidad
                  </h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  La Directora de la Unidad de Investigación verifica la condición del egresado, genera las credenciales seguras y envía el correo de confirmación.
                </p>
                <button
                  onClick={() => setAprobacionUserModalOpen(true)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Abrir Bandeja de Aprobación de Usuarios</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                onClick={() => setActiveSubStep(2)}
                className="px-4 py-2 bg-undc-primary text-white font-bold rounded-lg text-xs flex items-center gap-2 shadow"
              >
                <span>Continuar a Actividad 2: Registro de Propuesta</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Actividades 2 & 3: Registro de Tesis y Verificación BOT en Vivo */}
        {(activeSubStep === 2 || activeSubStep === 3) && (
          <RegistroPropuestaForm
            expediente={currentExpediente}
            onAdvanceToStep4={() => setActiveSubStep(4)}
          />
        )}

        {/* Actividad 4: Solicitud de Asignación de Asesor y Coasesor (Formato A1 & FUT) */}
        {activeSubStep === 4 && (
          <SolicitudAsesorSTDForm
            expediente={currentExpediente}
            onSubmittedToSTD={() => setActiveSubStep(5)}
          />
        )}

        {/* Actividad 5: Derivación por Mesa de Partes (STD) */}
        {activeSubStep === 5 && (
          <DerivacionMesaPartesPanel
            expediente={currentExpediente}
            onDerivadoSuccess={() => setActiveSubStep(6)}
          />
        )}

        {/* Actividad 6: Emisión de Informe Técnico (Unidad de Investigación) */}
        {activeSubStep === 6 && (
          <InformeTecnicoAsesorForm
            expediente={currentExpediente}
            onEmitidoSuccess={() => setActiveSubStep(7)}
          />
        )}

        {/* Actividades 7 & 8: Emisión de Resolución Decanal y Notificación */}
        {(activeSubStep === 7 || activeSubStep === 8) && (
          <ResolucionDecanatoAsesorForm
            expediente={currentExpediente}
            onFinalizadoSuccess={() => {
              if (onAdvanceToEtapa2) onAdvanceToEtapa2();
            }}
          />
        )}
      </div>

      {/* Modales de Gestión de Usuario INGENIA UNDC */}
      <SolicitudUsuarioGedipiModal
        isOpen={solicitudUserModalOpen}
        onClose={() => setSolicitudUserModalOpen(false)}
        onSuccess={() => setActiveSubStep(2)}
      />

      <AprobacionUsuarioGedipiModal
        isOpen={aprobacionUserModalOpen}
        onClose={() => setAprobacionUserModalOpen(false)}
      />
    </div>
  );
};

