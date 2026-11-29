import React, { useState } from 'react';
import {
  Award,
  CheckCircle,
  Send,
  Eye,
  FileText,
  ShieldCheck,
  QrCode,
  ArrowRight,
  Mail
} from 'lucide-react';
import { ExpedienteTitulacion, ResolucionDecanalData } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ResolucionDecanatoAsesorFormProps {
  expediente: ExpedienteTitulacion;
  onFinalizadoSuccess?: () => void;
}

export const ResolucionDecanatoAsesorForm: React.FC<ResolucionDecanatoAsesorFormProps> = ({
  expediente,
  onFinalizadoSuccess
}) => {
  const [numeroRD, setNumeroRD] = useState(
    expediente.resolucion_asesor_data?.numero_resolucion || 'RD-N°-0384-2026-UNDC/FIA'
  );
  const [resuelve1, setResuelve1] = useState(
    `DESIGNAR al docente ordinario ${expediente.asesor_nombre} como ASESOR PRINCIPAL del proyecto de tesis titulado "${expediente.titulo}" presentado por el bachiller ${expediente.tesista_nombre}.`
  );
  const [resuelve2, setResuelve2] = useState(
    `NOTIFICAR la presente Resolución al interesado, al docente asesor, a la Unidad de Investigación y dependencias académicas para los fines de ley.`
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const permisoEmitirRD = dbService.checkPermisoAccion('E1_EMITIR_RD_ASESOR', expediente);
  const permisoDerivarRD = dbService.checkPermisoAccion('E1_DERIVAR_RD_UI', expediente);
  const permisoRecepcionarRD = dbService.checkPermisoAccion('E1_RECEPCIONAR_RD_UI', expediente);
  const permisoNotificarEtapa2 = dbService.checkPermisoAccion('E1_NOTIFICAR_PASE_ETAPA2', expediente);

  const esEmitida =
    expediente.subactividad_etapa1 === 'RESOLUCION_EMITIDA' ||
    expediente.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
    expediente.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
    expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2' ||
    Boolean(expediente.resolucion_asesor_nro);

  const esDerivadaUI = Boolean(
    expediente.resolucion_asesor_data?.derivado_a_ui_por ||
    expediente.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
    expediente.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
    expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2'
  );

  const esRecepcionadaUI = Boolean(
    expediente.resolucion_asesor_data?.recepcionada_ui ||
    expediente.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
    expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2' ||
    expediente.etapa_actual >= 2
  );

  const esNotificada = expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2' || expediente.etapa_actual >= 2;

  const handleEmitirRD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoEmitirRD.permitido) {
      alert(permisoEmitirRD.motivo);
      return;
    }

    setIsProcessing(true);
    try {
      let pdfUrl = expediente.resolucion_asesor_data?.archivo_pdf_url || '';
      let pdfNombre = expediente.resolucion_asesor_data?.archivo_pdf_nombre || '';
      let pdfHash = expediente.resolucion_asesor_data?.hash_pdf_sha256 || '';

      if (pdfFile) {
        const up = await dbService.subirArchivoRealServidor({
          file: pdfFile,
          filename: pdfFile.name,
          expedienteId: expediente.id,
          categoria: 'RESOLUCION_DECANAL_PASO_D1',
          skipExpedienteUpdate: true
        });
        if (!up.ok || !up.url) {
          alert(up.error || 'No se pudo cargar el PDF de la Resolución Decanal.');
          return;
        }
        pdfUrl = up.url;
        pdfNombre = up.originalName || pdfFile.name;
        pdfHash = up.hashSha256 || '';
      } else {
        const gen = await dbService.generarPdfResolucionBackend({
          stepId: 'paso-d1',
          expedienteId: expediente.id,
          codigoResolucion: numeroRD,
          numero_resolucion: numeroRD,
          codigoStd: expediente.codigo_std,
          tituloResolucion: 'DESIGNAR AL DOCENTE ASESOR DE TESIS',
          tesistaNombre: expediente.tesista_nombre,
          tesistaTitulo: expediente.titulo,
          docentesAsignados: expediente.asesor_nombre,
          se_resuelve: [resuelve1, resuelve2]
        });
        if (!gen.ok || !gen.url) {
          alert(gen.error || 'No se pudo generar el PDF oficial de la Resolución Decanal.');
          return;
        }
        pdfUrl = gen.url;
        pdfNombre = gen.filename;
        pdfHash = gen.hashSha256 || '';
      }

      const rdData: ResolucionDecanalData = {
        numero_resolucion: numeroRD,
        tipo: 'DESIGNACION_ASESOR',
        fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
        visto: `El Expediente STD-${expediente.codigo_std} y el Informe Técnico emitido por la Unidad de Investigación.`,
        considerando: [
          'Que, la Ley Universitaria N° 30220 establece la investigación como función obligatoria;',
          'Que, la Unidad de Investigación emitió informe técnico favorable PROCEDENTE.'
        ],
        se_resuelve: [resuelve1, resuelve2],
        firma_decano: 'Dr. Fernando Morales Bustamante — Decano',
        firma_secretario_academico: 'Secretaría Académica FIA',
        qr_autenticacion: `QR-UNDC-${numeroRD}`,
        archivo_pdf_url: pdfUrl,
        archivo_pdf_nombre: pdfNombre,
        hash_pdf_sha256: pdfHash
      };

      dbService.emitirResolucionAsesor(expediente.id, rdData);
      dbService.guardarResolucionFirmadaDecanato({
        id: `${expediente.id}__paso-d1`,
        stepId: 'paso-d1',
        expedienteId: expediente.id,
        codigoResolucion: numeroRD,
        tipo: 'RESOLUCION_ASESOR',
        tipoResolucion: 'DESIGNACION_ASESOR',
        titulo: 'Designar al Docente Asesor de Tesis',
        subtitulo: 'Oficialización de Asesor Principal',
        descripcion: `Resolución Decanal ${numeroRD} firmada con PDF binario oficial.`,
        proceso: 'TITULACION',
        fechaEmision: rdData.fecha_emision,
        fechaHoraFirma: new Date().toLocaleString('es-PE'),
        firmadoPor: 'Dr. Fernando Morales Bustamante',
        cargo: 'Decano de la Facultad de Ingeniería',
        hashDigital: pdfHash ? `SHA256:${pdfHash.slice(0, 16).toUpperCase()}` : 'SHA256:UNDC',
        qrAutenticacion: rdData.qr_autenticacion,
        tesistaNombre: expediente.tesista_nombre,
        docentesAsignados: expediente.asesor_nombre,
        fundamentoTecnico: 'Informe Técnico favorable PROCEDENTE de Unidad de Investigación.',
        codigoStd: expediente.codigo_std,
        archivoPdfUrl: pdfUrl,
        archivoPdfNombre: pdfNombre,
        hashPdfSha256: pdfHash
      });
      setPdfFile(null);
      setFeedback(`Resolución Decanal ${numeroRD} firmada con PDF original. Ahora Decanato debe derivarla a la Unidad de Investigación.`);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDerivarRDUnidad = () => {
    if (!permisoDerivarRD.permitido) {
      alert(permisoDerivarRD.motivo);
      return;
    }
    try {
      dbService.derivarResolucionAsesorAUnidad(expediente.id);
      setFeedback(`RD ${numeroRD} derivada formalmente de Decanato hacia la Unidad de Investigación.`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleRecepcionarRDUnidad = () => {
    if (!permisoRecepcionarRD.permitido) {
      alert(permisoRecepcionarRD.motivo);
      return;
    }
    try {
      dbService.recepcionarResolucionAsesorUnidad(expediente.id);
      setFeedback(`Recepción formal registrada en la Unidad de Investigación para ${numeroRD}.`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleNotificarMulticanal = () => {
    if (!permisoNotificarEtapa2.permitido) {
      alert(permisoNotificarEtapa2.motivo);
      return;
    }
    try {
      dbService.notificarResolucionYPasarEtapa2(expediente.id);
      setFeedback(`¡Resolución enviada con PDF original al Tesista y al Asesor! El expediente avanzó a la Etapa 2.`);
      if (onFinalizadoSuccess) onFinalizadoSuccess();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const previewData = {
    ...expediente,
    numero_resolucion: numeroRD,
    fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
            Actividades 1.7 & 1.8: Emisión y Notificación de Resolución Decanal
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1">
            Despacho Decanal — Oficialización de Asesoría de Tesis
          </h3>
          <p className="text-xs text-slate-500">
            Firma digital de la Resolución de Decanato y notificación multicanal (STD + Correo) para pase a Etapa 2
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Resumen del Visto */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
        <span className="text-[10px] font-bold text-slate-400 uppercase">Documento Sustentatorio:</span>
        <p className="font-bold text-slate-900">
          Informe Técnico Favorable N° {expediente.informe_tecnico_data?.numero_informe || 'INF-TÉC-082-2026-UI-FIA'}
        </p>
        <p className="text-slate-600 text-[11px]">
          Emitido por la Directora de la Unidad de Investigación recomendando la designación del docente <strong>{expediente.asesor_nombre}</strong>.
        </p>
      </div>

      <form onSubmit={handleEmitirRD} className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">
            Número Correlativo de Resolución de Decanato (RD):
          </label>
          <input
            type="text"
            required
            value={numeroRD}
            onChange={e => setNumeroRD(e.target.value)}
            disabled={esEmitida}
            className="w-full p-2.5 border border-slate-300 rounded-lg font-mono font-bold text-undc-primary"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            Artículo Primero (SE RESUELVE):
          </label>
          <textarea
            rows={2}
            required
            value={resuelve1}
            onChange={e => setResuelve1(e.target.value)}
            disabled={esEmitida}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-800 font-serif"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            Artículo Segundo (NOTIFICACIÓN Y CUMPLIMIENTO):
          </label>
          <textarea
            rows={2}
            required
            value={resuelve2}
            onChange={e => setResuelve2(e.target.value)}
            disabled={esEmitida}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-800 font-serif"
          />
        </div>

        {!esEmitida && (
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              PDF Firmado de la RD (Opcional — si se omite, el servidor genera el PDF binario oficial):
            </label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={e => setPdfFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-undc-primary file:text-white cursor-pointer"
            />
          </div>
        )}

        {!esEmitida && !permisoEmitirRD.permitido && (
          <CandadoAccionAlert permiso={permisoEmitirRD} />
        )}
        {esEmitida && !esDerivadaUI && !permisoDerivarRD.permitido && (
          <CandadoAccionAlert permiso={permisoDerivarRD} />
        )}
        {esDerivadaUI && !esRecepcionadaUI && !permisoRecepcionarRD.permitido && (
          <CandadoAccionAlert permiso={permisoRecepcionarRD} />
        )}
        {esRecepcionadaUI && !esNotificada && !permisoNotificarEtapa2.permitido && (
          <CandadoAccionAlert permiso={permisoNotificarEtapa2} />
        )}

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t">
          <button
            type="button"
            onClick={() => setDocModalOpen(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-undc-primary" />
            <span>
              {expediente.resolucion_asesor_data?.archivo_pdf_url
                ? 'Ver / Descargar PDF Original RD'
                : 'Previsualizar Borrador RD'}
            </span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            {!esEmitida ? (
              <button
                type="submit"
                disabled={!permisoEmitirRD.permitido || isProcessing}
                className="px-5 py-2.5 bg-undc-primary hover:bg-undc-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-colors"
              >
                <Award className="w-4 h-4 text-undc-accent" />
                <span>{isProcessing ? 'Generando/Subiendo PDF...' : 'Firmar Digitalmente y Emitir RD'}</span>
              </button>
            ) : !esDerivadaUI ? (
              <button
                type="button"
                disabled={!permisoDerivarRD.permitido}
                onClick={handleDerivarRDUnidad}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Derivar RD a Unidad de Investigación</span>
              </button>
            ) : !esRecepcionadaUI ? (
              <button
                type="button"
                disabled={!permisoRecepcionarRD.permitido}
                onClick={handleRecepcionarRDUnidad}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Registrar Recepción de RD (Unidad)</span>
              </button>
            ) : !esNotificada ? (
              <button
                type="button"
                disabled={!permisoNotificarEtapa2.permitido}
                onClick={handleNotificarMulticanal}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg transition-colors ring-2 ring-emerald-300"
              >
                <Mail className="w-4 h-4" />
                <span>Enviar RD al Tesista/Asesor y Pasar a Etapa 2</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2 text-emerald-700 font-bold bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-300">
                <CheckCircle className="w-4 h-4" />
                <span>RD Notificada • Expediente en Etapa 2</span>
              </div>
            )}
          </div>
        </div>
      </form>

      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        tipo="RESOLUCION_ASESOR"
        data={previewData}
        pdfUrl={expediente.resolucion_asesor_data?.archivo_pdf_url}
        pdfNombre={expediente.resolucion_asesor_data?.archivo_pdf_nombre || `${numeroRD}.pdf`}
      />
    </div>
  );
};

