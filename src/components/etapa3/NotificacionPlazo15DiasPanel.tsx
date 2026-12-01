import React from 'react';
import {
  Clock,
  Calendar,
  AlertTriangle,
  FileText,
  Download,
  Users,
  CheckCircle,
  Building,
  ShieldCheck,
  Eye
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface NotificacionPlazo15DiasPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onProceedToDictamen: () => void;
}

export const NotificacionPlazo15DiasPanel: React.FC<NotificacionPlazo15DiasPanelProps> = ({
  expediente,
  currentUser,
  onProceedToDictamen
}) => {
  // Simulación del cálculo de días hábiles restantes (15 días de plazo)
  const diasHabilesRestantes = 11;
  const diasTotalesPlazo = 15;
  const porcentajeTiempo = Math.round((diasHabilesRestantes / diasTotalesPlazo) * 100);

  const terna = expediente.acta_comite_data || {
    presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz', categoria: 'Principal' },
    secretario: { nombre: 'Mg. Ana Belén Solano Vera', categoria: 'Asociado' },
    vocal: { nombre: 'Dr. Jorge Luis Carrión Prado', categoria: 'Principal' }
  };

  const dictamenes = expediente.dictamenes_detallados;
  const dictamenPres = dictamenes?.presidente?.sentido || 'PENDIENTE';
  const dictamenSec = dictamenes?.secretario?.sentido || 'PENDIENTE';
  const dictamenVoc = dictamenes?.vocal?.sentido || 'PENDIENTE';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Clock className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 3.1
              </span>
              <span className="text-xs text-blue-200">
                Rol: Jurado Evaluador • Plazo Reglamentario UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Notificación Oficial y Cómputo del Plazo de 15 Días Hábiles
            </h3>
          </div>
        </div>

        <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full text-xs font-bold">
          <Clock className="w-4 h-4 text-amber-300" />
          {diasHabilesRestantes} días hábiles restantes
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* Widget del Cronómetro y Plazo de Revisión */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md border border-slate-700">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs uppercase font-bold text-undc-accent tracking-wider">
                TEMPORIZADOR REGLAMENTARIO DE REVISIÓN
              </span>
              <h4 className="text-lg font-bold mt-0.5">
                Plazo Perentorio: 15 Días Hábiles (Art. 46 R.G.T. UNDC)
              </h4>
              <p className="text-xs text-slate-300 mt-1">
                Los miembros del jurado evaluador deben emitir su pronunciamiento técnico en la plataforma INGENIA UNDC.
              </p>
            </div>

            <div className="text-center sm:text-right bg-white/10 p-3 rounded-xl border border-white/20">
              <span className="text-3xl font-black text-undc-accent font-mono block">
                {diasHabilesRestantes}
              </span>
              <span className="text-[10px] text-slate-300 uppercase font-semibold">
                DÍAS HÁBILES RESTANTES
              </span>
            </div>
          </div>

          {/* Barra de Progreso del Tiempo */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Inicio del plazo: 04 de Noviembre de 2026</span>
              <span className="font-bold text-undc-accent">Vencimiento: 25 de Noviembre de 2026</span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden p-0.5 border border-slate-600">
              <div
                className="bg-gradient-to-r from-emerald-500 to-undc-accent h-full rounded-full transition-all duration-500"
                style={{ width: `${porcentajeTiempo}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Resumen del Proyecto Asignado para Evaluación */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase">PROYECTO SUJETO A DICTAMEN:</span>
              <h4 className="font-bold text-slate-900 text-sm">{expediente.titulo}</h4>
            </div>
            {(() => {
              const docUrl = expediente.proyecto_subsanado_url || expediente.proyecto_url;
              const docNombre =
                expediente.proyecto_subsanado_nombre ||
                expediente.proyecto_nombre ||
                getPdfDisplayName(docUrl, `Anteproyecto_${expediente.codigo_std}.pdf`);
              return isRealPdfUrl(docUrl) ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void openRealPdfInNewTab(docUrl)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-undc-primary text-undc-primary rounded-lg text-xs font-bold shadow-xs hover:bg-slate-100 transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadRealPdf(docUrl, docNombre)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-undc-primary text-white rounded-lg text-xs font-bold shadow-sm hover:bg-undc-secondary transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar PDF del Proyecto</span>
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-amber-700 font-semibold">
                  Sin archivo PDF adjunto en el servidor
                </span>
              );
            })()}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
            <div>
              <span className="text-slate-500">Tesista:</span>
              <p className="font-bold text-slate-900">{expediente.tesista_nombre}</p>
            </div>
            <div>
              <span className="text-slate-500">Docente Asesor:</span>
              <p className="font-bold text-slate-900">{expediente.asesor_nombre}</p>
            </div>
            <div>
              <span className="text-slate-500">Línea de Investigación:</span>
              <p className="font-medium text-slate-800">{expediente.linea_investigacion}</p>
            </div>
          </div>
        </div>

        {/* Estado Individual de los 3 Dictámenes */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
            Estado de Emisión de Dictámenes por la Comisión:
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Presidente */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-undc-primary uppercase">PRESIDENTE:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  dictamenPres === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' : dictamenPres === 'OBSERVADO' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {dictamenPres}
                </span>
              </div>
              <p className="font-bold text-slate-900 text-xs">{terna.presidente.nombre}</p>
              <p className="text-[10px] text-slate-500">Revisión metodológica y alcance</p>
            </div>

            {/* Secretario */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-undc-primary uppercase">SECRETARIO:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  dictamenSec === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' : dictamenSec === 'OBSERVADO' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {dictamenSec}
                </span>
              </div>
              <p className="font-bold text-slate-900 text-xs">{terna.secretario.nombre}</p>
              <p className="text-[10px] text-slate-500">Marco teórico y antecedentes</p>
            </div>

            {/* Vocal */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-undc-primary uppercase">VOCAL:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  dictamenVoc === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' : dictamenVoc === 'OBSERVADO' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {dictamenVoc}
                </span>
              </div>
              <p className="font-bold text-slate-900 text-xs">{terna.vocal.nombre}</p>
              <p className="text-[10px] text-slate-500">Viabilidad y referencias normadas</p>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Cada jurado emitirá su veredicto individual mediante rúbrica reglamentaria.
          </p>

          <button
            type="button"
            onClick={onProceedToDictamen}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all"
          >
            <span>Ir a Actividad 3.2: Emitir Dictamen Individual</span>
            <span className="text-undc-accent font-black">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

