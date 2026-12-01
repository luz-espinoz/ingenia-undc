import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldAlert,
  ShieldCheck,
  CheckCircle,
  Eye,
  Send,
  BookOpen,
  Search
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ActaComiteData } from '../../types';
import { DocenteInvestigador } from '../../data/docentesCatalog';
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
  const [docentes, setDocentes] = useState<DocenteInvestigador[]>(() => dbService.getCatalogoDocentes());
  const [filtroDisponibilidad, setFiltroDisponibilidad] = useState<'TODOS' | 'DISPONIBLES' | 'NO_DISPONIBLES'>('TODOS');
  const [busquedaEspecialidad, setBusquedaEspecialidad] = useState('');

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setDocentes(dbService.getCatalogoDocentes());
    });
    return () => unsub();
  }, []);

  const findDocByIdOrUser = (id?: string, fallbackIdx = 0) =>
    docentes.find(d => d.id === id || d.usuario_id === id) || docentes[fallbackIdx] || docentes[0];

  // Docentes por defecto sugeridos de la base
  const defaultPresidente = findDocByIdOrUser('doc-002', 1);
  const defaultSecretario = findDocByIdOrUser('doc-003', 2);
  const defaultVocal = findDocByIdOrUser('doc-004', 3);
  const defaultAccesitario = findDocByIdOrUser('doc-005', 4);

  const [presidenteId, setPresidenteId] = useState<string>(
    () => findDocByIdOrUser(expediente.acta_comite_data?.presidente?.id, 1).id
  );
  const [secretarioId, setSecretarioId] = useState<string>(
    () => findDocByIdOrUser(expediente.acta_comite_data?.secretario?.id, 2).id
  );
  const [vocalId, setVocalId] = useState<string>(
    () => findDocByIdOrUser(expediente.acta_comite_data?.vocal?.id, 3).id
  );
  const [accesitarioId, setAccesitarioId] = useState<string>(
    () => findDocByIdOrUser(expediente.acta_comite_data?.accesitario?.id, 4).id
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
  const docentePres = findDocByIdOrUser(presidenteId, 1);
  const docenteSec = findDocByIdOrUser(secretarioId, 2);
  const docenteVoc = findDocByIdOrUser(vocalId, 3);
  const docenteAcc = findDocByIdOrUser(accesitarioId, 4);

  const esDocenteAsesor = (d: DocenteInvestigador) =>
    d.id === expediente.asesor_id ||
    (d.usuario_id && d.usuario_id === expediente.asesor_id) ||
    d.id === expediente.coasesor_id ||
    (d.usuario_id && d.usuario_id === expediente.coasesor_id) ||
    expediente.asesor_nombre.toLowerCase().includes(d.nombre.toLowerCase().replace(/^(dr\.|dra\.|mg\.)\s*/i, '').trim());

  const esDocenteDisponibleJurado = (d: DocenteInvestigador, esAccesitario = false) =>
    d.disponible !== false && (esAccesitario || d.jurados_activos < (d.tope_jurados ?? 5));

  // Validación en tiempo real de incompatibilidad y disponibilidad
  const validarIncompatibilidad = (presId: string, secId: string, vocId: string, accId: string) => {
    const ids = [presId, secId, vocId, accId];
    const seleccion = [
      { cargo: 'Presidente', doc: findDocByIdOrUser(presId, 1) },
      { cargo: 'Secretario', doc: findDocByIdOrUser(secId, 2) },
      { cargo: 'Vocal', doc: findDocByIdOrUser(vocId, 3) },
      { cargo: 'Accesitario', doc: findDocByIdOrUser(accId, 4) }
    ];

    const noDisponible = seleccion.find(s => !esDocenteDisponibleJurado(s.doc, s.cargo === 'Accesitario'));
    if (noDisponible) {
      return `⚠️ DOCENTE NO DISPONIBLE: ${noDisponible.doc.nombre} (${noDisponible.cargo}) no se encuentra habilitado (${noDisponible.doc.motivo_indisponibilidad || 'Tope o licencia vigente'}).`;
    }

    const asesorEnTerna = seleccion.find(s => esDocenteAsesor(s.doc));
    if (asesorEnTerna) {
      return `⚠️ INCOMPATIBILIDAD DETECTADA (Art. 42): El docente ${asesorEnTerna.doc.nombre} es el Asesor/Coasesor del proyecto y no puede integrar el Jurado Evaluador.`;
    }

    const setIds = new Set(ids);
    if (setIds.size < ids.length) {
      return '⚠️ Inconsistencia: Ha seleccionado el mismo docente para más de un cargo en la comisión evaluadora.';
    }

    if (seleccion[0].doc.categoria === 'Auxiliar') {
      return '⚠️ Categoría insuficiente: El Presidente del Jurado debe ser Docente Ordinario Principal o Asociado.';
    }

    return '';
  };

  const docentesCatalogoFiltrados = docentes.filter(d => {
    const disp = esDocenteDisponibleJurado(d);
    if (filtroDisponibilidad === 'DISPONIBLES' && !disp) return false;
    if (filtroDisponibilidad === 'NO_DISPONIBLES' && disp) return false;
    if (busquedaEspecialidad.trim()) {
      const q = busquedaEspecialidad.toLowerCase();
      const hay =
        d.nombre.toLowerCase().includes(q) ||
        d.lineas_especialidad.some(l => l.toLowerCase().includes(q)) ||
        (d.especialidad || '').toLowerCase().includes(q) ||
        (d.renacyt_codigo || '').toLowerCase().includes(q);
      if (!hay) return false;
    }
    return true;
  });

  const canManageDisponibilidad =
    currentUser.rol === 'Unidad de Investigación' ||
    currentUser.rol === 'Comité de Investigación' ||
    currentUser.rol === 'Decanato';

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
      firma_presidente_comite: currentUser.nombre || 'Dr. Manuel Antonio Zegarra Cuya (Presidente CI)'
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

        {/* Catálogo Vivo de Docentes Evaluadores (Disponibilidad, Especialidades y Carga PostgreSQL) */}
        <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-undc-primary" />
                <span>Catálogo Oficial de Docentes UNDC — Disponibilidad en Tiempo Real</span>
              </h4>
              <p className="text-[11px] text-slate-500">
                Consulte especialidades, código RENACYT, ORCID y carga activa antes de seleccionar la terna.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={busquedaEspecialidad}
                  onChange={e => setBusquedaEspecialidad(e.target.value)}
                  placeholder="Filtrar docente o especialidad..."
                  className="pl-7 pr-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 font-bold">
                {(['TODOS', 'DISPONIBLES', 'NO_DISPONIBLES'] as const).map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFiltroDisponibilidad(f)}
                    className={`px-2 py-0.5 rounded text-[10px] ${
                      filtroDisponibilidad === f ? 'bg-undc-primary text-white' : 'text-slate-600'
                    }`}
                  >
                    {f === 'TODOS' ? 'Todos' : f === 'DISPONIBLES' ? 'Disponibles' : 'No Disponibles'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {docentesCatalogoFiltrados.map(doc => {
              const disp = esDocenteDisponibleJurado(doc);
              const esAsesor = esDocenteAsesor(doc);
              return (
                <div
                  key={doc.id}
                  className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                    !disp || esAsesor
                      ? 'bg-rose-50/60 border-rose-200'
                      : 'bg-white border-emerald-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-bold text-slate-900 leading-tight">{doc.nombre}</span>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                        esAsesor
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : disp
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {esAsesor ? 'IMPEDIDO (ASESOR)' : disp ? 'DISPONIBLE' : 'NO DISPONIBLE'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-600">
                    {doc.categoria} • {doc.renacyt ? `RENACYT ${doc.renacyt_codigo || ''}` : 'Ordinario'}
                    {doc.orcid ? ` • ORCID ${doc.orcid}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-500 line-clamp-1" title={doc.lineas_especialidad.join(' • ')}>
                    {doc.lineas_especialidad.join(' • ')}
                  </p>
                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-mono">
                    <span className="text-slate-700">
                      Jurados: <strong>{doc.jurados_activos}/{doc.tope_jurados ?? 5}</strong> • Asesorías:{' '}
                      <strong>{doc.asesorias_activas}/{doc.tope_asesorias ?? 3}</strong>
                    </span>
                    {canManageDisponibilidad && !esAsesor && (
                      <button
                        type="button"
                        onClick={() =>
                          dbService.actualizarDisponibilidadDocente(
                            doc.id,
                            doc.disponible === false,
                            doc.disponible === false ? undefined : 'Licencia académica temporal registrada en INGENIA UNDC'
                          )
                        }
                        className="text-[9px] font-sans font-bold underline text-undc-primary hover:text-undc-secondary"
                      >
                        {doc.disponible === false ? 'Habilitar' : 'Marcar licencia'}
                      </button>
                    )}
                  </div>
                  {!disp && doc.motivo_indisponibilidad && (
                    <p className="text-[10px] text-rose-700 font-semibold">{doc.motivo_indisponibilidad}</p>
                  )}
                </div>
              );
            })}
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
                {docentes.map(d => {
                  const disabled = !esDocenteDisponibleJurado(d) || esDocenteAsesor(d) || d.categoria === 'Auxiliar';
                  const tag = esDocenteAsesor(d)
                    ? '[ASESOR IMPEDIDO] '
                    : !esDocenteDisponibleJurado(d)
                    ? '[NO DISPONIBLE] '
                    : d.categoria === 'Auxiliar'
                    ? '[AUXILIAR - NO PRESIDE] '
                    : '[DISPONIBLE] ';
                  return (
                    <option key={d.id} value={d.id} disabled={disabled}>
                      {tag}{d.nombre} — {d.categoria} ({d.jurados_activos}/{d.tope_jurados ?? 5} jurados)
                    </option>
                  );
                })}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docentePres.jurados_activos}/{docentePres.tope_jurados ?? 5} jurados activos</span>
                <span className={docentePres.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docentePres.renacyt ? `✓ Renacyt ${docentePres.renacyt_codigo || ''}` : 'Docente Ordinario'}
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
                {docentes.map(d => {
                  const disabled = !esDocenteDisponibleJurado(d) || esDocenteAsesor(d);
                  const tag = esDocenteAsesor(d)
                    ? '[ASESOR IMPEDIDO] '
                    : !esDocenteDisponibleJurado(d)
                    ? '[NO DISPONIBLE] '
                    : '[DISPONIBLE] ';
                  return (
                    <option key={d.id} value={d.id} disabled={disabled}>
                      {tag}{d.nombre} — {d.categoria} ({d.jurados_activos}/{d.tope_jurados ?? 5} jurados)
                    </option>
                  );
                })}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docenteSec.jurados_activos}/{docenteSec.tope_jurados ?? 5} jurados activos</span>
                <span className={docenteSec.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docenteSec.renacyt ? `✓ Renacyt ${docenteSec.renacyt_codigo || ''}` : 'Docente Ordinario'}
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
                {docentes.map(d => {
                  const disabled = !esDocenteDisponibleJurado(d) || esDocenteAsesor(d);
                  const tag = esDocenteAsesor(d)
                    ? '[ASESOR IMPEDIDO] '
                    : !esDocenteDisponibleJurado(d)
                    ? '[NO DISPONIBLE] '
                    : '[DISPONIBLE] ';
                  return (
                    <option key={d.id} value={d.id} disabled={disabled}>
                      {tag}{d.nombre} — {d.categoria} ({d.jurados_activos}/{d.tope_jurados ?? 5} jurados)
                    </option>
                  );
                })}
              </select>
              <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                <span>Carga: {docenteVoc.jurados_activos}/{docenteVoc.tope_jurados ?? 5} jurados activos</span>
                <span className={docenteVoc.renacyt ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                  {docenteVoc.renacyt ? `✓ Renacyt ${docenteVoc.renacyt_codigo || ''}` : 'Docente Ordinario'}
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
                {docentes.map(d => {
                  const disabled = !esDocenteDisponibleJurado(d, true) || esDocenteAsesor(d);
                  const tag = esDocenteAsesor(d)
                    ? '[ASESOR IMPEDIDO] '
                    : !esDocenteDisponibleJurado(d, true)
                    ? '[NO DISPONIBLE] '
                    : '[DISPONIBLE] ';
                  return (
                    <option key={d.id} value={d.id} disabled={disabled}>
                      {tag}{d.nombre} — {d.categoria}
                    </option>
                  );
                })}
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

