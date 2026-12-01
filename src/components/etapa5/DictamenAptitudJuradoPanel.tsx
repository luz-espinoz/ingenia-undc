import React, { useState } from 'react';
import {
  UserCheck,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Clock,
  MapPin,
  Send,
  Mail,
  FileText,
  FileCheck,
  ShieldCheck,
  Award,
  Eye,
  Download,
  Upload
} from 'lucide-react';
import { ExpedienteTitulacion, SustentacionesYCierre, Usuario } from '../../types';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface DictamenAptitudJuradoPanelProps {
  expediente: ExpedienteTitulacion;
  sustentacion?: SustentacionesYCierre;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const DictamenAptitudJuradoPanel: React.FC<DictamenAptitudJuradoPanelProps> = ({
  expediente,
  sustentacion,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  const cargoAsignadoUsuario =
    currentUser.rol === 'Jurado Evaluador'
      ? dbService.obtenerCargoJuradoUsuario(currentUser, expediente)
      : null;

  const [cargoActivo, setCargoActivo] = useState<'Presidente' | 'Secretario' | 'Vocal'>(
    cargoAsignadoUsuario && cargoAsignadoUsuario !== 'Accesitario' ? cargoAsignadoUsuario : 'Presidente'
  );

  React.useEffect(() => {
    if (cargoAsignadoUsuario && cargoAsignadoUsuario !== 'Accesitario') {
      setCargoActivo(cargoAsignadoUsuario);
    }
  }, [cargoAsignadoUsuario, expediente.id]);
  const [resultadoAptitud, setResultadoAptitud] = useState<'APTO' | 'NO_APTO'>('APTO');

  // Campos para fijar fecha y lugar de defensa si es APTO
  const [fechaDefensa, setFechaDefensa] = useState(
    sustentacion?.fecha_defensa || '2026-11-28'
  );
  const [horaDefensa, setHoraDefensa] = useState(
    sustentacion?.hora_defensa || '10:00'
  );
  const [lugarDefensa, setLugarDefensa] = useState(
    sustentacion?.lugar_defensa || 'Auditorio de la Facultad de Ingeniería — Sede San Vicente'
  );
  const [modalidad, setModalidad] = useState<'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA'>('PRESENCIAL');

  const [observaciones, setObservaciones] = useState('');
  const [descargoSubsanacion, setDescargoSubsanacion] = useState('');
  const [archivoSubsanado, setArchivoSubsanado] = useState('');
  const [archivoSubsanadoFile, setArchivoSubsanadoFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoAptitud = validarPermisoYPrecondicion('E5_DICTAMINAR_APTITUD_JURADO', currentUser.rol, expediente, {
    sust: sustentacion
  });
  const permisoSubsanarFinal = validarPermisoYPrecondicion('E5_SUBSANAR_INFORME_FINAL', currentUser.rol, expediente, {
    sust: sustentacion
  });

  const estaApto = sustentacion?.aptitud_jurado === 'APTO';
  const estaObservado = sustentacion?.aptitud_jurado === 'NO_APTO';

  const terna = expediente.acta_comite_data || {
    presidente: { nombre: 'Dr. Roberto Carlos Flores Díaz' },
    secretario: { nombre: 'Mg. Ana Belén Solano Vera' },
    vocal: { nombre: 'Dr. Jorge Luis Carrión Prado' }
  };

  const handleEmitirDictamen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoAptitud.permitido) {
      alert(permisoAptitud.motivo);
      return;
    }
    setIsSubmitting(true);

    const esApto = resultadoAptitud === 'APTO';

    setTimeout(() => {
      try {
        dbService.dictaminarAptitudJurado(
          expediente.id,
          cargoActivo,
          esApto,
          esApto
            ? {
                fecha: fechaDefensa,
                hora: horaDefensa,
                lugar: lugarDefensa,
                modalidad: modalidad
              }
            : undefined,
          esApto ? undefined : observaciones || 'Se requiere precisar la discusión de resultados y ajustar anexos.'
        );
        setMensajeExito(
          esApto
            ? `¡Dictamen emitido! Tesis declarada APTA PARA SUSTENTAR. Notificación enviada por Correo Electrónico a la Unidad de Investigación con propuesta de fecha: ${fechaDefensa} a las ${horaDefensa}.`
            : `Dictamen emitido con OBSERVACIONES. Pliego remitido por Correo Electrónico al tesista.`
        );
        onRefresh();
      } catch (err: any) {
        alert(err.message);
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  const handleSubsanarTesista = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoSubsanarFinal.permitido) {
      alert(permisoSubsanarFinal.motivo);
      return;
    }
    if (!archivoSubsanadoFile) {
      alert('Debe seleccionar el archivo PDF subsanado real (.pdf) de su Informe Final.');
      return;
    }
    setIsSubmitting(true);
    try {
      const up = await dbService.subirArchivoRealServidor({
        file: archivoSubsanadoFile,
        filename: archivoSubsanadoFile.name,
        expedienteId: expediente.id,
        categoria: 'INFORME_FINAL_SUBSANADO_ETAPA5',
        skipExpedienteUpdate: true
      });
      if (!up.ok || !up.url) {
        alert(up.error || 'No se pudo cargar el archivo PDF subsanado en el servidor.');
        return;
      }
      dbService.subsanarInformeFinalTesista(
        expediente.id,
        up.originalName || archivoSubsanadoFile.name,
        descargoSubsanacion || 'Se absolvieron todas las observaciones de formato y discusión de resultados.',
        up.url,
        up.hashSha256
      );
      setArchivoSubsanadoFile(null);
      setMensajeExito('¡Subsanación registrada con PDF real! Jurados han validado la corrección.');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <UserCheck className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 5.2
              </span>
              <span className="text-xs text-blue-200">
                Rol: Jurado Evaluador • Recurso: Correo Electrónico / INGENIA UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Dictaminar Aptitud de la Tesis y Proponer Fecha de Defensa Pública
            </h3>
          </div>
        </div>

        {estaApto ? (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Tesis Declarada APTA
          </span>
        ) : estaObservado ? (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            Con Observaciones
          </span>
        ) : null}
      </div>

      <div className="p-6 space-y-6">
        {/* Documento del Informe Final a Evaluar */}
        <div className="border border-blue-200 bg-blue-50/50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-undc-primary text-white rounded-lg shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">
                {isRealPdfUrl(expediente.informe_final_url)
                  ? expediente.informe_final_nombre ||
                    getPdfDisplayName(expediente.informe_final_url, `Informe_Final_${expediente.codigo_std}.pdf`)
                  : 'Pendiente de carga de Informe Final PDF'}
              </p>
              <p className="text-[11px] text-slate-500">
                Revise el documento PDF original antes de emitir su dictamen de aptitud.
              </p>
            </div>
          </div>
          {isRealPdfUrl(expediente.informe_final_url) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void openRealPdfInNewTab(expediente.informe_final_url)}
                className="px-3 py-1.5 bg-white border border-undc-primary text-undc-primary hover:bg-undc-primary hover:text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver PDF</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void downloadRealPdf(
                    expediente.informe_final_url,
                    expediente.informe_final_nombre || `Informe_Final_${expediente.codigo_std}.pdf`
                  )
                }
                className="px-3 py-1.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* Selector de Miembro del Jurado */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wide block">
            Dictaminar como Miembro de la Mesa Evaluadora:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['Presidente', 'Secretario', 'Vocal'] as const).map(cargo => {
              const isSelected = cargoActivo === cargo;
              const nombre =
                cargo === 'Presidente'
                  ? terna.presidente.nombre
                  : cargo === 'Secretario'
                  ? terna.secretario.nombre
                  : terna.vocal.nombre;

              const bloqueadoPorIdentidad =
                currentUser.rol === 'Jurado Evaluador' &&
                cargoAsignadoUsuario !== cargo;

              return (
                <button
                  key={cargo}
                  type="button"
                  disabled={bloqueadoPorIdentidad}
                  onClick={() => {
                    if (!bloqueadoPorIdentidad) setCargoActivo(cargo);
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-undc-primary bg-blue-50/70 shadow-sm ring-2 ring-undc-primary/20'
                      : bloqueadoPorIdentidad
                      ? 'border-slate-200 bg-slate-100/70 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-undc-primary block">
                    {cargo}
                  </span>
                  <p className="font-bold text-xs text-slate-900 truncate mt-0.5">{nombre}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Formulario de Dictamen */}
        <form onSubmit={handleEmitirDictamen} className="space-y-5">
          {/* Elección de Sentido */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase">
              Resultado de la Evaluación de la Tesis:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                  resultadoAptitud === 'APTO'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="resultado-aptitud"
                  value="APTO"
                  checked={resultadoAptitud === 'APTO'}
                  onChange={() => setResultadoAptitud('APTO')}
                  className="hidden"
                />
                <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="font-bold text-xs block">Declarar Tesis APTA</span>
                  <span className="text-[10px] text-slate-500">
                    Aprobado para fijar fecha de sustentación pública
                  </span>
                </div>
              </label>

              <label
                className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-all ${
                  resultadoAptitud === 'NO_APTO'
                    ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="resultado-aptitud"
                  value="NO_APTO"
                  checked={resultadoAptitud === 'NO_APTO'}
                  onChange={() => setResultadoAptitud('NO_APTO')}
                  className="hidden"
                />
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <span className="font-bold text-xs block">Con Observaciones (No Apta aún)</span>
                  <span className="text-[10px] text-slate-500">
                    Requiere subsanación previa del tesista
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Si es APTO: Campos para Fecha, Hora, Lugar y Modalidad */}
          {resultadoAptitud === 'APTO' ? (
            <div className="bg-emerald-50/60 border border-emerald-300 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wide border-b border-emerald-200 pb-2">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>Propuesta de Programación de la Defensa Pública:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Fecha de Sustentación:
                  </label>
                  <input
                    type="date"
                    value={fechaDefensa}
                    onChange={e => setFechaDefensa(e.target.value)}
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-undc-primary font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Hora Exacta:
                  </label>
                  <input
                    type="time"
                    value={horaDefensa}
                    onChange={e => setHoraDefensa(e.target.value)}
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-undc-primary font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Modalidad del Acto:
                  </label>
                  <select
                    value={modalidad}
                    onChange={e => setModalidad(e.target.value as any)}
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-undc-primary font-medium"
                  >
                    <option value="PRESENCIAL">PRESENCIAL (Sede San Vicente)</option>
                    <option value="HIBRIDA">HÍBRIDA (Presencial + Teams)</option>
                    <option value="VIRTUAL">VIRTUAL (Microsoft Teams UNDC)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Lugar o Recinto Universitario / Enlace Virtual:
                </label>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={lugarDefensa}
                    onChange={e => setLugarDefensa(e.target.value)}
                    className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-undc-primary font-medium"
                    required
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Si tiene observaciones: Registro del pliego */
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 space-y-3">
              <label className="block text-xs font-bold text-amber-950 uppercase tracking-wide">
                Pliego de Observaciones y Ajustes Requeridos:
              </label>
              <textarea
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                rows={3}
                placeholder="Especifique con precisión las correcciones metodológicas, estadísticas o de formato que el tesista debe subsanar..."
                className="w-full text-xs p-3 border border-amber-300 rounded-xl bg-white focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
          )}

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!permisoAptitud.permitido && <CandadoAccionAlert permiso={permisoAptitud} />}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-undc-primary" />
              El dictamen se enviará formalmente por Correo Electrónico a la Unidad de Investigación.
            </span>

            <button
              type="submit"
              disabled={isSubmitting || !permisoAptitud.permitido}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>
                {isSubmitting
                  ? 'Remitiendo dictamen por correo...'
                  : `Emitir Dictamen como ${cargoActivo}`}
              </span>
            </button>
          </div>
        </form>

        {/* Panel de Subsanación en caso de que esté observado */}
        {estaObservado && (
          <form onSubmit={handleSubsanarTesista} className="border-t-2 border-amber-300 pt-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wide">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Módulo de Subsanación de Tesis (Rol: Tesista):</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Descargo y Detalle de Correcciones Efectuadas:
              </label>
              <textarea
                value={descargoSubsanacion}
                onChange={e => setDescargoSubsanacion(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary"
                placeholder="Indique cómo subsanó las observaciones de los jurados..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Archivo PDF de Tesis Subsanada (.pdf) *:
              </label>
              <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700">
                <Upload className="w-3.5 h-3.5" />
                <span>{archivoSubsanado || 'Seleccionar PDF Subsanado'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0] || null;
                    setArchivoSubsanadoFile(f);
                    if (f) setArchivoSubsanado(f.name);
                  }}
                />
              </label>
            </div>

            {!permisoSubsanarFinal.permitido && <CandadoAccionAlert permiso={permisoSubsanarFinal} />}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || !permisoSubsanarFinal.permitido || !archivoSubsanadoFile}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                Registrar Tesis Subsanada y Solicitar Conformidad
              </button>
            </div>
          </form>
        )}

        {/* Botón para avanzar si ya está declarado APTO */}
        {estaApto && (
          <div className="flex justify-end pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onAdvance}
              className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
            >
              <span>Avanzar a Actividad 5.3: Validación de Pago de Tasas (TUPA)</span>
              <span className="text-undc-accent">→</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

