import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Award,
  Globe,
  Sparkles,
  CheckCircle,
  FileText,
  User,
  Building,
  RefreshCw,
  Eye,
  Info,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { SolicitudInclusionRepositorioPanel } from './SolicitudInclusionRepositorioPanel';
import { BibliotecaCentralPublicacionPanel } from './BibliotecaCentralPublicacionPanel';
import { ConstanciaEntregaFinalPanel } from './ConstanciaEntregaFinalPanel';
import { TrazabilidadEtapa7Table } from './TrazabilidadEtapa7Table';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';

interface Etapa7WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
}

export const Etapa7Workflow: React.FC<Etapa7WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(dbService.getExpedientes());
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>('exp-undc-2026-002');

  // Document Viewer Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTipo, setModalTipo] = useState<TipoDocumentoOficial>('CONSTANCIA_REPOSITORIO');
  const [modalData, setModalData] = useState<any>(null);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
    });
    return unsub;
  }, []);

  // Filter or prioritize expedientes in Etapa 6 or 7
  const activeExpediente = expedientes.find(e => e.id === selectedExpedienteId) ||
    expedientes.find(e => e.etapa_actual === 7) ||
    expedientes[0];

  const handleOpenDocModal = (tipo: TipoDocumentoOficial, data: any) => {
    setModalTipo(tipo);
    setModalData(data);
    setModalOpen(true);
  };

  const isCulminado = activeExpediente.estado_expediente === 'CONCLUIDO';
  const repoEmitido = !!activeExpediente.constancia_repositorio_data;

  const effectiveUser: Usuario = currentUser;

  return (
    <div className="space-y-6">
      {/* Etapa 7 Institutional Hero Banner */}
      <div className="bg-gradient-to-r from-undc-primary via-blue-900 to-undc-secondary rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-undc-accent text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                PROCESO 1: CULMINACIÓN REGULATORIA (ETAPA 7 DE 7)
              </span>
              <span className="text-xs text-blue-200">
                Directiva SUNEDU / RENATI • Red Nacional ALICIA CONCYTEC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-serif mt-1 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-undc-accent" />
              Etapa 7: Publicación en Repositorio y Cierre del Trámite
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
              Depósito digital del ejemplar definitivo con Hoja de Conformidad visada, asignación de identificador Handle URI y DOI institucional por Biblioteca Central, y emisión de la Constancia de Entrega Final para expedición del Diploma de Grado.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenSTDBandeja}
              className="w-full sm:w-auto px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center justify-center gap-2"
            >
              <Building className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD Notificaciones</span>
            </button>
          </div>
        </div>

        {/* Barra de progreso de la titulación: 100% */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-300">Progreso del Proceso de Titulación:</span>
            <span className="font-mono font-black text-undc-accent text-sm">
              {isCulminado ? '100% — CONCLUIDO' : repoEmitido ? '95% — EN CIERRE' : '88% — REPOSITORIO'}
            </span>
          </div>

          {/* Selector de Expedientes para Pruebas */}
          <div className="flex items-center gap-2 bg-slate-950/40 px-3 py-1.5 rounded-xl border border-white/10">
            <span className="text-[11px] text-slate-300 font-semibold">Expediente:</span>
            <select
              value={activeExpediente.id}
              onChange={e => setSelectedExpedienteId(e.target.value)}
              className="bg-transparent text-white font-mono font-bold text-xs focus:outline-none cursor-pointer"
            >
              {expedientes.map(exp => (
                <option key={exp.id} value={exp.id} className="text-slate-900 bg-white">
                  {exp.codigo_std} — {exp.tesista_nombre.split(' ')[0]} {exp.tesista_nombre.split(' ')[1]} ({exp.estado_expediente})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Banner de Turno y Responsable Actual */}
      <TurnoEstadoBanner currentUser={effectiveUser} expediente={activeExpediente} />

      {/* Actividad 7.1: Solicitar Inclusión en Repositorio (Tesista) */}
      <SolicitudInclusionRepositorioPanel
        expediente={activeExpediente}
        currentUser={effectiveUser}
        onOpenDocumentModal={handleOpenDocModal}
        onSuccess={() => setExpedientes(dbService.getExpedientes())}
      />

      {/* Actividad 7.2: Derivación a Biblioteca y Emisión de Constancia de Repositorio (Biblioteca Central) */}
      <BibliotecaCentralPublicacionPanel
        expediente={activeExpediente}
        currentUser={effectiveUser}
        onOpenDocumentModal={handleOpenDocModal}
        onSuccess={() => setExpedientes(dbService.getExpedientes())}
      />

      {/* Actividad 7.3: Emisión de Constancia de Entrega y Cierre Definitivo (Unidad de Investigación) */}
      <ConstanciaEntregaFinalPanel
        expediente={activeExpediente}
        currentUser={effectiveUser}
        onOpenDocumentModal={handleOpenDocModal}
        onSuccess={() => setExpedientes(dbService.getExpedientes())}
      />

      {/* Tabla de Trazabilidad Regulatoria de la Etapa 7 */}
      <TrazabilidadEtapa7Table
        expediente={activeExpediente}
        onOpenDocumentModal={handleOpenDocModal}
      />

      {/* Modal Institucional de Documentos Oficiales */}
      <DocumentViewerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        tipo={modalTipo}
        data={modalData}
      />
    </div>
  );
};

