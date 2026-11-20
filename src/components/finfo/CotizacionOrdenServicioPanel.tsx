import React, { useState } from 'react';
import {
  Receipt,
  CheckCircle,
  Building,
  Award,
  Eye,
  Send,
  Users,
  ShieldCheck,
  TrendingDown,
  Clock
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, OrdenServicioData } from '../../types';
import { dbService } from '../../services/db';

interface CotizacionOrdenServicioPanelProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const CotizacionOrdenServicioPanel: React.FC<CotizacionOrdenServicioPanelProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isAbastecimiento = currentUser.rol === 'Oficina de Abastecimiento' ||
    currentUser.rol === 'OPP / DGA / Logística' ||
    currentUser.rol === 'DGA';

  const ordenEmitida = feria.orden_compra_servicio?.estado === 'EMITIDA' ||
    feria.orden_compra_servicio?.estado === 'EN_ATENCION' ||
    feria.orden_compra_servicio?.estado === 'ATENDIDA';

  const [proveedorSeleccionado, setProveedorSeleccionado] = useState(
    feria.orden_servicio_data?.proveedor_razon_social || 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.'
  );
  const [numeroOrden, setNumeroOrden] = useState(
    feria.orden_servicio_data?.numero_orden || feria.orden_compra_servicio?.numero_orden || 'OCS-2026-001842'
  );
  const [tipoOrden, setTipoOrden] = useState<'SERVICIO' | 'BIEN'>('SERVICIO');
  const [montoTotal, setMontoTotal] = useState(
    feria.orden_servicio_data?.monto_total || feria.orden_compra_servicio?.monto || 45200
  );

  const [loadingEmitir, setLoadingEmitir] = useState(false);

  // Cuadro de Cotizaciones del Mercado
  const cotizaciones = [
    {
      id: 1,
      razon: 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.',
      ruc: '20608945123',
      rnp: 'RNP-VIGENTE-78451',
      monto: 45200,
      plazo: '2 días (24h previas)',
      puntaje: 98.5,
      ganador: true
    },
    {
      id: 2,
      razon: 'PRODUCCIONES & MONTAJES DEL PACÍFICO E.I.R.L.',
      ruc: '20541289654',
      rnp: 'RNP-VIGENTE-65214',
      monto: 47800,
      plazo: '2 días',
      puntaje: 91.0,
      ganador: false
    },
    {
      id: 3,
      razon: 'SERVICIOS INTEGRALES DE EVENTOS LIMA SUR S.A.C.',
      ruc: '20489561234',
      rnp: 'RNP-VIGENTE-32145',
      monto: 48100,
      plazo: '3 días',
      puntaje: 86.5,
      ganador: false
    }
  ];

  const handleEmitirOrden = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingEmitir(true);

    const ordenData: OrdenServicioData = {
      numero_orden: numeroOrden,
      tipo: tipoOrden,
      fecha_emision: new Date().toISOString().substring(0, 10),
      proveedor_razon_social: proveedorSeleccionado,
      proveedor_ruc: '20608945123',
      proveedor_rnp: 'RNP-VIGENTE-78451',
      monto_total: Number(montoTotal),
      referencia_tdr: feria.requerimiento_tdr_poi?.codigo_tdr || 'TDR-LOG-FINFO-2026-001',
      certificacion_presupuestal: feria.certificacion_opp_data?.numero_certificacion || 'CERT-OPP-2026-001248',
      jefe_abastecimiento: 'Lic. Javier Miranda Castro (Jefe Abastecimiento DGA)',
      condicion_pago: 'A los 10 días calendario tras presentación de factura y conformidad técnica de la Unidad de Investigación'
    };

    setTimeout(() => {
      try {
        dbService.generarOrdenServicioFinfo(feria.id, ordenData);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingEmitir(false);
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividad 8 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 8
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Oficina de Abastecimiento • Fase: Selección • Recurso: Orden de Compra / Servicio
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            8. Cotizaciones en el Mercado y Emisión de Orden de Compra / Servicio
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro de cotizaciones de proveedores con RNP vigente, selección de la mejor propuesta técnico-económica y emisión de la Orden Oficial.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feria.orden_servicio_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('ORDEN_SERVICIO_FINFO', feria.orden_servicio_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ver Orden Oficial</span>
            </button>
          )}

          {ordenEmitida ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Orden Emitida y Notificada
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              Pendiente de Emisión
            </span>
          )}
        </div>
      </div>

      {/* Cuadro Comparativo de Cotizaciones */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-emerald-600" />
            Cuadro Comparativo de Cotizaciones (Registro Nacional de Proveedores - RNP):
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            TDR Ref: {feria.requerimiento_tdr_poi?.codigo_tdr || 'TDR-LOG-FINFO-2026-001'}
          </span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200 text-[10px] uppercase">
              <tr>
                <th className="p-2.5">Proveedor / Razón Social</th>
                <th className="p-2.5">RUC / RNP</th>
                <th className="p-2.5 text-right">Cotización (S/)</th>
                <th className="p-2.5 text-center">Plazo</th>
                <th className="p-2.5 text-center">Puntaje</th>
                <th className="p-2.5 text-center">Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {cotizaciones.map(c => (
                <tr key={c.id} className={c.ganador ? 'bg-emerald-50/50 font-semibold' : 'hover:bg-slate-50'}>
                  <td className="p-2.5">
                    <span className="font-bold text-slate-900 block">{c.razon}</span>
                  </td>
                  <td className="p-2.5 font-mono text-[11px] text-slate-600">
                    {c.ruc} <br />
                    <span className="text-[10px] text-emerald-700 font-bold">{c.rnp}</span>
                  </td>
                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                    S/ {c.monto.toLocaleString()}
                  </td>
                  <td className="p-2.5 text-center text-slate-500">{c.plazo}</td>
                  <td className="p-2.5 text-center font-bold text-undc-primary">{c.puntaje} / 100</td>
                  <td className="p-2.5 text-center">
                    {c.ganador ? (
                      <span className="inline-block px-2 py-0.5 bg-emerald-600 text-white font-bold text-[10px] rounded-full">
                        Adjudicado
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">No adjudicado</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Formulario de Emisión de Orden */}
      <form onSubmit={handleEmitirOrden} className="p-5 rounded-2xl border-2 border-emerald-200 bg-emerald-50/30 space-y-4">
        <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
          <span className="font-bold text-xs text-emerald-900 uppercase tracking-wide">
            Emisión Formal de la Orden de Servicio / Compra
          </span>
          <span className="text-[10px] font-mono text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-300">
            Oficina de Abastecimiento UNDC
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Número de Orden:
            </label>
            <input
              type="text"
              value={numeroOrden}
              onChange={e => setNumeroOrden(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tipo de Adquisición:
            </label>
            <select
              value={tipoOrden}
              onChange={e => setTipoOrden(e.target.value as any)}
              className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
            >
              <option value="SERVICIO">Orden de Servicio (OS)</option>
              <option value="BIEN">Orden de Compra (OC)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Monto Adjudicado (S/):
            </label>
            <input
              type="number"
              value={montoTotal}
              onChange={e => setMontoTotal(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono font-bold text-emerald-700 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Proveedor Ganador Adjudicado:
          </label>
          <input
            type="text"
            value={proveedorSeleccionado}
            onChange={e => setProveedorSeleccionado(e.target.value)}
            className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
            required
          />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={loadingEmitir}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 shadow-emerald-700/20"
          >
            {loadingEmitir ? (
              <span>Emitiendo Orden...</span>
            ) : (
              <>
                <Receipt className="w-4 h-4 text-undc-accent" />
                <span>8. Emitir Orden de Servicio / Compra Oficial</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

