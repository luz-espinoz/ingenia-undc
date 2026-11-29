import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipAyudaProps {
  texto: string;
  titulo?: string;
}

export const TooltipAyuda: React.FC<TooltipAyudaProps> = ({ texto, titulo }) => {
  const [open, setOpen] = useState(false);

  if (!texto) return null;

  return (
    <span
      className="relative inline-flex items-center ml-1.5 align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(prev => !prev);
        }}
        onBlur={() => setOpen(false)}
        aria-label={titulo ? `Ayuda sobre ${titulo}` : 'Ayuda informativa'}
        className="text-[#0b5394] dark:text-sky-400 hover:text-[#083e70] dark:hover:text-sky-300 focus:outline-none rounded-full transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 max-w-[85vw] p-3 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-normal leading-relaxed shadow-xl border border-slate-700 z-50 normal-case pointer-events-none"
        >
          {titulo && <p className="font-bold text-amber-300 mb-1">{titulo}</p>}
          <p>{texto}</p>
          <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-[6px] border-x-transparent border-t-[6px] border-t-slate-900 dark:border-t-slate-800" />
        </div>
      )}
    </span>
  );
};
