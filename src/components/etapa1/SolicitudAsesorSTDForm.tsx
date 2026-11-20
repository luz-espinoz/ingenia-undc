import React, { useState } from 'react';
import {
  Users,
  FileCheck2,
  Send,
  Eye,
  CheckCircle,
  ShieldCheck,
  Building,
  Download,
  AlertCircle
} from 'lucide-react';
import { ExpedienteTitulacion } from '../../types';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface SolicitudAsesorSTDFormProps {
  expediente: ExpedienteTitulacion;
  onSubmittedToSTD: () => void;
}

export const SolicitudAsesorSTDForm: React.FC<SolicitudAsesorSTDFormProps> = ({
  expediente,
  onSubmittedToSTD
}) => {
  const [asesorId, setAsesorId] = useState(expediente.asesor_id || CATALOGO_DOCENTES_UNDC[0].id);
  const [coasesorId, setCoasesorId] = useState<string>(expediente.coasesor_id || 'none');
  const [excepcionCupo, setExcepcionCupo] = useState<boolean>(Boolean(expediente.excepcion_cupo_autorizada));
  const [justificacionCupo, setJustificacionCupo] = useState<string>(
    expediente.justificacion_excepcion_cupo ||
      'Docente investigador RENACYT único especialista en la línea de investigación requerida (Art. 7 RCU N° 068-2026-UNDC).'
  );
  const [esAsesorExterno, setEsAsesorExterno] = useState<boolean>(Boolean(expediente.es_asesor_externo));
  const [extNombre, setExtNombre] = useState<string>(expediente.asesor_externo_data?.nombre || '');
  const [extDni, setExtDni] = useState<string>(expediente.asesor_externo_data?.dni || '');
  const [extInstitucion, setExtInstitucion] = useState<string>(
    expediente.asesor_externo_data?.institucion_origen || 'Universidad Nacional Mayor de San Marcos (UNMSM)'
  );
  const [extOrcid, setExtOrcid] = useState<string>(
    expediente.asesor_externo_data?.orcid || 'https://orcid.org/0000-0002-8451-9012'
  );
  const [extGrado, setExtGrado] = useState<string>(expediente.asesor_externo_data?.grado_academico || 'Dr.');
  const [extDeclaracionAceptada, setExtDeclaracionAceptada] = useState<boolean>(
    expediente.asesor_externo_data?.declaracion_metodologica_aceptada ?? true
  );
  const [extDeclaracionArchivo, setExtDeclaracionArchivo] = useState<string>(
    expediente.asesor_externo_data?.declaracion_jurada_url || 'DJ_Estandares_Metodologicos_Asesor_Externo_UNDC.pdf'
  );
  const [radarCodigo, setRadarCodigo] = useState<string>(() => {
    if (expediente.radar_codigo_publicacion) return expediente.radar_codigo_publicacion;
    try {
      return localStorage.getItem('gedipi_radar_code_selected') || '';
    } catch {
      return '';
    }
  });
  const radarItems = dbService.getRadarPertinencia();
  const [errorNormativo, setErrorNormativo] = useState<string | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [modalTipo, setModalTipo] = useState<'FORMATO_A1' | 'FUT'>('FORMATO_A1');
  const [isSubmitted, setIsSubmitted] = useState(
    expediente.subactividad_etapa1 === 'INGRESADO_STD' ||
      expediente.subactividad_etapa1 === 'PENDIENTE_DERIVACION_STD'
  );
  const permisoEnviarSTD = dbService.checkPermisoAccion('E1_ENVIAR_SOLICITUD_STD', expediente);

  const selectedAsesor = CATALOGO_DOCENTES_UNDC.find(d => d.id === asesorId) || CATALOGO_DOCENTES_UNDC[0];
  const selectedCoasesor = CATALOGO_DOCENTES_UNDC.find(d => d.id === coasesorId);
  const validacionCupo = dbService.validarCupoAsesorUNDC(asesorId, excepcionCupo);

  const handleOpenDocModal = (tipo: 'FORMATO_A1' | 'FUT') => {
    setModalTipo(tipo);
    setDocModalOpen(true);
  };

  const handleSubmitSTD = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNormativo(null);

    if (!esAsesorExterno && !validacionCupo.permitido) {
      setErrorNormativo(validacionCupo.mensaje);
      return;
    }

    if (esAsesorExterno) {
      if (!extNombre.trim() || !extDni.trim() || !extDeclaracionAceptada) {
        setErrorNormativo(
          'Art. 7 RCU N° 068-2026-UNDC: Para registrar un Asesor Externo debe completar sus datos, ORCID y aceptar la Declaración Jurada de Estándares Metodológicos.'
        );
        return;
      }
      dbService.registrarAsesorExternoEtapa1(expediente.id, {
        es_asesor_externo: true,
        nombre: extNombre.trim(),
        dni: extDni.trim(),
        email: `${extNombre.toLowerCase().replace(/[^a-z0-9]/g, '.')}@externo.edu.pe`,
        institucion_origen: extInstitucion.trim(),
        orcid: extOrcid.trim(),
        grado_academico: extGrado,
        declaracion_jurada_url: extDeclaracionArchivo,
        declaracion_metodologica_aceptada: extDeclaracionAceptada
      });
    }

    const stdCode = expediente.codigo_std || `STD-2026-00${Math.floor(500 + Math.random() * 99)}`;
    const nombreAsesorFinal = esAsesorExterno
      ? `${extGrado} ${extNombre.trim()} (Asesor Externo - ${extInstitucion.trim()})`
      : selectedAsesor.nombre;

    const updated: ExpedienteTitulacion = {
      ...expediente,
      codigo_std: stdCode,
      radar_codigo_publicacion: radarCodigo.trim() || undefined,
      asesor_id: esAsesorExterno ? `ext-${extDni.trim()}` : selectedAsesor.id,
      asesor_nombre: nombreAsesorFinal,
      es_asesor_externo: esAsesorExterno,
      excepcion_cupo_autorizada: excepcionCupo,
      justificacion_excepcion_cupo: excepcionCupo ? justificacionCupo : undefined,
      coasesor_id: selectedCoasesor ? selectedCoasesor.id : undefined,
      coasesor_nombre: selectedCoasesor ? selectedCoasesor.nombre : undefined,
      subactividad_etapa1: 'PENDIENTE_DERIVACION_STD',
      comentarios_recientes: `Solicitud con FUT y Formato A1 ingresada formalmente a Mesa de Partes (STD). Código: ${stdCode}. Asesor: ${nombreAsesorFinal}.`
    };

    dbService.updateExpediente(updated);

    // Enviar solicitud a la bandeja de Mesa de Partes
    dbService.agregarNotificacion({
      expediente_id: expediente.id,
      codigo_std: stdCode,
      origen_rol: 'Tesista',
      origen_nombre: expediente.tesista_nombre,
      destino_rol: 'Mesa de Partes (STD)',
      tipo_documento: 'SOLICITUD',
      canal: 'STD',
      asunto: `Ingreso de FUT y Formato A1 para Designación de Asesor (${stdCode})`,
      mensaje: `El tesista ${expediente.tesista_nombre} ha ingresado su solicitud de designación de Asesor (${selectedAsesor.nombre}) adjuntando Formato A1 visado y FUT. Requiere verificación de admisibilidad por Mesa de Partes.`,
      leido: false,
      prioridad: 'ALTA'
    });

    setIsSubmitted(true);
    onSubmittedToSTD();
  };

  const documentData = {
    ...expediente,
    asesor_nombre: selectedAsesor.nombre,
    asesor_propuesto_nombre: selectedAsesor.nombre,
    coasesor_propuesto_nombre: selectedCoasesor ? selectedCoasesor.nombre : undefined,
    solicitante_nombre: expediente.tesista_nombre,
    solicitante_dni: '74125896',
    solicitante_codigo: '202010452',
    facultad: expediente.facultad,
    escuela: expediente.escuela_profesional
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
            Actividad 1.4: Propuesta de Asesoría e Ingreso por STD
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1">
            Selección de Docente Asesor y Trámite Documentario (STD)
          </h3>
          <p className="text-xs text-slate-500">
            Elija a los docentes del padrón oficial y genere su expediente de ingreso en Mesa de Partes
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmitSTD} className="space-y-5 text-xs">
        {/* Selección de Asesor Principal */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <label className="font-bold text-slate-800 text-xs flex items-center gap-2">
              <Users className="w-4 h-4 text-undc-primary" />
              <span>Docente Asesor Principal Propuesto:</span>
            </label>
            <span className="text-[10px] text-slate-500">Padrón de Docentes Ordinarios UNDC</span>
          </div>

          <select
            value={asesorId}
            onChange={e => setAsesorId(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-bold text-undc-primary"
          >
            {CATALOGO_DOCENTES_UNDC.map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.nombre} — {doc.categoria} ({doc.dedicacion}) {doc.renacyt ? `[RENACYT: ${doc.renacyt_nivel}]` : ''}
              </option>
            ))}
          </select>

          {/* Tarjeta de Resumen del Docente */}
          <div className="p-3 bg-white border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{selectedAsesor.nombre}</span>
                {selectedAsesor.renacyt && (
                  <span className="bg-emerald-100 text-emerald-800 font-extrabold text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    RENACYT {selectedAsesor.renacyt_nivel}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Líneas: {selectedAsesor.lineas_especialidad.slice(0, 2).join(' • ')}
              </p>
            </div>

            <div className="text-right flex-shrink-0">
              <span className="text-[10px] text-slate-500 block">Cupo Art. 7 RCU 068-2026</span>
              <span
                className={`font-bold text-xs font-mono ${
                  selectedAsesor.asesorias_activas > 3 ? 'text-rose-600' : 'text-undc-primary'
                }`}
              >
                {selectedAsesor.asesorias_activas} / 3 asesorías activas
              </span>
              <span
                className={`text-[9px] font-semibold block ${
                  selectedAsesor.asesorias_activas > 3 && !excepcionCupo ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {selectedAsesor.asesorias_activas > 3 && !excepcionCupo
                  ? 'Cupo Excedido (Requiere Excepción UI)'
                  : 'Cupo Habilitado'}
              </span>
            </div>
          </div>

          {/* Alerta y Excepción de Cupo (> 3 asesorías activas - Art. 7 RCU 068-2026) */}
          {selectedAsesor.asesorias_activas > 3 && !esAsesorExterno && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl space-y-2">
              <div className="flex items-start gap-2 text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-[11px]">
                  <p className="font-bold">
                    Control de Cupo Docente (Art. 7 RCU N° 068-2026-UNDC): {selectedAsesor.asesorias_activas}/3 Asesorías Activas
                  </p>
                  <p className="text-amber-800">
                    El docente seleccionado supera el límite ordinario de 3 asesorías simultáneas. Para proceder, marque la Excepción Justificada por la Unidad de Investigación.
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 font-bold text-xs text-slate-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={excepcionCupo}
                  onChange={e => setExcepcionCupo(e.target.checked)}
                  className="rounded border-amber-400 text-undc-primary"
                />
                <span>Autorizar Excepción Justificada por Unidad de Investigación (Art. 7 RCU 068-2026)</span>
              </label>
              {excepcionCupo && (
                <input
                  type="text"
                  value={justificacionCupo}
                  onChange={e => setJustificacionCupo(e.target.value)}
                  className="w-full p-2 text-xs bg-white border border-amber-300 rounded-lg"
                  placeholder="Sustento técnico de excepción de cupo..."
                />
              )}
            </div>
          )}

          {/* Opción de Asesor Externo con Declaración Jurada (Art. 7 RCU 068-2026) */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <label className="flex items-center gap-2 font-bold text-xs text-undc-primary cursor-pointer">
              <input
                type="checkbox"
                checked={esAsesorExterno}
                onChange={e => setEsAsesorExterno(e.target.checked)}
                className="rounded border-slate-300 text-undc-primary"
              />
              <span>Designar Asesor Externo Invitado (Art. 7 RCU N° 068-2026-UNDC)</span>
            </label>

            {esAsesorExterno && (
              <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
                <p className="text-[11px] font-bold text-undc-primary">
                  Registro de Investigador / Asesor Externo y Declaración Jurada de Estándares Metodológicos
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block">Grado</label>
                    <select
                      value={extGrado}
                      onChange={e => setExtGrado(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                    >
                      <option value="Dr.">Doctor (Dr.)</option>
                      <option value="Mg.">Magíster (Mg.)</option>
                      <option value="Ph.D.">Ph.D.</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-600 block">Apellidos y Nombres del Asesor Externo</label>
                    <input
                      type="text"
                      value={extNombre}
                      onChange={e => setExtNombre(e.target.value)}
                      placeholder="Ej. Javier Eduardo Mendoza Salazar"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block">DNI / CE</label>
                    <input
                      type="text"
                      value={extDni}
                      onChange={e => setExtDni(e.target.value)}
                      placeholder="41258963"
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block">Universidad / Entidad de Origen</label>
                    <input
                      type="text"
                      value={extInstitucion}
                      onChange={e => setExtInstitucion(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block">Código ORCID</label>
                    <input
                      type="text"
                      value={extOrcid}
                      onChange={e => setExtOrcid(e.target.value)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-blue-200">
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={extDeclaracionAceptada}
                      onChange={e => setExtDeclaracionAceptada(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    <span>Adjunta Declaración Jurada de Sujeción a Estándares Metodológicos UNDC ({extDeclaracionArchivo})</span>
                  </label>
                  <label className="cursor-pointer px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-undc-primary font-bold rounded text-[10px] border border-blue-200">
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={async e => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const up = await dbService.subirArchivoRealServidor({
                            filename: f.name,
                            expedienteId: expediente.id,
                            categoria: 'DJ_ASESOR_EXTERNO'
                          });
                          setExtDeclaracionArchivo(up.url || f.name);
                        }
                      }}
                    />
                    Subir DJ (PDF)
                  </label>
                </div>
              </div>
            )}
          </div>

          {errorNormativo && (
            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorNormativo}</span>
            </div>
          )}
        </div>

        {/* Vinculación Opcional con Radar de Pertinencia UNDC */}
        <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-2">
          <label className="font-bold text-slate-800 text-xs block">
            Código del Radar de Pertinencia UNDC (Opcional — ej. RAD-2026-001):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={radarCodigo}
              onChange={e => setRadarCodigo(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-xs font-semibold"
            >
              <option value="">-- Ninguno / Tema de iniciativa libre --</option>
              {radarItems.map(r => (
                <option key={r.id} value={r.codigo_publicacion}>
                  {r.codigo_publicacion} — {r.titulo_problema.substring(0, 65)}...
                </option>
              ))}
            </select>
            <input
              type="text"
              value={radarCodigo}
              onChange={e => setRadarCodigo(e.target.value.toUpperCase())}
              placeholder="O ingrese código RAD-2026-XXX"
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-xs font-mono"
            />
          </div>
        </div>

        {/* Selección de Coasesor Opcional */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <label className="font-bold text-slate-800 text-xs block">
            Docente Coasesor (Opcional según Reglamento):
          </label>
          <select
            value={coasesorId}
            onChange={e => setCoasesorId(e.target.value)}
            className="w-full p-2.5 border border-slate-300 rounded-lg bg-white"
          >
            <option value="none">-- Ninguno (Solo Asesor Principal) --</option>
            {CATALOGO_DOCENTES_UNDC.filter(d => d.id !== asesorId).map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.nombre} ({doc.categoria})
              </option>
            ))}
          </select>
        </div>

        {/* Previsualización de Documentos Oficiales: Formato A1 y FUT */}
        <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
          <h5 className="font-bold text-undc-primary text-xs uppercase tracking-wide flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-undc-primary" />
            <span>Documentos Autogenerados para Mesa de Partes (STD):</span>
          </h5>
          <p className="text-[11px] text-slate-600">
            La plataforma GEDIPI ha estructurado sus datos oficiales en los formatos reglamentarios de la UNDC. Puede previsualizarlos o descargarlos en PDF antes del envío formal:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleOpenDocModal('FORMATO_A1')}
              className="p-3 bg-white hover:bg-slate-50 border border-blue-300 rounded-xl flex items-center justify-between text-left transition-colors shadow-sm group"
            >
              <div>
                <span className="font-bold text-undc-primary block text-xs group-hover:underline">
                  Ver Formato A1 Autocompletado
                </span>
                <span className="text-[10px] text-slate-500">
                  Ficha técnica con tema, línea y V°B° del asesor
                </span>
              </div>
              <Eye className="w-4 h-4 text-undc-primary group-hover:scale-110 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => handleOpenDocModal('FUT')}
              className="p-3 bg-white hover:bg-slate-50 border border-blue-300 rounded-xl flex items-center justify-between text-left transition-colors shadow-sm group"
            >
              <div>
                <span className="font-bold text-undc-primary block text-xs group-hover:underline">
                  Ver FUT Institucional con Sello
                </span>
                <span className="text-[10px] text-slate-500">
                  Formulario Único de Trámite de Secretaría General
                </span>
              </div>
              <Eye className="w-4 h-4 text-undc-primary group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </div>

        {!permisoEnviarSTD.permitido && <CandadoAccionAlert permiso={permisoEnviarSTD} />}

        {/* Submit to Mesa de Partes */}
        <div className="pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-slate-500 text-[11px] flex items-center gap-1.5">
            <Building className="w-4 h-4 text-slate-400" />
            <span>El trámite será recibido por la ventanilla virtual de Mesa de Partes (STD).</span>
          </div>

          <button
            type="submit"
            disabled={!permisoEnviarSTD.permitido || isSubmitted}
            className="px-6 py-2.5 bg-undc-primary hover:bg-undc-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all ring-2 ring-undc-accent/50"
          >
            <Send className="w-4 h-4 text-undc-accent" />
            <span>{isSubmitted ? 'Solicitud Enviada a Mesa de Partes (STD)' : 'Ingresar Formalmente a Mesa de Partes (STD)'}</span>
          </button>
        </div>
      </form>

      {/* Modal Visor Documental */}
      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        tipo={modalTipo}
        data={documentData}
      />
    </div>
  );
};

