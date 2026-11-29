import React, { useState } from 'react';
import {
  X,
  FileCheck2,
  KeyRound,
  ShieldCheck,
  Building2,
  Calendar,
  User,
  BookOpen,
  Award,
  Scroll,
  QrCode,
  AlertCircle
} from 'lucide-react';
import { UndcLogo } from '../common/UndcLogo';

export interface DatosPrevisualizacionRD {
  stepId: string; // 'paso-d1' | 'paso-d2' | 'paso-d3' | 'paso-d4' | 'paso-d5'
  codigoResolucion: string; // 'RD-N°-0589-2026-UNDC/FIA'
  tipoResolucion: 'DESIGNACION_ASESOR' | 'OFICIALIZACION_JURADO' | 'APROBACION_PROYECTO' | 'SUSTENTACION' | 'FINFO';
  tituloResolucion: string;
  subtitulo: string;
  proceso: 'TITULACION' | 'FINFO';
  tesistaNombre: string;
  tesistaCodigo?: string;
  tesistaTitulo?: string;
  docentesAsignados: string;
  fundamentoTecnico: string;
  codigoStd: string;
  expedienteId?: string;
  feriaId?: string;
}

interface ModalFirmaResolucionDecanalProps {
  isOpen: boolean;
  onClose: () => void;
  datos: DatosPrevisualizacionRD | null;
  onConfirmarFirma: (pin: string, pdfFile?: File | null) => void | Promise<void>;
}

export const ModalFirmaResolucionDecanal: React.FC<ModalFirmaResolucionDecanalProps> = ({
  isOpen,
  onClose,
  datos,
  onConfirmarFirma
}) => {
  const [pin, setPin] = useState('undc2026');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [errorPin, setErrorPin] = useState<string | null>(null);
  const [isFirmando, setIsFirmando] = useState(false);

  if (!isOpen || !datos) return null;

  const fechaHoy = new Date().toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const handleConfirmar = async () => {
    const cleanPin = pin.trim();
    if (!cleanPin) {
      setErrorPin('Por favor ingrese el PIN de la firma digital.');
      return;
    }
    if (cleanPin.length < 4) {
      setErrorPin('El PIN de certificado digital debe contener al menos 4 caracteres.');
      return;
    }
    if (pdfFile && (!pdfFile.name.toLowerCase().endsWith('.pdf') || pdfFile.size <= 0)) {
      setErrorPin('El archivo adjunto debe ser un documento PDF válido (.pdf).');
      return;
    }
    setErrorPin(null);
    setIsFirmando(true);
    try {
      await onConfirmarFirma(cleanPin, pdfFile);
      setPdfFile(null);
    } finally {
      setIsFirmando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border-2 border-undc-accent">
        
        {/* Cabecera del Modal */}
        <div className="bg-gradient-to-r from-undc-primary via-undc-primaryDark to-[#072459] px-6 py-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-undc-accent/20 border-2 border-undc-accent flex items-center justify-center text-undc-accent shadow">
              <Scroll className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wide text-white uppercase font-serif">
                  Vista Previa y Emisión de Resolución Decanal
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-black bg-undc-accent text-slate-950 rounded-full">
                  Firma Digital
                </span>
              </div>
              <p className="text-xs text-blue-200">
                Despacho Decanal • Facultad de Ingeniería • Universidad Nacional de Cañete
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

        {/* Contenido: Vista Previa del Documento Formal */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-slate-50 space-y-6">
          
          {/* Hoja Formal Membretada (Estilo Documento Institucional) */}
          <div className="bg-white p-6 sm:p-10 rounded-xl border border-slate-300 shadow-sm space-y-6 font-serif text-slate-800">
            
            {/* Membrete Oficial UNDC */}
            <div className="text-center border-b-2 border-slate-900 pb-5">
              <div className="flex items-center justify-center gap-3 mb-2">
                <UndcLogo size="xl" className="mx-auto" />
              </div>
              <h2 className="font-black text-lg text-slate-900 uppercase tracking-widest font-serif">
                UNIVERSIDAD NACIONAL DE CAÑETE
              </h2>
              <div className="inline-block mt-0.5">
                <span className="text-[10px] px-2.5 py-0.5 rounded-full border border-undc-accent text-amber-700 font-sans font-bold bg-amber-50">
                  SUNEDU LICENCIADA • LEY DE CREACIÓN N° 29488
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider font-sans mt-2">
                FACULTAD DE INGENIERÍA — DESPACHO DECANAL
              </h3>

              {/* Número de Resolución en Badge Destacado */}
              <div className="mt-4 inline-block bg-[#0b3d91] text-white font-mono font-bold px-5 py-1.5 text-xs sm:text-sm rounded-lg tracking-widest uppercase shadow-sm border border-undc-accent">
                RESOLUCIÓN DE DECANATO N° {datos.codigoResolucion}
              </div>
              <p className="text-xs font-sans text-slate-600 mt-2 italic">
                San Vicente de Cañete, {fechaHoy}
              </p>
            </div>

            {/* VISTO */}
            <div className="space-y-4 text-xs font-sans text-slate-700 leading-relaxed">
              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200">
                <p className="text-justify">
                  <strong className="text-undc-primary font-bold">VISTO:</strong> El Expediente con Registro STD-
                  <span className="font-mono font-bold text-slate-900">{datos.codigoStd}</span>, elevado por la Dirección de la Unidad de Investigación de la Facultad de Ingeniería; y,
                </p>
              </div>

              {/* CONSIDERANDO */}
              <div className="space-y-2">
                <strong className="text-slate-900 uppercase tracking-wider text-[11px] block border-b pb-1">
                  CONSIDERANDO:
                </strong>
                <p className="text-justify">
                  Que, la <strong>Ley Universitaria N° 30220</strong> y el Estatuto de la Universidad Nacional de Cañete (UNDC) establecen que la investigación constituye una función obligatoria, esencial y exclusiva de la universidad, orientada al desarrollo regional y nacional;
                </p>
                <p className="text-justify">
                  Que, conforme al <strong>Reglamento General de Grados y Títulos de la Facultad de Ingeniería</strong>, compete al Decano formalizar mediante Resolución Decanal los actos académicos correspondientes a la designación de asesores, conformación de jurados, aprobación de planes y defensas de tesis;
                </p>
                <p className="text-justify">
                  {datos.fundamentoTecnico}
                </p>
                <p className="text-justify italic text-slate-600">
                  Estando a los informes técnicos y proveídos correspondientes, y en uso de las atribuciones conferidas por la Ley Universitaria N° 30220 y el Estatuto de la UNDC al Decano de la Facultad de Ingeniería;
                </p>
              </div>

              {/* SE RESUELVE */}
              <div className="border-t-2 border-b-2 border-slate-900 py-4 my-4 space-y-3 font-serif text-slate-900">
                <p className="text-center font-bold tracking-widest uppercase text-sm">
                  SE RESUELVE:
                </p>

                <p className="text-xs font-sans text-justify">
                  <strong>ARTÍCULO PRIMERO.- {datos.tituloResolucion.toUpperCase()}:</strong>
                </p>

                {/* Caja de Datos Oficiales */}
                <div className="bg-slate-50 border border-slate-300 rounded-lg p-3 font-sans text-xs space-y-2">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 border-b pb-1.5">
                    <span className="text-slate-500 font-semibold text-[11px]">ADMINISTRADO / TESISTA:</span>
                    <span className="font-bold text-slate-900">{datos.tesistaNombre}</span>
                  </div>

                  {datos.tesistaTitulo && (
                    <div className="border-b pb-1.5">
                      <span className="text-slate-500 font-semibold text-[11px] block">PROYECTO / INVESTIGACIÓN:</span>
                      <span className="font-semibold text-slate-800 italic text-[11px] block mt-0.5">
                        "{datos.tesistaTitulo}"
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                    <span className="text-slate-500 font-semibold text-[11px]">DOCENTE(S) DESIGNADOS:</span>
                    <span className="font-bold text-undc-primary">{datos.docentesAsignados}</span>
                  </div>
                </div>

                <p className="text-xs font-sans text-justify">
                  <strong>ARTÍCULO SEGUNDO.- NOTIFICAR</strong> la presente Resolución al administrado interesado, a los docentes designados, a la Unidad de Investigación y a las dependencias administrativas correspondientes para los fines de ley.
                </p>
              </div>

              {/* Sello de Decanato y Firma */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 text-center text-xs font-sans">
                <div className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                  <div className="border-t-2 border-slate-800 pt-2 w-48 mx-auto">
                    <span className="font-bold block text-slate-900">Dr. Fernando Morales Bustamante</span>
                    <span className="text-slate-600 block text-[11px]">Decano de la Facultad de Ingeniería</span>
                    <span className="text-slate-400 text-[9px]">Universidad Nacional de Cañete</span>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1">
                  <QrCode className="w-10 h-10 text-slate-800 mb-0.5" />
                  <span className="font-mono text-xs bg-slate-100 text-indigo-950 font-bold px-2 py-0.5 rounded border border-slate-200">
                    QR-UNDC-{datos.codigoStd}
                  </span>
                  <span className="text-slate-700 text-[10px] font-mono font-bold">Firma Digital Calificada SUNEDU</span>
                  <span className="font-mono text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                    SHA-256: {datos.codigoResolucion.replace(/[^A-Z0-9]/gi, '').slice(0, 12).toLowerCase()}9f4a2c8e
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Panel Bóveda Criptográfica y Clave de Firma Digital */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-950 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                  <KeyRound className="w-5 h-5 text-amber-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100 uppercase flex items-center gap-2 flex-wrap">
                    <span>Bóveda Criptográfica de Firma Decanal (SHA-256 + QR-UNDC)</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                      Token Activo
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Firmante: <strong>Dr. Fernando Morales Bustamante</strong> — Decano de la Facultad de Ingeniería (UNDC).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  QR-UNDC-{datos.stepId.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="w-full sm:w-auto flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  PIN o Clave de Firma Digital (Simulada):
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={pin}
                    onChange={e => {
                      setPin(e.target.value);
                      setErrorPin(null);
                    }}
                    placeholder="Ingrese PIN (ej. undc2026)"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-undc-primary"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] text-slate-400 font-sans">
                    Predeterminado: undc2026
                  </span>
                </div>
                {errorPin && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errorPin}
                  </p>
                )}
              </div>

              <div className="w-full sm:w-auto flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  PDF Firmado de la RD (Opcional — si se omite, el backend genera el PDF real):
                </label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={e => {
                    setPdfFile(e.target.files?.[0] || null);
                    setErrorPin(null);
                  }}
                  className="block w-full text-[11px] text-slate-700 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-undc-primary file:text-white cursor-pointer"
                />
                {pdfFile && (
                  <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                    PDF adjunto listo: {pdfFile.name} ({(pdfFile.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Footer con Botón de Confirmación Exacto */}
        <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-200 rounded-xl transition-all"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={isFirmando}
            onClick={handleConfirmar}
            className="w-full sm:w-auto px-6 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs sm:text-sm font-black rounded-xl shadow-lg border-2 border-undc-accent transition-all flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 disabled:opacity-50"
          >
            <FileCheck2 className="w-4 h-4 text-undc-accent" />
            <span>Confirmar Firma Digital (Dr. Fernando Morales)</span>
          </button>
        </div>

      </div>
    </div>
  );
};

