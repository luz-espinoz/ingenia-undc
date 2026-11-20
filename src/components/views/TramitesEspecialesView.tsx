import React, { useState, useEffect } from 'react';
import {
  FileBadge,
  Building,
  Clock,
  CheckCircle,
  AlertTriangle,
  PlusCircle,
  Send
} from 'lucide-react';
import { Usuario, TramiteEspecialUNDC, TipoTramiteEspecialUNDC } from '../../types';
import { dbService } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';
import { emitAppToast } from '../common/ToastContainer';

interface TramitesEspecialesViewProps {
  currentUser: Usuario;
}

export const TramitesEspecialesView: React.FC<TramitesEspecialesViewProps> = ({ currentUser }) => {
  const [tramites, setTramites] = useState<TramiteEspecialUNDC[]>(() => dbService.getTramitesEspeciales());
  const [tipoTramite, setTipoTramite] = useState<TipoTramiteEspecialUNDC>('CONVALIDACION_UNIV_DENEGADA');
  const [solicitanteNombre, setSolicitanteNombre] = useState('');
  const [solicitanteDni, setSolicitanteDni] = useState('');
  const [escuela, setEscuela] = useState(ESCUELAS_Y_PROGRAMAS_UNDC[3].nombre);
  const [universidadOrigen, setUniversidadOrigen] = useState('');
  const [codigoLicenciaDenegada, setCodigoLicenciaDenegada] = useState('RCD-N°-112-2019-SUNEDU/CD');
  const [motivoDuplicado, setMotivoDuplicado] = useState<'Pérdida' | 'Deterioro' | 'Rectificación Judicial'>('Pérdida');
  const [plazoDias, setPlazoDias] = useState<5 | 10>(10);
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setTramites(dbService.getTramitesEspeciales());
    });
    return () => unsub();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!solicitanteNombre.trim() || !solicitanteDni.trim()) return;

    const created = dbService.registrarTramiteEspecial({
      tipo_tramite: tipoTramite,
      solicitante_nombre: solicitanteNombre.trim(),
      solicitante_dni: solicitanteDni.trim(),
      escuela_profesional: escuela,
      universidad_origen: tipoTramite === 'CONVALIDACION_UNIV_DENEGADA' ? universidadOrigen.trim() : undefined,
      codigo_licencia_denegada: tipoTramite === 'CONVALIDACION_UNIV_DENEGADA' ? codigoLicenciaDenegada.trim() : undefined,
      motivo_duplicado: tipoTramite === 'DUPLICADO_DIPLOMA' ? motivoDuplicado : undefined,
      plazo_dias_habiles: plazoDias,
      documento_sustento_url: '/uploads/Sustento_Tramite_Especial.pdf',
      observaciones:
        observaciones.trim() ||
        (tipoTramite === 'CONVALIDACION_UNIV_DENEGADA'
          ? 'Expediente de traslado y convalidación (Cap. IX RCU N° 068-2026).'
          : `Solicitud de duplicado por ${motivoDuplicado} (Cap. X RCU N° 068-2026).`)
    });

    setSolicitanteNombre('');
    setSolicitanteDni('');
    setUniversidadOrigen('');
    setObservaciones('');
    emitAppToast({
      title: 'Trámite Especial Registrado',
      message: `${created.codigo_std} ingresado con plazo reglamentario de ${created.plazo_dias_habiles} días hábiles.`,
      variant: 'success'
    });
  };

  const puedeEvaluar =
    currentUser.rol === 'Unidad de Investigación' ||
    currentUser.rol === 'Mesa de Partes (STD)' ||
    currentUser.rol === 'Decanato';

  return (
    <div className="space-y-6 pt-1">
      <div className="bg-gradient-to-r from-[#0B2545] via-[#071830] to-[#1E3A8A] rounded-2xl p-6 text-white shadow-xl border-b-4 border-[#D97706]">
        <span className="bg-[#F59E0B] text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
          <FileBadge className="w-3.5 h-3.5" />
          Capítulos IX y X • Reglamento RCU N° 068-2026-UNDC
        </span>
        <h2 className="text-xl sm:text-2xl font-black mt-1.5">
          Trámites Especiales: Universidades con Licencia Denegada y Duplicado de Diploma
        </h2>
        <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
          Gestión en Mesa de Partes (STD) y Unidad de Grados y Títulos con control de plazos reglamentarios (5 a 10 días hábiles).
        </p>
      </div>

      {/* Formulario de Registro */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setTipoTramite('CONVALIDACION_UNIV_DENEGADA');
              setPlazoDias(10);
            }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              tipoTramite === 'CONVALIDACION_UNIV_DENEGADA'
                ? 'border-[#0B2545] dark:border-amber-400 bg-blue-50/70 dark:bg-slate-800 ring-2 ring-[#0B2545]/20'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <p className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Building className="w-4 h-4 text-[#D97706]" />
              Cap. IX — Admisión y Convalidación (Licencia Denegada)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Egresados/Bachilleres de universidades denegadas por SUNEDU (plazo 5 a 10 días hábiles).
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTipoTramite('DUPLICADO_DIPLOMA');
              setPlazoDias(5);
            }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              tipoTramite === 'DUPLICADO_DIPLOMA'
                ? 'border-[#0B2545] dark:border-amber-400 bg-blue-50/70 dark:bg-slate-800 ring-2 ring-[#0B2545]/20'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <p className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileBadge className="w-4 h-4 text-[#D97706]" />
              Cap. X — Solicitud de Duplicado de Diploma
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Por pérdida, deterioro físico o rectificación dispuesta por mandato judicial.
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold mb-1">Apellidos y Nombres del Solicitante:</label>
            <input
              type="text"
              required
              value={solicitanteNombre}
              onChange={e => setSolicitanteNombre(e.target.value)}
              placeholder="Ej. Bach. Valeria Lucía Campos"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">DNI / CE:</label>
            <input
              type="text"
              required
              value={solicitanteDni}
              onChange={e => setSolicitanteDni(e.target.value)}
              placeholder="72145896"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Escuela / Programa UNDC:</label>
            <select
              value={escuela}
              onChange={e => setEscuela(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                <option key={ep.id} value={ep.nombre}>
                  {ep.nombre} ({ep.nivel})
                </option>
              ))}
            </select>
          </div>

          {tipoTramite === 'CONVALIDACION_UNIV_DENEGADA' ? (
            <>
              <div>
                <label className="block font-bold mb-1">Universidad de Origen (Licencia Denegada):</label>
                <input
                  type="text"
                  required
                  value={universidadOrigen}
                  onChange={e => setUniversidadOrigen(e.target.value)}
                  placeholder="Ej. Universidad Privada Telesup / UAP"
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Resolución SUNEDU Denegatoria:</label>
                <input
                  type="text"
                  value={codigoLicenciaDenegada}
                  onChange={e => setCodigoLicenciaDenegada(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-2">
              <label className="block font-bold mb-1">Causal Reglamentaria de Duplicado:</label>
              <select
                value={motivoDuplicado}
                onChange={e => setMotivoDuplicado(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="Pérdida">Pérdida o Robo (con Denuncia Policial)</option>
                <option value="Deterioro">Deterioro Físico del Diploma Original</option>
                <option value="Rectificación Judicial">Rectificación de Datos por Mandato Judicial</option>
              </select>
            </div>
          )}

          <div>
            <label className="block font-bold mb-1">Plazo de Evaluación (Días Hábiles):</label>
            <select
              value={plazoDias}
              onChange={e => setPlazoDias(Number(e.target.value) as 5 | 10)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold"
            >
              <option value={5}>5 días hábiles (Etapa Inicial / Duplicado)</option>
              <option value={10}>10 días hábiles (Convalidación Compleja)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold flex items-center gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4 text-[#F59E0B]" />
            <span>Registrar Trámite Especial en STD</span>
          </button>
        </div>
      </form>

      {/* Bandeja de Trámites Especiales */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase">
          Expedientes de Trámites Especiales ({tramites.length})
        </h3>
        {tramites.map(tr => (
          <div
            key={tr.id}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-black px-2 py-0.5 rounded bg-[#0B2545] text-[#F59E0B]">
                  {tr.codigo_std}
                </span>
                <span className="font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-slate-700 text-blue-900 dark:text-sky-300">
                  {tr.tipo_tramite === 'CONVALIDACION_UNIV_DENEGADA'
                    ? 'Cap. IX Convalidación Lic. Denegada'
                    : `Cap. X Duplicado (${tr.motivo_duplicado})`}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  <Clock className="w-3 h-3" /> Plazo: {tr.plazo_dias_habiles} días hábiles
                </span>
              </div>
              <p className="font-bold text-slate-900 dark:text-white">
                {tr.solicitante_nombre} (DNI: {tr.solicitante_dni}) • {tr.escuela_profesional}
              </p>
              {tr.universidad_origen && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Origen: {tr.universidad_origen} ({tr.codigo_licencia_denegada})
                </p>
              )}
              {tr.observaciones && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{tr.observaciones}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                  tr.estado === 'APROBADO'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : tr.estado === 'OBSERVADO'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-blue-100 text-blue-900 border-blue-300'
                }`}
              >
                {tr.estado === 'APROBADO' ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {tr.estado.replace(/_/g, ' ')}
              </span>

              {puedeEvaluar && tr.estado !== 'APROBADO' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      dbService.actualizarEstadoTramiteEspecial(
                        tr.id,
                        'APROBADO',
                        `Aprobado por ${currentUser.nombre} conforme a RCU N° 068-2026.`
                      );
                      emitAppToast({ title: 'Trámite Aprobado', message: `${tr.codigo_std} aprobado.`, variant: 'success' });
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Aprobar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dbService.actualizarEstadoTramiteEspecial(
                        tr.id,
                        'OBSERVADO',
                        'Observado: adjuntar certificado visado por SUNEDU.'
                      );
                      emitAppToast({ title: 'Trámite Observado', message: `${tr.codigo_std} observado.`, variant: 'warning' });
                    }}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg font-bold text-[11px]"
                  >
                    Observar
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
