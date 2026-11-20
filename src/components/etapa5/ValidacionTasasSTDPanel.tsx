import React, { useState } from 'react';
import {
  CreditCard,
  CheckCircle,
  FileText,
  UploadCloud,
  Send,
  Eye,
  Building,
  ShieldCheck,
  Mail,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ValidacionTasasSTDPanelProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const ValidacionTasasSTDPanel: React.FC<ValidacionTasasSTDPanelProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [numeroOperacion, setNumeroOperacion] = useState(
    sustentacion?.comprobante_pago?.numero_operacion || 'OP-2026-08492'
  );
  const [monto, setMonto] = useState<number>(sustentacion?.comprobante_pago?.monto || 450.0);
  const [fechaPago, setFechaPago] = useState(
    sustentacion?.comprobante_pago?.fecha_pago || new Date().toISOString().split('T')[0]
  );
  const [archivoVoucher, setArchivoVoucher] = useState(
    sustentacion?.comprobante_pago?.archivo_voucher || 'Voucher_BancoNacion_Tasas_CarlosMendoza.pdf'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [errorVoucher, setErrorVoucher] = useState('');

  const permisoTasas = validarPermisoYPrecondicion('E5_VALIDAR_TASAS_TUPA', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const yaValidado = Boolean(sustentacion?.pago_tasas_validado);

  const handleValidarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoTasas.permitido) {
      setErrorVoucher(permisoTasas.motivo || 'Operación no permitida.');
      return;
    }
    setErrorVoucher('');
    setMensajeExito('');
    setIsSubmitting(true);

    const checkRemoto = await dbService.validarUnicidadVoucherTupaRemoto(numeroOperacion, expediente.id);
    if (!checkRemoto.valido) {
      setIsSubmitting(false);
      setErrorVoucher(checkRemoto.error || 'El número de voucher TUPA ya fue usado en otro expediente.');
      return;
    }

    try {
      const resPago = dbService.registrarYValidarPagoTasasSTD(expediente.id, {
        numeroOperacion: numeroOperacion,
        monto: monto,
        fechaPago: fechaPago,
        archivoVoucher: archivoVoucher
      });
      setIsSubmitting(false);
      if (!resPago.ok) {
        setErrorVoucher(resPago.error || 'No se pudo validar el comprobante TUPA.');
        return;
      }
      setMensajeExito(
        '¡Comprobante de pago validado con éxito! Expediente elevado al Despacho Decanal para la emisión de la Resolución de Sustentación.'
      );
      onRefresh();
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorVoucher(err.message || 'No se pudo validar el comprobante TUPA.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <CreditCard className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 5.3
              </span>
              <span className="text-xs text-blue-200">
                Rol: Tesista / Mesa de Partes STD • TUPA UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Validación y Registro de Pago de Tasas de Sustentación
            </h3>
          </div>
        </div>

        {yaValidado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Tasas Verificadas (S/. 450.00)
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner TUPA UNDC */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 block">
              DERECHO UNIVERSITARIO REGISTRO TUPA:
            </span>
            <p className="font-bold text-slate-900 text-sm">
              TUPA N° 401 — Derecho de Sustentación y Expedición de Título Profesional
            </p>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Cta. Cte. Banco de la Nación N° 00-571-029488 • Universidad Nacional de Cañete
            </p>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl p-3 text-center sm:text-right shadow-2xs">
            <span className="text-[10px] text-slate-500 block uppercase">MONTO TUPA OFICIAL:</span>
            <span className="text-xl font-black text-emerald-700 font-mono">S/. 450.00</span>
          </div>
        </div>

        {/* Formulario de Registro y Validación */}
        <form onSubmit={handleValidarPago} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número de Operación Bancaria / Recibo Caja:
              </label>
              <input
                type="text"
                value={numeroOperacion}
                onChange={e => setNumeroOperacion(e.target.value)}
                disabled={yaValidado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl font-mono font-bold bg-white focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Monto Cancelado (S/.):
              </label>
              <input
                type="number"
                step="0.01"
                value={monto}
                onChange={e => setMonto(Number(e.target.value))}
                disabled={yaValidado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl font-mono font-bold text-emerald-700 bg-white focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fecha de Emisión del Comprobante:
              </label>
              <input
                type="date"
                value={fechaPago}
                onChange={e => setFechaPago(e.target.value)}
                disabled={yaValidado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100 font-medium"
                required
              />
            </div>
          </div>

          {/* Archivo del Comprobante Adjunto */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">{archivoVoucher}</span>
                <span className="text-[11px] text-slate-500">
                  Voucher de depósito validado en el Sistema de Trámite Documentario (STD)
                </span>
              </div>
            </div>

            {!yaValidado && (
              <label className="cursor-pointer px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all text-center">
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) setArchivoVoucher(f.name);
                  }}
                />
                Adjuntar Voucher
              </label>
            )}
          </div>

          {errorVoucher && (
            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorVoucher}</span>
            </div>
          )}

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaValidado && !permisoTasas.permitido && (
            <CandadoAccionAlert permiso={permisoTasas} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Verificación conforme a la Directiva de Recaudación de Grados y Títulos UNDC.
            </span>

            {!yaValidado ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoTasas.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Validando con Tesorería...'
                    : 'Validar Comprobante de Pago y Elevar a Decanato'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 5.4: Resolución Decanal de Sustentación</span>
                <span className="text-undc-accent">→</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

