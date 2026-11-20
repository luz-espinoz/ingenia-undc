import React, { useState } from 'react';
import {
  Award,
  CheckCircle,
  FileText,
  Calendar,
  Sparkles,
  Eye,
  Send,
  Building,
  Users,
  CheckSquare,
  Clock
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, ResolucionDecanalData } from '../../types';
import { dbService } from '../../services/db';

interface ResolucionDecanatoFinfoPanelProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const ResolucionDecanatoFinfoPanel: React.FC<ResolucionDecanatoFinfoPanelProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isDecano = currentUser.rol === 'Decanato';
  const isUI = currentUser.rol === 'Unidad de Investigación';

  const oppAprobado = feria.presupuesto_ceplan_opp?.estado === 'APROBADO';
  const resolucionEmitida = feria.plan_trabajo_estado === 'APROBADO_DECANATO' && !!feria.resolucion_decanato;

  const [numeroResolucion, setNumeroResolucion] = useState(
    feria.resolucion_decanato || 'RD-N°-0245-2026-UNDC'
  );
  const [loadingResolucion, setLoadingResolucion] = useState(false);
  const [jornadasEjecutadas, setJornadasEjecutadas] = useState(true);

  // Actividad 4: Emitir Resolución de Decanato
  const handleEmitirResolucion = () => {
    setLoadingResolucion(true);

    const rdData: ResolucionDecanalData = {
      numero_resolucion: numeroResolucion,
      tipo: 'FINFO',
      fecha_emision: new Date().toISOString().substring(0, 10),
      visto: `El Plan de Trabajo de la ${feria.nombre_feria} y la Certificación Presupuestal N° ${feria.certificacion_opp_data?.numero_certificacion || 'CERT-OPP-2026-001248'}.`,
      considerando: [
        'Que la Ley Universitaria N° 30220 establece como fin esencial la investigación formativa y la transferencia tecnológica.',
        `Que la Oficina de Planificación y Presupuesto otorgó disponibilidad presupuestal plena por S/ ${feria.presupuesto_ceplan_opp?.monto?.toLocaleString() || '48,500.00'} en la Meta POI 0045.`
      ],
      se_resuelve: [
        `APROBAR el Plan de Trabajo de la ${feria.nombre_feria} a realizarse en la sede ${feria.sede}.`,
        'AUTORIZAR a la Dirección General de Administración a ejecutar los actos de contratación logística conforme a ley.',
        'DESIGNAR a la Comisión Organizadora presidida por la Directora de la Unidad de Investigación.'
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante',
      firma_secretario_academico: 'Secretaría Académica FIA',
      qr_autenticacion: `QR-UNDC-RD-${numeroResolucion.replace(/[^a-zA-Z0-9]/g, '')}`
    };

    setTimeout(() => {
      try {
        dbService.emitirResolucionAprobacionFinfo(feria.id, rdData);
        dbService.notificarResolucionFinfoDGA(feria.id);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingResolucion(false);
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividades 4 y 5 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividades 4 y 5
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Roles: Decanato y Unidad de Investigación • Fases: Aprobación y Ejecución
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Award className="w-5 h-5 text-undc-accent" />
            4. Emisión de Resolución Decanal y 5. Desarrollo de la Feria FINFO
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Oficialización decanal del evento con asignación presupuestal y panel de control para la ejecución de las jornadas de exposición científica.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {resolucionEmitida && feria.resolucion_finfo_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('RESOLUCION_FINFO', feria.resolucion_finfo_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-undc-primary" />
              <span>Ver Resolución Oficial</span>
            </button>
          )}

          {resolucionEmitida ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Plan Aprobado por Decanato
            </span>
          ) : oppAprobado ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-undc-primary text-xs font-bold rounded-full border border-blue-200">
              <Clock className="w-3.5 h-3.5" />
              Presupuesto Validado (Listo para RD)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
              Esperando Validación de OPP
            </span>
          )}
        </div>
      </div>

      {/* Actividad 4: Módulo de Decanato para Emitir Resolución */}
      <div className="p-5 rounded-2xl border-2 border-undc-accent/60 bg-gradient-to-br from-amber-50/40 via-white to-blue-50/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-undc-primary block">
              Actividad 4 — Decanato (Aprobación Oficial)
            </span>
            <h4 className="text-sm font-bold text-slate-900 mt-0.5">
              Emitir Resolución de Decanato Aprobando el Plan de la Feria FINFO
            </h4>
            <p className="text-xs text-slate-600 mt-1">
              Oficializa las fechas, la Comisión Organizadora y autoriza el egreso presupuestal articulado a la meta POI.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={numeroResolucion}
              onChange={e => setNumeroResolucion(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white w-48 text-center"
              placeholder="R.D. N° 0245-2026-UNDC"
            />

            <button
              type="button"
              onClick={handleEmitirResolucion}
              disabled={loadingResolucion || !oppAprobado}
              className={`px-4 py-2 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-1.5 ${
                oppAprobado
                  ? 'bg-undc-primary hover:bg-undc-primaryDark text-white shadow-blue-900/20'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {loadingResolucion ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Emitiendo...</span>
                </>
              ) : (
                <>
                  <Award className="w-4 h-4 text-undc-accent" />
                  <span>4. Emitir Resolución de Decanato</span>
                </>
              )}
            </button>
          </div>
        </div>

        {resolucionEmitida && (
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Resolución <strong>{feria.resolucion_decanato}</strong> emitida y notificada vía STD a la Unidad de Investigación y a Logística/DGA.
              </span>
            </div>
            <span className="font-mono text-[10px] text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-300">
              Notificación STD N° 004
            </span>
          </div>
        )}
      </div>

      {/* Actividad 5: Panel de Ejecución del Evento en la Unidad de Investigación */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-undc-primary block">
              Actividad 5 — Unidad de Investigación (Ejecución del Evento)
            </span>
            <h4 className="text-sm font-bold text-slate-900 mt-0.5 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-undc-accent" />
              Desarrollar la Feria FINFO — Exposición de Proyectos Científicos
            </h4>
          </div>

          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-200">
            Jornadas de Exposición en Marcha
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Día 1: Apertura & Posters</span>
            <p className="font-bold text-slate-900">80 Pósteres Científicos</p>
            <p className="text-[11px] text-slate-600">Presentación de tesis de pregrado y semilleros de investigación.</p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Día 2: Prototipos & Jurados</span>
            <p className="font-bold text-slate-900">30 Stands de Innovación</p>
            <p className="text-[11px] text-slate-600">Evaluación in-situ por investigadores calificados Renacyt invitados.</p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Clausura & Premiación</span>
            <p className="font-bold text-emerald-700">12 Proyectos Galardonados</p>
            <p className="text-[11px] text-slate-600">Entrega de trofeos de cristal, medallas y diplomas oficiales.</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-emerald-600" />
            Supervisión técnica permanente a cargo de la Unidad de Investigación
          </span>

          <button
            type="button"
            onClick={() => alert('Jornadas de la Feria FINFO 2026 registradas como ejecutadas a cabalidad en el campus San Luis.')}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>Confirmar Jornadas Científicas Ejecutadas</span>
          </button>
        </div>
      </div>
    </div>
  );
};

