import React, { useState } from 'react';
import {
  FileText,
  Send,
  CheckCircle,
  Clock,
  Building,
  DollarSign,
  Calendar,
  Eye,
  Plus,
  Trash2,
  Sparkles
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, PlanTrabajoFinfoData } from '../../types';
import { dbService } from '../../services/db';

interface PlanTrabajoFormProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const PlanTrabajoForm: React.FC<PlanTrabajoFormProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isUI = currentUser.rol === 'Unidad de Investigación';

  const [nombreFeria, setNombreFeria] = useState(
    feria.plan_trabajo_detalle?.nombre_feria || feria.nombre_feria || 'VII Feria de Investigación, Innovación y Emprendimiento (FINFO 2026)'
  );
  const [edicion, setEdicion] = useState(feria.plan_trabajo_detalle?.edicion || feria.edicion || 'VII Edición Anual');
  const [ano, setAno] = useState(feria.plan_trabajo_detalle?.ano || feria.ano || 2026);
  const [sede, setSede] = useState(feria.plan_trabajo_detalle?.sede || feria.sede || 'Campus Universitario San Luis - UNDC Cañete');
  const [fechaInicio, setFechaInicio] = useState(feria.plan_trabajo_detalle?.fecha_inicio || '2026-11-20');
  const [fechaFin, setFechaFin] = useState(feria.plan_trabajo_detalle?.fecha_fin || '2026-11-21');
  const [presupuestoTotal, setPresupuestoTotal] = useState(
    feria.plan_trabajo_detalle?.presupuesto_estimado_total || feria.presupuesto_ceplan_opp?.monto || 48500
  );

  const [desglose, setDesglose] = useState(
    feria.plan_trabajo_detalle?.desglose_presupuesto || [
      { rubro: 'Alquiler de 30 Stands Modulares Octanorm', monto: 18000, descripcion: 'Stands con iluminación LED, counter y panel' },
      { rubro: 'Equipamiento Audiovisual y Pantalla LED', monto: 12500, descripcion: 'Sistema line-array, microfonía y pantalla 4x2.5m P2.9' },
      { rubro: 'Publicidad, Banners y Credenciales QR', monto: 5200, descripcion: 'Gigantografías, banderolas, tótem y 400 credenciales' },
      { rubro: 'Refrigerios para Ponentes y Jurados', monto: 4500, descripcion: 'Coffee break para 50 evaluadores e invitados' },
      { rubro: 'Premios e Incentivos a Ganadores', monto: 8300, descripcion: 'Trofeos de cristal, medallas y diplomas oficiales' }
    ]
  );

  const [loadingGuardar, setLoadingGuardar] = useState(false);
  const [loadingDerivar, setLoadingDerivar] = useState(false);

  const planAprobadoUI = feria.plan_trabajo_estado === 'APROBADO_UNIDAD' ||
    feria.plan_trabajo_estado === 'EN_REVISION' ||
    feria.plan_trabajo_estado === 'APROBADO_DECANATO';

  const derivadoDecanato = feria.plan_trabajo_estado === 'EN_REVISION' ||
    feria.plan_trabajo_estado === 'APROBADO_DECANATO';

  const handleGuardarPlan = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingGuardar(true);

    const planData: PlanTrabajoFinfoData = {
      codigo_plan: 'PLAN-FINFO-2026-UI-FIA',
      nombre_feria: nombreFeria,
      edicion,
      ano: Number(ano),
      sede,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      objetivos: [
        'Difundir los resultados de las tesis sobresalientes y proyectos de investigación formativa de los estudiantes de la UNDC.',
        'Fomentar la transferencia tecnológica y la innovación aplicada en beneficio de la provincia de Cañete y la región Lima Sur.',
        'Vincular a los estudiantes con empresas agroindustriales, gremios turísticos y entidades públicas del valle de Cañete.'
      ],
      publico_objetivo: 'Estudiantes de pregrado, tesistas, docentes Renacyt, investigadores invitados y comunidad cañetana.',
      presupuesto_estimado_total: Number(presupuestoTotal),
      desglose_presupuesto: desglose,
      comision_organizadora: [
        { cargo: 'Presidenta de Comisión', responsable: 'Dra. Elizabeth Ramos Huamán (Directora UI)' },
        { cargo: 'Coordinador General', responsable: 'Dr. Manuel Antonio Zegarra Cuya' },
        { cargo: 'Secretaría Técnica', responsable: 'Mg. Ana Belén Solano Vera' }
      ],
      fecha_elaboracion: new Date().toISOString().substring(0, 10)
    };

    setTimeout(() => {
      try {
        dbService.elaborarPlanTrabajoFinfo(feria.id, planData);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingGuardar(false);
      }
    }, 600);
  };

  const handleDerivarDecanato = () => {
    setLoadingDerivar(true);
    setTimeout(() => {
      try {
        dbService.derivarPlanFinfoADecanato(feria.id);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingDerivar(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividad 1 y 2 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividades 1 y 2
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Unidad de Investigación • Fases: Planificación y Tramitación • Recursos: Plan de Trabajo y STD
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <FileText className="w-5 h-5 text-undc-primary" />
            1. Elaboración del Plan Anual y 2. Derivación a Decanato vía STD
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Diseño del Plan Anual de la Feria FINFO 2026, cronograma de actividades, desglose presupuestal y remisión formal a Decanato.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feria.plan_trabajo_detalle && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('PLAN_TRABAJO_FINFO', feria.plan_trabajo_detalle)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-undc-primary" />
              <span>Ver Plan Oficial</span>
            </button>
          )}

          {derivadoDecanato ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Derivado a Decanato (STD)
            </span>
          ) : planAprobadoUI ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-undc-primary text-xs font-bold rounded-full border border-blue-200">
              <Clock className="w-3.5 h-3.5" />
              Plan Aprobado en UI
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              Borrador en Formulación
            </span>
          )}
        </div>
      </div>

      {/* Formulario del Plan de Trabajo */}
      <form onSubmit={handleGuardarPlan} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nombre Oficial de la Feria de Investigación:
            </label>
            <input
              type="text"
              value={nombreFeria}
              onChange={e => setNombreFeria(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Edición Anual:
            </label>
            <input
              type="text"
              value={edicion}
              onChange={e => setEdicion(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Sede Institucional del Evento:
            </label>
            <input
              type="text"
              value={sede}
              onChange={e => setSede(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Fecha de Inicio:
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={e => setFechaInicio(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Fecha de Clausura:
            </label>
            <input
              type="date"
              value={fechaFin}
              onChange={e => setFechaFin(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>
        </div>

        {/* Tabla de Desglose Presupuestal */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-800">
              Desglose Presupuestal Estimado (Por Componentes Logísticos):
            </label>
            <span className="text-xs font-mono font-bold text-emerald-700">
              Total: S/ {Number(presupuestoTotal).toLocaleString()}
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200 text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Rubro Requerido</th>
                  <th className="p-2.5">Descripción Técnica</th>
                  <th className="p-2.5 text-right">Monto (S/)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {desglose.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{item.rubro}</td>
                    <td className="p-2.5 text-slate-500 text-[11px]">{item.descripcion}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-800">
                      S/ {item.monto.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Building className="w-4 h-4 text-undc-primary" />
            <span>Código de Expediente STD: <strong>STD-2026-FINFO-01</strong></span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              disabled={loadingGuardar}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
            >
              {loadingGuardar ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-undc-accent" />
                  <span>1. Guardar Plan de Trabajo FINFO</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDerivarDecanato}
              disabled={loadingDerivar || derivadoDecanato}
              className={`px-4 py-2 rounded-xl font-bold text-xs shadow transition-all flex items-center gap-1.5 ${
                derivadoDecanato
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-undc-primary hover:bg-undc-primaryDark text-white shadow-blue-900/20'
              }`}
            >
              {loadingDerivar ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Derivando a Decanato...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-undc-accent" />
                  <span>2. Derivar Plan de Trabajo a Decanato vía STD</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

