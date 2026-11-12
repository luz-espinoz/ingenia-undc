import React from 'react';
import {
  ShieldCheck,
  CheckCircle,
  Clock,
  FileText,
  Eye,
  ExternalLink,
  Award,
  Globe,
  Building
} from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';

interface TrazabilidadEtapa7TableProps {
  expediente: ExpedienteTitulacion;
  onOpenDocumentModal: (tipo: any, data: any) => void;
}

export const TrazabilidadEtapa7Table: React.FC<TrazabilidadEtapa7TableProps> = ({
  expediente,
  onOpenDocumentModal
}) => {
  const step1Completo = !!expediente.solicitud_repositorio_data ||
    expediente.subactividad_etapa7 === 'DERIVADO_BIBLIOTECA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_REPOSITORIO_EMITIDA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';

  const step2Completo = !!expediente.constancia_repositorio_data;
  const step3Completo = !!expediente.constancia_entrega_final_data || expediente.estado_expediente === 'CONCLUIDO';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-undc-primary" />
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Tabla de Trazabilidad Regulatoria — Etapa 7: Repositorio y Cierre
            </h4>
            <p className="text-[10px] text-slate-500">
              Control secuencial conforme al Reglamento General de Grados y Títulos UNDC y Directiva RENATI - SUNEDU
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold bg-white px-2.5 py-1 rounded-full border border-slate-300 text-slate-700">
          STD: {expediente.codigo_std}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
            <tr>
              <th className="py-3 px-4">Actividad Regulatoria</th>
              <th className="py-3 px-4">Responsable</th>
              <th className="py-3 px-4">Recurso / Documento</th>
              <th className="py-3 px-4 text-center">Estado</th>
              <th className="py-3 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {/* Actividad 7.1 */}
            <tr className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3.5 px-4">
                <div className="font-bold text-slate-900">7.1. Solicitar Inclusión en Repositorio</div>
                <div className="text-[10px] text-slate-500">
                  Entrega de tesis final con Hoja de Conformidad, ORCID y autorización
                </div>
              </td>
              <td className="py-3.5 px-4 font-medium">
                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-undc-primary font-bold text-[11px]">
                  Tesista
                </span>
              </td>
              <td className="py-3.5 px-4">
                <span className="text-slate-600 font-mono text-[11px] block">
                  {expediente.solicitud_repositorio_data?.canal || 'Correo Electrónico / STD'}
                </span>
                <span className="text-[10px] text-slate-400">PDF/A + Metadatos RENATI</span>
              </td>
              <td className="py-3.5 px-4 text-center">
                {step1Completo ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle className="w-3 h-3" />
                    Enviado
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    <Clock className="w-3 h-3" />
                    Pendiente
                  </span>
                )}
              </td>
              <td className="py-3.5 px-4 text-right">
                {expediente.hoja_conformidad_data?.firmada && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('HOJA_CONFORMIDAD', {
                      expediente_id: expediente.id,
                      codigo_std: expediente.codigo_std,
                      tesista_nombre: expediente.tesista_nombre,
                      titulo_tesis: expediente.titulo,
                      fecha_sustentacion: expediente.acta_sustentacion_data?.fecha_sustentacion || '04/11/2026',
                      presidente_nombre: expediente.acta_sustentacion_data?.presidente_nombre || 'Dr. Roberto Flores',
                      secretario_nombre: expediente.acta_sustentacion_data?.secretario_nombre || 'Mg. Ana Solano',
                      vocal_nombre: expediente.acta_sustentacion_data?.vocal_nombre || 'Dr. Jorge Carrión',
                      comentarios: expediente.hoja_conformidad_data?.comentarios || 'Conforme.'
                    })}
                    className="text-undc-primary hover:underline font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Ver Hoja Conf.
                  </button>
                )}
              </td>
            </tr>

            {/* Actividad 7.2 */}
            <tr className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3.5 px-4">
                <div className="font-bold text-slate-900">7.2. Derivación y Constancia de Repositorio</div>
                <div className="text-[10px] text-slate-500">
                  Catalogación ALICIA/RENATI, asignación Handle URI / DOI institucional
                </div>
              </td>
              <td className="py-3.5 px-4 font-medium">
                <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                  Unidad ➔ Biblioteca
                </span>
              </td>
              <td className="py-3.5 px-4">
                <span className="text-slate-800 font-bold font-mono text-[11px] block">
                  {expediente.constancia_repositorio_data?.numero_constancia || 'CR-2026-00451'}
                </span>
                <span className="text-[10px] text-slate-400">Handle: undc/1052</span>
              </td>
              <td className="py-3.5 px-4 text-center">
                {step2Completo ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle className="w-3 h-3" />
                    Emitida
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    <Clock className="w-3 h-3" />
                    En trámite
                  </span>
                )}
              </td>
              <td className="py-3.5 px-4 text-right">
                {step2Completo && expediente.constancia_repositorio_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('CONSTANCIA_REPOSITORIO', expediente.constancia_repositorio_data)}
                    className="text-undc-primary hover:underline font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Ver CR
                  </button>
                )}
              </td>
            </tr>

            {/* Actividad 7.3 */}
            <tr className="hover:bg-slate-50/80 transition-colors">
              <td className="py-3.5 px-4">
                <div className="font-bold text-slate-900">7.3. Constancia de Entrega y Cierre Definitivo</div>
                <div className="text-[10px] text-slate-500">
                  Cierre al 100% en STD, pase a Decanato para expedición de Diploma
                </div>
              </td>
              <td className="py-3.5 px-4 font-medium">
                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                  Unidad de Inv.
                </span>
              </td>
              <td className="py-3.5 px-4">
                <span className="text-slate-800 font-bold font-mono text-[11px] block">
                  {expediente.constancia_entrega_final_data?.numero_constancia || 'CEIF-2026-01289'}
                </span>
                <span className="text-[10px] text-emerald-700 font-bold">100% Culminado</span>
              </td>
              <td className="py-3.5 px-4 text-center">
                {step3Completo ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                    <CheckCircle className="w-3 h-3" />
                    Concluido
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    <Clock className="w-3 h-3" />
                    Pendiente
                  </span>
                )}
              </td>
              <td className="py-3.5 px-4 text-right">
                {step3Completo && expediente.constancia_entrega_final_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('CONSTANCIA_ENTREGA_FINAL', expediente.constancia_entrega_final_data)}
                    className="text-undc-primary hover:underline font-bold text-[11px] inline-flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Ver CEIF
                  </button>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

