import React from 'react';
import {
  FileText,
  Users,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { EtapaTitulacion, Usuario } from '../../types';
import { ETAPAS_TITULACION } from '../../data/initialData';
import { dbService } from '../../services/db';
import { StatusBadge } from '../common/StatusBadge';
import { Etapa1Workflow } from '../etapa1/Etapa1Workflow';
import { Etapa2Workflow } from '../etapa2/Etapa2Workflow';
import { Etapa3Workflow } from '../etapa3/Etapa3Workflow';
import { Etapa4Workflow } from '../etapa4/Etapa4Workflow';
import { Etapa5Workflow } from '../etapa5/Etapa5Workflow';
import { Etapa6Workflow } from '../etapa6/Etapa6Workflow';
import { Etapa7Workflow } from '../etapa7/Etapa7Workflow';
import { BibliotecaDashboard } from '../dashboards/BibliotecaDashboard';
import { GobernanzaSimilitudEticaPanel } from '../common/GobernanzaSimilitudEticaPanel';

interface ProcesoTitulacionViewProps {
  etapaNumero: EtapaTitulacion;
  onSelectEtapa: (etapa: EtapaTitulacion) => void;
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
}

export const ProcesoTitulacionView: React.FC<ProcesoTitulacionViewProps> = ({
  etapaNumero,
  onSelectEtapa,
  currentUser,
  onOpenSTDBandeja
}) => {
  const infoEtapa = ETAPAS_TITULACION.find(e => e.numero === etapaNumero) || ETAPAS_TITULACION[0];
  const expedientes = dbService.getExpedientes();
  const expedientesEnEstaEtapa = expedientes.filter(e => e.etapa_actual === etapaNumero);

  const activeId = localStorage.getItem('gedipi_active_exp_id');
  const activeExp = expedientes.find(e => e.id === activeId) || expedientes[0];

  if (etapaNumero === 1) {
    return (
      <div className="space-y-6">
        <Etapa1Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa2={() => onSelectEtapa(2)}
        />
      </div>
    );
  }

  if (etapaNumero === 2) {
    return (
      <div className="space-y-6">
        <Etapa2Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa3={() => onSelectEtapa(3)}
        />
        {activeExp && <GobernanzaSimilitudEticaPanel expediente={activeExp} currentUser={currentUser} />}
      </div>
    );
  }

  if (etapaNumero === 3) {
    return (
      <div className="space-y-6">
        <Etapa3Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa4={() => onSelectEtapa(4)}
        />
        {activeExp && <GobernanzaSimilitudEticaPanel expediente={activeExp} currentUser={currentUser} />}
      </div>
    );
  }

  if (etapaNumero === 4) {
    return (
      <div className="space-y-6">
        <Etapa4Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa5={() => onSelectEtapa(5)}
        />
        {activeExp && <GobernanzaSimilitudEticaPanel expediente={activeExp} currentUser={currentUser} />}
      </div>
    );
  }

  if (etapaNumero === 5) {
    return (
      <div className="space-y-6">
        <Etapa5Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa6={() => onSelectEtapa(6)}
        />
        {activeExp && <GobernanzaSimilitudEticaPanel expediente={activeExp} currentUser={currentUser} />}
      </div>
    );
  }

  if (etapaNumero === 6) {
    return (
      <div className="space-y-6">
        <Etapa6Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
          onAdvanceToEtapa7={() => onSelectEtapa(7)}
        />
      </div>
    );
  }

  if (etapaNumero === 7) {
    if (currentUser.rol === 'Biblioteca Central') {
      return <BibliotecaDashboard currentUser={currentUser} onOpenSTDBandeja={onOpenSTDBandeja} />;
    }
    return (
      <div className="space-y-6">
        <Etapa7Workflow
          currentUser={currentUser}
          onOpenSTDBandeja={onOpenSTDBandeja}
        />
        {activeExp && <GobernanzaSimilitudEticaPanel expediente={activeExp} currentUser={currentUser} />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Etapa Banner */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                PROCESO 1: GESTIÓN DE TITULACIÓN
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              {infoEtapa.titulo}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-2xl leading-relaxed">
              {infoEtapa.descripcion}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all"
            >
              Consultar en STD
            </button>
          </div>
        </div>
      </div>

      {/* Selector de pestañas de las 7 etapas */}
      <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
        {ETAPAS_TITULACION.map(e => {
          const isActive = e.numero === etapaNumero;
          return (
            <button
              key={e.numero}
              onClick={() => onSelectEtapa(e.numero)}
              className={`px-3 py-2 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-2 ${
                isActive
                  ? 'bg-undc-primary text-white shadow-md ring-2 ring-undc-accent'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  isActive ? 'bg-undc-accent text-slate-950 font-black' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {e.numero}
              </span>
              <span>{e.titulo.split(':')[1]}</span>
            </button>
          );
        })}
      </div>

      {/* Grid: Documentos Clave y Responsables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Documentos clave */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-undc-primary" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Documentos Clave y Formatos Requeridos
            </h4>
          </div>
          <div className="space-y-2">
            {infoEtapa.documentosClave.map((doc, idx) => (
              <div key={idx} className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{doc}</span>
                <span className="text-[10px] text-undc-secondary bg-blue-50 px-2 py-0.5 rounded font-bold">
                  Obligatorio
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actores Responsables */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-undc-primary" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Actores y Unidades Responsables
            </h4>
          </div>
          <div className="space-y-2">
            {infoEtapa.responsables.map((resp, idx) => (
              <div key={idx} className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{resp}</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">
                  Competencia Asignada
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expedientes en esta Etapa */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b pb-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Expedientes Activos en {infoEtapa.titulo}
            </h3>
            <p className="text-xs text-slate-500">
              Seguimiento nominal de tesistas y trámites asociados
            </p>
          </div>
          <span className="text-xs font-bold bg-blue-50 text-undc-primary px-3 py-1 rounded-full">
            {expedientesEnEstaEtapa.length} en trámite
          </span>
        </div>

        {expedientesEnEstaEtapa.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <AlertCircle className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-medium">No hay expedientes actualmente en esta etapa</p>
            <p className="text-xs text-slate-400 mt-1">
              Seleccione otra etapa del stepper superior para explorar los expedientes
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {expedientesEnEstaEtapa.map(exp => (
              <div key={exp.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold bg-undc-primary text-white px-2 py-0.5 rounded">
                      {exp.codigo_std}
                    </span>
                    <span className="font-semibold text-slate-700">{exp.tesista_nombre}</span>
                  </div>
                  <StatusBadge status={exp.estado_expediente} size="sm" />
                </div>

                <p className="font-bold text-slate-900 text-sm leading-snug">
                  {exp.titulo}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">Asesor</span>
                    <span className="font-semibold">{exp.asesor_nombre}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">Escuela Profesional</span>
                    <span>{exp.escuela_profesional}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">Antiplagio INGENIA UNDC</span>
                    <span className="font-bold text-emerald-600">{exp.validacion_bot_duplicidad.similitud_porcentaje}% Similitud</span>
                  </div>
                </div>

                {exp.comentarios_recientes && (
                  <div className="p-2 bg-blue-50/60 rounded border border-blue-100 text-[11px] text-slate-700">
                    <strong>Último Proveído / Avance:</strong> {exp.comentarios_recientes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
