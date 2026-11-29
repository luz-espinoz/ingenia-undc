import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  CheckCircle,
  Send,
  Eye,
  ShieldCheck,
  Building,
  AlertCircle
} from 'lucide-react';
import { ExpedienteTitulacion, InformeTecnicoData } from '../../types';
import { dbService, verificarChecklistEtapa1 } from '../../services/db';
import { DocenteInvestigador } from '../../data/docentesCatalog';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';
import { ChecklistRequisitosEtapa1Panel } from './ChecklistRequisitosEtapa1Panel';

interface InformeTecnicoAsesorFormProps {
  expediente: ExpedienteTitulacion;
  onEmitidoSuccess?: () => void;
}

export const InformeTecnicoAsesorForm: React.FC<InformeTecnicoAsesorFormProps> = ({
  expediente,
  onEmitidoSuccess
}) => {
  const [catalogoDocentes, setCatalogoDocentes] = useState<DocenteInvestigador[]>(() =>
    dbService.getCatalogoDocentes()
  );
  const [checklistTick, setChecklistTick] = useState(0);
  const currentUser = dbService.getCurrentUser();

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setCatalogoDocentes(dbService.getCatalogoDocentes());
    });
    return () => unsub();
  }, []);

  const [numeroInforme, setNumeroInforme] = useState(
    expediente.informe_tecnico_data?.numero_informe || 'INF-TÉC-082-2026-UI-FIA/UNDC'
  );
  const [pronunciamiento, setPronunciamiento] = useState<'PROCEDENTE' | 'NO_PROCEDENTE'>(
    expediente.informe_tecnico_data?.pronunciamiento === 'NO_PROCEDENTE' ? 'NO_PROCEDENTE' : 'PROCEDENTE'
  );
  const [analisis, setAnalisis] = useState(
    expediente.informe_tecnico_data?.analisis_viabilidad ||
      `Se verificó que el plan propuesto responde a las necesidades prioritarias del valle de Cañete y se alinea con la línea de investigación "${expediente.linea_investigacion}". El docente propuesto cumple con la categoría reglamentaria y cuenta con disponibilidad de carga de asesoría.`
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);

  const docente =
    catalogoDocentes.find(
      d =>
        d.id === expediente.asesor_id ||
        d.usuario_id === expediente.asesor_id ||
        d.nombre === expediente.asesor_nombre
    ) || catalogoDocentes[0];

  const docsChecklist = dbService.getDocumentosPorExpediente(expediente.id);
  const extraDocs = docsChecklist.length > 0 || expediente.requiere_checklist_etapa1 ? docsChecklist : undefined;
  const permisoInforme = dbService.checkPermisoAccion('E1_INFORME_TECNICO_ASESOR', expediente, {
    documentos: extraDocs
  });
  void checklistTick;

  const yaEmitido =
    (expediente.subactividad_etapa1 === 'INFORME_TECNICO_EMITIDO' ||
      expediente.subactividad_etapa1 === 'PENDIENTE_RD_ASESOR' ||
      expediente.subactividad_etapa1 === 'RESOLUCION_EMITIDA' ||
      expediente.subactividad_etapa1 === 'RD_ASESOR_DERIVADA_UI' ||
      expediente.subactividad_etapa1 === 'RD_ASESOR_RECEPCIONADA_UI' ||
      expediente.subactividad_etapa1 === 'NOTIFICADO_ETAPA2') &&
    expediente.informe_tecnico_data?.pronunciamiento !== 'NO_PROCEDENTE';

  const handleEmitir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permisoInforme.permitido) {
      alert(permisoInforme.motivo);
      return;
    }
    if (extraDocs) {
      const chk = verificarChecklistEtapa1(extraDocs, expediente.es_asesor_externo);
      if (!chk.completoYVerificado) {
        alert(chk.motivo || 'Debe verificar todos los requisitos documentales antes de emitir el Informe Técnico.');
        return;
      }
    }

    const informeData: InformeTecnicoData = {
      numero_informe: numeroInforme,
      fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }),
      expediente_id: expediente.id,
      pronunciamiento,
      analisis_viabilidad: analisis,
      verificacion_renacyt: Boolean(docente.renacyt),
      linea_pertinencia: true,
      resolucion_propuesta:
        pronunciamiento === 'PROCEDENTE'
          ? 'Proyecto de Resolución Decanal de Designación Oficial de Asesor de Tesis'
          : 'Devolución de Expediente por Observación Técnica',
      firma_directora: 'Dra. Elizabeth Ramos Huamán — Directora de la Unidad de Investigación'
    };

    try {
      dbService.emitirInformeTecnico(expediente.id, informeData);
      if (pronunciamiento === 'PROCEDENTE') {
        setFeedback(`Informe Técnico ${numeroInforme} (PROCEDENTE) emitido y elevado con éxito al Decanato.`);
        if (onEmitidoSuccess) onEmitidoSuccess();
      } else {
        setFeedback(
          `Informe Técnico ${numeroInforme} emitido como NO PROCEDENTE. El expediente fue devuelto al Tesista en estado OBSERVADO (no se eleva a Decanato).`
        );
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const previewData = {
    ...expediente,
    numero_informe: numeroInforme,
    pronunciamiento,
    fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-undc-primary bg-blue-50 px-2 py-0.5 rounded">
            Actividad 1.6: Evaluación Técnica de la Unidad de Investigación
          </span>
          <h3 className="text-base font-bold text-slate-900 mt-1">
            Emisión de Informe Técnico de Procedencia de Asesoría
          </h3>
          <p className="text-xs text-slate-500">
            Fiscalización de la línea de investigación, categorización docente y disponibilidad de carga
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Verificaciones Técnicas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Docente Asesor Evaluado</span>
          <p className="font-bold text-slate-900">{docente.nombre}</p>
          <p className="text-slate-500 text-[11px]">{docente.categoria} • {docente.dedicacion}</p>
          {docente.renacyt && (
            <span className="inline-block bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.2 rounded mt-1">
              RENACYT {docente.renacyt_nivel} (Acreditado)
            </span>
          )}
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Carga de Asesorías (Art. 7)</span>
          <p className="text-lg font-black text-undc-primary font-mono">
            {docente.asesorias_activas} / {docente.tope_asesorias ?? 3}
          </p>
          <span
            className={`font-bold text-[10px] flex items-center gap-1 ${
              docente.disponible === false
                ? 'text-rose-600'
                : docente.asesorias_activas <= (docente.tope_asesorias ?? 3)
                ? 'text-emerald-600'
                : 'text-amber-600'
            }`}
          >
            <CheckCircle className="w-3 h-3" />{' '}
            {docente.disponible === false
              ? 'Docente en licencia / no disponible'
              : 'Disponibilidad conforme al Art. 7 RCU 068-2026'}
          </span>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Articulación con Línea</span>
          <p className="font-semibold text-slate-800 line-clamp-2">{expediente.linea_investigacion}</p>
          <span className="text-emerald-600 font-bold text-[10px] flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Pertinencia validada
          </span>
        </div>
      </div>

      {/* Checklist de Requisitos Documentales Auditables por Unidad de Investigación */}
      <ChecklistRequisitosEtapa1Panel
        expediente={expediente}
        currentUser={currentUser}
        modo="UNIDAD_INVESTIGACION"
        onChecklistChange={() => setChecklistTick(t => t + 1)}
      />

      <form onSubmit={handleEmitir} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Número Correlativo de Informe Técnico:
            </label>
            <input
              type="text"
              required
              value={numeroInforme}
              onChange={e => setNumeroInforme(e.target.value)}
              disabled={yaEmitido}
              className="w-full p-2.5 border border-slate-300 rounded-lg font-mono font-bold text-undc-primary"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Pronunciamiento Técnico Vinculante:
            </label>
            <select
              value={pronunciamiento}
              onChange={e => setPronunciamiento(e.target.value as any)}
              disabled={yaEmitido}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-bold text-slate-900"
            >
              <option value="PROCEDENTE">PROCEDENTE — Recomienda emisión de Resolución Decanal</option>
              <option value="NO_PROCEDENTE">NO PROCEDENTE — Requiere subsanación</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">
            Fundamento del Análisis Técnico:
          </label>
          <textarea
            rows={3}
            required
            value={analisis}
            onChange={e => setAnalisis(e.target.value)}
            disabled={yaEmitido}
            className="w-full p-2.5 border border-slate-300 rounded-lg text-slate-800 font-sans"
          />
        </div>

        {!yaEmitido && !permisoInforme.permitido && (
          <CandadoAccionAlert permiso={permisoInforme} />
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <button
            type="button"
            onClick={() => setDocModalOpen(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-undc-primary" />
            <span>Previsualizar Informe Técnico con Membrete</span>
          </button>

          {yaEmitido ? (
            <div className="flex items-center gap-2 text-emerald-700 font-bold bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-300">
              <CheckCircle className="w-4 h-4" />
              <span>Informe Técnico Emitido y Elevado al Decanato</span>
            </div>
          ) : (
            <button
              type="submit"
              disabled={!permisoInforme.permitido}
              className="px-5 py-2.5 bg-undc-primary hover:bg-undc-primaryDark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-md transition-colors"
            >
              <Send className="w-4 h-4 text-undc-accent" />
              <span>Emitir Informe Técnico y Elevar a Decanato</span>
            </button>
          )}
        </div>
      </form>

      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        tipo="INFORME_TECNICO"
        data={previewData}
      />
    </div>
  );
};

