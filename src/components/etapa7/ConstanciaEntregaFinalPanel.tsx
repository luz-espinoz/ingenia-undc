import React, { useState } from 'react';
import {
  Award,
  CheckCircle,
  FileCheck,
  Download,
  Eye,
  Send,
  Building,
  ShieldCheck,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FolderCheck,
  FileText,
  Lock
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ConstanciaEntregaFinalData } from '../../types';
import { dbService, validarPermisoYPrecondicion, ANEXO9_DEPENDENCIA_ROLES } from '../../services/db';
import { CandadoAccionAlert } from '../common/TurnoEstadoBanner';

interface ConstanciaEntregaFinalPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
  onOpenDocumentModal: (tipo: any, data: any) => void;
  onSuccess?: () => void;
}

export const ConstanciaEntregaFinalPanel: React.FC<ConstanciaEntregaFinalPanelProps> = ({
  expediente,
  currentUser,
  onOpenDocumentModal,
  onSuccess
}) => {
  const constanciaRepoEmitida = !!expediente.constancia_repositorio_data;
  const constanciaEntregaEmitida = !!expediente.constancia_entrega_final_data || expediente.estado_expediente === 'CONCLUIDO';

  const [numeroConstancia, setNumeroConstancia] = useState(
    expediente.constancia_entrega_final_data?.numero_constancia || 'CEIF-2026-01289'
  );
  const [loading, setLoading] = useState(false);
  const [dossierAbierto, setDossierAbierto] = useState(true);
  const [anexo9State, setAnexo9State] = useState(() => dbService.getAnexo9NoAdeudo(expediente.id));

  const sellosAnexo9 = anexo9State.sellos || [];
  const totalSellosValidados = sellosAnexo9.filter(s => s.validado).length;
  const anexo9Completo = totalSellosValidados === 6;
  const permisoEmitirFinal = validarPermisoYPrecondicion('E7_EMITIR_CONSTANCIA_FINAL', currentUser.rol, expediente);

  const handleToggleSelloAnexo9 = (depId: any, currentVal: boolean) => {
    const permisoSello = validarPermisoYPrecondicion('E7_FIRMAR_ANEXO9_DEPENDENCIA', currentUser.rol, expediente, {
      dependenciaId: depId
    });
    if (!permisoSello.permitido) {
      alert(permisoSello.motivo);
      return;
    }
    try {
      const updated = dbService.actualizarFirmaDependenciaAnexo9(expediente.id, depId, !currentVal);
      setAnexo9State(updated);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Emitir Constancia de Entrega Final y Concluir Expediente
  const handleEmitirConstanciaFinal = () => {
    if (!permisoEmitirFinal.permitido) {
      alert(permisoEmitirFinal.motivo);
      return;
    }
    setLoading(true);

    const constancia: ConstanciaEntregaFinalData = {
      numero_constancia: numeroConstancia.trim(),
      fecha_emision: new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      expediente_id: expediente.id,
      codigo_std: expediente.codigo_std,
      tesista_nombre: expediente.tesista_nombre,
      tesista_codigo: expediente.formato_a1_data?.tesista_codigo || '202020311',
      tesista_dni: expediente.formato_a1_data?.tesista_dni || '75896321',
      facultad: expediente.facultad,
      escuela: expediente.escuela_profesional,
      titulo_tesis: expediente.titulo,
      asesor_nombre: expediente.asesor_nombre,
      numero_constancia_repositorio: expediente.constancia_repositorio_data?.numero_constancia || 'CR-2026-00451',
      directora_unidad_nombre: 'Dra. Elizabeth Ramos Huamán',
      resolucion_expediente_concluido: 'RD-N°-0580-2026-UNDC/FIA',
      qr_validacion: `QR-UNDC-CEIF-2026-${expediente.id}`,
      codigo_barras: `UNDC-CEIF-${Date.now().toString().slice(-8)}`,
      anexo9_no_adeudo: anexo9State
    };

    setTimeout(() => {
      dbService.emitirConstanciaEntregaFinalYConcluir(expediente.id, constancia);
      setLoading(false);
      if (onSuccess) onSuccess();
    }, 700);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Header Actividad 7.3 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-undc-primary text-white">
              Actividad 7.3
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Rol: Unidad de Investigación • Fase: Cierre • Recurso: Constancia de Entrega Final
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
            <Award className="w-5 h-5 text-undc-accent" />
            Emisión de Constancia de Entrega y Cierre Definitivo del Proceso
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Culminación formal del Proceso 1: Gestión de Titulación al 100%, derivación a Decanato para expedición de Diploma y consolidación de expediente.
          </p>
        </div>

        {constanciaEntregaEmitida ? (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-600 text-white text-xs font-black rounded-full shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-undc-accent" />
            EXPEDIENTE CULMINADO (100%)
          </span>
        ) : constanciaRepoEmitida ? (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-undc-primary text-xs font-bold rounded-full border border-blue-200">
            <Clock className="w-3.5 h-3.5" />
            Listo para Cierre
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
            Esperando Constancia de Repositorio
          </span>
        )}
      </div>

      {/* Semáforo Digital de 6 Firmas para el Anexo 9 — Constancia Institucional de No Adeudo */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-undc-primary bg-blue-100 px-2.5 py-0.5 rounded-full">
              ANEXO 9 REGLAMENTARIO • SEMÁFORO DIGITAL DE 6 FIRMAS
            </span>
            <h4 className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Constancia Institucional de No Adeudo (6 Dependencias UNDC)
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-black ${
                anexo9Completo
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {totalSellosValidados} / 6 Sellos Digitales Validados
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {sellosAnexo9.map(sello => {
            const permisoDep = validarPermisoYPrecondicion(
              'E7_FIRMAR_ANEXO9_DEPENDENCIA',
              currentUser.rol,
              expediente,
              { dependenciaId: sello.dependencia_id }
            );
            const rolesPermitidos = ANEXO9_DEPENDENCIA_ROLES[sello.dependencia_id]?.join(' / ') || 'Área';

            return (
              <button
                type="button"
                key={sello.dependencia_id}
                disabled={!permisoDep.permitido}
                title={permisoDep.permitido ? 'Clic para firmar/validar conformidad de tu área' : `Solo autorizado para: ${rolesPermitidos}`}
                onClick={() => handleToggleSelloAnexo9(sello.dependencia_id, sello.validado)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  !permisoDep.permitido
                    ? 'cursor-not-allowed opacity-80 ' + (sello.validado ? 'bg-white border-emerald-200' : 'bg-slate-100 border-slate-200')
                    : sello.validado
                    ? 'cursor-pointer bg-white border-emerald-400 shadow-xs hover:ring-2 hover:ring-emerald-300'
                    : 'cursor-pointer bg-amber-50/70 border-amber-400 hover:bg-amber-100/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <span className="font-bold text-slate-900 leading-snug">{sello.nombre_dependencia}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 inline-flex items-center gap-1 ${
                      sello.validado ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                    }`}
                  >
                    {!permisoDep.permitido && <Lock className="w-2.5 h-2.5" />}
                    {sello.validado ? '✓ SELLADO' : 'PENDIENTE'}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 w-full gap-2">
                  <span className="truncate">{sello.responsable}</span>
                  <span className="font-mono text-[9px] text-emerald-700 font-bold shrink-0">
                    {sello.sello_digital || `Solo ${rolesPermitidos}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Si aún no se emitió la Constancia de Entrega Final */}
      {!constanciaEntregaEmitida && (
        <div className="p-5 rounded-2xl border-2 border-dashed border-undc-accent/80 bg-gradient-to-r from-amber-50/50 via-white to-blue-50/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-undc-accent" />
                Oficializar Cierre de Titulación y Emitir Constancia Final
              </h4>
              <p className="text-xs text-slate-600 mt-1 max-w-xl">
                Al emitir la Constancia de Entrega de Informe Final, la Unidad de Investigación da por concluido al 100% el trámite de titulación, archiva el expediente en STD y notifica a Decanato para la impresión del Diploma de Grado.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="text"
                value={numeroConstancia}
                onChange={e => setNumeroConstancia(e.target.value)}
                placeholder="CEIF-2026-01289"
                className="px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-undc-primary bg-white w-36 text-center"
              />

              <button
                type="button"
                onClick={handleEmitirConstanciaFinal}
                disabled={loading || !constanciaRepoEmitida || !anexo9Completo || !permisoEmitirFinal.permitido}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                  constanciaRepoEmitida && anexo9Completo && permisoEmitirFinal.permitido
                    ? 'bg-undc-primary hover:bg-undc-primary/90 text-white shadow-blue-900/20'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                }`}
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Concluyendo Expediente...</span>
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4 text-undc-accent" />
                    <span>Emitir Constancia de Entrega Final y Concluir (100%)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!permisoEmitirFinal.permitido && (
            <CandadoAccionAlert permiso={permisoEmitirFinal} />
          )}

          {!constanciaRepoEmitida && (
            <p className="text-[11px] text-amber-800 bg-amber-100/70 p-2.5 rounded-lg border border-amber-200">
              * Nota: Para emitir la Constancia de Entrega Final, primero la Dirección de Biblioteca Central debe emitir la Constancia de Repositorio (Actividad 7.2).
            </p>
          )}
        </div>
      )}

      {/* Si la Constancia de Entrega Final ya fue emitida: Banner de Éxito y Tarjeta Institucional */}
      {constanciaEntregaEmitida && expediente.constancia_entrega_final_data && (
        <div className="space-y-6">
          {/* Banner de Felicitación Institucional */}
          <div className="bg-gradient-to-r from-emerald-800 to-undc-primary rounded-2xl p-6 text-white shadow-lg border-2 border-undc-accent">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="bg-undc-accent text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    PROCESO 1 CONCLUIDO AL 100%
                  </span>
                  <span className="text-xs text-emerald-200">
                    Resolución de Decanato para Diploma en trámite
                  </span>
                </div>
                <h3 className="text-xl font-bold font-serif flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-undc-accent" />
                  ¡Felicitaciones, {expediente.tesista_nombre}!
                </h3>
                <p className="text-xs text-slate-200 max-w-2xl leading-relaxed">
                  Has culminado satisfactoriamente las siete (07) etapas del Proceso de Titulación en la Universidad Nacional de Cañete. Tu expediente ha sido registrado y archivado con éxito en el Sistema de Trámite Documentario (STD) y derivado a Decanato para la emisión de tu Título Profesional.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onOpenDocumentModal('CONSTANCIA_ENTREGA_FINAL', {
                      ...expediente.constancia_entrega_final_data,
                      anexo9_no_adeudo: anexo9State
                    })
                  }
                  className="px-4 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-4 h-4" />
                  <span>Ver Constancia Oficial + Anexo 9</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenDocumentModal('CONSTANCIA_ENTREGA_FINAL', {
                      ...expediente.constancia_entrega_final_data,
                      anexo9_no_adeudo: anexo9State
                    })
                  }
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Imprimir / Descargar PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tarjeta de Constancia de Entrega Final Emitida */}
          <div className="rounded-2xl border-2 border-undc-accent bg-white p-6 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full border-2 border-undc-accent bg-amber-50 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6 text-undc-primary" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-undc-primary block">
                    CONSTANCIA DE ENTREGA DE INFORME FINAL — UNIDAD DE INVESTIGACIÓN
                  </span>
                  <h4 className="text-base font-black text-slate-900 font-serif">
                    {expediente.constancia_entrega_final_data.numero_constancia}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Suscrita digitalmente por Dra. Elizabeth Ramos Huamán • Directora de la Unidad de Investigación
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-500 block">Expediente STD:</span>
                <span className="font-mono text-xs font-bold text-slate-800">
                  {expediente.constancia_entrega_final_data.codigo_std}
                </span>
                <span className="text-[9px] text-slate-400 block">
                  Emisión: {expediente.constancia_entrega_final_data.fecha_emision}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-500 text-[10px] block">Graduando(a):</span>
                <span className="font-bold text-slate-900 block">{expediente.constancia_entrega_final_data.tesista_nombre}</span>
                <span className="text-[10px] text-slate-500">Código: {expediente.constancia_entrega_final_data.tesista_codigo}</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-500 text-[10px] block">Constancia de Repositorio:</span>
                <span className="font-mono font-bold text-undc-primary block">
                  {expediente.constancia_entrega_final_data.numero_constancia_repositorio}
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold">Depósito ALICIA/RENATI Aprobado</span>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-slate-500 text-[10px] block">Pase a Decanato:</span>
                <span className="font-semibold text-slate-800 block">Emisión de Diploma de Título</span>
                <span className="text-[10px] text-slate-500 font-mono">Oficio STD-2026-UI</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expediente Digital Culminado: Dossier Consolidado con las 7 Etapas */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setDossierAbierto(!dossierAbierto)}
          className="w-full p-4 bg-slate-50 hover:bg-slate-100 text-left flex items-center justify-between transition-colors border-b border-slate-200"
        >
          <div className="flex items-center gap-2.5">
            <FolderCheck className="w-5 h-5 text-undc-primary" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Expediente Digital Culminado — Histórico Oficial de las 7 Etapas
              </h4>
              <p className="text-[11px] text-slate-500">
                Todos los documentos generados con validez oficial, firmas digitales y trazabilidad STD disponibles para consulta.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-undc-primary bg-blue-100/70 px-2.5 py-1 rounded-full">
              7 Etapas Completadas
            </span>
            {dossierAbierto ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </div>
        </button>

        {dossierAbierto && (
          <div className="p-4 space-y-3 divide-y divide-slate-100">
            {/* Etapa 1 */}
            <div className="pt-2 first:pt-0">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">1</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 1: Solicitud y Asesor</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDocumentModal('FUT', {
                    codigo_std: expediente.codigo_std,
                    solicitante_nombre: expediente.tesista_nombre,
                    solicitante_codigo: expediente.formato_a1_data?.tesista_codigo || '202020311',
                    solicitante_dni: expediente.formato_a1_data?.tesista_dni || '75896321',
                    facultad: expediente.facultad,
                    escuela: expediente.escuela_profesional,
                    fundamentacion_petitorio: 'Solicitud formal de Designación de Asesor de Tesis'
                  })}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                >
                  <span className="truncate">FUT Solicitud de Asesor</span>
                  <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                </button>

                {expediente.formato_a1_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('FORMATO_A1', expediente.formato_a1_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">Formato A1 de Plan de Tesis</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}

                {expediente.informe_tecnico_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('INFORME_TECNICO', expediente.informe_tecnico_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">Informe Técnico UI Asesor</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}
              </div>
            </div>

            {/* Etapa 2 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">2</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 2: Proyecto y Jurado</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {expediente.resolucion_jurados_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('RESOLUCION_JURADOS', expediente.resolucion_jurados_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">RD Oficialización de Jurados</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => alert(`Visualizando Proyecto de Tesis PDF: ${expediente.proyecto_url}`)}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                >
                  <span className="truncate">Proyecto de Tesis Registrado</span>
                  <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                </button>
              </div>
            </div>

            {/* Etapa 3 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">3</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 3: Dictamen de Proyecto</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {expediente.resolucion_aprobacion_proyecto_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('RESOLUCION_APROBACION_PROYECTO', expediente.resolucion_aprobacion_proyecto_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">RD Aprobación de Proyecto</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}
              </div>
            </div>

            {/* Etapa 4 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">4</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 4: Ejecución e Informes Parciales (90, 180, 270d)</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada (3 Informes)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span>Inf. 1 (90d): Aprobado 100%</span>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span>Inf. 2 (180d): Aprobado 100%</span>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span>Inf. 3 (270d): Aprobado 100%</span>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </div>
            </div>

            {/* Etapa 5 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">5</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 5: Evaluación Informe Final y Programación</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {expediente.resolucion_sustentacion_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('RESOLUCION_SUSTENTACION', expediente.resolucion_sustentacion_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">RD Programación Sustentación</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
                  <span>Tasas STD de Sustentación</span>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </div>
            </div>

            {/* Etapa 6 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center justify-center">6</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 6: Sustentación Pública y Observaciones</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Completada</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {expediente.acta_sustentacion_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('ACTA_SUSTENTACION', expediente.acta_sustentacion_data)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span className="truncate">Acta de Sustentación Oficial</span>
                    <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenDocumentModal('HOJA_CONFORMIDAD', {
                    expediente_id: expediente.id,
                    codigo_std: expediente.codigo_std,
                    tesista_nombre: expediente.tesista_nombre,
                    titulo_tesis: expediente.titulo,
                    fecha_sustentacion: expediente.acta_sustentacion_data?.fecha_sustentacion || '04/11/2026',
                    presidente_nombre: expediente.acta_sustentacion_data?.presidente_nombre || 'Dr. Roberto Flores',
                    secretario_nombre: expediente.acta_sustentacion_data?.secretario_nombre || 'Mg. Ana Solano',
                    vocal_nombre: expediente.acta_sustentacion_data?.vocal_nombre || 'Dr. Jorge Carrión',
                    comentarios: expediente.hoja_conformidad_data?.comentarios || 'Observaciones subsanadas a satisfacción.'
                  })}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 flex items-center justify-between"
                >
                  <span className="truncate">Hoja de Conformidad Firmada</span>
                  <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                </button>
              </div>
            </div>

            {/* Etapa 7 */}
            <div className="pt-3">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-undc-accent text-slate-950 text-[10px] font-black flex items-center justify-center">7</span>
                  <span className="text-xs font-bold text-slate-900">Etapa 7: Repositorio y Cierre Definitivo</span>
                </div>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">Culminada al 100%</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {expediente.constancia_repositorio_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('CONSTANCIA_REPOSITORIO', expediente.constancia_repositorio_data)}
                    className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-left text-xs font-bold text-emerald-900 flex items-center justify-between"
                  >
                    <span className="truncate">Constancia de Repositorio (CR)</span>
                    <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0 ml-1" />
                  </button>
                )}

                {expediente.constancia_entrega_final_data && (
                  <button
                    type="button"
                    onClick={() => onOpenDocumentModal('CONSTANCIA_ENTREGA_FINAL', expediente.constancia_entrega_final_data)}
                    className="p-2 rounded-lg border border-undc-accent bg-amber-50 hover:bg-amber-100 text-left text-xs font-bold text-slate-950 flex items-center justify-between"
                  >
                    <span className="truncate">Constancia Entrega Final (CEIF)</span>
                    <Eye className="w-3.5 h-3.5 text-slate-900 shrink-0 ml-1" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

