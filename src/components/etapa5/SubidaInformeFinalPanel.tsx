import React, { useState } from 'react';
import {
  FileText,
  UploadCloud,
  FileCheck,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Eye,
  RefreshCw,
  Send,
  Download
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { OriginalityGaugeSVG } from '../common/AnalyticsCharts';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface SubidaInformeFinalPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const SubidaInformeFinalPanel: React.FC<SubidaInformeFinalPanelProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [nombreArchivo, setNombreArchivo] = useState(
    expediente.informe_final_nombre ||
      (expediente.informe_final_url ? expediente.informe_final_url.split('/').pop() || '' : '')
  );
  const [archivoFile, setArchivoFile] = useState<File | null>(null);
  const [paginas, setPaginas] = useState<number>(142);
  const [comentariosAsesor, setComentariosAsesor] = useState(
    expediente.vbo_asesor_informe_final?.comentarios ||
      'Habiendo verificado el levantamiento de observaciones y el cumplimiento de la estructura de investigación reglamentaria de la UNDC, otorgo mi visto bueno formal para la sustentación.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSimulandoBot, setIsSimulandoBot] = useState(false);
  const [showAntiplagioModal, setShowAntiplagioModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  // Declaración Jurada de Uso de IA (Ley N° 31814 y RCO N° 503-2025-UNDC)
  const [usoIaDeclarado, setUsoIaDeclarado] = useState<boolean>(
    Boolean(expediente.uso_ia_declarado || expediente.declaracion_uso_ia_data?.uso_ia_declarado)
  );
  const [modeloIa, setModeloIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.modelo_ia || 'Gemini 2.5 Pro / ChatGPT-4o'
  );
  const [promptsIa, setPromptsIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.prompts_principales ||
      'Corrección ortotipográfica y formato de tablas estadísticas APA 7.'
  );
  const [seccionIa, setSeccionIa] = useState<string>(
    expediente.declaracion_uso_ia_data?.seccion_aplicada || 'Capítulo IV: Discusión de Resultados y Redacción'
  );
  const simPctFinal = 3.8;
  const origPctFinal = Number((100 - simPctFinal).toFixed(1));

  const esAsesor = currentUser.rol === 'Asesor / Coasesor';
  const esTesista = currentUser.rol === 'Tesista';

  const tieneVboAsesor = expediente.vbo_asesor_informe_final?.emitido;
  const tieneInformeCargado = Boolean(expediente.informe_final_url);
  const tieneConstanciaAnexo2 = Boolean(expediente.constancia_similitud_anexo2_emitida);

  const permisoVboFinal = validarPermisoYPrecondicion('E5_VBO_ASESOR_INFORME_FINAL', currentUser.rol, expediente);
  const permisoSubirFinal = validarPermisoYPrecondicion('E5_SUBIR_INFORME_FINAL', currentUser.rol, expediente);
  const permisoAnexo2UI = validarPermisoYPrecondicion('E5_EMITIR_CONSTANCIA_SIMILITUD_ANEXO2', currentUser.rol, expediente, {
    porcentajeSimilitud: simPctFinal
  });

  // Asesor emite V°B° al informe final
  const handleEmitirVboAsesor = (aprobado: boolean) => {
    if (!permisoVboFinal.permitido) {
      alert(permisoVboFinal.motivo);
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      try {
        dbService.emitirVboAsesorInformeFinal(
          expediente.id,
          comentariosAsesor || (aprobado ? 'Informe final visado y aprobado para sustentación.' : 'Requiere correcciones.'),
          aprobado
        );
        setMensajeExito(
          aprobado
            ? '¡Visto Bueno (V°B°) otorgado con éxito al Informe Final de Tesis!'
            : 'Observaciones registradas. Notificado al tesista.'
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  // Unidad de Investigación emite Constancia de Similitud Anexo 2 (RCO 503-2025)
  const handleEmitirAnexo2UI = () => {
    try {
      dbService.emitirConstanciaSimilitudAnexo2(expediente.id, simPctFinal);
      setMensajeExito(`Constancia de Similitud Anexo 2 emitida (${simPctFinal}%). Jurado Evaluador habilitado.`);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Tesista sube el archivo de informe final
  const handleSubirInformeTesista = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoSubirFinal.permitido) {
      alert(permisoSubirFinal.motivo);
      return;
    }
    if (!tieneVboAsesor) {
      alert('Regla institucional: Debe contar con el Visto Bueno (V°B°) formal de su asesor antes de presentar el informe final a los jurados.');
      return;
    }
    if (!archivoFile) {
      alert('Debe seleccionar un archivo PDF real (.pdf) desde su equipo para cargar el Informe Final.');
      return;
    }

    setIsSubmitting(true);
    try {
      const up = await dbService.subirArchivoRealServidor({
        file: archivoFile,
        filename: archivoFile.name,
        expedienteId: expediente.id,
        categoria: 'INFORME_FINAL_ETAPA5',
        skipExpedienteUpdate: true
      });
      if (!up.ok || !up.url) {
        alert(up.error || 'No se pudo almacenar el Informe Final PDF en el servidor.');
        return;
      }

      dbService.registrarDeclaracionUsoIA(expediente.id, {
        uso_ia_declarado: usoIaDeclarado,
        modelo_ia: usoIaDeclarado ? modeloIa : 'Ninguno',
        prompts_principales: usoIaDeclarado ? promptsIa : 'No aplica',
        seccion_aplicada: usoIaDeclarado ? seccionIa : 'Ninguna',
        declaracion_etica_aceptada: true,
        fecha_declaracion: new Date().toISOString()
      });

      dbService.subirInformeFinalTesista(expediente.id, {
        archivoNombre: up.originalName || archivoFile.name,
        archivoUrl: up.url,
        hashSha256: up.hashSha256,
        paginas: paginas
      });
      setArchivoFile(null);
      setMensajeExito(
        '¡Informe Final de Tesis (PDF real) y Declaración Jurada de IA (Ley N° 31814) registrados!'
      );
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEjecutarBot = () => {
    setIsSimulandoBot(true);
    setTimeout(() => {
      setIsSimulandoBot(false);
      setShowAntiplagioModal(true);
    }, 800);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <FileText className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 5.1
              </span>
              <span className="text-xs text-blue-200">
                Rol: Asesor / Tesista • Plataforma INGENIA UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Carga y Visto Bueno del Informe Final de Tesis
            </h3>
          </div>
        </div>

        {tieneInformeCargado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Tesis Final Registrada
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de Verificación de V°B° del Asesor */}
        {!tieneVboAsesor ? (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-bold text-sm">Firma y Visto Bueno del Asesor Requerida</p>
              <p>
                Según el Art. 57 del Reglamento de Grados y Títulos de la UNDC, el tesista puede subir el Informe Final únicamente cuando cuente con la firma y V°B° digital del docente asesor registrado en INGENIA UNDC.
              </p>
              <p className="text-amber-800 font-semibold pt-1">
                Actualmente en bandeja de <strong>{expediente.asesor_nombre} (Asesor / Coasesor)</strong> para otorgar su firma y V°B° digital.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 space-y-1">
              <p className="font-bold text-sm">Informe Final Visado por el Asesor</p>
              <p>
                El docente asesor <strong>{expediente.asesor_nombre}</strong> ha validado el documento completo con fecha{' '}
                {expediente.vbo_asesor_informe_final?.fecha
                  ? new Date(expediente.vbo_asesor_informe_final.fecha).toLocaleDateString('es-PE')
                  : 'reciente'}.
              </p>
              <p className="font-mono text-emerald-700 text-[11px] font-semibold">
                {expediente.vbo_asesor_informe_final?.firma_digital}
              </p>
            </div>
          </div>
        )}

        {isRealPdfUrl(expediente.informe_final_url) && (
          <div className="border border-blue-200 bg-blue-50/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-undc-primary text-white rounded-lg shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {expediente.informe_final_nombre ||
                    getPdfDisplayName(expediente.informe_final_url, `Informe_Final_${expediente.codigo_std}.pdf`)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {expediente.informe_final_hash_sha256
                    ? `SHA-256: ${expediente.informe_final_hash_sha256.slice(0, 16)}...`
                    : 'Informe Final registrado en el servidor'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void openRealPdfInNewTab(expediente.informe_final_url)}
                className="px-3 py-1.5 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver PDF</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void downloadRealPdf(
                    expediente.informe_final_url,
                    expediente.informe_final_nombre || `Informe_Final_${expediente.codigo_std}.pdf`
                  )
                }
                className="px-3 py-1.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Informe Final (PDF)</span>
              </button>
            </div>
          </div>
        )}

        {/* 1. MODO ASESOR: Otorgar Firma y Visto Bueno al Informe Final */}
        {esAsesor && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
              <FileCheck className="w-4 h-4 text-undc-primary" />
              <span>Panel de Revisión del Docente Asesor:</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Comentarios y Declaración de Conformidad del Asesor:
              </label>
              <textarea
                value={comentariosAsesor}
                onChange={e => setComentariosAsesor(e.target.value)}
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary bg-white"
                placeholder="Declare su conformidad técnica con la redacción y resultados finales de la tesis..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleEmitirVboAsesor(false)}
                disabled={isSubmitting}
                className="px-4 py-2 border border-amber-500 text-amber-800 hover:bg-amber-50 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              >
                Observar Borrador
              </button>
              <button
                type="button"
                onClick={() => handleEmitirVboAsesor(true)}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Firmando digitalmente...'
                    : 'Otorgar Firma y Visto Bueno al Informe Final'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* 2. MODO TESISTA: Subir Archivo PDF y Validar con BOT Antiplagio */}
        <form onSubmit={handleSubirInformeTesista} className="space-y-4">
          <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 bg-slate-50 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 text-undc-primary mx-auto flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                Archivo PDF del Informe Final de Tesis
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Debe incluir carátula oficial UNDC, hoja de V°B° del asesor, dedicatoria, abstract y anexos completos.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 max-w-md mx-auto">
              <input
                type="text"
                value={nombreArchivo}
                onChange={e => setNombreArchivo(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                required
              />
              <label className="cursor-pointer px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all whitespace-nowrap">
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0] || null;
                    setArchivoFile(f);
                    if (f) setNombreArchivo(f.name);
                  }}
                />
                Examinar PDF
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número Total de Páginas:
              </label>
              <input
                type="number"
                value={paginas}
                onChange={e => setPaginas(Number(e.target.value))}
                min="50"
                max="500"
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Verificación de Originalidad BOT INGENIA UNDC:
              </label>
              <button
                type="button"
                onClick={handleEjecutarBot}
                disabled={isSimulandoBot}
                className="w-full flex items-center justify-center gap-2 p-2.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-all"
              >
                {isSimulandoBot ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analizando similitud de tesis...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Ver Anexo 2 Antiplagio ({simPctFinal}% Similitud + {origPctFinal}% Originalidad = 100%)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Medidor Circular SVG de Originalidad / Similitud (Etapa 5) */}
          <OriginalityGaugeSVG
            similitudPorcentaje={simPctFinal}
            limiteReglamentario={20}
            titulo="Medidor de Originalidad Turnitin / BOT (Informe Final)"
          />

          {/* Declaración Jurada de Uso de IA (Ley N° 31814 y RCO N° 503-2025-UNDC) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                  DECLARACIÓN JURADA DE USO DE IA — LEY N° 31814 & RCO 503-2025-UNDC
                </span>
                <h5 className="font-bold text-slate-900 mt-1">
                  Transparencia Ética de Inteligencia Artificial en el Informe Final
                </h5>
              </div>
              <span className="font-mono font-bold text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg">
                Similitud ({simPctFinal}%) + Originalidad ({origPctFinal}%) = 100%
              </span>
            </div>

            <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={usoIaDeclarado}
                onChange={e => setUsoIaDeclarado(e.target.checked)}
                className="rounded border-slate-300 text-undc-primary"
              />
              <span>Declaro el uso ético de herramientas de IA durante la elaboración del Informe Final</span>
            </label>

            {usoIaDeclarado && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Modelo de IA empleado:</label>
                  <input
                    type="text"
                    value={modeloIa}
                    onChange={e => setModeloIa(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Sección aplicada:</label>
                  <input
                    type="text"
                    value={seccionIa}
                    onChange={e => setSeccionIa(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Prompts / Alcance:</label>
                  <input
                    type="text"
                    value={promptsIa}
                    onChange={e => setPromptsIa(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!permisoSubirFinal.permitido && !esAsesor && (
            <CandadoAccionAlert permiso={permisoSubirFinal} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              Al remitir el informe final, la Unidad de Investigación validará la Constancia Anexo 2 de Similitud previo al Dictamen de Aptitud.
            </p>

            <button
              type="submit"
              disabled={isSubmitting || !tieneVboAsesor || !permisoSubirFinal.permitido}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>
                {isSubmitting
                  ? 'Registrando informe final...'
                  : 'Presentar Informe Final y Declaración IA'}
              </span>
            </button>
          </div>
        </form>

        {/* Validación Oficial de Similitud Anexo 2 por Unidad de Investigación (RCO 503-2025) */}
        <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <span className="font-black text-indigo-900 uppercase flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Constancia de Similitud Anexo 2 (Unidad de Investigación — RCO N° 503-2025)
            </span>
            <p className="text-indigo-800">
              Similitud registrada: <strong>{simPctFinal}%</strong> • Estado:{' '}
              <strong>{tieneConstanciaAnexo2 ? 'CONSTANCIA ANEXO 2 EMITIDA' : 'Pendiente emisión por Unidad'}</strong>
            </p>
          </div>
          {!tieneConstanciaAnexo2 ? (
            <button
              type="button"
              disabled={!permisoAnexo2UI.permitido}
              onClick={handleEmitirAnexo2UI}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs shadow transition-all"
            >
              Emitir Constancia Similitud Anexo 2
            </button>
          ) : (
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
              ✓ Anexo 2 Emitido
            </span>
          )}
        </div>

        {tieneInformeCargado && (
          <div className="flex justify-end pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onAdvance}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
            >
              <span>Avanzar a Actividad 5.2: Dictamen de Aptitud del Jurado</span>
              <span className="text-undc-accent">→</span>
            </button>
          </div>
        )}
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
            similitud_porcentaje: simPctFinal,
            originalidad_porcentaje: origPctFinal,
            uso_ia_declarado: usoIaDeclarado,
            declaracion_uso_ia_data: {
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
    </div>
  );
};

