import React from 'react';
import {
  Lock,
  CheckCircle2,
  Clock,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Scale,
  FileCheck2,
  Sparkles,
  Landmark
} from 'lucide-react';
import {
  ExpedienteTitulacion,
  FeriaFinfoLogistica,
  InformeParcial,
  JuradosAsignados,
  SustentacionesYCierre,
  Usuario
} from '../../types';
import {
  obtenerEstadoTurnoExpediente,
  obtenerEstadoTurnoFinfo,
  getUmbralSimilitudPorModalidad,
  ResultadoPermisoPrecondicion,
  dbService
} from '../../services/db';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';

interface TurnoEstadoBannerProps {
  currentUser: Usuario;
  expediente?: ExpedienteTitulacion;
  jurado?: JuradosAsignados;
  informes?: InformeParcial[];
  sust?: SustentacionesYCierre;
  feria?: FeriaFinfoLogistica;
  compact?: boolean;
}

export const TurnoEstadoBanner: React.FC<TurnoEstadoBannerProps> = ({
  currentUser,
  expediente,
  jurado,
  informes,
  sust,
  feria,
  compact = false
}) => {
  const resolvedJurado = jurado || (expediente ? dbService.getJuradoByExpedienteId(expediente.id) : undefined);
  const resolvedInformes = informes || (expediente ? dbService.getInformesByExpediente(expediente.id) : undefined);
  const resolvedSust = sust || (expediente ? dbService.getSustentacionByExpediente(expediente.id) : undefined);

  const estado = expediente
    ? obtenerEstadoTurnoExpediente(expediente, currentUser.rol, {
        jurado: resolvedJurado,
        informes: resolvedInformes,
        sust: resolvedSust
      })
    : feria
    ? obtenerEstadoTurnoFinfo(feria, currentUser.rol)
    : null;

  if (!estado) return null;

  // Renderizado compacto para barras reducidas
  if (compact) {
    if (estado.concluido) {
      return (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 flex items-center gap-3 shadow-sm">
          <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-tight text-emerald-800 dark:text-emerald-300">
              Trámite Concluido al 100%
            </p>
            <p className="text-xs font-medium text-emerald-900 dark:text-emerald-100 truncate">
              {estado.mensajeBanner}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`rounded-xl border px-3 py-2 flex items-center gap-3 shadow-sm transition-all duration-200 ${
          estado.esTurnoUsuario
            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
            : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35'
        }`}
      >
        <div
          className={`p-1.5 rounded-lg shrink-0 ${
            estado.esTurnoUsuario ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
          }`}
        >
          {estado.esTurnoUsuario ? <UserCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                estado.esTurnoUsuario
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {estado.esTurnoUsuario ? 'TU TURNO ACTIVO' : 'EN ESPERA DE VALIDACIÓN'}
            </span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Responsable actual: <strong>{estado.rolEnTurno}</strong>
            </span>
          </div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
            {estado.mensajeBanner}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDERIZADO EXTENDIDO: TARJETA "SIGUIENTE ACCIÓN REQUERIDA" + CANDADOS
  // =========================================================================
  const renderCandadoNormativoExpediente = (exp: ExpedienteTitulacion) => {
    const etapa = exp.etapa_actual || 1;
    const simPct = exp.validacion_bot_duplicidad?.similitud_porcentaje ?? exp.reporte_antiplagio_data?.similitud_porcentaje ?? 0;
    const umbralModalidad = getUmbralSimilitudPorModalidad(exp.modalidad_titulacion);

    // ETAPA 1: BOT Anti-Duplicidad + Cupo Asesor <= 3 (Art. 7 RCU 068-2026)
    if (etapa === 1) {
      const docenteCat = CATALOGO_DOCENTES_UNDC.find(
        d => d.id === exp.asesor_id || d.nombre.toLowerCase() === (exp.asesor_nombre || '').toLowerCase()
      );
      const cargaActiva = docenteCat ? docenteCat.asesorias_activas : 2;
      const cupoOk = cargaActiva <= 3 || Boolean(exp.excepcion_cupo_autorizada);
      const botOk = simPct < 50 && exp.validacion_bot_duplicidad?.estado !== 'ALERTA_SIMILITUD';

      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
          <div className={`p-2.5 rounded-lg border ${botOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>Candado BOT Anti-Duplicidad</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">{simPct}% / &lt;50%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mt-1.5">
              <div
                className={`h-full rounded-full ${botOk ? 'bg-emerald-600' : 'bg-rose-600'}`}
                style={{ width: `${Math.min(100, Math.max(6, simPct))}%` }}
              />
            </div>
          </div>

          <div className={`p-2.5 rounded-lg border ${cupoOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>Art. 7 RCU 068-2026 (Cupo Asesor)</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                {cargaActiva}/3 activas
              </span>
            </div>
            <p className="text-[11px] mt-1 opacity-90 truncate">
              Asesor: {exp.asesor_nombre || 'Por asignar'} {exp.excepcion_cupo_autorizada ? '(Excepción UI)' : ''}
            </p>
          </div>

          <div className={`p-2.5 rounded-lg border ${exp.resolucion_asesor_nro ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200' : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>Precondición Pase a Etapa 2</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                {exp.resolucion_asesor_nro || 'Falta RD Asesor'}
              </span>
            </div>
            <p className="text-[11px] mt-1 opacity-90 truncate">
              {exp.informe_tecnico_data ? `Informe UI: ${exp.informe_tecnico_data.numero_informe}` : 'Requiere derivación STD + Informe UI'}
            </p>
          </div>
        </div>
      );
    }

    // ETAPA 2: Similitud por modalidad (15/20/30% RCO 503-2025) + V°B° Asesor + Art. 42 Jurado
    if (etapa === 2) {
      const simOk = simPct <= umbralModalidad;
      const vboOk = Boolean(exp.vbo_asesor_proyecto?.emitido);
      const ternaOk = Boolean(exp.acta_comite_data || exp.resolucion_jurado_nro || resolvedJurado?.resolucion_jurado);

      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
          <div className={`p-2.5 rounded-lg border ${vboOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>1. V°B° Metodológico Asesor</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                {vboOk ? '✓ EMITIDO' : 'PENDIENTE'}
              </span>
            </div>
            <p className="text-[11px] mt-1 truncate">
              {exp.proyecto_url ? 'PDF de Proyecto cargado' : 'Falta subir PDF del Proyecto'}
            </p>
          </div>

          <div className={`p-2.5 rounded-lg border ${simOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>2. RCO N° 503-2025 ({exp.modalidad_titulacion || 'Tesis'})</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                {simPct}% &le; {umbralModalidad}%
              </span>
            </div>
            <p className="text-[11px] mt-1 truncate">
              Originalidad: {(100 - simPct).toFixed(1)}% • {exp.similitud_validada_ui ? 'Validado por UI' : 'Pendiente V°B° UI'}
            </p>
          </div>

          <div className={`p-2.5 rounded-lg border ${ternaOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <div className="flex items-center justify-between font-semibold">
              <span>3. Regla Art. 42 (Incompatibilidad)</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                {exp.resolucion_jurado_nro || resolvedJurado?.resolucion_jurado || 'Sin RD Jurado'}
              </span>
            </div>
            <p className="text-[11px] mt-1 truncate">
              Asesor ({exp.asesor_nombre.split(' ').slice(0, 2).join(' ')}) excluido de la terna de jurados.
            </p>
          </div>
        </div>
      );
    }

    // ETAPA 3: Semáforo 3 votos del Jurado (>= 2/3 APROBADO y 0 OBSERVADO) + SLA 15 días Art. 25
    if (etapa === 3) {
      const d = exp.dictamenes_detallados;
      const vPres = d?.presidente?.sentido || resolvedJurado?.dictamen_presidente || 'PENDIENTE';
      const vSec = d?.secretario?.sentido || resolvedJurado?.dictamen_secretario || 'PENDIENTE';
      const vVoc = d?.vocal?.sentido || resolvedJurado?.dictamen_vocal || 'PENDIENTE';
      const votos = [
        { cargo: 'Presidente', voto: vPres },
        { cargo: 'Secretario', voto: vSec },
        { cargo: 'Vocal', voto: vVoc }
      ];
      const aprobados = votos.filter(v => v.voto === 'APROBADO').length;
      const observados = votos.filter(v => v.voto === 'OBSERVADO').length;
      const regla23Cumplida = votos.every(v => v.voto !== 'PENDIENTE') && aprobados >= 2 && observados === 0;

      return (
        <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-indigo-900 dark:text-amber-400" />
              Candado Etapa 3: Regla &ge; 2/3 Votos APROBADO y 0 OBSERVADO (Art. 25 — Plazo 15 días hábiles)
            </span>
            <span
              className={`font-mono text-xs px-2 py-0.5 rounded border font-semibold ${
                regla23Cumplida
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : observados > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {aprobados}/3 Aprobados • {observados} Observados
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {votos.map(item => (
              <div
                key={item.cargo}
                className={`px-3 py-2 rounded-lg border flex items-center justify-between ${
                  item.voto === 'APROBADO'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                    : item.voto === 'OBSERVADO'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="font-semibold">{item.cargo}</span>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900">
                  {item.voto}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ETAPA 4: Línea de tiempo secuencial 90 -> 180 -> 270 días
    if (etapa === 4) {
      const infs = resolvedInformes || [];
      const i1 = infs.find(i => i.numero_informe === 1);
      const i2 = infs.find(i => i.numero_informe === 2);
      const i3 = infs.find(i => i.numero_informe === 3);
      const ok1 = i1?.conformidad_asesor === 'APROBADO';
      const ok2 = i2?.conformidad_asesor === 'APROBADO';
      const ok3 = i3?.conformidad_asesor === 'APROBADO';

      return (
        <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Candado Secuencial Etapa 4 (Art. 26 RCU 068-2026): Cada informe desbloquea el siguiente
            </span>
            <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
              {[ok1, ok2, ok3].filter(Boolean).length}/3 Aprobados
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { num: 1, dias: '90 días', ok: ok1, unlocked: true },
              { num: 2, dias: '180 días', ok: ok2, unlocked: ok1 },
              { num: 3, dias: '270 días', ok: ok3, unlocked: ok1 && ok2 }
            ].map(step => (
              <div
                key={step.num}
                className={`p-2.5 rounded-lg border flex items-center justify-between ${
                  step.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : step.unlocked
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-slate-100/80 border-slate-200 text-slate-500 dark:bg-slate-800/60 dark:border-slate-700'
                }`}
              >
                <div>
                  <span className="font-semibold block">Informe {step.num} ({step.dias})</span>
                  <span className="text-[10px]">
                    {step.ok ? 'Conformidad Asesor OK' : step.unlocked ? 'Habilitado para carga/revisión' : 'Bloqueado por informe previo'}
                  </span>
                </div>
                {step.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : step.unlocked ? (
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ETAPA 5: Checklist 5 precondiciones para RD de Sustentación
    if (etapa === 5) {
      const checklist = [
        { label: 'Informe Final + V°B° Asesor', done: Boolean(exp.informe_final_url) },
        { label: `Anexo 2 Similitud (<= ${umbralModalidad}%)`, done: Boolean(exp.constancia_similitud_anexo2_emitida || simPct <= umbralModalidad) },
        { label: 'DJ Uso Ético IA (Ley 31814)', done: Boolean(exp.declaracion_uso_ia_data?.declaracion_etica_aceptada || exp.uso_ia_declarado || exp.informe_final_url) },
        { label: 'Dictamen APTO Jurado', done: resolvedSust?.aptitud_jurado === 'APTO' },
        { label: 'Voucher TUPA Validado (Antifraude)', done: Boolean(resolvedSust?.pago_tasas_validado) }
      ];

      return (
        <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-900 dark:text-amber-400" />
              Checklist de Precondiciones para RD de Sustentación Pública:
            </span>
            <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
              {checklist.filter(c => c.done).length}/5 Completos
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {checklist.map((item, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border text-[11px] flex items-center gap-1.5 font-medium ${
                  item.done
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50/70 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // ETAPA 6: Acta de Sustentación + Hoja de Conformidad
    if (etapa === 6) {
      const actaOk = Boolean(exp.acta_sustentacion_data || resolvedSust?.acta_sustentacion_data);
      const hojaOk = Boolean(exp.hoja_conformidad_data?.firmada || resolvedSust?.hoja_conformidad_firmada);
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${actaOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <span className="font-semibold">1. Calificación y Acta de Sustentación (Jurado)</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900">
              {actaOk ? '✓ SUSCRITA' : 'PENDIENTE'}
            </span>
          </div>
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${hojaOk ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            <span className="font-semibold">2. Hoja de Conformidad Post-Sustentación (Candado E7)</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900">
              {hojaOk ? '✓ FIRMADA' : 'BLOQUEA PASE E7'}
            </span>
          </div>
        </div>
      );
    }

    // ETAPA 7: Matriz 6 sellos Anexo 9 + Publicación ALICIA/RENATI -> CEIF
    const a9 = exp.anexo9_no_adeudo || {
      oti_reniec: false,
      escuela_laboratorio: false,
      biblioteca_central: false,
      abastecimiento_patrimonio: false,
      tesoreria_tupa: false,
      contabilidad_subvenciones: false
    };
    const sellos = [
      { id: 'oti_reniec', label: 'OTI / RENIEC', ok: Boolean(a9.oti_reniec) },
      { id: 'escuela_laboratorio', label: 'Escuela / Lab', ok: Boolean(a9.escuela_laboratorio) },
      { id: 'biblioteca_central', label: 'Biblioteca', ok: Boolean(a9.biblioteca_central) },
      { id: 'abastecimiento_patrimonio', label: 'Patrimonio', ok: Boolean(a9.abastecimiento_patrimonio) },
      { id: 'tesoreria_tupa', label: 'Tesorería TUPA', ok: Boolean(a9.tesoreria_tupa) },
      { id: 'contabilidad_subvenciones', label: 'Contabilidad FINFO', ok: Boolean(a9.contabilidad_subvenciones) }
    ];
    const repoOk = Boolean(exp.constancia_repositorio_data || resolvedSust?.constancia_repositorio_url);
    const totalSellos = sellos.filter(s => s.ok).length;

    return (
      <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Candado Cierre Etapa 7 (CEIF): Constancia ALICIA/RENATI ({repoOk ? '✓ Emitida' : 'Pendiente'}) + 6 Sellos Anexo 9 ({totalSellos}/6)
          </span>
          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
            {exp.constancia_entrega_final_data?.numero_constancia || 'CEIF Pendiente'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
          {sellos.map(s => (
            <div
              key={s.id}
              className={`px-2 py-1.5 rounded border text-[11px] flex items-center justify-between font-medium ${
                s.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="truncate">{s.label}</span>
              <span className="font-mono font-bold ml-1">{s.ok ? '✓' : '•'}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCandadoNormativoFinfo = (f: FeriaFinfoLogistica) => {
    const ccpOk = f.presupuesto_ceplan_opp?.estado === 'APROBADO';
    const rdOk = Boolean(f.resolucion_decanato);
    const ocsOk = Boolean(f.orden_compra_servicio?.numero_orden);
    const confUiOk = Boolean(f.conformidad_unidad?.emitida);
    const siafFase = f.estado_pago_siaf || 'COMPROMISO';

    const pipeline = [
      { label: '1. CCP OPP (CEPLAN)', value: ccpOk ? 'APROBADO' : 'PENDIENTE', ok: ccpOk },
      { label: '2. RD Decanato FINFO', value: f.resolucion_decanato || 'Candado: Requiere CCP', ok: rdOk },
      { label: '3. Orden Servicio (OCS)', value: f.orden_compra_servicio?.numero_orden || 'Pendiente OCS', ok: ocsOk },
      { label: '4. Conformidad UI (Paso 9)', value: confUiOk ? 'EMITIDA' : 'Bloquea Devengado', ok: confUiOk },
      { label: '5. SIAF-SP (Paso 10)', value: siafFase, ok: siafFase === 'PAGADO' }
    ];

    return (
      <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-indigo-900 dark:text-amber-400" />
            Pipeline Financiero FINFO (Candados CEPLAN &rarr; RD &rarr; OCS &rarr; Conformidad UI &rarr; SIAF-SP):
          </span>
          <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
            Paso {f.actividad_actual_finfo || 1} de 10
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {pipeline.map((p, idx) => (
            <div
              key={idx}
              className={`p-2 rounded-lg border ${
                p.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50/70 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200'
              }`}
            >
              <span className="text-[10px] font-bold uppercase block truncate">{p.label}</span>
              <span className="font-mono text-[11px] font-semibold block truncate mt-0.5">{p.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm hover:shadow-md transition-all duration-200 ${
        estado.concluido
          ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700'
          : estado.esTurnoUsuario
          ? 'bg-white dark:bg-slate-900 border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div
            className={`p-2.5 rounded-xl shrink-0 mt-0.5 shadow-xs ${
              estado.concluido
                ? 'bg-emerald-600 text-white'
                : estado.esTurnoUsuario
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 text-slate-950'
            }`}
          >
            {estado.concluido ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : estado.esTurnoUsuario ? (
              <UserCheck className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  estado.concluido
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : estado.esTurnoUsuario
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {estado.concluido
                  ? 'TRÁMITE CONCLUIDO AL 100%'
                  : estado.esTurnoUsuario
                  ? 'SIGUIENTE ACCIÓN REQUERIDA — TU TURNO ACTIVO'
                  : 'EN ESPERA DE VALIDACIÓN PREVIA'}
              </span>

              {expediente && (
                <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded">
                  {expediente.codigo_std}
                </span>
              )}
              {feria && (
                <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded">
                  {feria.id}
                </span>
              )}
            </div>

            <h4 className="tracking-tight font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base mt-1">
              {estado.accionPendiente}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {estado.mensajeBanner}
            </p>
          </div>
        </div>

        {/* Bloque de asignación de responsabilidad */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Responsable en Turno
          </span>
          <span className="text-xs font-bold text-indigo-950 dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            {estado.rolEnTurno}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            Tu rol activo: <strong className="text-slate-700 dark:text-slate-200">{currentUser.rol}</strong>
          </span>
        </div>
      </div>

      {/* Regla normativa activa en pantalla */}
      {expediente && renderCandadoNormativoExpediente(expediente)}
      {feria && renderCandadoNormativoFinfo(feria)}
    </div>
  );
};

interface CandadoAccionAlertProps {
  permiso: ResultadoPermisoPrecondicion;
  titulo?: string;
}

export const CandadoAccionAlert: React.FC<CandadoAccionAlertProps> = ({
  permiso,
  titulo = 'Candado Normativo Activo (Requiere aprobación previa o rol autorizado)'
}) => {
  if (permiso.permitido) return null;
  return (
    <div className="rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/40 p-3.5 flex items-start gap-3 text-rose-800 dark:text-rose-200 shadow-xs">
      <div className="p-1.5 rounded-lg bg-rose-600 text-white shrink-0 mt-0.5">
        <ShieldAlert className="w-4 h-4" />
      </div>
      <div className="text-xs space-y-1 flex-1 min-w-0">
        <p className="font-semibold tracking-tight uppercase flex items-center gap-1.5 text-rose-900 dark:text-rose-100">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>{titulo}</span>
        </p>
        <p className="font-medium leading-relaxed text-rose-700 dark:text-rose-200">{permiso.motivo}</p>
        {permiso.rolEsperado && (
          <div className="pt-1 flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300">
              Área responsable requerida:
            </span>
            <span className="font-mono text-xs bg-white/90 dark:bg-slate-900 text-rose-800 dark:text-rose-200 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800 font-bold">
              {permiso.rolEsperado}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
