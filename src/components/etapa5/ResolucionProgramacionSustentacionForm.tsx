import React, { useState } from 'react';
import {
  Award,
  FileCheck,
  Eye,
  Send,
  CheckCircle,
  Building,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario, ResolucionDecanalData } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ResolucionProgramacionSustentacionFormProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvanceToEtapa6: () => void;
}

export const ResolucionProgramacionSustentacionForm: React.FC<ResolucionProgramacionSustentacionFormProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvanceToEtapa6
}) => {
  const [numeroResolucion, setNumeroResolucion] = useState(
    expediente.resolucion_sustentacion_data?.numero_resolucion ||
      sustentacion?.resolucion_sustentacion ||
      `RD-N°-${Math.floor(Math.random() * 200 + 600)}-2026-UNDC/FIA`
  );

  const [fechaDefensa, setFechaDefensa] = useState(
    sustentacion?.fecha_defensa || '28 de Noviembre de 2026'
  );
  const [horaDefensa, setHoraDefensa] = useState(
    sustentacion?.hora_defensa || '10:00 AM'
  );
  const [lugarDefensa, setLugarDefensa] = useState(
    sustentacion?.lugar_defensa || 'Auditorio de la Facultad de Ingeniería — Sede San Vicente'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoEmitirRDSust = validarPermisoYPrecondicion('E5_EMITIR_RD_SUSTENTACION', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const permisoPasarEtapa6 = validarPermisoYPrecondicion('E5_NOTIFICAR_PASE_ETAPA6', currentUser.rol, expediente, {
    sust: sustentacion
  });

  const yaEmitida =
    Boolean(expediente.resolucion_sustentacion_data) ||
    Boolean(expediente.resolucion_sustentacion_nro) ||
    Boolean(sustentacion?.resolucion_sustentacion) ||
    expediente.etapa_actual >= 6;

  const terna = expediente.acta_comite_data || {
    presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
    secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
    vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
  };

  const handleEmitirResolucion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoEmitirRDSust.permitido) {
      alert(permisoEmitirRDSust.motivo);
      return;
    }
    setIsSubmitting(true);

    const resolucionData: ResolucionDecanalData = {
      numero_resolucion: numeroResolucion,
      tipo: 'SUSTENTACION',
      fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
      visto: `El Dictamen de Aptitud unánime emitido por el Jurado Evaluador y el comprobante de pago de derechos de sustentación según TUPA N° 401 del egresado ${expediente.tesista_nombre} (Expediente STD-${expediente.codigo_std}).`,
      considerando: [
        'Que, mediante Ley N° 29488 se crea la Universidad Nacional de Cañete, con personería jurídica y autonomía normativa;',
        'Que, la Comisión Dictaminadora ha declarado unánimemente APTA la tesis para su defensa pública;',
        'Que, se ha verificado el cumplimiento de pago de tasas universitarias y requisitos del Reglamento General de Grados y Títulos.'
      ],
      se_resuelve: [
        `AUTORIZAR la sustentación pública de la tesis presentada por ${expediente.tesista_nombre} para optar el Título Profesional en la Escuela Profesional de ${expediente.escuela_profesional}.`,
        `FIJAR como fecha y lugar para el acto solemne el día ${fechaDefensa} a las ${horaDefensa} en el ${lugarDefensa}.`,
        `RATIFICAR la mesa directiva del Jurado Evaluador: Presidente: ${terna.presidente.nombre}, Secretario: ${terna.secretario.nombre}, Vocal: ${terna.vocal.nombre}.`
      ],
      firma_decano: 'Dr. Fernando Morales Bustamante (Decano)',
      firma_secretario_academico: 'Dr. Andrés Mendoza Chumpitaz (Secretario Académico)',
      qr_autenticacion: `QR-UNDC-SUST-${numeroResolucion}`
    };

    setTimeout(() => {
      try {
        dbService.emitirResolucionSustentacionDecanato(expediente.id, resolucionData);
        setMensajeExito(
          `¡Resolución Decanal ${numeroResolucion} emitida y firmada digitalmente con éxito!`
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  const handleNotificarCitacionYPasarEtapa6 = () => {
    if (!permisoPasarEtapa6.permitido) {
      alert(permisoPasarEtapa6.motivo);
      return;
    }
    try {
      dbService.notificarCitacionProtocolarYPasarEtapa6(expediente.id);
      onAdvanceToEtapa6();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Award className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 5.4
              </span>
              <span className="text-xs text-blue-200">Rol: Decanato • Resolución Decanal</span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Resolución Decanal de Autorización y Fijación de Sustentación
            </h3>
          </div>
        </div>

        {yaEmitida && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Resolución Oficial Emitida
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Cuadro de Datos de la Sustentación */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">FECHA Y HORA:</span>
            <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-undc-primary" /> {fechaDefensa}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> {horaDefensa}
            </p>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs sm:col-span-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">LUGAR Y RECINTO:</span>
            <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-undc-accent" /> {lugarDefensa}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Jurados: Pres. {terna.presidente.nombre} • Sec. {terna.secretario.nombre} • Voc. {terna.vocal.nombre}
            </p>
          </div>
        </div>

        {/* Formulario de Emisión */}
        <form onSubmit={handleEmitirResolucion} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número de Resolución Decanal:
              </label>
              <input
                type="text"
                value={numeroResolucion}
                onChange={e => setNumeroResolucion(e.target.value)}
                disabled={yaEmitida}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl font-mono font-bold bg-white focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Autoridad que Suscribe:
              </label>
              <input
                type="text"
                value="Dr. Fernando Morales Bustamante (Decano)"
                disabled
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-slate-100 text-slate-700 font-medium"
              />
            </div>
          </div>

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaEmitida && !permisoEmitirRDSust.permitido && (
            <CandadoAccionAlert permiso={permisoEmitirRDSust} />
          )}
          {yaEmitida && expediente.etapa_actual < 6 && !permisoPasarEtapa6.permitido && (
            <CandadoAccionAlert permiso={permisoPasarEtapa6} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Resolución Decanal</span>
            </button>

            {!yaEmitida ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoEmitirRDSust.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileCheck className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting
                    ? 'Emitiendo y firmando con QR...'
                    : 'Emitir Resolución Decanal de Sustentación'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={expediente.etapa_actual < 6 && !permisoPasarEtapa6.permitido}
                onClick={handleNotificarCitacionYPasarEtapa6}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Notificar Cédulas de Citación y Pasar a Etapa 6 (Sustentación)</span>
                <ArrowRight className="w-4 h-4 text-undc-accent" />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Visor de Resolución */}
      {showDocModal && (
        <DocumentViewerModal
          isOpen={showDocModal}
          onClose={() => setShowDocModal(false)}
          tipo="RESOLUCION_SUSTENTACION"
          data={{
            codigo_std: expediente.codigo_std,
            numero_resolucion: numeroResolucion,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            escuela: expediente.escuela_profesional,
            fecha_defensa: fechaDefensa,
            hora_defensa: horaDefensa,
            lugar_defensa: lugarDefensa,
            modalidad_defensa: 'PRESENCIAL',
            presidente: terna.presidente.nombre,
            secretario: terna.secretario.nombre,
            vocal: terna.vocal.nombre,
            fecha_emision: new Date().toLocaleDateString('es-PE')
          }}
        />
      )}
    </div>
  );
};

