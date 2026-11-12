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
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';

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
    expediente.informe_final_url
      ? expediente.informe_final_url.split('/').pop() || ''
      : 'Tesis_Final_Completa_Carlos_Mendoza_2026.pdf'
  );
  const [paginas, setPaginas] = useState<number>(142);
  const [comentariosAsesor, setComentariosAsesor] = useState(
    expediente.vbo_asesor_informe_final?.comentarios ||
      'Habiendo verificado el levantamiento de observaciones y el cumplimiento de la estructura de investigación reglamentaria de la UNDC, otorgo mi visto bueno formal para la sustentación.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSimulandoBot, setIsSimulandoBot] = useState(false);
  const [showAntiplagioModal, setShowAntiplagioModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const esAsesor = currentUser.rol === 'Asesor / Coasesor';
  const esTesista = currentUser.rol === 'Tesista';

  const tieneVboAsesor = expediente.vbo_asesor_informe_final?.emitido;
  const tieneInformeCargado = Boolean(expediente.informe_final_url);

  // Asesor emite V°B° al informe final
  const handleEmitirVboAsesor = (aprobado: boolean) => {
    setIsSubmitting(true);
    setTimeout(() => {
      dbService.emitirVboAsesorInformeFinal(
        expediente.id,
        comentariosAsesor || (aprobado ? 'Informe final visado y aprobado para sustentación.' : 'Requiere correcciones.'),
        aprobado
      );
      setIsSubmitting(false);
      setMensajeExito(
        aprobado
          ? '¡Visto Bueno (V°B°) otorgado con éxito al Informe Final de Tesis!'
          : 'Observaciones registradas. Notificado al tesista.'
      );
      onRefresh();
    }, 600);
  };

  // Tesista sube el archivo de informe final
  const handleSubirInformeTesista = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tieneVboAsesor) {
      alert('Regla institucional: Debe contar con el Visto Bueno (V°B°) formal de su asesor antes de presentar el informe final a los jurados.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      dbService.subirInformeFinalTesista(expediente.id, {
        archivoNombre: nombreArchivo,
        paginas: paginas
      });
      setIsSubmitting(false);
      setMensajeExito(
        '¡Informe Final de Tesis registrado y remitido con éxito a los 3 jurados evaluadores para dictamen de aptitud!'
      );
      onRefresh();
    }, 600);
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
                Rol: Asesor / Tesista • Plataforma GEDIPI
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
                Según el Art. 57 del Reglamento de Grados y Títulos de la UNDC, el tesista puede subir el Informe Final únicamente cuando cuente con la firma y V°B° digital del docente asesor registrado en GEDIPI.
              </p>
              <p className="text-amber-800 font-semibold pt-1">
                👉 Utiliza el selector de rol superior para cambiar a <strong>"Asesor / Coasesor"</strong> y otorgar el V°B° digital.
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
                  accept=".pdf"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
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
                Verificación de Originalidad BOT GEDIPI:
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
                    <span>Ver Certificado Antiplagio (3.8% Similitud)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              Al remitir el informe final, se convocará al Jurado Evaluador para el Dictamen de Aptitud.
            </p>

            <button
              type="submit"
              disabled={isSubmitting || !tieneVboAsesor}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>
                {isSubmitting
                  ? 'Registrando informe final...'
                  : 'Presentar Informe Final a los Jurados Evaluadores'}
              </span>
            </button>
          </div>
        </form>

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
            titulo: expediente.titulo,
            similitud_porcentaje: 3.8,
            dictamen_bot: 'APROBADO_SIN_DUPLICIDAD',
            fecha_analisis: new Date().toISOString()
          }}
        />
      )}
    </div>
  );
};

