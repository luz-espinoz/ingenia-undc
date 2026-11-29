import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Calendar,
  Upload,
  CheckCircle,
  KeyRound,
  AlertTriangle,
  Gavel,
  Send
} from 'lucide-react';
import { ExpedienteTitulacion, Usuario, ExcedenciaSimilitudRegistro } from '../../types';
import { dbService } from '../../services/db';
import { emitAppToast } from './ToastContainer';

interface GobernanzaSimilitudEticaPanelProps {
  expediente: ExpedienteTitulacion;
  currentUser: Usuario;
}

export const GobernanzaSimilitudEticaPanel: React.FC<GobernanzaSimilitudEticaPanelProps> = ({
  expediente,
  currentUser
}) => {
  const [registros, setRegistros] = useState<ExcedenciaSimilitudRegistro[]>(() =>
    dbService.getRegistrosGobernanzaSimilitud()
  );
  const [motivoProrroga, setMotivoProrroga] = useState(
    'Ampliación de recolección de datos experimentales y validación de campo (Art. 26).'
  );

  // Descargo y Dictamen Comité de Ética
  const [descargoTexto, setDescargoTexto] = useState('');
  const [evidenciaArchivo, setEvidenciaArchivo] = useState('');
  const [evidenciaFile, setEvidenciaFile] = useState<File | null>(null);
  const [dictamenEticaObs, setDictamenEticaObs] = useState('');

  // Anexo 1 Digital OTI
  const [anexoOrcid, setAnexoOrcid] = useState('0000-0002-1825-0097');
  const [confidencialidadOk, setConfidencialidadOk] = useState(true);

  useEffect(() => {
    const unsub = dbService.subscribe(() => {
      setRegistros(dbService.getRegistrosGobernanzaSimilitud());
    });
    return () => unsub();
  }, []);

  const vigencia = dbService.obtenerVigencia2AniosArt26(expediente);
  const modalidadActual = expediente.modalidad_titulacion || 'Tesis de Pregrado';
  const umbralModalidad =
    modalidadActual === 'Trabajo de Suficiencia Profesional (TSP)'
      ? 30
      : modalidadActual === 'Artículo en Revista Indexada (Scopus/WoS)'
      ? 15
      : 20;

  const similitudActual = expediente.validacion_bot_duplicidad?.similitud_porcentaje ?? 0;
  const hayExcedenciaActiva =
    similitudActual > umbralModalidad || expediente.uso_ia_declarado === false;

  const excedencias = registros.filter(r => r.tipo_registro === 'EXCEDENCIA_ETICA');
  const anexos1 = registros.filter(r => r.tipo_registro === 'ANEXO_1_OTI');

  const esComiteOUnidad =
    currentUser.rol === 'Comité de Investigación' ||
    currentUser.rol === 'Unidad de Investigación' ||
    currentUser.rol === 'Decanato';

  return (
    <div className="space-y-4">
      {/* 1. Control de Vigencia de 2 Años + Prórroga de 1 Año (Art. 26 RCU 068-2026) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-white bg-[#0B2545] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-[#F59E0B]" />
              Art. 26 RCU N° 068-2026 • Vigencia 2 Años + Prórroga 1 Año
            </span>
            <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1">
              Control de Vigencia de Proyecto Aprobado ({expediente.codigo_std})
            </h4>
          </div>
          <span
            className={`px-3 py-1 rounded-full font-black text-[11px] border self-start ${
              vigencia.estadoVigencia === 'PRORROGADO'
                ? 'bg-blue-100 text-blue-900 border-blue-300'
                : vigencia.estadoVigencia === 'CADUCADO'
                ? 'bg-rose-100 text-rose-800 border-rose-300'
                : 'bg-emerald-100 text-emerald-800 border-emerald-300'
            }`}
          >
            {vigencia.estadoVigencia} ({vigencia.diasRestantes} días restantes)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Fecha Aprobación Base</span>
            <span className="font-mono font-black text-slate-900 dark:text-white">{vigencia.fechaAprobacion}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">
              Fecha Límite ({expediente.prorroga_1_anio_solicitada ? '3 Años con Prórroga' : '2 Años'})
            </span>
            <span className="font-mono font-black text-[#0B2545] dark:text-amber-300">{vigencia.fechaLimite}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Modalidad / Umbral</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {modalidadActual} (≤ {umbralModalidad}%)
            </span>
          </div>
        </div>

        {vigencia.puedeSolicitarProrroga ? (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={motivoProrroga}
              onChange={e => setMotivoProrroga(e.target.value)}
              className="flex-1 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              placeholder="Sustento de solicitud de prórroga..."
            />
            <button
              type="button"
              onClick={() => {
                dbService.solicitarProrroga2AniosArt26(expediente.id, motivoProrroga);
                emitAppToast({
                  title: 'Prórroga Art. 26 Registrada',
                  message: 'Vigencia extendida en +1 año adicional.',
                  variant: 'success'
                });
              }}
              className="px-4 py-2 bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold rounded-xl flex items-center justify-center gap-1.5 flex-shrink-0"
            >
              <Calendar className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>Solicitar Prórroga de 1 Año (Art. 26)</span>
            </button>
          </div>
        ) : (
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            ✓ Prórroga de 1 año registrada el {expediente.fecha_prorroga_1_anio || vigencia.fechaAprobacion}: {expediente.motivo_prorroga}
          </p>
        )}
      </div>

      {/* 2. Gobernanza RCO N° 503-2025: Excedencias de Similitud / IA y Comité de Ética */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-900 bg-rose-100 border border-rose-300 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <ShieldAlert className="w-3 h-3 text-rose-600" />
              RCO N° 503-2025 • Gobernanza de Excedencias e IA (Umbral: {umbralModalidad}%)
            </span>
            <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1">
              Comité de Integridad Académica / Ética y Descargos del Autor
            </h4>
          </div>
          <button
            type="button"
            onClick={() => {
              dbService.registrarExcedenciaSimilitud({
                expediente_id: expediente.id,
                codigo_std: expediente.codigo_std,
                titulo_documento: expediente.titulo,
                solicitante_nombre: expediente.tesista_nombre,
                modalidad_evaluada: modalidadActual,
                porcentaje_similitud: Math.max(similitudActual, umbralModalidad + 3.5),
                umbral_maximo: umbralModalidad,
                ia_no_declarada_detectada: expediente.uso_ia_declarado === false
              });
              emitAppToast({
                title: 'Notificación de Excedencia Emitida',
                message: 'Se abrió expediente ante Comité de Ética y formulario de descargos.',
                variant: 'warning'
              });
            }}
            className={`px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1.5 flex-shrink-0 ${
              hayExcedenciaActiva
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-300 border border-amber-400/50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Notificar Excedencia / IA No Declarada</span>
          </button>
        </div>

        <div className="space-y-3">
          {excedencias.map(exc => (
            <div
              key={exc.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-black text-rose-700 dark:text-rose-400">
                    Similitud: {exc.porcentaje_similitud}% (Tope: {exc.umbral_maximo}%)
                  </span>
                  {exc.ia_no_declarada_detectada && (
                    <span className="ml-2 px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                      IA NO DECLARADA
                    </span>
                  )}
                  <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {exc.solicitante_nombre} • {exc.codigo_std}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                  Dictamen Ética: {(exc.dictamen_comite_etica || 'PENDIENTE').replace(/_/g, ' ')}
                </span>
              </div>

              {/* Formulario de Descargo del Autor */}
              {!exc.descargo_autor ? (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="font-bold text-slate-700 dark:text-slate-200">
                    Presentar Descargos y Evidencias (Borradores / Datos Primarios):
                  </p>
                  <textarea
                    rows={2}
                    value={descargoTexto}
                    onChange={e => setDescargoTexto(e.target.value)}
                    placeholder="Explique la procedencia metodológica, citas previas o adjunte borradores..."
                    className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B2545] dark:text-amber-300 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{evidenciaArchivo ? `Evidencia: ${evidenciaArchivo}` : 'Adjuntar Evidencia PDF / ZIP'}</span>
                      <input
                        type="file"
                        accept=".pdf,.zip"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0] || null;
                          setEvidenciaFile(f);
                          if (f) setEvidenciaArchivo(f.name);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!evidenciaFile) {
                          emitAppToast({ title: 'Archivo Requerido', message: 'Seleccione un archivo PDF real como evidencia antes de enviar el descargo.', variant: 'warning' });
                          return;
                        }
                        const up = await dbService.subirArchivoRealServidor({
                          file: evidenciaFile,
                          filename: evidenciaFile.name,
                          expedienteId: expediente.id,
                          categoria: 'DESCARGO_ETICA_SIMILITUD',
                          skipExpedienteUpdate: true
                        });
                        if (!up.ok || !up.url) {
                          emitAppToast({ title: 'Error al Subir Evidencia', message: up.error || 'No se pudo cargar el archivo en el servidor.', variant: 'warning' });
                          return;
                        }
                        dbService.presentarDescargoExcedencia(
                          exc.id,
                          descargoTexto || 'Se adjuntan borradores de campo y matriz de datos primarios verificables.',
                          up.url
                        );
                        setDescargoTexto('');
                        setEvidenciaFile(null);
                        setEvidenciaArchivo('');
                        emitAppToast({ title: 'Descargo Enviado', message: 'Evidencias reales remitidas al Comité de Ética.', variant: 'success' });
                      }}
                      className="px-3 py-1.5 bg-[#0B2545] hover:bg-[#1E3A8A] text-white font-bold rounded-lg flex items-center gap-1"
                    >
                      <Send className="w-3 h-3 text-[#F59E0B]" />
                      <span>Enviar Descargo</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px]">
                  <strong>Descargo presentado ({exc.fecha_descargo}):</strong> {exc.descargo_autor} • Archivo: {exc.evidencias_url}
                </div>
              )}

              {/* Dictamen Comité de Ética */}
              {esComiteOUnidad && exc.dictamen_comite_etica === 'PENDIENTE' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Gavel className="w-4 h-4 text-[#D97706]" />
                  <input
                    type="text"
                    value={dictamenEticaObs}
                    onChange={e => setDictamenEticaObs(e.target.value)}
                    placeholder="Sustento del Comité de Integridad Académica..."
                    className="flex-1 min-w-[200px] p-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      dbService.emitirDictamenComiteEtica(
                        exc.id,
                        'ARCHIVADO_CONFORME',
                        dictamenEticaObs || 'Descargos y datos primarios acreditan autoría legítima.'
                      )
                    }
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px]"
                  >
                    Archivar Conforme
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dbService.emitirDictamenComiteEtica(
                        exc.id,
                        'CORRECCION_OBLIGATORIA',
                        dictamenEticaObs || 'Subsanar paráfrasis y citas en 5 días hábiles.'
                      )
                    }
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg font-bold text-[11px]"
                  >
                    Corrección Obligatoria
                  </button>
                </div>
              )}
              {exc.observacion_comite_etica && (
                <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  Resolución Ética: {exc.observacion_comite_etica}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 3. Anexo 1 Digital RCO N° 503-2025: Solicitud de Acceso Software de Similitud a OTI */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#0B2545] bg-blue-100 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
              <KeyRound className="w-3 h-3" />
              Anexo 1 Digital • RCO N° 503-2025
            </span>
            <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1">
              Solicitud de Acceso al Software Antiplagio ante la OTI (Docentes / Revisores)
            </h4>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            value={anexoOrcid}
            onChange={e => setAnexoOrcid(e.target.value)}
            placeholder="ORCID del docente/revisor"
            className="sm:w-52 p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
          />
          <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex-1">
            <input
              type="checkbox"
              checked={confidencialidadOk}
              onChange={e => setConfidencialidadOk(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Acepto compromiso de confidencialidad y uso ético institucional (Anexo 1)</span>
          </label>
          <button
            type="button"
            disabled={!confidencialidadOk}
            onClick={() => {
              dbService.registrarAnexo1OTI({
                solicitante_nombre: currentUser.nombre,
                solicitante_email: currentUser.email,
                rol_solicitante: currentUser.rol,
                orcid: anexoOrcid,
                compromiso_confidencialidad_aceptado: confidencialidadOk
              });
              emitAppToast({
                title: 'Anexo 1 Registrado',
                message: 'Solicitud de credenciales Turnitin/Similitud enviada a OTI.',
                variant: 'success'
              });
            }}
            className="px-4 py-2 bg-[#0B2545] hover:bg-[#1E3A8A] disabled:opacity-50 text-white font-bold rounded-xl flex items-center justify-center gap-1.5"
          >
            <CheckCircle className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Solicitar Acceso OTI (Anexo 1)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {anexos1.map(a => (
            <div
              key={a.id}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-[11px]"
            >
              <div className="min-w-0">
                <p className="font-bold truncate text-slate-900 dark:text-white">{a.solicitante_nombre}</p>
                <p className="text-slate-500 dark:text-slate-400 font-mono truncate">{a.rol_solicitante} • ORCID: {a.orcid}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span
                  className={`px-2 py-0.5 rounded-full font-black text-[10px] ${
                    a.estado_anexo1 === 'HABILITADO_OTI'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {a.estado_anexo1}
                </span>
                {esComiteOUnidad && a.estado_anexo1 === 'PENDIENTE_OTI' && (
                  <button
                    type="button"
                    onClick={() => dbService.evaluarAnexo1OTI(a.id, 'HABILITADO_OTI')}
                    className="px-2 py-0.5 bg-emerald-600 text-white rounded font-bold text-[10px]"
                  >
                    Habilitar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
