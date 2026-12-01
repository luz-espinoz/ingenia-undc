import React, { useState, useEffect } from 'react';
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
import { DocenteInvestigador } from '../../data/docentesCatalog';
import { dbService, verificarChecklistEtapa1 } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { ChecklistRequisitosEtapa1Panel } from './ChecklistRequisitosEtapa1Panel';

interface SolicitudAsesorSTDFormProps {
  expediente: ExpedienteTitulacion;
  onSubmittedToSTD: () => void;
}

export const SolicitudAsesorSTDForm: React.FC<SolicitudAsesorSTDFormProps> = ({
  expediente,
  onSubmittedToSTD
}) => {
  const [catalogoDocentes, setCatalogoDocentes] = useState<DocenteInvestigador[]>(() =>
    dbService.getCatalogoDocentes()
  );
  const currentUser = dbService.getCurrentUser();
  const tesistaUser =
    dbService.getUsers().find(u => u.id === expediente.tesista_id) || currentUser;

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setCatalogoDocentes(dbService.getCatalogoDocentes());
    });
    return () => unsub();
  }, []);

  const [asesorId, setAsesorId] = useState(
    () =>
      catalogoDocentes.find(d => d.id === expediente.asesor_id || d.usuario_id === expediente.asesor_id)?.id ||
      catalogoDocentes.find(d => d.disponible !== false)?.id ||
      catalogoDocentes[0]?.id ||
      'doc-001'
  );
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
  const [checklistTick, setChecklistTick] = useState(0);
  const permisoEnviarSTD = dbService.checkPermisoAccion('E1_ENVIAR_SOLICITUD_STD', expediente);

  const selectedAsesor =
    catalogoDocentes.find(d => d.id === asesorId || d.usuario_id === asesorId) || catalogoDocentes[0];
  const selectedCoasesor = catalogoDocentes.find(d => d.id === coasesorId || d.usuario_id === coasesorId);
  const validacionCupo = dbService.validarCupoAsesorUNDC(asesorId, excepcionCupo, expediente.id);
  const checklistDocs = dbService.getDocumentosPorExpediente(expediente.id);
  const estadoChecklist = verificarChecklistEtapa1(checklistDocs, esAsesorExterno);
  void checklistTick;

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

    if (!estadoChecklist.todosPresentados) {
      setErrorNormativo(
        `Candado Documental Etapa 1: ${
          estadoChecklist.motivo ||
          'Debe adjuntar o autogenerar en PDF todos los requisitos obligatorios (Formato F1, FUT, DNI, Constancia, Carta de Aceptación y Voucher) antes de ingresar a Mesa de Partes (STD).'
        }`
      );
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
      asesor_id: esAsesorExterno ? `ext-${extDni.trim()}` : selectedAsesor.usuario_id || selectedAsesor.id,
      asesor_nombre: nombreAsesorFinal,
      es_asesor_externo: esAsesorExterno,
      requiere_checklist_etapa1: true,
      documentos_requisitos: dbService.getDocumentosPorExpediente(expediente.id),
      excepcion_cupo_autorizada: excepcionCupo,
      justificacion_excepcion_cupo: excepcionCupo ? justificacionCupo : undefined,
      coasesor_id: selectedCoasesor ? selectedCoasesor.usuario_id || selectedCoasesor.id : undefined,
      coasesor_nombre: selectedCoasesor ? selectedCoasesor.nombre : undefined,
      estado_expediente: 'EN_TRAMITE',
      subactividad_etapa1: 'PENDIENTE_DERIVACION_STD',
      comentarios_recientes: `Solicitud con Formato F1, FUT y requisitos completos ingresada formalmente a Mesa de Partes (STD). Código: ${stdCode}. Asesor: ${nombreAsesorFinal}.`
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
      asunto: `Ingreso de Formato F1, FUT y Requisitos para Designación de Asesor (${stdCode})`,
      mensaje: `El tesista ${expediente.tesista_nombre} ha ingresado su solicitud de designación de Asesor (${nombreAsesorFinal}) adjuntando Formato F1, FUT y requisitos documentales. Requiere verificación en Mesa de Partes.`,
      documento_url: updated.formato_f1_url || dbService.getDocumentosPorExpediente(expediente.id).find(d => d.tipo_documento === 'FORMATO_F1')?.archivo_url,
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
    solicitante_dni: expediente.formato_a1_data?.tesista_dni || tesistaUser?.dni || '-',
    solicitante_codigo: expediente.formato_a1_data?.tesista_codigo || tesistaUser?.codigo_universitario || '-',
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
            {catalogoDocentes.map(doc => (
              <option key={doc.id} value={doc.id} disabled={doc.disponible === false}>
                {doc.disponible === false ? '[NO DISPONIBLE] ' : '[DISPONIBLE] '}
                {doc.nombre} — {doc.categoria} ({doc.asesorias_activas}/{doc.tope_asesorias ?? 3} asesorías){' '}
                {doc.renacyt ? `[RENACYT: ${doc.renacyt_nivel || 'Activo'}]` : ''}
              </option>
            ))}
          </select>

          {/* Tarjeta de Resumen del Docente */}
          <div className="p-3 bg-white border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900">{selectedAsesor.nombre}</span>
                <span
                  className={`font-extrabold text-[9px] px-2 py-0.5 rounded-full ${
                    selectedAsesor.disponible === false
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {selectedAsesor.disponible === false ? 'NO DISPONIBLE' : 'DISPONIBLE'}
                </span>
                {selectedAsesor.renacyt && (
                  <span className="bg-blue-100 text-blue-800 font-extrabold text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    RENACYT {selectedAsesor.renacyt_nivel} {selectedAsesor.renacyt_codigo ? `(${selectedAsesor.renacyt_codigo})` : ''}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Líneas: {selectedAsesor.lineas_especialidad.slice(0, 2).join(' • ')}
                {selectedAsesor.orcid ? ` • ORCID: ${selectedAsesor.orcid}` : ''}
              </p>
              {selectedAsesor.disponible === false && selectedAsesor.motivo_indisponibilidad && (
                <p className="text-[10px] font-bold text-rose-700 mt-0.5">
                  Indisponibilidad: {selectedAsesor.motivo_indisponibilidad}
                </p>
              )}
            </div>

            <div className="text-right flex-shrink-0">
              <span className="text-[10px] text-slate-500 block">Cupo Art. 7 RCU 068-2026</span>
              <span
                className={`font-bold text-xs font-mono ${
                  !validacionCupo.permitido ? 'text-rose-600' : 'text-undc-primary'
                }`}
              >
                {selectedAsesor.asesorias_activas} / {selectedAsesor.tope_asesorias ?? 3} asesorías activas
              </span>
              <span
                className={`text-[9px] font-semibold block ${
                  !validacionCupo.permitido ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {!validacionCupo.permitido ? 'Cupo/Disponibilidad Restringida' : 'Cupo Habilitado'}
              </span>
            </div>
          </div>

          {/* Alerta y Excepción de Cupo (>= 3 asesorías activas - Art. 7 RCU 068-2026) */}
          {validacionCupo.requiereExcepcion && !esAsesorExterno && (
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
                            file: f,
                            filename: f.name,
                            expedienteId: expediente.id,
                            categoria: 'DJ_ASESOR_EXTERNO',
                            skipExpedienteUpdate: true
                          });
                          if (!up.ok || !up.url) {
                            alert(up.error || 'Error al cargar la Declaración Jurada PDF.');
                            return;
                          }
                          setExtDeclaracionArchivo(up.url);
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
                  {r.codigo_publicacion} — {String(r.titulo_problema || '').substring(0, 65)}...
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
            {catalogoDocentes.filter(d => d.id !== asesorId && d.disponible !== false).map(doc => (
              <option key={doc.id} value={doc.id}>
                {doc.nombre} ({doc.categoria} • {doc.asesorias_activas}/{doc.tope_asesorias ?? 3} asesorías)
              </option>
            ))}
          </select>
        </div>

        {/* Checklist Real de Requisitos Documentales Etapa 1 + Formato F1 */}
        <ChecklistRequisitosEtapa1Panel
          expediente={expediente}
          currentUser={currentUser}
          modo="TESISTA"
          asesorPropuestoNombre={esAsesorExterno ? `${extGrado} ${extNombre.trim()}` : selectedAsesor.nombre}
          coasesorPropuestoNombre={selectedCoasesor?.nombre}
          onChecklistChange={() => setChecklistTick(t => t + 1)}
        />

        {errorNormativo && (
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-800 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorNormativo}</span>
          </div>
        )}

        {/* Previsualización de Documentos Oficiales: Formato A1 y FUT */}
        <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
          <h5 className="font-bold text-undc-primary text-xs uppercase tracking-wide flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-undc-primary" />
            <span>Documentos Autogenerados para Mesa de Partes (STD):</span>
          </h5>
          <p className="text-[11px] text-slate-600">
            La plataforma INGENIA UNDC ha estructurado sus datos oficiales en los formatos reglamentarios de la UNDC. Puede previsualizarlos o descargarlos en PDF antes del envío formal:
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

