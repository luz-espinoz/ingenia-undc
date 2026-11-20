import React, { useState } from 'react';
import {
  CheckCircle,
  FileCheck,
  Building,
  Eye,
  ShieldCheck,
  Send,
  AlertCircle,
  Clock
} from 'lucide-react';
import { FeriaFinfoLogistica, Usuario, ConformidadLogisticaData } from '../../types';
import { dbService } from '../../services/db';

interface ConformidadRecepcionUIPanelProps {
  feria: FeriaFinfoLogistica;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onUpdate: () => void;
}

export const ConformidadRecepcionUIPanel: React.FC<ConformidadRecepcionUIPanelProps> = ({
  feria,
  currentUser,
  onOpenDocumentModal,
  onUpdate
}) => {
  const isUI = currentUser.rol === 'Unidad de Investigación';

  const ordenExiste = feria.orden_compra_servicio?.estado === 'EMITIDA' ||
    feria.orden_compra_servicio?.estado === 'EN_ATENCION' ||
    feria.orden_compra_servicio?.estado === 'ATENDIDA';

  const conformidadEmitida = feria.conformidad_unidad?.emitida;

  const [numeroInforme, setNumeroInforme] = useState(
    feria.conformidad_ui_data?.numero_informe || 'INF-CONF-015-2026-UI/UNDC'
  );

  const [checkStands, setCheckStands] = useState(true);
  const [checkPantalla, setCheckPantalla] = useState(true);
  const [checkCredenciales, setCheckCredenciales] = useState(true);
  const [checkRefrigerios, setCheckRefrigerios] = useState(true);
  const [checkPremios, setCheckPremios] = useState(true);

  const [conclusiones, setConclusiones] = useState(
    feria.conformidad_ui_data?.conclusiones ||
      'La empresa proveedora cumplió a cabalidad con las especificaciones técnicas estipuladas en los Términos de Referencia. Se otorga la CONFORMIDAD TÉCNICA DE PRESTACIÓN y se autoriza el trámite de pago en el SIAF.'
  );

  const [loading, setLoading] = useState(false);

  const handleEmitirConformidad = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const confData: ConformidadLogisticaData = {
      numero_informe: numeroInforme,
      fecha_emision: new Date().toISOString().substring(0, 10),
      orden_servicio_numero: feria.orden_compra_servicio?.numero_orden || 'OCS-2026-001842',
      proveedor: feria.orden_compra_servicio?.proveedor || 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.',
      monto: feria.orden_compra_servicio?.monto || 45200,
      detalles_verificados: [
        'Instalación oportuna de los 30 stands modulares 24 horas antes del inicio del evento.',
        'Operatividad al 100% de la pantalla LED y audio durante las ponencias magistrales.',
        'Entrega conforme de las 400 credenciales institucionales y el material publicitario.',
        'Servicio de refrigerio atendido en los horarios programados sin observaciones.',
        'Entrega de los 12 trofeos y medallas en la ceremonia solemne de clausura.'
      ],
      conclusiones,
      directora_unidad: 'Dra. Elizabeth Ramos Huamán'
    };

    setTimeout(() => {
      try {
        dbService.emitirConformidadTecnicaFinfo(feria.id, confData);
        onUpdate();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Cabecera Actividad 9 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 9
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Unidad de Investigación • Fase: Recepción • Recurso: Informe de Conformidad
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            9. Verificación de Cumplimiento y Emisión de Informe de Conformidad
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspección física y técnica de la recepción de los bienes y servicios de la feria FINFO para habilitar la liquidación en el SIAF.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {conformidadEmitida && feria.conformidad_ui_data && (
            <button
              type="button"
              onClick={() => onOpenDocumentModal('CONFORMIDAD_LOGISTICA', feria.conformidad_ui_data)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ver Informe de Conformidad</span>
            </button>
          )}

          {conformidadEmitida ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
              <CheckCircle className="w-3.5 h-3.5" />
              Conformidad Plena Emitida
            </span>
          ) : ordenExiste ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-undc-primary text-xs font-bold rounded-full border border-blue-200">
              <Clock className="w-3.5 h-3.5" />
              Listo para Verificación
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
              Esperando Orden de Compra/Servicio
            </span>
          )}
        </div>
      </div>

      {/* Checklist de Verificación de Prestación */}
      <form onSubmit={handleEmitirConformidad} className="space-y-4">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <span className="text-xs font-bold text-slate-800 block">
            Lista de Verificación de Recepción Conforme in-situ:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={checkStands}
                onChange={e => setCheckStands(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-600"
              />
              <span>Instalación oportuna de los 30 stands modulares octanorm</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={checkPantalla}
                onChange={e => setCheckPantalla(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-600"
              />
              <span>Pantalla LED P2.9 y sistema de audio line-array operativo</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={checkCredenciales}
                onChange={e => setCheckCredenciales(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-600"
              />
              <span>400 credenciales QR, gigantografías y tótem entregados</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={checkRefrigerios}
                onChange={e => setCheckRefrigerios(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-600"
              />
              <span>Coffee break para 50 evaluadores servido según cronograma</span>
            </label>

            <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 sm:col-span-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkPremios}
                onChange={e => setCheckPremios(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-600"
              />
              <span>12 trofeos de cristal grabado láser y medallas doradas recibidas conforme</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Número de Informe de Conformidad:
            </label>
            <input
              type="text"
              value={numeroInforme}
              onChange={e => setNumeroInforme(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Conclusiones del Informe Técnico:
            </label>
            <input
              type="text"
              value={conclusiones}
              onChange={e => setConclusiones(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white"
              required
            />
          </div>
        </div>

        {/* Botón de Emitir Conformidad */}
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={loading || !ordenExiste || !(checkStands && checkPantalla && checkCredenciales && checkRefrigerios && checkPremios)}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-1.5 ${
              ordenExiste && (checkStands && checkPantalla && checkCredenciales && checkRefrigerios && checkPremios)
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-700/20'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <span>Emitiendo Conformidad...</span>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-undc-accent" />
                <span>9. Verificar Cumplimiento y Emitir Informe de Conformidad</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

