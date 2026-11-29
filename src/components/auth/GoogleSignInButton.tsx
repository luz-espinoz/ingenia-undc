import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            ux_mode?: 'popup' | 'redirect';
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number;
              locale?: string;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

export interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void;
  disabled?: boolean;
}

const GOOGLE_G_ICON = (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v2.98h3.86c2.26-2.09 3.56-5.17 3.56-8.8z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.98c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.31c-.24-.72-.38-1.49-.38-2.31s.14-1.59.38-2.31V6.6H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.4l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.6l3.98 3.09c.95-2.85 3.6-4.94 6.73-4.94z"
    />
  </svg>
);

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onCredential, disabled }) => {
  const rawClientId = String((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isConfigured = Boolean(rawClientId && !rawClientId.startsWith('TU_GOOGLE_CLIENT_ID'));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  const [gsiReady, setGsiReady] = useState(false);
  const [showConfigHint, setShowConfigHint] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;

    let cancelled = false;
    const initGsi = () => {
      if (cancelled || !window.google?.accounts?.id || !containerRef.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: rawClientId,
          callback: response => {
            if (response?.credential) {
              callbackRef.current(response.credential);
            }
          },
          ux_mode: 'popup'
        });
        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          locale: 'es',
          width: Math.min(containerRef.current.clientWidth || 360, 400)
        });
        setGsiReady(true);
      } catch {
        setGsiReady(false);
      }
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGsi);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initGsi);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [isConfigured, rawClientId]);

  if (!isConfigured) {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowConfigHint(prev => !prev)}
          title="Configure VITE_GOOGLE_CLIENT_ID en .env para activar Acceder con Google"
          className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors shadow-2xs"
        >
          {GOOGLE_G_ICON}
          <span>Acceder con Google</span>
        </button>
        {showConfigHint && (
          <p className="text-[11px] text-slate-500 text-center bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5">
            Para habilitar este acceso en este entorno, configure <code className="font-mono text-slate-700">VITE_GOOGLE_CLIENT_ID</code> en el archivo <code className="font-mono text-slate-700">.env</code>.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      <div
        ref={containerRef}
        className={`w-full flex justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      />
      {!gsiReady && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => window.google?.accounts?.id?.prompt()}
          className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-colors shadow-2xs"
        >
          {GOOGLE_G_ICON}
          <span>Acceder con Google</span>
        </button>
      )}
    </div>
  );
};
