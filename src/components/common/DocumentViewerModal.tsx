import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  ShieldCheck,
  CheckCircle,
  QrCode,
  FileText,
  Award,
  Globe,
  BookOpen,
  Sparkles,
  DollarSign,
  Truck,
  Receipt,
  Calendar,
  ExternalLink,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { UndcLogo } from './UndcLogo';
import { SelloVerificacionDigitalQR } from './SelloVerificacionDigitalQR';
import {
  isRealPdfUrl,
  fetchAuthenticatedPdfBlobUrl,
  downloadRealPdf,
  openRealPdfInNewTab
} from '../../utils/pdfViewer';

export type TipoDocumentoOficial =
  | 'FUT'
  | 'FORMATO_A1'
  | 'INFORME_TECNICO'
  | 'RESOLUCION_ASESOR'
  | 'CERTIFICADO_ANTIPLAGIO'
  | 'RESOLUCION_JURADOS'
  | 'ACTA_COMITE'
  | 'FORMATO_DICTAMEN'
  | 'RESOLUCION_APROBACION_PROYECTO'
  | 'RESOLUCION_SUSTENTACION'
  | 'ACTA_SUSTENTACION'
  | 'HOJA_CONFORMIDAD'
  | 'CONSTANCIA_REPOSITORIO'
  | 'CONSTANCIA_ENTREGA_FINAL'
  | 'PLAN_TRABAJO_FINFO'
  | 'CERTIFICACION_CEPLAN_OPP'
  | 'RESOLUCION_FINFO'
  | 'TDR_LOGISTICO'
  | 'ORDEN_SERVICIO_FINFO'
  | 'CONFORMIDAD_LOGISTICA'
  | 'EXPEDIENTE_SIAF';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipo: TipoDocumentoOficial;
  data: any;
  pdfUrl?: string | null;
  pdfNombre?: string;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  isOpen,
  onClose,
  tipo,
  data,
  pdfUrl,
  pdfNombre
}) => {
  const effectivePdfUrl = pdfUrl || data?.pdfUrl || data?.archivo_pdf_url || null;
  const hasRealPdf = isRealPdfUrl(effectivePdfUrl);
  const [viewMode, setViewMode] = useState<'PDF_ORIGINAL' | 'FICHA_HTML'>(hasRealPdf ? 'PDF_ORIGINAL' : 'FICHA_HTML');
  const [resolvedBlobUrl, setResolvedBlobUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    setViewMode(hasRealPdf ? 'PDF_ORIGINAL' : 'FICHA_HTML');
  }, [isOpen, hasRealPdf, effectivePdfUrl]);

  useEffect(() => {
    if (!isOpen || !hasRealPdf || !effectivePdfUrl) {
      setResolvedBlobUrl(null);
      setPdfError(null);
      return;
    }
    let active = true;
    let objectUrlToRevoke: string | null = null;
    setPdfLoading(true);
    setPdfError(null);

    fetchAuthenticatedPdfBlobUrl(effectivePdfUrl)
      .then(({ blobUrl, revokeNeeded }) => {
        if (!active) {
          if (revokeNeeded) URL.revokeObjectURL(blobUrl);
          return;
        }
        if (revokeNeeded) objectUrlToRevoke = blobUrl;
        setResolvedBlobUrl(blobUrl);
        setPdfLoading(false);
      })
      .catch((err: any) => {
        if (!active) return;
        setPdfError(err?.message || 'No se pudo cargar el archivo PDF original desde el servidor.');
        setPdfLoading(false);
      });

    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [isOpen, hasRealPdf, effectivePdfUrl]);

  if (!isOpen || !data) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadReal = async () => {
    if (!hasRealPdf || !effectivePdfUrl) {
      window.print();
      return;
    }
    try {
      const targetName =
        pdfNombre ||
        data?.archivo_pdf_nombre ||
        (data?.numero_resolucion ? `${String(data.numero_resolucion).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf` : undefined) ||
        `${data?.codigo_std || 'Documento'}_UNDC.pdf`;
      await downloadRealPdf(effectivePdfUrl, targetName);
    } catch (err: any) {
      setPdfError(err?.message || 'No se pudo descargar el PDF original.');
    }
  };

  const renderDocumentContent = () => {
    switch (tipo) {
      case 'FUT':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header FUT */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">SECRETARÍA GENERAL — MESA DE PARTES</p>
                  <p className="text-[10px] text-slate-500">Ley de Creación N° 29488 • Licenciamiento Institucional SUNEDU</p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">REGISTRO STD</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.codigo_std || 'STD-2026-00412'}</span>
                <span className="block text-[9px] text-slate-500">{data.fecha_ingreso || '09/11/2026'}</span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-800">
              FORMULARIO ÚNICO DE TRÁMITE — FUT
            </div>

            {/* Datos del Administrado */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-3 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                I. DATOS DEL SOLICITANTE / ADMINISTRADO
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">APELLIDOS Y NOMBRES:</span>
                  <span className="font-bold text-slate-900">{data.solicitante_nombre}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">DNI:</span>
                  <span className="font-mono font-bold text-slate-900">{data.solicitante_dni || '74125896'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">CÓDIGO UNIVERSITARIO:</span>
                  <span className="font-mono font-bold text-slate-900">{data.solicitante_codigo || '202010452'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">FACULTAD / ESCUELA:</span>
                  <span className="font-semibold text-slate-900">{data.facultad} • {data.escuela}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">CORREO INSTITUCIONAL:</span>
                  <span className="font-medium text-slate-900">{data.email || 'carlos.mendoza@undc.edu.pe'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">TELÉFONO DE CONTACTO:</span>
                  <span className="font-medium text-slate-900">{data.telefono || '987-654-321'}</span>
                </div>
              </div>
            </div>

            {/* Fundamentación del Petitorio */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                II. FUNDAMENTACIÓN DEL PETITORIO
              </h4>
              <p className="text-slate-700 leading-relaxed font-sans bg-slate-50 p-3 rounded border border-slate-200">
                {data.fundamentacion_petitorio ||
                  'Que, habiendo culminado satisfactoriamente el plan de estudios correspondiente y en cumplimiento del Reglamento General de Grados y Títulos de la UNDC, solicito a su Despacho se sirva disponer el trámite de DESIGNACIÓN OFICIAL DE ASESOR DE TESIS adjuntando para tal efecto el Formato A1 visado y los documentos requeridos.'}
              </p>
            </div>

            {/* Documentos Adjuntos */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                III. DOCUMENTOS ADJUNTOS
              </h4>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                <li>Formato A1 — Solicitud y Ficha Técnica de Proyecto de Tesis debidamente suscrito.</li>
                <li>Constancia de Egresado / Historial Académico de créditos acumulados.</li>
                <li>Copia simple de DNI vigente.</li>
              </ul>
            </div>

            {/* Firmas y Sellos */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.solicitante_nombre}</span>
                  <span className="text-slate-500 block text-[10px]">Firma del Solicitante / Tesista</span>
                  <span className="text-slate-400 font-mono text-[9px]">DNI: {data.solicitante_dni || '74125896'}</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <div className="border border-undc-primary/40 bg-blue-50/50 p-2 rounded text-[10px] text-undc-primary mb-1">
                    <span className="font-bold block">SELLO DIGITAL DE RECEPCIÓN</span>
                    <span>MESA DE PARTES STD — UNDC</span>
                    <span className="block font-mono text-[9px]">ID: {data.codigo_std || 'STD-2026-00412'}</span>
                  </div>
                  <span className="text-slate-500 text-[10px]">Ventanilla Única Documentaria</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'FORMATO_A1':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Formato A1 */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">DIRECCIÓN DE INVESTIGACIÓN — UNIDAD DE INVESTIGACIÓN</p>
                  <p className="text-[10px] text-slate-500">Reglamento General de Grados y Títulos • Directiva N° 002-2024-UNDC</p>
                </div>
              </div>
              <div className="border-2 border-amber-600 p-2 text-center rounded-lg bg-amber-50">
                <span className="block text-[10px] font-bold text-amber-900 uppercase">ANEXO OFICIAL</span>
                <span className="block font-mono font-black text-sm text-amber-900">FORMATO A1</span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-xs uppercase tracking-wider text-slate-900">
              SOLICITUD DE DESIGNACIÓN DE ASESOR Y REGISTRO DE TEMA DE TESIS
            </div>

            {/* Datos Académicos */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-3 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                1. DATOS DEL EGRESADO / TESISTA
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">NOMBRE DEL TESISTA:</span>
                  <span className="font-bold text-slate-900">{data.tesista_nombre}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">CÓDIGO UNIVERSITARIO:</span>
                  <span className="font-mono font-bold text-slate-900">{data.tesista_codigo || '202010452'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">FACULTAD:</span>
                  <span className="font-semibold text-slate-900">{data.facultad}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">ESCUELA PROFESIONAL:</span>
                  <span className="font-semibold text-slate-900">{data.escuela_profesional}</span>
                </div>
              </div>
            </div>

            {/* Línea de Investigación */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                2. ARTICULACIÓN CON LAS LÍNEAS DE INVESTIGACIÓN INSTITUCIONALES UNDC
              </h4>
              <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2">
                <div>
                  <span className="text-slate-500 block text-[10px] font-semibold">LÍNEA DE INVESTIGACIÓN:</span>
                  <span className="font-bold text-undc-primary">{data.linea_investigacion}</span>
                </div>
                {data.sublinea_investigacion && (
                  <div>
                    <span className="text-slate-500 block text-[10px] font-semibold">SUBLÍNEA TEMÁTICA:</span>
                    <span className="font-medium text-slate-800">{data.sublinea_investigacion}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Tema Propuesto */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                3. TÍTULO PROPUESTO DE LA INVESTIGACIÓN
              </h4>
              <p className="font-bold text-slate-900 text-sm leading-snug bg-blue-50/50 p-3 rounded border border-blue-200">
                "{data.titulo_propuesto || data.titulo}"
              </p>
              {data.descripcion_corta && (
                <div className="mt-2 text-slate-700">
                  <span className="text-slate-500 block text-[10px] font-semibold">DESCRIPCIÓN DEL ALCANCE:</span>
                  <p className="leading-relaxed mt-0.5">{data.descripcion_corta}</p>
                </div>
              )}
            </div>

            {/* Propuesta de Asesor */}
            <div className="border border-slate-300 rounded-lg p-4 space-y-2 text-xs">
              <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px]">
                4. PROPUESTA DE ASESOR Y COASESOR
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Asesor Principal Propuesto:</span>
                  <span className="font-bold text-slate-900 text-sm block mt-1">{data.asesor_propuesto_nombre || data.asesor_nombre}</span>
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> Docente Ordinario UNDC / Renacyt
                  </span>
                </div>
                {data.coasesor_propuesto_nombre && (
                  <div className="p-3 bg-slate-50 rounded border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Coasesor Propuesto:</span>
                    <span className="font-bold text-slate-900 text-sm block mt-1">{data.coasesor_propuesto_nombre}</span>
                    <span className="text-[10px] text-slate-500 mt-1 block">Especialista Externo / Colaborador</span>
                  </div>
                )}
              </div>
            </div>

            {/* Firmas */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.tesista_nombre}</span>
                  <span className="text-slate-500 block text-[10px]">Firma del Egresado Tesista</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.asesor_propuesto_nombre || data.asesor_nombre}</span>
                  <span className="text-slate-500 block text-[10px]">Aceptación y V°B° del Docente Asesor</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'INFORME_TECNICO':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Informe Técnico */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">UNIDAD DE INVESTIGACIÓN — FACULTAD DE INGENIERÍA</p>
                  <p className="text-[10px] text-slate-500">Dirección de Investigación • Plataforma GEDIPI</p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">DOCUMENTO OFICIAL</span>
                <span className="block font-mono font-black text-xs text-undc-primary">{data.numero_informe || 'INF-TÉC-082-2026-UI'}</span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900">
              INFORME TÉCNICO DE PROCEDENCIA DE ASESORÍA DE TESIS
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div className="grid grid-cols-4 gap-2 bg-slate-50 p-3 rounded border border-slate-200">
                <span className="font-bold text-slate-600">A:</span>
                <span className="col-span-3 font-semibold text-slate-900">Dr. Fernando Morales Bustamante — Decano de la Facultad</span>
                <span className="font-bold text-slate-600">DE:</span>
                <span className="col-span-3 font-semibold text-slate-900">Dra. Elizabeth Ramos Huamán — Directora de la Unidad de Investigación</span>
                <span className="font-bold text-slate-600">ASUNTO:</span>
                <span className="col-span-3 font-semibold text-slate-900">Evaluación de Procedencia de Asesoría de Tesis — Formato A1</span>
                <span className="font-bold text-slate-600">FECHA:</span>
                <span className="col-span-3 font-mono text-slate-700">{data.fecha_emision || '09 de Noviembre de 2026'}</span>
              </div>

              <div>
                <h5 className="font-bold text-undc-primary uppercase text-[11px] mb-1">1. ANTECEDENTES:</h5>
                <p className="text-slate-700">
                  Con fecha 12 de septiembre de 2026, mediante trámite STD-{data.codigo_std || '2026-00412'}, el bachiller <strong>{data.tesista_nombre}</strong> ingresó solicitud formal requiriendo la designación oficial de asesor para su trabajo de investigación titulado: <em>"{data.titulo}"</em>.
                </p>
              </div>

              <div>
                <h5 className="font-bold text-undc-primary uppercase text-[11px] mb-1">2. ANÁLISIS TÉCNICO Y REGLAMENTARIO:</h5>
                <ul className="list-disc list-inside space-y-1 text-slate-700">
                  <li><strong>Línea de Investigación:</strong> El tema propuesto se encuentra plenamente articulado con la línea prioritaria: <em>"{data.linea_investigacion}"</em> de la UNDC.</li>
                  <li><strong>Perfil del Docente Asesor:</strong> El docente propuesto, <strong>{data.asesor_nombre}</strong>, cuenta con categoría de Docente Principal a Dedicación Exclusiva e inscripción vigente en el Registro Nacional de Investigadores Científicos (RENACYT).</li>
                  <li><strong>Carga Académica y de Asesoría:</strong> Se verificó en la base de datos de GEDIPI que el docente cuenta con carga disponible dentro del tope de cinco (5) tesis simultáneas establecido en el Art. 28° del Reglamento.</li>
                </ul>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                <h5 className="font-bold text-emerald-900 uppercase text-[11px] mb-1 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  3. CONCLUSIÓN Y PRONUNCIAMIENTO:
                </h5>
                <p className="text-emerald-900 font-medium">
                  Por las consideraciones expuestas, la Unidad de Investigación declara <strong>PROCEDENTE</strong> la solicitud y recomienda al Despacho Decanal la emisión de la correspondiente <strong>Resolución de Decanato de Designación de Asesor</strong>.
                </p>
              </div>
            </div>

            {/* Firma Directora */}
            <div className="pt-8 text-center text-xs">
              <div className="border-t border-slate-400 pt-2 w-1/2 mx-auto">
                <span className="font-bold block text-slate-900">Dra. Elizabeth Ramos Huamán</span>
                <span className="text-slate-500 block text-[10px]">Directora de la Unidad de Investigación</span>
                <span className="text-slate-400 text-[9px]">Facultad de Ingeniería • UNDC</span>
              </div>
            </div>
          </div>
        );

      case 'RESOLUCION_ASESOR':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header RD */}
            <div className="text-center border-b-2 border-slate-900 pb-4">
              <UndcLogo size="xl" className="mx-auto mb-2" />
              <h2 className="font-black text-lg text-slate-900 uppercase tracking-widest">
                UNIVERSIDAD NACIONAL DE CAÑETE
              </h2>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                FACULTAD DE INGENIERÍA — DESPACHO DECANAL
              </h3>
              <div className="mt-3 inline-block bg-slate-900 text-white font-mono font-bold px-4 py-1 text-xs rounded tracking-widest uppercase">
                RESOLUCIÓN DE DECANATO N° 0384-2026-UNDC/FIA
              </div>
              <p className="text-[11px] font-sans text-slate-500 mt-1">San Vicente de Cañete, 28 de Septiembre de 2026</p>
            </div>

            {/* VISTO */}
            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700">
              <p>
                <strong>VISTO:</strong> El Expediente con Registro STD-{data.codigo_std || '2026-00412'}, que contiene la solicitud formulada por el bachiller <strong>{data.tesista_nombre}</strong>, el Formato A1 y el Informe Técnico favorable emitido por la Unidad de Investigación; y,
              </p>

              <div>
                <strong>CONSIDERANDO:</strong>
                <p className="mt-1 text-justify">
                  Que, la Ley Universitaria N° 30220 establece que la investigación constituye una función obligatoria de las universidades, orientada a la producción de conocimiento y desarrollo de la comunidad;
                </p>
                <p className="mt-1 text-justify">
                  Que, mediante el Informe Técnico emitido por la Directora de la Unidad de Investigación, se concluye que el plan de tesis cumple con los requisitos de coherencia metodológica y pertinencia temática conforme a las Líneas de Investigación institucionales de la UNDC;
                </p>
                <p className="mt-1 text-justify">
                  Estando a lo informado por la Unidad de Investigación y en uso de las atribuciones conferidas al Decano por el Estatuto de la Universidad Nacional de Cañete;
                </p>
              </div>

              {/* SE RESUELVE */}
              <div className="border-t-2 border-b-2 border-slate-900 py-3 my-4 space-y-2 font-serif text-slate-900">
                <p className="text-center font-bold tracking-widest uppercase text-sm">SE RESUELVE:</p>
                <p className="text-xs">
                  <strong>ARTÍCULO PRIMERO.- DESIGNAR</strong> al <strong>{data.asesor_nombre}</strong>, docente ordinario de la Facultad de Ingeniería, como <strong>ASESOR PRINCIPAL</strong> de la tesis titulada:
                </p>
                <p className="font-bold text-center text-xs italic bg-slate-50 p-2 border rounded font-sans">
                  "{data.titulo}"
                </p>
                <p className="text-xs">
                  presentada por el egresado bachiller <strong>{data.tesista_nombre}</strong>, para optar el Título Profesional correspondiente.
                </p>
                <p className="text-xs">
                  <strong>ARTÍCULO SEGUNDO.- NOTIFICAR</strong> la presente Resolución al interesado, al docente asesor, a la Unidad de Investigación y a las dependencias universitarias competentes para los fines de ley.
                </p>
              </div>
            </div>

            {/* Firmas y Sellos Decanato */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">Dr. Fernando Morales Bustamante</span>
                  <span className="text-slate-500 block text-[10px]">Decano de la Facultad de Ingeniería</span>
                  <span className="text-slate-400 text-[9px]">Universidad Nacional de Cañete</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-10 h-10 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital Verificable SUNEDU</span>
                  <span className="text-slate-400 text-[8px]">Código de Autenticidad: UNDC-RD-2026-9481</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'CERTIFICADO_ANTIPLAGIO':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Antiplagio GEDIPI */}
            <div className="border-b-2 border-undc-primary pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">MOTOR DE VALIDACIÓN DE ORIGINALIDAD Y ANTI-DUPLICIDAD GEDIPI</p>
                  <p className="text-[10px] text-slate-500">Integrado con ALICIA, CONCYTEC, Scopus y Repositorio Institucional UNDC</p>
                </div>
              </div>
              <div className="text-center p-2 rounded-xl bg-emerald-50 border-2 border-emerald-500">
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">SIMILITUD TOTAL</span>
                <span className="text-2xl font-black text-emerald-600 font-mono">
                  {data.similitud_porcentaje || 4.8}%
                </span>
                <span className="text-[9px] font-bold text-emerald-700 block uppercase">APROBADO</span>
              </div>
            </div>

            <div className="text-center py-2 bg-gradient-to-r from-blue-900 to-undc-primary text-white rounded-lg font-bold text-xs uppercase tracking-wider shadow">
              CERTIFICADO OFICIAL DE ORIGINALIDAD ACADÉMICA — BOT GEDIPI
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Expediente STD</span>
                  <span className="font-mono font-bold text-undc-primary">{data.codigo_std || 'STD-2026-00412'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Fecha y Hora de Análisis</span>
                  <span className="font-mono text-slate-700">{data.fecha_analisis || '2026-10-15 09:30:00 UTC'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Título del Proyecto Evaluado</span>
                  <span className="font-bold text-slate-900 text-xs">"{data.titulo}"</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Tesista Autor</span>
                  <span className="font-semibold text-slate-800">{data.tesista_nombre}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Asesor Revisor</span>
                  <span className="font-semibold text-slate-800">{data.asesor_nombre}</span>
                </div>
              </div>

              {/* Desglose de Fuentes */}
              <div>
                <h5 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                  Desglose de Coincidencias por Repositorio Consultador:
                </h5>
                <div className="space-y-2">
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 block text-xs">Repositorio Nacional Digital ALICIA — CONCYTEC</span>
                      <span className="text-[10px] text-slate-500">Cotejado con 340,000 tesis peruanas indexadas</span>
                    </div>
                    <span className="font-mono font-bold text-xs text-slate-700">1.8% coincidencia</span>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 block text-xs">Repositorio Institucional UNDC (Cañete)</span>
                      <span className="text-[10px] text-slate-500">Cotejado con tesis de pregrado y posgrado UNDC</span>
                    </div>
                    <span className="font-mono font-bold text-xs text-slate-700">1.2% coincidencia</span>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 block text-xs">Publicaciones Académicas Scopus / SciELO</span>
                      <span className="text-[10px] text-slate-500">Artículos científicos y actas de congresos internacionales</span>
                    </div>
                    <span className="font-mono font-bold text-xs text-slate-700">1.1% coincidencia</span>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 block text-xs">Otras fuentes web y citas bibliográficas autorizadas</span>
                      <span className="text-[10px] text-slate-500">Fórmulas y referencias normativas citadas</span>
                    </div>
                    <span className="font-mono font-bold text-xs text-slate-700">0.7% coincidencia</span>
                  </div>
                </div>
              </div>

              {/* Balance de Originalidad RCO 503-2025: Similitud (%) + Originalidad (%) = 100% */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-950 uppercase text-[11px]">
                    ANEXO 2 REGLAMENTARIO (RCO N° 503-2025-UNDC) — ECUACIÓN DE ORIGINALIDAD:
                  </span>
                  <span className="font-mono font-black text-xs text-emerald-700 bg-white px-2.5 py-0.5 rounded border border-emerald-300">
                    Porcentaje de Similitud ({data.similitud_porcentaje || 4.8}%) + Porcentaje de Originalidad ({Number((100 - (data.similitud_porcentaje || 4.8)).toFixed(1))}%) = 100%
                  </span>
                </div>
                <div className="text-[10px] text-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="bg-white p-2 rounded border border-indigo-100">
                    <strong>✓ Filtro 1 (RCO 503-2025):</strong> Excluidas citas textuales entrecomilladas (&ldquo;...&rdquo; / &laquo;...&raquo;)
                  </div>
                  <div className="bg-white p-2 rounded border border-indigo-100">
                    <strong>✓ Filtro 2 (RCO 503-2025):</strong> Excluida sección de Referencias Bibliográficas
                  </div>
                  <div className="bg-white p-2 rounded border border-indigo-100">
                    <strong>✓ Filtro 3 (RCO 503-2025):</strong> Excluidas coincidencias &le; 10 palabras consecutivas
                  </div>
                </div>
              </div>

              {/* Declaración Jurada de Uso de Inteligencia Artificial (Ley N° 31814) */}
              <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg space-y-1 text-[11px]">
                <span className="font-bold text-undc-primary uppercase block text-[10px]">
                  DECLARACIÓN JURADA DE USO DE INTELIGENCIA ARTIFICIAL (LEY N° 31814 Y RCO N° 503-2025-UNDC):
                </span>
                <p className="text-slate-700">
                  <strong>Estado Declarado:</strong>{' '}
                  {data.uso_ia_declarado || data.declaracion_uso_ia_data?.uso_ia_declarado
                    ? `SÍ empleó asistencia de IA Generativa (${data.declaracion_uso_ia_data?.modelo_ia || 'Gemini / ChatGPT'})`
                    : 'NO empleó herramientas de IA Generativa en la redacción'}
                </p>
                {(data.uso_ia_declarado || data.declaracion_uso_ia_data?.uso_ia_declarado) && (
                  <p className="text-slate-600 text-[10px]">
                    <strong>Sección Aplicada:</strong> {data.declaracion_uso_ia_data?.seccion_aplicada || 'Revisión metodológica y de estilo'} •{' '}
                    <strong>Prompts / Alcance:</strong> {data.declaracion_uso_ia_data?.prompts_principales || 'Revisión de redacción científica APA 7'}
                  </p>
                )}
              </div>

              {/* Dictamen Bot */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h6 className="font-bold text-xs">DICTAMEN AUTOMATIZADO: APTO SIN DUPLICIDAD SIGNIFICATIVA</h6>
                  <p className="text-[11px] leading-relaxed mt-0.5">
                    El porcentaje global de similitud (<strong>{data.similitud_porcentaje || 4.8}%</strong>) es inferior al umbral máximo permitido por la directiva institucional de la UNDC (15%). No se detectaron patrones de paráfrasis ilegítima ni duplicidad de fuentes.
                  </p>
                </div>
              </div>

              <div className="pt-2 text-center text-slate-400 font-mono text-[9px] flex items-center justify-between border-t">
                <span>HASH DE INTEGRIDAD SHA-256: e8b9f123c4a567d890ef123456789abcdef0123456789abcdef0123456789abc</span>
                <span className="text-undc-primary font-bold">GEDIPI Engine v2.4</span>
              </div>
            </div>
          </div>
        );

      case 'RESOLUCION_JURADOS':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header RD Jurados */}
            <div className="text-center border-b-2 border-slate-900 pb-4">
              <UndcLogo size="xl" className="mx-auto mb-2" />
              <h2 className="font-black text-lg text-slate-900 uppercase tracking-widest">
                UNIVERSIDAD NACIONAL DE CAÑETE
              </h2>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                FACULTAD DE INGENIERÍA — DESPACHO DECANAL
              </h3>
              <div className="mt-3 inline-block bg-slate-900 text-white font-mono font-bold px-4 py-1 text-xs rounded tracking-widest uppercase">
                RESOLUCIÓN DE DECANATO N° 0418-2026-UNDC/FIA
              </div>
              <p className="text-[11px] font-sans text-slate-500 mt-1">San Vicente de Cañete, 15 de Octubre de 2026</p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700">
              <p>
                <strong>VISTO:</strong> El Oficio remitido por el Comité de Investigación de la Facultad de Ingeniería proponiendo la terna reglamentaria de jurados evaluadores para el proyecto de investigación con Registro STD-{data.codigo_std || '2026-00412'}; y,
              </p>

              <div>
                <strong>CONSIDERANDO:</strong>
                <p className="mt-1 text-justify">
                  Que, el Reglamento General de Grados y Títulos de la UNDC establece que todo proyecto de tesis que cuente con aprobación de originalidad será derivado al Comité de Investigación a fin de que proponga a tres docentes ordinarios como miembros del Jurado Evaluador;
                </p>
                <p className="mt-1 text-justify">
                  Que, el Comité de Investigación ha verificado que los docentes propuestos no incurren en incompatibilidades ni parentesco con el tesista, cumpliendo las categorías docentes mínimas;
                </p>
              </div>

              {/* SE RESUELVE JURADOS */}
              <div className="border-t-2 border-b-2 border-slate-900 py-3 my-4 space-y-3 font-serif text-slate-900">
                <p className="text-center font-bold tracking-widest uppercase text-sm">SE RESUELVE:</p>
                <p className="text-xs font-sans">
                  <strong>ARTÍCULO PRIMERO.- OFICIALIZAR</strong> la conformación del <strong>JURADO EVALUADOR</strong> encargado de revisar, dictaminar y evaluar el proyecto de tesis presentado por el egresado <strong>{data.tesista_nombre}</strong>:
                </p>

                <div className="bg-slate-50 border p-3 rounded font-sans text-xs space-y-2">
                  <div className="flex justify-between items-center border-b pb-1">
                    <span className="font-bold text-undc-primary uppercase text-[11px]">PRESIDENTE DE JURADO:</span>
                    <span className="font-bold text-slate-900">Dr. Roberto Carlos Flores Díaz (Docente Principal Renacyt)</span>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span className="font-bold text-undc-primary uppercase text-[11px]">SECRETARIO DE JURADO:</span>
                    <span className="font-bold text-slate-900">Mg. Ana Belén Solano Vera (Docente Asociado)</span>
                  </div>
                  <div className="flex justify-between items-center border-b pb-1">
                    <span className="font-bold text-undc-primary uppercase text-[11px]">VOCAL DE JURADO:</span>
                    <span className="font-bold text-slate-900">Dr. Jorge Luis Carrión Prado (Docente Principal)</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span className="font-semibold uppercase text-[10px]">MIEMBRO ACCESITARIO (SUPLENTE):</span>
                    <span>Mg. Carmen Rosa Quispe Flores</span>
                  </div>
                </div>

                <p className="text-xs font-sans">
                  <strong>ARTÍCULO SEGUNDO.- DISPONER</strong> que el Jurado Evaluador emita su respectivo Dictamen de Proyecto en el plazo perentorio de quince (15) días hábiles en la plataforma GEDIPI.
                </p>
              </div>
            </div>

            {/* Firmas Decano */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">Dr. Fernando Morales Bustamante</span>
                  <span className="text-slate-500 block text-[10px]">Decano de la Facultad de Ingeniería</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-10 h-10 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital UNDC</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'ACTA_COMITE':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Acta */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">COMITÉ DE INVESTIGACIÓN DE FACULTAD</p>
                  <p className="text-[10px] text-slate-500">Reglamento General de Grados y Títulos • Sesión Ordinaria</p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-amber-50">
                <span className="block text-[10px] font-bold text-amber-900 uppercase">ACTA DE SESIÓN</span>
                <span className="block font-mono font-black text-sm text-amber-900">{data.numero_acta || 'ACTA-CI-2026-018'}</span>
              </div>
            </div>

            <div className="text-center my-4">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-undc-primary underline underline-offset-4">
                ACTA DE PROPUESTA DE TERNA DE JURADOS EVALUADORES
              </h2>
              <p className="text-xs text-slate-500 mt-1">Expediente {data.codigo_std || 'STD-2026-00445'}</p>
            </div>

            <div className="space-y-4 text-xs font-sans text-slate-700 leading-relaxed text-justify">
              <p>
                En la ciudad de San Vicente de Cañete, siendo las 10:00 horas del día {data.fecha_sesion || '08 de Noviembre de 2026'}, se reunieron los miembros del Comité de Investigación de la Facultad en sesión ordinaria virtual y presencial, con la finalidad de evaluar el expediente presentado por el/la bachiller:
              </p>

              <div className="bg-slate-50 border p-3 rounded-lg text-xs space-y-1">
                <p><strong>Tesista:</strong> {data.tesista_nombre || 'Bach. Marco Antonio Huapaya Candela'}</p>
                <p><strong>Proyecto de Tesis:</strong> <em>"{data.titulo || 'Impacto de la Transformación Digital en la Cadena de Suministro de Pymes Agroindustriales en Nuevo Imperial'}"</em></p>
                <p><strong>Asesor Designado:</strong> {data.asesor_nombre || 'Dra. Elizabeth Ramos Huamán'}</p>
                <p><strong>Línea de Investigación:</strong> {data.linea_investigacion || 'Gestión Tecnológica y Operaciones'}</p>
              </div>

              <div>
                <strong>ACUERDO DEL COMITÉ:</strong>
                <p className="mt-1">
                  Habiendo verificado el cumplimiento del Reglamento de Investigación, la no existencia de incompatibilidades (el docente Asesor no forma parte de la comisión evaluadora conforme al Art. 42), y la categoría académica de los docentes ordinarios propuestos, el Comité <strong>ACUERDA POR UNANIMIDAD</strong> proponer la siguiente terna de jurados evaluadores para su oficialización por Decanato:
                </p>
              </div>

              <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-3 space-y-2">
                <div className="flex justify-between items-center text-xs border-b border-blue-100 pb-1">
                  <span className="font-bold text-undc-primary uppercase text-[11px]">PRESIDENTE:</span>
                  <span className="font-semibold text-slate-900">{data.presidente?.nombre || 'Dr. Roberto Carlos Flores Díaz'} ({data.presidente?.categoria || 'Docente Principal'} {data.presidente?.renacyt ? '• Renacyt' : ''})</span>
                </div>
                <div className="flex justify-between items-center text-xs border-b border-blue-100 pb-1">
                  <span className="font-bold text-undc-primary uppercase text-[11px]">SECRETARIO:</span>
                  <span className="font-semibold text-slate-900">{data.secretario?.nombre || 'Mg. Ana Belén Solano Vera'} ({data.secretario?.categoria || 'Docente Asociado'} {data.secretario?.renacyt ? '• Renacyt' : ''})</span>
                </div>
                <div className="flex justify-between items-center text-xs border-b border-blue-100 pb-1">
                  <span className="font-bold text-undc-primary uppercase text-[11px]">VOCAL:</span>
                  <span className="font-semibold text-slate-900">{data.vocal?.nombre || 'Dr. Jorge Luis Carrión Prado'} ({data.vocal?.categoria || 'Docente Principal'} {data.vocal?.renacyt ? '• Renacyt' : ''})</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-500 pt-0.5">
                  <span className="font-semibold uppercase text-[10px]">ACCESITARIO (SUPLENTE):</span>
                  <span>{data.accesitario?.nombre || 'Mg. Carmen Rosa Quispe Flores'}</span>
                </div>
              </div>

              <p>
                No habiendo más asuntos que tratar, se da por concluida la sesión y se eleva la presente al Despacho Decanal para la emisión de la Resolución Decanal correspondiente.
              </p>
            </div>

            {/* Firmas Presidente Comité */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.firma_presidente_comite || 'Dr. Jorge Luis Carrión Prado'}</span>
                  <span className="text-slate-500 block text-[10px]">Presidente del Comité de Investigación</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-9 h-9 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital Verificada STD</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'FORMATO_DICTAMEN':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Dictamen */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">COMISIÓN EVALUADORA DE PROYECTOS DE TESIS</p>
                  <p className="text-[10px] text-slate-500">Formato Oficial de Dictamen Individual de Proyecto</p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">DICTAMEN</span>
                <span className={`block font-mono font-black text-xs px-2 py-0.5 rounded ${
                  data.sentido === 'APROBADO' ? 'bg-emerald-600 text-white' : data.sentido === 'OBSERVADO' ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white'
                }`}>
                  {data.sentido || 'APROBADO'}
                </span>
              </div>
            </div>

            <div className="text-center my-3">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-undc-primary">
                DICTAMEN INDIVIDUAL DE PROYECTO DE INVESTIGACIÓN
              </h2>
              <p className="text-xs text-slate-500">Evaluador: {data.cargo || 'Presidente'} de Jurado Evaluador</p>
            </div>

            <div className="bg-slate-50 border p-3 rounded-lg text-xs space-y-1">
              <p><strong>Miembro Dictaminador:</strong> {data.jurado_nombre || 'Dr. Roberto Carlos Flores Díaz'}</p>
              <p><strong>Tesista:</strong> {data.tesista_nombre || 'Bach. Marco Antonio Huapaya Candela'}</p>
              <p><strong>Título de Proyecto:</strong> <em>"{data.titulo || 'Proyecto de Tesis UNDC'}"</em></p>
              <p><strong>Fecha de Dictamen:</strong> {data.fecha_dictamen ? new Date(data.fecha_dictamen).toLocaleDateString('es-PE') : '08 de Noviembre de 2026'}</p>
            </div>

            {/* Rúbrica de Criterios */}
            <div>
              <h4 className="font-bold text-xs uppercase text-slate-800 mb-2 border-b pb-1">
                EVALUACIÓN DE CRITERIOS METODOLÓGICOS Y TÉCNICOS:
              </h4>
              <div className="border rounded-lg overflow-hidden text-xs">
                <table className="w-full border-collapse">
                  <thead className="bg-slate-100 text-[11px] text-slate-700">
                    <tr>
                      <th className="p-2 text-left border-b">Criterio Reglamentario Evaluado</th>
                      <th className="p-2 text-center border-b w-28">Cumplimiento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-[11px]">
                    <tr>
                      <td className="p-2">1. Coherencia entre Título, Problema y Formulación de Objetivos</td>
                      <td className="p-2 text-center">
                        <span className="font-bold text-emerald-700">✓ CONFORME</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2">2. Marco Teórico y antecedentes actualizados (últimos 5 años)</td>
                      <td className="p-2 text-center">
                        <span className="font-bold text-emerald-700">✓ CONFORME</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2">3. Metodología, diseño experimental y tamaño de muestra</td>
                      <td className="p-2 text-center">
                        <span className="font-bold text-emerald-700">✓ CONFORME</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2">4. Viabilidad de recursos, presupuesto y cronograma de 90 días</td>
                      <td className="p-2 text-center">
                        <span className="font-bold text-emerald-700">✓ CONFORME</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2">5. Referencias bibliográficas y citas bajo normas APA/Vancouver</td>
                      <td className="p-2 text-center">
                        <span className="font-bold text-emerald-700">✓ CONFORME</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Observaciones y Recomendaciones */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase text-slate-800 border-b pb-1">
                OBSERVACIONES Y RECOMENDACIONES DEL JURADO:
              </h4>
              {data.observaciones && data.observaciones.length > 0 ? (
                <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1 bg-amber-50/60 p-3 rounded-lg border border-amber-200">
                  {data.observaciones.map((obs: string, idx: number) => (
                    <li key={idx}>{obs}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-600 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                  El proyecto cumple a cabalidad con el rigor científico, la originalidad y la metodología exigida por la UNDC. No se formulan observaciones de fondo.
                </p>
              )}
            </div>

            {/* Firma del Jurado */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.jurado_nombre || 'Docente Evaluador'}</span>
                  <span className="text-slate-500 block text-[10px]">{data.cargo || 'Miembro del Jurado Evaluador'}</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-9 h-9 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital Registrada en GEDIPI</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'RESOLUCION_APROBACION_PROYECTO':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Resolucion */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">FACULTAD DE INGENIERÍA — DECANATO</p>
                  <p className="text-[10px] text-slate-500">San Vicente de Cañete, Cuna y Capital del Arte Negro</p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-amber-50">
                <span className="block text-[10px] font-bold text-slate-700 uppercase">RESOLUCIÓN DE DECANATO</span>
                <span className="block font-mono font-black text-xs text-slate-900">{data.numero_resolucion || 'RD-N°-0445-2026-UNDC/FIA'}</span>
              </div>
            </div>

            <div className="text-center my-4">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-slate-900">
                RESOLUCIÓN DE DECANATO N° {data.numero_resolucion || '0445-2026-UNDC/FIA'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">San Vicente de Cañete, {data.fecha_emision || '08 de Noviembre de 2026'}</p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700">
              <p>
                <strong>VISTO:</strong> Los Dictámenes favorables emitidos por el Jurado Evaluador del proyecto de investigación titulado <em>"{data.titulo || 'Proyecto de Investigación UNDC'}"</em> presentado por el egresado <strong>{data.tesista_nombre}</strong> con Código STD-{data.codigo_std || '2026-00445'}; y,
              </p>

              <div>
                <strong>CONSIDERANDO:</strong>
                <p className="mt-1 text-justify">
                  Que, mediante Resolución Decanal previa se oficializó la designación de los miembros del Jurado Evaluador, quienes han emitido pronunciamiento aprobatorio unánime respecto a la coherencia metodológica, viabilidad y pertinencia del proyecto;
                </p>
                <p className="mt-1 text-justify">
                  Que, el Reglamento General de Grados y Títulos de la UNDC estipula que, contando con la conformidad unánime de los evaluadores, corresponde emitir la Resolución Decanal de Aprobación de Proyecto e iniciar formalmente el periodo de ejecución de 90 días calendario;
                </p>
              </div>

              {/* SE RESUELVE */}
              <div className="border-t-2 border-b-2 border-slate-900 py-3 my-4 space-y-3 font-serif text-slate-900">
                <p className="text-center font-bold tracking-widest uppercase text-sm">SE RESUELVE:</p>
                <p className="text-xs font-sans text-justify">
                  <strong>ARTÍCULO PRIMERO.- APROBAR</strong> el Proyecto de Tesis titulado: <strong>"{data.titulo || 'Proyecto de Investigación Titulación UNDC'}"</strong>, presentado por el/la bachiller <strong>{data.tesista_nombre}</strong> de la Escuela Profesional de {data.escuela_profesional || 'Ingeniería de Sistemas e Informática'}.
                </p>

                <p className="text-xs font-sans text-justify">
                  <strong>ARTÍCULO SEGUNDO.- AUTORIZAR</strong> el inicio formal del periodo de ejecución de la investigación y recolección de datos por un plazo de 90 días calendario para el primer informe de avance, bajo el seguimiento y monitoreo de la Unidad de Investigación a través de la plataforma GEDIPI.
                </p>

                <p className="text-xs font-sans text-justify">
                  <strong>ARTÍCULO TERCERO.- NOTIFICAR</strong> la presente Resolución al interesado, al Asesor Principal y a los miembros del Jurado Evaluador para los fines legales y reglamentarios pertinentes.
                </p>
              </div>
            </div>

            {/* Firmas Decano */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">Dr. Fernando Morales Bustamante</span>
                  <span className="text-slate-500 block text-[10px]">Decano de la Facultad</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-10 h-10 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital UNDC • Validez Jurídica</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'RESOLUCION_SUSTENTACION':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Resolucion Sustentacion */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">FACULTAD DE INGENIERÍA — DECANATO</p>
                  <p className="text-[10px] text-slate-500">Resolución de Autorización y Fijación de Sustentación de Tesis</p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-amber-50">
                <span className="block text-[10px] font-bold text-slate-700 uppercase">RESOLUCIÓN DE DECANATO</span>
                <span className="block font-mono font-black text-xs text-slate-900">{data.numero_resolucion || 'RD-N°-0512-2026-UNDC/FIA'}</span>
              </div>
            </div>

            <div className="text-center my-4">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-slate-900">
                RESOLUCIÓN DE DECANATO N° {data.numero_resolucion || '0512-2026-UNDC/FIA'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">San Vicente de Cañete, {data.fecha_emision || '09 de Noviembre de 2026'}</p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700 text-justify">
              <p>
                <strong>VISTO:</strong> El Dictamen unánime de Aptitud emitido por los miembros del Jurado Evaluador y el comprobante de pago de derechos de sustentación presentado por el/la bachiller <strong>{data.tesista_nombre}</strong> en el Expediente {data.codigo_std || 'STD-2026-00412'}; y,
              </p>

              <div>
                <strong>CONSIDERANDO:</strong>
                <p className="mt-1">
                  Que, el Jurado Evaluador ha emitido el pronunciamiento de <strong>APTO PARA SUSTENTAR</strong> al Informe Final de Tesis titulado: <em>"{data.titulo}"</em>, verificando el cumplimiento estricto del porcentaje de originalidad exigido por el Reglamento (&lt; 15%);
                </p>
                <p className="mt-1">
                  Que, se ha acreditado el pago correspondiente por derecho de sustentación conforme al TUPA vigente de la Universidad Nacional de Cañete;
                </p>
              </div>

              {/* SE RESUELVE */}
              <div className="border-t-2 border-b-2 border-slate-900 py-3 my-4 space-y-3 font-serif text-slate-900">
                <p className="text-center font-bold tracking-widest uppercase text-sm">SE RESUELVE:</p>
                <p className="text-xs font-sans">
                  <strong>ARTÍCULO PRIMERO.- AUTORIZAR</strong> la sustentación y defensa pública de la tesis presentada por el/la bachiller <strong>{data.tesista_nombre}</strong> para optar el Título Profesional en la Escuela Profesional de {data.escuela || 'Ingeniería de Sistemas e Informática'}.
                </p>

                <p className="text-xs font-sans">
                  <strong>ARTÍCULO SEGUNDO.- FIJAR</strong> como fecha y lugar para el solemne acto de sustentación lo siguiente:
                </p>

                <div className="bg-slate-50 border p-3 rounded font-sans text-xs space-y-1.5 my-2">
                  <p><strong>Fecha y Hora:</strong> {data.fecha_defensa || '28 de Noviembre de 2026'} a las {data.hora_defensa || '10:00 AM'}</p>
                  <p><strong>Lugar / Recinto:</strong> {data.lugar_defensa || 'Auditorio de la Facultad de Ingeniería — Sede San Vicente'}</p>
                  <p><strong>Modalidad:</strong> {data.modalidad_defensa || 'PRESENCIAL'}</p>
                </div>

                <p className="text-xs font-sans">
                  <strong>ARTÍCULO TERCERO.- RATIFICAR</strong> la mesa directiva del Jurado Evaluador conformada por: Presidente: {data.presidente || 'Dr. Roberto Carlos Flores Díaz'}, Secretario: {data.secretario || 'Mg. Ana Belén Solano Vera'}, Vocal: {data.vocal || 'Dr. Jorge Luis Carrión Prado'}.
                </p>
              </div>
            </div>

            {/* Firmas Decano */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">Dr. Fernando Morales Bustamante</span>
                  <span className="text-slate-500 block text-[10px]">Decano de la Facultad</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-10 h-10 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital UNDC • Validez Oficial</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'ACTA_SUSTENTACION':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Acta Sustentacion */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">SECRETARÍA ACADÉMICA — LIBRO DE ACTAS DE GRADOS Y TÍTULOS</p>
                  <p className="text-[10px] text-slate-500">Acta Oficial de Defensa y Sustentación Pública de Tesis</p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-emerald-50">
                <span className="block text-[10px] font-bold text-emerald-900 uppercase">ACTA DE SUSTENTACIÓN</span>
                <span className="block font-mono font-black text-xs text-emerald-900">{data.numero_acta || 'ACTA-SUST-2026-089'}</span>
              </div>
            </div>

            <div className="text-center my-3">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-undc-primary underline underline-offset-4">
                ACTA DE DEFENSA Y SUSTENTACIÓN PÚBLICA DE TESIS
              </h2>
              <p className="text-xs text-slate-500 mt-1">Expediente {data.codigo_std || 'STD-2026-00412'}</p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700 text-justify">
              <p>
                En la ciudad de San Vicente de Cañete, a las {data.hora_inicio || '10:00'} horas del día {data.fecha_sustentacion || '28 de Noviembre de 2026'}, en el {data.lugar || 'Auditorio de la Facultad de Ingeniería'}, se constituyó el Jurado Evaluador designado mediante Resolución Decanal, integrado por:
              </p>

              <div className="bg-slate-50 border p-3 rounded text-xs space-y-1">
                <p><strong>Presidente:</strong> {data.presidente_nombre || 'Dr. Roberto Carlos Flores Díaz'}</p>
                <p><strong>Secretario:</strong> {data.secretario_nombre || 'Mg. Ana Belén Solano Vera'}</p>
                <p><strong>Vocal:</strong> {data.vocal_nombre || 'Dr. Jorge Luis Carrión Prado'}</p>
                <p><strong>Asesor Principal:</strong> {data.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes'}</p>
              </div>

              <p>
                Con el objeto de evaluar la sustentación de la tesis titulada: <em>"{data.titulo_tesis || data.titulo}"</em>, presentada por el/la graduando(a) <strong>{data.tesista_nombre}</strong> para optar el Título Profesional de {data.grado_optado || 'Ingeniero de Sistemas e Informática'}.
              </p>

              <p>
                Concluida la exposición oral y absueltas las preguntas formuladas por los señores miembros del Jurado, se procedió a la deliberación en privado, arribando a la siguiente calificación:
              </p>

              {/* CALIFICACION OFICIAL */}
              <div className="bg-emerald-50/60 border-2 border-emerald-400 rounded-xl p-4 text-center my-3 space-y-2">
                <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                  DICTAMEN FINAL DEL JURADO EVALUADOR
                </span>
                <div className="flex items-center justify-center gap-6">
                  <div>
                    <span className="text-xs text-slate-500 block">Calificación Numérica:</span>
                    <span className="text-3xl font-black text-emerald-700 font-mono">
                      {data.nota_cuantitativa || 18.5} / 20
                    </span>
                  </div>
                  <div className="border-l border-emerald-300 pl-6 text-left">
                    <span className="text-xs text-slate-500 block">Mención Cualitativa:</span>
                    <span className="text-sm font-black text-slate-900 block uppercase">
                      {data.calificacion_cualitativa || 'APROBADO CON EXCELENCIA'}
                    </span>
                  </div>
                </div>
              </div>

              <p>
                En fe de lo cual, los miembros del Jurado firman digitalmente la presente acta para su posterior elevación al Consejo de Facultad y Consejo Universitario para el otorgamiento del Título Profesional correspondiente.
              </p>
            </div>

            {/* Firmas de los 3 Jurados */}
            <div className="grid grid-cols-3 gap-4 pt-6 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="font-bold block text-slate-900 text-[11px]">{data.presidente_nombre || 'Dr. Roberto Carlos Flores Díaz'}</span>
                  <span className="text-slate-500 block text-[9px]">Presidente de Jurado</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="font-bold block text-slate-900 text-[11px]">{data.secretario_nombre || 'Mg. Ana Belén Solano Vera'}</span>
                  <span className="text-slate-500 block text-[9px]">Secretario de Jurado</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-1.5">
                  <span className="font-bold block text-slate-900 text-[11px]">{data.vocal_nombre || 'Dr. Jorge Luis Carrión Prado'}</span>
                  <span className="text-slate-500 block text-[9px]">Vocal de Jurado</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'HOJA_CONFORMIDAD':
        return (
          <div className="space-y-6 text-slate-800">
            {/* Header Hoja Conformidad */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-serif font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-600">UNIDAD DE INVESTIGACIÓN — FACULTAD DE INGENIERÍA</p>
                  <p className="text-[10px] text-slate-500">Hoja de Conformidad y Levantamiento de Observaciones de Sustentación</p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-blue-50/50">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">HOJA DE CONFORMIDAD</span>
                <span className="block font-mono font-black text-xs text-undc-primary">{data.codigo_std || 'STD-2026-00412'}</span>
              </div>
            </div>

            <div className="text-center my-3">
              <h2 className="font-serif font-black text-sm uppercase tracking-wider text-undc-primary">
                CONSTANCIA DE LEVANTAMIENTO FINAL DE OBSERVACIONES
              </h2>
              <p className="text-xs text-slate-500">Acto Post-Sustentación Previo al Depósito en Repositorio</p>
            </div>

            <div className="space-y-3 text-xs leading-relaxed font-sans text-slate-700 text-justify">
              <p>
                Los miembros del Jurado Evaluador de la tesis titulada: <em>"{data.titulo}"</em>, presentada por el egresado(a) <strong>{data.tesista_nombre}</strong>:
              </p>

              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 text-emerald-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <span>CONFORMIDAD DEFINITIVA Y V°B° FIRMADO</span>
                </div>
                <p>
                  Habiendo revisado la versión final empastada y digital de la tesis, dejamos constancia de que el/la graduando(a) <strong>HA LEVANTADO A CABALIDAD LA TOTALIDAD DE LAS RECOMENDACIONES Y OBSERVACIONES</strong> vertidas durante el acto de sustentación pública.
                </p>
                <p className="text-[11px] text-slate-600">
                  Comentarios del Presidente: "{data.comentarios || 'Versión final corregida y lista para tramitación de código DOI y depósito en Repositorio Institucional ALICIA/RENATI'}"
                </p>
              </div>

              <p>
                En consecuencia, se autoriza a la Dirección de Biblioteca Central a recepcionar los ejemplares digitales definitivos y tramitar el registro en RENATI/SUNEDU.
              </p>
            </div>

            {/* Firmas Jurados */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs font-sans">
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto">
                  <span className="font-bold block text-slate-900">{data.presidente_nombre || 'Dr. Roberto Carlos Flores Díaz'}</span>
                  <span className="text-slate-500 block text-[10px]">Presidente de Jurado Evaluador</span>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-2 w-3/4 mx-auto flex flex-col items-center">
                  <QrCode className="w-9 h-9 text-slate-700 mb-1" />
                  <span className="text-slate-500 text-[9px] font-mono">Firma Digital Validada GEDIPI</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'CONSTANCIA_REPOSITORIO':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Constancia Repositorio */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    DIRECCIÓN DE SISTEMA DE BIBLIOTECAS Y REPOSITORIO INSTITUCIONAL
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Subdirección de Repositorio Digital Institucional • Directrices ALICIA / RENATI - SUNEDU
                  </p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">CONSTANCIA N°</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.numero_constancia || 'CR-2026-00451'}</span>
                <span className="block text-[9px] text-slate-500">Emisión: {data.fecha_emision || '05/11/2026'}</span>
                <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[9px] rounded-full">
                  DEPÓSITO VÁLIDO
                </span>
              </div>
            </div>

            {/* Titulo */}
            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              CONSTANCIA DE REGISTRO Y DEPÓSITO EN EL REPOSITORIO INSTITUCIONAL DIGITAL
            </div>
            <p className="text-center text-[10px] text-slate-600 italic -mt-4">
              (En cumplimiento del Art. 89 de la Ley Universitaria N° 30220, D.S. N° 006-2019-MINEDU y la Directiva RENATI - SUNEDU)
            </p>

            {/* Cuerpo */}
            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <p>
                El Coordinador del Repositorio Institucional Digital de la <strong>UNIVERSIDAD NACIONAL DE CAÑETE (UNDC)</strong>, que suscribe al final del presente documento,
              </p>

              <div className="text-center py-1 font-serif text-sm font-bold text-undc-primary uppercase tracking-widest border-y border-dashed border-slate-300">
                HACE CONSTAR QUE:
              </div>

              <p>
                El(La) graduando(a) e investigador(a):{' '}
                <strong className="text-slate-950 uppercase">{data.tesista_nombre || 'Bach. Fiorella Stephany Quispe Lévano'}</strong>, identificado(a) con DNI N°{' '}
                <strong>{data.tesista_dni || '75896321'}</strong>, Código Universitario N°{' '}
                <strong>{data.tesista_codigo || '202020311'}</strong> y con identificador internacional ORCID{' '}
                <strong className="text-undc-primary font-mono">{data.orcid || '0000-0002-1825-0097'}</strong>, de la{' '}
                <strong>{data.facultad || 'Facultad de Ingeniería'}</strong>, Escuela Profesional de{' '}
                <strong>{data.escuela || 'Ingeniería de Sistemas e Informática'}</strong>;
              </p>

              <p>
                Ha cumplido satisfactoriamente con la entrega y depósito en formato digital normalizado (PDF/A) del ejemplar definitivo de su Tesis de Grado titulada:
              </p>

              <div className="bg-slate-50 border-l-4 border-undc-primary p-3 rounded italic font-serif text-[12px] text-slate-900">
                "{data.titulo_tesis || 'Optimización de Rutas de Recolección de Residuos Sólidos Urbanos en el Distrito de Imperial mediante Algoritmos Genéticos'}"
              </div>

              <p>
                Desarrollada bajo la asesoría del docente: <strong>{data.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes'}</strong>.
              </p>

              <p>
                Se deja expresa constancia de que el documento digital presentado incluye la <strong>Hoja de Levantamiento de Observaciones debidamente suscrita por los miembros del Jurado Evaluador</strong> y cumple a cabalidad con los estándares de metadatos <em>Dublin Core</em>, las directrices del Repositorio Nacional Digital de Ciencia, Tecnología e Innovación de Acceso Abierto (<strong>ALICIA — CONCYTEC</strong>) y los requerimientos del Registro Nacional de Trabajos de Investigación (<strong>RENATI — SUNEDU</strong>).
              </p>

              {/* Ficha Técnica de Repositorio */}
              <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 space-y-2 text-[11px]">
                <div className="flex items-center gap-1.5 font-bold text-undc-primary border-b pb-1">
                  <Globe className="w-3.5 h-3.5" />
                  <span>IDENTIFICADORES Y FICHA DE METADATOS EN REPOSITORIO UNDC</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <span className="text-slate-500 block">Identificador URI / Handle Oficial:</span>
                    <a
                      href={data.url_repositorio || 'http://repositorio.undc.edu.pe/handle/undc/1052'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-bold text-undc-primary hover:underline break-all"
                    >
                      {data.url_repositorio || 'http://repositorio.undc.edu.pe/handle/undc/1052'}
                    </a>
                  </div>
                  <div>
                    <span className="text-slate-500 block">DOI Institucional:</span>
                    <span className="font-mono font-bold text-slate-800">{data.doi || '10.5281/undc.2026.0451'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tipo de Acceso / Embargo:</span>
                    <span className={`font-semibold ${data.tipo_publicacion_repositorio === 'EMBARGO_TEMPORAL' ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {data.tipo_publicacion_repositorio === 'EMBARGO_TEMPORAL'
                        ? `Publicación Diferida — Embargo Temporal (${data.embargo_meses || 12} meses${data.fecha_fin_embargo ? ` hasta ${data.fecha_fin_embargo}` : ''})`
                        : 'Acceso Abierto Inmediato (Open Access)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Licencia de Uso:</span>
                    <span className="font-semibold text-slate-700">
                      {data.licencia_creative_commons || 'Creative Commons Atribución-NoComercial-SinDerivadas 4.0 Internacional (CC BY-NC-ND)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Formato y Conservación Digital:</span>
                    <span className="font-semibold text-slate-700">PDF/A-1b (ISO 19005-1) Texto Completo</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Validación RENATI/ALICIA:</span>
                    <span className="font-semibold text-emerald-700 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      Validado e Indexable en SUNEDU
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-600">
                Se expide la presente constancia a solicitud del(de la) interesado(a) para los fines consiguientes ante la Unidad de Investigación y Decanato para el trámite de expedición de su Diploma de Título Profesional.
              </p>
            </div>

            {/* Firmas Digitales y Sello Criptográfico Oficial con QR Vectorial */}
            <div className="pt-4 space-y-4 font-sans">
              <SelloVerificacionDigitalQR
                codigoDocumento={data.numero_constancia || 'CR-2026-0142'}
                emisorNombre={data.director_biblioteca_nombre || 'Lic. Miguel Ángel Chumpitaz Lara'}
                emisorCargo="Coordinador de Repositorio Digital e Información Científica"
                emisorEntidad="Dirección del Sistema de Bibliotecas — UNDC"
                receptorNombre={data.tesista_nombre || 'Bach. Carlos Alberto Mendoza Vega'}
                receptorDocumento={`DNI ${data.tesista_dni || '75896321'} • Cód. ${data.tesista_codigo || '2019120412'}`}
                hashSha256="c8f49a21b3e7d6541098ef72bc430198aa76f54210debc9837a412f8e1249b67"
                timestamp="2026-11-06T16:30:12.451-05:00"
                urlVerificacion="https://repositorio.undc.edu.pe/verificar"
                handleUri={data.url_repositorio || 'http://repositorio.undc.edu.pe/handle/undc/2026/0412'}
              />

              <div className="grid grid-cols-2 gap-8 pt-2 text-center text-xs">
                <div className="flex flex-col items-center">
                  <div className="border-t-2 border-slate-700 pt-1.5 w-48">
                    <span className="font-bold block text-slate-900 text-xs">
                      {data.director_biblioteca_nombre || 'Lic. Miguel Ángel Chumpitaz Lara'}
                    </span>
                    <span className="text-slate-600 block text-[10px]">
                      Coordinador de Repositorio Digital
                    </span>
                    <span className="text-slate-500 block text-[9px]">
                      Sistema de Bibliotecas — UNDC
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="border-t-2 border-slate-700 pt-1.5 w-48">
                    <span className="font-bold block text-slate-900 text-xs">
                      Dra. Elizabeth Ramos Huamán
                    </span>
                    <span className="text-slate-600 block text-[10px]">
                      Directora de la Unidad de Investigación
                    </span>
                    <span className="text-slate-500 block text-[9px]">
                      Facultad de Ingeniería Agraria — UNDC
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'CONSTANCIA_ENTREGA_FINAL':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Constancia Entrega Final */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    VICERRECTORADO DE INVESTIGACIÓN — UNIDAD DE INVESTIGACIÓN
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Sistema de Gestión de Titulación y Ferias GEDIPI • Ley Universitaria N° 30220
                  </p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">CONSTANCIA N°</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.numero_constancia || 'CEIF-2026-01289'}</span>
                <span className="block text-[9px] text-slate-500">Expediente: {data.codigo_std || 'STD-2026-00389'}</span>
                <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[9px] rounded-full">
                  PROCESO CULMINADO (100%)
                </span>
              </div>
            </div>

            {/* Titulo */}
            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              CONSTANCIA DE ENTREGA DE INFORME FINAL Y CULMINACIÓN DEL TRÁMITE DE TITULACIÓN
            </div>
            <p className="text-center text-[10px] text-slate-600 italic -mt-4">
              (Reglamento General de Grados y Títulos de la Universidad Nacional de Cañete)
            </p>

            {/* Cuerpo */}
            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <p>
                La Directora de la <strong>UNIDAD DE INVESTIGACIÓN</strong> de la Universidad Nacional de Cañete (UNDC), en uso de las atribuciones conferidas por la Ley Universitaria N° 30220 y el Estatuto Institucional,
              </p>

              <div className="text-center py-1 font-serif text-sm font-bold text-undc-primary uppercase tracking-widest border-y border-dashed border-slate-300">
                HACE CONSTAR QUE:
              </div>

              <p>
                El(La) graduando(a): <strong className="text-slate-950 uppercase">{data.tesista_nombre || 'Bach. Fiorella Stephany Quispe Lévano'}</strong>, identificado(a) con DNI N°{' '}
                <strong>{data.tesista_dni || '75896321'}</strong>, Código Universitario N°{' '}
                <strong>{data.tesista_codigo || '202020311'}</strong>, egresado(a) de la{' '}
                <strong>{data.facultad || 'Facultad de Ingeniería'}</strong>, Escuela Profesional de{' '}
                <strong>{data.escuela || 'Ingeniería de Sistemas e Informática'}</strong>;
              </p>

              <p>
                Ha <strong className="text-emerald-700">CULMINADO SATISFACTORIAMENTE</strong> todas y cada una de las actividades exigidas en las <strong>siete (07) etapas del Proceso 1: Gestión de Titulación</strong> conducente a la obtención del Título Profesional respectivo, respecto a la investigación titulada:
              </p>

              <div className="bg-slate-50 border-l-4 border-undc-primary p-3 rounded italic font-serif text-[12px] text-slate-900">
                "{data.titulo_tesis || 'Optimización de Rutas de Recolección de Residuos Sólidos Urbanos en el Distrito de Imperial mediante Algoritmos Genéticos'}"
              </div>

              <p>
                Asesorada por: <strong>{data.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes'}</strong>.
              </p>

              {/* Detalle de Trazabilidad Concluida */}
              <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 space-y-2 text-[11px]">
                <div className="flex items-center gap-1.5 font-bold text-undc-primary border-b pb-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>REGISTRO DE HITOS REGULATORIOS CUMPLIDOS AL 100%</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                  <div>
                    <span className="text-slate-500 block">Etapa 1 — Designación de Asesor:</span>
                    <span className="font-semibold text-slate-800">Informe Técnico UI y RD Decanal oficializada</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Etapa 2 — Proyecto y Terna de Jurado:</span>
                    <span className="font-semibold text-slate-800">Reporte BOT Antiplagio conforme y RD de Jurados</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Etapa 3 — Dictamen del Proyecto:</span>
                    <span className="font-semibold text-slate-800">Aprobación unánime del Jurado Evaluador</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Etapa 4 — Informes Parciales de Avance:</span>
                    <span className="font-semibold text-slate-800">03 informes aprobados con conformidad del Asesor (270 días)</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Etapa 5 — Dictamen de Aptitud y Tasas:</span>
                    <span className="font-semibold text-slate-800">Declarado APTO, tasas validadas y RD de Sustentación</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Etapa 6 — Acto de Sustentación Pública:</span>
                    <span className="font-semibold text-emerald-700">Aprobado con Excelencia / Hoja de Conformidad firmada</span>
                  </div>
                  <div className="sm:col-span-2 bg-blue-50/70 p-2 rounded border border-blue-200">
                    <span className="text-undc-primary block font-bold">Etapa 7 — Depósito Oficial en Repositorio Institucional:</span>
                    <span className="text-slate-800">
                      Acreditado formalmente con la <strong>Constancia de Repositorio N° {data.numero_constancia_repositorio || 'CR-2026-00451'}</strong> emitida por la Dirección del Sistema de Bibliotecas (Handle y DOI activo).
                    </span>
                  </div>
                </div>
              </div>

              {/* Tabla Oficial del Anexo 9: Semáforo Digital de 6 Firmas de No Adeudo */}
              <div className="border border-slate-300 rounded-lg p-3.5 bg-white space-y-2 text-[11px]">
                <div className="flex items-center justify-between border-b pb-1">
                  <span className="font-bold text-undc-primary uppercase">
                    ANEXO 9 REGLAMENTARIO: CONSTANCIA DE NO ADEUDO INSTITUCIONAL (6 SELLOS DIGITALES)
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    6 / 6 DEPENDENCIAS CONFORMES
                  </span>
                </div>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead className="bg-slate-100 text-slate-700 border-b">
                    <tr>
                      <th className="p-1.5">Dependencia / Unidad Administrativa UNDC</th>
                      <th className="p-1.5">Responsable / Autoridad</th>
                      <th className="p-1.5 text-center">Estado</th>
                      <th className="p-1.5 text-right">Sello Criptográfico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(
                      data.anexo9_no_adeudo?.sellos || [
                        {
                          dependencia_id: 'oti_reniec',
                          nombre_dependencia: '1. OTI-RENIEC (Validación de Identidad y Cuenta)',
                          responsable: 'Ing. Marcos Valdivia',
                          validado: true,
                          sello_digital: 'SHA256-OTI-RENIEC-OK'
                        },
                        {
                          dependencia_id: 'escuela_laboratorio',
                          nombre_dependencia: '2. Escuela Profesional-Laboratorio (Cómputo y Redes)',
                          responsable: 'Mg. Luis Alberto Pachas',
                          validado: true,
                          sello_digital: 'SHA256-LAB-FIA-OK'
                        },
                        {
                          dependencia_id: 'biblioteca_central',
                          nombre_dependencia: '3. Biblioteca (Material Bibliográfico y Hemeroteca)',
                          responsable: 'Lic. Miguel Ángel Chumpitaz Lara',
                          validado: true,
                          sello_digital: 'SHA256-BIB-UNDC-OK'
                        },
                        {
                          dependencia_id: 'abastecimiento_patrimonio',
                          nombre_dependencia: '4. Abastecimiento-Patrimonio (Bienes Patrimoniales)',
                          responsable: 'Lic. Javier Miranda Castro',
                          validado: true,
                          sello_digital: 'SHA256-PATRIMONIO-OK'
                        },
                        {
                          dependencia_id: 'tesoreria_tupa',
                          nombre_dependencia: '5. Tesorería-Pago TUPA (Derechos de Titulación)',
                          responsable: 'C.P.C. Patricia Mendoza Cuya',
                          validado: true,
                          sello_digital: 'SHA256-TESORERIA-TUPA-OK'
                        },
                        {
                          dependencia_id: 'contabilidad_subvenciones',
                          nombre_dependencia: '6. Contabilidad-Subvenciones (Fondos FINFO / CTI)',
                          responsable: 'C.P.C. Rosa María Huapaya',
                          validado: true,
                          sello_digital: 'SHA256-CONTABILIDAD-OK'
                        }
                      ]
                    ).map((s: any, idx: number) => (
                      <tr key={idx}>
                        <td className="p-1.5 font-semibold text-slate-900">{s.nombre_dependencia}</td>
                        <td className="p-1.5 text-slate-600">{s.responsable}</td>
                        <td className="p-1.5 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold text-[9px] ${
                              s.validado ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {s.validado ? '✓ NO ADEUDA' : 'PENDIENTE'}
                          </span>
                        </td>
                        <td className="p-1.5 text-right font-mono text-[9px] text-slate-700">
                          {s.sello_digital || 'SHA256-VERIFIED'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-slate-600">
                En consecuencia, se emite la presente <strong>CONSTANCIA DE ENTREGA DE INFORME FINAL</strong> que acredita el <strong>CIERRE DEFINITIVO</strong> del trámite en la Unidad de Investigación y habilita al graduando para la emisión del <strong>Diploma de Grado y Título Profesional</strong> correspondiente ante el Decanato y Consejo de Facultad.
              </p>
            </div>

            {/* Firmas Digitales y Sello Criptográfico Oficial con QR Vectorial */}
            <div className="pt-4 space-y-4 font-sans">
              <SelloVerificacionDigitalQR
                codigoDocumento={data.numero_constancia || 'CEIF-2026-01289'}
                emisorNombre={data.directora_unidad_nombre || 'Dra. Elizabeth Ramos Huamán'}
                emisorCargo="Directora de la Unidad de Investigación"
                emisorEntidad="Facultad de Ingeniería Agraria — UNDC"
                receptorNombre={data.tesista_nombre || 'Bach. Carlos Alberto Mendoza Vega'}
                receptorDocumento={`DNI ${data.tesista_dni || '75896321'} • Cód. ${data.tesista_codigo || '2019120412'}`}
                hashSha256="9b4e12c87df356a0981b7e456ac21908bf32e104598daef3124578b901fc8234"
                timestamp="2026-11-08T11:45:00.892-05:00"
                urlVerificacion="https://gedipi.undc.edu.pe/verificar"
                handleUri="http://repositorio.undc.edu.pe/handle/undc/2026/0412"
              />

              <div className="grid grid-cols-2 gap-8 pt-2 text-center text-xs">
                <div className="flex flex-col items-center">
                  <div className="border-t-2 border-slate-700 pt-1.5 w-48">
                    <span className="font-bold block text-slate-900 text-xs">
                      {data.directora_unidad_nombre || 'Dra. Elizabeth Ramos Huamán'}
                    </span>
                    <span className="text-slate-600 block text-[10px]">
                      Directora de la Unidad de Investigación
                    </span>
                    <span className="text-slate-500 block text-[9px]">
                      Universidad Nacional de Cañete — UNDC
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="border-t-2 border-slate-700 pt-1.5 w-48">
                    <span className="font-bold block text-slate-900 text-xs">
                      Dr. Víctor Hugo Candela Cuya
                    </span>
                    <span className="text-slate-600 block text-[10px]">
                      Decano de la Facultad
                    </span>
                    <span className="text-slate-500 block text-[9px]">
                      Facultad de Ingeniería Agraria — UNDC
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'PLAN_TRABAJO_FINFO':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Plan FINFO */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    DIRECCIÓN DE INVESTIGACIÓN — UNIDAD DE INVESTIGACIÓN
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Proceso 2: Gestión de Ferias de Investigación • FINFO 2026
                  </p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">CÓDIGO DE PLAN</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.codigo_plan || 'PLAN-FINFO-2026-UI-FIA'}</span>
                <span className="block text-[9px] text-slate-500">Presupuesto Estimado</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 bg-amber-100 text-amber-900 font-bold text-[10px] rounded-full">
                  S/ {data.presupuesto_estimado_total ? data.presupuesto_estimado_total.toLocaleString() : '48,500.00'}
                </span>
              </div>
            </div>

            {/* Titulo */}
            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              PLAN ANUAL DE TRABAJO: {data.nombre_feria || 'VII FERIA DE INVESTIGACIÓN, INNOVACIÓN Y EMPRENDIMIENTO (FINFO 2026)'}
            </div>

            {/* Cuerpo */}
            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Sede del Evento:</span>
                  <span className="font-bold text-slate-900">{data.sede || 'Campus Universitario San Luis - UNDC Cañete'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Fechas Programadas:</span>
                  <span className="font-bold text-slate-900">{data.fecha_inicio || '20/11/2026'} al {data.fecha_fin || '21/11/2026'}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px] mb-1.5">
                  I. OBJETIVOS ESTRATÉGICOS DE LA FERIA CIENTÍFICA
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                  {data.objetivos && data.objetivos.length > 0 ? (
                    data.objetivos.map((obj: string, i: number) => <li key={i}>{obj}</li>)
                  ) : (
                    <>
                      <li>Difundir los resultados de las tesis y proyectos de investigación formativa de pregrado.</li>
                      <li>Vincular la investigación aplicada con las demandas productivas del valle de Cañete.</li>
                      <li>Premiar los mejores proyectos con fondos y reconocimientos institucionales.</li>
                    </>
                  )}
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px] mb-2">
                  II. DESGLOSE PRESUPUESTAL ESTIMADO (POR COMPONENTES LOGÍSTICOS)
                </h4>
                <table className="w-full text-left border border-slate-300 text-[10px]">
                  <thead className="bg-slate-100 font-bold text-slate-700 border-b">
                    <tr>
                      <th className="p-2">Rubro / Componente Requerido</th>
                      <th className="p-2">Descripción Técnica</th>
                      <th className="p-2 text-right">Monto Estimado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.desglose_presupuesto ? (
                      data.desglose_presupuesto.map((rub: any, idx: number) => (
                        <tr key={idx}>
                          <td className="p-2 font-bold text-slate-900">{rub.rubro}</td>
                          <td className="p-2 text-slate-600">{rub.descripcion}</td>
                          <td className="p-2 text-right font-mono font-bold text-slate-900">S/ {rub.monto.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="p-2 font-bold" colSpan={2}>Presupuesto General Consolidado</td>
                        <td className="p-2 text-right font-mono font-bold">S/ 48,500.00</td>
                      </tr>
                    )}
                    <tr className="bg-blue-50/70 font-bold text-undc-primary border-t-2">
                      <td className="p-2 uppercase" colSpan={2}>TOTAL PRESUPUESTO REQUERIDO:</td>
                      <td className="p-2 text-right font-mono text-xs font-black">
                        S/ {data.presupuesto_estimado_total ? data.presupuesto_estimado_total.toLocaleString() : '48,500.00'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Firmas */}
            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div className="flex flex-col items-center">
                <QrCode className="w-10 h-10 text-slate-800 mb-1" />
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Dra. Elizabeth Ramos Huamán</span>
                  <span className="text-slate-600 block text-[10px]">Directora de la Unidad de Investigación</span>
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full border border-dashed border-slate-400 flex items-center justify-center text-[10px] text-slate-400 mb-1">
                  SELLO
                </div>
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Dr. Manuel Antonio Zegarra Cuya</span>
                  <span className="text-slate-600 block text-[10px]">Coordinador General Comisión FINFO</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'CERTIFICACION_CEPLAN_OPP':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Certificacion OPP */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    OFICINA DE PLANIFICACIÓN Y PRESUPUESTO (OPP)
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Articulación al Plan Operativo Institucional (POI) y Plataforma CEPLAN
                  </p>
                </div>
              </div>
              <div className="border-2 border-emerald-600 p-2 text-center rounded-lg bg-emerald-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-emerald-800 uppercase">CERTIFICACIÓN POI</span>
                <span className="block font-mono font-black text-sm text-emerald-700">{data.numero_certificacion || 'CERT-OPP-2026-001248'}</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[9px] rounded-full">
                  DISPONIBILIDAD FAVORABLE
                </span>
              </div>
            </div>

            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              CERTIFICACIÓN DE DISPONIBILIDAD PRESUPUESTAL — PLATAFORMA CEPLAN
            </div>

            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <p>
                El Jefe de la Oficina de Planificación y Presupuesto de la Universidad Nacional de Cañete, en el marco del Decreto Legislativo N° 1440 del Sistema Nacional de Presupuesto Público y la Directiva de CEPLAN,
              </p>

              <div className="text-center py-1 font-serif text-sm font-bold text-emerald-800 uppercase tracking-widest border-y border-dashed border-slate-300">
                CERTIFICA QUE:
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-300 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-500 block">Actividad Operativa POI:</span>
                    <span className="font-bold text-slate-900">{data.actividad_operativa || 'AOI00014500028 - Organización de Ferias Científicas y Tecnológicas'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Código POI / Meta:</span>
                    <span className="font-mono font-bold text-undc-primary">{data.codigo_poi || 'POI-2026-META-0045-UNDC'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Clasificador de Gasto:</span>
                    <span className="font-mono font-bold text-slate-800">{data.clasificador_gasto || '2.3.2 7.11 99 - Servicios Diversos de Apoyo Logístico'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Fuente de Financiamiento:</span>
                    <span className="font-bold text-slate-800">{data.fuente_financiamiento || 'Recursos Ordinarios (RO) y RDR'}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block">Monto Presupuestal Certificado:</span>
                  <span className="text-base font-black text-emerald-700 font-mono">
                    S/ {data.monto_aprobado ? data.monto_aprobado.toLocaleString() : '48,500.00'} (CUARENTA Y OCHO MIL QUINIENTOS CON 00/100 SOLES)
                  </span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 rounded-lg border border-blue-200 text-slate-700 text-[11px]">
                <strong>Conclusión Técnica de OPP:</strong> {data.observaciones || 'Cuenta con disponibilidad presupuestal plena en el marco del POI 2026 y la programación multianual de inversiones. Se habilita la emisión de la Resolución Decanal de Aprobación.'}
              </div>
            </div>

            <div className="pt-6 text-center text-xs font-sans flex flex-col items-center">
              <QrCode className="w-10 h-10 text-slate-800 mb-1" />
              <div className="border-t border-slate-400 pt-1 w-1/2">
                <span className="font-bold block text-slate-900 text-xs">{data.responsable_opp || 'Econ. Roberto Carlos Benavente'}</span>
                <span className="text-slate-600 block text-[10px]">Jefe de la Oficina de Planificación y Presupuesto (OPP)</span>
                <span className="text-[9px] text-emerald-700 font-mono font-bold">Firma Digital Validada CEPLAN</span>
              </div>
            </div>
          </div>
        );

      case 'RESOLUCION_FINFO':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Resolucion Decanato FINFO */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    FACULTAD DE INGENIERÍA AGRARIA — DECANATO
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    "Año del Bicentenario de la Consolidación de Nuestra Independencia"
                  </p>
                </div>
              </div>
              <div className="border-2 border-purple-800 p-2 text-center rounded-lg bg-purple-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-purple-900 uppercase">RESOLUCIÓN DECANAL</span>
                <span className="block font-mono font-black text-xs text-purple-900">{typeof data === 'string' ? data : (data.numero_resolucion || 'RD-N°-0440-2026-UNDC/D')}</span>
                <span className="block text-[9px] text-purple-700 font-semibold">APROBACIÓN DE FERIA FINFO</span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              RESOLUCIÓN DE DECANATO N° {typeof data === 'string' ? data : (data.numero_resolucion || '0440-2026-UNDC/D')}
            </div>

            <div className="text-right text-xs italic font-sans text-slate-600">
              San Vicente de Cañete, {typeof data === 'object' && data.fecha_emision ? data.fecha_emision : '24 de marzo de 2026'}
            </div>

            <div className="text-xs leading-relaxed space-y-3 text-justify font-sans">
              <p>
                <strong>VISTO:</strong> El Oficio N° 0128-2026-UI emitido por la Dirección de la Unidad de Investigación, elevando a este Despacho el <em>Plan Anual de Trabajo de la "VII Feria de Investigación y Presentación de Proyectos - FINFO 2026"</em>; y la Certificación de Disponibilidad Presupuestal N° CERT-OPP-2026-001248 remitida por la Oficina de Planificación y Presupuesto (OPP); y,
              </p>

              <p>
                <strong>CONSIDERANDO:</strong>
              </p>
              <p className="pl-4 border-l-2 border-slate-300">
                Que, conforme a lo establecido en el Artículo 48° de la <strong>Ley Universitaria N° 30220</strong> y el Estatuto de la Universidad Nacional de Cañete (UNDC), la investigación científica, tecnológica y humanística constituye una función esencial y obligatoria de la universidad;
              </p>
              <p className="pl-4 border-l-2 border-slate-300">
                Que, la Directiva General de Fomento de Ferias Científicas y Tecnológicas de la UNDC establece la obligatoriedad de convocar anualmente a los docentes investigadores, tesistas y semilleristas a presentar sus avances y hallazgos en la Feria FINFO;
              </p>
              <p className="pl-4 border-l-2 border-slate-300">
                Que, la Oficina de Planificación y Presupuesto (OPP), mediante registro en la Plataforma CEPLAN y Certificación Favorable, ha acreditado el respaldo financiero por el importe de <strong>S/ 45,200.00 (Cuarenta y Cinco Mil Doscientos con 00/100 Soles)</strong> con cargo a la Meta POI AOI00014500028 y Clasificador de Gasto 2.3.2 7.11 99;
              </p>
              <p className="pl-4 border-l-2 border-slate-300">
                Estando a lo informado y en uso de las atribuciones conferidas por la Ley Universitaria N° 30220 y el Estatuto de la UNDC;
              </p>

              <div className="font-bold text-center py-1 uppercase text-slate-900 border-y border-slate-300 my-2">
                SE RESUELVE:
              </div>

              <p>
                <strong>ARTÍCULO PRIMERO.- APROBAR</strong> el Plan de Trabajo de la <strong>"VII Feria de Investigación y Presentación de Proyectos (FINFO 2026)"</strong>, presentado por la Unidad de Investigación de la Facultad de Ingeniería Agraria, a desarrollarse en el Campus San Luis.
              </p>

              <p>
                <strong>ARTÍCULO SEGUNDO.- AUTORIZAR</strong> la ejecución presupuestaria para el evento por el monto total de <strong>S/ 45,200.00</strong>, articulado formalmente al Plan Operativo Institucional (POI) y registrado en el aplicativo CEPLAN.
              </p>

              <p>
                <strong>ARTÍCULO TERCERO.- DISPONER</strong> que la Dirección General de Administración (DGA) y la Oficina de Abastecimiento ejecuten las contrataciones de bienes y servicios logísticos requeridos bajo los Términos de Referencia (TDR) que formule el área usuaria, con estricto apego a la Ley de Contrataciones del Estado.
              </p>

              <p>
                <strong>ARTÍCULO CUARTO.- NOTIFICAR</strong> la presente Resolución a la Unidad de Investigación, Decanato, OPP, DGA, Abastecimiento y Tesorería para su conocimiento y fines pertinentes.
              </p>
            </div>

            <div className="pt-4 text-center font-sans">
              <span className="text-xs uppercase font-bold tracking-widest text-slate-800">
                REGÍSTRESE, COMUNÍQUESE Y ARCHÍVESE
              </span>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs font-sans">
              <div className="flex flex-col items-center">
                <QrCode className="w-10 h-10 text-slate-800 mb-1" />
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Dr. Víctor Hugo Candela Cuya</span>
                  <span className="text-slate-600 block text-[10px]">Decano — Facultad de Ingeniería Agraria</span>
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full border border-dashed border-slate-400 flex items-center justify-center text-[10px] text-slate-400 mb-1">
                  SELLO DECANATO
                </div>
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Dr. Carlos Alberto Solís Ramos</span>
                  <span className="text-slate-600 block text-[10px]">Secretario Académico — UNDC</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'TDR_LOGISTICO':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header TDR */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    DIRECCIÓN GENERAL DE ADMINISTRACIÓN — OFICINA DE ABASTECIMIENTO
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Área Usuaria: Unidad de Investigación • Ley de Contrataciones del Estado N° 30225
                  </p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">CÓDIGO TDR</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.codigo_tdr || 'TDR-LOG-FINFO-2026-001'}</span>
                <span className="block text-[9px] text-slate-500">Requerimiento Aprobado</span>
              </div>
            </div>

            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              TÉRMINOS DE REFERENCIA (TDR) / ESPECIFICACIONES TÉCNICAS (EETT)
            </div>

            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] space-y-1">
                <div><strong>Objeto de Contratación:</strong> {data.objeto_contratacion || 'Contratación del Servicio Integral de Soporte Logístico, Equipamiento y Ambientación para la VII Feria FINFO 2026'}</div>
                <div><strong>Meta POI:</strong> {data.meta_poi || 'Meta 0045: Fomento y Divulgación Científica de la Investigación Formativa'}</div>
                <div><strong>Lugar de Prestación:</strong> {data.lugar_entrega || 'Campus Universitario San Luis, San Vicente de Cañete'}</div>
                <div><strong>Plazo de Ejecución:</strong> {data.plazo_ejecucion_dias || 2} días calendario (instalación 24h previas)</div>
              </div>

              <div>
                <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px] mb-2">
                  DETALLE DE ÍTEMS Y CARACTERÍSTICAS TÉCNICAS EXIGIDAS
                </h4>
                <table className="w-full text-left border border-slate-300 text-[10px]">
                  <thead className="bg-slate-100 font-bold text-slate-700 border-b">
                    <tr>
                      <th className="p-2">Ítem</th>
                      <th className="p-2 text-center">Cant.</th>
                      <th className="p-2 text-center">Unidad</th>
                      <th className="p-2">Especificación Técnica Mínima</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.items ? (
                      data.items.map((it: any, idx: number) => (
                        <tr key={idx}>
                          <td className="p-2 font-bold text-slate-900">{it.item}</td>
                          <td className="p-2 text-center font-mono">{it.cantidad}</td>
                          <td className="p-2 text-center text-slate-500">{it.unidad_medida}</td>
                          <td className="p-2 text-slate-600">{it.especificaciones}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="p-2" colSpan={4}>Ver anexo de especificaciones técnicas detalladas.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div className="flex flex-col items-center">
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">{data.responsable_requerimiento || 'Dra. Elizabeth Ramos Huamán'}</span>
                  <span className="text-slate-600 block text-[10px]">Directora de la Unidad de Investigación (Área Usuaria)</span>
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Lic. Javier Miranda Castro</span>
                  <span className="text-slate-600 block text-[10px]">Jefe de la Oficina de Abastecimiento (DGA)</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'ORDEN_SERVICIO_FINFO':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Orden de Servicio */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    DIRECCIÓN GENERAL DE ADMINISTRACIÓN — OFICINA DE ABASTECIMIENTO
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    R.U.C. N° 20541489632 • Registro Nacional de Proveedores (OSCE)
                  </p>
                </div>
              </div>
              <div className="border-2 border-undc-primary p-2 text-center rounded-lg bg-blue-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-undc-primary uppercase">ORDEN DE SERVICIO N°</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.numero_orden || 'OCS-2026-001842'}</span>
                <span className="block text-[9px] text-slate-500">Fecha: {data.fecha_emision || '02/11/2026'}</span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              ORDEN DE SERVICIO OFICIAL DE CONTRATACIÓN LOGÍSTICA
            </div>

            <div className="text-xs leading-relaxed space-y-4 font-sans">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block">Proveedor Adjudicado:</span>
                  <span className="font-bold text-slate-900">{data.proveedor_razon_social || 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">RUC / RNP:</span>
                  <span className="font-mono font-bold text-slate-800">{data.proveedor_ruc || '20608945123'} • {data.proveedor_rnp || 'RNP-VIGENTE-78451'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">TDR de Referencia:</span>
                  <span className="font-mono text-slate-700">{data.referencia_tdr || 'TDR-LOG-FINFO-2026-001'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Certificación Presupuestal OPP:</span>
                  <span className="font-mono text-slate-700">{data.certificacion_presupuestal || 'CERT-OPP-2026-001248'}</span>
                </div>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-emerald-900 block">MONTO TOTAL ADJUDICADO (INCLUYE IGV):</span>
                  <span className="text-[10px] text-emerald-700">Abono sujeto a emisión de Conformidad Técnica de la Unidad</span>
                </div>
                <span className="text-lg font-black text-emerald-800 font-mono">
                  S/ {data.monto_total ? data.monto_total.toLocaleString() : '45,200.00'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-[2px] h-7 mb-1 bg-white px-2 py-0.5 border border-slate-300 rounded">
                  {[2, 4, 1, 3, 2, 1, 4, 3, 2, 1, 3, 4, 2, 1].map((w, i) => (
                    <span key={i} className="bg-slate-900 inline-block h-full" style={{ width: `${w}px` }} />
                  ))}
                </div>
                <span className="font-mono text-[9px] text-slate-500">CÓDIGO DE ADQUISICIÓN SIAF</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">{data.jefe_abastecimiento || 'Lic. Javier Miranda Castro'}</span>
                  <span className="text-slate-600 block text-[10px]">Jefe de Abastecimiento — UNDC</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'CONFORMIDAD_LOGISTICA':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header Conformidad */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    UNIVERSIDAD NACIONAL DE CAÑETE
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    DIRECCIÓN DE INVESTIGACIÓN — UNIDAD DE INVESTIGACIÓN
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Fiscalización y Recepción Conforme de Bienes y Servicios • FINFO 2026
                  </p>
                </div>
              </div>
              <div className="border-2 border-emerald-600 p-2 text-center rounded-lg bg-emerald-50/50 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-emerald-800 uppercase">INFORME TÉCNICO</span>
                <span className="block font-mono font-black text-sm text-emerald-700">{data.numero_informe || 'INF-CONF-015-2026-UI/UNDC'}</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[9px] rounded-full">
                  CONFORMIDAD APROBADA
                </span>
              </div>
            </div>

            <div className="text-center py-2.5 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              INFORME DE CONFORMIDAD TÉCNICA DE PRESTACIÓN LOGÍSTICA
            </div>

            <div className="text-xs leading-relaxed space-y-4 text-justify font-sans">
              <p>
                La Directora de la Unidad de Investigación de la Universidad Nacional de Cañete, en calidad de Área Usuaria responsable de la supervisión de la <strong>VII Feria FINFO 2026</strong>, hace constar que:
              </p>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] space-y-1">
                <div><strong>Orden de Servicio N°:</strong> <span className="font-mono font-bold text-undc-primary">{data.orden_servicio_numero || 'OCS-2026-001842'}</span></div>
                <div><strong>Proveedor Contratado:</strong> {data.proveedor || 'CONSORCIO LOGÍSTICO & EVENTOS CIENTÍFICOS DEL SUR S.A.C.'}</div>
                <div><strong>Monto Liquidado:</strong> S/ {data.monto ? data.monto.toLocaleString() : '45,200.00'}</div>
              </div>

              <div>
                <h4 className="font-bold text-undc-primary border-b pb-1 uppercase tracking-wider text-[11px] mb-1.5">
                  VERIFICACIÓN DE PRESTACIONES EJECUTADAS
                </h4>
                <ul className="space-y-1.5 text-[11px] text-slate-700">
                  {data.detalles_verificados ? (
                    data.detalles_verificados.map((det: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{det}</span>
                      </li>
                    ))
                  ) : (
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Cumplimiento conforme de las especificaciones técnicas estipuladas.</span>
                    </li>
                  )}
                </ul>
              </div>

              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-[11px]">
                <strong>Conclusión:</strong> {data.conclusiones || 'La empresa proveedora cumplió a cabalidad con las especificaciones técnicas. Se otorga la CONFORMIDAD TÉCNICA y se autoriza el trámite de Devengado en el SIAF.'}
              </div>
            </div>

            <div className="pt-6 text-center text-xs font-sans flex flex-col items-center">
              <QrCode className="w-10 h-10 text-slate-800 mb-1" />
              <div className="border-t border-slate-400 pt-1 w-1/2">
                <span className="font-bold block text-slate-900 text-xs">{data.directora_unidad || 'Dra. Elizabeth Ramos Huamán'}</span>
                <span className="text-slate-600 block text-[10px]">Directora de la Unidad de Investigación — UNDC</span>
              </div>
            </div>
          </div>
        );

      case 'EXPEDIENTE_SIAF':
        return (
          <div className="space-y-6 text-slate-800 font-serif">
            {/* Header SIAF */}
            <div className="border-b-2 border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UndcLogo size="lg" />
                <div>
                  <h3 className="font-black text-base text-undc-primary uppercase tracking-wide">
                    SISTEMA INTEGRADO DE ADMINISTRACIÓN FINANCIERA (SIAF-SP)
                  </h3>
                  <p className="text-xs font-bold text-slate-700">
                    PLIEGO 542: UNIVERSIDAD NACIONAL DE CAÑETE • UNIDAD EJECUTORA 001
                  </p>
                  <p className="text-[10px] text-slate-500 font-sans">
                    Ministerio de Economía y Finanzas (MEF) — Módulo Administrativo Financiero
                  </p>
                </div>
              </div>
              <div className="border-2 border-slate-800 p-2 text-center rounded-lg bg-slate-100 min-w-[170px] font-sans">
                <span className="block text-[10px] font-bold text-slate-600 uppercase">EXPEDIENTE SIAF N°</span>
                <span className="block font-mono font-black text-sm text-undc-primary">{data.numero_expediente_siaf || 'SIAF N° 00004589-2026'}</span>
                <span className="inline-block mt-0.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[9px] rounded-full">
                  FASE: {data.fase_actual || 'DEVENGADO'}
                </span>
              </div>
            </div>

            <div className="text-center py-2 bg-slate-100 border border-slate-300 rounded font-bold text-sm uppercase tracking-wider text-slate-900 font-sans">
              FICHA CONSOLIDADA DE LIQUIDACIÓN Y EJECUCIÓN FINANCIERA SIAF
            </div>

            <div className="text-xs space-y-4 font-sans">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-lg border bg-emerald-50 border-emerald-300">
                  <span className="font-bold text-emerald-800 block text-[10px]">1. COMPROMISO</span>
                  <span className="font-mono text-xs font-bold text-slate-900 block mt-1">S/ 45,200.00</span>
                  <span className="text-[9px] text-emerald-700 font-semibold">APROBADO</span>
                </div>
                <div className={`p-2.5 rounded-lg border ${
                  data.fase_actual === 'DEVENGADO' || data.fase_actual === 'GIRADO' || data.fase_actual === 'PAGADO'
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className="font-bold text-emerald-800 block text-[10px]">2. DEVENGADO</span>
                  <span className="font-mono text-xs font-bold text-slate-900 block mt-1">S/ 45,200.00</span>
                  <span className="text-[9px] text-emerald-700 font-semibold">CONFORME</span>
                </div>
                <div className={`p-2.5 rounded-lg border ${
                  data.fase_actual === 'GIRADO' || data.fase_actual === 'PAGADO'
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className="font-bold text-slate-700 block text-[10px]">3. GIRADO</span>
                  <span className="font-mono text-xs font-bold text-slate-900 block mt-1">S/ 45,200.00</span>
                  <span className="text-[9px] text-slate-500 font-semibold">
                    {data.fase_actual === 'GIRADO' || data.fase_actual === 'PAGADO' ? 'TRANSFERIDO' : 'EN PROCESO'}
                  </span>
                </div>
                <div className={`p-2.5 rounded-lg border ${
                  data.fase_actual === 'PAGADO'
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-slate-50 border-slate-200'
                }`}>
                  <span className="font-bold text-slate-700 block text-[10px]">4. PAGADO</span>
                  <span className="font-mono text-xs font-bold text-slate-900 block mt-1">S/ 45,200.00</span>
                  <span className="text-[9px] text-slate-500 font-semibold">
                    {data.fase_actual === 'PAGADO' ? 'ABONO CONFIRMADO' : 'PENDIENTE'}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] space-y-1">
                <div><strong>Unidad Ejecutora:</strong> 001 UNIVERSIDAD NACIONAL DE CAÑETE (PLIEGO 542)</div>
                <div><strong>Documento Sustento Devengado:</strong> Factura Electrónica E001-0004589 + Informe Conformidad N° 015-2026-UI</div>
                <div><strong>Cuenta Bancaria de Abono:</strong> CCI Banco de la Nación N° 018-000-0000458912-45</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs font-sans">
              <div className="flex flex-col items-center">
                <QrCode className="w-10 h-10 text-slate-800 mb-1" />
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">C.P.C. Patricia Mendoza Cuya</span>
                  <span className="text-slate-600 block text-[10px]">Especialista en Tesorería y Ejecución SIAF</span>
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="border-t border-slate-400 pt-1 w-3/4">
                  <span className="font-bold block text-slate-900 text-xs">Mg. Carlos Alberto Yactayo</span>
                  <span className="text-slate-600 block text-[10px]">Director General de Administración (DGA)</span>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 printable-modal-overlay">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border-2 border-undc-accent/80 printable-modal-wrapper">
        {/* Top Control Bar */}
        <div className="bg-undc-primary px-6 py-3.5 text-white flex items-center justify-between border-b-2 border-undc-accent no-print">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-undc-accent" />
            <div>
              <h3 className="text-sm font-bold tracking-wide">
                Visor Oficial de Documentos Institucionales — UNDC
              </h3>
              <p className="text-[10px] text-white/80">Plataforma GEDIPI • Validez Oficial y Trazabilidad STD</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {hasRealPdf && (
              <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode('PDF_ORIGINAL')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    viewMode === 'PDF_ORIGINAL' ? 'bg-white text-undc-primary' : 'text-white/85 hover:text-white'
                  }`}
                >
                  PDF Original
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('FICHA_HTML')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    viewMode === 'FICHA_HTML' ? 'bg-white text-undc-primary' : 'text-white/85 hover:text-white'
                  }`}
                >
                  Ficha GEDIPI
                </button>
              </div>
            )}
            {hasRealPdf && (
              <button
                type="button"
                onClick={() => openRealPdfInNewTab(effectivePdfUrl).catch(err => setPdfError(err?.message || 'Error al abrir PDF.'))}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold transition-colors"
                title="Abrir documento PDF original en nueva pestaña"
              >
                <ExternalLink className="w-3.5 h-3.5 text-undc-accent" />
                <span>Abrir Pestaña</span>
              </button>
            )}
            {(!hasRealPdf || viewMode === 'FICHA_HTML') && (
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-semibold transition-colors"
                title="Imprimir ficha oficial"
              >
                <Printer className="w-3.5 h-3.5 text-undc-accent" />
                <span>Imprimir</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadReal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-undc-accent hover:bg-undc-accentHover text-slate-950 rounded-lg text-xs font-bold transition-colors shadow"
              title={hasRealPdf ? 'Descargar archivo PDF binario original' : 'Guardar vista como PDF'}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{hasRealPdf ? 'Descargar PDF Original' : 'Descargar PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Paper Container (Forzado siempre en modo hoja blanca oficial UNDC incluso en Dark Mode) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100 flex justify-center printable-scroll force-light-surface">
          {hasRealPdf && viewMode === 'PDF_ORIGINAL' ? (
            <div className="bg-white text-slate-900 shadow-xl rounded-lg p-3 sm:p-4 max-w-4xl w-full border border-slate-300 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900">
                <span className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Documento PDF Binario Original ({pdfNombre || data?.archivo_pdf_nombre || 'Archivo Adjunto'})</span>
                </span>
                <span className="font-mono text-[10px] text-emerald-700 truncate max-w-xs">{effectivePdfUrl}</span>
              </div>
              {pdfLoading ? (
                <div className="h-[68vh] flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-undc-primary" />
                  <span>Cargando documento PDF original autenticado...</span>
                </div>
              ) : pdfError ? (
                <div className="h-[50vh] flex flex-col items-center justify-center gap-3 text-center p-6 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs">
                  <AlertTriangle className="w-8 h-8 text-rose-600" />
                  <p className="font-bold">{pdfError}</p>
                  <button
                    type="button"
                    onClick={() => setViewMode('FICHA_HTML')}
                    className="px-4 py-2 bg-undc-primary text-white rounded-lg font-bold"
                  >
                    Ver Ficha de Metadatos
                  </button>
                </div>
              ) : resolvedBlobUrl ? (
                <iframe
                  src={resolvedBlobUrl}
                  title="Visor de Documento PDF Original"
                  className="w-full h-[70vh] rounded border border-slate-300 bg-white"
                />
              ) : null}
            </div>
          ) : (
            <div className="bg-white text-slate-900 shadow-xl rounded-lg p-6 sm:p-12 max-w-3xl w-full border border-slate-300 min-h-[600px] relative printable-document-container">
              {/* Watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] select-none no-print">
                <span className="text-9xl font-black font-serif text-slate-900 rotate-[-30deg]">
                  UNDC
                </span>
              </div>

              {renderDocumentContent()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

