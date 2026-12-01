import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Eye,
  Send,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Clock
} from 'lucide-react';
import {
  ActaComiteData,
  ExpedienteTitulacion,
  JuradosAsignados,
  Usuario
} from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { proyectosApi, resolveBackendApiUrl } from '../../services/proyectosApi';
import { DocenteInvestigador } from '../../data/docentesCatalog';
import { isRealPdfUrl } from '../../utils/pdfViewer';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';

interface ComiteInvestigacionDashboardProps {
  currentUser: Usuario;
  onOpenEtapa: (etapa: number) => void;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

function normDocNombre(val?: string): string {
  return (val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(dr\.|dra\.|mg\.|msc\.|ing\.|lic\.|bach\.)\s*/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ComiteInvestigacionDashboard: React.FC<ComiteInvestigacionDashboardProps> = ({
  currentUser,
  activeStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [juradosList, setJuradosList] = useState<JuradosAsignados[]>(() => dbService.getJurados());
  const [catalogoDocentes, setCatalogoDocentes] = useState<DocenteInvestigador[]>(() => dbService.getCatalogoDocentes());

  const [selectedExpId, setSelectedExpId] = useState<string>(() => {
    const all = dbService.getExpedientes();
    const enComite = all.find(e => e.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION');
    const e2 = all.find(e => e.etapa_actual === 2 && !e.acta_comite_data);
    return (enComite || e2 || all[0])?.id || '';
  });

  const [presidenteId, setPresidenteId] = useState<string>('');
  const [secretarioId, setSecretarioId] = useState<string>('');
  const [vocalId, setVocalId] = useState<string>('');
  const [criterioAcuerdo, setCriterioAcuerdo] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // URL de anteproyecto en vivo para el botón "Ver Anteproyecto (PDF)"
  const [anteproyectoUrlLive, setAnteproyectoUrlLive] = useState<string | null>(null);
  const [viewerModal, setViewerModal] = useState<{
    isOpen: boolean;
    pdfUrl: string | null;
    pdfNombre: string;
  }>({ isOpen: false, pdfUrl: null, pdfNombre: '' });

  const sectionMode: 'com-por-asignar' | 'com-enviados-decanato' | 'com-historial' =
    activeStepId === 'com-enviados-decanato'
      ? 'com-enviados-decanato'
      : activeStepId === 'com-historial'
      ? 'com-historial'
      : 'com-por-asignar';

  useEffect(() => {
    const refreshLocal = () => {
      setExpedientes(dbService.getExpedientes());
      setJuradosList(dbService.getJurados());
      setCatalogoDocentes(dbService.getCatalogoDocentes());
    };
    const unsub = dbService.subscribe(refreshLocal);
    window.addEventListener('gedipi:proyectos-updated', refreshLocal);

    void (async () => {
      try {
        const r = await fetch(`${resolveBackendApiUrl()}/docentes`);
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data?.docentes) && data.docentes.length > 0) {
            setCatalogoDocentes(data.docentes);
          }
        }
      } catch {
        // Fallback catálogo sincronizado
      }
    })();

    return () => {
      unsub();
      window.removeEventListener('gedipi:proyectos-updated', refreshLocal);
    };
  }, []);

  const porAsignarList = useMemo(
    () =>
      expedientes.filter(
        e =>
          e.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
          (e.etapa_actual === 2 &&
            !e.acta_comite_data &&
            !e.resolucion_jurado_nro &&
            validarPermisoYPrecondicion('E2_PROPONER_TERNA_COMITE', 'Comité de Investigación', e).permitido)
      ),
    [expedientes]
  );

  const enviadosDecanatoList = useMemo(
    () =>
      expedientes.filter(
        e =>
          e.estado_eleccion_jurado === 'EN_DECANATO_RD' ||
          (Boolean(e.acta_comite_data) && !e.resolucion_jurado_nro && e.estado_eleccion_jurado !== 'JURADO_DESIGNADO')
      ),
    [expedientes]
  );

  const historialList = useMemo(
    () =>
      expedientes.filter(
        e => e.estado_eleccion_jurado === 'JURADO_DESIGNADO' || Boolean(e.resolucion_jurado_nro)
      ),
    [expedientes]
  );

  // Asegurar selección válida cuando cambia la lista de pendientes
  useEffect(() => {
    if (porAsignarList.length > 0 && !porAsignarList.some(e => e.id === selectedExpId)) {
      setSelectedExpId(porAsignarList[0].id);
    } else if (porAsignarList.length === 0 && expedientes.length > 0 && !expedientes.some(e => e.id === selectedExpId)) {
      setSelectedExpId(expedientes[0].id);
    }
  }, [porAsignarList, expedientes, selectedExpId]);

  const selectedExp = useMemo(
    () =>
      porAsignarList.find(e => e.id === selectedExpId) ||
      expedientes.find(e => e.id === selectedExpId) ||
      porAsignarList[0] ||
      expedientes[0],
    [porAsignarList, expedientes, selectedExpId]
  );

  // Obtener URL real del anteproyecto del expediente seleccionado
  useEffect(() => {
    if (!selectedExp?.id) {
      setAnteproyectoUrlLive(null);
      return;
    }
    let cancelled = false;
    setAnteproyectoUrlLive(selectedExp.proyecto_url || null);
    proyectosApi
      .fetchProyectoExpediente(selectedExp.id)
      .then(det => {
        if (cancelled || !det?.ok) return;
        const faseAnt = (det.fases || []).find(f => f.codigo_fase === 'PRESENTACION_ANTEPROYECTO');
        const docAnt = faseAnt?.documentos?.[0]?.archivo_url;
        const legacyUrl = det.expediente_legacy?.proyecto_url;
        const foundUrl = docAnt || legacyUrl || selectedExp.proyecto_url || null;
        if (foundUrl) setAnteproyectoUrlLive(foundUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedExp?.id, selectedExp?.proyecto_url]);

  const esDocenteAsesorOCoasesor = (d: DocenteInvestigador, exp?: ExpedienteTitulacion): boolean => {
    if (!exp) return false;
    const dNorm = normDocNombre(d.nombre);
    const aNorm = normDocNombre(exp.asesor_nombre);
    const cNorm = normDocNombre(exp.coasesor_nombre);
    return (
      d.id === exp.asesor_id ||
      Boolean(d.usuario_id && d.usuario_id === exp.asesor_id) ||
      d.id === exp.coasesor_id ||
      Boolean(d.usuario_id && d.usuario_id === exp.coasesor_id) ||
      (Boolean(aNorm) && (aNorm === dNorm || aNorm.includes(dNorm) || dNorm.includes(aNorm))) ||
      (Boolean(cNorm) && (cNorm === dNorm || cNorm.includes(dNorm) || dNorm.includes(cNorm)))
    );
  };

  // Docentes elegibles filtrando automáticamente a Asesor y Coasesor
  const docentesSinAsesor = useMemo(
    () => catalogoDocentes.filter(d => !esDocenteAsesorOCoasesor(d, selectedExp)),
    [catalogoDocentes, selectedExp]
  );

  const esDocenteHabilitado = (d: DocenteInvestigador): boolean =>
    d.disponible !== false && Number(d.jurados_activos ?? 0) < Number(d.tope_jurados ?? 5);

  // Preseleccionar 3 docentes distintos y disponibles cuando cambia el proyecto o el catálogo
  useEffect(() => {
    const habs = docentesSinAsesor.filter(esDocenteHabilitado);
    const presCand = habs.find(d => d.categoria !== 'Auxiliar') || habs[0];
    const secCand = habs.find(d => d.id !== presCand?.id);
    const vocCand = habs.find(d => d.id !== presCand?.id && d.id !== secCand?.id);

    setPresidenteId(prev => {
      if (prev && habs.some(d => d.id === prev && d.categoria !== 'Auxiliar')) return prev;
      return presCand?.id || '';
    });
    setSecretarioId(prev => {
      if (prev && prev !== presCand?.id && habs.some(d => d.id === prev)) return prev;
      return secCand?.id || '';
    });
    setVocalId(prev => {
      if (prev && prev !== presCand?.id && prev !== secCand?.id && habs.some(d => d.id === prev)) return prev;
      return vocCand?.id || '';
    });
    setErrorMsg(null);
  }, [selectedExp?.id, docentesSinAsesor]);

  const permisoTerna = selectedExp
    ? validarPermisoYPrecondicion('E2_PROPONER_TERNA_COMITE', currentUser.rol, selectedExp, {
        catalogoDocentes
      })
    : { permitido: false, motivo: 'No hay expediente seleccionado.' };

  const esTurnoComite = Boolean(
    selectedExp &&
      (selectedExp.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION' ||
        (permisoTerna.permitido && !selectedExp.acta_comite_data))
  );

  const handleVerAnteproyecto = () => {
    if (!selectedExp) return;
    const codigoProy = selectedExp.codigo_proyecto_institucional || selectedExp.codigo_std || selectedExp.id;
    const url = anteproyectoUrlLive || selectedExp.proyecto_url || null;
    if (!url || !isRealPdfUrl(url)) {
      emitAppToast({
        title: 'Anteproyecto no adjuntado',
        message: 'Este expediente aún no registra un archivo PDF de anteproyecto disponible.',
        variant: 'info'
      });
      return;
    }
    setViewerModal({
      isOpen: true,
      pdfUrl: url,
      pdfNombre: selectedExp.proyecto_nombre || `Anteproyecto_${codigoProy}.pdf`
    });
  };

  const handleConfirmarTerna = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExp) return;
    setErrorMsg(null);

    if (!presidenteId || !secretarioId || !vocalId) {
      setErrorMsg('Seleccione los tres miembros del jurado (Presidente, Secretario y Vocal).');
      return;
    }
    if (new Set([presidenteId, secretarioId, vocalId]).size < 3) {
      setErrorMsg('Cada cargo debe ser ocupado por un docente distinto.');
      return;
    }

    const docPres = docentesSinAsesor.find(d => d.id === presidenteId);
    const docSec = docentesSinAsesor.find(d => d.id === secretarioId);
    const docVoc = docentesSinAsesor.find(d => d.id === vocalId);

    if (!docPres || !docSec || !docVoc) {
      setErrorMsg('Uno de los docentes seleccionados no se encuentra disponible.');
      return;
    }

    const docAcc = docentesSinAsesor.find(
      d =>
        d.id !== docPres.id &&
        d.id !== docSec.id &&
        d.id !== docVoc.id &&
        d.disponible !== false
    );

    const codigoProy = selectedExp.codigo_proyecto_institucional || selectedExp.codigo_std || selectedExp.id;
    const numeroActa = `ACTA-CI-${codigoProy}`;
    const acuerdoFinal =
      criterioAcuerdo.trim() ||
      'Terna conformada por afinidad de especialidad y disponibilidad de carga.';

    const actaData: ActaComiteData = {
      numero_acta: numeroActa,
      fecha_sesion: new Date().toISOString().slice(0, 10),
      expediente_id: selectedExp.id,
      presidente: { id: docPres.id, nombre: docPres.nombre, categoria: docPres.categoria, renacyt: docPres.renacyt },
      secretario: { id: docSec.id, nombre: docSec.nombre, categoria: docSec.categoria, renacyt: docSec.renacyt },
      vocal: { id: docVoc.id, nombre: docVoc.nombre, categoria: docVoc.categoria, renacyt: docVoc.renacyt },
      accesitario: docAcc
        ? { id: docAcc.id, nombre: docAcc.nombre, categoria: docAcc.categoria, renacyt: docAcc.renacyt }
        : { id: docVoc.id, nombre: docVoc.nombre, categoria: docVoc.categoria, renacyt: docVoc.renacyt },
      acuerdo: acuerdoFinal,
      firma_presidente_comite: currentUser.nombre
    };

    setSubmitting(true);
    try {
      await proyectosApi
        .elegirJuradoComite(selectedExp.id, {
          presidente_id: docPres.usuario_id || docPres.id,
          secretario_id: docSec.usuario_id || docSec.id,
          vocal_id: docVoc.usuario_id || docVoc.id,
          accesitario_1_id: docAcc ? docAcc.usuario_id || docAcc.id : undefined,
          acta_criterio_comite: acuerdoFinal,
          numero_acta: numeroActa
        })
        .catch(err => {
          if (selectedExp.estado_eleccion_jurado === 'EN_COMITE_INVESTIGACION') {
            throw err;
          }
        });

      try {
        dbService.proponerTernaComite(selectedExp.id, actaData);
      } catch {
        // Estado actualizado desde el servidor
      }

      emitAppToast({
        title: 'Terna confirmada',
        message: `El expediente ${codigoProy} fue enviado a Decanato para emisión de resolución.`,
        variant: 'success'
      });
      setCriterioAcuerdo('');
    } catch (err: any) {
      const msg = err?.message || 'No se pudo confirmar la terna de jurados.';
      setErrorMsg(msg);
      emitAppToast({ title: 'No se pudo registrar', message: msg, variant: 'warning' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatOptionLabel = (d: DocenteInvestigador): string => {
    const disp = esDocenteHabilitado(d);
    const carga = `${d.jurados_activos ?? 0}/${d.tope_jurados ?? 5}`;
    const correo = d.email ? ` (${d.email})` : '';
    return `${d.nombre}${correo} — Carga: ${carga} · ${disp ? 'Disponible' : 'No disponible'}`;
  };

  const renderHeaderComite = () => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs">
      <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
        Comité de Investigación
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
        Elija la terna de jurados titulares por especialidad y envíela a Decanato para su resolución.
      </p>
    </div>
  );

  // =========================================================================
  // VISTAS DE LECTURA: ENVIADOS A DECANATO E HISTORIAL
  // =========================================================================
  if (sectionMode === 'com-enviados-decanato' || sectionMode === 'com-historial') {
    const rows = sectionMode === 'com-enviados-decanato' ? enviadosDecanatoList : historialList;
    const isDecanatoView = sectionMode === 'com-enviados-decanato';

    return (
      <div className="space-y-5">
        {renderHeaderComite()}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#0b5394] dark:text-sky-400">
            {isDecanatoView ? <Send className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {isDecanatoView ? 'Enviados a Decanato' : 'Historial de Jurados Designados'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isDecanatoView
                ? 'Expedientes con terna aprobada pendientes de Resolución Decanal'
                : 'Expedientes con jurado evaluador oficializado'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-bold">Código</th>
                <th className="py-3 px-4 font-bold">Proyecto / Tesista</th>
                <th className="py-3 px-4 font-bold">Terna Designada</th>
                <th className="py-3 px-4 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 px-4 text-center text-slate-500">
                    No hay expedientes registrados en esta sección.
                  </td>
                </tr>
              ) : (
                rows.map(exp => {
                  const jur = juradosList.find(j => j.expediente_id === exp.id);
                  const pres = jur?.presidente_nombre || exp.acta_comite_data?.presidente?.nombre || '—';
                  const sec = jur?.secretario_nombre || exp.acta_comite_data?.secretario?.nombre || '—';
                  const voc = jur?.vocal_nombre || exp.acta_comite_data?.vocal?.nombre || '—';
                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0b5394] dark:text-sky-300 whitespace-nowrap">
                        {exp.codigo_proyecto_institucional || exp.codigo_std || exp.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white line-clamp-1 max-w-md">
                          {exp.titulo}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{exp.tesista_nombre}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-600 dark:text-slate-300">
                        <p><strong>Pres.:</strong> {pres}</p>
                        <p><strong>Sec.:</strong> {sec} · <strong>Voc.:</strong> {voc}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isDecanatoView ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            Pendiente de RD en Decanato
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                            {exp.resolucion_jurado_nro || jur?.resolucion_jurado || 'Jurado designado'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VISTA PRINCIPAL: DESIGNACIÓN DE JURADO EVALUADOR
  // =========================================================================
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {renderHeaderComite()}
      {/* Selector discreto si hay más de un expediente pendiente */}
      {porAsignarList.length > 1 && (
        <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs shadow-2xs">
          <span className="font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            Expedientes pendientes ({porAsignarList.length}):
          </span>
          <select
            value={selectedExp?.id || ''}
            onChange={e => setSelectedExpId(e.target.value)}
            className="flex-1 max-w-xl px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
          >
            {porAsignarList.map(ex => (
              <option key={ex.id} value={ex.id}>
                {ex.codigo_proyecto_institucional || ex.codigo_std || ex.id} — {ex.titulo}
              </option>
            ))}
          </select>
        </div>
      )}

      {porAsignarList.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2 shadow-xs">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No hay proyectos pendientes de asignación de jurado
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cuando la Unidad de Investigación eleve un nuevo expediente, aparecerá en esta bandeja.
          </p>
        </div>
      ) : (
        selectedExp && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
            {/* Cabecera compacta con código, título y pill ámbar de exclusión del Asesor */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-slate-800 text-[#0b5394] dark:text-sky-300 border border-blue-200 dark:border-slate-700 font-mono text-xs font-extrabold">
                    {selectedExp.codigo_proyecto_institucional || selectedExp.codigo_std || selectedExp.id}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Designación de Jurado Evaluador
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Asesor excluido automáticamente: <strong>{selectedExp.asesor_nombre || 'No asignado'}</strong>
                  </span>
                </span>
              </div>

              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {selectedExp.titulo}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tesista: <strong className="text-slate-700 dark:text-slate-300">{selectedExp.tesista_nombre}</strong>
                  {selectedExp.linea_investigacion ? ` · ${selectedExp.linea_investigacion}` : ''}
                </p>
              </div>
            </div>

            {/* Formulario limpio con 3 selectores principales + campo opcional */}
            <form onSubmit={handleConfirmarTerna} className="p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Presidente del Jurado
                  </label>
                  <select
                    value={presidenteId}
                    onChange={e => {
                      setPresidenteId(e.target.value);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                  >
                    <option value="">Seleccionar docente...</option>
                    {docentesSinAsesor
                      .filter(d => d.id !== secretarioId && d.id !== vocalId)
                      .map(d => {
                        const disp = esDocenteHabilitado(d) && d.categoria !== 'Auxiliar';
                        return (
                          <option key={d.id} value={d.id} disabled={!disp}>
                            {formatOptionLabel(d)}
                          </option>
                        );
                      })}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Secretario
                  </label>
                  <select
                    value={secretarioId}
                    onChange={e => {
                      setSecretarioId(e.target.value);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                  >
                    <option value="">Seleccionar docente...</option>
                    {docentesSinAsesor
                      .filter(d => d.id !== presidenteId && d.id !== vocalId)
                      .map(d => {
                        const disp = esDocenteHabilitado(d);
                        return (
                          <option key={d.id} value={d.id} disabled={!disp}>
                            {formatOptionLabel(d)}
                          </option>
                        );
                      })}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    Vocal
                  </label>
                  <select
                    value={vocalId}
                    onChange={e => {
                      setVocalId(e.target.value);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                  >
                    <option value="">Seleccionar docente...</option>
                    {docentesSinAsesor
                      .filter(d => d.id !== presidenteId && d.id !== secretarioId)
                      .map(d => {
                        const disp = esDocenteHabilitado(d);
                        return (
                          <option key={d.id} value={d.id} disabled={!disp}>
                            {formatOptionLabel(d)}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>

              {/* Campo compacto opcional */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Observación / Criterio de acuerdo <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={criterioAcuerdo}
                  onChange={e => setCriterioAcuerdo(e.target.value)}
                  placeholder="Ej. Designación conforme a línea de investigación y disponibilidad..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Dos botones abajo a la derecha */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleVerAnteproyecto}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Eye className="w-4 h-4 text-[#0b5394] dark:text-sky-400" />
                  <span>Ver Anteproyecto (PDF)</span>
                </button>

                {esTurnoComite && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-50 text-white font-bold inline-flex items-center gap-2 shadow-xs transition-colors"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Users className="w-4 h-4" />
                    )}
                    <span>Confirmar Terna y Enviar a Decanato</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        )
      )}

      {viewerModal.isOpen && selectedExp && (
        <DocumentViewerModal
          isOpen={viewerModal.isOpen}
          onClose={() => setViewerModal({ isOpen: false, pdfUrl: null, pdfNombre: '' })}
          tipo="FORMATO_A1"
          data={selectedExp}
          pdfUrl={viewerModal.pdfUrl}
          pdfNombre={viewerModal.pdfNombre}
        />
      )}
    </div>
  );
};
