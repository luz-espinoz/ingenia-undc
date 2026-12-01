import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Info,
  RefreshCw,
  Search
} from 'lucide-react';
import { dbService } from '../../services/db';
import { TesisRepositorioReferencia } from '../../data/initialData';
import { calcularSimilitudPropuesta } from '../../utils/similitud';

interface BotDuplicidadEngineProps {
  titulo: string;
  onSelectSampleTitle?: (titulo: string) => void;
  onValidityChange?: (isValid: boolean, similarity: number) => void;
}

export const BotDuplicidadEngine: React.FC<BotDuplicidadEngineProps> = ({
  titulo,
  onSelectSampleTitle,
  onValidityChange
}) => {
  const [_analizando, setAnalizando] = useState(false);

  // Cálculo puro memoizado sin efectos secundarios mediante utilidad compartida
  const result = useMemo(() => {
    return calcularSimilitudPropuesta(titulo);
  }, [titulo]);

  // Efecto controlado con limpieza de temporizador
  useEffect(() => {
    setAnalizando(true);
    const timer = setTimeout(() => {
      setAnalizando(false);
      if (onValidityChange) {
        onValidityChange(!result.esDuplicado && titulo.trim().length >= 10, result.similitud);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [titulo, result.esDuplicado, result.similitud, onValidityChange]);

  const sampleDuplicate =
    'Diseño de un sistema experto para la detección de plagas foliares en el cultivo de uvas en el valle de Cañete';
  const sampleOriginal =
    'Diseño e Implementación de un Modelo Híbrido Vision Transformer y Edge AI para la Detección Temprana de Mildiu y Oidio en Viñedos de Cañete';

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5 text-xs">
      {/* Bot Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-undc-primary text-undc-accent flex items-center justify-center font-bold text-xs shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
              <span>Motor "BOT INGENIA UNDC" de Validación de Duplicidad en Tiempo Real</span>
              <span className="bg-blue-100 text-undc-primary text-[9px] font-mono font-bold px-1.5 py-0.2 rounded">
                v2.4 Live
              </span>
            </h5>
            <p className="text-[10px] text-slate-500">
              Analiza similitud léxica y semántica frente a las tesis del Repositorio Institucional UNDC
            </p>
          </div>
        </div>

        {/* Quick Test Preset Buttons */}
        {onSelectSampleTitle && (
          <div className="hidden sm:flex items-center gap-1.5 text-[10px]">
            <span className="text-slate-400 font-semibold">Probar Caso:</span>
            <button
              type="button"
              onClick={() => onSelectSampleTitle(sampleDuplicate)}
              className="px-2 py-0.5 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded transition-colors"
              title="Cargar título con duplicidad para ver la alerta roja y bloqueo"
            >
              Duplicado (Rojo)
            </button>
            <button
              type="button"
              onClick={() => onSelectSampleTitle(sampleOriginal)}
              className="px-2 py-0.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded transition-colors"
              title="Cargar título único para ver el sello verde de aprobación"
            >
              Original (Verde)
            </button>
          </div>
        )}
      </div>

      {/* Real-time Indicator Gauge */}
      <div>
        <div className="flex items-center justify-between mb-1 font-semibold text-[11px]">
          <span className="text-slate-700 flex items-center gap-1">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            Nivel de Coincidencia con Repositorio UNDC:
          </span>
          <span
            className={`font-mono font-bold px-2 py-0.5 rounded ${
              result.esDuplicado
                ? 'bg-red-100 text-red-800'
                : result.similitud > 20
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {result.similitud}% de Similitud
          </span>
        </div>

        {/* Progress Bar with Color Zones */}
        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden relative">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              result.esDuplicado
                ? 'bg-red-600 animate-pulse'
                : result.similitud > 20
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(result.similitud, 3)}%` }}
          />
        </div>
        <div className="flex justify-between text-[9px] text-slate-400 mt-1">
          <span>0% (Inédito)</span>
          <span>Umbral Máximo Permitido (15%)</span>
          <span>100% (Duplicado)</span>
        </div>
      </div>

      {/* Alert or Success Card */}
      {result.esDuplicado ? (
        <div className="p-3.5 bg-red-50 border-2 border-red-500 rounded-xl text-red-900 space-y-2 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5 animate-bounce" />
            <div className="space-y-1">
              <h6 className="font-extrabold text-xs text-red-800 uppercase tracking-wide">
                ALERTA CRÍTICA DE DUPLICIDAD — BLOQUEO DE REGISTRO
              </h6>
              <p className="text-[11px] text-red-700 leading-relaxed">
                El BOT INGENIA UNDC ha detectado un <strong>{result.similitud}% de coincidencia</strong> con un trabajo de investigación ya registrado y defendido en la Universidad Nacional de Cañete. Por normativa, <strong>no es posible continuar</strong> sin reformular el título, la población o el alcance.
              </p>
            </div>
          </div>

          {result.tesisCoincidente && (
            <div className="bg-white/80 p-2.5 rounded-lg border border-red-200 text-[11px] text-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-red-700 block">
                Tesis Coincidente en el Repositorio UNDC:
              </span>
              <p className="font-bold text-slate-900">"{result.tesisCoincidente.titulo}"</p>
              <div className="flex items-center gap-3 text-slate-500 text-[10px]">
                <span>Autor: <strong className="text-slate-700">{result.tesisCoincidente.autor}</strong></span>
                <span>•</span>
                <span>Año: <strong className="text-slate-700">{result.tesisCoincidente.ano}</strong></span>
                <span>•</span>
                <span>Línea: {result.tesisCoincidente.linea}</span>
              </div>
            </div>
          )}

          {result.palabrasCoincidentes.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[10px]">
              <span className="font-semibold text-red-800">Términos Idénticos Identificados:</span>
              {result.palabrasCoincidentes.map((word, i) => (
                <span
                  key={i}
                  className="bg-red-200/80 text-red-900 font-mono font-bold px-1.5 py-0.5 rounded border border-red-300"
                >
                  {word}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : titulo.trim().length >= 10 ? (
        <div className="p-3 bg-emerald-50 border border-emerald-400 rounded-xl text-emerald-900 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div>
              <h6 className="font-bold text-xs text-emerald-800 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                BOT INGENIA UNDC: Sin duplicidad detectada ({result.similitud}% similitud)
              </h6>
              <p className="text-[11px] text-emerald-700">
                El título propuesto es original y cumple con el límite de originalidad de la UNDC. Paso habilitado.
              </p>
            </div>
          </div>
          <span className="bg-emerald-600 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider shadow-sm flex-shrink-0">
            APTO PARA ASESORÍA
          </span>
        </div>
      ) : (
        <div className="p-2.5 bg-blue-50/50 border border-blue-200 rounded-lg text-slate-600 flex items-center gap-2 text-[11px]">
          <Info className="w-4 h-4 text-undc-primary flex-shrink-0" />
          <span>Escriba el título de su investigación para que el BOT INGENIA UNDC verifique la originalidad en tiempo real.</span>
        </div>
      )}
    </div>
  );
};

