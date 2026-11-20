import React, { useState } from 'react';
import {
  Users,
  ShieldAlert,
  ShieldCheck,
  CheckCircle,
  FileText,
  Eye,
  Send,
  AlertTriangle,
  Award,
  BookOpen
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ActaComiteData } from '../../types';
import { CATALOGO_DOCENTES_UNDC, DocenteInvestigador } from '../../data/docentesCatalog';
import { dbService, validarPermisoYPrecondicion } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface SesionComiteTernaFormProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onRefresh: () => void;
  onAdvance: () => void;
}

export const SesionComiteTernaForm: React.FC<SesionComiteTernaFormProps> = ({
  expediente,
  currentUser,
  onRefresh,
  onAdvance
}) => {
  // Lista de docentes disponibles excluyendo o identificando al Asesor
  const docentes = CATALOGO_DOCENTES_UNDC;

  // Docentes por defecto sugeridos de la base
  const defaultPresidente = docentes.find(d => d.id === 'doc-002') || docentes[1];
  const defaultSecretario = docentes.find(d => d.id === 'doc-003') || docentes[2];
  const defaultVocal = docentes.find(d => d.id === 'doc-004') || docentes[3];
  const defaultAccesitario = docentes.find(d => d.id === 'doc-005') || docentes[4];

  const [presidenteId, setPresidenteId] = useState<string>(
    expediente.acta_comite_data?.presidente?.id || defaultPresidente.id
  );
  const [secretarioId, setSecretarioId] = useState<string>(
    expediente.acta_comite_data?.secretario?.id || defaultSecretario.id
  );
  const [vocalId, setVocalId] = useState<string>(
    expediente.acta_comite_data?.vocal?.id || defaultVocal.id
  );
  const [accesitarioId, setAccesitarioId] = useState<string>(
    expediente.acta_comite_data?.accesitario?.id || defaultAccesitario.id
  );

  const [numeroActa, setNumeroActa] = useState(
    expediente.acta_comite_data?.numero_acta || `ACTA-CI-2026-0${Math.floor(Math.random() * 80 + 10)}`
  );
  const [acuerdo, setAcuerdo] = useState(
    expediente.acta_comite_data?.acuerdo ||
      'Se verificó que los docentes propuestos cuentan con la categoría ordinaria reglamentaria, registro Renacyt y no presentan causales de incompatibilidad ni parentesco con el tesista. Se aprueba elevar la terna al Decanato para la oficialización de la comisión evaluadora.'
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorIncompatibilidad, setErrorIncompatibilidad] = useState('');
  const [showActaModal, setShowActaModal] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const permisoProponer = validarPermisoYPrecondicion('E2_PROPONER_TERNA_COMITE', currentUser.rol, expediente);
  const yaSesionado =
    Boolean(expediente.acta_comite_data) ||
    expediente.subactividad_etapa2 === 'RESOLUCION_DECANATO_JURADOS' ||
    expediente.subactividad_etapa2 === 'NOTIFICACION_JURADOS_ETAPA3';

  // Buscar objetos de docentes seleccionados
  const docentePres = docentes.find(d => d.id === presidenteId) || defaultPresidente;
  const docenteSec = docentes.find(d => d.id === secretarioId) || defaultSecretario;
  const docenteVoc = docentes.find(d => d.id === vocalId) || defaultVocal;
  const docenteAcc = docentes.find(d => d.id === accesitarioId) || defaultAccesitario;

  // Validación en tiempo real de incompatibilidad
  const validarIncompatibilidad = (presId: string, secId: string, vocId: string, accId: string) => {
    const ids = [presId, secId, vocId, accId];

    // Verificar si se seleccionó al asesor como jurado
    // El asesor puede identificarse por ID o nombre similar
    const asesorNombre = expediente.asesor_nombre.toLowerCase();
    const asesorEnTerna = [docentePres, docenteSec, docenteVoc, docenteAcc].find(
      d => d.id === expediente.asesor_id || asesorNombre.includes(d.nombre.toLowerCase().split(' ')[2] || '---')
    );

    if (asesorEnTerna) {
      return `⚠️ INCOMPATIBILIDAD DETECTADA (Art. 42): El docente ${asesorEnTerna.nombre} es el Asesor del proyecto y no puede integrar el Jurado Evaluador. Debe seleccionar a otro docente.`;
    }

    // Verificar si hay docentes repetidos
    const setIds = new Set(ids);
    if (setIds.size < ids.length) {
      return '⚠️ Inconsistencia: Ha seleccionado el mismo docente para más de un cargo en la comisión evaluadora.';
    }

    // Verificar categoría docente del Presidente (debe ser Principal o Asociado)
    if (docentePres.categoria === 'Auxiliar') {
      return '⚠️ Categoría insuficiente: El Presidente del Jurado debe ser Docente Ordinario Principal o Asociado.';
    }

    return '';
  };

  const handleProponerTerna = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validarIncompatibilidad(presidenteId, secretarioId, vocalId, accesitarioId);
    if (error) {
      setErrorIncompatibilidad(error);
      return;
    }

    setErrorIncompatibilidad('');
    setIsSubmitting(true);

    const actaData: ActaComiteData = {
      numero_acta: numeroActa,
      fecha_sesion: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
      expediente_id: expediente.id,
      presidente: {
        id: docentePres.id,
        nombre: docentePres.nombre,
        categoria: docentePres.categoria,
        renacyt: docentePres.renacyt
      },
      secretario: {
        id: docenteSec.id,
        nombre: docenteSec.nombre,
        categoria: docenteSec.categoria,
        renacyt: docenteSec.renacyt
      },
      vocal: {
        id: docenteVoc.id,
        nombre: docenteVoc.nombre,
        categoria: docenteVoc.categoria,
        renacyt: docenteVoc.renacyt
      },
      accesitario: {
        id: docenteAcc.id,
        nombre: docenteAcc.nombre,
        categoria: docenteAcc.categoria,
        renacyt: docenteAcc.renacyt
      },
      acuerdo: acuerdo,
      firma_presidente_comite: 'Dr. Jorge Luis Carrión Prado (Presidente CI)'
    };

    setTimeout(() => {
      try {
        dbService.proponerTernaComite(expediente.id, actaData);
        setIsSubmitting(false);
        setMensajeExito(
          `¡Acta N° ${numeroActa} registrada y terna elevada al Decanato con éxito!`
        );
        onRefresh();
      } catch (err: any) {
        setIsSubmitting(false);
        setErrorIncompatibilidad(err.message || 'Error al validar terna.');
      }
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
            <Users className="w-6 h-6 text-undc-accent" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black bg-undc-accent text-slate-950 px-2 py-0.5 rounded-full">
                ACTIVIDAD 2.4
              </span>
              <span className="text-xs text-blue-200">
                Rol: Comité de Investigación • Reglamento de Investigación UNDC
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              Sesión del Comité: Propuesta de Terna de Jurados Evaluadores
            </h3>
          </div>
        </div>

        {yaSesionado && (
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-full text-xs font-bold">
            <CheckCircle className="w-4 h-4 text-emerald-300" />
            Terna Propuesta
          </span>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Banner de Validación Normativa UNDC */}
        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
          <BookOpen className="w-5 h-5 text-undc-primary flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-slate-900">
              Reglas de Conformación de Jurado (Reglamento General de Grados y Títulos UNDC):
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
              <li>
                <strong>Presidente de Jurado:</strong> Docente Ordinario en categoría Principal o Asociado con mayor antigüedad o grado de Doctor.
              </li>
              <li>
                <strong>Secretario de Jurado:</strong> Docente Ordinario Principal o Asociado afín a la línea de investigación.
              </li>
              <li>
                <strong>Vocal de Jurado:</strong> Docente Ordinario de la especialidad.
              </li>
              <li className="text-rose-700 font-semibold">
                <strong>Incompatibilidad estricta:</strong> El docente Asesor o Coasesor del proyecto NO puede integrar el Jurado Evaluador (Art. 42).
              </li>
            </ul>
          </div>
        </div>

        {/* Formulario de Sesión */}
        <form onSubmit={handleProponerTerna} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Número de Acta de Sesión del Comité:
              </label>
              <input
                type="text"
                value={numeroActa}
                onChange={e => setNumeroActa(e.target.value)}
                disabled={yaSesionado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary focus:border-undc-primary font-mono font-bold bg-white disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Línea de Especialidad Evaluada:
              </label>
              <input
                type="text"
                value={expediente.linea_investigacion}
                disabled
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-slate-100 text-slate-700 font-medium"
              />
            </div>
          </div>

          {/* Selectores de la Terna */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Presidente */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-undc-primary uppercase">
                  1. Presidente del Jurado
                </span>
                <span className="text-[10px] bg-undc-accent/20 text-slate-900 font-bold px-2 py-0.5 rounded">
                  Principal / Asociado
                </span>
              </div>
              <select
                value={presidenteId}
                onChange={e => {
                  setPresidenteId(e.target.value);
                  setErrorIncompatibilidad('');
                }}
                disabled={yaSesionado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
              >
                {docentes.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nombre} — {d.categoria} {d.renacyt ? `(Renacyt ${d.renacyt_nivel})` : ''}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docentePres.jurados_activos} jurados activos</span>
                <span className={docentePres.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docentePres.renacyt ? '✓ Investigador Renacyt' : 'No Renacyt'}
                </span>
              </div>
            </div>

            {/* 2. Secretario */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-undc-primary uppercase">
                  2. Secretario del Jurado
                </span>
                <span className="text-[10px] bg-blue-100 text-undc-primary font-bold px-2 py-0.5 rounded">
                  Asociado / Principal
                </span>
              </div>
              <select
                value={secretarioId}
                onChange={e => {
                  setSecretarioId(e.target.value);
                  setErrorIncompatibilidad('');
                }}
                disabled={yaSesionado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
              >
                {docentes.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nombre} — {d.categoria} {d.renacyt ? `(Renacyt ${d.renacyt_nivel})` : ''}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docenteSec.jurados_activos} jurados activos</span>
                <span className={docenteSec.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docenteSec.renacyt ? '✓ Investigador Renacyt' : 'No Renacyt'}
                </span>
              </div>
            </div>

            {/* 3. Vocal */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-undc-primary uppercase">
                  3. Vocal del Jurado
                </span>
                <span className="text-[10px] bg-slate-200 text-slate-800 font-bold px-2 py-0.5 rounded">
                  Docente Ordinario
                </span>
              </div>
              <select
                value={vocalId}
                onChange={e => {
                  setVocalId(e.target.value);
                  setErrorIncompatibilidad('');
                }}
                disabled={yaSesionado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
              >
                {docentes.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nombre} — {d.categoria} {d.renacyt ? `(Renacyt ${d.renacyt_nivel})` : ''}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docenteVoc.jurados_activos} jurados activos</span>
                <span className={docenteVoc.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docenteVoc.renacyt ? '✓ Investigador Renacyt' : 'No Renacyt'}
                </span>
              </div>
            </div>

            {/* 4. Accesitario (Suplente) */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 uppercase">
                  4. Accesitario (Suplente)
                </span>
                <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                  Reserva Reglamentaria
                </span>
              </div>
              <select
                value={accesitarioId}
                onChange={e => {
                  setAccesitarioId(e.target.value);
                  setErrorIncompatibilidad('');
                }}
                disabled={yaSesionado}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-undc-primary disabled:bg-slate-100"
              >
                {docentes.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.nombre} — {d.categoria}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-slate-500 pt-1">
                Actúa en caso de ausencia justificada o licencia de algún titular.
              </div>
            </div>
          </div>

          {/* Acuerdo de la Sesión */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Acuerdo Formal del Comité (Art. 43 R.G.T.):
            </label>
            <textarea
              value={acuerdo}
              onChange={e => setAcuerdo(e.target.value)}
              rows={2}
              disabled={yaSesionado}
              className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-undc-primary focus:border-undc-primary bg-white disabled:bg-slate-100 disabled:text-slate-600"
            />
          </div>

          {/* Alerta de error de incompatibilidad */}
          {errorIncompatibilidad && (
            <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Violación de Regla de Negocio / Incompatibilidad</p>
                <p className="mt-0.5">{errorIncompatibilidad}</p>
              </div>
            </div>
          )}

          {mensajeExito && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {!yaSesionado && !permisoProponer.permitido && (
            <CandadoAccionAlert permiso={permisoProponer} />
          )}

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowActaModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Previsualizar Acta de Sesión</span>
            </button>

            {!yaSesionado ? (
              <button
                type="submit"
                disabled={isSubmitting || !permisoProponer.permitido}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-primary hover:bg-undc-secondary text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 text-undc-accent" />
                <span>
                  {isSubmitting ? 'Elevando a Decanato...' : 'Aprobar Acta y Elevar Propuesta a Decanato'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdvance}
                className="flex items-center gap-2 px-6 py-2.5 bg-undc-secondary hover:bg-undc-primary text-white rounded-xl text-xs font-bold shadow transition-all"
              >
                <span>Avanzar a Actividad 2.5: Emitir Resolución Decanal (Decanato)</span>
                <span className="text-undc-accent">→</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Modal Visor de Acta */}
      {showActaModal && (
        <DocumentViewerModal
          isOpen={showActaModal}
          onClose={() => setShowActaModal(false)}
          tipo="ACTA_COMITE"
          data={{
            numero_acta: numeroActa,
            fecha_sesion: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
            codigo_std: expediente.codigo_std,
            tesista_nombre: expediente.tesista_nombre,
            titulo: expediente.titulo,
            asesor_nombre: expediente.asesor_nombre,
            linea_investigacion: expediente.linea_investigacion,
            presidente: docentePres,
            secretario: docenteSec,
            vocal: docenteVoc,
            accesitario: docenteAcc,
            acuerdo: acuerdo,
            firma_presidente_comite: 'Dr. Jorge Luis Carrión Prado'
          }}
        />
      )}
    </div>
  );
};

