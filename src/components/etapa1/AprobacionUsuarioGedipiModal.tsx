import React, { useState, useEffect } from 'react';
import {
  X,
  UserCheck,
  CheckCircle,
  Mail,
  ShieldCheck,
  AlertCircle,
  Key,
  Clock,
  Sparkles
} from 'lucide-react';
import { dbService } from '../../services/db';
import { SolicitudUsuarioGEDIPI } from '../../types';

interface AprobacionUsuarioGedipiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AprobacionUsuarioGedipiModal: React.FC<AprobacionUsuarioGedipiModalProps> = ({
  isOpen,
  onClose
}) => {
  const [solicitudes, setSolicitudes] = useState<SolicitudUsuarioGEDIPI[]>([]);
  const [approvedFeedback, setApprovedFeedback] = useState<{ nombre: string; pass: string; email: string } | null>(null);

  useEffect(() => {
    const update = () => {
      setSolicitudes(dbService.getSolicitudesUsuario());
    };
    update();
    const unsub = dbService.subscribe(update);
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleAprobar = (sol: SolicitudUsuarioGEDIPI) => {
    const res = dbService.aprobarSolicitudUsuario(sol.id);
    if (res) {
      setApprovedFeedback({
        nombre: sol.tesista_nombre,
        email: sol.tesista_email,
        pass: res.pass
      });
      setTimeout(() => setApprovedFeedback(null), 6000);
    }
  };

  const pendientes = solicitudes.filter(s => s.estado === 'PENDIENTE');
  const historial = solicitudes.filter(s => s.estado !== 'PENDIENTE');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border-2 border-undc-accent/80 flex flex-col max-h-[85vh]">
        {/* Header Modal */}
        <div className="bg-undc-primary text-white p-5 flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-undc-accent text-undc-accent">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-wide">
                Bandeja de Aprobación de Usuarios GEDIPI
              </h3>
              <p className="text-xs text-white/80">
                Dirección de la Unidad de Investigación • Emisión de Credenciales de Acceso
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

        {/* Feedback Alert when approved */}
        {approvedFeedback && (
          <div className="m-4 p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-xs space-y-1 animate-in fade-in">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span>¡Usuario Creado y Acreditado Exitosamente en GEDIPI!</span>
            </div>
            <p className="text-emerald-700">
              Se ha activado la cuenta del egresado <strong>{approvedFeedback.nombre}</strong> ({approvedFeedback.email}).
            </p>
            <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-emerald-200 font-mono text-[11px] mt-2">
              <span className="text-slate-500">Contraseña Temporal Generada:</span>
              <strong className="text-undc-primary font-black bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {approvedFeedback.pass}
              </strong>
              <span className="text-[10px] text-emerald-700 ml-auto flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> Correo de notificación enviado
              </span>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {/* Solicitudes Pendientes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider text-xs flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" />
                Solicitudes Pendientes de Revisión ({pendientes.length})
              </h4>
              <span className="text-[10px] text-slate-400">Notificadas vía Correo Institucional</span>
            </div>

            {pendientes.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center text-slate-400">
                <CheckCircle className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                <p>No hay solicitudes pendientes por atender en este momento.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendientes.map(sol => (
                  <div
                    key={sol.id}
                    className="p-4 bg-amber-50/40 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{sol.tesista_nombre}</span>
                        <span className="bg-amber-100 text-amber-800 font-mono text-[10px] font-bold px-2 py-0.5 rounded">
                          DNI: {sol.tesista_dni}
                        </span>
                        <span className="bg-blue-100 text-undc-primary font-mono text-[10px] font-bold px-2 py-0.5 rounded">
                          CÓD: {sol.tesista_codigo}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        {sol.escuela_profesional} • {sol.facultad}
                      </p>
                      <p className="text-slate-500 text-[11px] flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400" /> {sol.tesista_email} • Solicitado el {sol.fecha_solicitud}
                      </p>
                      {sol.observaciones && (
                        <p className="text-[11px] text-slate-700 italic bg-white p-2 rounded border border-amber-100 mt-1">
                          "{sol.observaciones}"
                        </p>
                      )}
                    </div>

                    <div className="flex-shrink-0">
                      <button
                        onClick={() => handleAprobar(sol)}
                        className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow transition-colors flex items-center justify-center gap-1.5"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Aprobar y Crear Usuario GEDIPI</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historial Aprobados */}
          {historial.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-700 uppercase tracking-wider text-xs mb-3 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Historial de Usuarios Acreditados Recientemente
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {historial.map(sol => (
                  <div key={sol.id} className="p-3 flex items-center justify-between text-[11px] bg-slate-50/50">
                    <div>
                      <span className="font-bold text-slate-800">{sol.tesista_nombre}</span>
                      <span className="text-slate-500 ml-2">({sol.tesista_email})</span>
                      <span className="text-slate-400 block text-[10px]">{sol.escuela_profesional}</span>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
                      ACTIVO EN GEDIPI
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

