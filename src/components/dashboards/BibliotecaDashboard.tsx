import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle,
  FileCheck,
  Send,
  ExternalLink,
  ShieldCheck,
  Download,
  Inbox,
  Award,
  ArrowLeft,
  ArrowRight,
  LayoutDashboard
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion, SustentacionesYCierre } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { FlujoActividadCard } from '../common/FlujoActividadCard';
import { DashboardKpiGrid } from '../common/AnalyticsCharts';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';
import { AdminBandejaPendientes } from './AdminBandejaPendientes';

interface BibliotecaDashboardProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

const STEPS_BIBLIOTECA = [
  { id: 'paso-b1', codigo: 'B1', titulo: 'Revisión de Metadatos y Formato' },
  { id: 'paso-b2', codigo: 'B2', titulo: 'Publicación en Repositorio (Handle/DOI)' },
  { id: 'paso-b3', codigo: 'B3', titulo: 'Expedir Constancia de Repositorio' }
];

export const BibliotecaDashboard: React.FC<BibliotecaDashboardProps> = ({
  currentUser,
  onOpenSTDBandeja,
  activeStepId,
  onSelectStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [selectedExp, setSelectedExp] = useState<ExpedienteTitulacion>(expedientes[0]);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      const fresh = dbService.getExpedientes();
      setExpedientes(fresh);
      setSelectedExp(prev => fresh.find(e => e.id === prev?.id) || fresh[0]);
    });
    return () => unsub();
  }, []);
  const [handleUrl, setHandleUrl] = useState('https://repositorio.undc.edu.pe/handle/undc/10482');
  const [doi, setDoi] = useState('10.21704/undc.inv.2026.042');
  const [codigoConstancia, setCodigoConstancia] = useState('CONST-REPO-2026-0089');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handlePublicarYEmitirConstancia = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validarPermisoYPrecondicion('E7_PUBLICAR_REPOSITORIO_BIBLIOTECA', currentUser.rol, selectedExp);
    if (!check.permitido) {
      alert(check.motivo);
      return;
    }

    const sustentacion = dbService.getSustentacionByExpediente(selectedExp.id);
    if (sustentacion) {
      const updatedSus: SustentacionesYCierre = {
        ...sustentacion,
        constancia_repositorio_url: `/docs/constancias/${codigoConstancia}.pdf`
      };
      dbService.updateSustentacion(updatedSus);
    }

    dbService.agregarNotificacion({
      expediente_id: selectedExp.id,
      codigo_std: selectedExp.codigo_std,
      origen_rol: 'Biblioteca Central',
      origen_nombre: currentUser.nombre,
      destino_rol: 'Unidad de Investigación',
      tipo_documento: 'OFICIO',
      canal: 'Ambos',
      asunto: `Constancia de Repositorio Digital Emitida: ${selectedExp.codigo_std}`,
      mensaje: `La Biblioteca Central certifica la publicación de la tesis en ALICIA/RENATI (Handle: ${handleUrl}, DOI: ${doi}). Constancia oficial ${codigoConstancia} adjunta.`,
      leido: false,
      prioridad: 'ALTA'
    });

    showFeedback(`Constancia ${codigoConstancia} expedida y notificada a la Unidad de Investigación.`);
  };

  const isResumen = !activeStepId || activeStepId === 'resumen';
  const activeIndex = STEPS_BIBLIOTECA.findIndex(s => s.id === activeStepId);
  const currentStep = activeIndex >= 0 ? STEPS_BIBLIOTECA[activeIndex] : STEPS_BIBLIOTECA[0];
  const prevStep = activeIndex > 0 ? STEPS_BIBLIOTECA[activeIndex - 1] : null;
  const nextStep = activeIndex >= 0 && activeIndex < STEPS_BIBLIOTECA.length - 1 ? STEPS_BIBLIOTECA[activeIndex + 1] : null;

  const navigateTo = (stepId: string | null) => {
    if (onSelectStepId) {
      onSelectStepId(stepId);
    }
  };

  const renderBottomNavigationBar = () => (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm mt-5">
      <button
        disabled={!prevStep}
        onClick={() => prevStep && navigateTo(prevStep.id)}
        className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-300"
      >
        <ArrowLeft className="w-4 h-4 text-undc-primary" />
        <span>Anterior: {prevStep ? `${prevStep.codigo} ${prevStep.titulo}` : 'Inicio'}</span>
      </button>

      <button
        onClick={() => navigateTo('resumen')}
        className="w-full sm:w-auto px-4 py-2.5 bg-undc-accent/20 hover:bg-undc-accent/30 text-slate-950 border border-undc-accent/50 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition-all shadow-xs"
      >
        <LayoutDashboard className="w-4 h-4 text-slate-950" />
        <span>Ver Todos los Módulos</span>
      </button>

      <button
        disabled={!nextStep}
        onClick={() => nextStep && navigateTo(nextStep.id)}
        className="w-full sm:w-auto px-4 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm"
      >
        <span>Siguiente: {nextStep ? `${nextStep.codigo} ${nextStep.titulo}` : 'Fin'}</span>
        <ArrowRight className="w-4 h-4 text-undc-accent" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 pt-1">
      {/* Banner Principal Biblioteca */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <BookOpen className="w-3.5 h-3.5" />
                Flujo de Trabajo: Biblioteca Central (3 Actividades Secuenciales)
              </span>
              <span className="text-xs text-blue-200">
                Repositorio Institucional ALICIA / RENATI - SUNEDU
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {currentUser.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Revisión de Metadatos, Publicación en Repositorio Institucional y Emisión de Constancia Oficial de Depósito
            </p>
          </div>

          <button
            onClick={onOpenSTDBandeja}
            className="px-3.5 py-2 bg-undc-secondary hover:bg-undc-secondary/90 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5 shadow-xs"
          >
            <Inbox className="w-4 h-4 text-undc-accent" />
            <span>Bandeja STD</span>
          </button>
        </div>
      </div>

      <TurnoEstadoBanner currentUser={currentUser} expediente={selectedExp} />

      {isResumen && (
        <>
          <AdminBandejaPendientes currentUser={currentUser} onOpenSTDBandeja={onOpenSTDBandeja} />

          <DashboardKpiGrid
            items={[
              { label: 'Tesis en Validación', value: selectedExp.codigo_std, sublabel: selectedExp.tesista_nombre, tone: 'primary' },
              { label: 'Identificador DOI', value: doi, sublabel: 'Registro Institucional UNDC', tone: 'emerald' },
              { label: 'Constancia Repo', value: codigoConstancia, sublabel: 'Directiva ALICIA / RENATI', tone: 'amber' },
              { label: 'Metadatos Dublin Core', value: 'CONFORME', sublabel: 'Acceso Abierto PDF/A', tone: 'emerald' }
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

      {/* Header contextual si hay paso activo */}
      {!isResumen && (
        <div className="flex items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => navigateTo('resumen')}
              className="text-slate-500 hover:text-undc-primary font-bold flex items-center gap-1 flex-shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Ver Todo</span>
            </button>
            <span className="text-slate-300">/</span>
            <span className="font-mono font-black text-undc-primary bg-blue-50 px-2 py-0.5 rounded flex-shrink-0">
              {currentStep.codigo}
            </span>
            <span className="font-bold text-slate-800 truncate">
              {currentStep.titulo}
            </span>
          </div>

          <button
            onClick={() => navigateTo('resumen')}
            className="px-2.5 py-1 text-[11px] font-bold text-undc-primary hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 flex-shrink-0"
          >
            <LayoutDashboard className="w-3 h-3 text-undc-accent" />
            <span>Ver todos los módulos</span>
          </button>
        </div>
      )}

      {/* LÍNEA DE FLUJO DE 3 ACTIVIDADES DE BIBLIOTECA */}
      <div className="space-y-4">
        {/* ========================================================================= */}
        {/* PASO B1: Revisión de Metadatos y Formato APA/IEEE */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-b1') && (
          <FlujoActividadCard
            id="paso-b1"
            metadatos={{
              pasoCodigo: 'Paso B1',
              tipo: 'Gestión',
              fase: 'Revisión de Metadatos',
              actividad: 'Revisión de Metadatos y Formato APA/IEEE',
              descripcion:
                'Control de calidad documental: estructura según norma APA/IEEE, resumen bilingüe (español/inglés), palabras clave normalizadas y verificación de la firma de los 3 jurados en la Hoja de Conformidad.',
              responsable: 'Biblioteca Central',
              recursoRegla: 'Directiva de Repositorio Digital UNDC / ALICIA',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Tesista: {selectedExp.tesista_nombre} • Título: <span className="font-semibold text-slate-700">{selectedExp.titulo}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Hoja de Levantamiento de Observaciones: <strong className="text-emerald-700">Conforme (Firmada por los 3 jurados)</strong>
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                ✓ Metadatos Validados
              </span>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO B2: Asignar Identificador Persistente / Handle / DOI */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-b2') && (
          <FlujoActividadCard
            id="paso-b2"
            metadatos={{
              pasoCodigo: 'Paso B2',
              tipo: 'Gestión',
              fase: 'Publicación',
              actividad: 'Asignar Identificador Persistente / Handle / DOI e Inclusión en Repositorio',
              descripcion:
                'Publicación digital en DSpace institucional. Se asigna URI persistente institucional y DOI para su interoperabilidad y cosecha automática por ALICIA y RENATI-SUNEDU.',
              responsable: 'Biblioteca Central',
              recursoRegla: 'Repositorio Digital UNDC / Servidor DSpace',
              estado: 'COMPLETADO'
            }}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Handle Persistente URI:</label>
                  <input
                    type="text"
                    value={handleUrl}
                    onChange={e => setHandleUrl(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-undc-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Identificador DOI:</label>
                  <input
                    type="text"
                    value={doi}
                    onChange={e => setDoi(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-emerald-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-500">
                  Protocolo OAI-PMH: <span className="font-mono text-slate-800">oai:repositorio.undc.edu.pe:undc/10482</span>
                </span>
                <a
                  href={handleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-undc-primary text-xs font-bold rounded-lg border border-blue-300 flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Probar Enlace en Repositorio</span>
                </a>
              </div>
            </div>
          </FlujoActividadCard>
        )}

        {/* ========================================================================= */}
        {/* PASO B3: Expedir Constancia de Repositorio Institucional (ALICIA) */}
        {/* ========================================================================= */}
        {(isResumen || activeStepId === 'paso-b3') && (
          <FlujoActividadCard
            id="paso-b3"
            metadatos={{
              pasoCodigo: 'Paso B3',
              tipo: 'Gestión',
              fase: 'Certificación',
              actividad: 'Expedir Constancia de Repositorio Institucional (ALICIA / RENATI)',
              descripcion:
                'Emisión de la Constancia oficial con código QR y firma digital del Coordinador del Repositorio, remitiéndose a la Unidad de Investigación para habilitar la entrega de título.',
              responsable: 'Biblioteca Central',
              recursoRegla: 'Constancia Oficial de Repositorio',
              estado: 'COMPLETADO'
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Código de Constancia: <span className="font-mono text-undc-primary font-bold">{codigoConstancia}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Documento acreditativo oficial conforme al Reglamento de Grados y Títulos de la UNDC.
                </p>
              </div>
              <button
                onClick={handlePublicarYEmitirConstancia}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Expedir y Notificar Constancia</span>
              </button>
            </div>
          </FlujoActividadCard>
        )}

        {!isResumen && renderBottomNavigationBar()}
      </div>
    </div>
  );
};
