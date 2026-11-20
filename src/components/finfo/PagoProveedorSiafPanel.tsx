import React, { useState } from 'react';
import {
  CreditCard,
  CheckCircle,
  Building,
  DollarSign,
  Eye,
  ShieldCheck,
  Send,
  Sparkles,
  FileText,
  Clock,
  ArrowRight
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, SiafExpedienteData } from '../../types';
import { dbService } from '../../services/db';

interface PagoProveedorSiafPanelProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const PagoProveedorSiafPanel: React.FC<PagoProveedorSiafPanelProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isTesoreria = currentUser.rol === 'Contabilidad / Tesorería' ||
    currentUser.rol === 'OPP / DGA / Logística' ||
    currentUser.rol === 'DGA';

  const conformidadEmitida = feria.conformidad_unidad?.emitida;
  const pagoCulminado = feria.estado_pago_siaf === 'PAGADO';

  const [loading, setLoading] = useState(false);

  // Procesar Pago al Proveedor en SIAF
  const handleProcesarPagoSiaf = () => {
    setLoading(true);

    const updatedSiaf: SiafExpedienteData = {
      numero_expediente_siaf: 'SIAF N° 00004589-2026',
      ano: 2026,
      unidad_ejecutora: '001 UNIVERSIDAD NACIONAL DE CAÑETE (PLIEGO 542)',
      fase_actual: 'PAGADO',
      fase_compromiso: {
        fecha: '2026-11-03',
        monto: feria.orden_compra_servicio?.monto || 45200,
        documento: `Orden de Servicio N° ${feria.orden_compra_servicio?.numero_orden || 'OCS-2026-001842'}`,
        estado: 'APROBADO'
      },
      fase_devengado: {
        fecha: '2026-11-06',
        monto: feria.orden_compra_servicio?.monto || 45200,
        documento: 'Factura Electrónica E001-0004589 + Informe Conformidad N° 015-2026-UI',
        estado: 'APROBADO'
      },
      fase_girado: {
        fecha: '2026-11-08',
        monto: feria.orden_compra_servicio?.monto || 45200,
        comprobante_pago: 'Comprobante de Pago SIAF N° 00002148',
        banco: 'Banco de la Nación - Cuenta Única del Tesoro (CUT)',
        estado: 'APROBADO'
      },
      fase_pagado: {
        fecha: new Date().toISOString().substring(0, 10),
        monto: feria.orden_compra_servicio?.monto || 45200,
        constancia_transferencia: 'Constancia CCI Operación N° 78945120',
        estado: 'APROBADO'
      }
    };

    setTimeout(() => {
      try {
        dbService.procesarFaseSiafFinfo(feria.id, 'PAGADO', updatedSiaf);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoading(false);
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividad 10 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 10
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Contabilidad / Tesorería • Fase: Liquidación • Recurso: Comprobante de Pago / SIAF
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            10. Procesar Pago al Proveedor (Comprobante de Pago y Cierre SIAF 100%)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Liquidación financiera de las fases presupuestales en el SIAF-SP del Estado, abono CCI en el Banco de la Nación y culminación del flujo logístico.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feria.siaf_expediente_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('EXPEDIENTE_SIAF', feria.siaf_expediente_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ver Ficha SIAF</span>
            </button>
          )}

          {pagoCulminado ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-600 text-white text-xs font-black rounded-full shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-undc-accent" />
              FLUJO LOGÍSTICO CERRADO (100%)
            </span>
          ) : conformidadEmitida ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-900 text-xs font-bold rounded-full border border-amber-300">
              <Clock className="w-3.5 h-3.5" />
              Conformidad Recibida (Fase Devengado)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
              Esperando Conformidad UI
            </span>
          )}
        </div>
      </div>

      {/* Expediente de Sustento del Pago */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">1. Orden de Servicio</span>
          <p className="font-mono font-bold text-slate-900 text-xs">
            {feria.orden_compra_servicio?.numero_orden || 'OCS-2026-001842'}
          </p>
          <p className="text-[11px] text-slate-600 truncate">{feria.orden_compra_servicio?.proveedor}</p>
          <span className="text-emerald-700 font-bold font-mono text-[11px]">
            S/ {feria.orden_compra_servicio?.monto?.toLocaleString() || '45,200.00'}
          </span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">2. Conformidad Técnica</span>
          <p className="font-mono font-bold text-slate-900 text-xs">
            {feria.conformidad_ui_data?.numero_informe || 'INF-CONF-015-2026-UI/UNDC'}
          </p>
          <p className="text-[11px] text-slate-600">Recepción conforme suscrita</p>
          <span className="text-emerald-700 font-bold text-[11px]">Directora UI Visado</span>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] text-slate-500 font-bold uppercase block">3. Factura Electrónica</span>
          <p className="font-mono font-bold text-slate-900 text-xs">E001-0004589</p>
          <p className="text-[11px] text-slate-600">Validada en SUNAT</p>
          <span className="text-emerald-700 font-bold text-[11px]">Retenciones de Ley OK</span>
        </div>
      </div>

      {/* Flujo de Fases SIAF-SP */}
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
        <span className="text-xs font-bold text-slate-800 block">
          Control de Fases Presupuestales en el Sistema SIAF-SP (MEF):
        </span>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="p-3 rounded-xl border bg-white shadow-sm border-emerald-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Fase 1</span>
            <span className="font-bold text-emerald-800 text-xs block mt-0.5">COMPROMISO</span>
            <span className="font-mono text-[11px] text-slate-700 block">S/ 45,200.00</span>
            <span className="text-[9px] text-emerald-700 font-bold">Aprobado</span>
          </div>

          <div className="p-3 rounded-xl border bg-white shadow-sm border-emerald-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Fase 2</span>
            <span className="font-bold text-emerald-800 text-xs block mt-0.5">DEVENGADO</span>
            <span className="font-mono text-[11px] text-slate-700 block">S/ 45,200.00</span>
            <span className="text-[9px] text-emerald-700 font-bold">Aprobado</span>
          </div>

          <div className={`p-3 rounded-xl border shadow-sm ${
            pagoCulminado ? 'bg-white border-emerald-200' : 'bg-slate-100 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Fase 3</span>
            <span className="font-bold text-slate-800 text-xs block mt-0.5">GIRADO</span>
            <span className="font-mono text-[11px] text-slate-700 block">S/ 45,200.00</span>
            <span className="text-[9px] font-bold text-slate-500">{pagoCulminado ? 'Transferido' : 'Pendiente'}</span>
          </div>

          <div className={`p-3 rounded-xl border shadow-sm ${
            pagoCulminado ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-100 border-slate-200'
          }`}>
            <span className={`text-[10px] font-bold uppercase block ${pagoCulminado ? 'text-emerald-100' : 'text-slate-500'}`}>Fase 4</span>
            <span className="font-bold text-xs block mt-0.5">PAGADO</span>
            <span className={`font-mono text-[11px] block ${pagoCulminado ? 'text-white' : 'text-slate-700'}`}>S/ 45,200.00</span>
            <span className={`text-[9px] font-bold ${pagoCulminado ? 'text-amber-300' : 'text-slate-500'}`}>
              {pagoCulminado ? 'Cerrado 100%' : 'Pendiente'}
            </span>
          </div>
        </div>
      </div>

      {/* Botón de Cierre SIAF */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="text-xs text-slate-500">
          Operación autorizada por Dirección General de Administración — Tesorería UNDC
        </div>

        <button
          type="button"
          onClick={handleProcesarPagoSiaf}
          disabled={loading || !conformidadEmitida || pagoCulminado}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 ${
            pagoCulminado
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              : conformidadEmitida
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-700/20'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {loading ? (
            <span>Registrando Liquidación en SIAF...</span>
          ) : pagoCulminado ? (
            <>
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>Flujo Logístico y Pago SIAF Culminado al 100%</span>
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4 text-undc-accent" />
              <span>10. Procesar Pago al Proveedor (Registro SIAF / Comprobante)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

