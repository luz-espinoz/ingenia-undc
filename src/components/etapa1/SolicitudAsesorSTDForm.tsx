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
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [modalTipo, setModalTipo] = useState<'FORMATO_A1' | 'FUT'>('FORMATO_A1');
  const [isSubmitted, setIsSubmitted] = useState(expediente.subactividad_etapa1 === 'INGRESADO_STD');

  const selectedAsesor = CATALOGO_DOCENTES_UNDC.find(d => d.id === asesorId) || CATALOGO_DOCENTES_UNDC[0];
  const selectedCoasesor = CATALOGO_DOCENTES_UNDC.find(d => d.id === coasesorId);

  const handleOpenDocModal = (tipo: 'FORMATO_A1' | 'FUT') => {
    setModalTipo(tipo);
    setDocModalOpen(true);
  };

  const handleSubmitSTD = (e: React.FormEvent) => {
    e.preventDefault();

    const stdCode = expediente.codigo_std || `STD-2026-00${Math.floor(500 + Math.random() * 99)}`;

    const updated: ExpedienteTitulacion = {
      ...expediente,
      codigo_std: stdCode,
      asesor_id: selectedAsesor.id,
      asesor_nombre: selectedAsesor.nombre,
      coasesor_id: selectedCoasesor ? selectedCoasesor.id : undefined,
      coasesor_nombre: selectedCoasesor ? selectedCoasesor.nombre : undefined,
      subactividad_etapa1: 'INGRESADO_STD',
      comentarios_recientes: `Solicitud con FUT y Formato A1 ingresada formalmente a Mesa de Partes (STD). Código: ${stdCode}. Pendiente de recepción.`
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
              <span className="text-[10px] text-slate-500 block">Carga de Asesorías Activas</span>
              <span className="font-bold text-xs text-undc-primary font-mono">
                {selectedAsesor.asesorias_activas} / 5 simultáneas
              </span>
              <span className="text-[9px] text-emerald-600 font-semibold block">Disponible</span>
            </div>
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

        {/* Submit to Mesa de Partes */}
        <div className="pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-slate-500 text-[11px] flex items-center gap-1.5">
            <Building className="w-4 h-4 text-slate-400" />
            <span>El trámite será recibido por la ventanilla virtual de Mesa de Partes (STD).</span>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all ring-2 ring-undc-accent/50"
          >
            <Send className="w-4 h-4 text-undc-accent" />
            <span>Ingresar Formalmente a Mesa de Partes (STD)</span>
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

