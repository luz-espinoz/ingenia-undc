import React, { useState, useEffect } from 'react';
import {
  Inbox,
  FileCheck,
  Send,
  CheckCircle,
  Clock,
  Search,
  Building,
  ArrowRight,
  Download,
  Eye,
  FileText,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { DashboardKpiGrid } from '../common/AnalyticsCharts';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { AdminBandejaPendientes } from './AdminBandejaPendientes';
import { emitAppToast } from '../common/ToastContainer';

interface MesaPartesDashboardProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

export const MesaPartesDashboard: React.FC<MesaPartesDashboardProps> = ({
  currentUser,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
    });
    return () => unsub();
  }, []);

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const [selectedExpId, setSelectedExpId] = useState(expedientes[0]?.id || '');
  const [tipoTramite, setTipoTramite] = useState<'A1_ASESOR' | 'FUT_JURADO' | 'SOLICITUD_REPOSITORIO'>('A1_ASESOR');
  const [codigoSTD, setCodigoSTD] = useState('STD-2026-00418');
  const [remitente, setRemitente] = useState('Bach. Carlos Alberto Mendoza Vega');
  const [asunto, setAsunto] = useState('Ingreso de FUT y Formato A1 para Solicitud de Designación de Asesor');
  const [observaciones, setObservaciones] = useState('Requisitos formales completos (FUT visado, DNI, Formato A1 con tema propuesto).');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedExp = expedientes.find(e => e.id === selectedExpId) || expedientes[0];

  const handleTipoTramiteChange = (tipo: 'A1_ASESOR' | 'FUT_JURADO' | 'SOLICITUD_REPOSITORIO') => {
    setTipoTramite(tipo);
    if (tipo === 'A1_ASESOR') {
      setAsunto('Ingreso de FUT y Formato A1 para Solicitud de Designación de Asesor');
      setObservaciones('Requisitos formales completos: Formato A1 firmado con propuesta de tema de tesis.');
    } else if (tipo === 'FUT_JURADO') {
      setAsunto('Ingreso de FUT para Solicitud de Terna y Aprobación de Jurados Evaluadores');
      setObservaciones('FUT adjuntando ejemplar del proyecto validado por el asesor.');
    } else {
      setAsunto('Ingreso de Solicitud de Publicación en Repositorio Institucional y Emisión de Constancia');
      setObservaciones('Expediente de sustentación aprobado, hoja de conformidad firmada y CD con metadatos.');
    }
  };

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    emitAppToast({ title: 'Mesa de Partes STD', message: msg, variant: 'success' });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleDerivarAUnidad = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipoTramite === 'A1_ASESOR') {
      const check = validarPermisoYPrecondicion('E1_DERIVAR_STD', currentUser.rol, selectedExp);
      if (!check.permitido) {
        alert(check.motivo);
        return;
      }
      try {
        dbService.derivarExpedienteSTD(selectedExp.id, 'Mesa de Partes (STD)', 'Unidad de Investigación', observaciones);
        showFeedback(`Expediente ${codigoSTD} derivado exitosamente a la Unidad de Investigación vía STD.`);
        return;
      } catch (err: any) {
        alert(err.message);
        return;
      }
    }

    dbService.agregarNotificacion({
      expediente_id: selectedExp.id,
      codigo_std: codigoSTD,
      origen_rol: 'Mesa de Partes (STD)',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'FUT',
      canal: 'Ambos',
      asunto: `${asunto} (${codigoSTD})`,
      mensaje: `Mesa de Partes ha recepcionado y derivado formalmente el expediente ${codigoSTD} remitido por ${remitente}. Requisitos verificados y conforme.`,
      leido: false,
      prioridad: 'ALTA'
    });

    showFeedback(`Expediente ${codigoSTD} derivado exitosamente a la Unidad de Investigación vía STD.`);
  };

  return (
    <div className="space-y-6 pt-1">
      {/* Banner Principal Mesa de Partes */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <Inbox className="w-3.5 h-3.5" />
                Flujo de Trabajo: Mesa de Partes (STD)
              </span>
              <span className="text-xs text-blue-200">
                Puerta de Entrada y Derivación Documentaria Institucional
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Recepción de Solicitudes (Formato A1, FUT, Repositorio), Foliación y Derivación Oficial con Código STD
            </p>
          </div>

          <button
            onClick={onOpenSTDBandeja}
            className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Inbox className="w-4 h-4 text-undc-accent" />
            <span>Bandeja Central STD</span>
          </button>
        </div>
      </div>

      <TurnoEstadoBanner currentUser={currentUser} expediente={selectedExp} />

      {!isResumen && (
        <div className="flex items-center justify-between gap-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectStepId?.('resumen')}
              className="text-slate-600 dark:text-slate-300 hover:text-undc-primary font-bold flex items-center gap-1"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ver Trámites Pendientes</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-mono font-black text-undc-primary bg-blue-50 px-2 py-0.5 rounded">MP1</span>
            <span className="font-bold">Derivación a Unidad (STD)</span>
          </div>
        </div>
      )}

      {isResumen && (
        <>
          <AdminBandejaPendientes currentUser={currentUser} onOpenSTDBandeja={onOpenSTDBandeja} />

          <DashboardKpiGrid
            items={[
              { label: 'Expedientes en STD', value: expedientes.length, sublabel: 'Foliados en Sistema', tone: 'primary' },
              { label: 'Registro Activo', value: codigoSTD, sublabel: 'Mesa de Partes Virtual', tone: 'emerald' },
              { label: 'Tipo de Trámite', value: tipoTramite, sublabel: 'FUT / Formato A1 / Repo', tone: 'amber' },
              { label: 'Ventanilla Única', value: 'ONLINE', sublabel: 'Derivación Inmediata UI', tone: 'emerald' }
            ]}
          />
        </>
      )}

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in shadow-xs">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ACTIVIDAD MP1: Derivar Solicitud a la Unidad de Investigación */}
      <div className="space-y-4">
        <FlujoActividadCard
          id="actividad-mp1"
          metadatos={{
            pasoCodigo: 'Actividad MP1',
            tipo: 'Gestión',
            fase: 'Tramitación',
            actividad: 'Derivar solicitud a la Unidad de Investigación (Formato A1, FUT o Repositorio)',
            descripcion:
              'Recibe el expediente del tesista (Formato A1 de asesor, FUT de jurado o solicitud de repositorio) y lo traslada con 1 clic a la Unidad de Investigación vía Sistema de Trámite Documentario (STD).',
            responsable: 'Mesa de Partes (STD)',
            recursoRegla: 'Sistema de Trámite Documentario (STD)',
            estado: 'EN_CURSO'
          }}
        >
          <form onSubmit={handleDerivarAUnidad} className="space-y-4">
            {/* 1. Selector de Tipo de Documento */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                1. Seleccionar Tipo de Trámite Entrante:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleTipoTramiteChange('A1_ASESOR')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    tipoTramite === 'A1_ASESOR'
                      ? 'bg-blue-50 border-undc-primary text-undc-primary font-bold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">1. Formato A1 de Asesor</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Etapa 1: Solicitud Asesor y Coasesor</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleTipoTramiteChange('FUT_JURADO')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    tipoTramite === 'FUT_JURADO'
                      ? 'bg-blue-50 border-undc-primary text-undc-primary font-bold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">2. FUT de Jurado Evaluador</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Etapa 2: Terna y Dictamen de Proyecto</p>
                </button>

                <button
                  type="button"
                  onClick={() => handleTipoTramiteChange('SOLICITUD_REPOSITORIO')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    tipoTramite === 'SOLICITUD_REPOSITORIO'
                      ? 'bg-blue-50 border-undc-primary text-undc-primary font-bold shadow-xs'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">3. Solicitud de Repositorio</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Etapa 7: Cierre y ALICIA/RENATI</p>
                </button>
              </div>
            </div>

            {/* 2. Metadatos del Expediente */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Código Generado en el STD:
                </label>
                <input
                  type="text"
                  required
                  value={codigoSTD}
                  onChange={e => setCodigoSTD(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-undc-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tesista / Remitente:
                </label>
                <input
                  type="text"
                  required
                  value={remitente}
                  onChange={e => setRemitente(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Asunto Oficial:
                </label>
                <input
                  type="text"
                  required
                  value={asunto}
                  onChange={e => setAsunto(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observaciones de Mesa de Partes:
                </label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={e => setObservaciones(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all"
              >
                <Send className="w-4 h-4 text-undc-accent" />
                <span>Derivar a la Unidad de Investigación vía STD</span>
              </button>
            </div>
          </form>
        </FlujoActividadCard>
      </div>
    </div>
  );
};
