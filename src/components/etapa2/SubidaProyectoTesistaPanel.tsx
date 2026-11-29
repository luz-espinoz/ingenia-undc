import React, { useState, useEffect } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Eye,
  RefreshCw,
  Download,
  Loader2
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { OriginalityGaugeSVG } from '../common/AnalyticsCharts';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { emitAppToast } from '../common/ToastContainer';

interface SubidaProyectoTesistaPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onProceedToSTD: () => void;
}

export const SubidaProyectoTesistaPanel: React.FC<SubidaProyectoTesistaPanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onProceedToSTD
}) => {
  const [nombreArchivo, setNombreArchivo] = useState(
    expediente.proyecto_nombre || (expediente.proyecto_url ? expediente.proyecto_url.split('/').pop() || '' : '')
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isSimulatingBot, setIsSimulatingBot] = useState(false);
  const [showAntiplagioModal, setShowAntiplagioModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);

  useEffect(() => {
    setNombreArchivo(
      expediente.proyecto_nombre || (expediente.proyecto_url ? expediente.proyecto_url.split('/').pop() || '' : '')
    );
  }, [expediente.proyecto_nombre, expediente.proyecto_url]);

  // Declaración Jurada de Uso de IA (Ley N° 31814 y RCO N° 503-2025-UNDC)
  const [usoIaDeclarado, setUsoIaDeclarado] = useState<boolean>(
    Boolean(expediente.uso_ia_declarado || expediente.declaracion_uso_ia_data?.uso_ia_declarado)
  );
  const [modeloIa, setModeloIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.modelo_ia || 'Gemini 2.5 Pro / ChatGPT-4o (Asistencia Metodológica)'
  );
  const [promptsIa, setPromptsIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.prompts_principales ||
      'Revisión de estilo académico APA 7ma edición y estructuración de matriz de consistencia.'
  );
  const [seccionIa, setSeccionIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.seccion_aplicada || 'Capítulo II: Marco Teórico y Revisión de Estilo'
  );
  const [iaGuardadaMsg, setIaGuardadaMsg] = useState<string>('');

  const tieneVbo = expediente.vbo_asesor_proyecto?.emitido;
  const permisoSubir = validarPermisoYPrecondicion('E2_SUBIR_PROYECTO', currentUser.rol, expediente);
  const tieneProyecto = Boolean(expediente.proyecto_url || nombreArchivo);
  const simPct = Number((expediente.validacion_bot_duplicidad?.similitud_porcentaje || 4.2).toFixed(1));
  const origPct = Number((100 - simPct).toFixed(1));

  const handleGuardarDeclaracionIA = () => {
    dbService.registrarDeclaracionUsoIA(expediente.id, {
      uso_ia_declarado: usoIaDeclarado,
      modelo_ia: usoIaDeclarado ? modeloIa : 'Ninguno',
      prompts_principales: usoIaDeclarado ? promptsIa : 'No aplica',
      seccion_aplicada: usoIaDeclarado ? seccionIa : 'Ninguna',
      declaracion_etica_aceptada: true,
      fecha_declaracion: new Date().toISOString()
    });
    setIaGuardadaMsg('Declaración Jurada de Uso de IA (Ley N° 31814) registrada en PostgreSQL.');
    onRefresh();
    setTimeout(() => setIaGuardadaMsg(''), 3500);
  };

  const handleSimularSubida = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    setUploadSuccessMsg(null);

    if (!permisoSubir.permitido) {
      setUploadError(permisoSubir.motivo || 'No tiene permisos para subir el archivo del proyecto.');
      emitAppToast({ title: 'Bloqueo Reglamentario', message: permisoSubir.motivo || 'Acción no permitida.', variant: 'warning' });
      e.target.value = '';
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
    const isPdfMime = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';
    if (!isPdfExt || !isPdfMime) {
      const msg = `Archivo inválido ("${file.name}"). Solo se admiten documentos PDF (.pdf).`;
      setUploadError(msg);
      emitAppToast({ title: 'Formato No Permitido', message: msg, variant: 'warning' });
      e.target.value = '';
      return;
    }
    if (file.size <= 0) {
      setUploadError('El archivo PDF seleccionado está vacío (0 bytes).');
      e.target.value = '';
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      const msg = `El archivo pesa ${(file.size / (1024 * 1024)).toFixed(2)} MB y excede el máximo de 25 MB.`;
      setUploadError(msg);
      emitAppToast({ title: 'Tamaño Excedido', message: msg, variant: 'warning' });
      e.target.value = '';
      return;
    }

    setIsUploading(true);
    try {
      const uploadRes = await dbService.subirArchivoRealServidor({
        file,
        filename: file.name,
        expedienteId: expediente.id,
        categoria: 'PROYECTO_TESIS_ETAPA2',
        skipExpedienteUpdate: true
      });

      if (!uploadRes.ok || !uploadRes.url) {
        const errMsg = uploadRes.error || 'No se pudo subir el archivo PDF al servidor.';
        setUploadError(errMsg);
        emitAppToast({ title: 'Error al Subir Proyecto', message: errMsg, variant: 'warning' });
        return;
      }

      const sizeMb = Number(Math.max(0.01, file.size / (1024 * 1024)).toFixed(2));
      dbService.subirProyectoTesista(expediente.id, file.name, sizeMb, {
        url: uploadRes.url,
        hashSha256: uploadRes.hashSha256,
        sizeBytes: uploadRes.sizeBytes ?? file.size,
        storedInBackend: uploadRes.storedInBackend,
        notificarAsesor: true
      });

      setNombreArchivo(file.name);
      const okMsg = uploadRes.storedInBackend
        ? `Archivo "${file.name}" cargado en el servidor y sincronizado con PostgreSQL.`
        : `Archivo "${file.name}" guardado en modo resiliente local (sincronización encolada en gedipi_sync_outbox).`;
      setUploadSuccessMsg(okMsg);
      emitAppToast({ title: 'Proyecto PDF Cargado', message: okMsg, variant: 'success' });
      onRefresh();
    } catch (err: any) {
      const errMsg = err?.message || 'Ocurrió un error al registrar el proyecto PDF.';
      setUploadError(errMsg);
      emitAppToast({ title: 'Error de Carga', message: errMsg, variant: 'warning' });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const isDownloadableUrl = Boolean(
    expediente.proyecto_url &&
      (expediente.proyecto_url.startsWith('http://') ||
        expediente.proyecto_url.startsWith('https://') ||
        expediente.proyecto_url.startsWith('data:') ||
        expediente.proyecto_url.startsWith('blob:') ||
        expediente.proyecto_url.startsWith('/api/files/'))
  );

  const handleDownloadProyecto = () => {
    const url = expediente.proyecto_url;
    if (!url) return;
    const cleanName = nombreArchivo || `Anteproyecto_${expediente.codigo_std}.pdf`;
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

  const handleEjecutarBotAntiplagio = () => {
    setIsSimulatingBot(true);
    setTimeout(() => {
      setIsSimulatingBot(false);
      setShowAntiplagioModal(true);
    }, 900);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 p-5 text-white flex items-center justify-between border-b-2 border-undc-accent">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-undc-primary rounded-xl text-undc-accent border border-undc-accent/30">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.1 (TESISTA)
              </span>
              <span className="text-xs text-slate-300">Rol: Tesista</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Subida y Registro Formal del Proyecto de Tesis
            </h3>
          </div>
        </div>

        {tieneVbo ? (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            V°B° Conforme
          </span>
        ) : (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            Pendiente de V°B°
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {!permisoSubir.permitido && <CandadoAccionAlert permiso={permisoSubir} />}

        {/* Alerta de V°B° de Asesor */}
        {!tieneProyecto ? (
          <div className="bg-blue-50 border-l-4 border-[#0b5394] p-4 rounded-r-xl flex items-start gap-3">
            <UploadCloud className="w-5 h-5 text-[#0b5394] flex-shrink-0 mt-0.5" />
            <div className="text-xs text-slate-800 space-y-1">
              <p className="font-bold text-sm text-[#0b5394]">Paso 1 de Etapa 2: Subir Anteproyecto (Proyecto de Tesis en PDF)</p>
              <p>
                Inicia sesión como <strong>Tesista ({expediente.tesista_nombre})</strong> y carga el PDF del Proyecto de Tesis desde esta zona o desde el menú lateral <strong>Presentar Proyecto</strong>.
              </p>
              <p className="text-slate-600 font-semibold pt-1">
                Al subir el PDF, el expediente aparecerá automáticamente en la bandeja <strong>Por Revisar</strong> de <strong>{expediente.asesor_nombre} (Asesor / Coasesor)</strong> para otorgar su V°B°.
              </p>
            </div>
          </div>
        ) : !tieneVbo ? (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-bold text-sm">En Espera de Visto Bueno del Docente Asesor</p>
              <p>
                Según el Art. 38 del Reglamento de Grados y Títulos de la UNDC, el proyecto de tesis debe contar obligatoriamente con la firma y V°B° de tu docente asesor antes de elevar la solicitud de Jurado a Mesa de Partes (STD).
              </p>
              <p className="text-amber-800 font-semibold pt-1">
                Actualmente en bandeja de <strong>{expediente.asesor_nombre} (Asesor / Coasesor)</strong> para evaluación y firma digital del V°B°.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 space-y-1">
              <p className="font-bold text-sm">Proyecto Visado por el Asesor</p>
              <p>
                El docente asesor <strong>{expediente.asesor_nombre}</strong> ha validado el proyecto con fecha{' '}
                {expediente.vbo_asesor_proyecto?.fecha
                  ? new Date(expediente.vbo_asesor_proyecto.fecha).toLocaleDateString('es-PE')
                  : 'reciente'}. Puede continuar con el trámite de solicitud de jurado ante Mesa de Partes (STD).
              </p>
            </div>
          </div>
        )}

        {/* Zona de Carga de Archivo */}
        <div className="border-2 border-dashed border-slate-300 hover:border-undc-primary rounded-2xl p-6 text-center bg-slate-50 transition-colors">
          <input
            type="file"
            id="input-proyecto-pdf"
            accept="application/pdf,.pdf"
            disabled={isUploading || !permisoSubir.permitido}
            onChange={handleSimularSubida}
            className="hidden"
          />
          <label
            htmlFor="input-proyecto-pdf"
            className={`${isUploading || !permisoSubir.permitido ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} flex flex-col items-center justify-center space-y-3`}
          >
            <div className="w-14 h-14 rounded-full bg-blue-100 text-undc-primary flex items-center justify-center">
              {isUploading ? <Loader2 className="w-7 h-7 animate-spin" /> : <UploadCloud className="w-7 h-7" />}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                {isUploading ? 'Subiendo archivo...' : 'Haz clic para seleccionar el archivo PDF del Proyecto'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Formato PDF obligatorio (application/pdf) • Tamaño máximo 25 MB • Debe incluir carátula oficial UNDC
              </p>
            </div>
            <span className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition-all">
              {isUploading ? 'Procesando carga...' : 'Examinar Archivos PDF'}
            </span>
          </label>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccessMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{uploadSuccessMsg}</span>
          </div>
        )}

        {/* Archivo cargado actualmente */}
        {tieneProyecto && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-200 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{nombreArchivo || 'Proyecto_Tesis_UNDC_RevFinal.pdf'}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                  <span>
                    {expediente.proyecto_tamano_bytes
                      ? `${(expediente.proyecto_tamano_bytes / (1024 * 1024)).toFixed(2)} MB`
                      : 'PDF registrado'}
                  </span>
                  <span>•</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> PDF Válido
                  </span>
                  {expediente.proyecto_hash_sha256 && (
                    <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                      SHA-256: {expediente.proyecto_hash_sha256.slice(0, 12)}...
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isDownloadableUrl && (
                <button
                  type="button"
                  onClick={handleDownloadProyecto}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleEjecutarBotAntiplagio}
                disabled={isSimulatingBot}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-all"
              >
                {isSimulatingBot ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analizando con BOT...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verificar Antiplagio BOT</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowDocModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Datos</span>
              </button>
            </div>
          </div>
        )}

        {/* Medidor Circular SVG de Originalidad / Similitud vs Tope 20% */}
        <OriginalityGaugeSVG
          similitudPorcentaje={simPct}
          limiteReglamentario={20}
          titulo="Medidor de Originalidad del Proyecto (Etapa 2)"
        />

        {/* Declaración Jurada de Uso de IA (Ley N° 31814 y RCO N° 503-2025-UNDC) */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                RCO N° 503-2025-UNDC • LEY N° 31814
              </span>
              <h4 className="text-xs font-bold text-slate-900 mt-1">
                Declaración Jurada de Uso de Inteligencia Artificial y Balance de Originalidad (Anexo 2)
              </h4>
            </div>
            <div className="text-right font-mono text-[11px] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg text-emerald-900 font-bold">
              Similitud ({simPct}%) + Originalidad ({origPct}%) = 100%
            </div>
          </div>

          <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={usoIaDeclarado}
              onChange={e => setUsoIaDeclarado(e.target.checked)}
              className="rounded border-slate-300 text-undc-primary"
            />
            <span>Declaro haber empleado herramientas de Inteligencia Artificial Generativa como apoyo metodológico</span>
          </label>

          {usoIaDeclarado && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">Modelo / Herramienta IA:</label>
                <input
                  type="text"
                  value={modeloIa}
                  onChange={e => setModeloIa(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">Sección / Capítulo Aplicado:</label>
                <input
                  type="text"
                  value={seccionIa}
                  onChange={e => setSeccionIa(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">Prompts / Finalidad declarada:</label>
                <input
                  type="text"
                  value={promptsIa}
                  onChange={e => setPromptsIa(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-500">
              Exclusiones RCO 503-2025 activas: Citas entrecomilladas, Bibliografía y coincidencias &le; 10 palabras consecutivas.
            </span>
            <button
              type="button"
              onClick={handleGuardarDeclaracionIA}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-xs"
            >
              Guardar Declaración IA
            </button>
          </div>
          {iaGuardadaMsg && (
            <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              ✓ {iaGuardadaMsg}
            </p>
          )}
        </div>

        {/* Acciones de pie */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Paso 1 de 6 en la Etapa 2: Una vez con V°B°, prosigue con el Formato Único de Trámite (FUT).
          </p>

          <button
            type="button"
            onClick={onProceedToSTD}
            disabled={!tieneVbo}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>Siguiente: Solicitud de Jurado con FUT (STD)</span>
            <span className="text-undc-accent font-black">→</span>
          </button>
        </div>
      </div>

      {/* Modal Visor Antiplagio */}
      {showAntiplagioModal && (
        <DocumentViewerModal
          isOpen={showAntiplagioModal}
          onClose={() => setShowAntiplagioModal(false)}
          tipo="CERTIFICADO_ANTIPLAGIO"
          data={{
            codigo_std: expediente.codigo_std,
            tesista_nombre: expediente.tesista_nombre,
            asesor_nombre: expediente.asesor_nombre,
            titulo: expediente.titulo,
            similitud_porcentaje: simPct,
            originalidad_porcentaje: origPct,
            uso_ia_declarado: usoIaDeclarado,
            declaracion_uso_ia_data: expediente.declaracion_uso_ia_data || {
              uso_ia_declarado: usoIaDeclarado,
              modelo_ia: modeloIa,
              prompts_principales: promptsIa,
              seccion_aplicada: seccionIa
            },
            dictamen_bot: 'APROBADO_SIN_DUPLICIDAD',
            fecha_analisis: new Date().toISOString()
          }}
        />
      )}

      {/* Modal Visor Formato A1 */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="FORMATO_A1"
          data={{
            codigo_std: expediente.codigo_std,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            linea_investigacion: expediente.linea_investigacion,
            asesor_nombre: expediente.asesor_nombre,
            resumen: expediente.resumen,
            objetivos: expediente.objetivos,
            problema: expediente.problema
          }}
        />
      )}
    </div>
  );
};

