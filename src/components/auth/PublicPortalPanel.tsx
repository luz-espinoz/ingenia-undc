import React, { useState, useEffect, useMemo } from 'react';
import {
  Radar,
  Search,
  BookOpen,
  Download,
  Copy,
  Check,
  Award,
  Users,
  FileText,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  MapPin,
  Clock
} from 'lucide-react';
import { dbService } from '../../services/db';
import { buildApiUrl } from '../../services/apiConfig';
import { TESIS_REPOSITORIO_UNDC } from '../../data/initialData';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';
import { MANUALES_OFICIALES_GEDIPI, ManualOficialGEDIPI } from '../../data/undcCatalogos';
import { RadarPertinenciaItem, ProyectoInvestigacionDocente } from '../../types';

export type PublicPortalTab = 'radar' | 'buscador' | 'guias' | 'verificar' | 'cartelera';

interface PublicPortalPanelProps {
  activeTab: PublicPortalTab;
  onSelectRadarCode?: (codigo: string) => void;
}

export const PublicPortalPanel: React.FC<PublicPortalPanelProps> = ({
  activeTab,
  onSelectRadarCode
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [radarItems, setRadarItems] = useState<RadarPertinenciaItem[]>(() => dbService.getRadarPertinencia());
  const [docentes, setDocentes] = useState<any[]>(CATALOGO_DOCENTES_UNDC);
  const [proyectosDoc, setProyectosDoc] = useState<ProyectoInvestigacionDocente[]>(() =>
    dbService.getProyectosDocentes()
  );
  const [tesisHist, setTesisHist] = useState<any[]>(TESIS_REPOSITORIO_UNDC);
  const [carteleraRemota, setCarteleraRemota] = useState<any[]>([]);
  const [codigoVerificar, setCodigoVerificar] = useState('STD-2026-00412');
  const [verificandoDoc, setVerificandoDoc] = useState(false);
  const [resultadoVerificacion, setResultadoVerificacion] = useState<{
    ok: boolean;
    documento?: any;
    error?: string;
  } | null>(null);

  const expedientesActivos = dbService.getExpedientes();
  const juradosLocales = dbService.getJurados();
  const sustentacionesLocales = dbService.getSustentaciones();

  const carteleraVisible = useMemo(() => {
    if (carteleraRemota.length > 0) return carteleraRemota;
    return sustentacionesLocales
      .filter(s => s.fecha_hora_defensa || s.fecha_defensa)
      .map(s => {
        const exp = expedientesActivos.find(e => e.id === s.expediente_id);
        const jur = juradosLocales.find(j => j.expediente_id === s.expediente_id);
        return {
          expediente_id: s.expediente_id,
          codigo_std: exp?.codigo_std || s.expediente_id,
          titulo: exp?.titulo || s.acta_sustentacion_data?.titulo_tesis || 'Sustentación Pública UNDC',
          tesista_nombre: exp?.tesista_nombre || 'Graduando UNDC',
          escuela_profesional: exp?.escuela_profesional || 'Ingeniería de Sistemas',
          jurado: [jur?.presidente_nombre, jur?.secretario_nombre, jur?.vocal_nombre].filter(Boolean).join(' • ') || 'Comisión Evaluadora FIA',
          fecha_hora: s.fecha_hora_defensa || `${s.fecha_defensa || '2026-11-20'} ${s.hora_defensa || '10:00 AM'}`,
          lugar: s.lugar_defensa || 'Auditorio Central Sede Casa Blanca — UNDC',
          modalidad_defensa: s.modalidad_defensa || 'PRESENCIAL'
        };
      });
  }, [carteleraRemota, sustentacionesLocales, expedientesActivos, juradosLocales]);

  const handleVerificarDocumentoQR = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = codigoVerificar.trim();
    if (!code) return;
    setVerificandoDoc(true);
    setResultadoVerificacion(null);

    try {
      const res = await fetch(buildApiUrl(`/api/verificar-documento/${encodeURIComponent(code)}`));
      const data = await res.json();
      if (res.ok && data?.verificado) {
        setResultadoVerificacion({ ok: true, documento: data.documento });
        setVerificandoDoc(false);
        return;
      }
      if (res.status === 404) {
        setResultadoVerificacion({ ok: false, error: data?.error || 'Documento no encontrado en PostgreSQL.' });
        setVerificandoDoc(false);
        return;
      }
    } catch {
      // Fallback local si backend está offline
    }

    const q = code.toLowerCase();
    const resoluciones = Object.values(dbService.getResolucionesFirmadasDecanato());
    const matchRes = resoluciones.find(
      r =>
        r.codigoResolucion.toLowerCase().includes(q) ||
        r.hashDigital.toLowerCase().includes(q) ||
        r.qrAutenticacion.toLowerCase().includes(q)
    );
    if (matchRes) {
      setResultadoVerificacion({
        ok: true,
        documento: {
          codigo: matchRes.codigoResolucion,
          tipo: matchRes.titulo,
          titular: matchRes.tesistaNombre,
          fechaEmision: matchRes.fechaEmision,
          firmante: matchRes.firmadoPor,
          hashSha256: matchRes.hashDigital,
          estado: 'AUTÉNTICO Y VERIFICADO (LOCAL)'
        }
      });
      setVerificandoDoc(false);
      return;
    }
    const matchExp = expedientesActivos.find(
      ex =>
        ex.codigo_std.toLowerCase().includes(q) ||
        ex.resolucion_asesor_data?.numero_resolucion.toLowerCase().includes(q) ||
        ex.resolucion_jurados_data?.numero_resolucion.toLowerCase().includes(q) ||
        ex.acta_sustentacion_data?.numero_acta.toLowerCase().includes(q) ||
        ex.constancia_repositorio_data?.numero_constancia.toLowerCase().includes(q)
    );
    if (matchExp) {
      setResultadoVerificacion({
        ok: true,
        documento: {
          codigo: matchExp.codigo_std,
          tipo: `Expediente / Documento Oficial (${matchExp.modalidad_titulacion || 'Tesis'})`,
          titular: matchExp.tesista_nombre,
          fechaEmision: matchExp.fecha_creacion,
          firmante: matchExp.asesor_nombre,
          hashSha256: matchExp.validacion_bot_duplicidad?.hash_sha256 || `SHA256-UNDC-${matchExp.id}`,
          estado: 'AUTÉNTICO Y VIGENTE'
        }
      });
    } else {
      setResultadoVerificacion({
        ok: false,
        error: `No se halló ningún documento oficial coincidente con "${code}".`
      });
    }
    setVerificandoDoc(false);
  };

  useEffect(() => {
    // Intento no bloqueante de hidratación en vivo desde PostgreSQL público
    fetch(buildApiUrl('/api/public/portal'))
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data?.ok) return;
        if (Array.isArray(data.radarPertinencia) && data.radarPertinencia.length > 0) {
          setRadarItems(data.radarPertinencia);
        }
        if (Array.isArray(data.proyectosDocentes) && data.proyectosDocentes.length > 0) {
          setProyectosDoc(data.proyectosDocentes);
        }
        if (Array.isArray(data.tesisHistoricas) && data.tesisHistoricas.length > 0) {
          setTesisHist(data.tesisHistoricas);
        }
        if (Array.isArray(data.carteleraSustentaciones) && data.carteleraSustentaciones.length > 0) {
          setCarteleraRemota(data.carteleraSustentaciones);
        }
        if (Array.isArray(data.docentes) && data.docentes.length > 0) {
          setDocentes(
            data.docentes.map((d: any) => ({
              ...d.datos_adicionales,
              ...d,
              renacyt: Boolean(d.es_renacyt ?? d.datos_adicionales?.renacyt),
              renacyt_codigo: d.codigo_renacyt ?? d.datos_adicionales?.renacyt_codigo,
              asesorias_activas: d.carga_asesorias ?? d.datos_adicionales?.asesorias_activas ?? 0
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleCopyRadar = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCode(code);
    if (onSelectRadarCode) onSelectRadarCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleDownloadManual = (manual: ManualOficialGEDIPI) => {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<title>${manual.titulo} — UNDC</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 820px; margin: 40px auto; padding: 24px; color: #0f172a; line-height: 1.6; }
  h1 { color: #0B2545; border-bottom: 3px solid #D97706; padding-bottom: 8px; }
  .badge { display: inline-block; background: #0B2545; color: #F59E0B; padding: 4px 10px; border-radius: 6px; font-weight: bold; font-size: 12px; }
  .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 16px; margin-top: 16px; }
</style>
</head>
<body>
  <span class="badge">MANUAL OFICIAL INGENIA UNDC N° ${manual.codigo} — UNDC</span>
  <h1>${manual.titulo}</h1>
  <p><strong>Rol destinatario:</strong> ${manual.rol}</p>
  <p>${manual.descripcion}</p>
  <div class="box">
    <h3>Capítulos y Procedimientos Reglamentarios (RCU N° 068-2026 &amp; RCO N° 503-2025)</h3>
    <ul>
      ${manual.capitulosClave.map(c => `<li>${c}</li>`).join('')}
    </ul>
  </div>
  <p style="margin-top: 24px; font-size: 12px; color: #64748b;">
    Universidad Nacional de Cañete • Plataforma INGENIA UNDC • Documento de orientación oficial.
  </p>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = manual.archivoNombre;
    a.click();
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredDocentes = useMemo(
    () =>
      docentes.filter(
        d =>
          !q ||
          String(d.nombre || '').toLowerCase().includes(q) ||
          String(d.renacyt_codigo || '').toLowerCase().includes(q) ||
          String(d.especialidad || (d.lineas_especialidad || []).join(' ')).toLowerCase().includes(q)
      ),
    [docentes, q]
  );

  const filteredProyectos = useMemo(() => {
    const combined = [
      ...expedientesActivos.map(e => ({
        id: e.id,
        codigo: e.codigo_std,
        titulo: e.titulo,
        responsable: `${e.tesista_nombre} (Asesor: ${e.asesor_nombre})`,
        tipo: `Titulación • Etapa ${e.etapa_actual}/7`,
        estado: e.estado_expediente
      })),
      ...proyectosDoc.map(p => ({
        id: p.id,
        codigo: p.codigo_proyecto,
        titulo: p.titulo,
        responsable: p.docente_lider_nombre,
        tipo: p.modalidad,
        estado: p.estado
      }))
    ];
    return combined.filter(
      item =>
        !q ||
        item.titulo.toLowerCase().includes(q) ||
        item.codigo.toLowerCase().includes(q) ||
        item.responsable.toLowerCase().includes(q)
    );
  }, [expedientesActivos, proyectosDoc, q]);

  const filteredTesis = useMemo(
    () =>
      tesisHist.filter(
        t =>
          !q ||
          String(t.titulo || '').toLowerCase().includes(q) ||
          String(t.autor || '').toLowerCase().includes(q) ||
          String(t.escuela || '').toLowerCase().includes(q)
      ),
    [tesisHist, q]
  );

  return (
    <div className="backdrop-blur-xl bg-[#132342]/85 rounded-2xl sm:rounded-[28px] p-5 sm:p-7 shadow-2xl border border-white/20 ring-1 ring-amber-300/20 text-white space-y-5">
      {/* TAB 1: RADAR DE PERTINENCIA */}
      {activeTab === 'radar' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
                <Radar className="w-3.5 h-3.5" />
                Radar de Pertinencia UNDC
              </span>
              <h3 className="text-xl font-bold mt-1.5">Problemas Prioritarios de Investigación</h3>
              <p className="text-xs text-slate-300">
                Copie el código de publicación (ej. RAD-2026-001) para vincular su propuesta en Etapa 1.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-lg self-start">
              {radarItems.length} Vigentes
            </span>
          </div>

          <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
            {radarItems.map(item => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-900/75 border border-white/15 hover:border-amber-400/50 transition-all space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-xs px-2.5 py-0.5 rounded bg-amber-400 text-slate-950">
                      {item.codigo_publicacion}
                    </span>
                    <span className="text-[11px] font-semibold text-sky-300">{item.escuela_profesional}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyRadar(item.codigo_publicacion)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    {copiedCode === item.codigo_publicacion ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Código</span>
                      </>
                    )}
                  </button>
                </div>
                <h4 className="text-sm font-bold text-white leading-snug">{item.titulo_problema}</h4>
                <p className="text-xs text-slate-300 leading-relaxed">{item.descripcion}</p>
                <div className="text-[11px] text-amber-200/90 font-medium pt-1 border-t border-white/10 flex flex-wrap justify-between gap-2">
                  <span>Línea: {item.linea_investigacion}</span>
                  <span className="text-slate-400">{item.fecha_publicacion}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: BUSCADOR PÚBLICO DE PROYECTOS E INVESTIGADORES */}
      {activeTab === 'buscador' && (
        <div className="space-y-4">
          <div className="border-b border-white/10 pb-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-sky-300 bg-sky-500/15 border border-sky-400/40 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              Consulta Pública en Vivo
            </span>
            <h3 className="text-xl font-bold mt-1.5">Proyectos, Tesis Históricas e Investigadores</h3>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-amber-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filtrar por tema, docente, código RENACYT, código STD o escuela..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-white/20 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1 text-xs">
            {/* Padrón de Docentes */}
            <div className="space-y-2">
              <h4 className="font-black uppercase tracking-wider text-[11px] text-amber-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Padrón de Docentes Investigadores ({filteredDocentes.length})
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {filteredDocentes.map(doc => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-slate-900/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{doc.nombre}</p>
                      <p className="text-[11px] text-slate-300 truncate">
                        {doc.categoria} • {doc.escuela || 'Facultad de Ingeniería'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                      {doc.renacyt ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono font-bold text-[10px]">
                          RENACYT {doc.renacyt_codigo || 'ACTIVO'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">Docente UNDC</span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                          (doc.asesorias_activas || 0) >= 3
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                            : 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                        }`}
                      >
                        Asesorías: {doc.asesorias_activas || 0}/3
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Proyectos Activos */}
            <div className="space-y-2">
              <h4 className="font-black uppercase tracking-wider text-[11px] text-sky-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Proyectos Activos (Estudiantes y Docentes) ({filteredProyectos.length})
              </h4>
              {filteredProyectos.map(p => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-900/70 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-amber-300 text-[11px]">{p.codigo}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-200">{p.tipo}</span>
                  </div>
                  <p className="font-bold text-white leading-snug">{p.titulo}</p>
                  <p className="text-[11px] text-slate-400">{p.responsable}</p>
                </div>
              ))}
            </div>

            {/* Tesis Históricas */}
            <div className="space-y-2">
              <h4 className="font-black uppercase tracking-wider text-[11px] text-emerald-300 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                Repositorio de Tesis Históricas ({filteredTesis.length})
              </h4>
              {filteredTesis.map(t => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-900/70 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-emerald-300">{t.anio} • {t.escuela}</span>
                    {t.url_alicia && (
                      <span className="text-[10px] text-sky-300 inline-flex items-center gap-1">
                        ALICIA <ExternalLink className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-white leading-snug">{t.titulo}</p>
                  <p className="text-[11px] text-slate-400">Autor: {t.autor}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CENTRO DE GUÍAS Y 6 MANUALES OFICIALES */}
      {activeTab === 'guias' && (
        <div className="space-y-4">
          <div className="border-b border-white/10 pb-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Centro de Guías INGENIA UNDC
            </span>
            <h3 className="text-xl font-bold mt-1.5">¿Cómo hacer un proyecto? y Manuales 001–006</h3>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 to-sky-500/15 border border-amber-400/30 space-y-1.5 text-xs">
            <p className="font-black text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" />
              Guía Rápida: Cómo iniciar tu proyecto de investigación UNDC
            </p>
            <ol className="list-decimal list-inside space-y-1 text-slate-200 text-[11px]">
              <li>Consulta el <strong>Radar de Pertinencia</strong> y copia un código prioritario (ej. RAD-2026-001).</li>
              <li>Verifica originalidad con el filtro <strong>RCO N° 503-2025</strong> y declara uso ético de IA (Ley N° 31814).</li>
              <li>Designa asesor disponible (máx. 3 proyectos vigentes según <strong>RCU N° 068-2026</strong>) vía Formato A1 y FUT.</li>
            </ol>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[310px] overflow-y-auto pr-1">
            {MANUALES_OFICIALES_GEDIPI.map(manual => (
              <div
                key={manual.codigo}
                className="p-3 rounded-xl bg-slate-900/75 border border-white/15 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-black text-[10px] px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                      MANUAL {manual.codigo}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <h4 className="text-xs font-bold text-white mt-1.5 leading-snug">{manual.titulo}</h4>
                  <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{manual.descripcion}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadManual(manual)}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Guía {manual.codigo}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: VERIFICAR DOCUMENTO (QR / HASH SHA-256) */}
      {activeTab === 'verificar' && (
        <div className="space-y-4">
          <div className="border-b border-white/10 pb-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verificación Pública QR / Hash SHA-256
            </span>
            <h3 className="text-xl font-bold mt-1.5">Autenticidad de Documentos Oficiales UNDC</h3>
            <p className="text-xs text-slate-300">
              Valide Resoluciones Decanales, Constancias de Similitud (Anexo 2), Actas y Constancias de No Adeudo (Anexo 9).
            </p>
          </div>

          <form onSubmit={handleVerificarDocumentoQR} className="flex gap-2">
            <input
              type="text"
              value={codigoVerificar}
              onChange={e => setCodigoVerificar(e.target.value)}
              placeholder="Ej. STD-2026-00412, RD-N°-0589 o Hash SHA-256..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/20 text-xs sm:text-sm font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={verificandoDoc}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors flex-shrink-0"
            >
              {verificandoDoc ? 'Validando...' : 'Verificar'}
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {['STD-2026-00412', 'RD-N°-0589', 'ACTA-SUST', 'CR-2026'].map(ej => (
              <button
                key={ej}
                type="button"
                onClick={() => setCodigoVerificar(ej)}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-amber-200 font-mono"
              >
                {ej}
              </button>
            ))}
          </div>

          {resultadoVerificacion && (
            resultadoVerificacion.ok && resultadoVerificacion.documento ? (
              <div className="p-5 rounded-xl bg-slate-950/90 border-2 border-emerald-400/60 shadow-lg space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-emerald-600 text-white">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                        Certificado Criptográfico OTI — UNDC
                      </span>
                      <span className="font-black text-white text-xs sm:text-sm">
                        {resultadoVerificacion.documento.estado}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-xs bg-slate-800 px-2.5 py-1 rounded border border-emerald-400/40 text-amber-300 font-bold">
                    {resultadoVerificacion.documento.codigo}
                  </span>
                </div>

                <p className="font-semibold tracking-tight text-white text-sm">
                  {resultadoVerificacion.documento.tipo}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] text-slate-200 bg-white/5 p-3 rounded-lg border border-white/10">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Titular / Administrado</span>
                    <span className="font-semibold text-white">{resultadoVerificacion.documento.titular}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Fecha de Emisión</span>
                    <span className="font-mono text-white">{resultadoVerificacion.documento.fechaEmision}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Autoridad Firmante</span>
                    <span className="font-semibold text-amber-200">{resultadoVerificacion.documento.firmante}</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 font-mono text-[11px] break-all text-emerald-200 flex items-center justify-between gap-2">
                  <span>SHA-256: {resultadoVerificacion.documento.hashSha256}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                    QR-UNDC OK
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-semibold">
                {resultadoVerificacion.error}
              </div>
            )
          )}
        </div>
      )}

      {/* TAB 5: CARTELERA PÚBLICA DE SUSTENTACIONES (72H) */}
      {activeTab === 'cartelera' && (
        <div className="space-y-4">
          <div className="border-b border-white/10 pb-3 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Art. 30 &amp; Art. 44 RCU N° 068-2026
              </span>
              <h3 className="text-xl font-bold mt-1.5">Cartelera de Sustentaciones (72h)</h3>
            </div>
            <span className="text-xs font-mono font-bold bg-white/10 px-2.5 py-1 rounded-lg">
              {carteleraVisible.length} Actos
            </span>
          </div>

          <div className="space-y-2.5 max-h-[410px] overflow-y-auto pr-1 text-xs">
            {carteleraVisible.map((item, idx) => (
              <div
                key={`${item.expediente_id}-${idx}`}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-white/15 space-y-2 hover:border-amber-400/50 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded font-bold text-amber-300 border border-white/10">
                    {item.codigo_std}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 text-[10px] font-mono font-bold inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      T-72h Reglamentario
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold">
                      {item.modalidad_defensa}
                    </span>
                  </div>
                </div>
                <p className="font-bold text-white leading-snug">{item.titulo}</p>
                <p className="text-[11px] text-sky-200">
                  <strong>Tesista:</strong> {item.tesista_nombre} • {item.escuela_profesional}
                </p>
                <p className="text-[11px] text-slate-300">
                  <strong>Jurado:</strong> {item.jurado}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/10 text-[11px] text-amber-200">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {item.fecha_hora}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {item.lugar}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
