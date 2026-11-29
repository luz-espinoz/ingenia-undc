import React, { useState, useEffect } from 'react';
import { X, Save, UserCheck, Mail, Phone, Loader2, ShieldCheck } from 'lucide-react';
import { proyectosApi, EscuelaProfesionalItem } from '../../services/proyectosApi';
import { dbService } from '../../services/db';
import { emitAppToast } from './ToastContainer';
import { Usuario } from '../../types';

interface PerfilUsuarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  currentUser: Usuario;
}

export const PerfilUsuarioModal: React.FC<PerfilUsuarioModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  currentUser
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [escuelas, setEscuelas] = useState<EscuelaProfesionalItem[]>([]);

  const [nombres, setNombres] = useState('');
  const [apellidoPaterno, setApellidoPaterno] = useState('');
  const [apellidoMaterno, setApellidoMaterno] = useState('');
  const [email, setEmail] = useState(currentUser.email || '');
  const [celular, setCelular] = useState((currentUser as any).celular || '');
  const [orcid, setOrcid] = useState((currentUser as any).orcid || '');
  const [escuelaId, setEscuelaId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    Promise.all([
      proyectosApi.fetchPerfil().catch(() => null),
      proyectosApi.fetchCatalogos().catch(() => null)
    ]).then(([perfilRes, catRes]) => {
      if (!mounted) return;
      if (catRes?.escuelas_profesionales) {
        setEscuelas(catRes.escuelas_profesionales);
      }
      if (perfilRes?.perfil) {
        const p = perfilRes.perfil;
        setNombres(p.nombres || '');
        setApellidoPaterno(p.apellido_paterno || '');
        setApellidoMaterno(p.apellido_materno || '');
        setEmail(p.email || currentUser.email || '');
        setCelular(p.celular || '');
        setOrcid(p.orcid || '');
        setEscuelaId(p.escuela_profesional_id || '');
      } else {
        setEmail(currentUser.email || '');
        setCelular((currentUser as any).celular || '');
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await proyectosApi.actualizarPerfil({
        nombres,
        apellido_paterno: apellidoPaterno,
        apellido_materno: apellidoMaterno,
        email,
        celular,
        orcid,
        escuela_profesional_id: escuelaId || undefined
      });
      if (res.ok && res.perfil) {
        const updatedUser: Usuario & { celular?: string; orcid?: string } = {
          ...currentUser,
          email: res.perfil.email,
          escuela_profesional: res.perfil.escuela_profesional || currentUser.escuela_profesional,
          celular: res.perfil.celular,
          orcid: res.perfil.orcid
        };
        dbService.setCurrentUser(updatedUser);
      }
      emitAppToast({
        title: 'Datos actualizados',
        message: 'Su correo electrónico y celular de contacto fueron actualizados correctamente.',
        variant: 'success'
      });
      onSaved?.();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'No se pudo actualizar su perfil en el servidor.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider">Mi Perfil — Datos de Contacto</h3>
              <p className="text-[11px] text-blue-100">{currentUser.rol} • UNDC</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#0b5394]" />
            <span>Cargando datos de perfil...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Apellido Paterno *
                </label>
                <input
                  type="text"
                  required
                  value={apellidoPaterno}
                  onChange={e => setApellidoPaterno(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Apellido Materno *
                </label>
                <input
                  type="text"
                  required
                  value={apellidoMaterno}
                  onChange={e => setApellidoMaterno(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nombres *
                </label>
                <input
                  type="text"
                  required
                  value={nombres}
                  onChange={e => setNombres(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#0b5394]" />
                  <span>Celular de Contacto *</span>
                </label>
                <input
                  type="tel"
                  required
                  value={celular}
                  onChange={e => setCelular(e.target.value)}
                  placeholder="Ej. 987654321"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#0b5394]" />
                  <span>Correo Electrónico *</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {escuelas.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Escuela Profesional
                  </label>
                  <select
                    value={escuelaId}
                    onChange={e => setEscuelaId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="">-- Seleccionar --</option>
                    {escuelas.map(ep => (
                      <option key={ep.id} value={ep.id}>
                        {ep.nombre} ({ep.prefijo})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ORCID (Opcional)
                </label>
                <input
                  type="text"
                  value={orcid}
                  onChange={e => setOrcid(e.target.value)}
                  placeholder="0000-0000-0000-0000"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-900 dark:text-blue-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#0b5394] mt-0.5" />
              <span>
                Estos datos serán visibles para su Asesor, Jurado Evaluador y la Unidad de Investigación para notificaciones oficiales del trámite.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
