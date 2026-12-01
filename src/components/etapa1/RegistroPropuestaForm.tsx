import React, { useState } from 'react';
import {
  FileText,
  Save,
  CheckCircle,
  ArrowRight,
  Sparkles,
  BookOpen,
  Info
} from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';
import { LINEAS_INVESTIGACION_UNDC } from '../../data/docentesCatalog';
import { BotDuplicidadEngine } from './BotDuplicidadEngine';
import { dbService } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface RegistroPropuestaFormProps {
  expediente: ExpedienteTitulacion;
  onAdvanceToStep4: () => void;
}

export const RegistroPropuestaForm: React.FC<RegistroPropuestaFormProps> = ({
  expediente,
  onAdvanceToStep4
}) => {
  const [lineaId, setLineaId] = useState(
    LINEAS_INVESTIGACION_UNDC[0]?.id || 'lin-01'
  );
  const selectedLineaObj = LINEAS_INVESTIGACION_UNDC.find(l => l.id === lineaId);

  const [sublinea, setSublinea] = useState(
    expediente.sublinea_investigacion || selectedLineaObj?.sublineas[0] || ''
  );
  const permisoRegistrar = dbService.checkPermisoAccion('E1_REGISTRAR_PROPUESTA', expediente);
  const [titulo, setTitulo] = useState(expediente.titulo);
  const [problema, setProblema] = useState(expediente.problema);
  const [objetivos, setObjetivos] = useState(expediente.objetivos);
  const [resumen, setResumen] = useState(expediente.resumen);

  const [isBotValid, setIsBotValid] = useState(!expediente.validacion_bot_duplicidad || expediente.validacion_bot_duplicidad.estado !== 'ALERTA_SIMILITUD');
  const [lastSimilarity, setLastSimilarity] = useState(expediente.validacion_bot_duplicidad?.similitud_porcentaje || 4.2);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isBotValid) return;

    const updated: ExpedienteTitulacion = {
      ...expediente,
      titulo,
      resumen,
      objetivos,
      problema,
      linea_investigacion: selectedLineaObj?.nombre || expediente.linea_investigacion,
      sublinea_investigacion: sublinea,
      validacion_bot_duplicidad: {
        similitud_porcentaje: lastSimilarity,
        estado: isBotValid ? 'APROBADO_SIN_DUPLICIDAD' : 'ALERTA_SIMILITUD',
        fecha_analisis: new Date().toISOString()
      },
      subactividad_etapa1: 'VERIFICACION_BOT'
    };

    dbService.updateExpediente(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleContinue = () => {
    handleSave();
    onAdvanceToStep4();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
            Actividad 1.2 & 1.3: Registro de Tesis y Verificación de Originalidad
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1">
            Ficha de Formulación del Tema de Tesis (INGENIA UNDC)
          </h3>
          <p className="text-xs text-slate-500">
            Los datos registrados conformarán automáticamente el <strong>Formato A1</strong> institucional
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>¡Datos de la propuesta guardados y validados correctamente en INGENIA UNDC!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        {/* Línea y Sublínea */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Línea de Investigación Institucional UNDC:
            </label>
            <select
              value={lineaId}
              onChange={e => {
                setLineaId(e.target.value);
                const l = LINEAS_INVESTIGACION_UNDC.find(x => x.id === e.target.value);
                if (l && l.sublineas.length > 0) setSublinea(l.sublineas[0]);
              }}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
            >
              {LINEAS_INVESTIGACION_UNDC.map(l => (
                <option key={l.id} value={l.id}>
                  {l.nombre} ({l.facultad})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Sublínea Temática Específica:
            </label>
            <select
              value={sublinea}
              onChange={e => setSublinea(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium text-slate-800"
            >
              {selectedLineaObj?.sublineas.map((s, idx) => (
                <option key={idx} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Título de la Tesis */}
        <div>
          <label className="block font-bold text-slate-800 mb-1 text-xs">
            Título Oficial Propuesto para la Tesis:
          </label>
          <textarea
            rows={2}
            required
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            placeholder="Ejemplo: Diseño e Implementación de un Modelo Híbrido Vision Transformer..."
            className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary font-bold text-slate-900 text-xs shadow-inner"
          />
        </div>

        {/* MOTOR DEL BOT INGENIA UNDC EN TIEMPO REAL */}
        <BotDuplicidadEngine
          titulo={titulo}
          onSelectSampleTitle={newTitle => setTitulo(newTitle)}
          onValidityChange={(isValid, sim) => {
            setIsBotValid(isValid);
            setLastSimilarity(sim);
          }}
        />

        {/* Problema y Objetivos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Formulación del Problema (Pregunta de Investigación):
            </label>
            <textarea
              rows={3}
              required
              value={problema}
              onChange={e => setProblema(e.target.value)}
              placeholder="¿En qué medida el despliegue del modelo..."
              className="w-full p-2.5 border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Objetivo General y Objetivos Específicos:
            </label>
            <textarea
              rows={3}
              required
              value={objetivos}
              onChange={e => setObjetivos(e.target.value)}
              placeholder="Objetivo General: Desarrollar..."
              className="w-full p-2.5 border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Resumen */}
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            Resumen Ejecutivo del Proyecto (Máximo 250 palabras):
          </label>
          <textarea
            rows={3}
            required
            value={resumen}
            onChange={e => setResumen(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-700"
          />
        </div>

        {!permisoRegistrar.permitido && <CandadoAccionAlert permiso={permisoRegistrar} />}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-3 border-t">
          <button
            type="submit"
            disabled={!permisoRegistrar.permitido}
            className="px-4 py-2 border border-slate-300 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Save className="w-4 h-4 text-slate-500" />
            <span>Guardar Borrador en INGENIA UNDC</span>
          </button>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!isBotValid}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow transition-all ${
              isBotValid
                ? 'bg-undc-primary hover:bg-undc-primaryDark text-white cursor-pointer ring-2 ring-undc-accent/50'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Continuar a Selección de Asesor y Formato A1</span>
            <ArrowRight className="w-4 h-4 text-undc-accent" />
          </button>
        </div>
      </form>
    </div>
  );
};

