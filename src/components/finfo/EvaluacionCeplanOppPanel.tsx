import React, { useState } from 'react';
import {
  DollarSign,
  CheckCircle,
  AlertTriangle,
  FileCheck,
  Building,
  Eye,
  Send,
  RotateCcw,
  ShieldCheck,
  Globe,
  Clock
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, CertificacionOppData } from '../../types';
import { dbService } from '../../services/db';

interface EvaluacionCeplanOppPanelProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const EvaluacionCeplanOppPanel: React.FC<EvaluacionCeplanOppPanelProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isOpp = currentUser.rol === 'OPP' || currentUser.rol === 'OPP / DGA / Logística';

  const [codigoPoi, setCodigoPoi] = useState(
    feria.certificacion_opp_data?.codigo_poi || feria.presupuesto_ceplan_opp?.codigo_poi || 'POI-2026-META-0045-UNDC'
  );
  const [actividadOperativa, setActividadOperativa] = useState(
    feria.certificacion_opp_data?.actividad_operativa || 'AOI00014500028 - Organización de Ferias Científicas y Tecnológicas'
  );
  const [clasificadorGasto, setClasificadorGasto] = useState(
    feria.certificacion_opp_data?.clasificador_gasto || '2.3.2 7.11 99 - Servicios Diversos de Apoyo Logístico'
  );
  const [montoAprobado, setMontoAprobado] = useState(
    feria.certificacion_opp_data?.monto_aprobado || feria.presupuesto_ceplan_opp?.monto || 48500
  );
  const [observaciones, setObservaciones] = useState(
    feria.certificacion_opp_data?.observaciones ||
      feria.presupuesto_ceplan_opp?.observacion_opp ||
      'Cuenta con disponibilidad presupuestal plena en el marco del POI 2026 y la programación multianual de inversiones. Viabilidad financiera acreditada.'
  );

  const [loadingAprobar, setLoadingAprobar] = useState(false);
  const [loadingRechazar, setLoadingRechazar] = useState(false);

  const oppAprobado = feria.presupuesto_ceplan_opp?.estado === 'APROBADO';

  const handleConfirmarCeplan = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAprobar(true);

    const certData: CertificacionOppData = {
      numero_certificacion: 'CERT-OPP-2026-001248',
      fecha: new Date().toISOString().substring(0, 10),
      meta_poi: 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa',
      codigo_poi: codigoPoi,
      actividad_operativa: actividadOperativa,
      clasificador_gasto: clasificadorGasto,
      fuente_financiamiento: 'Recursos Ordinarios (RO) y RDR',
      monto_aprobado: Number(montoAprobado),
      observaciones,
      responsable_opp: 'Econ. Roberto Carlos Benavente (Jefe OPP)'
    };

    setTimeout(() => {
      try {
        dbService.evaluarPresupuestoCeplanOpp(feria.id, certData);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingAprobar(false);
      }
    }, 700);
  };

  const handleSolicitarAjustes = () => {
    const motivo = prompt('Ingrese el motivo técnico por el cual se solicitan ajustes presupuestales a la Unidad de Investigación:', 'Se requiere ajustar el rubro de stands modulares al techo presupuestal disponible del clasificador 2.3.2.');
    if (!motivo) return;

    setLoadingRechazar(true);
    setTimeout(() => {
      const updated: FeriaFinfoLogistica = {
        ...feria,
        plan_trabajo_estado: 'BORRADOR',
        presupuesto_ceplan_opp: {
          ...feria.presupuesto_ceplan_opp,
          estado: 'RECHAZADO',
          observacion_opp: `Ajuste solicitado por OPP: ${motivo}`
        }
      };
      dbService.updateFeriaFinfo(updated);

      dbService.agregarNotificacion({
        codigo_std: 'STD-2026-FINFO-01',
        origen_rol: 'OPP',
        origen_nombre: 'Oficina de Planificación y Presupuesto (OPP)',
        destino_rol: 'Unidad de Investigación',
        tipo_documento: 'OFICIO',
        canal: 'STD',
        asunto: 'Observación y Solicitud de Ajustes al Presupuesto FINFO 2026',
        mensaje: `Se devuelven los actuados para reformulación presupuestal en el módulo FINFO: ${motivo}`,
        leido: false,
        prioridad: 'ALTA'
      });

      setLoadingRechazar(false);
      onUpdate();
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividad 3 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 3
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Oficina de Planificación y Presupuesto (OPP) • Fase: Evaluación • Recurso: Plataforma CEPLAN
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            3. Evaluación de Disponibilidad Presupuestal y Viabilidad CEPLAN / POI
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Análisis de techo presupuestal, articulación a la Actividad Operativa de CEPLAN y emisión de certificación favorable o solicitud de ajustes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feria.certificacion_opp_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('CERTIFICACION_CEPLAN_OPP', feria.certificacion_opp_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ver Certificación POI</span>
            </button>
          )}

          {oppAprobado ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Disponibilidad CEPLAN Confirmada
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              En Evaluación Presupuestal
            </span>
          )}
        </div>
      </div>

      {/* Interfaz Simulada CEPLAN */}
      <form onSubmit={handleConfirmarCeplan} className="p-5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/40 via-white to-slate-50 space-y-5">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs">
              C
            </div>
            <div>
              <span className="font-bold text-xs text-emerald-900 uppercase tracking-wide block">
                Módulo Institucional CEPLAN — Sistema de Planeamiento Estratégico
              </span>
              <span className="text-[10px] text-slate-500">
                Pliego 542: Universidad Nacional de Cañete • POI Multianual 2026
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono font-bold bg-white px-2.5 py-1 rounded border border-emerald-300 text-emerald-800">
            Operador: Econ. Roberto Carlos Benavente (Jefe OPP)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Actividad Operativa CEPLAN (POI):
            </label>
            <input
              type="text"
              value={actividadOperativa}
              onChange={e => setActividadOperativa(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Código de Meta POI Institucional:
            </label>
            <input
              type="text"
              value={codigoPoi}
              onChange={e => setCodigoPoi(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Clasificador Presupuestal de Gasto:
            </label>
            <input
              type="text"
              value={clasificadorGasto}
              onChange={e => setClasificadorGasto(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Techo Presupuestal Certificado (S/):
            </label>
            <input
              type="number"
              value={montoAprobado}
              onChange={e => setMontoAprobado(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono font-bold text-emerald-700 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Dictamen Técnico de Viabilidad Presupuestal OPP:
          </label>
          <textarea
            rows={2}
            value={observaciones}
            onChange={e => setObservaciones(e.target.value)}
            className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
            required
          />
        </div>

        {/* Bifurcación requerida por el usuario:
            "Permite a la OPP elegir entre 'Solicitar Ajustes Presupuestales' o 'Confirmar Disponibilidad y Viabilidad Financiera en CEPLAN'" */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-100">
          <button
            type="button"
            onClick={handleSolicitarAjustes}
            disabled={loadingRechazar || oppAprobado}
            className={`px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 ${
              oppAprobado
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300'
            }`}
          >
            {loadingRechazar ? (
              <span>Devolviendo a Unidad...</span>
            ) : (
              <>
                <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                <span>Solicitar Ajustes Presupuestales (Devolver a UI)</span>
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={loadingAprobar}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 shadow-emerald-700/20"
          >
            {loadingAprobar ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Validando en CEPLAN...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-undc-accent" />
                <span>Confirmar Disponibilidad y Viabilidad Financiera en CEPLAN</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
