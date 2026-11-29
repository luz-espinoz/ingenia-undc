import React, { useState } from 'react';
import {
  X,
  FileText,
  Printer,
  Download,
  Award,
  CheckCircle,
  Building2,
  Calendar,
  Search,
  ExternalLink,
  ShieldCheck,
  FolderOpen,
  CheckCircle2
} from 'lucide-react';
import { DocumentViewerModal, TipoDocumentoOficial } from './DocumentViewerModal';
import { ExpedienteTitulacion, FeriaFinfoLogistica } from '../../types';
import { dbService } from '../../services/db';

interface CentroDocumentosModalProps {
  isOpen: boolean;
  onClose: () => void;
  expedienteActual?: ExpedienteTitulacion;
}

interface DocumentoCatalogo {
  id: number;
  tipo: TipoDocumentoOficial;
  titulo: string;
  subtitulo: string;
  proceso: 'TITULACION' | 'FINFO';
  emisor: string;
  codigoMuestra: string;
  descripcion: string;
}

const DOCUMENTOS_OFICIALES_CATALOGO: DocumentoCatalogo[] = [
  // PROCESO 1: TITULACIÓN (1 al 12)
  {
    id: 1,
    tipo: 'FORMATO_A1',
    titulo: 'Formato A1: Solicitud de Asesor y Coasesor',
    subtitulo: 'Anexo de Ficha Técnica y Proyecto Preliminar',
    proceso: 'TITULACION',
    emisor: 'Tesista / Unidad de Investigación',
    codigoMuestra: 'FORMATO-A1-2026-00412',
    descripcion: 'Solicitud formal del egresado para designación de asesor con propuesta de título, objetivos y plan metodológico.'
  },
  {
    id: 2,
    tipo: 'INFORME_TECNICO',
    titulo: 'Informe Técnico de Designación de Asesor',
    subtitulo: 'Evaluación Técnica de Carga Académica y Línea',
    proceso: 'TITULACION',
    emisor: 'Unidad de Investigación',
    codigoMuestra: 'INF-TEC-045-2026-UI-FII',
    descripcion: 'Dictamen técnico favorable de la Unidad de Investigación verificando disponibilidad de plazas y pertinencia temática.'
  },
  {
    id: 3,
    tipo: 'RESOLUCION_ASESOR',
    titulo: 'Resolución de Decanato de Designación de Asesor',
    subtitulo: 'Acto Resolutivo Decanal Oficial',
    proceso: 'TITULACION',
    emisor: 'Decanato de Facultad',
    codigoMuestra: 'RD-N°-0188-2026-D-FII-UNDC',
    descripcion: 'Resolución oficial que designa formalmente al docente asesor y coasesor para la dirección de la tesis.'
  },
  {
    id: 4,
    tipo: 'FUT',
    titulo: 'FUT: Formato Único de Trámite para Jurado',
    subtitulo: 'Solicitud de Conformación de Jurado Evaluador',
    proceso: 'TITULACION',
    emisor: 'Tesista (Mesa de Partes)',
    codigoMuestra: 'FUT-STD-2026-00445',
    descripcion: 'Formulario oficial de trámite documentario solicitando el nombramiento de la mesa de jurados evaluadores.'
  },
  {
    id: 5,
    tipo: 'RESOLUCION_JURADOS',
    titulo: 'Resolución de Decanato de Jurado Evaluador',
    subtitulo: 'Oficialización de Presidente, Secretario y Vocal',
    proceso: 'TITULACION',
    emisor: 'Decanato de Facultad',
    codigoMuestra: 'RD-N°-0215-2026-D-FII-UNDC',
    descripcion: 'Resolución decanal que formaliza la designación de los tres miembros del jurado evaluador para el proyecto.'
  },
  {
    id: 6,
    tipo: 'FORMATO_DICTAMEN',
    titulo: 'Formato de Dictamen de Proyecto de Tesis',
    subtitulo: 'Ficha de Calificación Colegiada (Aprobado/Desaprobado)',
    proceso: 'TITULACION',
    emisor: 'Jurado Evaluador',
    codigoMuestra: 'DICT-JUR-089-2026-UNDC',
    descripcion: 'Formato colegiado de evaluación metodológica y dictamen pericial del proyecto emitido por los jurados.'
  },
  {
    id: 7,
    tipo: 'RESOLUCION_APROBACION_PROYECTO',
    titulo: 'Resolución de Decanato de Aprobación de Proyecto',
    subtitulo: 'Autorización Oficial de Ejecución de Tesis',
    proceso: 'TITULACION',
    emisor: 'Decanato de Facultad',
    codigoMuestra: 'RD-N°-0242-2026-D-FII-UNDC',
    descripcion: 'Resolución que aprueba formalmente el proyecto de investigación y ordena el inicio del plazo de ejecución.'
  },
  {
    id: 8,
    tipo: 'RESOLUCION_SUSTENTACION',
    titulo: 'Resolución de Aprobación de Informe y Sustentación',
    subtitulo: 'Fijación de Fecha, Hora y Sala de Defensa',
    proceso: 'TITULACION',
    emisor: 'Decanato de Facultad',
    codigoMuestra: 'RD-N°-0310-2026-D-FII-UNDC',
    descripcion: 'Acto resolutivo que aprueba el informe final de tesis y autoriza la sustentación pública del graduando.'
  },
  {
    id: 9,
    tipo: 'ACTA_SUSTENTACION',
    titulo: 'Acta Oficial de Sustentación Pública',
    subtitulo: 'Calificación Numérica Vigesimal y Veredicto',
    proceso: 'TITULACION',
    emisor: 'Mesa de Jurados / Unidad de Investigación',
    codigoMuestra: 'ACTA-SUST-N°-078-2026-UNDC',
    descripcion: 'Acta protocolar de defensa pública con nota final vigesimal (0-20) y mención honorífica colegiada.'
  },
  {
    id: 10,
    tipo: 'HOJA_CONFORMIDAD',
    titulo: 'Hoja de Conformidad de Levantamiento de Observaciones',
    subtitulo: 'Segunda Hoja Oficial del Informe Final Firmada',
    proceso: 'TITULACION',
    emisor: 'Jurado Evaluador (3 Miembros)',
    codigoMuestra: 'CONF-POST-DEF-078-2026',
    descripcion: 'Certificación solemne suscrita por los tres jurados ratificando el levantamiento total de observaciones.'
  },
  {
    id: 11,
    tipo: 'CONSTANCIA_REPOSITORIO',
    titulo: 'Constancia de Repositorio Institucional (ALICIA/RENATI)',
    subtitulo: 'Metadatos SUNEDU, Código Handle y DOI Oficial',
    proceso: 'TITULACION',
    emisor: 'Biblioteca Central UNDC',
    codigoMuestra: 'CONST-REPO-2026-00412-BC',
    descripcion: 'Constancia institucional emitida tras el depósito digital, asignación de identificador Handle y validación en ALICIA.'
  },
  {
    id: 12,
    tipo: 'CONSTANCIA_ENTREGA_FINAL',
    titulo: 'Constancia de Entrega de Informe Final y Cierre',
    subtitulo: 'Constancia Definitiva de Expediente Completo',
    proceso: 'TITULACION',
    emisor: 'Unidad de Investigación',
    codigoMuestra: 'CONST-ENTR-092-2026-UI-UNDC',
    descripcion: 'Documento de cierre del trámite de titulación certificando la culminación del 100% de los requisitos reglamentarios.'
  },

  // PROCESO 2: FERIAS FINFO Y LOGÍSTICA (13 al 18)
  {
    id: 13,
    tipo: 'PLAN_TRABAJO_FINFO',
    titulo: 'Plan de Trabajo Anual de la Feria FINFO',
    subtitulo: 'Plan Académico, Cronograma y Presupuesto General',
    proceso: 'FINFO',
    emisor: 'Unidad de Investigación',
    codigoMuestra: 'PLAN-FINFO-2026-UI-UNDC',
    descripcion: 'Documento técnico integral que establece las bases, stands, cronograma y presupuesto de la Feria de Investigación.'
  },
  {
    id: 14,
    tipo: 'RESOLUCION_FINFO',
    titulo: 'Resolución de Decanato de Aprobación del Plan FINFO',
    subtitulo: 'Aprobación del Evento y Marco Presupuestal',
    proceso: 'FINFO',
    emisor: 'Decanato de Facultad',
    codigoMuestra: 'RD-N°-0355-2026-D-FII-UNDC',
    descripcion: 'Resolución decanal que aprueba el Plan de la Feria Científica FINFO y autoriza su ejecución presupuestaria.'
  },
  {
    id: 15,
    tipo: 'TDR_LOGISTICO',
    titulo: 'Cuadro de Necesidades / POI con TDR y Especificaciones',
    subtitulo: 'Términos de Referencia de Stands y Logística',
    proceso: 'FINFO',
    emisor: 'Unidad de Investigación',
    codigoMuestra: 'TDR-LOG-014-2026-FINFO',
    descripcion: 'Especificaciones técnicas detalladas y términos de referencia para la contratación de bienes y servicios del evento.'
  },
  {
    id: 16,
    tipo: 'ORDEN_SERVICIO_FINFO',
    titulo: 'Orden de Compra / Servicio (OCS) de Logística',
    subtitulo: 'Contratación Formal y Registro Abastecimiento',
    proceso: 'FINFO',
    emisor: 'Oficina de Abastecimiento',
    codigoMuestra: 'OCS-N°-2026-00892',
    descripcion: 'Orden oficial de servicio emitida al proveedor adjudicado tras el estudio de mercado y cotizaciones.'
  },
  {
    id: 17,
    tipo: 'CONFORMIDAD_LOGISTICA',
    titulo: 'Informe de Conformidad de Recepción de Bienes y Stands',
    subtitulo: 'Acta de Conformidad Técnica para Trámite de Pago',
    proceso: 'FINFO',
    emisor: 'Unidad de Investigación',
    codigoMuestra: 'CONF-REC-00892-2026-UI',
    descripcion: 'Informe de la Unidad de Investigación que acredita la recepción a entera satisfacción de los stands y servicios.'
  },
  {
    id: 18,
    tipo: 'EXPEDIENTE_SIAF',
    titulo: 'Comprobante de Pago y Registro SIAF-SP',
    subtitulo: 'Fases Compromiso, Devengado, Girado CUT y Pago',
    proceso: 'FINFO',
    emisor: 'Contabilidad y Tesorería',
    codigoMuestra: 'SIAF-EXP-2026-004521',
    descripcion: 'Expediente de liquidación financiera oficial con Comprobante de Pago CUT Banco de la Nación y fases SIAF completadas.'
  }
];

export const CentroDocumentosModal: React.FC<CentroDocumentosModalProps> = ({
  isOpen,
  onClose,
  expedienteActual
}) => {
  const [filtroProceso, setFiltroProceso] = useState<'TODOS' | 'TITULACION' | 'FINFO'>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [documentoSeleccionado, setDocumentoSeleccionado] = useState<DocumentoCatalogo | null>(null);

  if (!isOpen) return null;

  const expedientes = dbService.getExpedientes();
  const exp = expedienteActual || expedientes[0];
  const ferias = dbService.getFerias();
  const feria = ferias[0];

  // Documentos resolutivos firmados dinámicamente por Decanato
  const resolucionesFirmadas = dbService.getResolucionesFirmadasDecanato();
  const resolucionesLista = Object.values(resolucionesFirmadas);

  const documentosEmitidosFirmados: DocumentoCatalogo[] = resolucionesLista.map((rf, idx) => ({
    id: 18 + idx + 1,
    tipo: rf.tipo,
    titulo: `${rf.titulo} (${rf.codigoResolucion})`,
    subtitulo: `FIRMADO Y EMITIDO • ${rf.fechaHoraFirma}`,
    proceso: rf.proceso,
    emisor: 'Decanato de Facultad (Dr. Fernando Morales)',
    codigoMuestra: rf.codigoResolucion,
    descripcion: `Documento resolutivo oficial firmado digitalmente por el Decano de la Facultad de Ingeniería el ${rf.fechaHoraFirma}. Registrado con validez legal plena en STD (Hash: ${rf.hashDigital}).`
  }));

  const catalogoCompleto = [...DOCUMENTOS_OFICIALES_CATALOGO, ...documentosEmitidosFirmados];

  const handleVerDocumento = (doc: DocumentoCatalogo) => {
    setDocumentoSeleccionado(doc);
  };

  const getDocumentoData = (doc: DocumentoCatalogo) => {
    const resFirmada = resolucionesLista.find(rf => rf.codigoResolucion === doc.codigoMuestra);
    if (resFirmada) {
      if (resFirmada.proceso === 'FINFO') {
        return {
          ...feria,
          numero_resolucion: resFirmada.codigoResolucion,
          fecha_emision: resFirmada.fechaEmision,
          firma_decano: resFirmada.firmadoPor
        };
      }
      return {
        ...exp,
        numero_resolucion: resFirmada.codigoResolucion,
        fecha_emision: resFirmada.fechaEmision,
        asesor_nombre: resFirmada.docentesAsignados || exp.asesor_nombre,
        firma_decano: resFirmada.firmadoPor,
        archivo_pdf_url: resFirmada.archivoPdfUrl
      };
    }

    if (doc.proceso === 'FINFO') {
      return feria;
    }
    return exp;
  };

  const getDocumentoPdfUrl = (doc: DocumentoCatalogo): string | null => {
    const resFirmada = resolucionesLista.find(rf => rf.codigoResolucion === doc.codigoMuestra);
    if (resFirmada?.archivoPdfUrl) return resFirmada.archivoPdfUrl;
    if (!exp) return null;
    if (doc.tipo === 'RESOLUCION_ASESOR') return exp.resolucion_asesor_data?.archivo_pdf_url || null;
    if (doc.tipo === 'FUT') return exp.solicitud_jurado_fut_data?.archivo_pdf_url || null;
    if (doc.tipo === 'RESOLUCION_JURADOS') return exp.resolucion_jurados_data?.archivo_pdf_url || null;
    if (doc.tipo === 'RESOLUCION_APROBACION_PROYECTO') {
      return exp.resolucion_aprobacion_proyecto_data?.archivo_pdf_url || null;
    }
    if (doc.tipo === 'RESOLUCION_SUSTENTACION') return exp.resolucion_sustentacion_data?.archivo_pdf_url || null;
    return null;
  };

  const documentosFiltrados = catalogoCompleto.filter(doc => {
    const matchProceso = filtroProceso === 'TODOS' || doc.proceso === filtroProceso;
    const matchBusqueda =
      doc.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      doc.subtitulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      doc.emisor.toLowerCase().includes(busqueda.toLowerCase()) ||
      doc.codigoMuestra.toLowerCase().includes(busqueda.toLowerCase());
    return matchProceso && matchBusqueda;
  });

  const totalTodos = catalogoCompleto.length;
  const totalTitulacion = catalogoCompleto.filter(d => d.proceso === 'TITULACION').length;
  const totalFinfo = catalogoCompleto.filter(d => d.proceso === 'FINFO').length;

  return (
    <>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden border-2 border-undc-accent">
          {/* Header */}
          <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] px-6 py-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-undc-accent/20 border-2 border-undc-accent flex items-center justify-center text-undc-accent shadow">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black tracking-wide text-white uppercase font-serif">
                    Centro Generador de Documentos Oficiales
                  </h3>
                  <span className="px-2 py-0.5 text-[10px] font-black bg-undc-accent text-slate-950 rounded-full">
                    {totalTodos} Recursos Oficiales {resolucionesLista.length > 0 && `(${resolucionesLista.length} Emitidos con Firma)`}
                  </span>
                </div>
                <p className="text-xs text-blue-200">
                  Universidad Nacional de Cañete • Formatos Membretados con Firma Digital, QR y Trazabilidad STD
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subheader: Expediente activo de muestra & Buscador */}
          <div className="bg-slate-100 p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Expediente Activo:</span>
              <span className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-undc-primary flex items-center gap-1.5 shadow-sm">
                <FolderOpen className="w-3.5 h-3.5 text-undc-accent" />
                {exp?.codigo_std || 'STD-2026-00412'} • {exp?.tesista_nombre || 'Tesista Principal'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar documento por código o nombre..."
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-undc-primary"
                />
              </div>

              {/* Botones de Filtro de Proceso */}
              <div className="flex items-center bg-white border border-slate-300 rounded-lg p-0.5">
                <button
                  onClick={() => setFiltroProceso('TODOS')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                    filtroProceso === 'TODOS'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({totalTodos})
                </button>
                <button
                  onClick={() => setFiltroProceso('TITULACION')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                    filtroProceso === 'TITULACION'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Titulación ({totalTitulacion})
                </button>
                <button
                  onClick={() => setFiltroProceso('FINFO')}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                    filtroProceso === 'FINFO'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  FINFO ({totalFinfo})
                </button>
              </div>
            </div>
          </div>

          {/* Grid de los 18 Documentos */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documentosFiltrados.map(doc => (
                <div
                  key={doc.id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-undc-primary hover:shadow-lg transition-all p-4 flex flex-col justify-between group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-50 text-undc-primary border border-blue-200">
                          Documento #{doc.id}
                        </span>
                        {doc.id > 18 && (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 shadow-2xs">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            FIRMADO Y EMITIDO
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${
                          doc.proceso === 'TITULACION'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                        }`}
                      >
                        {doc.proceso === 'TITULACION' ? 'Proceso 1 • Titulación' : 'Proceso 2 • FINFO'}
                      </span>
                    </div>

                    <h4 className="text-xs font-black text-slate-900 group-hover:text-undc-primary leading-tight transition-colors">
                      {doc.titulo}
                    </h4>

                    <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                      {doc.descripcion}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-600">
                      <div>
                        <span className="block text-[9px] text-slate-400 font-semibold">EMISOR:</span>
                        <span className="font-bold text-slate-800">{doc.emisor}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[9px] text-slate-400 font-semibold">CÓDIGO:</span>
                        <span className="font-mono font-bold text-undc-primary">{doc.codigoMuestra}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      onClick={() => handleVerDocumento(doc)}
                      className={`w-full py-2 px-3 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all group-hover:scale-[1.02] ${
                        doc.id > 18 ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-undc-primary hover:bg-undc-primaryDark'
                      }`}
                    >
                      <FileText className={`w-3.5 h-3.5 ${doc.id > 18 ? 'text-emerald-200' : 'text-undc-accent'}`} />
                      <span>{doc.id > 18 ? 'Ver / Descargar PDF Firmado' : 'Generar / Ver Documento'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="bg-white px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Documentos dotados de valor legal institucional conforme a la Directiva de Grados y Títulos UNDC.
            </span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors"
            >
              Cerrar Catálogo
            </button>
          </div>
        </div>
      </div>

      {/* Visor Oficial del Documento Seleccionado */}
      {documentoSeleccionado && (
        <DocumentViewerModal
          isOpen={!!documentoSeleccionado}
          onClose={() => setDocumentoSeleccionado(null)}
          tipo={documentoSeleccionado.tipo}
          data={getDocumentoData(documentoSeleccionado)}
          pdfUrl={getDocumentoPdfUrl(documentoSeleccionado)}
          pdfNombre={`${documentoSeleccionado.codigoMuestra}.pdf`}
        />
      )}
    </>
  );
};

