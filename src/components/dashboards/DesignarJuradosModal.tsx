import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Send, Users, X } from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';
import { proyectosApi } from '../../services/proyectosApi';
import { DocenteDisponibilidadItem } from './AsignarAsesorModal';

interface DesignarJuradosModalProps {
  expediente: ExpedienteTitulacion;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    presidente_id: string;
    secretario_id: string;
    vocal_id: string;
    accesitario_1_id?: string;
    accesitario_2_id?: string;
    numero_acta?: string;
  }) => Promise<void> | void;
}

export const DesignarJuradosModal: React.FC<DesignarJuradosModalProps> = ({
  expediente,
  isSubmitting = false,
  onClose,
  onConfirm
}) => {
  const [docentes, setDocentes] = useState<DocenteDisponibilidadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selPresidenteId, setSelPresidenteId] = useState('');
  const [selSecretarioId, setSelSecretarioId] = useState('');
  const [selVocalId, setSelVocalId] = useState('');
  const [selAcc1Id, setSelAcc1Id] = useState('');
  const [selAcc2Id, setSelAcc2Id] = useState('');
  const [numeroActa, setNumeroActa] = useState(
    () => `ACTA-CI-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    proyectosApi
      .getDocentesDisponibilidad()
      .then(list => {
        if (!active) return;
        setDocentes((list || []) as DocenteDisponibilidadItem[]);
      })
      .catch(() => {
        if (!active) return;
        setDocentes([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const elegibles = useMemo(() => {
    const asesorNorm = String(expediente.asesor_nombre || '').trim().toLowerCase();
    return docentes.filter(d => {
      const esAsesor =
        (expediente.asesor_id && (d.id === expediente.asesor_id || d.usuario_id === expediente.asesor_id)) ||
        (asesorNorm && String(d.nombre || '').trim().toLowerCase() === asesorNorm);
      return !esAsesor && d.disponible !== false;
    });
  }, [docentes, expediente.asesor_id, expediente.asesor_nombre]);

  const formatDocOption = (d: DocenteDisponibilidadItem) =>
    `${d.nombre}${d.email ? ` — ${d.email}` : ''} (${d.categoria || 'Docente'})`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selPresidenteId || !selSecretarioId || !selVocalId) return;
    await onConfirm({
      presidente_id: selPresidenteId,
      secretario_id: selSecretarioId,
      vocal_id: selVocalId,
      accesitario_1_id: selAcc1Id || undefined,
      accesitario_2_id: selAcc2Id || undefined,
      numero_acta: numeroActa.trim() || undefined
    });
  };

  return (
    <div
      className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <div>
              <h3 className="font-extrabold text-sm">Designar Terna de Jurado Evaluador</h3>
              <p className="text-[11px] text-sky-100">
                {expediente.codigo_proyecto_institucional || expediente.codigo_std} • Directo a Decanato (RD)
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
            <p className="font-bold text-slate-900 dark:text-white">{expediente.titulo}</p>
            <p className="text-slate-500">
              Tesista: <strong>{expediente.tesista_nombre}</strong> • Asesor excluido (Art. 42):{' '}
              <strong className="text-rose-700 dark:text-rose-400">{expediente.asesor_nombre || 'Ninguno'}</strong>
            </p>
          </div>

          {loading ? (
            <div className="py-8 text-center text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-[#0b5394]" />
              Cargando docentes habilitados...
            </div>
          ) : (
            <>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Presidente del Jurado *{' '}
                  <span className="font-normal text-slate-400">(Principal o Asociado — Art. 25)</span>
                </label>
                <select
                  required
                  value={selPresidenteId}
                  onChange={e => setSelPresidenteId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                >
                  <option value="">-- Seleccione Presidente --</option>
                  {elegibles
                    .filter(d => String(d.categoria || '').toLowerCase() !== 'auxiliar')
                    .map(d => (
                      <option
                        key={d.id}
                        value={d.id}
                        disabled={
                          d.id === selSecretarioId ||
                          d.id === selVocalId ||
                          d.id === selAcc1Id ||
                          d.id === selAcc2Id
                        }
                      >
                        {formatDocOption(d)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Secretario del Jurado *
                </label>
                <select
                  required
                  value={selSecretarioId}
                  onChange={e => setSelSecretarioId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                >
                  <option value="">-- Seleccione Secretario --</option>
                  {elegibles.map(d => (
                    <option
                      key={d.id}
                      value={d.id}
                      disabled={
                        d.id === selPresidenteId ||
                        d.id === selVocalId ||
                        d.id === selAcc1Id ||
                        d.id === selAcc2Id
                      }
                    >
                      {formatDocOption(d)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Vocal del Jurado *
                </label>
                <select
                  required
                  value={selVocalId}
                  onChange={e => setSelVocalId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                >
                  <option value="">-- Seleccione Vocal --</option>
                  {elegibles.map(d => (
                    <option
                      key={d.id}
                      value={d.id}
                      disabled={
                        d.id === selPresidenteId ||
                        d.id === selSecretarioId ||
                        d.id === selAcc1Id ||
                        d.id === selAcc2Id
                      }
                    >
                      {formatDocOption(d)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Accesitario 1 <span className="font-normal text-slate-400">(opcional)</span>
                  </label>
                  <select
                    value={selAcc1Id}
                    onChange={e => setSelAcc1Id(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                  >
                    <option value="">-- Ninguno --</option>
                    {elegibles.map(d => (
                      <option
                        key={d.id}
                        value={d.id}
                        disabled={
                          d.id === selPresidenteId ||
                          d.id === selSecretarioId ||
                          d.id === selVocalId ||
                          d.id === selAcc2Id
                        }
                      >
                        {formatDocOption(d)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Accesitario 2 <span className="font-normal text-slate-400">(opcional)</span>
                  </label>
                  <select
                    value={selAcc2Id}
                    onChange={e => setSelAcc2Id(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                  >
                    <option value="">-- Ninguno --</option>
                    {elegibles.map(d => (
                      <option
                        key={d.id}
                        value={d.id}
                        disabled={
                          d.id === selPresidenteId ||
                          d.id === selSecretarioId ||
                          d.id === selVocalId ||
                          d.id === selAcc1Id
                        }
                      >
                        {formatDocOption(d)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  N° de Acta / Propuesta de Comité <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={numeroActa}
                  onChange={e => setNumeroActa(e.target.value)}
                  placeholder="Ej. ACTA-CI-2026-001"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono focus:outline-none focus:ring-2 focus:ring-[#0b5394]/25 focus:border-[#0b5394]"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || loading}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Confirmar Terna y Enviar a Decanato</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
