import React from 'react';
import {
  FileText,
  CheckCircle,
  Clock,
  Lock,
  Layers,
  ShieldCheck,
  Building
} from 'lucide-react';
import { InformeParcial, ExpedienteTitulacion } from '../../types';

interface TrazabilidadEtapa4TableProps {
  expediente: ExpedienteTitulacion;
  informes: InformeParcial[];
}

export const TrazabilidadEtapa4Table: React.FC<TrazabilidadEtapa4TableProps> = ({
  expediente,
  informes
}) => {
  const inf1 = informes.find(i => i.numero_informe === 1);
  const inf2 = informes.find(i => i.numero_informe === 2);
  const inf3 = informes.find(i => i.numero_informe === 3);

  const inf1Aprobado = inf1?.conformidad_asesor === 'APROBADO';
  const inf2Aprobado = inf2?.conformidad_asesor === 'APROBADO';
  const inf3Aprobado = inf3?.conformidad_asesor === 'APROBADO';

  const actividades = [
    {
      numero: '4.1.1',
      tipo: 'Gestión',
      fase: 'Ejecución',
      actividad: 'Registro y subida del Informe Parcial 1 (90 días)',
      responsable: 'Tesista',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf1?.archivo_url
        ? inf1Aprobado
          ? 'Completado'
          : 'En revisión'
        : 'Pendiente',
      detalle: inf1?.archivo_url
        ? `Archivo: ${inf1.nombre_archivo || 'Inf_1_90d.pdf'} (${inf1.avance_porcentaje}%)`
        : 'Plazo: Mes 3'
    },
    {
      numero: '4.1.2',
      tipo: 'Gestión',
      fase: 'Control',
      actividad: 'Revisión y emisión de conformidad a Informe Parcial 1',
      responsable: 'Asesor',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf1Aprobado ? 'Completado' : inf1?.archivo_url ? 'En evaluación' : 'Bloqueado',
      detalle: inf1Aprobado
        ? `V°B° otorgado el ${inf1?.fecha_aprobacion ? new Date(inf1.fecha_aprobacion).toLocaleDateString('es-PE') : 'reciente'}`
        : 'Requiere entrega de tesista'
    },
    {
      numero: '4.2.1',
      tipo: 'Gestión',
      fase: 'Ejecución',
      actividad: 'Registro y subida del Informe Parcial 2 (180 días)',
      responsable: 'Tesista',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf2?.archivo_url
        ? inf2Aprobado
          ? 'Completado'
          : 'En revisión'
        : inf1Aprobado
        ? 'Habilitado'
        : 'Bloqueado (Req. Inf 1)',
      detalle: inf2?.archivo_url
        ? `Archivo: ${inf2.nombre_archivo || 'Inf_2_180d.pdf'} (${inf2.avance_porcentaje}%)`
        : 'Plazo: Mes 6'
    },
    {
      numero: '4.2.2',
      tipo: 'Gestión',
      fase: 'Control',
      actividad: 'Revisión y emisión de conformidad a Informe Parcial 2',
      responsable: 'Asesor',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf2Aprobado ? 'Completado' : inf2?.archivo_url ? 'En evaluación' : 'Bloqueado',
      detalle: inf2Aprobado
        ? `V°B° otorgado el ${inf2?.fecha_aprobacion ? new Date(inf2.fecha_aprobacion).toLocaleDateString('es-PE') : 'reciente'}`
        : 'Requiere entrega de tesista'
    },
    {
      numero: '4.3.1',
      tipo: 'Gestión',
      fase: 'Ejecución',
      actividad: 'Registro y subida del Informe Parcial 3 (270 días)',
      responsable: 'Tesista',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf3?.archivo_url
        ? inf3Aprobado
          ? 'Completado'
          : 'En revisión'
        : inf2Aprobado
        ? 'Habilitado'
        : 'Bloqueado (Req. Inf 2)',
      detalle: inf3?.archivo_url
        ? `Archivo: ${inf3.nombre_archivo || 'Inf_3_270d.pdf'} (${inf3.avance_porcentaje}%)`
        : 'Plazo: Mes 9'
    },
    {
      numero: '4.3.2',
      tipo: 'Gestión',
      fase: 'Control',
      actividad: 'Revisión y emisión de conformidad a Informe Parcial 3',
      responsable: 'Asesor',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf3Aprobado ? 'Completado' : inf3?.archivo_url ? 'En evaluación' : 'Bloqueado',
      detalle: inf3Aprobado
        ? `V°B° otorgado el ${inf3?.fecha_aprobacion ? new Date(inf3.fecha_aprobacion).toLocaleDateString('es-PE') : 'reciente'}`
        : 'Requiere entrega de tesista'
    },
    {
      numero: '4.4.1',
      tipo: 'Gestión',
      fase: 'Habilitación',
      actividad: 'Regla automática: Habilitar carga del Informe Final de Tesis',
      responsable: 'Asesor / Sistema',
      recurso: 'Plataforma INGENIA UNDC',
      estado: inf3Aprobado ? 'Completado (100%)' : 'Bloqueado (Req. 3 informes)',
      detalle: inf3Aprobado
        ? 'Etapa 4 completada al 100% • Desbloqueo de Etapa 5'
        : 'Pendiente de aprobación del 3.er informe'
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-undc-accent" />
          <h3 className="text-sm font-bold tracking-wide">
            Trazabilidad de Actividades de la Etapa 4 (Ejecución y Control)
          </h3>
        </div>
        <span className="text-[11px] font-mono font-bold bg-white/10 px-2.5 py-1 rounded-lg border border-white/20 text-blue-200">
          Expediente: {expediente.codigo_std}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <th className="py-3 px-4 font-bold">Act.</th>
              <th className="py-3 px-3 font-bold">Tipo</th>
              <th className="py-3 px-3 font-bold">Fase</th>
              <th className="py-3 px-4 font-bold">Actividad Reglamentaria</th>
              <th className="py-3 px-3 font-bold">Responsable</th>
              <th className="py-3 px-3 font-bold">Recurso / Regla</th>
              <th className="py-3 px-4 font-bold">Estado</th>
              <th className="py-3 px-4 font-bold">Trazabilidad / Registro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {actividades.map((act, idx) => {
              const isDone = act.estado.startsWith('Completado');
              const isLocked = act.estado.startsWith('Bloqueado');
              const isInProgress = act.estado.includes('revisión') || act.estado.includes('evaluación');

              return (
                <tr
                  key={idx}
                  className={`hover:bg-slate-50 transition-colors ${
                    isDone ? 'bg-emerald-50/20' : isLocked ? 'bg-slate-50/50 opacity-70' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{act.numero}</td>
                  <td className="py-3 px-3 text-slate-600 font-medium">{act.tipo}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        act.fase === 'Ejecución'
                          ? 'bg-blue-100 text-undc-primary'
                          : act.fase === 'Control'
                          ? 'bg-purple-100 text-purple-900'
                          : 'bg-undc-accent/20 text-slate-950'
                      }`}
                    >
                      {act.fase}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{act.actividad}</td>
                  <td className="py-3 px-3 font-medium text-slate-700">{act.responsable}</td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{act.recurso}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                        isDone
                          ? 'bg-emerald-100 text-emerald-800'
                          : isInProgress
                          ? 'bg-amber-100 text-amber-800'
                          : isLocked
                          ? 'bg-slate-200 text-slate-600'
                          : 'bg-blue-100 text-undc-primary'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                      ) : isLocked ? (
                        <Lock className="w-3 h-3 text-slate-500" />
                      ) : (
                        <Clock className="w-3 h-3 text-amber-600" />
                      )}
                      {act.estado}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-600">{act.detalle}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

