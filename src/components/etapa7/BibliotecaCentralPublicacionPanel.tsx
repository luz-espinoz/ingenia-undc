import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  FileText,
  Globe,
  Printer,
  Download,
  Eye,
  Award,
  Send,
  Building,
  QrCode,
  Share2,
  AlertTriangle
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ConstanciaRepositorioData } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface BibliotecaCentralPublicacionPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onSuccess?: () => void;
}

export const BibliotecaCentralPublicacionPanel: React.FC<BibliotecaCentralPublicacionPanelProps> = ({
  expediente,
  currentUser,
  onOpenDocumentModal,
  onSuccess
}) => {
  const isBiblioteca = currentUser.rol === 'Biblioteca Central';
  const isUnidad = currentUser.rol === 'Unidad de Investigación';
  const permisoDerivarBib = validarPermisoYPrecondicion('E7_DERIVAR_BIBLIOTECA', currentUser.rol, expediente);
  const permisoPublicarRepo = validarPermisoYPrecondicion('E7_PUBLICAR_REPOSITORIO_BIBLIOTECA', currentUser.rol, expediente);

  const constanciaEmitida = !!expediente.constancia_repositorio_data;
  const yaSolicitado = !!expediente.solicitud_repositorio_data ||
    expediente.subactividad_etapa7 === 'DERIVADO_BIBLIOTECA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_REPOSITORIO_EMITIDA' ||
    expediente.subactividad_etapa7 === 'CONSTANCIA_ENTREGA_FINAL_CONCLUIDO';

  // Form states for Biblioteca Central
  const [handleUrl, setHandleUrl] = useState(
    expediente.constancia_repositorio_data?.url_repositorio ||
      'http://repositorio.undc.edu.pe/handle/undc/1052'
  );
  const [doi, setDoi] = useState(
    expediente.constancia_repositorio_data?.doi ||
      '10.5281/undc.2026.0451'
  );
  const [numeroConstancia, setNumeroConstancia] = useState(
    expediente.constancia_repositorio_data?.numero_constancia ||
      'CR-2026-00451'
  );

  // Criteria checks state
  const [checkTitulo, setCheckTitulo] = useState(true);
  const [checkPdfA, setCheckPdfA] = useState(true);
  const [checkOrcid, setCheckOrcid] = useState(true);
  const [checkHojaConformidad, setCheckHojaConformidad] = useState(true);
  const [checkLicencia, setCheckLicencia] = useState(true);

  const [loading, setLoading] = useState(false);
  const [loadingDerivacion, setLoadingDerivacion] = useState(false);

  // Derivar a Biblioteca desde Unidad
  const handleDerivarABiblioteca = () => {
    if (!permisoDerivarBib.permitido) {
      alert(permisoDerivarBib.motivo);
      return;
    }
    setLoadingDerivacion(true);
    setTimeout(() => {
      try {
        dbService.derivarABibliotecaCentral(expediente.id);
        if (onSuccess) onSuccess();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setLoadingDerivacion(false);
      }
    }, 600);
  };

  // Publicar y emitir constancia desde Biblioteca
  const handlePublicarYEmitirConstancia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoPublicarRepo.permitido) {
      alert(permisoPublicarRepo.motivo);
      return;
    }
    setLoading(true);

    const constancia: ConstanciaRepositorioData = {
      numero_constancia: numeroConstancia.trim(),
      fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      expediente_id: expediente.id,
      tesista_nombre: expediente.tesista_nombre,
      tesista_codigo: expediente.formato_a1_data?.tesista_codigo || '202020311',
      tesista_dni: expediente.formato_a1_data?.tesista_dni || '75896321',
      orcid: expediente.solicitud_repositorio_data?.orcid || '0000-0002-1825-0097',
      facultad: expediente.facultad,
      escuela: expediente.escuela_profesional,
      titulo_tesis: expediente.titulo,
      asesor_nombre: expediente.asesor_nombre,
      url_repositorio: handleUrl.trim(),
      handle_id: handleUrl.split('/handle/')[1] || 'undc/1052',
      doi: doi.trim(),
      alicia_renati_valido: true,
      licencia_creative_commons: 'Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional (CC BY-NC-ND)',
      director_biblioteca_nombre: 'Lic. Miguel Ángel Chumpitaz Lara',
      qr_validacion: `QR-UNDC-CR-2026-${expediente.id}`,
      codigo_barras: `UNDC-CR-${Date.now().toString().slice(-8)}`
    };

    setTimeout(() => {
      dbService.publicarTesisYRemitirConstanciaBiblioteca(expediente.id, constancia);
      setLoading(false);
      if (onSuccess) onSuccess();
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Header Actividad 7.2 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 7.2
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Unidad de Investigación ➔ Biblioteca Central • Fase: Publicación
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Globe className="w-5 h-5 text-undc-primary" />
            Derivación a Biblioteca y Emisión de Constancia de Repositorio
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Catalogación según directiva ALICIA / RENATI - SUNEDU, asignación de identificador Handle URI/DOI y depósito en Acceso Abierto.
          </p>
        </div>

        {constanciaEmitida ? (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-200">
            <CheckCircle className="w-3.5 h-3.5" />
            Constancia de Repositorio Emitida
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            En Proceso de Catalogación
          </span>
        )}
      </div>

      {/* Si aún no está emitido, mostrar flujo de Derivación y Formulario de Biblioteca */}
      {!constanciaEmitida && (
        <div className="space-y-6">
          {/* Paso 1: Derivación desde Unidad de Investigación */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-undc-primary flex items-center justify-center shrink-0">
                  <Building className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Derivación Formal a Dirección de Biblioteca Central (STD)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    La Unidad de Investigación valida el cumplimiento de la defensa pública y eleva el expediente digital a Biblioteca.
                  </p>
                </div>
              </div>

              {expediente.subactividad_etapa7 === 'DERIVADO_BIBLIOTECA' ? (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Derivado a Biblioteca
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleDerivarABiblioteca}
                  disabled={loadingDerivacion || !permisoDerivarBib.permitido}
                  className="px-3.5 py-1.5 bg-undc-primary hover:bg-undc-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow"
                >
                  {loadingDerivacion ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Derivando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Derivar a Biblioteca Central</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Paso 2: Panel de Verificación de Metadatos y Asignación (Biblioteca Central) */}
          <form onSubmit={handlePublicarYEmitirConstancia} className="p-5 rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50/40 to-slate-50 space-y-5">
            <div className="flex items-center justify-between border-b border-blue-200 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-undc-primary" />
                <span className="font-bold text-xs text-undc-primary uppercase tracking-wide">
                  Panel Técnico de Catalogación — Dirección del Sistema de Bibliotecas
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold bg-white px-2 py-0.5 rounded border border-blue-300 text-blue-900">
                Operador: Lic. Miguel Ángel Chumpitaz Lara
              </span>
            </div>

            {/* Checklist de Criterios ALICIA / RENATI */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-800 block">
                Criterios de Verificación Estandarizada (Directiva RENATI - SUNEDU):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checkTitulo}
                    onChange={e => setCheckTitulo(e.target.checked)}
                    className="rounded text-undc-primary focus:ring-undc-primary"
                  />
                  <span>Título normalizado sin abreviaturas</span>
                </label>

                <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checkPdfA}
                    onChange={e => setCheckPdfA(e.target.checked)}
                    className="rounded text-undc-primary focus:ring-undc-primary"
                  />
                  <span>Formato PDF/A-1b preservable</span>
                </label>

                <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checkOrcid}
                    onChange={e => setCheckOrcid(e.target.checked)}
                    className="rounded text-undc-primary focus:ring-undc-primary"
                  />
                  <span>Código ORCID verificado e indexable</span>
                </label>

                <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checkHojaConformidad}
                    onChange={e => setCheckHojaConformidad(e.target.checked)}
                    className="rounded text-undc-primary focus:ring-undc-primary"
                  />
                  <span>Hoja de Conformidad visada por Jurados</span>
                </label>

                <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 sm:col-span-2 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checkLicencia}
                    onChange={e => setCheckLicencia(e.target.checked)}
                    className="rounded text-undc-primary focus:ring-undc-primary"
                  />
                  <span>Licencia Creative Commons (CC BY-NC-ND) y autorización expresa aceptada</span>
                </label>
              </div>
            </div>

            {/* Inputs de Handle y DOI */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Número de Constancia CR:
                </label>
                <input
                  type="text"
                  value={numeroConstancia}
                  onChange={e => setNumeroConstancia(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Identificador URI / Handle Oficial:
                </label>
                <input
                  type="text"
                  value={handleUrl}
                  onChange={e => setHandleUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  DOI Institucional:
                </label>
                <input
                  type="text"
                  value={doi}
                  onChange={e => setDoi(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white"
                  required
                />
              </div>
            </div>

            {!permisoPublicarRepo.permitido && (
              <CandadoAccionAlert permiso={permisoPublicarRepo} />
            )}

            {/* Botón de Publicación y Emisión */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={
                  loading ||
                  !permisoPublicarRepo.permitido ||
                  !(checkTitulo && checkPdfA && checkOrcid && checkHojaConformidad && checkLicencia)
                }
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                  permisoPublicarRepo.permitido &&
                  checkTitulo &&
                  checkPdfA &&
                  checkOrcid &&
                  checkHojaConformidad &&
                  checkLicencia
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-700/20'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                }`}
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Publicando y Emitiendo Constancia...</span>
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4" />
                    <span>Publicar en Repositorio y Emitir Constancia Oficial</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Si la constancia ya fue emitida, mostrar Tarjeta Visual Oficial */}
      {constanciaEmitida && expediente.constancia_repositorio_data && (
        <div className="rounded-2xl border-2 border-undc-accent/80 bg-gradient-to-br from-amber-50/40 via-white to-blue-50/30 p-6 space-y-5 shadow-md">
          {/* Cabecera de la Constancia */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-undc-accent flex items-center justify-center bg-white shadow-sm shrink-0">
                <Award className="w-6 h-6 text-undc-accent" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-undc-primary block">
                  CONSTANCIA OFICIAL DE DEPÓSITO DIGITAL
                </span>
                <h4 className="text-base font-black text-slate-900 font-serif">
                  {expediente.constancia_repositorio_data.numero_constancia}
                </h4>
                <p className="text-[11px] text-slate-500">
                  Emitida por la Dirección del Sistema de Bibliotecas UNDC • Validez Nacional SUNEDU/ALICIA
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDocumentModal('CONSTANCIA_REPOSITORIO', expediente.constancia_repositorio_data)}
                className="px-3 py-1.5 bg-undc-primary hover:bg-undc-primary/90 text-white text-xs font-bold rounded-lg shadow transition-all flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Constancia Oficial</span>
              </button>

              <button
                type="button"
                onClick={() => alert(`Descargando copia certificada en PDF: ${expediente.constancia_repositorio_data?.numero_constancia}.pdf`)}
                className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar PDF</span>
              </button>
            </div>
          </div>

          {/* Metadatos y Enlace al Repositorio */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-undc-primary uppercase tracking-wide block border-b pb-1">
                Datos de Registro Institucional
              </span>
              <div>
                <span className="text-slate-500 block text-[10px]">Graduando(a):</span>
                <span className="font-bold text-slate-900">{expediente.constancia_repositorio_data.tesista_nombre}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Código ORCID:</span>
                <span className="font-mono font-bold text-undc-primary">{expediente.constancia_repositorio_data.orcid}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Título de Tesis:</span>
                <span className="font-semibold text-slate-800 italic line-clamp-2">"{expediente.constancia_repositorio_data.titulo_tesis}"</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Asesor:</span>
                <span className="text-slate-700">{expediente.constancia_repositorio_data.asesor_nombre}</span>
              </div>
            </div>

            <div className="space-y-2 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide block border-b pb-1">
                Identificadores Persistentes y Acceso Abierto
              </span>
              <div>
                <span className="text-slate-500 block text-[10px]">Enlace Handle Institucional:</span>
                <a
                  href={expediente.constancia_repositorio_data.url_repositorio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-bold text-undc-primary hover:underline flex items-center gap-1 break-all"
                >
                  {expediente.constancia_repositorio_data.url_repositorio}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">DOI:</span>
                <span className="font-mono font-bold text-slate-800">{expediente.constancia_repositorio_data.doi}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Licencia Open Access:</span>
                <span className="text-slate-700 font-semibold">{expediente.constancia_repositorio_data.licencia_creative_commons}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Directrices SUNEDU/ALICIA:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Conformidad Dublin Core aprobada
                </span>
              </div>
            </div>
          </div>

          {/* Notificación de envío a la Unidad */}
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Constancia de Repositorio remitida a la <strong>Unidad de Investigación</strong> para emisión de la Constancia de Entrega Final.</span>
            </div>
            <span className="font-mono text-[10px] text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-300">
              Notificación STD Enviada
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

