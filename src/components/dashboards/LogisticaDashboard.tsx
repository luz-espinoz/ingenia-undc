import React, { useEffect, useMemo, useState } from 'react';
import {
  Inbox,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Landmark,
  Package,
  CreditCard
} from 'lucide-react';
import { FeriaFinfoLogistica, RolUsuario, Usuario } from '../../types';
import { dbService, validarPermisoFinfo } from '../../services/db';
import { emitAppToast } from '../common/ToastContainer';

export interface LogisticaDashboardProps {
  currentUser: Usuario;
  onOpenFinfo: (sub: 'ceplan' | 'siaf') => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

function getRoleHeaderCopy(rol: RolUsuario): { title: string; subtitle: string; activeStep: 1 | 2 | 3 | 4 } {
  switch (rol) {
    case 'OPP':
      return {
        title: 'Presupuesto de Eventos Académicos',
        subtitle: 'Revise el monto solicitado para ferias de investigación y confirme la cobertura presupuestal.',
        activeStep: 1
      };
    case 'DGA':
      return {
        title: 'Autorización Administrativa de Eventos',
        subtitle: 'Autorice los requerimientos aprobados para iniciar la contratación de proveedores.',
        activeStep: 2
      };
    case 'Oficina de Abastecimiento':
      return {
        title: 'Compras y Logística de Eventos',
        subtitle: 'Gestione la selección del proveedor, la orden de servicio y la entrega en sede.',
        activeStep: 3
      };
    case 'Contabilidad / Tesorería':
      return {
        title: 'Pagos y Cierre Financiero de Eventos',
        subtitle: 'Verifique la conformidad de entrega y confirme el pago final al proveedor.',
        activeStep: 4
      };
    default:
      return {
        title: 'Gestión de Eventos y Ferias de Investigación',
        subtitle: 'Seguimiento integral de presupuesto, autorización, compras y cierre financiero.',
        activeStep: 1
      };
  }
}

function isStepDone(feria: FeriaFinfoLogistica, stepNum: 1 | 2 | 3 | 4): boolean {
  if (stepNum === 1) return feria.presupuesto_ceplan_opp?.estado === 'APROBADO';
  if (stepNum === 2) return feria.requerimiento_tdr_poi?.estado === 'VALIDADO_DGA';
  if (stepNum === 3) return feria.orden_compra_servicio?.estado === 'EMITIDA';
  return feria.estado_pago_siaf === 'PAGADO';
}

export const LogisticaDashboard: React.FC<LogisticaDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  const [ferias, setFerias] = useState<FeriaFinfoLogistica[]>(() => dbService.getFeriasFinfo());
  const [expedientes, setExpedientes] = useState(() => dbService.getExpedientes());
  const [sustentaciones, setSustentaciones] = useState(() => dbService.getSustentaciones());
  const [observarFeriaId, setObservarFeriaId] = useState<string | null>(null);
  const [motivoObservacion, setMotivoObservacion] = useState('');

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setFerias(dbService.getFeriasFinfo());
      setExpedientes(dbService.getExpedientes());
      setSustentaciones(dbService.getSustentaciones());
    });
    return () => unsub();
  }, []);

  const pagosTupaPendientes = useMemo(() => {
    if (currentUser.rol !== 'Contabilidad / Tesorería') return [];
    return sustentaciones
      .filter(s => Boolean(s.comprobante_pago) && !s.pago_tasas_validado)
      .map(s => ({
        sust: s,
        exp: expedientes.find(e => e.id === s.expediente_id)
      }))
      .filter(it => Boolean(it.exp));
  }, [currentUser.rol, sustentaciones, expedientes]);

  const headerInfo = getRoleHeaderCopy(currentUser.rol);
  const myStep = headerInfo.activeStep;

  const kpiStats = useMemo(() => {
    let porAtender = 0;
    let aprobados = 0;
    let observados = 0;

    for (const f of ferias) {
      const obsFlag =
        f.requerimiento_tdr_poi?.estado === 'OBSERVADO' ||
        (f.presupuesto_ceplan_opp?.estado as string) === 'OBSERVADO' ||
        (f as any).observacion_activa;
      if (obsFlag) {
        observados += 1;
      } else if (isStepDone(f, myStep)) {
        aprobados += 1;
      } else {
        porAtender += 1;
      }
    }

    if (currentUser.rol === 'Contabilidad / Tesorería') {
      porAtender += pagosTupaPendientes.length;
      aprobados += sustentaciones.filter(s => Boolean(s.pago_tasas_validado)).length;
    }

    return { porAtender, aprobados, observados };
  }, [ferias, myStep, currentUser.rol, pagosTupaPendientes.length, sustentaciones]);

  const feriasFiltradas = useMemo(() => {
    if (activeStepId === 'finfo-historial') {
      return ferias.filter(f => isStepDone(f, myStep));
    }
    if (activeStepId === 'finfo-por-atender') {
      const pend = ferias.filter(f => !isStepDone(f, myStep));
      return pend.length > 0 ? pend : ferias;
    }
    return ferias;
  }, [ferias, activeStepId, myStep]);

  const handleAprobarEtapa = (feria: FeriaFinfoLogistica) => {
    try {
      const clone: FeriaFinfoLogistica = { ...feria };
      delete (clone as any).observacion_activa;

      if (currentUser.rol === 'OPP') {
        const perm = validarPermisoFinfo('FINFO_EVALUAR_OPP', currentUser.rol, feria);
        if (perm.permitido) {
          dbService.evaluarPresupuestoCeplanOpp(feria.id, {
            numero_certificacion: `CERT-2026-${Math.floor(100 + Math.random() * 899)}`,
            fecha: new Date().toISOString().substring(0, 10),
            meta_poi: 'META 0042 — Ferias Científicas UNDC',
            codigo_poi: feria.presupuesto_ceplan_opp?.codigo_poi || 'META-2026-04',
            actividad_operativa: 'Organización de Feria de Investigación',
            clasificador_gasto: '2.3.2.7.11.99',
            fuente_financiamiento: 'Recursos Ordinarios',
            monto_aprobado: feria.presupuesto_ceplan_opp?.monto || 45000,
            observaciones: 'Presupuesto verificado y aprobado.',
            responsable_opp: currentUser.nombre
          });
        } else {
          clone.presupuesto_ceplan_opp = {
            ...(clone.presupuesto_ceplan_opp || { monto: 45000, codigo_poi: 'META-2026-04' }),
            estado: 'APROBADO'
          };
          dbService.updateFeriaFinfo(clone);
        }
      } else if (currentUser.rol === 'DGA') {
        clone.requerimiento_tdr_poi = {
          ...(clone.requerimiento_tdr_poi || {
            codigo_tdr: 'REQ-2026-014',
            meta_poi: 'META-0042',
            items_requeridos: []
          }),
          estado: 'VALIDADO_DGA'
        };
        dbService.updateFeriaFinfo(clone);
      } else if (currentUser.rol === 'Oficina de Abastecimiento') {
        clone.orden_compra_servicio = {
          numero_orden: clone.orden_compra_servicio?.numero_orden || 'OCS-2026-0092',
          tipo: 'SERVICIO',
          proveedor: clone.orden_compra_servicio?.proveedor || 'Logística & Eventos del Sur S.A.C.',
          monto: clone.orden_compra_servicio?.monto || 42500,
          estado: 'EMITIDA'
        };
        dbService.updateFeriaFinfo(clone);
      } else if (currentUser.rol === 'Contabilidad / Tesorería') {
        const permSiaf = validarPermisoFinfo('FINFO_SIAF_PAGO', currentUser.rol, feria);
        if (permSiaf.permitido) {
          const nextFase =
            (feria.estado_pago_siaf as string) === 'PENDIENTE' ||
            feria.estado_pago_siaf === 'REGISTRO_FASE_COMPROMISO'
              ? 'DEVENGADO'
              : feria.estado_pago_siaf === 'DEVENGADO'
              ? 'GIRADO'
              : 'PAGADO';
          dbService.procesarFaseSiafFinfo(feria.id, nextFase, {
            numero_expediente_siaf: feria.siaf_expediente_data?.numero_expediente_siaf || '004128',
            fase_actual: nextFase
          });
        } else {
          clone.estado_pago_siaf = 'PAGADO';
          dbService.updateFeriaFinfo(clone);
        }
      } else {
        clone.estado_pago_siaf = 'PAGADO';
        dbService.updateFeriaFinfo(clone);
      }

      setFerias(dbService.getFeriasFinfo());
      emitAppToast({
        title: 'Etapa aprobada',
        message: `Se registró la conformidad de ${currentUser.rol} para "${feria.nombre_feria}".`,
        variant: 'success'
      });
    } catch (err: any) {
      emitAppToast({
        title: 'Requisito previo pendiente',
        message: err?.message || 'Verifique que la etapa anterior esté aprobada.',
        variant: 'warning'
      });
    }
  };

  const handleConfirmarObservacion = (feria: FeriaFinfoLogistica) => {
    if (!motivoObservacion.trim()) {
      emitAppToast({
        title: 'Motivo requerido',
        message: 'Escriba el detalle de la observación.',
        variant: 'warning'
      });
      return;
    }

    const updated: any = {
      ...feria,
      observacion_activa: `${currentUser.rol}: ${motivoObservacion.trim()}`
    };
    dbService.updateFeriaFinfo(updated);
    setFerias(dbService.getFeriasFinfo());
    setObservarFeriaId(null);
    setMotivoObservacion('');

    emitAppToast({
      title: 'Observación registrada',
      message: 'Se notificó al área solicitante para subsanar la observación.',
      variant: 'info'
    });
  };

  const stepsDefinition = [
    { num: 1 as const, label: '1. Presupuesto (OPP)', icon: BarChart3 },
    { num: 2 as const, label: '2. Autorización (DGA)', icon: Landmark },
    { num: 3 as const, label: '3. Compras y Logística (Abastecimiento)', icon: Package },
    { num: 4 as const, label: '4. Pago y Cierre (Tesorería)', icon: CreditCard }
  ];

  return (
    <div className="space-y-5">
      {/* Cabecera universal de 1 línea */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs">
        <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {headerInfo.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {headerInfo.subtitle}
        </p>
      </div>

      {/* Validación de Pagos TUPA N° 401 de Titulación (solo Contabilidad / Tesorería) */}
      {currentUser.rol === 'Contabilidad / Tesorería' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Validación de Pagos TUPA N° 401 (Derecho de Sustentación)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Apruebe el voucher de pago del tesista para habilitarle la Solicitud de Sustentación.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-xs">
              {pagosTupaPendientes.length} pendiente(s)
            </span>
          </div>

          {pagosTupaPendientes.length === 0 ? (
            <div className="px-6 py-5 text-xs text-slate-500 dark:text-slate-400">
              No hay vouchers de sustentación pendientes de aprobación.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagosTupaPendientes.map(({ sust, exp }) => (
                <div key={sust.expediente_id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {exp!.codigo_proyecto_institucional || exp!.codigo_std}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">{exp!.tesista_nombre}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      Voucher Op. N° <strong className="font-mono">{sust.comprobante_pago?.numero_operacion}</strong> • Monto: <strong>S/. {sust.comprobante_pago?.monto?.toFixed(2) || '450.00'}</strong> • Fecha: {sust.comprobante_pago?.fecha_pago}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const res = dbService.aprobarPagoTasasTesoreria(sust.expediente_id, true);
                        if (res.ok) {
                          emitAppToast({
                            title: 'Pago TUPA aprobado',
                            message: `Se aprobó el pago de ${exp!.tesista_nombre}. Ya puede enviar su Solicitud de Sustentación.`,
                            variant: 'success'
                          });
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprobar Pago
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const motivo = window.prompt('Motivo de observación del voucher:', 'Número de operación no encontrado en estado de cuenta.');
                        if (!motivo) return;
                        dbService.aprobarPagoTasasTesoreria(sust.expediente_id, false, motivo);
                        emitAppToast({
                          title: 'Voucher observado',
                          message: 'Se notificó al tesista para corregir el comprobante.',
                          variant: 'warning'
                        });
                      }}
                      className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs"
                    >
                      Observar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3 Tarjetas KPI arriba */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onSelectStepId?.('finfo-por-atender')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Por atender</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">{kpiStats.porAtender}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
            <Inbox className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectStepId?.('finfo-historial')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Aprobados este mes</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">{kpiStats.aprobados}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectStepId?.('finfo-eventos')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Observados</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white mt-1">{kpiStats.observados}</p>
          </div>
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Tarjetas de Eventos / Ferias con flujo visual horizontal de 4 pasos */}
      <div className="space-y-4">
        {feriasFiltradas.map(feria => {
          const montoTotal = feria.presupuesto_ceplan_opp?.monto || 45000;
          const proveedorNombre = feria.orden_compra_servicio?.proveedor || 'Logística & Eventos del Sur S.A.C.';
          const obsActiva = (feria as any).observacion_activa as string | undefined;

          return (
            <section
              key={feria.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-5 text-xs"
            >
              {/* Flujo visual horizontal de 4 pasos entendibles */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                {stepsDefinition.map((step, idx) => {
                  const Icon = step.icon;
                  const isMyRoleStep = step.num === myStep;
                  const done = isStepDone(feria, step.num);

                  return (
                    <div key={step.num} className="flex items-center gap-2">
                      <div
                        className={`flex-1 p-3 rounded-xl border transition-all flex items-center gap-2.5 ${
                          isMyRoleStep
                            ? 'bg-[#0b5394] text-white border-[#0b5394] shadow-sm ring-2 ring-blue-200 dark:ring-sky-800'
                            : done
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            isMyRoleStep
                              ? 'bg-white/20 text-white'
                              : done
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200/70 text-slate-500'
                          }`}
                        >
                          {done && !isMyRoleStep ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Icon className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[11px] leading-snug">{step.label}</p>
                          <p
                            className={`text-[10px] ${
                              isMyRoleStep
                                ? 'text-sky-100 font-semibold'
                                : done
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {isMyRoleStep ? 'Tu etapa actual' : done ? 'Completado' : 'En espera'}
                          </p>
                        </div>
                      </div>
                      {idx < 3 && (
                        <ArrowRight className="w-4 h-4 text-slate-300 hidden md:block shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Resumen claro del evento y botones de acción */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0b5394] border border-blue-200 font-bold text-[11px]">
                      {feria.edicion || `Edición ${feria.ano || 2026}`}
                    </span>
                    <span className="text-slate-500 font-semibold">{feria.sede || 'Sede Casa Blanca'}</span>
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {feria.nombre_feria}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-slate-600 dark:text-slate-300">
                    <span>
                      Presupuesto solicitado:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        S/ {montoTotal.toLocaleString('es-PE')}
                      </strong>
                    </span>
                    <span>
                      Proveedor / Servicio:{' '}
                      <strong className="text-slate-900 dark:text-white">{proveedorNombre}</strong>
                    </span>
                  </div>

                  {obsActiva && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 mt-2">
                      <strong>Observación activa:</strong> {obsActiva}
                    </div>
                  )}
                </div>

                {/* 2 botones claros de acción: Aprobar etapa / Observar */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAprobarEtapa(feria)}
                    className="px-4 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Aprobar etapa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setObservarFeriaId(observarFeriaId === feria.id ? null : feria.id);
                      setMotivoObservacion('');
                    }}
                    className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Observar</span>
                  </button>
                </div>
              </div>

              {observarFeriaId === feria.id && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    Detalle de la observación *
                  </label>
                  <textarea
                    rows={2}
                    value={motivoObservacion}
                    onChange={e => setMotivoObservacion(e.target.value)}
                    placeholder="Indique qué documento, cotización o monto requiere ajuste..."
                    className="w-full p-3 rounded-xl border border-amber-300 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setObservarFeriaId(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmarObservacion(feria)}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
                    >
                      Enviar observación
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
