import React from 'react';
import {
  FileText,
  Eye,
  CheckCircle2,
  Clock,
  CircleDot,
  Building2,
  DollarSign,
  Truck,
  Award,
  Layers,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { FeriaFinfoLogistica } from '../../types';

interface TrazabilidadFinfoTableProps {
  feria: FeriaFinfoLogistica;
  onViewDocument: (tipo: string, data: any, titulo: string) => void;
  onNavigateToSubseccion?: (subseccion: '2.1' | '2.2', actividadNum?: number) => void;
}

interface ActividadTrazabilidad {
  numero: number;
  subproceso: '2.1' | '2.2';
  subprocesoTitulo: string;
  tipo: 'Gestión' | 'Técnica' | 'Financiera' | 'Logística';
  fase: 'Planificación' | 'Tramitación' | 'Evaluación' | 'Aprobación' | 'Ejecución' | 'Solicitud' | 'Selección' | 'Recepción' | 'Liquidación';
  actividad: string;
  descripcion: string;
  responsable: string;
  recursoRegla: string;
  estado: 'COMPLETADO' | 'EN_PROCESO' | 'PENDIENTE';
  documentoTipo?: string;
  documentoTitulo?: string;
  documentoDataKey?: string;
}

export const TrazabilidadFinfoTable: React.FC<TrazabilidadFinfoTableProps> = ({
  feria,
  onViewDocument,
  onNavigateToSubseccion
}) => {
  const elevacionRealizada = feria.plan_trabajo_estado === 'EN_REVISION' || feria.plan_trabajo_estado === 'APROBADO_DECANATO';
  const certOppOk = !!feria.certificacion_opp_data;
  const resolucionOk = feria.plan_trabajo_estado === 'APROBADO_DECANATO' || !!feria.resolucion_decanato;
  const eventoCulminado = (feria.actividad_actual_finfo || 1) >= 5;
  const tdrElaborado = !!feria.tdr_detalle_data || !!feria.requerimiento_tdr_poi?.codigo_tdr;
  const tdrValidadoDga = feria.requerimiento_tdr_poi?.estado === 'VALIDADO_DGA' || !!feria.orden_servicio_data;
  const ordenGenerada = !!feria.orden_servicio_data || !!feria.orden_compra_servicio?.numero_orden;
  const conformidadEmitida = feria.conformidad_unidad?.emitida || !!feria.conformidad_ui_data;
  const pagoCulminado = feria.estado_pago_siaf === 'PAGADO';

  const actividades: ActividadTrazabilidad[] = [
    // --- SUBPROCESO 2.1 ---
    {
      numero: 1,
      subproceso: '2.1',
      subprocesoTitulo: '2.1 Planificación y Presupuesto de Ferias (FINFO)',
      tipo: 'Gestión',
      fase: 'Planificación',
      actividad: 'Elaborar Plan de Trabajo de la Feria',
      descripcion: 'Diseño del Plan Anual FINFO con objetivos, comisiones temáticas, cronograma y presupuesto estimativo desagregado.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Plan de Trabajo FINFO / Guía Metodológica UNDC',
      estado: feria.plan_trabajo_detalle ? 'COMPLETADO' : 'EN_PROCESO',
      documentoTipo: 'PLAN_TRABAJO_FINFO',
      documentoTitulo: `Plan de Trabajo FINFO 2026 - ${feria.plan_trabajo_detalle?.codigo_plan || 'PLAN-FINFO-2026'}`,
      documentoDataKey: 'plan_trabajo_detalle'
    },
    {
      numero: 2,
      subproceso: '2.1',
      subprocesoTitulo: '2.1 Planificación y Presupuesto de Ferias (FINFO)',
      tipo: 'Gestión',
      fase: 'Tramitación',
      actividad: 'Derivar Expediente a Decanato',
      descripcion: 'Elevación oficial del expediente mediante Oficio formal registrado en el Sistema de Trámite Documentario (STD).',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Sistema de Trámite Documentario (STD) / Oficio N° 0128-2026-UI',
      estado: elevacionRealizada ? 'COMPLETADO' : 'PENDIENTE',
      documentoTipo: 'PLAN_TRABAJO_FINFO',
      documentoTitulo: 'Oficio de Elevación a Decanato (STD)',
      documentoDataKey: 'plan_trabajo_detalle'
    },
    {
      numero: 3,
      subproceso: '2.1',
      subprocesoTitulo: '2.1 Planificación y Presupuesto de Ferias (FINFO)',
      tipo: 'Gestión',
      fase: 'Evaluación',
      actividad: 'Evaluar Disponibilidad Presupuestal',
      descripcion: 'Validación en CEPLAN, asignación de crédito presupuestario en Clasificador 2.3.2 7.11 99 y vinculación a Meta POI AOI00014500028.',
      responsable: 'Oficina de Planificación y Presupuesto (OPP)',
      recursoRegla: 'Plataforma CEPLAN / Meta POI / Certificación OPP',
      estado: certOppOk ? 'COMPLETADO' : (elevacionRealizada ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'CERTIFICACION_CEPLAN_OPP',
      documentoTitulo: `Certificación Presupuestal CEPLAN OPP - ${feria.certificacion_opp_data?.numero_certificacion || 'CERT-OPP-2026'}`,
      documentoDataKey: 'certificacion_opp_data'
    },
    {
      numero: 4,
      subproceso: '2.1',
      subprocesoTitulo: '2.1 Planificación y Presupuesto de Ferias (FINFO)',
      tipo: 'Gestión',
      fase: 'Aprobación',
      actividad: 'Emitir Resolución de la Feria',
      descripcion: 'Emisión y suscripción digital de la Resolución de Decanato que aprueba el Plan Anual FINFO y autoriza el presupuesto.',
      responsable: 'Decanato de Facultad',
      recursoRegla: 'Resolución de Decanato (RD-N°-0440-2026-UNDC/D)',
      estado: resolucionOk ? 'COMPLETADO' : (certOppOk ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'RESOLUCION_FINFO',
      documentoTitulo: `Resolución Decanal Oficial - ${feria.resolucion_decanato || 'RD-N°-0440-2026-UNDC/D'}`,
      documentoDataKey: 'resolucion_finfo_data'
    },
    {
      numero: 5,
      subproceso: '2.1',
      subprocesoTitulo: '2.1 Planificación y Presupuesto de Ferias (FINFO)',
      tipo: 'Gestión',
      fase: 'Ejecución',
      actividad: 'Desarrollar la Feria FINFO',
      descripcion: 'Convocatoria a semilleros y docentes, recepción de posters, montaje de stands, evaluación de jurados y ceremonia de premiación.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Plan de Trabajo Aprobado / Campus Universitario UNDC',
      estado: eventoCulminado ? 'COMPLETADO' : (resolucionOk ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'PLAN_TRABAJO_FINFO',
      documentoTitulo: 'Reporte de Ejecución y Actas del Evento FINFO',
      documentoDataKey: 'plan_trabajo_detalle'
    },

    // --- SUBPROCESO 2.2 ---
    {
      numero: 6,
      subproceso: '2.2',
      subprocesoTitulo: '2.2 Adquisición de Bienes y Servicios Logísticos',
      tipo: 'Gestión',
      fase: 'Solicitud',
      actividad: 'Formular Requerimiento Logístico',
      descripcion: 'Elaboración de Términos de Referencia (TDR) con especificaciones técnicas detalladas para montaje, audio y difusión.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Cuadro de Necesidades / POI / TDR Oficial',
      estado: tdrElaborado ? 'COMPLETADO' : (resolucionOk ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'TDR_LOGISTICO',
      documentoTitulo: `Términos de Referencia Oficiales - ${feria.tdr_detalle_data?.codigo_tdr || 'TDR-LOG-FINFO-2026'}`,
      documentoDataKey: 'tdr_detalle_data'
    },
    {
      numero: 7,
      subproceso: '2.2',
      subprocesoTitulo: '2.2 Adquisición de Bienes y Servicios Logísticos',
      tipo: 'Gestión',
      fase: 'Tramitación',
      actividad: 'Tramitar Aprobación Logística',
      descripcion: 'Visación y visto bueno de Decanato con derivación formal a la Dirección General de Administración (DGA) para contratación.',
      responsable: 'Decanato / Dirección General de Administración (DGA)',
      recursoRegla: 'Sistema de Trámite Documentario (STD) / Proveído DGA',
      estado: tdrValidadoDga ? 'COMPLETADO' : (tdrElaborado ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'TDR_LOGISTICO',
      documentoTitulo: 'Proveído de Autorización DGA para Contratación',
      documentoDataKey: 'tdr_detalle_data'
    },
    {
      numero: 8,
      subproceso: '2.2',
      subprocesoTitulo: '2.2 Adquisición de Bienes y Servicios Logísticos',
      tipo: 'Gestión',
      fase: 'Selección',
      actividad: 'Cotizar y Generar Orden',
      descripcion: 'Estudio de mercado con 3 cotizaciones de proveedores con RNP vigente, selección del ganador y emisión formal de Orden de Servicio.',
      responsable: 'Oficina de Abastecimiento',
      recursoRegla: 'Cuadro Comparativo / Orden de Servicio (OCS-2026-001842)',
      estado: ordenGenerada ? 'COMPLETADO' : (tdrValidadoDga ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'ORDEN_SERVICIO_FINFO',
      documentoTitulo: `Orden de Servicio Oficial - ${feria.orden_compra_servicio?.numero_orden || 'OCS-2026-001842'}`,
      documentoDataKey: 'orden_servicio_data'
    },
    {
      numero: 9,
      subproceso: '2.2',
      subprocesoTitulo: '2.2 Adquisición de Bienes y Servicios Logísticos',
      tipo: 'Gestión',
      fase: 'Recepción',
      actividad: 'Emitir Conformidad de Recepción',
      descripcion: 'Inspección técnica in situ de stands, sonido y merchandising, y suscripción del Informe de Conformidad Técnica que autoriza el pago.',
      responsable: 'Unidad de Investigación',
      recursoRegla: 'Informe de Conformidad Técnica (INF-CONF-015-2026-UI/UNDC)',
      estado: conformidadEmitida ? 'COMPLETADO' : (ordenGenerada ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'CONFORMIDAD_LOGISTICA',
      documentoTitulo: `Informe de Conformidad de Prestación - ${feria.conformidad_ui_data?.numero_informe || 'INF-CONF-2026'}`,
      documentoDataKey: 'conformidad_ui_data'
    },
    {
      numero: 10,
      subproceso: '2.2',
      subprocesoTitulo: '2.2 Adquisición de Bienes y Servicios Logísticos',
      tipo: 'Gestión',
      fase: 'Liquidación',
      actividad: 'Procesar Pago al Proveedor',
      descripcion: 'Ejecución de las 4 fases del gasto en SIAF-SP: Compromiso, Devengado, Girado (Comprobante de Pago CUT) y Pagado (abono CCI).',
      responsable: 'Oficina de Contabilidad / Tesorería',
      recursoRegla: 'Comprobante de Pago / SIAF-SP (N° 00004589-2026)',
      estado: pagoCulminado ? 'COMPLETADO' : (conformidadEmitida ? 'EN_PROCESO' : 'PENDIENTE'),
      documentoTipo: 'EXPEDIENTE_SIAF',
      documentoTitulo: `Expediente SIAF-SP N° ${feria.siaf_expediente_data?.numero_expediente_siaf || '00004589-2026'}`,
      documentoDataKey: 'siaf_expediente_data'
    }
  ];

  const completadasCount = actividades.filter(a => a.estado === 'COMPLETADO').length;
  const porcentaje = Math.round((completadasCount / actividades.length) * 100);

  const getFaseColor = (fase: string) => {
    switch (fase) {
      case 'Planificación':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Tramitación':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Evaluación':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'Aprobación':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Ejecución':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Solicitud':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Selección':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Recepción':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      case 'Liquidación':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getResponsableIcon = (resp: string) => {
    if (resp.includes('Investigación')) return <Sparkles className="w-3.5 h-3.5 text-undc-accent inline mr-1" />;
    if (resp.includes('Decanato')) return <Award className="w-3.5 h-3.5 text-purple-600 inline mr-1" />;
    if (resp.includes('OPP')) return <DollarSign className="w-3.5 h-3.5 text-amber-600 inline mr-1" />;
    if (resp.includes('Abastecimiento')) return <Truck className="w-3.5 h-3.5 text-blue-600 inline mr-1" />;
    if (resp.includes('DGA')) return <Building2 className="w-3.5 h-3.5 text-indigo-600 inline mr-1" />;
    return <Layers className="w-3.5 h-3.5 text-slate-600 inline mr-1" />;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
      {/* Encabezado con métricas de avance */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-undc-primary to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-undc-accent text-slate-950 font-black text-xs px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              MATRIZ REGULATORIA OFICIAL
            </span>
            <span className="text-xs text-amber-200">
              Directiva de Ferias Científicas UNDC • 10 Actividades
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold flex items-center gap-2">
            Trazabilidad Completa del Proceso 2 (FINFO)
          </h3>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Monitoreo en tiempo real de los hitos técnicos, financieros (CEPLAN/POI) y logísticos (SIAF-SP) que rigen la Feria de Investigación.
          </p>
        </div>

        {/* Contador de progreso */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 p-3.5 rounded-xl flex items-center gap-4 flex-shrink-0">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-300">Progreso Total</div>
            <div className="text-2xl font-black text-amber-300">
              {porcentaje}%
            </div>
            <div className="text-[10px] text-slate-300 font-medium">
              {completadasCount} de 10 Hitos Concluidos
            </div>
          </div>
          <div className="w-24 bg-white/20 rounded-full h-3 overflow-hidden p-0.5">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${porcentaje}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tabla de trazabilidad */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 text-slate-700 uppercase tracking-wider text-[11px] font-bold border-b border-slate-200">
              <th className="py-3.5 px-3 text-center w-12">#</th>
              <th className="py-3.5 px-3 w-24">Tipo</th>
              <th className="py-3.5 px-3 w-28">Fase</th>
              <th className="py-3.5 px-4 min-w-[220px]">Actividad</th>
              <th className="py-3.5 px-4 min-w-[260px]">Descripción Operativa</th>
              <th className="py-3.5 px-3 min-w-[180px]">Responsable</th>
              <th className="py-3.5 px-4 min-w-[200px]">Recurso / Regla</th>
              <th className="py-3.5 px-3 text-center w-28">Estado</th>
              <th className="py-3.5 px-3 text-center w-32">Documento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {actividades.map((act) => {
              const isFirstOfSubproceso = act.numero === 1 || act.numero === 6;

              return (
                <React.Fragment key={act.numero}>
                  {/* Encabezado divisor de Subproceso */}
                  {isFirstOfSubproceso && (
                    <tr className="bg-gradient-to-r from-slate-800 to-undc-primary text-white font-bold">
                      <td colSpan={9} className="py-2 px-4 text-xs tracking-wide">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            {act.subproceso === '2.1' ? (
                              <DollarSign className="w-4 h-4 text-amber-300" />
                            ) : (
                              <Truck className="w-4 h-4 text-emerald-300" />
                            )}
                            SUBPROCESO {act.subprocesoTitulo}
                          </span>
                          {onNavigateToSubseccion && (
                            <button
                              onClick={() => onNavigateToSubseccion(act.subproceso, act.numero)}
                              className="text-[11px] bg-white/20 hover:bg-white/30 text-white px-2.5 py-0.5 rounded-md flex items-center gap-1 font-semibold transition-colors"
                            >
                              <span>Ir al Módulo</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}

                  <tr
                    className={`hover:bg-slate-50/80 transition-colors ${
                      act.estado === 'COMPLETADO'
                        ? 'bg-emerald-50/20'
                        : act.estado === 'EN_PROCESO'
                        ? 'bg-amber-50/30'
                        : 'bg-white'
                    }`}
                  >
                    {/* Número */}
                    <td className="py-3 px-3 text-center font-bold text-slate-700">
                      <span className="w-6 h-6 rounded-full bg-slate-100 border border-slate-300 inline-flex items-center justify-center font-mono text-[11px]">
                        {act.numero}
                      </span>
                    </td>

                    {/* Tipo */}
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800 uppercase tracking-wider">
                        {act.tipo}
                      </span>
                    </td>

                    {/* Fase */}
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-1 rounded-md text-[11px] font-bold border inline-block ${getFaseColor(
                          act.fase
                        )}`}
                      >
                        {act.fase}
                      </span>
                    </td>

                    {/* Actividad */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="flex items-start gap-1.5">
                        {act.estado === 'COMPLETADO' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        ) : act.estado === 'EN_PROCESO' ? (
                          <CircleDot className="w-4 h-4 text-amber-500 animate-pulse flex-shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
                        )}
                        <span>{act.actividad}</span>
                      </div>
                    </td>

                    {/* Descripción */}
                    <td className="py-3 px-4 text-slate-600 leading-relaxed text-[11.5px]">
                      {act.descripcion}
                    </td>

                    {/* Responsable */}
                    <td className="py-3 px-3 font-semibold text-slate-800 text-[11.5px]">
                      {getResponsableIcon(act.responsable)}
                      <span>{act.responsable}</span>
                    </td>

                    {/* Recurso / Regla */}
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200 block">
                        {act.recursoRegla}
                      </span>
                    </td>

                    {/* Estado */}
                    <td className="py-3 px-3 text-center">
                      {act.estado === 'COMPLETADO' ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full text-[10px] border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Concluido
                        </span>
                      ) : act.estado === 'EN_PROCESO' ? (
                        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-full text-[10px] border border-amber-300">
                          <CircleDot className="w-3 h-3 text-amber-600 animate-spin" />
                          En Trámite
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full text-[10px] border border-slate-200">
                          <Clock className="w-2.5 h-2.5" />
                          Pendiente
                        </span>
                      )}
                    </td>

                    {/* Documento oficial / Acción */}
                    <td className="py-3 px-3 text-center">
                      {act.documentoTipo ? (
                        <button
                          onClick={() => {
                            const dataObj = act.documentoDataKey
                              ? (feria as any)[act.documentoDataKey]
                              : feria;
                            onViewDocument(
                              act.documentoTipo!,
                              dataObj,
                              act.documentoTitulo || 'Documento Oficial FINFO'
                            );
                          }}
                          className="px-2.5 py-1 bg-undc-primary/10 hover:bg-undc-primary text-undc-primary hover:text-white font-bold rounded-lg text-[11px] transition-colors border border-undc-primary/30 flex items-center justify-center gap-1 mx-auto"
                          title="Inspeccionar documento oficial"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver Doc</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-[10px] italic">No aplica</span>
                      )}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pie institucional */}
      <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-slate-500 text-[11px] gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-undc-primary" />
          <span>
            Marco Normativo: <strong>Ley Universitaria N° 30220</strong> • <strong>Estatuto UNDC</strong> • <strong>Directiva General de Ferias de Investigación</strong>
          </span>
        </div>
        <div className="text-slate-600">
          Clasificador de Gasto: <strong className="font-mono text-slate-900">2.3.2 7.11 99</strong> • Meta POI: <strong className="font-mono text-slate-900">AOI00014500028</strong>
        </div>
      </div>
    </div>
  );
};
