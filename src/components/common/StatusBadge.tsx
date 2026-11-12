import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant,
  size = 'md',
  pulse = false
}) => {
  // Infer variant if not provided
  const computedVariant = variant || (() => {
    const s = status.toUpperCase();
    if (s.includes('APROB') || s.includes('ACTIVO') || s.includes('PAGADO') || s.includes('APTO') || s.includes('EXITO')) {
      return 'success';
    }
    if (s.includes('PEND') || s.includes('OBSERV') || s.includes('DEVENGADO') || s.includes('TRAMITE') || s.includes('REVISION')) {
      return 'warning';
    }
    if (s.includes('DESAPROB') || s.includes('RECHAZ') || s.includes('SUSPEND') || s.includes('URGENTE') || s.includes('NO_APTO')) {
      return 'danger';
    }
    if (s.includes('STD') || s.includes('OFICIO') || s.includes('RESOLUCION')) {
      return 'primary';
    }
    return 'neutral';
  })();

  const variantStyles = {
    primary: 'bg-undc-primary/10 text-undc-primary border-undc-primary/20',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    warning: 'bg-amber-50 text-amber-800 border-amber-300',
    danger: 'bg-red-50 text-red-700 border-red-300',
    info: 'bg-sky-50 text-sky-700 border-sky-300',
    neutral: 'bg-slate-100 text-slate-700 border-slate-300'
  };

  const dotStyles = {
    primary: 'bg-undc-primary',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    info: 'bg-sky-500',
    neutral: 'bg-slate-400'
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1 font-semibold'
  };

  const label = status.replace(/_/g, ' ');

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${variantStyles[computedVariant]} ${sizeStyles[size]} transition-all`}>
      <span className="relative flex h-2 w-2">
        {pulse && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotStyles[computedVariant]}`}></span>
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotStyles[computedVariant]}`}></span>
      </span>
      <span>{label}</span>
    </span>
  );
};

