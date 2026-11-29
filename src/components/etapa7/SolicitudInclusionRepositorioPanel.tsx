import React, { useState } from 'react';
import {
  FileText,
  Send,
  CheckCircle,
  AlertCircle,
  Globe,
  Tag,
  BookOpen,
  ShieldCheck,
  ExternalLink,
  Mail,
  Building,
  UploadCloud,
  FileCheck,
  Eye,
  Download,
  Info
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, SolicitudRepositorioData } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, openRealPdfInNewTab, downloadRealPdf, getPdfDisplayName } from '../../utils/pdfViewer';

interface SolicitudInclusionRepositorioPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onSuccess?: () => void;
}

export const SolicitudInclusionRepositorioPanel: React.FC<SolicitudInclusionRepositorioPanelProps> = ({
  expediente,
  currentUser,
  onOpenDocumentModal,
  onSuccess
}) => {
  const isTesista = currentUser.rol === 'Tesista';
  const permisoSolicitarRepo = validarPermisoYPrecondicion('E7_SOLICITAR_INCLUSION_REPOSITORIO', currentUser.rol, expediente);
  const yaSolicitado = !!expediente.solicitud_repositorio_data ||
    expediente.subactividad_etapa7 === 'DERIVADO_BIBLIOTECA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_REPOSITORIO_EMITIDA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';

  // Hoja de conformidad firmada check
  const hojaFirmada = expediente.hoja_conformidad_data?.firmada ?? false;

  // Form States
  const [canal, setCanal] = useState<'Correo Electrónico' | 'Mesa de Partes'>(
    expediente.solicitud_repositorio_data?.canal || 'Correo Electrónico'
  );
  const [orcid, setOrcid] = useState(
    expediente.solicitud_repositorio_data?.orcid || '0000-0002-1825-0097'
  );
  const [palabrasClaveInput, setPalabrasClaveInput] = useState(
    expediente.solicitud_repositorio_data?.palabras_clave?.join(', ') ||
      'algoritmos genéticos, optimización de rutas, residuos sólidos, sig, imperial, cañete'
  );
  const [resumenEs, setResumenEs] = useState(
    expediente.solicitud_repositorio_data?.resumen_es ||
      expediente.resumen ||
      'La presente investigación aborda la optimización de las rutas de recolección de residuos sólidos en el distrito de Imperial...'
  );
  const [abstractEn, setAbstractEn] = useState(
    expediente.solicitud_repositorio_data?.abstract_en ||
      'This research addresses the optimization of solid waste collection routes in the district of Imperial, Cañete, using genetic algorithms coupled with GIS.'
  );
  const [autorizacion, setAutorizacion] = useState(
    expediente.solicitud_repositorio_data?.autorizacion_acceso_abierto ?? true
  );
  const [tipoPublicacion, setTipoPublicacion] = useState<'ACCESO_ABIERTO' | 'EMBARGO_TEMPORAL'>(
    expediente.solicitud_repositorio_data?.tipo_publicacion_repositorio || 'ACCESO_ABIERTO'
  );
  const [embargoMeses, setEmbargoMeses] = useState<6 | 12 | 24>(
    expediente.solicitud_repositorio_data?.embargo_meses || 12
  );
  const [embargoMotivo, setEmbargoMotivo] = useState(
    expediente.solicitud_repositorio_data?.embargo_motivo ||
      'Trámite de registro de patente / propiedad intelectual o publicación en revista indexada.'
  );
  const [archivoTesis, setArchivoTesis] = useState(
    (isRealPdfUrl(expediente.solicitud_repositorio_data?.archivo_tesis_final_url)
      ? expediente.solicitud_repositorio_data?.archivo_tesis_final_url
      : isRealPdfUrl(expediente.informe_final_url)
      ? expediente.informe_final_url
      : '') || ''
  );
  const [uploadingTesis, setUploadingTesis] = useState(false);

  const [loading, setLoading] = useState(false);
  const [mensajeExito, setMensajeExito] = useState(false);

  const handleUploadTesisFinal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      alert('Solo se permiten archivos en formato PDF.');
      return;
    }
    setUploadingTesis(true);
    try {
      const uploaded = await dbService.subirArchivoRealServidor({
        file,
        filename: file.name,
        expedienteId: expediente.id,
        categoria: 'TESIS_REPOSITORIO_FINAL'
      });
      if (!uploaded.ok || !uploaded.url) {
        alert(uploaded.error || 'No se pudo cargar el ejemplar final de tesis en PDF.');
        return;
      }
      setArchivoTesis(uploaded.url);
    } catch (err: any) {
      alert(err?.message || 'Error al cargar el ejemplar final de tesis en PDF.');
    } finally {
      setUploadingTesis(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoSolicitarRepo.permitido) {
      alert(permisoSolicitarRepo.motivo);
      return;
    }
    if (!autorizacion) {
      alert('Debe aceptar la autorización expresa para publicación en el Repositorio Institucional en Acceso Abierto.');
      return;
    }

    if (!orcid.trim()) {
      alert('Debe ingresar su código ORCID válido para indexación en RENATI-SUNEDU.');
      return;
    }

    if (!isRealPdfUrl(archivoTesis)) {
      alert('Debe adjuntar el ejemplar final de tesis en formato PDF binario antes de remitir la solicitud al Repositorio Institucional.');
      return;
    }

    setLoading(true);

    const keywordsArray = palabrasClaveInput
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const fechaFinEmbargo =
      tipoPublicacion === 'EMBARGO_TEMPORAL'
        ? (() => {
            const d = new Date();
            d.setMonth(d.getMonth() + embargoMeses);
            return d.toISOString().substring(0, 10);
          })()
        : undefined;

    const data: SolicitudRepositorioData = {
      canal,
      orcid: orcid.trim(),
      palabras_clave: keywordsArray,
      resumen_es: resumenEs.trim(),
      abstract_en: abstractEn.trim(),
      autorizacion_acceso_abierto: tipoPublicacion === 'ACCESO_ABIERTO',
      tipo_publicacion_repositorio: tipoPublicacion,
      embargo_meses: tipoPublicacion === 'EMBARGO_TEMPORAL' ? embargoMeses : undefined,
      embargo_motivo: tipoPublicacion === 'EMBARGO_TEMPORAL' ? embargoMotivo.trim() : undefined,
      fecha_fin_embargo: fechaFinEmbargo,
      licencia: 'Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional (CC BY-NC-ND)',
      archivo_tesis_final_url: archivoTesis,
      fecha_solicitud: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };

    setTimeout(() => {
      dbService.solicitarInclusionRepositorioTesista(expediente.id, data);
      setLoading(false);
      setMensajeExito(true);
      if (onSuccess) onSuccess();
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Header Actividad 7.1 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 7.1
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Tesista • Fase: Solicitud • Canal: Correo Electrónico / STD
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-undc-primary" />
            Solicitar Inclusión en Repositorio Institucional Digital
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro formal de metadatos según directiva RENATI — SUNEDU y ALICIA — CONCYTEC con autorización de Acceso Abierto.
          </p>
        </div>

        {yaSolicitado ? (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
            <CheckCircle className="w-3.5 h-3.5" />
            Solicitud Registrada
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
            <AlertCircle className="w-3.5 h-3.5" />
            Pendiente de Envío
          </span>
        )}
      </div>

      {/* Prerrequisitos de la Etapa 6 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-200 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <FileCheck className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Acta de Sustentación Oficial</span>
              <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded">
                Aprobado {expediente.acta_sustentacion_data?.nota_cuantitativa ? `(${expediente.acta_sustentacion_data.nota_cuantitativa})` : '(18.5)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {expediente.acta_sustentacion_data?.numero_acta || 'ACTA-SUST-2026-00389'} • Mención de Excelencia
            </p>
            {expediente.acta_sustentacion_data && (
              <button
                type="button"
                onClick={() => onOpenDocumentModal('ACTA_SUSTENTACION', expediente.acta_sustentacion_data)}
                className="mt-1.5 text-[11px] font-bold text-undc-primary hover:underline flex items-center gap-1"
              >
                <Eye className="w-3 h-3" />
                Ver Acta de Sustentación
              </button>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border bg-slate-50 border-slate-200 flex items-start gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            hojaFirmada ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Hoja de Levantamiento de Observaciones</span>
              <span className={`text-[10px] px-2 py-0.5 font-bold rounded ${
                hojaFirmada ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {hojaFirmada ? 'Firmada por Jurados' : 'Pendiente'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Conformidad definitiva del Presidente, Secretario y Vocal de Jurado.
            </p>
            {hojaFirmada && (
              <button
                type="button"
                onClick={() => onOpenDocumentModal('HOJA_CONFORMIDAD', {
                  expediente_id: expediente.id,
                  codigo_std: expediente.codigo_std,
                  tesista_nombre: expediente.tesista_nombre,
                  titulo_tesis: expediente.titulo,
                  fecha_sustentacion: expediente.acta_sustentacion_data?.fecha_sustentacion || '04/11/2026',
                  presidente_nombre: expediente.acta_sustentacion_data?.presidente_nombre || 'Dr. Roberto Flores',
                  secretario_nombre: expediente.acta_sustentacion_data?.secretario_nombre || 'Mg. Ana Solano',
                  vocal_nombre: expediente.acta_sustentacion_data?.vocal_nombre || 'Dr. Jorge Carrión',
                  comentarios: expediente.hoja_conformidad_data?.comentarios || 'Observaciones subsanadas a satisfacción.'
                })}
                className="mt-1.5 text-[11px] font-bold text-undc-primary hover:underline flex items-center gap-1"
              >
                <Eye className="w-3 h-3" />
                Ver Hoja de Conformidad Firmada
              </button>
            )}
          </div>
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <span className="font-bold block">¡Solicitud enviada a la Unidad de Investigación con éxito!</span>
            <span>El trámite fue derivado a Biblioteca Central para revisión de metadatos y asignación de identificadores ALICIA / Handle.</span>
          </div>
        </div>
      )}

      {/* Formulario de Metadatos y Autorización */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Selector de Canal */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            Canal Institucional de Ingreso de la Solicitud:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={yaSolicitado}
              onClick={() => setCanal('Correo Electrónico')}
              className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                canal === 'Correo Electrónico'
                  ? 'border-undc-primary bg-blue-50/70 text-undc-primary ring-2 ring-undc-primary/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Mail className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-xs block">Correo Electrónico Institucional</span>
                <span className="text-[10px] text-slate-500">Envío directo digital a la Unidad y Biblioteca</span>
              </div>
            </button>

            <button
              type="button"
              disabled={yaSolicitado}
              onClick={() => setCanal('Mesa de Partes')}
              className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                canal === 'Mesa de Partes'
                  ? 'border-undc-primary bg-blue-50/70 text-undc-primary ring-2 ring-undc-primary/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Building className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-xs block">Mesa de Partes Virtual / STD</span>
                <span className="text-[10px] text-slate-500">Registro formal en el Sistema de Trámite Documentario</span>
              </div>
            </button>
          </div>
        </div>

        {/* ORCID y Palabras Clave */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-undc-primary" />
                Código ORCID del Tesista:
              </span>
              <a
                href="https://orcid.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-undc-primary hover:underline flex items-center gap-0.5"
              >
                Obtener ORCID <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </label>
            <input
              type="text"
              disabled={yaSolicitado}
              value={orcid}
              onChange={e => setOrcid(e.target.value)}
              placeholder="0000-0002-1825-0097"
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Formato requerido por SUNEDU/RENATI: 16 dígitos separados por guiones.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-undc-primary" />
              Palabras Clave (Keywords):
            </label>
            <input
              type="text"
              disabled={yaSolicitado}
              value={palabrasClaveInput}
              onChange={e => setPalabrasClaveInput(e.target.value)}
              placeholder="Separadas por comas"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
              required
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Mínimo 4 términos normalizados del tesauro institucional.
            </span>
          </div>
        </div>

        {/* Resumen y Abstract */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Resumen en Español (máx. 300 palabras):
            </label>
            <textarea
              rows={4}
              disabled={yaSolicitado}
              value={resumenEs}
              onChange={e => setResumenEs(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white leading-relaxed"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Abstract en Inglés (RENATI bilingüe obligatorio):
            </label>
            <textarea
              rows={4}
              disabled={yaSolicitado}
              value={abstractEn}
              onChange={e => setAbstractEn(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white leading-relaxed"
              required
            />
          </div>
        </div>

        {/* Archivo adjunto: Ejemplar Final */}
        <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs text-slate-900 block">
                Ejemplar Final de Tesis con Hoja de Conformidad Firmada (PDF)
              </span>
              <span className="text-[10px] text-slate-500 font-mono truncate block">
                {isRealPdfUrl(archivoTesis)
                  ? getPdfDisplayName(archivoTesis, `Tesis_Final_${expediente.codigo_std}.pdf`)
                  : 'Pendiente adjuntar ejemplar PDF final'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!yaSolicitado && (
              <label className="px-2.5 py-1.5 text-xs font-bold text-undc-primary bg-white border border-undc-primary/40 rounded-lg hover:bg-blue-50 cursor-pointer flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>{uploadingTesis ? 'Cargando...' : isRealPdfUrl(archivoTesis) ? 'Reemplazar PDF' : 'Cargar PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  disabled={uploadingTesis}
                  onChange={e => void handleUploadTesisFinal(e)}
                />
              </label>
            )}
            {isRealPdfUrl(archivoTesis) && (
              <>
                <button
                  type="button"
                  onClick={() => void openRealPdfInNewTab(archivoTesis)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-undc-primary rounded-lg hover:bg-undc-secondary flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ver PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadRealPdf(archivoTesis, `Tesis_Final_${expediente.codigo_std}.pdf`)
                  }
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Modalidad de Publicación en Repositorio: Acceso Abierto Inmediato vs Publicación Diferida (Embargo Temporal) */}
        <div className="p-4 rounded-xl border border-undc-accent/60 bg-amber-50/50 space-y-3">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              Modalidad de Autorización en Repositorio Institucional (RCO N° 503-2025 / RENATI):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={yaSolicitado}
                onClick={() => setTipoPublicacion('ACCESO_ABIERTO')}
                className={`p-3 rounded-xl border text-left transition-all text-xs ${
                  tipoPublicacion === 'ACCESO_ABIERTO'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <span className="font-black block">Acceso Abierto Inmediato</span>
                <span className="text-[10px] text-slate-500">Difusión pública inmediata en ALICIA y RENATI.</span>
              </button>

              <button
                type="button"
                disabled={yaSolicitado}
                onClick={() => setTipoPublicacion('EMBARGO_TEMPORAL')}
                className={`p-3 rounded-xl border text-left transition-all text-xs ${
                  tipoPublicacion === 'EMBARGO_TEMPORAL'
                    ? 'border-amber-600 bg-amber-100/70 text-amber-950 ring-2 ring-amber-500/30'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <span className="font-black block">Publicación Diferida (Embargo Temporal)</span>
                <span className="text-[10px] text-slate-500">Reserva temporal del texto completo (6, 12 o 24 meses).</span>
              </button>
            </div>
          </div>

          {tipoPublicacion === 'EMBARGO_TEMPORAL' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-white border border-amber-300 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Plazo de Embargo:</label>
                <select
                  disabled={yaSolicitado}
                  value={embargoMeses}
                  onChange={e => setEmbargoMeses(Number(e.target.value) as 6 | 12 | 24)}
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white font-bold"
                >
                  <option value={6}>6 meses</option>
                  <option value={12}>12 meses</option>
                  <option value={24}>24 meses (Máx. RCU)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Justificación Normativa del Embargo:</label>
                <input
                  type="text"
                  disabled={yaSolicitado}
                  value={embargoMotivo}
                  onChange={e => setEmbargoMotivo(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  placeholder="Ej. Patente INDECOPI en trámite o publicación científica..."
                />
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 pt-1">
            <input
              type="checkbox"
              id="chk-autorizacion"
              disabled={yaSolicitado}
              checked={autorizacion}
              onChange={e => setAutorizacion(e.target.checked)}
              className="mt-1 h-4 w-4 text-undc-primary border-slate-300 rounded focus:ring-undc-primary"
            />
            <label htmlFor="chk-autorizacion" className="text-xs text-slate-800 leading-relaxed">
              <strong>Declaración Jurada y Autorización Expresa de Publicación:</strong>{' '}
              Autorizo a la <strong>Universidad Nacional de Cañete</strong> a registrar y difundir mi trabajo en el <strong>Repositorio Institucional Digital</strong> bajo la modalidad{' '}
              <strong>{tipoPublicacion === 'EMBARGO_TEMPORAL' ? `Publicación Diferida (Embargo de ${embargoMeses} meses)` : 'Acceso Abierto Inmediato'}</strong>, licencia <em>Creative Commons (CC BY-NC-ND)</em>, interoperabilidad <strong>ALICIA — CONCYTEC</strong> y <strong>RENATI — SUNEDU</strong> (Art. 89 Ley N° 30220).
            </label>
          </div>
        </div>

        {!yaSolicitado && !permisoSolicitarRepo.permitido && (
          <CandadoAccionAlert permiso={permisoSolicitarRepo} />
        )}

        {/* Botón de Envío */}
        {!yaSolicitado && (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading || !hojaFirmada || !permisoSolicitarRepo.permitido}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                hojaFirmada && permisoSolicitarRepo.permitido
                  ? 'bg-undc-primary hover:bg-undc-primary/90 text-white shadow-blue-900/20'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Registrando en STD y Notificando...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Enviar Solicitud de Inclusión en Repositorio</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

