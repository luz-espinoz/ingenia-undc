import React, { useState } from 'react';
import {
  X,
  Lock,
  User,
  UserCheck,
  ChevronRight,
  AlertCircle,
  Download,
  UserPlus
} from 'lucide-react';
import { UndcLogo } from '../common/UndcLogo';
import { Usuario } from '../../types';
import { dbService } from '../../services/db';
import { proyectosApi, resolveBackendApiUrl } from '../../services/proyectosApi';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SolicitudUsuarioGedipiModal, GoogleAccountPrefill } from '../etapa1/SolicitudUsuarioGedipiModal';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: Usuario) => void;
  currentUser: Usuario;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  currentUser
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotFeedback, setForgotFeedback] = useState<string | null>(null);

  const [googleTramite, setGoogleTramite] = useState<{
    codigo_std: string | null;
    estado_flujo: string;
    motivo_observacion: string | null;
    cargo_pdf_url: string | null;
  } | null>(null);
  const [googleRequiere, setGoogleRequiere] = useState<GoogleAccountPrefill | null>(null);
  const [solicitudOpen, setSolicitudOpen] = useState(false);
  const [solicitudPrefill, setSolicitudPrefill] = useState<GoogleAccountPrefill | null>(null);

  const allUsers = dbService.getUsers();

  if (!isOpen && !solicitudOpen) return null;

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    setGoogleTramite(null);
    setGoogleRequiere(null);

    try {
      const apiRes = await proyectosApi.loginBackend(identifier.trim(), password);
      if (apiRes?.token && apiRes?.user) {
        sessionStorage.setItem('gedipi_auth_token', apiRes.token);
        await dbService.syncFromPostgres().catch(() => { });
        const syncedUser: Usuario = {
          ...apiRes.user,
          nombre: apiRes.user.nombre || apiRes.user.nombres_apellidos || identifier.trim()
        };
        dbService.setCurrentUser(syncedUser, apiRes.token);
        onLoginSuccess(syncedUser);
        setSubmitting(false);
        onClose();
        return;
      }
    } catch (err: any) {
      const localRes = dbService.loginByCredentials(identifier.trim(), password);
      if (localRes.user) {
        dbService.setCurrentUser(localRes.user);
        onLoginSuccess(localRes.user);
        setSubmitting(false);
        onClose();
        return;
      }
      setError(err?.message || localRes.error || 'Usuario o contraseña incorrectos.');
    }
    setSubmitting(false);
  };

  const handleQuickRoleLogin = (user: Usuario) => {
    dbService.setCurrentUser(user);
    dbService.authenticateSessionWithBackend(user).catch(() => { });
    onLoginSuccess(user);
    onClose();
  };

  const handleGoogleCredential = async (credential: string) => {
    setError('');
    setSubmitting(true);
    setGoogleTramite(null);
    setGoogleRequiere(null);
    try {
      const res = await proyectosApi.loginGoogleBackend(credential);
      if (res.status === 'AUTHENTICATED') {
        sessionStorage.setItem('gedipi_auth_token', res.token);
        await dbService.syncFromPostgres().catch(() => { });
        dbService.setCurrentUser(res.user, res.token);
        onLoginSuccess(res.user);
        onClose();
        return;
      }
      if (res.status === 'SOLICITUD_EN_TRAMITE') {
        setGoogleTramite({
          codigo_std: res.codigo_std,
          estado_flujo: res.estado_flujo,
          motivo_observacion: res.motivo_observacion,
          cargo_pdf_url: res.cargo_pdf_url
        });
        return;
      }
      if (res.status === 'REQUIERE_SOLICITUD') {
        setGoogleRequiere({
          email: res.email,
          nombre_google: res.nombre_google,
          given_name: res.given_name,
          family_name: res.family_name,
          googlePrefillToken: res.googlePrefillToken
        });
      }
    } catch (err: any) {
      setError(err?.message || 'No se pudo autenticar con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotFeedback(null);
    setError('');
    try {
      const res = await proyectosApi.recuperarPasswordBackend(forgotIdentifier.trim());
      setForgotFeedback(res.mensaje);
    } catch (err: any) {
      setError(err?.message || 'No se encontró el usuario indicado.');
    }
  };

  const getPublicCargoHref = (rawUrl?: string | null) => {
    if (!rawUrl) return null;
    const base = rawUrl.startsWith('/api/') ? `${resolveBackendApiUrl()}${rawUrl.slice(4)}` : rawUrl;
    return `${base}${base.includes('?') ? '&' : '?'}download=1`;
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
            <div className="bg-[#0b5394] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UndcLogo size="sm" />
                <div>
                  <h2 className="text-sm font-black tracking-wide uppercase">INICIAR SESIÓN</h2>
                  <p className="text-[11px] text-sky-100">Plataforma INGENIA UNDC</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
              {forgotMode ? (
                <form onSubmit={handleForgot} className="space-y-3">
                  <p className="text-slate-600">
                    Ingrese su usuario o correo electrónico para recibir indicaciones de recuperación.
                  </p>
                  {error && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">{error}</div>
                  )}
                  {forgotFeedback && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
                      {forgotFeedback}
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    value={forgotIdentifier}
                    onChange={e => setForgotIdentifier(e.target.value)}
                    placeholder="Usuario o correo electrónico"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(false);
                        setForgotFeedback(null);
                        setError('');
                      }}
                      className="flex-1 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                    >
                      Volver
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold"
                    >
                      Consultar
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* Tarjetas Google */}
                  {googleTramite && (
                    <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-black text-[#0b5394]">
                          {googleTramite.codigo_std || 'Solicitud registrada'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-blue-200 text-[#0b5394]">
                          {googleTramite.estado_flujo === 'DERIVADO_A_UI'
                            ? 'En Unidad de Investigación'
                            : googleTramite.estado_flujo === 'OBSERVADO_STD'
                              ? 'Observado en Mesa de Partes'
                              : 'En Mesa de Partes'}
                        </span>
                      </div>
                      {googleTramite.motivo_observacion && (
                        <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded p-2">
                          <strong>Observación:</strong> {googleTramite.motivo_observacion}
                        </p>
                      )}
                      {getPublicCargoHref(googleTramite.cargo_pdf_url) && (
                        <a
                          href={getPublicCargoHref(googleTramite.cargo_pdf_url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5ed7] text-white font-bold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descargar Cargo PDF</span>
                        </a>
                      )}
                    </div>
                  )}

                  {googleRequiere && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                      <p className="font-bold text-slate-900">Tu correo aún no tiene acceso en INGENIA UNDC</p>
                      <p className="text-slate-700">
                        Correo verificado: <strong>{googleRequiere.email}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSolicitudPrefill(googleRequiere);
                          onClose();
                          setSolicitudOpen(true);
                        }}
                        className="w-full py-2 rounded-lg bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Solicitar acceso por Mesa de Partes</span>
                      </button>
                    </div>
                  )}

                  {/* Formulario limpio */}
                  <form onSubmit={handleStandardLogin} autoComplete="on" className="space-y-3">
                    {error && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div>
                      <label htmlFor="gedipi-modal-username" className="block font-bold text-slate-700 mb-1">
                        Usuario o Correo
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          id="gedipi-modal-username"
                          name="username"
                          type="text"
                          autoComplete="username"
                          required
                          placeholder="Ej. MBARRIENTOSF o usuario@gmail.com"
                          value={identifier}
                          onChange={e => setIdentifier(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="gedipi-modal-password" className="block font-bold text-slate-700">
                          Contraseña
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotIdentifier(identifier);
                            setForgotMode(true);
                          }}
                          className="text-[11px] font-semibold text-[#0b5394] hover:underline"
                        >
                          Olvidé mi contraseña
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          id="gedipi-modal-password"
                          name="password"
                          type="password"
                          autoComplete="current-password"
                          required
                          placeholder="••••••••"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#0b5394]/30 focus:border-[#0b5394] outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 py-2.5 bg-[#0b5ed7] hover:bg-[#094db3] text-white font-bold rounded-lg transition-colors"
                      >
                        {submitting ? 'Verificando...' : 'Ingresar'}
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg transition-colors"
                      >
                        Cerrar
                      </button>
                    </div>
                  </form>

                  <div className="relative flex items-center justify-center">
                    <div className="border-t border-slate-200 w-full" />
                    <span className="bg-white px-2.5 text-[11px] font-semibold text-slate-400">o</span>
                  </div>

                  <GoogleSignInButton onCredential={handleGoogleCredential} disabled={submitting} />

                  {/* Selector Rápido de Rol (1 Clic) */}
                  <div className="pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#0b5394]" />
                        Cambio rápido de perfil
                      </h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                      {allUsers.map(user => {
                        const isActive = currentUser.id === user.id;
                        return (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => handleQuickRoleLogin(user)}
                            className={`p-2 rounded-lg text-left border transition-all flex items-center justify-between group ${isActive
                              ? 'border-amber-400 bg-amber-50/50'
                              : 'border-slate-200 hover:border-[#0b5394] hover:bg-slate-50'
                              }`}
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-xs font-bold text-slate-800 truncate">{user.rol}</p>
                              <p className="text-[11px] text-slate-500 truncate">{user.nombre}</p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSolicitudPrefill(null);
                        onClose();
                        setSolicitudOpen(true);
                      }}
                      className="text-xs font-bold text-[#0b5394] hover:underline"
                    >
                      ¿No tienes usuario? Solicitar acceso
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <SolicitudUsuarioGedipiModal
        isOpen={solicitudOpen}
        onClose={() => {
          setSolicitudOpen(false);
          setSolicitudPrefill(null);
        }}
        googlePrefill={solicitudPrefill}
      />
    </>
  );
};
