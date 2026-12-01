import React, { useState } from 'react';
import {
  FileText,
  UploadCloud,
  CheckCircle,
  AlertTriangle,
  Clock,
  Lock,
  ShieldCheck,
  Send,
  Eye,
  FileCheck,
  Calendar,
  AlertCircle,
  Download
} from 'lucide-react';
import { InformeParcial, ExpedienteTitulacion, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab } from '../../utils/pdfViewer';

interface TarjetaInformeParcialProps {
  informe: InformeParcial;
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  estaBloqueado: boolean;
  motivoBloqueo?: string;
  onRefresh: () => void;
}

export const TarjetaInformeParcial: React.FC<TarjetaInformeParcialProps> = ({
  informe,
  expediente,
  currentUser,
  estaBloqueado,
  motivoBloqueo,
  onRefresh
}) => {
  const [nombreArchivo, setNombreArchivo] = useState(
    informe.nombre_archivo || (informe.archivo_url ? informe.archivo_url.split('/').pop() || '' : '')
  );
  const [archivoFile, setArchivoFile] = useState<File | null>(null);
  const [avancePorcentaje, setAvancePorcentaje] = useState<number>(
    informe.avance_porcentaje || (informe.numero_informe === 1 ? 35 : informe.numero_informe === 2 ? 70 : 100)
  );
  const [descripcionActividades, setDescripcionActividades] = useState<string>(
    informe.descripcion_actividades || ''
  );
  const [comentariosAsesor, setComentariosAsesor] = useState<string>(
    informe.comentarios_asesor || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeLocal, setMensajeLocal] = useState('');

  const esAsesor = currentUser.rol === 'Asesor / Coasesor';
  const esTesista = currentUser.rol === 'Tesista';

  const estadoConformidad = informe.conformidad_asesor;
  const estaAprobado = estadoConformidad === 'APROBADO';
  const estaObservado = estadoConformidad === 'OBSERVADO';
  const estaEnRevision =
    informe.estado_envio === 'ENVIADO_REVISION' && estadoConformidad === 'PENDIENTE';
  const estaSinEnviar = !informe.archivo_url || informe.estado_envio === 'BORRADOR';

  // Subir/enviar avance por el Tesista
  const handleEnviarAvanceTesista = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivoFile) {
      alert('Debe seleccionar un archivo PDF real (.pdf) desde su equipo con el informe de avance.');
      return;
    }

    setIsSubmitting(true);
    try {
      const up = await dbService.subirArchivoRealServidor({
        file: archivoFile,
        filename: archivoFile.name,
        expedienteId: expediente.id,
        categoria: `INFORME_PARCIAL_${informe.numero_informe}`,
        skipExpedienteUpdate: true
      });
      if (!up.ok || !up.url) {
        alert(up.error || 'No se pudo cargar el archivo PDF en el servidor.');
        return;
      }

      dbService.registrarInformeParcialTesista(expediente.id, informe.numero_informe, {
        archivoNombre: up.originalName || archivoFile.name,
        archivoUrl: up.url,
        avancePorcentaje: avancePorcentaje,
        descripcionActividades:
          descripcionActividades ||
          `Avance correspondiente a la fase experimental de ${informe.plazo_dias} días (Mes ${
            informe.numero_informe * 3
          }).`
      });
      setArchivoFile(null);
      setMensajeLocal('¡Informe de avance enviado a revisión del docente asesor con éxito!');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error al registrar el informe.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Evaluar informe por el Asesor
  const handleEvaluarAsesor = (conformidad: 'APROBADO' | 'OBSERVADO') => {
    setIsSubmitting(true);
    setTimeout(() => {
      try {
        dbService.evaluarInformeParcialAsesor(
          expediente.id,
          informe.numero_informe,
          conformidad,
          comentariosAsesor ||
            (conformidad === 'APROBADO'
              ? 'Conformidad técnica otorgada. El avance cumple satisfactoriamente con el cronograma y objetivos experimentales.'
              : 'Se requiere subsanar las observaciones técnicas de metodología antes de otorgar la conformidad.')
        );
        setMensajeLocal(
          conformidad === 'APROBADO'
            ? '¡Conformidad y Visto Bueno otorgado al informe de avance!'
            : 'Observaciones registradas. Se ha notificado al tesista para ajuste.'
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message || 'Error al evaluar el informe parcial.');
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  const handleSimularArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setArchivoFile(file);
    if (file) {
      setNombreArchivo(file.name);
    }
  };

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden flex flex-col justify-between ${
        estaBloqueado
          ? 'bg-slate-100/80 border-slate-300 opacity-80'
          : estaAprobado
          ? 'bg-white border-emerald-300 shadow-sm ring-1 ring-emerald-500/20'
          : estaObservado
          ? 'bg-white border-amber-300 shadow-sm ring-1 ring-amber-500/20'
          : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      {/* Encabezado de la Tarjeta */}
      <div
        className={`p-4 border-b flex items-center justify-between ${
          estaBloqueado
            ? 'bg-slate-200/70 border-slate-300 text-slate-600'
            : estaAprobado
            ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white border-emerald-600'
            : estaObservado
            ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white border-amber-500'
            : 'bg-gradient-to-r from-undc-primary to-undc-secondary text-white border-undc-accent'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${
              estaBloqueado
                ? 'bg-slate-300 text-slate-700'
                : estaAprobado
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-undc-accent border border-white/20'
            }`}
          >
            {estaBloqueado ? <Lock className="w-4 h-4" /> : estaAprobado ? '✓' : `N°${informe.numero_informe}`}
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-90 block">
              PLAZO: MES {informe.numero_informe * 3} • {informe.plazo_dias} DÍAS
            </span>
            <h4 className="text-sm font-bold leading-tight">
              Informe Parcial {informe.numero_informe}
            </h4>
          </div>
        </div>

        {/* Badge de Estado */}
        <div>
          {estaBloqueado ? (
            <span className="text-[10px] font-bold bg-slate-300 text-slate-700 px-2.5 py-1 rounded-full flex items-center gap-1">
              <Lock className="w-3 h-3" /> Bloqueado
            </span>
          ) : estaAprobado ? (
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
              <CheckCircle className="w-3 h-3 text-emerald-700" /> Aprobado con V°B°
            </span>
          ) : estaObservado ? (
            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
              <AlertTriangle className="w-3 h-3 text-amber-700" /> Observado
            </span>
          ) : estaEnRevision ? (
            <span className="text-[10px] font-bold bg-blue-100 text-undc-primary px-2.5 py-1 rounded-full flex items-center gap-1">
              <Clock className="w-3 h-3 text-undc-primary" /> En Revisión
            </span>
          ) : (
            <span className="text-[10px] font-bold bg-white/20 text-white px-2.5 py-1 rounded-full">
              Pendiente de Carga
            </span>
          )}
        </div>
      </div>

      {/* Contenido de la Tarjeta */}
      <div className="p-5 space-y-4 text-xs flex-1">
        {/* Si está bloqueado por regla secuencial */}
        {estaBloqueado ? (
          <div className="bg-slate-200/50 border border-slate-300 rounded-xl p-4 text-center space-y-2 my-auto py-8">
            <Lock className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-bold text-slate-700 text-xs">Acceso Bloqueado</p>
            <p className="text-[11px] text-slate-500 leading-relaxed max-w-xs mx-auto">
              {motivoBloqueo ||
                `Requiere que el Informe Parcial ${informe.numero_informe - 1} cuente con la aprobación y visto bueno formal del docente asesor.`}
            </p>
          </div>
        ) : (
          <>
            {/* Fechas y Progreso */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Fecha límite:
                </span>
                <span className="font-bold text-slate-700">
                  {new Date(informe.fecha_limite).toLocaleDateString('es-PE', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </div>

              {/* Barra de Porcentaje */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Progreso experimental reportado:</span>
                  <span className="font-bold text-undc-primary">{avancePorcentaje}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      estaAprobado ? 'bg-emerald-600' : 'bg-undc-primary'
                    }`}
                    style={{ width: `${avancePorcentaje}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Documento Adjunto */}
            {informe.archivo_url ? (
              <div className="border border-blue-200 bg-blue-50/50 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-2 bg-undc-primary text-white rounded-lg">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <p className="font-bold text-slate-800 truncate">
                      {informe.nombre_archivo || informe.archivo_url.split('/').pop()}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Entregado el{' '}
                      {informe.fecha_subida
                        ? new Date(informe.fecha_subida).toLocaleDateString('es-PE')
                        : 'reciente'}
                    </p>
                  </div>
                </div>

                {isRealPdfUrl(informe.archivo_url) ? (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => void openRealPdfInNewTab(informe.archivo_url)}
                      className="px-2.5 py-1.5 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-lg text-[11px] font-bold transition-all shadow-xs"
                    >
                      <Eye className="w-3.5 h-3.5 inline mr-1" />
                      Ver PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadRealPdf(
                          informe.archivo_url,
                          informe.nombre_archivo || `Informe_Parcial_${informe.numero_informe}_${expediente.codigo_std}.pdf`
                        )
                      }
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-all shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5 inline mr-1" />
                      Descargar
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-amber-700 font-semibold flex-shrink-0">
                    Sin PDF en servidor
                  </span>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 italic text-center py-1">
                No se ha registrado archivo de avance para este informe.
              </div>
            )}

            {/* Resumen de Actividades Realizadas */}
            {informe.descripcion_actividades && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-700 space-y-1">
                <span className="font-bold text-slate-800 block">Actividades y Logros:</span>
                <p className="leading-relaxed">{informe.descripcion_actividades}</p>
              </div>
            )}

            {/* Certificado de Aprobación del Asesor */}
            {estaAprobado && (
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 space-y-1.5 text-[11px] text-emerald-950">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Conformidad Emitida por el Asesor</span>
                </div>
                {informe.comentarios_asesor && (
                  <p className="italic text-slate-700">"{informe.comentarios_asesor}"</p>
                )}
                <div className="border-t border-emerald-200 pt-1 text-[10px] text-slate-500 flex justify-between">
                  <span>
                    Fecha: {informe.fecha_aprobacion ? new Date(informe.fecha_aprobacion).toLocaleDateString('es-PE') : 'Hoy'}
                  </span>
                  <span className="font-mono text-emerald-700 font-semibold">
                    {informe.firma_digital_asesor || 'Firma Digital Verificada'}
                  </span>
                </div>
              </div>
            )}

            {/* Observaciones del Asesor */}
            {estaObservado && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 space-y-1.5 text-[11px] text-amber-950">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Observaciones del Asesor para Subsanación:</span>
                </div>
                <p className="text-slate-800 leading-relaxed font-medium">"{informe.comentarios_asesor}"</p>
                <p className="text-[10px] text-amber-700 font-semibold">
                  El tesista debe volver a subir el archivo corregido.
                </p>
              </div>
            )}

            {/* VISTA INTERACTIVA SEGÚN EL ROL */}

            {/* 1. MODO ASESOR: Permite dar conformidad o formular observaciones */}
            {esAsesor && !estaAprobado && (
              <div className="border-t border-slate-200 pt-3 space-y-3">
                <label className="block text-[11px] font-bold text-slate-700">
                  Evaluación y Retroalimentación del Docente Asesor:
                </label>
                <textarea
                  value={comentariosAsesor}
                  onChange={e => setComentariosAsesor(e.target.value)}
                  placeholder="Ingrese los comentarios técnicos de aprobación o detalle las observaciones para corrección..."
                  rows={2}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
                />

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleEvaluarAsesor('OBSERVADO')}
                    disabled={isSubmitting || !informe.archivo_url}
                    className="px-3 py-1.5 border border-amber-500 text-amber-800 hover:bg-amber-50 rounded-xl text-[11px] font-bold transition-all disabled:opacity-50"
                  >
                    Solicitar Corrección
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEvaluarAsesor('APROBADO')}
                    disabled={isSubmitting || !informe.archivo_url}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold shadow-sm transition-all disabled:opacity-50"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Aprobar Avance y Dar Conformidad</span>
                  </button>
                </div>
              </div>
            )}

            {/* 2. MODO TESISTA: Subir avance o subsanar */}
            {esTesista && !estaAprobado && (
              <form onSubmit={handleEnviarAvanceTesista} className="border-t border-slate-200 pt-3 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Archivo PDF del Avance ({informe.plazo_dias} días):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nombreArchivo}
                      onChange={e => setNombreArchivo(e.target.value)}
                      placeholder="Ej. Informe_Parcial_1_Avance_Experimental.pdf"
                      className="flex-1 text-xs p-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
                      required
                    />
                    <label className="cursor-pointer px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold border border-slate-300 transition-all flex items-center gap-1">
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Examinar</span>
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleSimularArchivo}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Porcentaje Estimado de Avance:
                    </label>
                    <span className="font-bold text-undc-primary">{avancePorcentaje}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={avancePorcentaje}
                    onChange={e => setAvancePorcentaje(Number(e.target.value))}
                    className="w-full accent-undc-primary cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Descripción de Actividades Realizadas en estos 90 días:
                  </label>
                  <textarea
                    value={descripcionActividades}
                    onChange={e => setDescripcionActividades(e.target.value)}
                    placeholder="Describa el trabajo de campo, experimentos, muestreo o procesamiento estadístico ejecutado..."
                    rows={2}
                    className="w-full text-xs p-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting || !nombreArchivo}
                    className="flex items-center gap-1.5 px-4 py-2 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5 text-undc-accent" />
                    <span>
                      {isSubmitting ? 'Enviando avance...' : 'Enviar Avance a Revisión en INGENIA UNDC'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {mensajeLocal && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-[11px] flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                <span>{mensajeLocal}</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

