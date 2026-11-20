import React, { useState } from 'react';
import {
  FileCheck,
  Send,
  CheckCircle,
  Building,
  Truck,
  Eye,
  Plus,
  Trash2,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, TdrFinfoData, TdrItemDetalle } from '../../types';
import { dbService } from '../../services/db';

interface TdrRequerimientoFormProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const TdrRequerimientoForm: React.FC<TdrRequerimientoFormProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isDGA = currentUser.rol === 'DGA' || currentUser.rol === 'Decanato' || currentUser.rol === 'OPP / DGA / Logística';
  const isUI = currentUser.rol === 'Unidad de Investigación';

  const [codigoTdr, setCodigoTdr] = useState(
    feria.tdr_detalle_data?.codigo_tdr || feria.requerimiento_tdr_poi?.codigo_tdr || 'TDR-LOG-FINFO-2026-001'
  );
  const [objeto, setObjeto] = useState(
    feria.tdr_detalle_data?.objeto_contratacion ||
      'Contratación del Servicio Integral de Soporte Logístico, Equipamiento y Ambientación para la VII Feria FINFO 2026'
  );
  const [metaPoi, setMetaPoi] = useState(
    feria.tdr_detalle_data?.meta_poi || feria.requerimiento_tdr_poi?.meta_poi || 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa'
  );

  const [items, setItems] = useState<TdrItemDetalle[]>(
    feria.tdr_detalle_data?.items || [
      { id: '1', item: 'Alquiler de 30 Stands Modulares Octanorm', unidad_medida: 'UNIDAD', cantidad: 30, especificaciones: '3x2m con counter, panel posterior, luminaria LED blanca y toma corriente', precio_unitario_estimado: 560 },
      { id: '2', item: 'Sistema Audiovisual y Pantalla LED P2.9', unidad_medida: 'SERVICIO', cantidad: 1, especificaciones: 'Pantalla LED 4x2.5m, audio line-array, 4 micrófonos inalámbricos y consola digital', precio_unitario_estimado: 12500 },
      { id: '3', item: 'Material Publicitario y 400 Credenciales QR', unidad_medida: 'LOTE', cantidad: 1, especificaciones: 'Tótem de ingreso 4x2m, 2 banderolas tipo gota y 400 credenciales con cordón', precio_unitario_estimado: 4100 },
      { id: '4', item: 'Coffee Break para 50 Evaluadores', unidad_medida: 'RACIONES', cantidad: 100, especificaciones: 'Bocaditos salados, dulces de Cañete, café pasado y bebidas frías en 2 turnos diarios', precio_unitario_estimado: 35 },
      { id: '5', item: 'Premios, Trofeos y Medallas de Honor', unidad_medida: 'JUEGOS', cantidad: 12, especificaciones: 'Trofeos de cristal óptico grabado láser y medallas doradas institucionales', precio_unitario_estimado: 700 }
    ]
  );

  const [loadingFormular, setLoadingFormular] = useState(false);
  const [loadingAprobarDGA, setLoadingAprobarDGA] = useState(false);

  const tdrElaborado = feria.requerimiento_tdr_poi?.estado === 'ELABORADO' ||
    feria.requerimiento_tdr_poi?.estado === 'VALIDADO_DGA';

  const tdrAprobadoDGA = feria.requerimiento_tdr_poi?.estado === 'VALIDADO_DGA';

  const handleFormularTdr = (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingFormular(true);

    const tdrData: TdrFinfoData = {
      codigo_tdr: codigoTdr,
      fecha_elaboracion: new Date().toISOString().substring(0, 10),
      area_usuaria: 'Unidad de Investigación — FIA/UNDC',
      meta_poi: metaPoi,
      objeto_contratacion: objeto,
      plazo_ejecucion_dias: 2,
      items,
      lugar_entrega: 'Campus Universitario San Luis, San Vicente de Cañete',
      forma_pago: 'Pago único en soles tras emisión de Conformidad Técnica de la Unidad de Investigación',
      responsable_requerimiento: 'Dra. Elizabeth Ramos Huamán (Directora UI)'
    };

    setTimeout(() => {
      try {
        dbService.elaborarTdrFinfo(feria.id, tdrData);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingFormular(false);
      }
    }, 600);
  };

  const handleAprobarDGA = () => {
    setLoadingAprobarDGA(true);
    setTimeout(() => {
      try {
        dbService.remitirTdrFinfoADGA(feria.id);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingAprobarDGA(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividades 6 y 7 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividades 6 y 7
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Roles: Unidad de Investigación y Decanato/DGA • Fases: Solicitud y Tramitación
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-undc-primary" />
            6. Formulación de Requerimiento Logístico (TDR/POI) y 7. Aprobación DGA
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro de Términos de Referencia (TDR) / Especificaciones Técnicas (EETT) articulados al Cuadro de Necesidades / POI y trámite hacia Abastecimiento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feria.tdr_detalle_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('TDR_LOGISTICO', feria.tdr_detalle_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-undc-primary" />
              <span>Ver Formato TDR</span>
            </button>
          )}

          {tdrAprobadoDGA ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Validado por Decanato / DGA
            </span>
          ) : tdrElaborado ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-undc-primary text-xs font-bold rounded-full border border-blue-200">
              <Clock className="w-3.5 h-3.5" />
              TDR Elaborado en UI
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
              <Clock className="w-3.5 h-3.5" />
              Pendiente de Formulación
            </span>
          )}
        </div>
      </div>

      {/* Formulario Actividad 6: TDR / EETT */}
      <form onSubmit={handleFormularTdr} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Código de Requerimiento TDR:
            </label>
            <input
              type="text"
              value={codigoTdr}
              onChange={e => setCodigoTdr(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Cuadro de Necesidades / Meta POI:
            </label>
            <input
              type="text"
              value={metaPoi}
              onChange={e => setMetaPoi(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Objeto de la Contratación Logística:
          </label>
          <input
            type="text"
            value={objeto}
            onChange={e => setObjeto(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
            required
          />
        </div>

        {/* Lista de Ítems del TDR */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-800">
            Ítems de Bienes y Servicios Solicitados (TDR / EETT):
          </label>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200 text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Ítem Requerido</th>
                  <th className="p-2.5 text-center">Cant.</th>
                  <th className="p-2.5 text-center">Unidad</th>
                  <th className="p-2.5">Especificación Técnica Mínima</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {items.map((it, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2.5 font-bold text-slate-900">{it.item}</td>
                    <td className="p-2.5 text-center font-mono font-bold">{it.cantidad}</td>
                    <td className="p-2.5 text-center text-slate-500 text-[11px]">{it.unidad_medida}</td>
                    <td className="p-2.5 text-slate-600 text-[11px]">{it.especificaciones}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Botón de Formular Requerimiento */}
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={loadingFormular}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
          >
            {loadingFormular ? (
              <span>Registrando TDR...</span>
            ) : (
              <>
                <FileCheck className="w-3.5 h-3.5 text-undc-accent" />
                <span>6. Formular Requerimiento Logístico (TDR / POI)</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Actividad 7: Tramitar Aprobación Logística hacia Abastecimiento vía STD */}
      <div className="p-4 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-undc-primary block">
            Actividad 7 — Decanato / DGA (Trámite Logístico)
          </span>
          <h4 className="text-xs font-bold text-slate-900 mt-0.5">
            Tramitar y Aprobar Requerimiento Logístico hacia Abastecimiento vía STD
          </h4>
          <p className="text-[11px] text-slate-500">
            Valida la pertinencia del gasto y deriva el expediente a la Oficina de Abastecimiento para cotización y orden.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAprobarDGA}
          disabled={loadingAprobarDGA || tdrAprobadoDGA}
          className={`px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 ${
            tdrAprobadoDGA
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-not-allowed'
              : 'bg-undc-primary hover:bg-undc-primaryDark text-white shadow-blue-900/20'
          }`}
        >
          {loadingAprobarDGA ? (
            <span>Tramitando...</span>
          ) : tdrAprobadoDGA ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Aprobado hacia Abastecimiento (STD)</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5 text-undc-accent" />
              <span>7. Tramitar y Aprobar hacia Abastecimiento vía STD</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

