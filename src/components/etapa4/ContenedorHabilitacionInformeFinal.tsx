import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  CheckCircle,
  Award,
  Sparkles,
  ArrowRight,
  FileText,
  Clock,
  ShieldCheck,
  Send,
  UploadCloud
} from 'lucide-react';
import { ExpedienteTitulacion, InformeParcial, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ContenedorHabilitacionInformeFinalProps {
  expediente: ExpedienteTitulacion;
  informes: InformeParcial[];
  currentUser: Usuario;
  onAdvanceToEtapa5: () => void;
  onRefresh: () => void;
}

export const ContenedorHabilitacionInformeFinal: React.FC<ContenedorHabilitacionInformeFinalProps> = ({
  expediente,
  informes,
  currentUser,
  onAdvanceToEtapa5,
  onRefresh
}) => {
  const [isAdvancing, setIsAdvancing] = useState(false);

  // Evaluar si los 3 informes cuentan con conformidad aprobada
  const inf1Aprobado = informes.find(i => i.numero_informe === 1)?.conformidad_asesor === 'APROBADO';
  const inf2Aprobado = informes.find(i => i.numero_informe === 2)?.conformidad_asesor === 'APROBADO';
  const inf3Aprobado = informes.find(i => i.numero_informe === 3)?.conformidad_asesor === 'APROBADO';

  const informesAprobadosCount = [inf1Aprobado, inf2Aprobado, inf3Aprobado].filter(Boolean).length;
  const estaHabilitado =
    (inf1Aprobado && inf2Aprobado && inf3Aprobado) ||
    Boolean(expediente.habilitado_informe_final) ||
    expediente.etapa_actual >= 5;

  const permisoEtapa5 = validarPermisoYPrecondicion('E4_DESBLOQUEAR_ETAPA5', currentUser.rol, expediente, { informes });
  const yaEnEtapa5 = expediente.etapa_actual >= 5;

  const handleAvanzarEtapa5 = () => {
    if (yaEnEtapa5) {
      onAdvanceToEtapa5();
      return;
    }
    if (!permisoEtapa5.permitido) {
      alert(permisoEtapa5.motivo);
      return;
    }
    setIsAdvancing(true);
    setTimeout(() => {
      try {
        dbService.desbloquearEtapa5(expediente.id);
        onAdvanceToEtapa5();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsAdvancing(false);
      }
    }, 600);
  };

  return (
    <div className="rounded-2xl transition-all duration-300 overflow-hidden shadow-md">
      {!estaHabilitado ? (
        /* ESTADO BLOQUEADO: Requiere 3 informes parciales aprobados */
        <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-6 text-slate-700 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-200 text-slate-500 flex items-center justify-center flex-shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    FASE: HABILITACIÓN • REGLA AUTOMÁTICA INGENIA UNDC
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">
                    {informesAprobadosCount} de 3 informes aprobados
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-800 mt-1">
                  Bloqueado: Requiere 3 Informes Parciales Aprobados por el Asesor
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Conforme al Art. 53 del Reglamento de Grados y Títulos de la UNDC, la carga del Informe Final de Tesis se desbloqueará de forma automática tan pronto el Asesor otorgue su visto bueno al Informe Parcial 3 (270 días).
                </p>
              </div>
            </div>

            {/* Progreso de Informes */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 text-center sm:text-right min-w-[180px] shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                CUMPLIMIENTO DE ETAPA 4
              </span>
              <span className="text-xl font-black text-slate-700 font-mono">
                {Math.round((informesAprobadosCount / 3) * 100)}%
              </span>
              <div className="w-full bg-slate-200 rounded-full h-2 mt-1 overflow-hidden">
                <div
                  className="bg-undc-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${(informesAprobadosCount / 3) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Checklist de los 3 Informes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                inf1Aprobado
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  inf1Aprobado ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {inf1Aprobado ? '✓' : '1'}
              </span>
              <div>
                <p className="font-bold">Informe 1 (90 días)</p>
                <p className="text-[10px]">{inf1Aprobado ? 'Aprobado con V°B°' : 'Pendiente'}</p>
              </div>
            </div>

            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                inf2Aprobado
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  inf2Aprobado ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {inf2Aprobado ? '✓' : '2'}
              </span>
              <div>
                <p className="font-bold">Informe 2 (180 días)</p>
                <p className="text-[10px]">{inf2Aprobado ? 'Aprobado con V°B°' : 'Pendiente'}</p>
              </div>
            </div>

            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                inf3Aprobado
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  inf3Aprobado ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {inf3Aprobado ? '✓' : '3'}
              </span>
              <div>
                <p className="font-bold">Informe 3 (270 días)</p>
                <p className="text-[10px]">{inf3Aprobado ? 'Aprobado con V°B°' : 'Pendiente'}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ESTADO HABILITADO: Regla automática activada al aprobar el 3er informe */
        <div className="bg-gradient-to-r from-emerald-900 via-undc-primary to-slate-900 border-2 border-undc-accent p-6 sm:p-8 text-white rounded-2xl relative shadow-xl animate-in fade-in duration-300">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-undc-accent text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  REGLA AUTOMÁTICA INGENIA UNDC CUMPLIDA • 100%
                </span>
                <span className="text-xs text-emerald-300 font-bold bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-400/30">
                  Etapa 4: Ejecución Concluida Exitosamente
                </span>
              </div>

              <div>
                <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                  <Unlock className="w-6 h-6 text-undc-accent" />
                  Habilitado: Subir Informe Final de Tesis
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-2xl leading-relaxed">
                  El Asesor ha emitido la conformidad aprobatoria a los tres informes parciales de 90, 180 y 270 días. Se ha desbloqueado la <strong>Etapa 5: Informe Final y Programación de Sustentación</strong> en la Plataforma INGENIA UNDC.
                </p>
              </div>

              {/* Registro de Trazabilidad de las 3 aprobaciones */}
              <div className="bg-white/10 border border-white/20 rounded-xl p-3 text-xs space-y-1.5 text-blue-100 max-w-2xl">
                <div className="flex items-center gap-2 text-undc-accent font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Conformidades Reglamentarias Acreditadas por el Asesor:</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                  <span className="flex items-center gap-1 text-emerald-300">
                    ✓ Inf. 1 (90d): Conforme
                  </span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    ✓ Inf. 2 (180d): Conforme
                  </span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    ✓ Inf. 3 (270d): Conforme
                  </span>
                </div>
              </div>
            </div>

            {/* Botón de Pase a Etapa 5 */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 flex-shrink-0">
              {!yaEnEtapa5 && !permisoEtapa5.permitido ? (
                <div className="max-w-xs">
                  <CandadoAccionAlert permiso={permisoEtapa5} titulo="En espera de Unidad de Investigación" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAvanzarEtapa5}
                  disabled={isAdvancing}
                  className="flex items-center justify-center gap-2.5 px-7 py-4 bg-undc-accent hover:bg-undc-accentHover text-slate-950 rounded-xl text-sm font-black shadow-lg transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>
                    {isAdvancing
                      ? 'Aperturando Etapa 5...'
                      : yaEnEtapa5
                      ? 'Ir a Etapa 5: Informe Final'
                      : 'Habilitar y Avanzar a Etapa 5: Informe Final'}
                  </span>
                  <ArrowRight className="w-5 h-5 text-slate-950 font-bold" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

