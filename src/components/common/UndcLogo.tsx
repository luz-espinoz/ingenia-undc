import React, { useState } from 'react';

export interface UndcLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'header' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  shape?: 'circle' | 'rounded' | 'natural';
  bordered?: boolean;
}

export const UndcLogo: React.FC<UndcLogoProps> = ({
  className = '',
  size = 'md',
  shape = 'circle',
  bordered = true
}) => {
  const [imgSrc, setImgSrc] = useState('/logo-undc.png');
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    xs: 'w-6 h-6 min-w-[24px]',
    sm: 'w-8 h-8 min-w-[32px]',
    header: 'w-12 h-12 min-w-[48px]',
    md: 'w-12 h-12 min-w-[48px]',
    lg: 'w-14 h-14 min-w-[56px]',
    xl: 'w-20 h-20 min-w-[80px]',
    '2xl': 'w-28 h-28 min-w-[112px]',
    '3xl': 'w-36 h-36 min-w-[144px]'
  };

  const paddingClasses = {
    xs: 'p-0.5',
    sm: 'p-0.5',
    header: 'p-1',
    md: 'p-1',
    lg: 'p-1',
    xl: 'p-1.5',
    '2xl': 'p-2',
    '3xl': 'p-2.5'
  };

  const shapeClasses = {
    circle: 'rounded-full',
    rounded: 'rounded-2xl',
    natural: 'rounded-none'
  };

  const handleImgError = () => {
    if (imgSrc === '/logo-undc.png') {
      // Try secondary JPG format if PNG format failed
      setImgSrc('/logo-undc.jpg');
    } else {
      // If both fail, fallback to high-fidelity institutional SVG
      setImageError(true);
    }
  };

  const containerClasses = [
    'relative flex items-center justify-center flex-shrink-0 transition-transform duration-300 hover:scale-105 select-none overflow-hidden',
    shapeClasses[shape],
    sizeClasses[size],
    shape !== 'natural' && 'bg-white',
    bordered && shape !== 'natural' ? 'border-2 border-undc-accent/80 shadow-md ring-1 ring-amber-400/30' : '',
    shape !== 'natural' ? paddingClasses[size] : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div
      className={containerClasses}
      title="Escudo Oficial de la Universidad Nacional de Cañete - UNDC"
    >
      {!imageError ? (
        <img
          src={imgSrc}
          alt="Escudo Oficial de la Universidad Nacional de Cañete"
          className="w-full h-full object-contain filter drop-shadow-sm"
          onError={handleImgError}
          loading="eager"
        />
      ) : (
        /* Escudo Institucional SVG Oficial de Respaldo de Alta Fidelidad */
        <svg
          viewBox="0 0 400 400"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="compGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
            <linearGradient id="compBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#145da0" />
              <stop offset="100%" stopColor="#0b3d91" />
            </linearGradient>
            <linearGradient id="compShieldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="#854d0e" />
            </linearGradient>
            <path id="compTextArcTop" d="M 50 115 A 155 155 0 0 1 350 115" fill="none" />
          </defs>

          {/* Fondo circular blanco */}
          <circle cx="200" cy="200" r="195" fill="#ffffff" stroke="#d4af37" strokeWidth="2" />

          {/* 1. Cinta superior arqueada amarilla con texto UNIVERSIDAD NACIONAL DE CAÑETE */}
          <path d="M 35 110 Q 200 45 365 110 L 350 135 Q 200 75 50 135 Z" fill="url(#compGoldGrad)" stroke="#a16207" strokeWidth="2" />
          <path d="M 35 110 L 15 125 L 50 135 Z" fill="#ca8a04" stroke="#a16207" strokeWidth="1.5" />
          <path d="M 365 110 L 385 125 L 350 135 Z" fill="#ca8a04" stroke="#a16207" strokeWidth="1.5" />

          <text fontFamily="'Times New Roman', Georgia, serif" fontSize="16" fontWeight="900" fill="#0b3d91" letterSpacing="3.5">
            <textPath href="#compTextArcTop" startOffset="50%" textAnchor="middle">
              UNIVERSIDAD NACIONAL DE CAÑETE
            </textPath>
          </text>

          {/* 2. Dos ramas de laurel verdes cruzadas en la base rodeando el escudo */}
          <g stroke="#15803d" strokeWidth="1.5" fill="#16a34a">
            <path d="M 190 355 C 100 340 70 240 85 160" fill="none" stroke="#15803d" strokeWidth="3.5" />
            <ellipse cx="85" cy="170" rx="9" ry="5" transform="rotate(-30 85 170)" />
            <ellipse cx="78" cy="195" rx="10" ry="5.5" transform="rotate(-15 78 195)" />
            <ellipse cx="74" cy="225" rx="11" ry="6" transform="rotate(5 74 225)" />
            <ellipse cx="76" cy="255" rx="11" ry="6" transform="rotate(25 76 255)" />
            <ellipse cx="86" cy="285" rx="12" ry="6.5" transform="rotate(45 86 285)" />
            <ellipse cx="106" cy="310" rx="12" ry="6.5" transform="rotate(60 106 310)" />
            <ellipse cx="135" cy="330" rx="12" ry="6.5" transform="rotate(75 135 330)" />
            <ellipse cx="165" cy="345" rx="11" ry="6" transform="rotate(85 165 345)" />

            <path d="M 210 355 C 300 340 330 240 315 160" fill="none" stroke="#15803d" strokeWidth="3.5" />
            <ellipse cx="315" cy="170" rx="9" ry="5" transform="rotate(30 315 170)" />
            <ellipse cx="322" cy="195" rx="10" ry="5.5" transform="rotate(15 322 195)" />
            <ellipse cx="326" cy="225" rx="11" ry="6" transform="rotate(-5 326 225)" />
            <ellipse cx="324" cy="255" rx="11" ry="6" transform="rotate(-25 324 255)" />
            <ellipse cx="314" cy="285" rx="12" ry="6.5" transform="rotate(-45 314 285)" />
            <ellipse cx="294" cy="310" rx="12" ry="6.5" transform="rotate(-60 294 310)" />
            <ellipse cx="265" cy="330" rx="12" ry="6.5" transform="rotate(-75 265 330)" />
            <ellipse cx="235" cy="345" rx="11" ry="6" transform="rotate(-85 235 345)" />
          </g>

          <path d="M 185 345 Q 200 360 215 345 Q 200 340 185 345 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.5" />

          {/* 3. Escudo central dividido en 4 cuarteles */}
          <clipPath id="compShieldClip">
            <path d="M 120 145 H 280 V 230 C 280 280 200 318 200 318 C 200 318 120 280 120 230 Z" />
          </clipPath>

          <path d="M 115 140 H 285 V 230 C 285 285 200 325 200 325 C 200 325 115 285 115 230 Z" fill="url(#compShieldBorder)" stroke="#78350f" strokeWidth="3" />
          <path d="M 120 145 H 280 V 230 C 280 280 200 318 200 318 C 200 318 120 280 120 230 Z" fill="#ffffff" />

          <g clipPath="url(#compShieldClip)">
            {/* Cuartel 1: Superior Blanco con corona dorada y cruz */}
            <rect x="120" y="145" width="160" height="55" fill="#ffffff" />
            <rect x="198" y="152" width="4" height="12" fill="#ca8a04" />
            <rect x="194" y="155" width="12" height="3" fill="#ca8a04" />
            <path d="M 175 180 L 175 167 L 187 174 L 200 162 L 213 174 L 225 167 L 225 180 Z" fill="url(#compGoldGrad)" stroke="#a16207" strokeWidth="1.5" />
            <rect x="173" y="178" width="54" height="5" fill="#a16207" rx="1.5" />

            <line x1="120" y1="200" x2="280" y2="200" stroke="#d4af37" strokeWidth="3" />

            {/* Cuartel 2: Izquierdo Verde con bandera blanca */}
            <rect x="120" y="200" width="80" height="50" fill="#15803d" />
            <line x1="140" y1="242" x2="175" y2="208" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 175 208 Q 165 214 155 210 Q 148 218 160 224 L 168 216 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />

            {/* Cuartel 3: Derecho Rojo con bandera blanca */}
            <rect x="200" y="200" width="80" height="50" fill="#b91c1c" />
            <line x1="260" y1="242" x2="225" y2="208" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 225 208 Q 235 214 245 210 Q 252 218 240 224 L 232 216 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />

            <line x1="200" y1="200" x2="200" y2="250" stroke="#d4af37" strokeWidth="3" />
            <line x1="120" y1="250" x2="280" y2="250" stroke="#d4af37" strokeWidth="3" />

            {/* Cuartel 4: Inferior Azul Marino con globo terráqueo y lema */}
            <path d="M 120 250 H 280 V 230 C 280 280 200 318 200 318 C 200 318 120 280 120 230 Z" fill="url(#compBlueGrad)" />
            <circle cx="200" cy="275" r="14" fill="none" stroke="#ffffff" strokeWidth="1.8" />
            <ellipse cx="200" cy="275" rx="6.5" ry="14" fill="none" stroke="#ffffff" strokeWidth="1.2" />
            <line x1="186" y1="275" x2="214" y2="275" stroke="#ffffff" strokeWidth="1.2" />

            <text x="200" y="300" textAnchor="middle" fill="#ffffff" fontFamily="'Times New Roman', Georgia, serif" fontSize="5.2" fontWeight="bold" letterSpacing="0.4">
              PRINCIPIO ACTIVO
            </text>
            <text x="200" y="307" textAnchor="middle" fill="#ffffff" fontFamily="'Times New Roman', Georgia, serif" fontSize="5.2" fontWeight="bold" letterSpacing="0.4">
              INNOVADOR Y HUMANISTA
            </text>
          </g>
        </svg>
      )}
    </div>
  );
};
