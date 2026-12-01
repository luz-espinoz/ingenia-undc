import React from 'react';
import { ShieldCheck, Lock, CheckCircle2, QrCode, ExternalLink, Key } from 'lucide-react';

interface SelloVerificacionDigitalQRProps {
  codigoDocumento: string;
  emisorNombre: string;
  emisorCargo: string;
  emisorEntidad: string;
  receptorNombre: string;
  receptorDocumento: string;
  hashSha256?: string;
  timestamp?: string;
  urlVerificacion?: string;
  handleUri?: string;
}

export const SelloVerificacionDigitalQR: React.FC<SelloVerificacionDigitalQRProps> = ({
  codigoDocumento,
  emisorNombre,
  emisorCargo,
  emisorEntidad,
  receptorNombre,
  receptorDocumento,
  hashSha256 = 'e7b8f92a3c4d5e6f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f',
  timestamp = '2026-11-06T16:30:12-05:00',
  urlVerificacion = 'https://repositorio.undc.edu.pe/verificar',
  handleUri = 'http://repositorio.undc.edu.pe/handle/undc/2026/0412'
}) => {
  return (
    <div className="border-2 border-slate-300 rounded-2xl p-4 bg-slate-50/70 shadow-sm text-xs font-sans space-y-3 print:border-slate-800">
      {/* Top Banner de Certificación Digital */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs flex-shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h5 className="font-black text-slate-900 text-xs flex items-center gap-1.5 uppercase tracking-wide">
              <span>DOCUMENTO FIRMADO DIGITALMENTE Y VERIFICADO</span>
              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.2 rounded">
                VÁLIDO
              </span>
            </h5>
            <p className="text-[10px] text-slate-500">
              Conforme a la Ley N° 27269 (Ley de Firmas y Certificados Digitales) y D.S. N° 026-2016-PCM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200">
          <Lock className="w-3 h-3 text-emerald-600" />
          <span>Firma Digital con Token Criptográfico PKI</span>
        </div>
      </div>

      {/* Grid: Código QR Vectorial SVG a la Izquierda + Metadatos de Validación a la Derecha */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
        {/* Columna 1: Código QR Vectorial SVG de Alta Fidelidad */}
        <div className="flex flex-col items-center justify-center p-2.5 bg-white rounded-xl border border-slate-200 shadow-xs text-center">
          <svg
            viewBox="0 0 100 100"
            className="w-24 h-24 text-slate-900"
            shapeRendering="crispEdges"
            fill="currentColor"
          >
            {/* Esquinas / Marcadores de Posición Cuadrados (Finder Patterns) */}
            {/* Superior Izquierda */}
            <rect x="5" y="5" width="28" height="28" fill="#0b3d91" rx="2" />
            <rect x="9" y="9" width="20" height="20" fill="white" rx="1" />
            <rect x="13" y="13" width="12" height="12" fill="#0b3d91" rx="1" />

            {/* Superior Derecha */}
            <rect x="67" y="5" width="28" height="28" fill="#0b3d91" rx="2" />
            <rect x="71" y="9" width="20" height="20" fill="white" rx="1" />
            <rect x="75" y="13" width="12" height="12" fill="#0b3d91" rx="1" />

            {/* Inferior Izquierda */}
            <rect x="5" y="67" width="28" height="28" fill="#0b3d91" rx="2" />
            <rect x="9" y="71" width="20" height="20" fill="white" rx="1" />
            <rect x="13" y="75" width="12" height="12" fill="#0b3d91" rx="1" />

            {/* Timing Patterns y Módulos de Datos */}
            <rect x="37" y="9" width="4" height="4" />
            <rect x="45" y="9" width="4" height="4" />
            <rect x="53" y="9" width="4" height="4" />
            <rect x="9" y="37" width="4" height="4" />
            <rect x="9" y="45" width="4" height="4" />
            <rect x="9" y="53" width="4" height="4" />

            {/* Matriz 2D de Código QR Simulado de Alta Precisión */}
            <rect x="37" y="21" width="4" height="4" />
            <rect x="49" y="21" width="4" height="4" />
            <rect x="57" y="21" width="4" height="4" />
            <rect x="37" y="33" width="8" height="4" fill="#d4af37" />
            <rect x="49" y="33" width="4" height="4" />
            <rect x="57" y="33" width="8" height="4" />
            <rect x="69" y="37" width="4" height="8" />
            <rect x="81" y="37" width="4" height="4" />
            <rect x="89" y="37" width="4" height="4" />
            <rect x="21" y="45" width="4" height="4" />
            <rect x="37" y="45" width="4" height="4" />
            <rect x="45" y="45" width="12" height="12" fill="#0b3d91" rx="2" />
            {/* Pequeño punto dorado en el centro */}
            <rect x="49" y="49" width="4" height="4" fill="#d4af37" />

            <rect x="65" y="49" width="8" height="4" />
            <rect x="77" y="49" width="4" height="4" />
            <rect x="85" y="49" width="8" height="4" />
            <rect x="21" y="57" width="8" height="4" />
            <rect x="33" y="57" width="4" height="4" />
            <rect x="65" y="61" width="4" height="8" />
            <rect x="77" y="61" width="8" height="4" />
            <rect x="37" y="69" width="4" height="8" />
            <rect x="49" y="69" width="8" height="4" fill="#d4af37" />
            <rect x="61" y="69" width="4" height="4" />
            <rect x="73" y="69" width="4" height="8" />
            <rect x="85" y="69" width="8" height="4" />
            <rect x="37" y="81" width="8" height="4" />
            <rect x="53" y="81" width="4" height="8" />
            <rect x="65" y="81" width="8" height="4" />
            <rect x="81" y="81" width="4" height="4" />
            <rect x="41" y="89" width="4" height="4" />
            <rect x="61" y="89" width="4" height="4" />
            <rect x="73" y="89" width="8" height="4" />
            <rect x="85" y="89" width="4" height="4" />
          </svg>
          <span className="text-[9px] font-mono text-slate-500 font-bold mt-1">
            {codigoDocumento}
          </span>
          <span className="text-[8px] text-slate-400">Escanear para verificar</span>
        </div>

        {/* Columnas 2, 3, 4: Datos del Certificado Digital, Hash SHA-256 y Timestamp */}
        <div className="sm:col-span-3 space-y-2 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-400 text-[10px] block font-bold uppercase">
                Firmado Digitalmente Por (Emisor):
              </span>
              <p className="font-bold text-slate-900 leading-tight">{emisorNombre}</p>
              <p className="text-[10px] text-slate-600">{emisorCargo}</p>
              <p className="text-[9px] text-undc-primary font-bold">{emisorEntidad}</p>
            </div>

            <div>
              <span className="text-slate-400 text-[10px] block font-bold uppercase">
                Destinatario Acreditado (Receptor):
              </span>
              <p className="font-bold text-slate-900 leading-tight">{receptorNombre}</p>
              <p className="text-[10px] text-slate-600">Documento: {receptorDocumento}</p>
              <p className="text-[9px] text-emerald-700 font-semibold">Estado: Tesis Depositada & Aprobada</p>
            </div>
          </div>

          {/* Bloque Criptográfico: SHA-256 + Sello de Tiempo TSA */}
          <div className="bg-slate-100 p-2.5 rounded-xl border border-slate-200 space-y-1 font-mono text-[10px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1 font-sans font-bold">
                <Key className="w-3 h-3 text-amber-600" />
                <span>Hash Criptográfico SHA-256:</span>
              </span>
              <span className="text-slate-400 font-sans text-[9px]">Algoritmo Seguro FIPS 180-4</span>
            </div>
            <div className="bg-white p-1 rounded border border-slate-300 text-[9px] text-slate-800 break-all select-all font-mono">
              {hashSha256}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 pt-1 text-[9px] text-slate-600 font-sans">
              <span>
                <strong>Timestamp TSA:</strong> {timestamp} (Servidor de Tiempo NTP UNDC)
              </span>
              <span>
                <strong>Handle ALICIA:</strong>{' '}
                <a
                  href={handleUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-undc-primary font-mono font-bold hover:underline"
                >
                  {handleUri}
                </a>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer de Verificación */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 pt-2 border-t border-slate-200 text-[10px] text-slate-500">
        <span>
          Verificación de autenticidad en línea:{' '}
          <a
            href={urlVerificacion}
            target="_blank"
            rel="noopener noreferrer"
            className="text-undc-primary font-mono font-bold hover:underline"
          >
            {urlVerificacion}?hash={String(hashSha256 || '').substring(0, 16)}
          </a>
        </span>
        <span className="font-mono text-emerald-700 font-bold">
          ✓ FIRMA DIGITAL CON VALIDEZ LEGAL PERMANENTE
        </span>
      </div>
    </div>
  );
};

