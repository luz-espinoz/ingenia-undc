import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  DollarSign,
  Truck,
  FileCheck,
  CheckCircle,
  Receipt,
  Download,
  ShieldCheck,
  Send,
  Building,
  CheckCircle2,
  Calendar,
  Layers,
  Award,
  Users,
  Eye,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { Usuario, FeriaFinfoLogistica, RolUsuario } from '../../types';
import { dbService } from '../../services/db';
import { StatusBadge } from '../common/StatusBadge';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { PlanTrabajoForm } from '../finfo/PlanTrabajoForm';
import { EvaluacionCeplanOppPanel } from '../finfo/EvaluacionCeplanOppPanel';
import { ResolucionDecanatoFinfoPanel } from '../finfo/ResolucionDecanatoFinfoPanel';
import { TdrRequerimientoForm } from '../finfo/TdrRequerimientoForm';
import { CotizacionOrdenServicioPanel } from '../finfo/CotizacionOrdenServicioPanel';
import { ConformidadRecepcionUIPanel } from '../finfo/ConformidadRecepcionUIPanel';
import { PagoProveedorSiafPanel } from '../finfo/PagoProveedorSiafPanel';
import { TrazabilidadFinfoTable } from '../finfo/TrazabilidadFinfoTable';
import { SiafProgressBarChart } from '../common/AnalyticsCharts';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';

interface ProcesoFinfoViewProps {
  initialSubseccion?: 'ceplan' | 'siaf' | 'trazabilidad';
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onSwitchUserRole?: (rol: RolUsuario) => void;
}

export const ProcesoFinfoView: React.FC<ProcesoFinfoViewProps> = ({
  initialSubseccion = 'ceplan',
  currentUser,
  onOpenSTDBandeja,
  onSwitchUserRole
}) => {
  const [subseccion, setSubseccion] = useState<'2.1' | '2.2' | 'trazabilidad'>(
    initialSubseccion === 'siaf' ? '2.2' : initialSubseccion === 'trazabilidad' ? 'trazabilidad' : '2.1'
  );

  // Modal de visualización de documentos oficiales
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerTipo, setViewerTipo] = useState<TipoDocumentoOficial>('PLAN_TRABAJO_FINFO');
  const [viewerData, setViewerData] = useState<any>(null);

  // Feedback banner
  const [feedback, setFeedback] = useState<string | null>(null);

  // Recarga en tiempo real
  const [ferias, setFerias] = useState<FeriaFinfoLogistica[]>(dbService.getFeriasFinfo());
  const finfo = ferias[0] || ({} as FeriaFinfoLogistica);

  const refreshData = () => {
    setFerias(dbService.getFeriasFinfo());
  };

  const handleOpenDocument = (tipo: string, data: any, _titulo?: string) => {
    setViewerTipo(tipo as TipoDocumentoOficial);
    setViewerData(data);
    setViewerOpen(true);
  };

  const showToast = (msg: string) => {
    setFeedback(msg);
    refreshData();
    setTimeout(() => setFeedback(null), 5000);
  };

  // Lista de roles institucionales para el simulador rápido
  const rolesSimulador: { rol: RolUsuario; label: string; icon: string; cargo: string }[] = [
    { rol: 'Unidad de Investigación', label: 'Unidad de Inv.', icon: '🔬', cargo: 'Área Usuaria / Coordinación' },
    { rol: 'OPP', label: 'OPP (CEPLAN)', icon: '📊', cargo: 'Ofic. Planif. y Presupuesto' },
    { rol: 'Decanato', label: 'Decanato', icon: '🏛️', cargo: 'Aprobación Resolutiva' },
    { rol: 'DGA', label: 'DGA', icon: '🏢', cargo: 'Dir. General de Administración' },
    { rol: 'Oficina de Abastecimiento', label: 'Abastecimiento', icon: '📦', cargo: 'Cotizaciones y Órdenes' },
    { rol: 'Contabilidad / Tesorería', label: 'Tesorería (SIAF)', icon: '💳', cargo: 'Pagos CUT y Liquidación' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. TOP BANNER INSTITUCIONAL FINFO */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-secondary to-slate-900 rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                PROCESO 2: FERIAS DE INVESTIGACIÓN (FINFO)
              </span>
              <span className="text-xs text-amber-200 font-medium">
                Edición 2026 • Campus Universitario San Luis • Pliego 542 UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {finfo.nombre_feria || 'VII Feria de Investigación y Presentación de Proyectos (FINFO 2026)'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Gestión integral articulada: Formulación de Plan de Trabajo, Evaluación en CEPLAN, Emisión de RD de Decanato, Requerimiento TDR, Cotización de Proveedores RNP, Conformidad Técnica y Fases SIAF-SP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              onClick={() => {
                setSubseccion('trazabilidad');
              }}
              className="px-3.5 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 shadow"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Matriz 10 Actividades</span>
            </button>
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>Bandeja STD FINFO</span>
            </button>
          </div>
        </div>

        {/* 4 Métricas Clave de la Feria */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-xs">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Presupuesto CEPLAN</span>
            <span className="text-base font-black text-white">
              S/ {finfo.presupuesto_ceplan_opp?.monto?.toLocaleString() || '45,200.00'}
            </span>
            <span className="text-[10px] text-slate-300 block truncate">Meta: AOI00014500028</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Resolución Decanal</span>
            <span className="text-xs font-mono font-bold text-white block truncate">
              {finfo.resolucion_decanato || 'RD-N°-0440-2026-UNDC/D'}
            </span>
            <span className="text-[10px] text-emerald-300 block">Aprobada y Notificada</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Orden de Servicio</span>
            <span className="text-xs font-mono font-bold text-white block truncate">
              {finfo.orden_compra_servicio?.numero_orden || 'OCS-2026-001842'}
            </span>
            <span className="text-[10px] text-slate-300 block">S/ {finfo.orden_compra_servicio?.monto?.toLocaleString() || '8,500.00'}</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Estado SIAF-SP</span>
            <span className="text-sm font-black text-emerald-300 block">
              {finfo.estado_pago_siaf || 'DEVENGADO'}
            </span>
            <span className="text-[10px] text-slate-300 block">Expediente N° 00004589</span>
          </div>
        </div>
      </div>

      {/* 2. SELECTOR RÁPIDO DE ROL INTERACTIVO (SIMULADOR DE FLUJO INSTITUCIONAL) */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-undc-primary" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              Simulador de Rol Institucional FINFO (Pruebas End-to-End):
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Rol actual actuando: <strong className="text-undc-primary">{currentUser.rol}</strong> ({currentUser.nombre})
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {rolesSimulador.map(r => {
            const isActive = currentUser.rol === r.rol;
            return (
              <button
                key={r.rol}
                onClick={() => {
                  if (onSwitchUserRole) {
                    onSwitchUserRole(r.rol);
                  }
                }}
                className={`p-2 rounded-xl text-left transition-all border ${
                  isActive
                    ? 'bg-undc-primary text-white border-undc-primary shadow-sm font-bold scale-[1.02]'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">{r.icon}</span>
                  <span className="text-xs font-bold truncate">{r.label}</span>
                </div>
                <div className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-amber-200' : 'text-slate-500'}`}>
                  {r.cargo}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <TurnoEstadoBanner currentUser={currentUser} feria={finfo} />

      {/* Alerta de feedback */}
      {feedback && (
        <div className="p-3.5 bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs font-bold rounded-xl flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 text-[11px]"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Barras de Progreso Financiero SIAF-SP */}
      <SiafProgressBarChart feria={finfo} />

      {/* 3. PESTAÑAS DE NAVEGACIÓN SUBPROCESOS 2.1 vs 2.2 vs TRAZABILIDAD */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          onClick={() => setSubseccion('2.1')}
          className={`px-4 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 ${
            subseccion === '2.1'
              ? 'bg-undc-primary text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <DollarSign className="w-4 h-4 text-undc-accent" />
          <span>Subproceso 2.1: Planificación y Presupuesto CEPLAN (Act. 1 a 5)</span>
        </button>

        <button
          onClick={() => setSubseccion('2.2')}
          className={`px-4 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 ${
            subseccion === '2.2'
              ? 'bg-undc-primary text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Truck className="w-4 h-4 text-emerald-400" />
          <span>Subproceso 2.2: Adquisición Logística y SIAF (Act. 6 a 10)</span>
        </button>

        <button
          onClick={() => setSubseccion('trazabilidad')}
          className={`px-4 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 ${
            subseccion === 'trazabilidad'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-amber-400" />
          <span>Matriz de Trazabilidad Regulatoria (10 Actividades)</span>
        </button>
      </div>

      {/* 4. CONTENIDO: SUBPROCESO 2.1 (ACTIVIDADES 1 A 5) */}
      {subseccion === '2.1' && (
        <div className="space-y-6">
          {/* Actividades 1 y 2: Elaboración del Plan y Derivación a Decanato (Unidad de Investigación) */}
          <PlanTrabajoForm
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />

          {/* Actividad 3: Evaluación de Disponibilidad Presupuestal en CEPLAN (OPP) */}
          <EvaluacionCeplanOppPanel
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />

          {/* Actividades 4 y 5: Emisión de Resolución Decanal y Ejecución del Evento */}
          <ResolucionDecanatoFinfoPanel
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />
        </div>
      )}

      {/* 5. CONTENIDO: SUBPROCESO 2.2 (ACTIVIDADES 6 A 10) */}
      {subseccion === '2.2' && (
        <div className="space-y-6">
          {/* Actividades 6 y 7: Requerimiento Logístico TDR y Trámite Decanato / DGA */}
          <TdrRequerimientoForm
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />

          {/* Actividad 8: Cotización de Proveedores RNP y Emisión de Orden de Servicio (Abastecimiento) */}
          <CotizacionOrdenServicioPanel
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />

          {/* Actividad 9: Conformidad de Recepción Logística in situ (Unidad de Investigación) */}
          <ConformidadRecepcionUIPanel
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />

          {/* Actividad 10: Procesar Pago al Proveedor en las 4 Fases SIAF-SP (Contabilidad / Tesorería) */}
          <PagoProveedorSiafPanel
            feria={finfo}
            currentUser={currentUser}
            onOpenDocumentModal={handleOpenDocument}
            onUpdate={refreshData}
          />
        </div>
      )}

      {/* 6. CONTENIDO: MATRIZ DE TRAZABILIDAD REGULATORIA (10 ACTIVIDADES) */}
      {subseccion === 'trazabilidad' && (
        <TrazabilidadFinfoTable
          feria={finfo}
          onViewDocument={handleOpenDocument}
          onNavigateToSubseccion={(sub, _actNum) => setSubseccion(sub)}
        />
      )}

      {/* VISOR MODAL DE DOCUMENTOS OFICIALES FINFO */}
      {viewerOpen && viewerData && (
        <DocumentViewerModal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          tipo={viewerTipo}
          data={viewerData}
        />
      )}
    </div>
  );
};
