import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  ArrowRight,
  Clock,
  X
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  FeriaFinfoLogistica,
  Usuario
} from '../../types';
import {
  dbService,
  validarPermisoYPrecondicion,
  validarPermisoFinfo
} from '../../services/db';
import { proyectosApi } from '../../services/proyectosApi';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';
import { emitAppToast } from '../common/ToastContainer';
import { ChecklistRequisitosEtapa1Panel } from '../etapa1/ChecklistRequisitosEtapa1Panel';
import { MesaPartesBandejaTabla } from '../gedipi/MesaPartesBandejaTabla';
import { SolicitudesUsuarioUiPanel } from '../etapa1/SolicitudesUsuarioUiPanel';

interface AdminBandejaPendientesProps {
  currentUser: Usuario;
  onFirmarDecanato?: (expediente: ExpedienteTitulacion, tipo: 'ASESOR' | 'JURADOS' | 'PROYECTO' | 'SUSTENTACION' | 'FINFO') => void;
  onOpenSTDBandeja?: () => void;
  onOpenFinfoModal?: () => void;
}

export interface TramitePendienteRow {
  id: string;
  codigo: string;
  titulo: string;
  subtitulo: string;
  estadoEtapa: string;
  accionLabel: string;
  onExecute: () => void;
}

export function buildAdminPendientesRows(params: {
  currentUser: Usuario;
  expedientes: ExpedienteTitulacion[];
  ferias: FeriaFinfoLogistica[];
  onFirmarDecanato?: (expediente: ExpedienteTitulacion, tipo: 'ASESOR' | 'JURADOS' | 'PROYECTO' | 'SUSTENTACION' | 'FINFO') => void;
  onOpenFinfoModal?: () => void;
  onInspectEtapa1?: (expediente: ExpedienteTitulacion) => void;
  onDone?: () => void;
}): TramitePendienteRow[] {
  const { currentUser, expedientes, ferias, onFirmarDecanato, onOpenFinfoModal, onInspectEtapa1, onDone } = params;
  const rows: TramitePendienteRow[] = [];
  const rol = currentUser.rol;
  const hoy = new Date().toISOString().substring(0, 10);
  const refresh = () => onDone?.();

    // -----------------------------------------------------------------------
    // 1. MESA DE PARTES (STD)
    // -----------------------------------------------------------------------
    if (rol === 'Mesa de Partes (STD)') {
      for (const exp of expedientes) {
        const docsExp = dbService.getDocumentosPorExpediente(exp.id);
        const extraDocs = docsExp.length > 0 || exp.requiere_checklist_etapa1 ? docsExp : undefined;
        const enBandejaMpE1 =
          exp.etapa_actual === 1 &&
          (exp.estado_std_etapa1 === 'INGRESADO_STD' ||
            (!exp.requiere_checklist_etapa1 &&
              (exp.subactividad_etapa1 === 'INGRESADO_STD' ||
                exp.subactividad_etapa1 === 'PENDIENTE_DERIVACION_STD' ||
                exp.subactividad_etapa1 === 'SOLICITUD_USUARIO')));

        if (enBandejaMpE1) {
          const check = validarPermisoYPrecondicion('E1_DERIVAR_STD', rol, exp, { documentos: extraDocs });
          if (check.permitido) {
            const realStdLabel = exp.codigo_tramite_std_externo || exp.codigo_std || exp.codigo_proyecto_institucional || exp.id;
            rows.push({
              id: `std-e1-${exp.id}`,
              codigo: realStdLabel,
              titulo: exp.titulo,
              subtitulo: `Proyecto ${exp.codigo_proyecto_institucional || exp.id} • Tesista: ${exp.tesista_nombre} • Solicitud Designación de Asesor`,
              estadoEtapa: `Trámite STD (${realStdLabel}) — Verificación de Cargo y Derivación`,
              accionLabel: onInspectEtapa1 ? 'Derivar a UI' : 'Derivar a UI',
              onExecute: () => {
                if (onInspectEtapa1) {
                  onInspectEtapa1(exp);
                  return;
                }
                void (async () => {
                  try {
                    await proyectosApi.derivarUiEtapa1(
                      exp.id,
                      'Cargo y requisitos conformes en STD. Derivado a la Unidad de Investigación.'
                    ).catch(() => {});
                    dbService.derivarExpedienteSTD(
                      exp.id,
                      'Mesa de Partes (STD)',
                      'Unidad de Investigación',
                      'Expediente foliado y derivado por Mesa de Partes (STD) a la Unidad de Investigación.'
                    );
                    emitAppToast({ title: 'Derivado vía STD', message: `${realStdLabel} enviado a Unidad de Investigación.`, variant: 'success' });
                    refresh();
                  } catch (err: any) {
                    emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                  }
                })();
              }
            });
          }
        }
        if (exp.etapa_actual === 2 && validarPermisoYPrecondicion('E2_RECEPCIONAR_DERIVAR_FUT_MP', rol, exp).permitido && !exp.solicitud_jurado_fut_data?.derivado_a_ui) {
          rows.push({
            id: `std-e2-fut-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Tesista: ${exp.tesista_nombre} • FUT (${exp.solicitud_jurado_fut_data?.codigo_fut || exp.codigo_std}) solicitando Jurados`,
            estadoEtapa: 'Ingreso FUT en Mesa de Partes (Etapa 2)',
            accionLabel: 'Derivar a UI',
            onExecute: () => {
              try {
                dbService.recepcionarDerivarFutJuradoMesaPartes(exp.id);
                emitAppToast({ title: 'FUT Derivado', message: `FUT de ${exp.codigo_std} recepcionado y derivado a la Unidad de Investigación.`, variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
              }
            }
          });
        }
        const sust = dbService.getSustentacionByExpediente(exp.id);
        const checkTupa = validarPermisoYPrecondicion('E5_VALIDAR_TASAS_TUPA', rol, exp, { sust });
        if (checkTupa.permitido && !sust?.pago_tasas_validado) {
          rows.push({
            id: `std-tupa-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Tesista: ${exp.tesista_nombre} • Tasas de Sustentación`,
            estadoEtapa: 'Validación de Voucher TUPA (Etapa 5)',
            accionLabel: 'Validar Voucher TUPA',
            onExecute: () => {
              const res = dbService.registrarYValidarPagoTasasSTD(exp.id, {
                numeroOperacion: `OP-BN-${Date.now().toString().slice(-6)}`,
                monto: 480,
                fechaPago: hoy,
                archivoVoucher: `Voucher_TUPA_${exp.codigo_std}.pdf`
              });
              if (!res.ok) {
                emitAppToast({ title: 'Antifraude TUPA', message: res.error || 'No se pudo validar.', variant: 'warning' });
                return;
              }
              emitAppToast({ title: 'Tasas Validadas', message: `Voucher registrado para ${exp.codigo_std}.`, variant: 'success' });
              refresh();
            }
          });
        }
      }
    }

    // -----------------------------------------------------------------------
    // 2. UNIDAD DE INVESTIGACIÓN
    // -----------------------------------------------------------------------
    if (rol === 'Unidad de Investigación') {
      for (const exp of expedientes) {
        const jur = dbService.getJuradoByExpedienteId(exp.id);
        const sust = dbService.getSustentacionByExpediente(exp.id);

        if (
          exp.etapa_actual === 2 &&
          !exp.acta_comite_data &&
          (exp.estado_eleccion_jurado === 'EN_UI' ||
            (exp.solicitud_jurado_fut_data?.derivado_a_ui &&
              exp.estado_eleccion_jurado !== 'EN_COMITE_INVESTIGACION' &&
              exp.estado_eleccion_jurado !== 'EN_DECANATO_RD' &&
              exp.estado_eleccion_jurado !== 'JURADO_DESIGNADO'))
        ) {
          rows.push({
            id: `ui-elevar-comite-${exp.id}`,
            codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
            titulo: exp.titulo,
            subtitulo: `Tesista: ${exp.tesista_nombre} • Solicitud de Jurado derivada por Mesa de Partes (STD)`,
            estadoEtapa: 'Etapa 2 — Recepción UI y Elevación a Comité de Investigación',
            accionLabel: 'Elevar al Comité de Investigación',
            onExecute: () => {
              void (async () => {
                try {
                  await proyectosApi
                    .elevarJuradoAComite(
                      exp.id,
                      'FUT de Designación de Jurados verificado por la Unidad de Investigación. Se eleva al Comité de Investigación.'
                    )
                    .catch(err => {
                      if (String(err?.message || '').includes('409')) throw err;
                    });
                  try {
                    dbService.derivarComiteInvestigacionSTD(exp.id);
                  } catch {
                    // Sincronizado con PostgreSQL
                  }
                  emitAppToast({
                    title: 'Elevado al Comité de Investigación',
                    message: `${exp.codigo_proyecto_institucional || exp.codigo_std} pasó a turno de Comité de Investigación.`,
                    variant: 'success'
                  });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              })();
            }
          });
        }

        if (exp.etapa_actual === 1 && !exp.informe_tecnico_data) {
          const docsExpUi = dbService.getDocumentosPorExpediente(exp.id);
          const extraDocsUi = docsExpUi.length > 0 || exp.requiere_checklist_etapa1 ? docsExpUi : undefined;
          const c = validarPermisoYPrecondicion('E1_INFORME_TECNICO_ASESOR', rol, exp, { documentos: extraDocsUi });
          const codigoUiLabel = exp.codigo_tramite_std_externo || exp.codigo_std || exp.codigo_proyecto_institucional || exp.id;

          if (c.permitido) {
            rows.push({
              id: `ui-inf-${exp.id}`,
              codigo: codigoUiLabel,
              titulo: exp.titulo,
              subtitulo: `Proyecto ${exp.codigo_proyecto_institucional || exp.id} • Tesista: ${exp.tesista_nombre} • Asesor: ${exp.asesor_nombre}`,
              estadoEtapa: 'Etapa 1 — Emisión de Informe Técnico',
              accionLabel: 'Dar V°B° a Requisitos y Emitir Informe Técnico',
              onExecute: () => {
                try {
                  dbService.emitirInformeTecnico(exp.id, {
                    numero_informe: `INF-TEC-UI-${String(Math.floor(100 + Math.random() * 900))}-2026`,
                    fecha_emision: hoy,
                    expediente_id: exp.id,
                    pronunciamiento: 'PROCEDENTE',
                    analisis_viabilidad: 'Tema pertinente con las líneas de investigación UNDC y asesor con carga habilitada (<= 3).',
                    verificacion_renacyt: true,
                    linea_pertinencia: true,
                    resolucion_propuesta: 'Se recomienda designación oficial por Decanato.',
                    firma_directora: currentUser.nombre
                  });
                  emitAppToast({ title: 'Informe Técnico Emitido', message: `${codigoUiLabel} elevado a Decanato.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Error', message: err.message, variant: 'warning' });
                }
              }
            });
          } else if (exp.estado_std_etapa1 === 'DERIVADO_A_UI' && onInspectEtapa1) {
            rows.push({
              id: `ui-verif-e1-${exp.id}`,
              codigo: codigoUiLabel,
              titulo: exp.titulo,
              subtitulo: `Proyecto ${exp.codigo_proyecto_institucional || exp.id} • Tesista: ${exp.tesista_nombre} • STD: ${exp.codigo_tramite_std_externo || 'Derivado por MP'}`,
              estadoEtapa: 'Etapa 1 — Verificación de 3 PDFs (Derivado por Mesa de Partes)',
              accionLabel: 'Revisar PDFs y Verificar Requisitos',
              onExecute: () => onInspectEtapa1(exp)
            });
          }
        }

        if (exp.etapa_actual === 1 && exp.resolucion_asesor_nro) {
          const checkRecUI = validarPermisoYPrecondicion('E1_RECEPCIONAR_RD_UI', rol, exp);
          if (checkRecUI.permitido && !exp.resolucion_asesor_data?.recepcionada_ui) {
            rows.push({
              id: `ui-rec-rd1-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `RD Asesor derivada por Decanato: ${exp.resolucion_asesor_nro}`,
              estadoEtapa: 'Etapa 1 — Recepción Formal de RD Asesor',
              accionLabel: 'Registrar Recepción de RD',
              onExecute: () => {
                try {
                  dbService.recepcionarResolucionAsesorUnidad(exp.id);
                  emitAppToast({ title: 'RD Recepcionada', message: `Recepción formal registrada para ${exp.resolucion_asesor_nro}.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
          const c = validarPermisoYPrecondicion('E1_NOTIFICAR_PASE_ETAPA2', rol, exp);
          if (c.permitido) {
            rows.push({
              id: `ui-p2-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `RD Asesor recepcionada: ${exp.resolucion_asesor_nro}`,
              estadoEtapa: 'Etapa 1 — Envío a Tesista/Asesor y Pase a Etapa 2',
              accionLabel: 'Enviar RD al Tesista/Asesor y Pasar a Etapa 2',
              onExecute: () => {
                dbService.notificarResolucionYPasarEtapa2(exp.id);
                emitAppToast({ title: 'Pase a Etapa 2', message: `${exp.codigo_std} habilitado para subir Anteproyecto.`, variant: 'success' });
                refresh();
              }
            });
          }
        }

        if (exp.etapa_actual === 2 && !exp.similitud_validada_ui && exp.vbo_asesor_proyecto?.emitido) {
          rows.push({
            id: `ui-sim2-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Similitud actual: ${exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}% (Tope <= 20%)`,
            estadoEtapa: 'Etapa 2 — Validación Similitud UI',
            accionLabel: 'Validar Similitud (<= 20% RCO 503)',
            onExecute: () => {
              try {
                dbService.validarSimilitudEtapa2UI(exp.id, exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 8.4, 'Conforme RCO N° 503-2025.');
                emitAppToast({ title: 'Similitud Validada', message: 'Habilitado para terna de jurados en Comité.', variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
              }
            }
          });
        }

        if (exp.etapa_actual === 2 && (exp.resolucion_jurado_nro || jur?.resolucion_jurado)) {
          const checkPase3 = validarPermisoYPrecondicion('E2_NOTIFICAR_PASE_ETAPA3', rol, exp, { jurado: jur });
          if (checkPase3.permitido) {
            rows.push({
              id: `ui-p3-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `RD Jurado: ${exp.resolucion_jurado_nro || jur?.resolucion_jurado}`,
              estadoEtapa: 'Etapa 2 — Pase a Etapa 3',
              accionLabel: 'Notificar Jurados y Pasar a Etapa 3',
              onExecute: () => {
                try {
                  dbService.recepcionarResolucionJuradoYPasarEtapa3(exp.id);
                  emitAppToast({
                    title: 'Pase a Etapa 3 Formalizado',
                    message: `${exp.codigo_std} trasladado a Etapa 3 y notificado a los 3 Jurados Evaluadores.`,
                    variant: 'success'
                  });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo Reglamentario', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }

        if (exp.etapa_actual === 3 && exp.resolucion_aprobacion_proyecto) {
          const checkPase4 = validarPermisoYPrecondicion('E3_PASAR_ETAPA4', rol, exp, { jurado: jur });
          if (checkPase4.permitido) {
            rows.push({
              id: `ui-p4-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `RD Proyecto: ${exp.resolucion_aprobacion_proyecto}`,
              estadoEtapa: 'Etapa 3 — Pase a Ejecución (Etapa 4)',
              accionLabel: 'Oficializar Pase a Etapa 4',
              onExecute: () => {
                try {
                  dbService.oficializarAprobacionProyectoYPasarEtapa4(exp.id);
                  emitAppToast({ title: 'Pase a Etapa 4', message: `${exp.codigo_std} habilitado para informes 90/180/270d.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }

        if (exp.etapa_actual === 4) {
          const infs = dbService.getInformesByExpediente(exp.id);
          const checkPase5 = validarPermisoYPrecondicion('E4_DESBLOQUEAR_ETAPA5', rol, exp, { informes: infs });
          if (checkPase5.permitido) {
            rows.push({
              id: `ui-p5-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: '3 de 3 Informes Parciales aprobados por Asesor',
              estadoEtapa: 'Etapa 4 — Habilitación de Informe Final (Etapa 5)',
              accionLabel: 'Habilitar Etapa 5 (Informe Final)',
              onExecute: () => {
                try {
                  dbService.desbloquearEtapa5(exp.id);
                  emitAppToast({ title: 'Etapa 5 Desbloqueada', message: `${exp.codigo_std} listo para subir Informe Final.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }

        if (exp.etapa_actual === 5 && exp.informe_final_url && !exp.constancia_similitud_anexo2_emitida) {
          rows.push({
            id: `ui-anx2-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Tesista: ${exp.tesista_nombre} • Informe Final listo`,
            estadoEtapa: 'Etapa 5 — Constancia de Similitud Anexo 2',
            accionLabel: 'Emitir Constancia Anexo 2',
            onExecute: () => {
              try {
                dbService.emitirConstanciaSimilitudAnexo2(exp.id, exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 9.2, 'Originalidad verificada.');
                emitAppToast({ title: 'Constancia Anexo 2 Emitida', message: 'Jurado habilitado para Dictamen de Aptitud.', variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
              }
            }
          });
        }

        if (exp.etapa_actual === 5 && (exp.resolucion_sustentacion_nro || sust?.resolucion_sustentacion)) {
          const checkPase6 = validarPermisoYPrecondicion('E5_NOTIFICAR_PASE_ETAPA6', rol, exp, { sust });
          if (checkPase6.permitido) {
            rows.push({
              id: `ui-p6-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `RD Sustentación: ${exp.resolucion_sustentacion_nro || sust?.resolucion_sustentacion}`,
              estadoEtapa: 'Etapa 5 — Citación a Sustentación (Etapa 6)',
              accionLabel: 'Citar Jurados y Pasar a Etapa 6',
              onExecute: () => {
                try {
                  dbService.notificarCitacionProtocolarYPasarEtapa6(exp.id);
                  emitAppToast({ title: 'Pase a Etapa 6', message: `${exp.codigo_std} habilitado para Acto de Sustentación.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }

        if (exp.etapa_actual === 6 && (exp.hoja_conformidad_data?.firmada || sust?.hoja_conformidad_firmada)) {
          const checkPase7 = validarPermisoYPrecondicion('E6_PASAR_ETAPA7', rol, exp, { sust });
          if (checkPase7.permitido) {
            rows.push({
              id: `ui-p7-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: 'Hoja de Conformidad firmada por Jurado Evaluador',
              estadoEtapa: 'Etapa 6 — Pase a Repositorio (Etapa 7)',
              accionLabel: 'Formalizar Pase a Etapa 7',
              onExecute: () => {
                try {
                  dbService.formalizarPaseEtapa7Repositorio(exp.id);
                  emitAppToast({ title: 'Pase a Etapa 7', message: `${exp.codigo_std} listo para Repositorio Institucional.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }

        if (exp.etapa_actual === 7 && exp.constancia_repositorio_data && (exp.estado_expediente as string) !== 'CONCLUIDO') {
          const an9 = dbService.getAnexo9NoAdeudo(exp.id);
          const allSeals = Boolean(
            an9.oti_reniec &&
              an9.escuela_laboratorio &&
              an9.biblioteca_central &&
              an9.abastecimiento_patrimonio &&
              an9.tesoreria_tupa &&
              an9.contabilidad_subvenciones
          );
          if (allSeals) {
            rows.push({
              id: `ui-ceif-${exp.id}`,
              codigo: exp.codigo_std,
              titulo: exp.titulo,
              subtitulo: `Tesista: ${exp.tesista_nombre} • Repositorio + Anexo 9 completo`,
              estadoEtapa: 'Etapa 7 — Cierre Final CEIF',
              accionLabel: 'Emitir Constancia Entrega Final',
              onExecute: () => {
                try {
                  const numCeif = `CEIF-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
                  dbService.emitirConstanciaEntregaFinalYConcluir(exp.id, {
                    numero_constancia: numCeif,
                    fecha_emision: hoy,
                    expediente_id: exp.id,
                    codigo_std: exp.codigo_std,
                    tesista_nombre: exp.tesista_nombre,
                    tesista_codigo: '202010452',
                    tesista_dni: '74125896',
                    facultad: exp.facultad,
                    escuela: exp.escuela_profesional,
                    titulo_tesis: exp.titulo,
                    asesor_nombre: exp.asesor_nombre,
                    numero_constancia_repositorio: exp.constancia_repositorio_data!.numero_constancia,
                    directora_unidad_nombre: currentUser.nombre,
                    resolucion_expediente_concluido: exp.resolucion_aprobacion_proyecto || 'RD-CONCLUS-2026',
                    qr_validacion: `QR-${numCeif}`,
                    codigo_barras: numCeif
                  });
                  emitAppToast({ title: 'Expediente Concluido', message: `${exp.codigo_std} listo para diploma.`, variant: 'success' });
                  refresh();
                } catch (err: any) {
                  emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
                }
              }
            });
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // 3. COMITÉ DE INVESTIGACIÓN
    // -----------------------------------------------------------------------
    if (rol === 'Comité de Investigación') {
      const catalogoLive = dbService.getCatalogoDocentes();
      const listaBase = catalogoLive.length > 0 ? catalogoLive : CATALOGO_DOCENTES_UNDC;
      for (const exp of expedientes) {
        if (exp.etapa_actual === 2 && !exp.acta_comite_data) {
          const checkTerna = validarPermisoYPrecondicion('E2_PROPONER_TERNA_COMITE', rol, exp);
          if (checkTerna.permitido) {
            rows.push({
              id: `com-terna-${exp.id}`,
              codigo: exp.codigo_proyecto_institucional || exp.codigo_std || exp.id,
              titulo: exp.titulo,
              subtitulo: `Asesor excluido automáticamente: ${exp.asesor_nombre}`,
              estadoEtapa: 'Designación de Jurado Evaluador',
              accionLabel: 'Confirmar Terna y Enviar a Decanato',
              onExecute: () => {
                const normA = (exp.asesor_nombre || '').toLowerCase();
                const normC = (exp.coasesor_nombre || '').toLowerCase();
                const candidatos = listaBase.filter(d => {
                  const nom = (d.nombre || '').toLowerCase();
                  if (normA && nom === normA) return false;
                  if (normC && nom === normC) return false;
                  return d.disponible !== false && (d.jurados_activos ?? 0) < (d.tope_jurados ?? 5);
                });
                const pres = candidatos[0] || listaBase[1];
                const sec = candidatos[1] || listaBase[2];
                const voc = candidatos[2] || listaBase[3];
                const acc = candidatos[3] || listaBase[4];
                const numActa = `ACTA-CI-${String(Math.floor(10 + Math.random() * 89))}-2026`;
                const criterio = 'Terna aprobada en sesión ordinaria conforme al Art. 42 RCU N° 068-2026.';
                void (async () => {
                  try {
                    await proyectosApi
                      .elegirJuradoComite(exp.id, {
                        presidente_id: pres.usuario_id || pres.id,
                        secretario_id: sec.usuario_id || sec.id,
                        vocal_id: voc.usuario_id || voc.id,
                        accesitario_1_id: acc?.usuario_id || acc?.id,
                        acta_criterio_comite: criterio,
                        numero_acta: numActa
                      })
                      .catch(err => {
                        if (String(err?.message || '').includes('409') || String(err?.message || '').includes('403')) {
                          throw err;
                        }
                      });
                    try {
                      dbService.proponerTernaJuradosComite(exp.id, {
                        numero_acta: numActa,
                        fecha_sesion: hoy,
                        expediente_id: exp.id,
                        presidente: { id: pres.id, nombre: pres.nombre, categoria: pres.categoria, renacyt: pres.renacyt },
                        secretario: { id: sec.id, nombre: sec.nombre, categoria: sec.categoria, renacyt: sec.renacyt },
                        vocal: { id: voc.id, nombre: voc.nombre, categoria: voc.categoria, renacyt: voc.renacyt },
                        accesitario: {
                          id: (acc || voc).id,
                          nombre: (acc || voc).nombre,
                          categoria: (acc || voc).categoria,
                          renacyt: (acc || voc).renacyt
                        },
                        acuerdo: criterio,
                        firma_presidente_comite: currentUser.nombre
                      });
                    } catch {
                      // Sincronizado con PostgreSQL
                    }
                    emitAppToast({
                      title: 'Terna Asignada',
                      message: `Jurados elegidos para ${exp.codigo_proyecto_institucional || exp.codigo_std} y remitidos a Decanato.`,
                      variant: 'success'
                    });
                    refresh();
                  } catch (err: any) {
                    emitAppToast({ title: 'Bloqueo Art. 42', message: err.message, variant: 'warning' });
                  }
                })();
              }
            });
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // 4. DECANATO
    // -----------------------------------------------------------------------
    if (rol === 'Decanato') {
      for (const exp of expedientes) {
        const jur = dbService.getJuradoByExpedienteId(exp.id);
        const sust = dbService.getSustentacionByExpediente(exp.id);

        if (exp.etapa_actual === 1 && !exp.resolucion_asesor_nro && validarPermisoYPrecondicion('E1_EMITIR_RD_ASESOR', rol, exp).permitido) {
          rows.push({
            id: `dec-rd1-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `RD Designación de Asesor: ${exp.asesor_nombre}`,
            estadoEtapa: 'Etapa 1 — Firma RD de Asesor',
            accionLabel: 'Firmar Resolución Decanal',
            onExecute: () => onFirmarDecanato?.(exp, 'ASESOR')
          });
        }
        if (exp.etapa_actual === 1 && exp.resolucion_asesor_nro && !exp.resolucion_asesor_data?.derivado_a_ui_por && validarPermisoYPrecondicion('E1_DERIVAR_RD_UI', rol, exp).permitido) {
          rows.push({
            id: `dec-der-rd1-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `RD firmada (${exp.resolucion_asesor_nro}) lista para remitir a UI`,
            estadoEtapa: 'Etapa 1 — Derivación Administrativa de RD a UI',
            accionLabel: 'Derivar RD a Unidad de Investigación',
            onExecute: () => {
              try {
                dbService.derivarResolucionAsesorAUnidad(exp.id);
                emitAppToast({ title: 'RD Derivada', message: `${exp.resolucion_asesor_nro} derivada a la Unidad de Investigación.`, variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
              }
            }
          });
        }
        if (exp.etapa_actual === 2 && !exp.resolucion_jurado_nro && validarPermisoYPrecondicion('E2_EMITIR_RD_JURADOS', rol, exp, { jurado: jur }).permitido) {
          rows.push({
            id: `dec-rd2-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `RD Oficialización de 3 Jurados Evaluadores`,
            estadoEtapa: 'Etapa 2 — Firma RD de Jurados',
            accionLabel: 'Firmar Resolución Decanal',
            onExecute: () => onFirmarDecanato?.(exp, 'JURADOS')
          });
        }
        if (exp.etapa_actual === 3 && !exp.resolucion_aprobacion_proyecto && validarPermisoYPrecondicion('E3_EMITIR_RD_APROBACION_PROYECTO', rol, exp, { jurado: jur }).permitido) {
          rows.push({
            id: `dec-rd3-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Dictamen favorable de Jurados (>= 2/3)`,
            estadoEtapa: 'Etapa 3 — Firma RD Aprobación de Proyecto',
            accionLabel: 'Firmar Resolución Decanal',
            onExecute: () => onFirmarDecanato?.(exp, 'PROYECTO')
          });
        }
        if (exp.etapa_actual === 5 && !exp.resolucion_sustentacion_nro && validarPermisoYPrecondicion('E5_EMITIR_RD_SUSTENTACION', rol, exp, { sust }).permitido) {
          rows.push({
            id: `dec-rd4-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Aptitud APTO + Tasas TUPA validadas`,
            estadoEtapa: 'Etapa 5 — Firma RD de Sustentación',
            accionLabel: 'Firmar Resolución Decanal',
            onExecute: () => onFirmarDecanato?.(exp, 'SUSTENTACION')
          });
        }
      }

      const f = ferias[0];
      if (f && !f.resolucion_decanato && validarPermisoFinfo('FINFO_EMITIR_RD', rol, f).permitido) {
        rows.push({
          id: `dec-finfo-${f.id}`,
          codigo: f.id,
          titulo: f.nombre_feria,
          subtitulo: `Certificación OPP: S/ ${f.presupuesto_ceplan_opp?.monto?.toLocaleString('es-PE') || '45,000'}`,
          estadoEtapa: 'Proceso 2 FINFO — Aprobación Decanal',
          accionLabel: 'Firmar Resolución Decanal',
          onExecute: () => onFirmarDecanato?.(expedientes[0], 'FINFO')
        });
      }
    }

    // -----------------------------------------------------------------------
    // 5. BIBLIOTECA CENTRAL
    // -----------------------------------------------------------------------
    if (rol === 'Biblioteca Central') {
      for (const exp of expedientes) {
        const permBib = validarPermisoYPrecondicion('E7_PUBLICAR_REPOSITORIO_BIBLIOTECA', rol, exp);
        if (permBib.permitido && !exp.constancia_repositorio_data) {
          rows.push({
            id: `bib-${exp.id}`,
            codigo: exp.codigo_std,
            titulo: exp.titulo,
            subtitulo: `Tesista: ${exp.tesista_nombre} • Publicación ALICIA / RENATI`,
            estadoEtapa: 'Etapa 7 — Depósito y Constancia de Repositorio',
            accionLabel: 'Publicar en Repositorio',
            onExecute: () => {
              try {
                const randNum = Math.floor(1000 + Math.random() * 8999);
                dbService.publicarTesisYRemitirConstanciaBiblioteca(exp.id, {
                  numero_constancia: `CR-2026-${randNum}`,
                  fecha_emision: hoy,
                  expediente_id: exp.id,
                  tesista_nombre: exp.tesista_nombre,
                  tesista_codigo: '202010452',
                  tesista_dni: '74125896',
                  orcid: exp.solicitud_repositorio_data?.orcid || '0000-0002-1825-0097',
                  facultad: exp.facultad,
                  escuela: exp.escuela_profesional,
                  titulo_tesis: exp.titulo,
                  asesor_nombre: exp.asesor_nombre,
                  url_repositorio: `https://repositorio.undc.edu.pe/handle/undc/${randNum}`,
                  handle_id: `undc/${randNum}`,
                  doi: `10.5281/undc.2026.${randNum}`,
                  alicia_renati_valido: true,
                  licencia_creative_commons: 'CC BY-NC-ND 4.0',
                  director_biblioteca_nombre: currentUser.nombre,
                  qr_validacion: `QR-REPO-${exp.codigo_std}`,
                  codigo_barras: `BIB-${randNum}`
                });
                emitAppToast({ title: 'Publicado en Repositorio', message: `Handle y Constancia emitidos para ${exp.codigo_std}.`, variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo', message: err.message, variant: 'warning' });
              }
            }
          });
        }
      }
    }

    // -----------------------------------------------------------------------
    // 6. ROLES DE LOGÍSTICA FINFO (OPP / DGA / ABASTECIMIENTO / TESORERÍA)
    // -----------------------------------------------------------------------
    if (
      rol === 'OPP' ||
      rol === 'DGA' ||
      rol === 'Oficina de Abastecimiento' ||
      rol === 'Contabilidad / Tesorería' ||
      rol === 'OPP / DGA / Logística'
    ) {
      for (const f of ferias) {
        if ((rol === 'OPP' || rol === 'OPP / DGA / Logística') && f.presupuesto_ceplan_opp?.estado !== 'APROBADO') {
          rows.push({
            id: `finfo-opp-${f.id}`,
            codigo: f.id,
            titulo: f.nombre_feria,
            subtitulo: `Meta POI: ${f.presupuesto_ceplan_opp?.codigo_poi || 'POI-2026-INV'}`,
            estadoEtapa: 'FINFO Paso 3 — Disponibilidad CEPLAN / CCP',
            accionLabel: 'Gestionar Feria FINFO',
            onExecute: () => {
              try {
                dbService.evaluarPresupuestoCeplanOpp(f.id, {
                  numero_certificacion: `CCP-2026-${Math.floor(100 + Math.random() * 899)}`,
                  fecha: hoy,
                  meta_poi: 'META 0042 — Ferias Científicas UNDC',
                  codigo_poi: f.presupuesto_ceplan_opp?.codigo_poi || 'POI-2026-UNDC-INV-04',
                  actividad_operativa: 'Organización de Feria de Investigación e Innovación FINFO',
                  fuente_financiamiento: 'Recursos Directamente Recaudados (R.D.R.)',
                  clasificador_gasto: '2.3.2.7.11.99',
                  monto_aprobado: f.presupuesto_ceplan_opp?.monto || 45000,
                  observaciones: 'Disponibilidad presupuestal certificada.',
                  responsable_opp: currentUser.nombre
                });
                emitAppToast({ title: 'Certificación OPP Emitida', message: 'Feria FINFO habilitada para RD de Decanato.', variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo FINFO', message: err.message, variant: 'warning' });
              }
            }
          });
        } else if (
          (rol === 'Oficina de Abastecimiento' || rol === 'DGA' || rol === 'OPP / DGA / Logística') &&
          !f.orden_compra_servicio?.numero_orden
        ) {
          rows.push({
            id: `finfo-ocs-${f.id}`,
            codigo: f.id,
            titulo: f.nombre_feria,
            subtitulo: `Contratación de bienes y stands FINFO`,
            estadoEtapa: 'FINFO Paso 8 — Orden de Servicio (OCS)',
            accionLabel: 'Gestionar Feria FINFO',
            onExecute: () => {
              if (onOpenFinfoModal) {
                onOpenFinfoModal();
              }
              try {
                dbService.generarOrdenServicioFinfo(f.id, {
                  numero_orden: `OCS-2026-${Math.floor(100 + Math.random() * 899)}`,
                  tipo: 'SERVICIO',
                  fecha_emision: hoy,
                  proveedor_razon_social: 'Logística & Eventos del Sur S.A.C.',
                  proveedor_ruc: '20601234567',
                  proveedor_rnp: 'RNP-VIG-2026',
                  monto_total: 42500,
                  referencia_tdr: f.requerimiento_tdr_poi?.codigo_tdr || 'TDR-FINFO-2026',
                  certificacion_presupuestal: f.certificacion_opp_data?.numero_certificacion || 'CCP-2026-00185',
                  jefe_abastecimiento: currentUser.nombre,
                  condicion_pago: 'Contra Conformidad Técnica UI'
                });
                emitAppToast({ title: 'OCS Emitida', message: 'Orden de Servicio registrada en SIAF.', variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo FINFO', message: err.message, variant: 'warning' });
              }
            }
          });
        } else if (
          (rol === 'Contabilidad / Tesorería' || rol === 'OPP / DGA / Logística') &&
          f.estado_pago_siaf !== 'PAGADO'
        ) {
          rows.push({
            id: `finfo-siaf-${f.id}`,
            codigo: f.id,
            titulo: f.nombre_feria,
            subtitulo: `Fase actual SIAF-SP: ${f.estado_pago_siaf}`,
            estadoEtapa: 'FINFO Paso 10 — Ejecución Financiera SIAF-SP',
            accionLabel: 'Gestionar Feria FINFO',
            onExecute: () => {
              const nextFase =
                f.estado_pago_siaf === 'REGISTRO_FASE_COMPROMISO' || f.estado_pago_siaf === 'PENDIENTE'
                  ? 'DEVENGADO'
                  : f.estado_pago_siaf === 'DEVENGADO'
                  ? 'GIRADO'
                  : 'PAGADO';
              try {
                dbService.procesarFaseSiafFinfo(f.id, nextFase, {
                  numero_expediente_siaf: f.siaf_expediente_data?.numero_expediente_siaf || '004128',
                  fase_actual: nextFase
                });
                emitAppToast({ title: `Pago ${nextFase}`, message: `Fase financiera ${nextFase} procesada.`, variant: 'success' });
                refresh();
              } catch (err: any) {
                emitAppToast({ title: 'Bloqueo FINFO', message: err.message, variant: 'warning' });
              }
            }
          });
        }
      }
    }

  return rows;
}

export const AdminBandejaPendientes: React.FC<AdminBandejaPendientesProps> = ({
  currentUser,
  onFirmarDecanato,
  onOpenFinfoModal
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(() => dbService.getExpedientes());
  const [ferias, setFerias] = useState<FeriaFinfoLogistica[]>(() => dbService.getFeriasFinfo());
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setExpedientes(dbService.getExpedientes());
      setFerias(dbService.getFeriasFinfo());
      setVersion(v => v + 1);
    });
    return () => unsub();
  }, []);

  const refresh = () => {
    setExpedientes(dbService.getExpedientes());
    setFerias(dbService.getFeriasFinfo());
    setVersion(v => v + 1);
  };

  const [filtroBusqueda, setFiltroBusqueda] = useState('');
  const [etapa1ModalExp, setEtapa1ModalExp] = useState<ExpedienteTitulacion | null>(null);
  const [uiSubTab, setUiSubTab] = useState<'expedientes' | 'solicitudes-usuario'>('expedientes');
  const [solUiPendientesCount, setSolUiPendientesCount] = useState<number>(0);

  useEffect(() => {
    if (currentUser.rol !== 'Unidad de Investigación') return;
    let mounted = true;
    proyectosApi
      .fetchSolicitudesUsuarioRol()
      .then(res => {
        if (mounted && res?.ok && Array.isArray(res.solicitudes)) {
          setSolUiPendientesCount(res.solicitudes.filter(s => s.estado_flujo === 'DERIVADO_A_UI').length);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [currentUser.rol, version]);

  const filas = useMemo<TramitePendienteRow[]>(
    () =>
      buildAdminPendientesRows({
        currentUser,
        expedientes,
        ferias,
        onFirmarDecanato,
        onOpenFinfoModal,
        onInspectEtapa1: exp => setEtapa1ModalExp(exp),
        onDone: refresh
      }),
    [expedientes, ferias, currentUser, version, onFirmarDecanato, onOpenFinfoModal]
  );

  const filasFiltradas = useMemo(() => {
    const q = filtroBusqueda.trim().toLowerCase();
    if (!q) return filas;
    return filas.filter(
      r =>
        r.codigo.toLowerCase().includes(q) ||
        r.titulo.toLowerCase().includes(q) ||
        r.subtitulo.toLowerCase().includes(q) ||
        r.estadoEtapa.toLowerCase().includes(q)
    );
  }, [filas, filtroBusqueda]);

  const totalExpedientesActivos = expedientes.filter(e => (e.estado_expediente as string) !== 'CONCLUIDO').length;
  const totalConcluidos = expedientes.filter(e => (e.estado_expediente as string) === 'CONCLUIDO').length;

  return (
    <div className="space-y-4">
      {currentUser.rol !== 'Mesa de Partes (STD)' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                Pendientes por atender
              </span>
              <span className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1 block">
                {filas.length}
              </span>
            </div>
            <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                Proyectos en curso
              </span>
              <span className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1 block">
                {totalExpedientesActivos}
              </span>
            </div>
            <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                Proyectos concluidos
              </span>
              <span className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1 block">
                {totalConcluidos}
              </span>
            </div>
            <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {currentUser.rol === 'Unidad de Investigación' && (
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          <button
            type="button"
            onClick={() => setUiSubTab('expedientes')}
            className={`px-3.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-2 ${
              uiSubTab === 'expedientes'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <span>Expedientes</span>
            <span className="px-2 py-0.2 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px]">
              {filas.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setUiSubTab('solicitudes-usuario')}
            className={`px-3.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-2 ${
              uiSubTab === 'solicitudes-usuario'
                ? 'bg-white dark:bg-slate-900 text-[#0b5394] dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <span>Solicitudes de Usuario</span>
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-black ${
                solUiPendientesCount > 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-200/80 dark:bg-slate-700'
              }`}
            >
              {solUiPendientesCount}
            </span>
          </button>
        </div>
      )}

      {currentUser.rol === 'Mesa de Partes (STD)' ? (
        <MesaPartesBandejaTabla currentUser={currentUser} onRefreshDashboard={refresh} />
      ) : currentUser.rol === 'Unidad de Investigación' && uiSubTab === 'solicitudes-usuario' ? (
        <SolicitudesUsuarioUiPanel onUpdated={refresh} />
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Pendientes prioritarios
              </h3>
              <p className="text-xs text-slate-500">Trámites que requieren su atención</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={filtroBusqueda}
                onChange={e => setFiltroBusqueda(e.target.value)}
                placeholder="Buscar código o tesista..."
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs focus:outline-none focus:border-[#0b5394]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-bold w-36">Código</th>
                  <th className="py-3 px-4 font-bold">Solicitante / Trámite</th>
                  <th className="py-3 px-4 font-bold">Plazo / Estado</th>
                  <th className="py-3 px-4 font-bold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 px-4 text-center text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Todo al día. No tiene trámites pendientes en este momento.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filasFiltradas.map(row => (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-bold text-[#0b5394] dark:text-sky-300">
                          {row.codigo}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 dark:text-slate-100 leading-snug">{row.titulo}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{row.subtitulo}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[11px]">
                          <Clock className="w-3 h-3" />
                          {row.estadoEtapa}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={row.onExecute}
                          className="px-4 py-2 bg-[#0b5394] hover:bg-[#083e70] text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap transition-colors"
                        >
                          <span>{row.accionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {etapa1ModalExp && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="sticky top-0 z-10 bg-indigo-950 text-white px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-black uppercase">
                Revisión de Expediente Digital Etapa 1 — {etapa1ModalExp.codigo_proyecto_institucional || etapa1ModalExp.id}
              </span>
              <button
                type="button"
                onClick={() => setEtapa1ModalExp(null)}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <ChecklistRequisitosEtapa1Panel
                expediente={dbService.getExpedienteById(etapa1ModalExp.id) || etapa1ModalExp}
                currentUser={currentUser}
                onChecklistChange={() => {
                  refresh();
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
