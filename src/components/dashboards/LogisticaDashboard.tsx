import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  FileCheck,
  Send,
  Building2,
  BarChart3,
  Landmark,
  Package,
  CreditCard,
  Inbox,
  FileText,
  Award,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, FeriaFinfoLogistica } from '../../types';
import { dbService, validarPermisoFinfo } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { DashboardKpiGrid, SiafProgressBarChart } from '../common/AnalyticsCharts';
import { TurnoEstadoBanner, CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { AdminBandejaPendientes } from './AdminBandejaPendientes';
import { emitAppToast } from '../common/ToastContainer';

interface LogisticaDashboardProps {
  currentUser: Usuario;
  onOpenFinfo: (sub: 'ceplan' | 'siaf') => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const LogisticaDashboard: React.FC<LogisticaDashboardProps> = ({
  currentUser,
  onOpenFinfo,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const [ferias, setFerias] = useState<FeriaFinfoLogistica[]>(() => dbService.getFeriasFinfo());
  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setFerias(dbService.getFeriasFinfo());
    });
    return () => unsub();
  }, []);

  const finfo = (ferias[0] || {
    id: 'finfo-2026-001',
    nombre_feria: 'Feria de Investigación e Innovación Tecnológica (FINFO 2026)',
    edicion: 'VII Edición 2026',
    ano: 2026,
    sede: 'Sede Casa Blanca',
    plan_trabajo_estado: 'APROBADO_DECANATO',
    presupuesto_ceplan_opp: { monto: 45000, estado: 'APROBADO', codigo_poi: 'POI-2026-UNDC-INV-04' },
    resolucion_decanato: 'RD-015-2026-UNDC-FIA',
    requerimiento_tdr_poi: { codigo_tdr: 'TDR-014-2026', meta_poi: 'META-0042', items_requeridos: [], estado: 'VALIDADO_DGA' },
    orden_compra_servicio: { numero_orden: 'OCS-2026-0089', tipo: 'SERVICIO', proveedor: 'Logística & Eventos del Sur S.A.C.', monto: 42500, estado: 'EMITIDA' },
    conformidad_unidad: { emitida: true },
    estado_pago_siaf: 'DEVENGADO'
  }) as FeriaFinfoLogistica;

  const [feedback, setFeedback] = useState<string | null>(null);

  const ccpCodigo = finfo.certificacion_opp_data?.numero_certificacion || 'CCP-2026-00185';
  const metaPoi = finfo.presupuesto_ceplan_opp?.codigo_poi || 'POI-2026-UNDC-INV-04';
  const numOrden = finfo.orden_compra_servicio?.numero_orden || 'Pendiente OCS';
  const proveedor = finfo.orden_compra_servicio?.proveedor || 'Por adjudicar';
  const faseSiaf = finfo.estado_pago_siaf || 'PENDIENTE';
  const cutComprobante = finfo.siaf_expediente_data?.fase_girado?.comprobante_pago || 'CUT-BN-0041892';

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    emitAppToast({ title: 'Proceso 2 FINFO', message: msg, variant: 'success' });
    setTimeout(() => setFeedback(null), 4000);
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';

  const isOPP = currentUser.rol === 'OPP';
  const isDGA = currentUser.rol === 'DGA';
  const isAbastecimiento = currentUser.rol === 'Oficina de Abastecimiento';
  const isTesoreria = currentUser.rol === 'Contabilidad / Tesorería';
  const isGenericLogistica = !isOPP && !isDGA && !isAbastecimiento && !isTesoreria;

  const permOpp = validarPermisoFinfo('FINFO_EVALUAR_OPP', currentUser.rol, finfo as FeriaFinfoLogistica);
  const permOcs = validarPermisoFinfo('FINFO_ORDEN_SERVICIO', currentUser.rol, finfo as FeriaFinfoLogistica);
  const permSiaf = validarPermisoFinfo('FINFO_SIAF_PAGO', currentUser.rol, finfo as FeriaFinfoLogistica);

  return (
    <div className="space-y-6">
      {/* Banner Principal según Rol Específico */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                {isOPP && <BarChart3 className="w-3.5 h-3.5" />}
                {isDGA && <Landmark className="w-3.5 h-3.5" />}
                {isAbastecimiento && <Package className="w-3.5 h-3.5" />}
                {isTesoreria && <CreditCard className="w-3.5 h-3.5" />}
                {isGenericLogistica && <Building2 className="w-3.5 h-3.5" />}
                Flujo Propio: {currentUser.rol}
              </span>
              <span className="text-xs text-blue-200">
                Proceso 2: Ferias FINFO & Logística UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              {isOPP && 'Planificación Operativa (POI), Techo Presupuestal y Certificación de Crédito Presupuestario (CCP)'}
              {isDGA && 'Dirección General de Administración: Aprobación de Gasto y Derivación para Contrataciones'}
              {isAbastecimiento && 'Estudio de Mercado, Emisión de Órdenes de Servicio (OCS) y Recepción de Stands FINFO'}
              {isTesoreria && 'Ejecución Financiera SIAF-SP: Fases Compromiso, Devengado, Girado CUT y Pago Interbancario CCI'}
              {isGenericLogistica && 'Gestión Presupuestal, Contrataciones y Liquidación Financiera FINFO'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <Inbox className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD</span>
            </button>
          </div>
        </div>
      </div>

      {/* Estado de Turno FINFO */}
      <TurnoEstadoBanner currentUser={currentUser} feria={finfo as FeriaFinfoLogistica} />

      {!isResumen && (
        <div className="flex items-center justify-between gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectStepId?.('resumen')}
              className="text-slate-600 dark:text-slate-300 hover:text-undc-primary font-bold flex items-center gap-1"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ver Todos los Módulos</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-mono font-black text-undc-primary bg-blue-50 px-2 py-0.5 rounded uppercase">
              {activeStepId}
            </span>
          </div>
        </div>
      )}

      {isResumen && (
        <>
          <AdminBandejaPendientes
            currentUser={currentUser}
            onOpenSTDBandeja={onOpenSTDBandeja}
            onOpenFinfoModal={() => onOpenFinfo('siaf')}
          />

          {/* Visualización Ejecutiva y Avance Financiero SIAF-SP */}
          <DashboardKpiGrid
            items={[
              {
                label: 'Presupuesto Certificado',
                value: `S/ ${(finfo.presupuesto_ceplan_opp?.monto || 45200).toLocaleString('es-PE')}`,
                sublabel: metaPoi,
                tone: 'primary'
              },
              { label: 'Certificación OPP', value: ccpCodigo, sublabel: 'Disponibilidad CEPLAN/POI', tone: 'emerald' },
              { label: 'Orden de Servicio', value: numOrden, sublabel: proveedor, tone: 'amber' },
              { label: 'Fase SIAF-SP Actual', value: faseSiaf, sublabel: cutComprobante, tone: 'emerald' }
            ]}
          />
          <SiafProgressBarChart feria={finfo as any} />
        </>
      )}

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLUJO EXCLUSIVO DEL ROL: OPP (OFICINA DE PLANIFICACIÓN Y PRESUPUESTO)      */}
      {/* ========================================================================= */}
      {(isOPP || isGenericLogistica) && (
        <div className="space-y-4">
          {(isResumen || activeStepId === 'paso-opp1') && (
          <FlujoActividadCard
            id="paso-opp1"
            metadatos={{
              pasoCodigo: 'Actividad OPP-1',
              tipo: 'Financiero',
              fase: 'Vinculación POI',
              actividad: 'Articulación con Plan Operativo Institucional (POI) y Meta Presupuestal',
              descripcion:
                'Evaluación de pertinencia con el Plan Operativo Institucional de la Universidad Nacional de Cañete y vinculación con la meta CEPLAN/POI.',
              responsable: 'OPP',
              recursoRegla: 'CEPLAN / Plan Operativo Institucional',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Meta POI Asignada: <span className="font-mono text-undc-primary font-bold">{metaPoi}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Actividad Operativa: Organización y Desarrollo de la Feria Científica FINFO 2026.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Vinculación POI Aprobada
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-opp2') && (
          <FlujoActividadCard
            id="paso-opp2"
            metadatos={{
              pasoCodigo: 'Actividad OPP-2',
              tipo: 'Financiero',
              fase: 'Disponibilidad',
              actividad: 'Evaluar Techo Presupuestal y Emitir Certificación de Crédito Presupuestario (CCP)',
              descripcion:
                'Verificación de saldo disponible en la Fuente de Financiamiento (R.D.R. / Recursos Ordinarios) y expedición de la Certificación Presupuestaria oficial.',
              responsable: 'OPP',
              recursoRegla: 'Certificación Presupuestal (CCP) / SIAF',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Certificación Emitida: <span className="font-mono text-emerald-700 font-bold">{ccpCodigo}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Monto Certificado: <strong>S/ 45,000.00</strong> • Habilita a DGA y Abastecimiento para contratar.
                </p>
              </div>
              <button
                type="button"
                disabled={!permOpp.permitido}
                onClick={() => {
                  if (!permOpp.permitido) return;
                  showFeedback(`Certificación ${ccpCodigo} ratificada en el sistema presupuestal.`);
                }}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-3.5 h-3.5 text-undc-accent" />
                <span>Certificación Validada</span>
              </button>
            </div>
            {!permOpp.permitido && <div className="mt-2"><CandadoAccionAlert permiso={permOpp} /></div>}
          </FlujoActividadCard>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLUJO EXCLUSIVO DEL ROL: DGA (DIRECCIÓN GENERAL DE ADMINISTRACIÓN)         */}
      {/* ========================================================================= */}
      {(isDGA || isGenericLogistica) && (
        <div className="space-y-4">
          {(isResumen || activeStepId === 'paso-dga1') && (
          <FlujoActividadCard
            id="paso-dga1"
            metadatos={{
              pasoCodigo: 'Actividad DGA-1',
              tipo: 'Gestión',
              fase: 'Aprobación de Gasto',
              actividad: 'Revisar Expediente FINFO y Aprobar Requerimiento Logístico',
              descripcion:
                'Revisión del Plan Anual FINFO aprobado por Decanato y con Certificación Presupuestaria de OPP. Otorga autorización de inicio del proceso de contratación.',
              responsable: 'DGA',
              recursoRegla: 'Sistema Administrativo / TUO Ley de Contrataciones',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Requerimiento Logístico: <span className="text-undc-primary font-bold">REQ-LOG-018-2026-FINFO</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Cuenta con RD-015-2026-UNDC y CCP-2026-00185 conformes.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Gasto Autorizado por DGA
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-dga2') && (
          <FlujoActividadCard
            id="paso-dga2"
            metadatos={{
              pasoCodigo: 'Actividad DGA-2',
              tipo: 'Gestión',
              fase: 'Derivación',
              actividad: 'Autorizar Procedimiento de Contratación y Derivar a Oficina de Abastecimiento',
              descripcion:
                'Emisión de proveído oficial ordenando a la Oficina de Abastecimiento realizar el estudio de mercado, selección de proveedor y expedición de la Orden de Servicio.',
              responsable: 'DGA',
              recursoRegla: 'Proveído Oficial / Sistema de Trámite Documentario',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Proveído DGA N° 045-2026: <span className="text-emerald-700 font-bold">DERIVADO A ABASTECIMIENTO</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Se dispone la contratación del servicio integral de acondicionamiento de la Feria FINFO 2026.
                </p>
              </div>
              <button
                onClick={() => showFeedback('Proveído DGA derivado formalmente a Abastecimiento.')}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-undc-accent" />
                <span>Reiterar a Abastecimiento</span>
              </button>
            </div>
          </FlujoActividadCard>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLUJO EXCLUSIVO DEL ROL: OFICINA DE ABASTECIMIENTO                         */}
      {/* ========================================================================= */}
      {(isAbastecimiento || isGenericLogistica) && (
        <div className="space-y-4">
          {(isResumen || activeStepId === 'paso-ab1') && (
          <FlujoActividadCard
            id="paso-ab1"
            metadatos={{
              pasoCodigo: 'Actividad AB-1',
              tipo: 'Logística',
              fase: 'Estudio de Mercado',
              actividad: 'Elaborar Indagación de Mercado y Cuadro Comparativo de Cotizaciones',
              descripcion:
                'Recepción de los Términos de Referencia (TDR). Solicitud de cotizaciones formales a proveedores del rubro y elaboración del Cuadro Comparativo de Valores Estimados.',
              responsable: 'Oficina de Abastecimiento',
              recursoRegla: 'Cotizaciones / Cuadro Comparativo',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Cuadro Comparativo: <span className="font-mono text-undc-primary font-bold">CC-024-2026-ABAST</span> (3 Cotizaciones Evaluadas)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mejor propuesta económica y técnica: Logística & Eventos del Sur S.A.C. por S/ 42,500.00.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Adjudicación Aprobada
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-ab2') && (
          <FlujoActividadCard
            id="paso-ab2"
            metadatos={{
              pasoCodigo: 'Actividad AB-2',
              tipo: 'Logística',
              fase: 'Contratación',
              actividad: 'Generar Orden de Servicio (OCS) y Notificar al Proveedor Adjudicado',
              descripcion:
                'Registro y emisión de la Orden de Servicio en el catálogo SIAF institucional. Notificación electrónica formal al contratista con el cronograma de instalación.',
              responsable: 'Oficina de Abastecimiento',
              recursoRegla: 'Orden de Compra / Servicio (OCS) / SIAF',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Orden de Servicio: <span className="font-mono text-undc-primary font-bold">{numOrden}</span> (S/ 42,500.00)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Proveedor: {proveedor} • Notificado formalmente con constancia de recepción.
                </p>
              </div>
              <button
                type="button"
                disabled={!permOcs.permitido}
                onClick={() => {
                  if (!permOcs.permitido) return;
                  showFeedback(`Orden de Servicio ${numOrden} verificada para ejecución logística.`);
                }}
                className="px-3.5 py-1.5 bg-undc-primary text-white text-xs font-bold rounded-lg flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <FileText className="w-3.5 h-3.5 text-undc-accent" />
                <span>Ver Orden OCS</span>
              </button>
            </div>
            {!permOcs.permitido && <div className="mt-2"><CandadoAccionAlert permiso={permOcs} /></div>}
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-ab3') && (
          <FlujoActividadCard
            id="paso-ab3"
            metadatos={{
              pasoCodigo: 'Actividad AB-3',
              tipo: 'Logística',
              fase: 'Entrega y Recepción',
              actividad: 'Recepción de Bienes / Montaje de Stands y Entrega a la Unidad de Investigación',
              descripcion:
                'Supervisión del ingreso de los 30 stands modulares y equipos multimedia a la Sede Casa Blanca. Firma de la Guía de Remisión y Acta de Entrega con la UI.',
              responsable: 'Oficina de Abastecimiento',
              recursoRegla: 'Guía de Remisión / Acta de Almacén',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Acta de Entrega en Sede: <span className="text-emerald-700 font-bold">30 Módulos de Stands Recibidos</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Inspección técnica conjunta con la Unidad de Investigación concluida con éxito.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Entrega Conforme
              </span>
            </div>
          </FlujoActividadCard>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLUJO EXCLUSIVO DEL ROL: CONTABILIDAD / TESORERÍA (SIAF-SP)                 */}
      {/* ========================================================================= */}
      {(isTesoreria || isGenericLogistica) && (
        <div className="space-y-4">
          {(isResumen || activeStepId === 'paso-tes1') && (
          <FlujoActividadCard
            id="paso-tes1"
            metadatos={{
              pasoCodigo: 'Actividad TES-1',
              tipo: 'Financiero',
              fase: 'SIAF Compromiso',
              actividad: 'Registro del Compromiso Anual y Mensual con Cargo a la Certificación',
              descripcion:
                'Afectación presupuestal en el SIAF-SP vinculando la Orden de Servicio con la meta POI y la Certificación Presupuestaria de OPP.',
              responsable: 'Contabilidad / Tesorería',
              recursoRegla: 'Sistema Integrado de Administración Financiera (SIAF-SP)',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Fase Compromiso Anual: <span className="font-mono text-undc-primary font-bold">EXPEDIENTE SIAF N° 004128</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Monto Comprometido: S/ 42,500.00 • Estado: APROBADO por el MEF.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ Fase Compromiso Aprobada
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-tes2') && (
          <FlujoActividadCard
            id="paso-tes2"
            metadatos={{
              pasoCodigo: 'Actividad TES-2',
              tipo: 'Financiero',
              fase: 'SIAF Devengado',
              actividad: 'Registro de Fase Devengado con Informe de Conformidad Técnica UI',
              descripcion:
                'Recepción del Informe de Conformidad Técnica INF-CONF-UI-004-2026 emitido por la Unidad de Investigación y registro formal del devengado en el SIAF.',
              responsable: 'Contabilidad / Tesorería',
              recursoRegla: 'Informe de Conformidad Técnica / SIAF-SP',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Fase Devengado: <span className="font-mono text-undc-primary font-bold">DEVENGADO APROBADO MEF</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Conformidad de prestación completa. Habilita la emisión del Comprobante de Pago CUT.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ Fase Devengado Aprobada
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-tes3') && (
          <FlujoActividadCard
            id="paso-tes3"
            metadatos={{
              pasoCodigo: 'Actividad TES-3',
              tipo: 'Financiero',
              fase: 'SIAF Girado',
              actividad: 'Emisión de Comprobante de Pago (Cheque o Carta Orden CUT Banco de la Nación)',
              descripcion:
                'Elaboración del comprobante de pago institucional y carta orden con cargo a la Cuenta Única de Tesoro (CUT) del Banco de la Nación.',
              responsable: 'Contabilidad / Tesorería',
              recursoRegla: 'Comprobante de Pago CUT / Banco de la Nación',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <p className="font-bold text-slate-800">
                  Fase Girado: <span className="font-mono text-emerald-700 font-bold">{cutComprobante}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Comprobante de Pago emitido y visado por Tesorería de la Universidad Nacional de Cañete.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                ✓ Girado Oficializado
              </span>
            </div>
          </FlujoActividadCard>
          )}

          {(isResumen || activeStepId === 'paso-tes4') && (
          <FlujoActividadCard
            id="paso-tes4"
            metadatos={{
              pasoCodigo: 'Actividad TES-4',
              tipo: 'Financiero',
              fase: 'SIAF Pagado',
              actividad: 'Confirmación de Abono Electrónico en Cuenta CCI del Proveedor y Liquidación Final',
              descripcion:
                'Transmisión electrónica interbancaria CCI y verificación de abono efectivo en cuenta de Logística & Eventos del Sur S.A.C., cerrando el ciclo de gasto público.',
              responsable: 'Contabilidad / Tesorería',
              recursoRegla: 'Transferencia Interbancaria CCI / Liquidación Financiera',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Estado SIAF Final: <span className="text-emerald-700 font-black">PAGADO (100% Liquidado)</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Abono interbancario confirmado en CCI: 018-000-001234567890-42 • Liquidación FINFO 2026 concluida.
                </p>
              </div>
              <button
                type="button"
                disabled={!permSiaf.permitido}
                onClick={() => {
                  if (!permSiaf.permitido) return;
                  showFeedback('Constancia de abono interbancario y liquidación SIAF verificada.');
                }}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Liquidación SIAF Completa</span>
              </button>
            </div>
            {!permSiaf.permitido && <div className="mt-2"><CandadoAccionAlert permiso={permSiaf} /></div>}
          </FlujoActividadCard>
          )}
        </div>
      )}
    </div>
  );
};
