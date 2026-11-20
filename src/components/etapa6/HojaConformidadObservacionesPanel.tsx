import React, { useState } from 'react';
import {
  FileCheck,
  CheckCircle,
  Eye,
  Send,
  ShieldCheck,
  Award,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface HojaConformidadObservacionesPanelProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const HojaConformidadObservacionesPanel: React.FC<HojaConformidadObservacionesPanelProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const [comentarios, setComentarios] = useState<string>(
    expediente.hoja_conformidad_data?.comentarios ||
      'Se deja constancia de que el graduando ha incorporado a satisfacción del Jurado Evaluador la totalidad de sugerencias metodológicas y de redacción vertidas durante la defensa pública. Se autoriza el pase formal a Biblioteca Central para el depósito en el Repositorio Institucional.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoFirmarHoja = validarPermisoYPrecondicion('E6_FIRMAR_HOJA_CONFORMIDAD', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const yaFirmada =
    Boolean(expediente.hoja_conformidad_data?.firmada) ||
    Boolean(sustentacion?.hoja_conformidad_firmada) ||
    expediente.etapa_actual >= 7;

  const terna = expediente.acta_comite_data || {
    presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
    secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
    vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
  };

  const handleFirmarHojaConformidad = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoFirmarHoja.permitido) {
      alert(permisoFirmarHoja.motivo);
      return;
    }
    setIsSubmitting(true);

    setTimeout(() => {
      try {
        dbService.firmarHojaConformidadJurados(expediente.id, comentarios);
        setMensajeExito(
          '¡Hoja de Conformidad de Levantamiento de Observaciones suscrita digitalmente por el Jurado Evaluador!'
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <FileCheck className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 6.2
              </span>
              <span className="text-xs text-blue-200">
                Rol: Jurado Evaluador / Tesista • Post-Sustentación
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Hoja de Conformidad y Levantamiento de Observaciones de Sustentación
            </h3>
          </div>
        </div>

        {yaFirmada && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Conformidad Final Suscrita
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de Conformidad del Jurado */}
        <div className="bg-emerald-50/70 border-2 border-emerald-300 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Validación de la Versión Definitiva Empastada y Digital de la Tesis</span>
          </div>
          <p className="text-xs text-emerald-950 leading-relaxed">
            De acuerdo con el Art. 68 del Reglamento General de Grados y Títulos de la UNDC, los miembros del Jurado Evaluador suscriben la Hoja de Conformidad certificando que el egresado ha cumplido con levantar todas las observaciones formuladas durante el acto de defensa pública.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">PRESIDENTE:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.presidente.nombre}</p>
              <span className="text-[10px] text-emerald-700 font-semibold">✓ Firma Digital Validada</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">SECRETARIO:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.secretario.nombre}</p>
              <span className="text-[10px] text-emerald-700 font-semibold">✓ Firma Digital Validada</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">VOCAL:</span>
              <p className="font-bold text-slate-900 truncate mt-0.5">{terna.vocal.nombre}</p>
              <span className="text-[10px] text-emerald-700 font-semibold">✓ Firma Digital Validada</span>
            </div>
          </div>
        </div>

        {/* Formulario de Hoja de Conformidad */}
        <form onSubmit={handleFirmarHojaConformidad} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Declaración y Dictamen Final del Jurado Evaluador:
            </label>
            <textarea
              value={comentarios}
              onChange={e => setComentarios(e.target.value)}
              rows={3}
              disabled={yaFirmada}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary bg-white disabled:bg-slate-100"
              required
            />
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaFirmada && !permisoFirmarHoja.permitido && (
            <CandadoAccionAlert permiso={permisoFirmarHoja} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Hoja de Conformidad Oficial</span>
            </button>

            {!yaFirmada ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoFirmarHoja.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Firmando digitalmente...'
                    : 'Suscribir Hoja de Conformidad Final (Jurados)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 6.3: Cierre y Pase a Repositorio</span>
                <span className="text-undc-accent">→</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Visor de Hoja de Conformidad */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="HOJA_CONFORMIDAD"
          data={{
            codigo_std: expediente.codigo_std,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            comentarios: comentarios,
            presidente_nombre: terna.presidente.nombre
          }}
        />
      )}
    </div>
  );
};

