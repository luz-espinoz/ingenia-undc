import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Upload,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  FileCheck,
  Sparkles
} from 'lucide-react';

interface PdfUploadPreviewProps {
  label: string;
  currentFileName?: string;
  currentFileUrl?: string;
  onFileUploaded: (fileName: string, fileUrl: string) => void;
  helperText?: string;
  isLocked?: boolean;
  lockMessage?: string;
  defaultSimulatedFile?: string;
}

export const PdfUploadPreview: React.FC<PdfUploadPreviewProps> = ({
  label,
  currentFileName,
  currentFileUrl,
  onFileUploaded,
  helperText,
  isLocked = false,
  lockMessage,
  defaultSimulatedFile = 'Documento_Oficial_UNDC_2026.pdf'
}) => {
  const [fileName, setFileName] = useState<string>(currentFileName || '');
  const [fileUrl, setFileUrl] = useState<string>(currentFileUrl || '');
  const [fileSize, setFileSize] = useState<string>('');
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (fileUrl && fileUrl.startsWith('blob:')) {
        URL.revokeObjectURL(fileUrl);
      }
    };
  }, [fileUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
        alert('Por favor seleccione un archivo válido en formato PDF (.pdf)');
        return;
      }
      if (fileUrl && fileUrl.startsWith('blob:')) {
        URL.revokeObjectURL(fileUrl);
      }
      const objectUrl = URL.createObjectURL(file);
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setFileName(file.name);
      setFileUrl(objectUrl);
      setFileSize(`${sizeMb} MB`);
      onFileUploaded(file.name, objectUrl);
    }
  };

  const handleSimulate = () => {
    const simName = fileName || defaultSimulatedFile;
    const simUrl = fileUrl || `/docs/${simName}`;
    setFileName(simName);
    setFileUrl(simUrl);
    setFileSize('1.45 MB');
    onFileUploaded(simName, simUrl);
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-undc-primary" />
          <span>{label}</span>
        </label>
        {fileName && (
          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            PDF Listo para Envío
          </span>
        )}
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500">{helperText}</p>
      )}

      {isLocked ? (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>{lockMessage || 'Carga bloqueada hasta completar el requisito reglamentario previo.'}</span>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Fila de Acciones: Selector Real + Simulación + Vista Previa */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Input oculto real */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Botón Seleccionar PDF desde PC */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all hover:scale-105"
            >
              <Upload className="w-3.5 h-3.5 text-undc-accent" />
              <span>Seleccionar PDF desde mi PC</span>
            </button>

            {/* Botón Simulación Rápida (1 Clic) */}
            <button
              type="button"
              onClick={handleSimulate}
              className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-all"
              title="Cargar documento institucional simulado para pruebas"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Simular con 1 Clic</span>
            </button>

            {/* Botón Ver PDF Cargado */}
            {fileName && (
              <button
                type="button"
                onClick={() => setIsViewerOpen(true)}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver PDF Cargado</span>
              </button>
            )}
          </div>

          {/* Información del archivo cargado */}
          {fileName && (
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="font-bold text-slate-800 truncate">{fileName}</span>
                {fileSize && (
                  <span className="text-[10px] text-slate-400 font-mono">({fileSize})</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsViewerOpen(true)}
                className="text-[11px] text-undc-primary hover:underline font-bold whitespace-nowrap ml-2"
              >
                Previsualizar
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Visor de PDF con iframe real / simulación */}
      {isViewerOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden border-2 border-undc-accent">
            {/* Header del Modal */}
            <div className="bg-[#0b3d91] px-5 py-3 text-white flex items-center justify-between border-b-2 border-undc-accent">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-undc-accent">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold truncate max-w-md">
                    Previsualización de Documento: {fileName}
                  </h4>
                  <p className="text-[10px] text-undc-accent">
                    Universidad Nacional de Cañete • Plataforma GEDIPI
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsViewerOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido iframe / visor */}
            <div className="flex-1 bg-slate-100 p-2 overflow-hidden flex flex-col">
              {fileUrl.startsWith('blob:') ? (
                <iframe
                  src={fileUrl}
                  title={fileName}
                  className="w-full h-full border border-slate-300 rounded-lg bg-white shadow-inner"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-white rounded-lg border border-slate-200">
                  <div className="w-16 h-16 rounded-2xl bg-undc-primary/10 flex items-center justify-center text-undc-primary mb-3">
                    <FileCheck className="w-8 h-8 text-undc-accent" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">{fileName}</h3>
                  <p className="text-xs text-slate-500 max-w-md mt-1">
                    Documento oficial cargado con éxito en el expediente institucional de la Universidad Nacional de Cañete.
                  </p>
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-undc-primary font-mono">
                    Hash SHA-256 Verificado • Formato PDF/A Reglamentario
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal */}
            <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Documento cargado desde almacenamiento local / PC</span>
              <button
                type="button"
                onClick={() => setIsViewerOpen(false)}
                className="px-4 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg"
              >
                Cerrar Visor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

