import React, { useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Download,
  Award,
  Users,
  UserCheck,
  Calendar,
  ChevronDown,
  ChevronUp,
  ShieldCheck
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  Usuario,
  TipoDocumentoOficial,
  SelloDependenciaAnexo9
} from '../../types';
import {
  dbService,
  validarPermisoYPrecondicion,
  ANEXO9_DEPENDENCIA_ROLES
} from '../../services/db';
import { TurnoEstadoBanner, CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { Stepper } from '../layout/Stepper';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { emitAppToast } from '../common/ToastContainer';

interface ExpedienteSeguimientoViewProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onBack?: () => void;
  onRefresh?: () => void;
}

export const ExpedienteSeguimientoView: React.FC<ExpedienteSeguimientoViewProps> = ({
  expediente,
  currentUser,
  onBack,
  onRefresh
}) => {
  const [expandedPhase, setExpandedPhase] = useState<number | null>(Math.min(9, Math.max(1, expediente.etapa_actual)));
  const [docModal, setDocModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
  }>({ isOpen: false, tipo: 'FORMATO_A1', data: null });

  const [archivoFormato01, setArchivoFormato01] = useState('Formato_01_Firmado_UNDC.pdf');
  const [archivoAutorizacionRepo, setArchivoAutorizacionRepo] = useState('Autorizacion_Repositorio_Firmada.pdf');
  const [orcidInput, setOrcidInput] = useState(expediente.solicitud_repositorio_data?.orcid || '0000-0002-1825-0097');
  const [descargoSubsanacion, setDescargoSubsanacion] = useState(
    'Se han levantado integralmente las observaciones metodológicas y de redacción indicadas por el Jurado Evaluador.'
  );

  const jurado = dbService.getJuradoByExpedienteId(expediente.id);
  const informes = dbService.getInformesByExpediente(expediente.id);
  const sust = dbService.getSustentacionByExpediente(expediente.id);

  const isTesista = currentUser.rol === 'Tesista';

  const permSubirFormatoStd = validarPermisoYPrecondicion('E1_ENVIAR_SOLICITUD_STD', currentUser.rol, expediente);
  const permSubsanarProy = validarPermisoYPrecondicion('E3_SUBSANAR_PROYECTO', currentUser.rol, expediente, { jurado });
  const permSolicitarRepo = validarPermisoYPrecondicion('E7_SOLICITAR_INCLUSION_REPOSITORIO', currentUser.rol, expediente, { sust });

  const openDoc = (tipo: TipoDocumentoOficial, data: any) => {
    setDocModal({ isOpen: true, tipo, data });
  };

  const handleUploadFormato01 = () => {
    try {
      dbService.actualizarSubactividadEtapa1(
        expediente.id,
        'PENDIENTE_DERIVACION_STD',
        'Formato N° 01 firmado y requisitos adjuntos dentro del plazo de 15 días.'
      );
      dbService.agregarNotificacion({
        expediente_id: expediente.id,
        codigo_std: expediente.codigo_std,
        origen_rol: 'Tesista',
        origen_nombre: expediente.tesista_nombre,
        destino_rol: 'Mesa de Partes (STD)',
        tipo_documento: 'SOLICITUD',
        canal: 'STD',
        asunto: `Ingreso de Formato N° 01 — ${expediente.codigo_std}`,
        mensaje: `Se adjunta documento ${archivoFormato01} dentro del plazo de 15 días.`,
        leido: false,
        prioridad: 'ALTA'
      });
      emitAppToast({
        title: 'Formato N° 01 Remitido',
        message: 'Documento adjuntado y derivado a Mesa de Partes (STD) UNDC.',
        variant: 'success'
      });
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    }
  };

  const handleSubsanarAnteproyecto = () => {
    try {
      dbService.subsanarObservacionesProyecto(
        expediente.id,
        `Proyecto_Subsanado_${expediente.codigo_std}.pdf`,
        descargoSubsanacion
      );
      emitAppToast({
        title: 'Subsanación Registrada',
        message: 'Anteproyecto corregido y matriz de absolución enviados al Jurado Evaluador.',
        variant: 'success'
      });
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    }
  };

  const handleSubirAutorizacionRepo = () => {
    try {
      dbService.solicitarInclusionRepositorioTesista(expediente.id, {
        archivo_tesis_final_url: `/uploads/${archivoAutorizacionRepo}`,
        autorizacion_acceso_abierto: true,
        tipo_publicacion_repositorio: 'ACCESO_ABIERTO',
        licencia: 'CC BY-NC-ND 4.0',
        orcid: orcidInput.trim() || '0000-0002-1825-0097',
        resumen_es: expediente.resumen || 'Tesis de investigación científica aprobada UNDC.',
        abstract_en: 'Approved scientific research thesis UNDC.',
        palabras_clave: ['Investigación', 'Ingeniería', 'UNDC'],
        canal: 'Mesa de Partes',
        fecha_solicitud: new Date().toISOString().substring(0, 10)
      });
      emitAppToast({
        title: 'Autorización Enviada',
        message: 'Autorización del Repositorio Institucional cargada y notificada a la Unidad de Investigación.',
        variant: 'success'
      });
      onRefresh?.();
    } catch (err: any) {
      emitAppToast({ title: 'Acción bloqueada', message: err.message, variant: 'warning' });
    }
  };

  const faseCumplida = (faseNum: number) => {
    const et = expediente.etapa_actual;
    switch (faseNum) {
      case 1:
        return Boolean(expediente.resolucion_asesor_nro || expediente.resolucion_asesor_data || et >= 2);
      case 2:
        return Boolean(expediente.proyecto_url && expediente.vbo_asesor_proyecto?.emitido);
      case 3:
        return Boolean(expediente.resolucion_jurado_nro || jurado?.resolucion_jurado || et >= 3);
      case 4:
        return Boolean(expediente.resolucion_aprobacion_proyecto || et >= 4);
      case 5:
        return informes.filter(i => i.conformidad_asesor === 'APROBADO').length >= 3 || et >= 5;
      case 6:
        return Boolean(expediente.informe_final_url && sust?.aptitud_jurado === 'APTO');
      case 7:
        return Boolean(expediente.resolucion_sustentacion_nro || sust?.fecha_hora_defensa || et >= 6);
      case 8:
        return Boolean(sust?.acta_sustentacion_data || sust?.nota_acta || expediente.acta_sustentacion_data || et >= 7);
      case 9:
        return Boolean((expediente.estado_expediente as string) === 'CONCLUIDO' || expediente.constancia_repositorio_data);
      default:
        return false;
    }
  };

  const obsPresidente =
    expediente.dictamenes_detallados?.presidente?.observaciones ||
    (jurado?.dictamen_presidente && jurado.dictamen_presidente !== 'PENDIENTE'
      ? `Dictamen ${jurado.dictamen_presidente}${jurado.presidente_nombre ? ` — ${jurado.presidente_nombre}` : ''}`
      : 'Sin observaciones registradas aún por el Jurado Presidente.');
  const obsSecretario =
    expediente.dictamenes_detallados?.secretario?.observaciones ||
    (jurado?.dictamen_secretario && jurado.dictamen_secretario !== 'PENDIENTE'
      ? `Dictamen ${jurado.dictamen_secretario}${jurado.secretario_nombre ? ` — ${jurado.secretario_nombre}` : ''}`
      : 'Sin observaciones registradas aún por el Jurado Secretario.');
  const obsVocal =
    expediente.dictamenes_detallados?.vocal?.observaciones ||
    (jurado?.dictamen_vocal && jurado.dictamen_vocal !== 'PENDIENTE'
      ? `Dictamen ${jurado.dictamen_vocal}${jurado.vocal_nombre ? ` — ${jurado.vocal_nombre}` : ''}`
      : 'Sin observaciones registradas aún por el Jurado Vocal.');

  const renderPhaseBody = (faseNum: number) => {
    switch (faseNum) {
      case 1:
        return (
          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-200">
            <p className="text-slate-600 dark:text-slate-300">
              Descargue el <strong>Formato N° 01</strong> con los datos de su proyecto y adjunte el documento debidamente firmado en el plazo reglamentario de 15 días.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  openDoc('FORMATO_A1', {
                    codigo_std: expediente.codigo_std,
                    tesista_nombre: expediente.tesista_nombre,
                    tesista_codigo: expediente.formato_a1_data?.tesista_codigo || '202010452',
                    facultad: expediente.facultad,
                    escuela_profesional: expediente.escuela_profesional,
                    linea_investigacion: expediente.linea_investigacion,
                    titulo: expediente.titulo,
                    asesor_nombre: expediente.asesor_nombre,
                    resumen: expediente.resumen
                  })
                }
                className="px-3.5 py-2 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-md text-xs inline-flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>GENERAR FORMATO N° 01 (PDF)</span>
              </button>

              {isTesista && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={archivoFormato01}
                    onChange={e => setArchivoFormato01(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded text-xs font-mono"
                    aria-label="Nombre de archivo Formato 01"
                  />
                  <button
                    type="button"
                    disabled={!permSubirFormatoStd.permitido}
                    onClick={handleUploadFormato01}
                    className="px-3.5 py-2 bg-[#146c43] hover:bg-[#105736] text-white font-bold rounded-md text-xs inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>AÑADIR DOCUMENTO</span>
                  </button>
                </div>
              )}
            </div>
            {!permSubirFormatoStd.permitido && isTesista && <CandadoAccionAlert permiso={permSubirFormatoStd} />}
            <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px]">
              <strong>Estado Requisitos:</strong>{' '}
              {expediente.resolucion_asesor_nro
                ? `Designación de Asesor oficializada (${expediente.resolucion_asesor_nro})`
                : expediente.informe_tecnico_data
                ? `Informe Técnico UI emitido (${expediente.informe_tecnico_data.numero_informe}) — En espera de RD Decanato`
                : 'En verificación por Mesa de Partes (STD) / Unidad de Investigación.'}
            </div>
          </div>
        );

      case 2: {
        const proyectoNombre =
          expediente.proyecto_nombre || (expediente.proyecto_url ? expediente.proyecto_url.split('/').pop() : '');
        const puedeDescargarProyecto = Boolean(
          expediente.proyecto_url &&
            (expediente.proyecto_url.startsWith('http://') ||
              expediente.proyecto_url.startsWith('https://') ||
              expediente.proyecto_url.startsWith('data:') ||
              expediente.proyecto_url.startsWith('blob:') ||
              expediente.proyecto_url.startsWith('/api/files/'))
        );

        const descargarProyecto = () => {
          const url = expediente.proyecto_url;
          if (!url) return;
          const cleanName = proyectoNombre || `Anteproyecto_${expediente.codigo_std}.pdf`;
          if (url.startsWith('data:')) {
            try {
              const [meta, b64] = url.split(',');
              const mime = meta.match(/data:([^;]+)/)?.[1] || 'application/pdf';
              const bin = atob(b64 || '');
              const bytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
              const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
              const a = document.createElement('a');
              a.href = blobUrl;
              a.download = cleanName;
              a.click();
              setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
              return;
            } catch {
              // Fallback directo
            }
          }
          const finalUrl = url.includes('/api/files/') && !url.includes('download=') ? `${url}?download=1` : url;
          const a = document.createElement('a');
          a.href = finalUrl;
          a.download = cleanName;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.click();
        };

        return (
          <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Anteproyecto PDF</span>
                <p className="font-mono font-bold mt-0.5 truncate" title={proyectoNombre || 'Pendiente de carga'}>
                  {proyectoNombre || 'Pendiente de carga'}
                </p>
                {expediente.proyecto_hash_sha256 && (
                  <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 truncate">
                    SHA-256: {expediente.proyecto_hash_sha256.slice(0, 14)}...
                  </p>
                )}
                {puedeDescargarProyecto && (
                  <button
                    type="button"
                    onClick={descargarProyecto}
                    className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0b5394] hover:bg-[#083e70] text-white text-[11px] font-bold"
                  >
                    <Download className="w-3 h-3" />
                    <span>Descargar PDF</span>
                  </button>
                )}
              </div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400">V°B° Asesor</span>
                <p className={`font-bold mt-0.5 ${expediente.vbo_asesor_proyecto?.emitido ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {expediente.vbo_asesor_proyecto?.emitido ? 'OTORGADO' : 'PENDIENTE DE ASESOR'}
                </p>
              </div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400">Similitud BOT / RCO 503</span>
                <p className="font-bold mt-0.5">
                  {expediente.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}%{' '}
                  {expediente.similitud_validada_ui ? '(Validado UI)' : ''}
                </p>
              </div>
            </div>
          </div>
        );
      }

      case 3:
        return (
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
            <p>
              <strong>Resolución de Jurado Evaluador:</strong>{' '}
              <span className="font-mono font-bold text-[#0b5394] dark:text-sky-300">
                {expediente.resolucion_jurado_nro || jurado?.resolucion_jurado || 'Pendiente de asignación por Comité / Decanato'}
              </span>
            </p>
            {jurado ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">PRESIDENTE:</span>
                  <p className="font-bold">{jurado.presidente_nombre}</p>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">SECRETARIO:</span>
                  <p className="font-bold">{jurado.secretario_nombre}</p>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">VOCAL:</span>
                  <p className="font-bold">{jurado.vocal_nombre}</p>
                </div>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400">ACCESITARIO:</span>
                  <p className="font-bold">{jurado.accesitario_1_nombre || 'Por asignar'}</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-500">El Comité de Investigación aún no registra la terna de jurados.</p>
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                <div className="bg-[#0b5394] text-white px-3 py-1.5 font-bold text-[11px]">
                  OBSERVACIÓN N° 1 (JURADO PRESIDENTE)
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 min-h-[56px]">
                  {obsPresidente}
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                <div className="bg-[#0b5394] text-white px-3 py-1.5 font-bold text-[11px]">
                  OBSERVACIÓN N° 2 (JURADO SECRETARIO)
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 min-h-[56px]">
                  {obsSecretario}
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                <div className="bg-[#0b5394] text-white px-3 py-1.5 font-bold text-[11px]">
                  OBSERVACIÓN N° 3 (JURADO VOCAL)
                </div>
                <div className="p-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 min-h-[56px]">
                  {obsVocal}
                </div>
              </div>
            </div>

            {isTesista && permSubsanarProy.permitido && (
              <div className="p-3 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/30 space-y-2">
                <label className="block font-bold text-amber-900 dark:text-amber-200">
                  Subsanar Observaciones del Jurado:
                </label>
                <textarea
                  rows={2}
                  value={descargoSubsanacion}
                  onChange={e => setDescargoSubsanacion(e.target.value)}
                  className="w-full p-2 rounded border border-amber-300 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSubsanarAnteproyecto}
                  className="px-3.5 py-1.5 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded text-xs"
                >
                  ENVIAR SUBSANACIÓN DE ANTEPROYECTO
                </button>
              </div>
            )}

            <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px]">
              <strong>Resolución de Aprobación de Proyecto:</strong>{' '}
              {expediente.resolucion_aprobacion_proyecto || 'Pendiente de firma Decanal'}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-2.5 text-xs">
            {[1, 2, 3].map(num => {
              const inf = informes.find(i => i.numero_informe === num);
              return (
                <div key={num} className="border border-[#0b5394]/40 rounded overflow-hidden">
                  <div className="bg-[#0b5394] text-white px-3 py-1.5 font-bold flex items-center justify-between text-[11px]">
                    <span>INFORME PARCIAL NÚMERO {num} ({num * 90} DÍAS)</span>
                    <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px]">
                      {inf?.conformidad_asesor || 'PENDIENTE'}
                    </span>
                  </div>
                  <div className="p-3 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 font-bold">Fecha Inicio / Fin:</span>
                      <p className="font-semibold">
                        {expediente.fecha_creacion} → {inf?.fecha_subida || inf?.fecha_limite || `Día ${num * 90}`}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold">Archivo Presentado:</span>
                      <p className="font-mono truncate">{inf?.archivo_url || 'Sin archivo cargado'}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold">Observaciones del Asesor:</span>
                      <p>{inf?.comentarios_asesor || 'Pendiente de revisión por el asesor.'}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 6:
        return (
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400">Informe Final PDF</span>
                <p className="font-bold mt-0.5 truncate">{expediente.informe_final_url || 'Pendiente'}</p>
              </div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400">Constancia Similitud Anexo 2</span>
                <p className="font-bold mt-0.5">
                  {expediente.constancia_similitud_anexo2_emitida ? 'EMITIDA (Conforme)' : 'Pendiente UI'}
                </p>
              </div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400">Dictamen de Aptitud</span>
                <p className="font-bold mt-0.5">{sust?.aptitud_jurado || 'PENDIENTE'}</p>
              </div>
            </div>
          </div>
        );

      case 7:
        return (
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
            <div className="p-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-[#0b5394] dark:text-sky-300 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>FINAL DE LA INVESTIGACIÓN Y FECHA DE SUSTENTACIÓN</span>
                </p>
                <p className="mt-1">
                  <strong>Fecha Fijada:</strong>{' '}
                  {sust?.fecha_hora_defensa ||
                    (sust?.fecha_defensa ? `${sust.fecha_defensa} ${sust.hora_defensa || ''}` : 'Pendiente de programación por Decanato / Jurado')}
                </p>
                <p>
                  <strong>Lugar:</strong> {sust?.lugar_defensa || 'Auditorio Principal UNDC'}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold">
                  Tasas TUPA: {sust?.pago_tasas_validado ? 'PAGADO Y VALIDADO' : 'PENDIENTE'}
                </span>
                <p className="text-[11px] font-mono mt-1">
                  {expediente.resolucion_sustentacion_nro || sust?.resolucion_sustentacion || 'Sin RD de Sustentación'}
                </p>
              </div>
            </div>
          </div>
        );

      case 8: {
        const nota = expediente.acta_sustentacion_data?.nota_cuantitativa ?? sust?.nota_acta;
        const mencion =
          nota !== undefined
            ? nota >= 18
              ? 'EXCELENTE / BUENO'
              : nota >= 14
              ? 'BUENO / APROBADO'
              : 'OBSERVADO'
            : 'PENDIENTE';
        return (
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
            <div className="p-3 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  SUSTENTACIÓN DE INFORME FINAL — RESULTADO OFICIAL
                </p>
                <p className="text-base font-black text-emerald-900 dark:text-emerald-100 mt-0.5">
                  CALIFICACIÓN OBTENIDA: {nota !== undefined ? `${mencion} / ${nota}` : 'Pendiente de defensa pública'}
                </p>
              </div>
              <div className="text-right text-[11px]">
                <p>
                  <strong>Acta N°:</strong> {expediente.acta_sustentacion_data?.numero_acta || 'Pendiente'}
                </p>
                <p>
                  <strong>Hoja de Conformidad:</strong>{' '}
                  {expediente.hoja_conformidad_data?.firmada || sust?.hoja_conformidad_firmada ? 'FIRMADA POR JURADO' : 'Pendiente'}
                </p>
              </div>
            </div>
          </div>
        );
      }

      case 9: {
        const sellos = Object.keys(ANEXO9_DEPENDENCIA_ROLES) as SelloDependenciaAnexo9['dependencia_id'][];
        return (
          <div className="space-y-3 text-xs text-slate-700 dark:text-slate-200">
            <p>
              Descargue la autorización del Repositorio Institucional UNDC, fírmela y súbala para culminar su trámite de titulación y Anexo 9.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  openDoc('CONSTANCIA_REPOSITORIO', {
                    numero_constancia: expediente.constancia_repositorio_data?.numero_constancia || 'AUT-REPO-UNDC-2026',
                    codigo_std: expediente.codigo_std,
                    tesista_nombre: expediente.tesista_nombre,
                    titulo: expediente.titulo,
                    handle_url: expediente.constancia_repositorio_data?.url_repositorio || 'https://repositorio.undc.edu.pe',
                    doi: expediente.constancia_repositorio_data?.doi || 'Pendiente de publicación Biblioteca',
                    fecha_emision: new Date().toLocaleDateString('es-PE')
                  })
                }
                className="px-3.5 py-2 bg-[#7c4a21] hover:bg-[#5f3818] text-white font-bold rounded-md text-xs inline-flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>DESCARGAR AUTORIZACIÓN</span>
              </button>

              {isTesista && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={orcidInput}
                    onChange={e => setOrcidInput(e.target.value)}
                    placeholder="ORCID"
                    className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded text-xs font-mono w-40"
                  />
                  <input
                    type="text"
                    value={archivoAutorizacionRepo}
                    onChange={e => setArchivoAutorizacionRepo(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded text-xs font-mono w-56"
                  />
                  <button
                    type="button"
                    disabled={!permSolicitarRepo.permitido}
                    onClick={handleSubirAutorizacionRepo}
                    className="px-3.5 py-2 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-md text-xs inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>AÑADIR DOCUMENTO</span>
                  </button>
                </div>
              )}
            </div>
            {!permSolicitarRepo.permitido && isTesista && <CandadoAccionAlert permiso={permSolicitarRepo} />}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {sellos.map(depId => {
                const an9 = dbService.getAnexo9NoAdeudo(expediente.id);
                const firmado = Boolean(an9[depId]);
                return (
                  <div
                    key={depId}
                    className={`p-2 rounded border text-[11px] ${
                      firmado
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <p className="font-bold truncate">{depId.replace('_', ' ').toUpperCase()}</p>
                    <p className="text-[10px]">{firmado ? '✓ Sello Conforme' : 'Pendiente'}</p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const FASES = [
    { num: 1, titulo: 'VERIFICAR REQUISITOS' },
    { num: 2, titulo: 'PRESENTACIÓN DE ANTEPROYECTO' },
    { num: 3, titulo: 'ASIGNAR JURADO' },
    { num: 4, titulo: 'REVISIÓN DE ANTEPROYECTO' },
    { num: 5, titulo: 'DESARROLLO DE INFORMES PARCIALES' },
    { num: 6, titulo: 'PRESENTACIÓN DE INFORME FINAL' },
    { num: 7, titulo: 'FINAL DE LA INVESTIGACIÓN y FECHA DE SUSTENTACIÓN' },
    { num: 8, titulo: 'SUSTENTACIÓN DE INFORME FINAL' },
    { num: 9, titulo: 'FINAL DE SUSTENTACIÓN' }
  ];

  return (
    <div className="space-y-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#0b5394] dark:text-sky-300 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>VOLVER AL LISTADO</span>
        </button>
      )}

      {/* Stepper Horizontal Interactivo de Flujo (7 Etapas y Candados) */}
      <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <Stepper
          currentStage={expediente.etapa_actual}
          codigoExpediente={expediente.codigo_std}
          expediente={expediente}
          onSelectStage={stage => {
            const stageToPhaseMap: Record<number, number> = {
              1: 1,
              2: 2,
              3: 4,
              4: 5,
              5: 6,
              6: 8,
              7: 9
            };
            setExpandedPhase(stageToPhaseMap[stage] || stage);
          }}
        />
      </div>

      <TurnoEstadoBanner
        currentUser={currentUser}
        expediente={expediente}
        jurado={jurado}
        informes={informes}
        sust={sust}
      />

      {/* 1. DETALLES DEL PROYECTO */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <FileText className="w-4 h-4" />
          <span>DETALLES DEL PROYECTO</span>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="md:col-span-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Título del Proyecto:</span>
            <p className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{expediente.titulo}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Código STD:</span>
            <p className="font-mono font-bold text-[#0b5394] dark:text-sky-300">{expediente.codigo_std}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Tipo / Modalidad:</span>
            <p className="font-semibold">
              {expediente.nivel_academico || 'PREGRADO'} — {expediente.modalidad_titulacion || 'Tesis de Pregrado'}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Escuela Profesional:</span>
            <p className="font-semibold">{expediente.escuela_profesional}</p>
          </div>
          <div className="md:col-span-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Línea de Investigación:</span>
            <p className="font-semibold">{expediente.linea_investigacion}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Fecha de Inicio:</span>
            <p className="font-semibold">{expediente.fecha_creacion}</p>
          </div>
        </div>
      </section>

      {/* 2. DATOS DEL TRÁMITE */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          <span>DATOS DEL TRÁMITE</span>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Estado General:</span>
            <p className="font-black text-emerald-700 dark:text-emerald-300">{expediente.estado_expediente}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Etapa Actual:</span>
            <p className="font-bold">Etapa {expediente.etapa_actual} de 7</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">RD Asesor:</span>
            <p className="font-mono">{expediente.resolucion_asesor_nro || 'Pendiente'}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">RD Jurado / Proyecto:</span>
            <p className="font-mono">
              {expediente.resolucion_jurado_nro || 'Pendiente'} / {expediente.resolucion_aprobacion_proyecto || 'Pendiente'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. AUTORES DEL PROYECTO */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span>AUTORES DEL PROYECTO</span>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Autor Principal (Tesista):</span>
            <p className="font-bold text-slate-900 dark:text-white">{expediente.tesista_nombre}</p>
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase">Segundo Autor (Coautor):</span>
            <p className="font-semibold text-slate-600 dark:text-slate-300">
              {expediente.coautor_nombre || 'Investigación Individual'}
            </p>
          </div>
        </div>
      </section>

      {/* 4. ASESOR DEL PROYECTO */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <UserCheck className="w-4 h-4" />
          <span>ASESOR DEL PROYECTO</span>
        </div>
        <div className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="font-bold text-slate-900 dark:text-white">{expediente.asesor_nombre || 'Por designar'}</p>
          <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#0b5394] font-bold">
            {expediente.resolucion_asesor_nro ? `Designado: ${expediente.resolucion_asesor_nro}` : 'Pendiente RD de designación'}
          </span>
        </div>
      </section>

      {/* 5. CO ASESOR DEL PROYECTO */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <UserCheck className="w-4 h-4" />
          <span>CO ASESOR DEL PROYECTO</span>
        </div>
        <div className="p-4 text-xs">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            {expediente.coasesor_nombre || 'No registrado'}
          </p>
        </div>
      </section>

      {/* 6. FASES DEL PROYECTO */}
      <section className="border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
        <div className="bg-[#0b5394] text-white px-4 py-2 font-black text-xs tracking-wide uppercase flex items-center gap-2">
          <Award className="w-4 h-4" />
          <span>FASES DEL PROYECTO</span>
        </div>
        <div className="p-4 space-y-2.5">
          {FASES.map(fase => {
            const done = faseCumplida(fase.num);
            const isOpen = expandedPhase === fase.num;
            return (
              <div
                key={fase.num}
                className={`border rounded-md transition-colors ${
                  done
                    ? 'border-emerald-300 bg-white dark:bg-slate-900'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#0b5394] dark:text-sky-400 shrink-0" />
                    )}
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                      {fase.num}. {fase.titulo}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        done
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {done ? 'COMPLETADO' : 'EN PROCESO / PENDIENTE'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedPhase(isOpen ? null : fase.num)}
                    className="px-3 py-1.5 bg-[#0b5394] hover:bg-[#083e70] text-white text-[11px] font-bold rounded inline-flex items-center gap-1 shrink-0"
                  >
                    <span>DETALLES</span>
                    {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {isOpen && (
                  <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40">
                    {renderPhaseBody(fase.num)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {docModal.isOpen && (
        <DocumentViewerModal
          isOpen={docModal.isOpen}
          onClose={() => setDocModal(prev => ({ ...prev, isOpen: false }))}
          tipo={docModal.tipo}
          data={docModal.data}
        />
      )}
    </div>
  );
};
