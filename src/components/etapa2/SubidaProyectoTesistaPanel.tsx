import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertTriangle,
  FileCheck,
  ShieldCheck,
  Eye,
  RefreshCw
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';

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
    expediente.proyecto_url ? expediente.proyecto_url.split('/').pop() || '' : ''
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSimulatingBot, setIsSimulatingBot] = useState(false);
  const [showAntiplagioModal, setShowAntiplagioModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);

  const tieneVbo = expediente.vbo_asesor_proyecto?.emitido;
  const tieneProyecto = Boolean(expediente.proyecto_url || nombreArchivo);

  const handleSimularSubida = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setTimeout(() => {
        setNombreArchivo(file.name);
        dbService.subirProyectoTesista(expediente.id, file.name, Number((file.size / (1024 * 1024)).toFixed(1)));
        setIsUploading(false);
        onRefresh();
      }, 700);
    }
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
        {/* Alerta de V°B° de Asesor */}
        {!tieneVbo ? (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-bold text-sm">Visto Bueno del Asesor Requerido</p>
              <p>
                Según el Art. 38 del Reglamento de Grados y Títulos de la UNDC, el proyecto de tesis debe contar obligatoriamente con la firma y V°B° del docente asesor antes de elevar la solicitud de Jurado a Mesa de Partes (STD).
              </p>
              <p className="text-amber-800 font-semibold pt-1">
                👉 Puedes utilizar el selector superior para cambiar al rol <strong>"Asesor / Coasesor"</strong> y otorgar el V°B° digital inmediatamente.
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
            accept=".pdf"
            onChange={handleSimularSubida}
            className="hidden"
          />
          <label
            htmlFor="input-proyecto-pdf"
            className="cursor-pointer flex flex-col items-center justify-center space-y-3"
          >
            <div className="w-14 h-14 rounded-full bg-blue-100 text-undc-primary flex items-center justify-center">
              <UploadCloud className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">
                {isUploading ? 'Subiendo y registrando documento...' : 'Haz clic para seleccionar o arrastra el archivo PDF del Proyecto'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Formato PDF obligatorio • Tamaño máximo 25 MB • Debe incluir carátula oficial UNDC
              </p>
            </div>
            <span className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition-all">
              Examinar Archivos
            </span>
          </label>
        </div>

        {/* Archivo cargado actualmente */}
        {tieneProyecto && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{nombreArchivo || 'Proyecto_Tesis_UNDC_RevFinal.pdf'}</p>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>3.8 MB</span>
                  <span>•</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> PDF Válido
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
            titulo: expediente.titulo,
            similitud_porcentaje: expediente.validacion_bot_duplicidad?.similitud_porcentaje || 4.2,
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

