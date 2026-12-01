import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Loader2,
  Lock,
  Search,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';
import { proyectosApi } from '../../services/proyectosApi';

export interface DocenteDisponibilidadItem {
  id: string;
  usuario_id?: string | null;
  nombre: string;
  especialidad?: string;
  escuela?: string;
  categoria?: string;
  grado_academico?: string;
  orcid?: string;
  codigo_renacyt?: string;
  es_renacyt?: boolean;
  email?: string;
  asesorias_activas: number;
  carga_asesorias: number;
  tope_asesorias: number;
  disponible: boolean;
  disponible_asesoria: boolean;
  motivo_indisponibilidad?: string | null;
}

interface AsignarAsesorModalProps {
  expediente: ExpedienteTitulacion;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (docente: DocenteDisponibilidadItem) => Promise<void> | void;
}

export const AsignarAsesorModal: React.FC<AsignarAsesorModalProps> = ({
  expediente,
  isSubmitting = false,
  onClose,
  onConfirm
}) => {
  const [docentes, setDocentes] = useState<DocenteDisponibilidadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState<'TODOS' | 'LIBRES' | 'OCUPADOS'>('TODOS');
  const [selectedId, setSelectedId] = useState<string>('');

  const isActualAsesor = (d: DocenteDisponibilidadItem) => {
    const expAsesorId = String(expediente.asesor_id || '').trim();
    const expAsesorNombre = String(expediente.asesor_nombre || '').trim().toLowerCase();
    return (
      (expAsesorId && (d.id === expAsesorId || d.usuario_id === expAsesorId)) ||
      (expAsesorNombre && d.nombre.trim().toLowerCase() === expAsesorNombre)
    );
  };

  const getCarga = (d: DocenteDisponibilidadItem) => Number(d.asesorias_activas ?? d.carga_asesorias ?? 0);
  const getTope = (d: DocenteDisponibilidadItem) => Math.min(Number(d.tope_asesorias || 3), 3);
  const isLibre = (d: DocenteDisponibilidadItem) =>
    isActualAsesor(d) || (d.disponible !== false && getCarga(d) < getTope(d));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');
    proyectosApi
      .getDocentesDisponibilidad()
      .then(list => {
        if (!active) return;
        setDocentes(list);
        const actual = list.find(d => isActualAsesor(d));
        if (actual) {
          setSelectedId(actual.id);
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setErrorMsg(err?.message || 'No se pudo cargar la disponibilidad de docentes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [expediente.id]);

  const stats = useMemo(() => {
    const libres = docentes.filter(d => isLibre(d)).length;
    const ocupados = docentes.length - libres;
    return { total: docentes.length, libres, ocupados };
  }, [docentes, expediente.asesor_id, expediente.asesor_nombre]);

  const filtrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docentes
      .filter(d => {
        const libre = isLibre(d);
        if (filtro === 'LIBRES' && !libre) return false;
        if (filtro === 'OCUPADOS' && libre) return false;
        if (!q) return true;
        return [d.nombre, d.especialidad, d.escuela, d.categoria, d.email]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const aActual = isActualAsesor(a) ? 0 : 1;
        const bActual = isActualAsesor(b) ? 0 : 1;
        if (aActual !== bActual) return aActual - bActual;
        const aLibre = isLibre(a) ? 0 : 1;
        const bLibre = isLibre(b) ? 0 : 1;
        if (aLibre !== bLibre) return aLibre - bLibre;
        return getCarga(a) - getCarga(b);
      });
  }, [docentes, search, filtro, expediente.asesor_id, expediente.asesor_nombre]);

  const selectedDoc = useMemo(
    () => docentes.find(d => d.id === selectedId) || null,
    [docentes, selectedId]
  );

  const handleSubmit = async () => {
    if (!selectedDoc || isSubmitting) return;
    await onConfirm(selectedDoc);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0b3d91] to-[#145da0] text-white flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <UserCheck className="w-5 h-5 text-amber-300 shrink-0" />
              <h3 className="text-base font-black tracking-tight">
                Asignar Docente Asesor — Unidad de Investigación
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                Máx. 3 tesistas / asesor
              </span>
            </div>
            <p className="text-xs text-blue-100 mt-1 truncate">
              Expediente <strong>{expediente.codigo_proyecto_institucional || expediente.codigo_std || expediente.id}</strong> ·{' '}
              {expediente.tesista_nombre} — {expediente.titulo}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white/90 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary + Filters */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <div className="text-lg font-black text-slate-800 dark:text-slate-100">{stats.total}</div>
              <div className="text-[11px] font-semibold text-slate-500">Docentes en padrón</div>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-300">{stats.libres}</div>
              <div className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">
                Libres (&lt; 3 tesistas)
              </div>
            </div>
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <div className="text-lg font-black text-rose-700 dark:text-rose-300">{stats.ocupados}</div>
              <div className="text-[11px] font-semibold text-rose-700/80 dark:text-rose-300/80">
                Ocupados (3/3)
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nombre, especialidad o escuela..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden text-xs font-bold shrink-0">
              {(['TODOS', 'LIBRES', 'OCUPADOS'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFiltro(tab)}
                  className={`px-3 py-2 transition-colors ${
                    filtro === tab
                      ? 'bg-[#0b3d91] text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab === 'TODOS' ? `Todos (${stats.total})` : tab === 'LIBRES' ? `Libres (${stats.libres})` : `Ocupados (${stats.ocupados})`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Docentes List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-[#0b3d91]" />
              <span>Consultando carga actual de asesores en PostgreSQL...</span>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-semibold">
              {errorMsg}
            </div>
          ) : filtrados.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No se encontraron docentes con el filtro seleccionado.
            </div>
          ) : (
            filtrados.map(doc => {
              const carga = getCarga(doc);
              const tope = getTope(doc);
              const libre = isLibre(doc);
              const actual = isActualAsesor(doc);
              const selected = selectedId === doc.id;
              const pct = Math.min(100, Math.round((carga / tope) * 100));

              return (
                <button
                  key={doc.id}
                  type="button"
                  disabled={!libre || isSubmitting}
                  onClick={() => libre && setSelectedId(doc.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !libre
                      ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/70 opacity-65 cursor-not-allowed'
                      : selected
                      ? 'bg-blue-50/90 dark:bg-blue-950/40 border-[#0b3d91] dark:border-sky-400 ring-2 ring-[#0b3d91]/25'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-[#0b3d91]/60 hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                        {doc.nombre}
                      </span>
                      {actual && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 text-[10px] font-black uppercase">
                          Asesor actual
                        </span>
                      )}
                      {doc.es_renacyt && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-[10px] font-bold inline-flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          RENACYT
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      {doc.especialidad || doc.escuela || 'Docente Ordinario UNDC'}
                      {doc.categoria ? ` · ${doc.categoria}` : ''}
                    </div>
                    {doc.email && (
                      <div className="text-[11px] font-mono text-[#0b5394] dark:text-sky-300 truncate">
                        {doc.email}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-32">
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                        <span className={libre ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>
                          {libre ? 'LIBRE' : 'OCUPADO'}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {carga}/{tope}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            !libre
                              ? 'bg-rose-500'
                              : carga >= tope - 1
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-6 flex justify-center">
                      {!libre ? (
                        <Lock className="w-4 h-4 text-rose-500" />
                      ) : selected ? (
                        <CheckCircle2 className="w-5 h-5 text-[#0b3d91] dark:text-sky-400" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            {selectedDoc ? (
              <span>
                Seleccionado: <strong className="text-slate-900 dark:text-white">{selectedDoc.nombre}</strong> ({getCarga(selectedDoc)}/{getTope(selectedDoc)} tesistas)
              </span>
            ) : (
              <span>Seleccione un docente <strong>LIBRE</strong> para asignar como asesor y continuar el trámite.</span>
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!selectedDoc || isSubmitting}
              onClick={handleSubmit}
              className="px-4 py-2 rounded-lg bg-[#0b3d91] hover:bg-[#082f73] text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-45 shadow-sm"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              <span>Confirmar Asesor y Continuar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
