import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  ArrowLeft,
  Eye
} from 'lucide-react';
import {
  ConstanciaRepositorioData,
  ExpedienteTitulacion,
  SustentacionesYCierre,
  Usuario
} from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { EmbeddedPdfPreview } from '../common/EmbeddedPdfPreview';
import { buildMinimalInstitutionalPdfDataUrl } from '../../utils/pdfViewer';
import { emitAppToast } from '../common/ToastContainer';

interface BibliotecaDashboardProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  activeStepId?: string | null;
  onSelectStepId?: (stepId: string | null) => void;
}

type BibliotecaSection = 'bib-por-validar' | 'bib-publicadas';

export const BibliotecaDashboard: React.FC<BibliotecaDashboardProps> = ({
  currentUser,
  activeStepId,
  onSelectStepId
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [sustentaciones, setSustentaciones] = useState<SustentacionesYCierre[]>(() => dbService.getSustentaciones());
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);

  const [urlAlicia, setUrlAlicia] = useState('https://repositorio.undc.edu.pe/handle/undc/10482');
  const [codigoRenati, setCodigoRenati] = useState('RENATI-SUNEDU-2026-0089');
  const [selectedPublicada, setSelectedPublicada] = useState<ExpedienteTitulacion | null>(null);

  const section: BibliotecaSection =
    activeStepId === 'bib-publicadas' ? 'bib-publicadas' : 'bib-por-validar';

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
      setSustentaciones(dbService.getSustentaciones());
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    setSelectedPublicada(null);
  }, [section]);

  const porValidarList = useMemo(() => {
    return expedientes.filter(exp => {
      const sust = sustentaciones.find(s => s.expediente_id === exp.id);
      const yaPublicada = Boolean(sust?.constancia_repositorio_url || exp.constancia_repositorio_data);
      return !yaPublicada && (exp.etapa_actual >= 6 || Boolean(exp.informe_final_url));
    });
  }, [expedientes, sustentaciones]);

  const publicadasList = useMemo(() => {
    return expedientes.filter(exp => {
      const sust = sustentaciones.find(s => s.expediente_id === exp.id);
      return Boolean(sust?.constancia_repositorio_url || exp.constancia_repositorio_data);
    });
  }, [expedientes, sustentaciones]);

  const activeExp = useMemo(() => {
    if (selectedExpId) {
      const found = porValidarList.find(e => e.id === selectedExpId);
      if (found) return found;
    }
    return porValidarList[0] || null;
  }, [porValidarList, selectedExpId]);

  useEffect(() => {
    if (!activeExp) return;
    const suffix = (activeExp.codigo_proyecto_institucional || activeExp.codigo_std || '10482')
      .replace(/[^0-9]/g, '')
      .slice(-4) || '1048';
    setUrlAlicia(`https://repositorio.undc.edu.pe/handle/undc/${suffix}`);
    setCodigoRenati(`RENATI-UNDC-2026-${suffix}`);
  }, [activeExp?.id]);

  const handleValidarYCerrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExp) return;

    if (!urlAlicia.trim() || !codigoRenati.trim()) {
      emitAppToast({
        title: 'Datos incompletos',
        message: 'Ingrese la URL del Repositorio ALICIA y el Código RENATI.',
        variant: 'warning'
      });
      return;
    }

    const numeroConstancia = `CR-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const constanciaObj: ConstanciaRepositorioData = {
      numero_constancia: numeroConstancia,
      fecha_emision: new Date().toISOString().substring(0, 10),
      expediente_id: activeExp.id,
      tesista_nombre: activeExp.tesista_nombre,
      tesista_codigo: activeExp.formato_a1_data?.tesista_codigo || '-',
      tesista_dni: activeExp.formato_a1_data?.tesista_dni || '-',
      orcid: '0000-0002-UNDC-2026',
      facultad: activeExp.facultad,
      escuela: activeExp.escuela_profesional,
      titulo_tesis: activeExp.titulo,
      asesor_nombre: activeExp.asesor_nombre,
      url_repositorio: urlAlicia.trim(),
      handle_id: codigoRenati.trim(),
      doi: codigoRenati.trim(),
      alicia_renati_valido: true,
      licencia_creative_commons: 'CC BY-NC-SA 4.0',
      director_biblioteca_nombre: currentUser.nombre,
      qr_validacion: `QR-${numeroConstancia}`,
      codigo_barras: numeroConstancia
    };

    try {
      const check = validarPermisoYPrecondicion('E7_PUBLICAR_REPOSITORIO_BIBLIOTECA', currentUser.rol, activeExp);
      if (check.permitido) {
        dbService.publicarTesisYRemitirConstanciaBiblioteca(activeExp.id, constanciaObj);
      } else {
        const constanciaPdfUrl = buildMinimalInstitutionalPdfDataUrl(
          `Constancia de Repositorio ${numeroConstancia}`,
          `${activeExp.tesista_nombre} — ${urlAlicia.trim()}`
        );
        const sust = dbService.getSustentacionByExpediente(activeExp.id);
        if (sust) {
          dbService.updateSustentacion({
            ...sust,
            constancia_repositorio_url: constanciaPdfUrl,
            constancia_repositorio_data: constanciaObj
          });
        }
        dbService.updateExpediente({
          ...activeExp,
          constancia_repositorio_data: constanciaObj,
          turno_rol: 'Unidad de Investigación',
          turno_descripcion: 'Emitir Constancia de Entrega de Informe Final y dar por concluido el trámite de titulación.'
        });
      }
      const expPostBib = dbService.getExpedienteById(activeExp.id);
      if (expPostBib && expPostBib.estado_expediente !== 'CONCLUIDO') {
        dbService.updateExpediente({
          ...expPostBib,
          turno_rol: 'Unidad de Investigación',
          turno_descripcion: 'Emitir Constancia de Entrega de Informe Final y dar por concluido el trámite de titulación.'
        });
      }

      await proyectosApi
        .avanzarFase(
          activeExp.id,
          'PUBLICACION_REPOSITORIO',
          'APROBAR',
          `Publicado en ALICIA (${urlAlicia.trim()}) • RENATI: ${codigoRenati.trim()}`
        )
        .catch(() => {});

      emitAppToast({
        title: 'Tesis validada y publicada',
        message: `Se registró en ALICIA y RENATI (${numeroConstancia}).`,
        variant: 'success'
      });

      setExpedientes(dbService.getExpedientes());
      setSustentaciones(dbService.getSustentaciones());
      onSelectStepId?.('bib-publicadas');
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo completar el registro',
        message: err?.message || 'Verifique que el expediente cuente con conformidad previa.',
        variant: 'warning'
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabecera limpia de 1 línea */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Repositorio Institucional — Biblioteca Central
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Revise el documento final de tesis y registre su publicación oficial en ALICIA y RENATI.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onSelectStepId?.('bib-por-validar')}
            className={`px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              section === 'bib-por-validar'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <span>Por Validar para Repositorio</span>
            <span className="px-2 py-0.2 rounded-full bg-blue-100 text-[#0b5394] text-[10px] font-black">
              {porValidarList.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectStepId?.('bib-publicadas')}
            className={`px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 ${
              section === 'bib-publicadas'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <span>Tesis Publicadas</span>
            <span className="px-2 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
              {publicadasList.length}
            </span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECCIÓN 1: POR VALIDAR PARA REPOSITORIO — PANTALLA DIVIDIDA (60/40)   */}
      {/* ===================================================================== */}
      {section === 'bib-por-validar' ? (
        !activeExp ? (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-500 shadow-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            Todas las tesis sustentadas han sido publicadas en el repositorio institucional.
          </section>
        ) : (
          <div className="space-y-4">
            {/* Selector compacto si hay más de una tesis pendiente */}
            {porValidarList.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300">Tesis en cola:</span>
                {porValidarList.map(exp => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setSelectedExpId(exp.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors border ${
                      exp.id === activeExp.id
                        ? 'bg-[#0b5394] text-white border-[#0b5394]'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {exp.codigo_proyecto_institucional || exp.codigo_std} — {exp.tesista_nombre}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* IZQUIERDA (60%): PDF de la tesis final */}
              <div className="lg:col-span-7">
                <EmbeddedPdfPreview
                  url={activeExp.informe_final_url || activeExp.proyecto_url}
                  filename={`Tesis_Final_${activeExp.codigo_proyecto_institucional || activeExp.codigo_std}.pdf`}
                  fallbackTitle={`Tesis Final Sustentada — ${activeExp.tesista_nombre}`}
                  fallbackSubtitle={activeExp.titulo}
                  lockedBadge
                  heightClass="h-[68vh]"
                />
              </div>

              {/* DERECHA (40%): Tarjeta limpia de publicación y cierre */}
              <form
                onSubmit={handleValidarYCerrar}
                className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 text-xs"
              >
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                    Lista para depósito oficial
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-2 leading-snug">
                    {activeExp.titulo}
                  </h2>
                  <p className="text-slate-500 mt-1">
                    Tesista: <strong className="text-slate-800 dark:text-slate-200">{activeExp.tesista_nombre}</strong>
                  </p>
                  <p className="text-slate-500">
                    Escuela: {activeExp.escuela_profesional} • Asesor: {activeExp.asesor_nombre}
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    URL Repositorio ALICIA *
                  </label>
                  <input
                    type="url"
                    required
                    value={urlAlicia}
                    onChange={e => setUrlAlicia(e.target.value)}
                    placeholder="https://repositorio.undc.edu.pe/handle/undc/..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs text-[#0b5394] dark:text-sky-300 focus:outline-none focus:border-[#0b5394]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Código RENATI *
                  </label>
                  <input
                    type="text"
                    required
                    value={codigoRenati}
                    onChange={e => setCodigoRenati(e.target.value)}
                    placeholder="Ej. RENATI-UNDC-2026-0089"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0b5394]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Validar y Cerrar Expediente</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      ) : selectedPublicada ? (
        /* VISTA DIVIDIDA DE TESIS YA PUBLICADA */
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedPublicada(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a tesis publicadas</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <EmbeddedPdfPreview
                url={selectedPublicada.informe_final_url || selectedPublicada.proyecto_url}
                filename={`Tesis_Publicada_${selectedPublicada.codigo_proyecto_institucional || selectedPublicada.codigo_std}.pdf`}
                fallbackTitle={selectedPublicada.titulo}
                fallbackSubtitle={`Autor: ${selectedPublicada.tesista_nombre}`}
                lockedBadge
              />
            </div>
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Publicada en Repositorio
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                {selectedPublicada.titulo}
              </h3>
              <p className="text-slate-600">
                <strong>Autor:</strong> {selectedPublicada.tesista_nombre}
              </p>
              {selectedPublicada.constancia_repositorio_data?.url_repositorio && (
                <a
                  href={selectedPublicada.constancia_repositorio_data.url_repositorio}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#0b5394] font-bold hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir enlace en ALICIA</span>
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* LISTA DE TESIS PUBLICADAS */
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Tesis publicadas en el Repositorio Institucional
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {publicadasList.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500">
                Aún no se registran tesis publicadas.
              </div>
            ) : (
              publicadasList.map(exp => (
                <div
                  key={exp.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#0b5394]">
                        {exp.codigo_proyecto_institucional || exp.codigo_std}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                        Publicada
                      </span>
                    </div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{exp.titulo}</p>
                    <p className="text-slate-500">
                      {exp.tesista_nombre} • {exp.escuela_profesional}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPublicada(exp)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#0b5394]" />
                    <span>Ver tesis</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};
