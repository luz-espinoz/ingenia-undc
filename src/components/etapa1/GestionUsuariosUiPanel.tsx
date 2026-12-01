import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  KeyRound,
  Power,
  Loader2,
  X,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Copy,
  Phone
} from 'lucide-react';
import { proyectosApi } from '../../services/proyectosApi';
import { emitAppToast } from '../common/ToastContainer';

export interface AdminUsuarioItem {
  id: string;
  username?: string;
  nombre: string;
  dni?: string;
  email: string;
  rol: string;
  facultad?: string;
  escuela_profesional?: string;
  estado_gedipi?: string;
  activo: boolean;
}

const ROLES_CREACION = [
  { value: 'Tesista', label: 'Tesista (Estudiante / Egresado)' },
  { value: 'Asesor / Coasesor', label: 'Docente (Asesor / Jurado)' },
  { value: 'Mesa de Partes (STD)', label: 'Mesa de Partes (STD)' },
  { value: 'Decanato', label: 'Decanato' },
  { value: 'Biblioteca Central', label: 'Biblioteca Central' },
  { value: 'Unidad de Investigación', label: 'Unidad de Investigación' }
];

const ESCUELAS_UNDC = [
  'Ingeniería de Sistemas',
  'Agronomía',
  'Administración',
  'Contabilidad',
  'Administración de Turismo y Hotelería'
];

export const GestionUsuariosUiPanel: React.FC<{ onUpdated?: () => void }> = ({ onUpdated }) => {
  const [usuarios, setUsuarios] = useState<AdminUsuarioItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filtroRol, setFiltroRol] = useState<'TODOS' | 'TESISTAS' | 'DOCENTES' | 'OFICINAS'>('TODOS');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal crear usuario
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{
    nombre: string;
    email: string;
    password: string;
    rolLabel: string;
  } | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    dni: '',
    email: '',
    password: '',
    rol: 'Tesista',
    facultad: 'Facultad de Ingeniería',
    escuela_profesional: 'Ingeniería de Sistemas',
    categoria: 'Asociado',
    especialidad: 'Ingeniería de Software y Sistemas'
  });

  // Modal cambiar contraseña
  const [resetTarget, setResetTarget] = useState<AdminUsuarioItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadUsuarios = useCallback(async () => {
    setLoading(true);
    try {
      const res = await proyectosApi.fetchAdminUsuarios();
      if (res?.ok && Array.isArray(res.usuarios)) {
        setUsuarios(res.usuarios);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsuarios();
  }, [loadUsuarios]);

  const usuariosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return usuarios.filter(u => {
      const esTesista = u.rol === 'Tesista';
      const esDocente = u.rol === 'Asesor / Coasesor' || u.rol === 'Jurado Evaluador';
      if (filtroRol === 'TESISTAS' && !esTesista) return false;
      if (filtroRol === 'DOCENTES' && !esDocente) return false;
      if (filtroRol === 'OFICINAS' && (esTesista || esDocente)) return false;
      if (!q) return true;
      return (
        String(u.nombre || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.dni || '').toLowerCase().includes(q) ||
        String(u.rol || '').toLowerCase().includes(q)
      );
    });
  }, [usuarios, filtroRol, search]);

  const counts = useMemo(() => {
    let tesistas = 0;
    let docentes = 0;
    let oficinas = 0;
    for (const u of usuarios) {
      if (u.rol === 'Tesista') tesistas++;
      else if (u.rol === 'Asesor / Coasesor' || u.rol === 'Jurado Evaluador') docentes++;
      else oficinas++;
    }
    return { total: usuarios.length, tesistas, docentes, oficinas };
  }, [usuarios]);

  const handleCrearUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.email.trim() || !form.password.trim()) {
      emitAppToast({
        title: 'Campos incompletos',
        message: 'Ingrese nombre completo, correo institucional y contraseña.',
        variant: 'warning'
      });
      return;
    }
    setCreating(true);
    try {
      await proyectosApi.crearAdminUsuario({
        nombre: form.nombre.trim(),
        dni: form.dni.trim() || undefined,
        email: form.email.trim().toLowerCase(),
        password: form.password.trim(),
        rol: form.rol,
        facultad: form.facultad,
        escuela_profesional: form.escuela_profesional,
        categoria: form.categoria,
        especialidad: form.especialidad
      });
      const rolDisplay = ROLES_CREACION.find(r => r.value === form.rol)?.label || form.rol;
      setCreatedCreds({
        nombre: form.nombre.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password.trim(),
        rolLabel: rolDisplay
      });
      emitAppToast({
        title: 'Usuario creado',
        message: `${form.nombre.trim()} (${form.email.trim()}) ya puede iniciar sesión.`,
        variant: 'success'
      });
      setShowCreateModal(false);
      setForm({
        nombre: '',
        dni: '',
        email: '',
        password: '',
        rol: 'Tesista',
        facultad: 'Facultad de Ingeniería',
        escuela_profesional: 'Ingeniería de Sistemas',
        categoria: 'Asociado',
        especialidad: 'Ingeniería de Software y Sistemas'
      });
      await loadUsuarios();
      onUpdated?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo crear el usuario',
        message: err?.message || 'Verifique los datos ingresados.',
        variant: 'warning'
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleEstado = async (u: AdminUsuarioItem) => {
    setBusyId(u.id);
    try {
      await proyectosApi.actualizarEstadoUsuario(u.id, !u.activo);
      emitAppToast({
        title: u.activo ? 'Cuenta desactivada' : 'Cuenta activada',
        message: `${u.nombre} ahora está ${u.activo ? 'inactivo' : 'activo'}.`,
        variant: 'info'
      });
      await loadUsuarios();
      onUpdated?.();
    } catch (err: any) {
      emitAppToast({
        title: 'No se pudo actualizar el estado',
        message: err?.message || 'Intente nuevamente.',
        variant: 'warning'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmarReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.trim().length < 6) {
      emitAppToast({
        title: 'Contraseña muy corta',
        message: 'La nueva contraseña debe tener al menos 6 caracteres.',
        variant: 'warning'
      });
      return;
    }
    setResetting(true);
    try {
      await proyectosApi.resetearPasswordUsuario(resetTarget.id, newPassword.trim());
      emitAppToast({
        title: 'Contraseña actualizada',
        message: `Se actualizó la clave de acceso para ${resetTarget.email}.`,
        variant: 'success'
      });
      setResetTarget(null);
      setNewPassword('');
    } catch (err: any) {
      emitAppToast({
        title: 'Error al cambiar clave',
        message: err?.message || 'Intente nuevamente.',
        variant: 'warning'
      });
    } finally {
      setResetting(false);
    }
  };

  const esDocenteForm = form.rol === 'Asesor / Coasesor' || form.rol === 'Jurado Evaluador';

  return (
    <div className="space-y-4">
      {createdCreds && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-extrabold text-emerald-900">Cuenta creada: {createdCreds.nombre}</p>
              <p className="text-emerald-800 mt-0.5">
                Rol: <strong>{createdCreds.rolLabel}</strong> • Correo:{' '}
                <span className="font-mono font-bold">{createdCreds.email}</span> • Clave:{' '}
                <span className="font-mono font-bold">{createdCreds.password}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedCreds(null)}
              className="text-emerald-700 hover:text-emerald-900"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const txt = [
                  'INGENIA UNDC — CREDENCIALES DE ACCESO',
                  `Usuario: ${createdCreds.nombre} (${createdCreds.rolLabel})`,
                  `Correo: ${createdCreds.email}`,
                  `Contraseña: ${createdCreds.password}`
                ].join('\n');
                navigator.clipboard?.writeText(txt).catch(() => {});
                emitAppToast({ title: 'Credenciales copiadas', message: createdCreds.email, variant: 'success' });
              }}
              className="px-3 py-1.5 rounded-lg bg-[#0b5394] hover:bg-[#083e70] text-white font-bold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar credenciales</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const msg = [
                  `Hola ${createdCreds.nombre}, se creó tu cuenta en la Plataforma INGENIA UNDC (${createdCreds.rolLabel}):`,
                  `• Correo: ${createdCreds.email}`,
                  `• Contraseña: ${createdCreds.password}`
                ].join('\n');
                window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Enviar por WhatsApp</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          {(
            [
              { id: 'TODOS', label: `Todos (${counts.total})` },
              { id: 'TESISTAS', label: `Tesistas (${counts.tesistas})` },
              { id: 'DOCENTES', label: `Docentes (${counts.docentes})` },
              { id: 'OFICINAS', label: `Oficinas (${counts.oficinas})` }
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltroRol(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filtroRol === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar nombre, correo o DNI..."
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0b5394]"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadUsuarios()}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600"
            title="Actualizar lista"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>Nuevo Usuario</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-bold">Usuario</th>
              <th className="py-3 px-4 font-bold">Rol</th>
              <th className="py-3 px-4 font-bold">Escuela / Facultad</th>
              <th className="py-3 px-4 font-bold">Estado</th>
              <th className="py-3 px-4 font-bold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && usuarios.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-[#0b5394]" />
                  Cargando usuarios...
                </td>
              </tr>
            ) : usuariosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No se encontraron usuarios con el filtro actual.
                </td>
              </tr>
            ) : (
              usuariosFiltrados.map(u => {
                const rolLabel =
                  u.rol === 'Asesor / Coasesor' || u.rol === 'Jurado Evaluador'
                    ? 'Docente (Asesor / Jurado)'
                    : u.rol;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{u.nombre}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {u.email}
                        {u.dni ? ` • DNI ${u.dni}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          u.rol === 'Tesista'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : u.rol === 'Asesor / Coasesor' || u.rol === 'Jurado Evaluador'
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {rolLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {u.escuela_profesional || u.facultad || 'UNDC'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          u.activo
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
                          title="Restablecer contraseña"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#0b5394]" />
                          <span>Clave</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void handleToggleEstado(u)}
                          className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 disabled:opacity-50 ${
                            u.activo
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{u.activo ? 'Desactivar' : 'Activar'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL CREAR NUEVO USUARIO */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <h3 className="font-extrabold text-sm">Crear Nuevo Usuario</h3>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCrearUsuario} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej. Bach. Ana Lucía Torres Quispe o Dr. Juan Pérez"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Correo institucional *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="usuario@undc.edu.pe"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">DNI</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={form.dni}
                    onChange={e => setForm(f => ({ ...f, dni: e.target.value }))}
                    placeholder="8 dígitos"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Rol del usuario *</label>
                  <select
                    value={form.rol}
                    onChange={e => setForm(f => ({ ...f, rol: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {ROLES_CREACION.map(r => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Contraseña inicial *</label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Escuela Profesional</label>
                <select
                  value={form.escuela_profesional}
                  onChange={e => setForm(f => ({ ...f, escuela_profesional: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {ESCUELAS_UNDC.map(esc => (
                    <option key={esc} value={esc}>
                      {esc}
                    </option>
                  ))}
                </select>
              </div>

              {esDocenteForm && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800">
                  <div>
                    <label className="block font-bold text-indigo-900 dark:text-indigo-200 mb-1">Categoría docente</label>
                    <select
                      value={form.categoria}
                      onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white dark:bg-slate-800"
                    >
                      <option value="Principal">Principal</option>
                      <option value="Asociado">Asociado</option>
                      <option value="Auxiliar">Auxiliar</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-indigo-900 dark:text-indigo-200 mb-1">Especialidad</label>
                    <input
                      type="text"
                      value={form.especialidad}
                      onChange={e => setForm(f => ({ ...f, especialidad: e.target.value }))}
                      placeholder="Ej. Inteligencia Artificial"
                      className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Crear usuario</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RESTABLECER CONTRASEÑA */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0b5394] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                <h3 className="font-extrabold text-sm">Cambiar contraseña</h3>
              </div>
              <button type="button" onClick={() => setResetTarget(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmarReset} className="p-5 space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Usuario: <strong className="text-slate-900 dark:text-white">{resetTarget.nombre}</strong> ({resetTarget.email})
              </p>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Nueva contraseña *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="px-4 py-2 rounded-xl bg-[#0b5394] hover:bg-[#083e70] disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
                >
                  {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  <span>Guardar clave</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
