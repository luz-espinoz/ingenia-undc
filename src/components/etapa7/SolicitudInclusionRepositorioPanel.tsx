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
  Info
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, SolicitudRepositorioData } from '../../types';
import { dbService } from '../../services/db';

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
  const [archivoTesis, setArchivoTesis] = useState(
    expediente.solicitud_repositorio_data?.archivo_tesis_final_url ||
      expediente.informe_final_url ||
      '/docs/Tesis_Final_Con_Hoja_Conformidad_Firmada.pdf'
  );

  const [loading, setLoading] = useState(false);
  const [mensajeExito, setMensajeExito] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!autorizacion) {
      alert('Debe aceptar la autorización expresa para publicación en el Repositorio Institucional en Acceso Abierto.');
      return;
    }

    if (!orcid.trim()) {
      alert('Debe ingresar su código ORCID válido para indexación en RENATI-SUNEDU.');
      return;
    }

    setLoading(true);

    const keywordsArray = palabrasClaveInput
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const data: SolicitudRepositorioData = {
      canal,
      orcid: orcid.trim(),
      palabras_clave: keywordsArray,
      resumen_es: resumenEs.trim(),
      abstract_en: abstractEn.trim(),
      autorizacion_acceso_abierto: true,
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
        <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-xs text-slate-900 block">
                Ejemplar Final de Tesis con Hoja de Conformidad Firmada
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {archivoTesis} • Formato PDF/A normalizado • 12.8 MB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => alert(`Previsualizando archivo: ${archivoTesis}`)}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              Inspeccionar PDF
            </button>
          </div>
        </div>

        {/* Autorización de Publicación en Acceso Abierto */}
        <div className="p-4 rounded-xl border border-undc-accent/60 bg-amber-50/50 space-y-2">
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              id="chk-autorizacion"
              disabled={yaSolicitado}
              checked={autorizacion}
              onChange={e => setAutorizacion(e.target.checked)}
              className="mt-1 h-4 w-4 text-undc-primary border-slate-300 rounded focus:ring-undc-primary"
            />
            <label htmlFor="chk-autorizacion" className="text-xs text-slate-800 leading-relaxed">
              <strong>Declaración Jurada y Autorización Expresa de Publicación en Acceso Abierto:</strong>{' '}
              Autorizo de forma no exclusiva y gratuita a la <strong>Universidad Nacional de Cañete</strong> a difundir, reproducir y publicar el texto completo de mi tesis en el <strong>Repositorio Institucional Digital</strong>, bajo la licencia <em>Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional (CC BY-NC-ND)</em>, autorizando su interoperabilidad con <strong>ALICIA — CONCYTEC</strong> y el <strong>Registro Nacional RENATI — SUNEDU</strong>, de acuerdo al Art. 89 de la Ley N° 30220.
            </label>
          </div>
        </div>

        {/* Botón de Envío */}
        {!yaSolicitado && (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading || !hojaFirmada}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                hojaFirmada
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

