import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Mail,
  Send,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Building,
  GraduationCap
} from 'lucide-react';
import { dbService } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC } from '../../data/undcCatalogos';

interface SolicitudUsuarioGedipiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SolicitudUsuarioGedipiModal: React.FC<SolicitudUsuarioGedipiModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [nombre, setNombre] = useState('Bach. José Fernando Quispe Caycho');
  const [email, setEmail] = useState('jose.quispe@undc.edu.pe');
  const [dni, setDni] = useState('72345678');
  const [codigo, setCodigo] = useState('202020581');
  const [facultad, setFacultad] = useState('Facultad de Ingeniería');
  const [escuela, setEscuela] = useState('Ingeniería de Sistemas e Informática');
  const [observaciones, setObservaciones] = useState('Egresado con plan de estudios culminado. Solicito acceso a GEDIPI para iniciar el trámite de designación de asesor en la Etapa 1.');
  const [enviado, setEnviado] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim()) return;

    dbService.crearSolicitudUsuario({
      tesista_nombre: nombre,
      tesista_email: email,
      tesista_dni: dni,
      tesista_codigo: codigo,
      facultad,
      escuela_profesional: escuela,
      observaciones
    });

    setEnviado(true);
    setTimeout(() => {
      setEnviado(false);
      onClose();
      if (onSuccess) onSuccess();
    }, 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border-2 border-undc-accent/80 flex flex-col">
        {/* Header Modal */}
        <div className="bg-undc-primary text-white p-5 flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-undc-accent text-undc-accent">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-wide">
                Actividad 1.1: Solicitud de Creación de Usuario GEDIPI
              </h3>
              <p className="text-xs text-white/80">
                Egresado Tesista ➔ Unidad de Investigación • Notificación por Correo
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">
          {enviado ? (
            <div className="p-6 text-center space-y-3 bg-emerald-50 rounded-xl border border-emerald-300">
              <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto animate-bounce" />
              <h4 className="text-base font-bold text-emerald-900">
                ¡Solicitud de Usuario Enviada con Éxito!
              </h4>
              <p className="text-xs text-emerald-800 leading-relaxed max-w-md mx-auto">
                Se ha generado la solicitud formal y se ha enviado una notificación por <strong>Correo Electrónico Institucional</strong> a la <strong>Dra. Elizabeth Ramos Huamán</strong> (Directora de la Unidad de Investigación).
              </p>
              <div className="text-[11px] text-slate-500 font-mono bg-white p-2 rounded border border-slate-200">
                Estado: PENDIENTE DE APROBACIÓN POR UNIDAD DE INVESTIGACIÓN
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-slate-700 leading-relaxed">
                <span className="font-bold text-undc-primary block mb-0.5">Requisito Previo Etapa 1:</span>
                Para iniciar el proceso de titulación, todo egresado de la UNDC debe solicitar la activación de su cuenta GEDIPI ante la Unidad de Investigación para habilitar el registro de su proyecto y el seguimiento en línea.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Apellidos y Nombres Completos (según DNI):
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-undc-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Correo Institucional (@undc.edu.pe):
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-undc-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Número de DNI:
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={dni}
                    onChange={e => setDni(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-undc-primary outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Código de Matrícula Universitario:
                  </label>
                  <input
                    type="text"
                    required
                    value={codigo}
                    onChange={e => setCodigo(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-undc-primary outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Facultad / Escuela de Posgrado:
                  </label>
                  <select
                    value={facultad}
                    onChange={e => setFacultad(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Facultad de Ingeniería">Facultad de Ingeniería</option>
                    <option value="Facultad de Ciencias Empresariales">Facultad de Ciencias Empresariales</option>
                    <option value="Facultad de Ciencias Agrarias">Facultad de Ciencias Agrarias</option>
                    <option value="Facultad de Derecho y Ciencia Política">Facultad de Derecho y Ciencia Política</option>
                    <option value="Escuela de Posgrado UNDC">Escuela de Posgrado UNDC</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Escuela Profesional / Programa (6 Escuelas + Posgrado):
                  </label>
                  <select
                    value={escuela}
                    onChange={e => {
                      const sel = ESCUELAS_Y_PROGRAMAS_UNDC.find(p => p.nombre === e.target.value);
                      setEscuela(e.target.value);
                      if (sel) setFacultad(sel.facultad);
                    }}
                    className="w-full p-2.5 border border-slate-300 rounded-lg bg-white"
                  >
                    {ESCUELAS_Y_PROGRAMAS_UNDC.map(ep => (
                      <option key={ep.id} value={ep.nombre}>
                        {ep.nombre} ({ep.nivel})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Fundamentación / Observaciones:
                  </label>
                  <textarea
                    rows={2}
                    value={observaciones}
                    onChange={e => setObservaciones(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg shadow transition-colors flex items-center gap-2"
                >
                  <Send className="w-4 h-4 text-undc-accent" />
                  <span>Enviar Solicitud por Correo a la Unidad</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

