import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  FastForward,
  UserCheck,
  CheckCircle,
  Inbox,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { ExpedienteTitulacion, InformeParcial, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { TarjetaInformeParcial } from './TarjetaInformeParcial';
import { ContenedorHabilitacionInformeFinal } from './ContenedorHabilitacionInformeFinal';
import { TrazabilidadEtapa4Table } from './TrazabilidadEtapa4Table';
import { TurnoEstadoBanner } from '../common/TurnoEstadoBanner';

interface Etapa4WorkflowProps {
  currentUser: Usuario;
  onOpenSTDBandeja: () => void;
  onAdvanceToEtapa5: () => void;
}

export const Etapa4Workflow: React.FC<Etapa4WorkflowProps> = ({
  currentUser,
  onOpenSTDBandeja,
  onAdvanceToEtapa5
}) => {
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(
    dbService.getExpedientes()
  );

  // Seleccionar expediente en Etapa 4 o el primero disponible
  const expedientesEtapa4 = expedientes.filter(
    e => e.etapa_actual === 4 || e.subactividad_etapa4
  );
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(
    expedientesEtapa4.length > 0 ? expedientesEtapa4[0].id : expedientes[0]?.id || ''
  );

  const expedienteActivo =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  const [informes, setInformes] = useState<InformeParcial[]>(
    expedienteActivo ? dbService.getInformesByExpediente(expedienteActivo.id) : []
  );

  const [simulando, setSimulando] = useState(false);
  const [mensajeSimulacion, setMensajeSimulacion] = useState('');

  // Sincronización reactiva con DBService
  useEffect(() => {
    const unsubscribe = dbService.subscribe(() => {
      const updatedList = dbService.getExpedientes();
      setExpedientes(updatedList);
      const current = updatedList.find(e => e.id === selectedExpedienteId) || updatedList[0];
      if (current) {
        setInformes(dbService.getInformesByExpediente(current.id));
      }
    });
    return () => unsubscribe();
  }, [selectedExpedienteId]);

  // Actualizar informes cuando cambia el expediente seleccionado
  useEffect(() => {
    if (expedienteActivo) {
      setInformes(dbService.getInformesByExpediente(expedienteActivo.id));
    }
  }, [expedienteActivo?.id]);

  // Evaluar bloqueos secuenciales
  const inf1 = informes.find(i => i.numero_informe === 1);
  const inf2 = informes.find(i => i.numero_informe === 2);
  const inf3 = informes.find(i => i.numero_informe === 3);

  const inf1Aprobado = inf1?.conformidad_asesor === 'APROBADO';
  const inf2Aprobado = inf2?.conformidad_asesor === 'APROBADO';
  const inf3Aprobado = inf3?.conformidad_asesor === 'APROBADO';

  const bloqueadoInforme2 = !inf1Aprobado;
  const bloqueadoInforme3 = !inf2Aprobado;

  // Botón Simulador de Plazos (Avanzar 90 días)
  const handleSimular90Dias = () => {
    if (!expedienteActivo) return;
    setSimulando(true);
    setTimeout(() => {
      dbService.simularPlazoAvanzar90Dias(expedienteActivo.id);
      setSimulando(false);
      setMensajeSimulacion(
        '¡Simulador ejecutado con éxito! Se cargó automáticamente el siguiente avance de 90 días para pruebas de revisión.'
      );
      setTimeout(() => setMensajeSimulacion(''), 4500);
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* Banner Principal de Etapa 4 */}
      <div className="bg-gradient-to-r from-undc-primary to-undc-secondary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                ETAPA 4 DE 7 • EJECUCIÓN EXPERIMENTAL
              </span>
              <span className="text-xs text-blue-200">
                Reglamento General de Grados y Títulos UNDC (Arts. 52 - 56)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">
              Ejecución de la Tesis e Informes Parciales de Avance
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
              Monitoreo secuencial cada 90 días calendario (Mes 3, Mes 6 y Mes 9). El tesista registra sus avances y el asesor principal otorga la conformidad formal en INGENIA UNDC. Al aprobar el tercer informe, el sistema habilita automáticamente la carga del Informe Final de Tesis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Botón Simulador de Plazos */}
            <button
              onClick={handleSimular90Dias}
              disabled={simulando}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-black rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
              title="Avanza 90 días en el simulador para probar la entrega secuencial sin esperar el calendario real"
            >
              <FastForward className="w-4 h-4" />
              <span>{simulando ? 'Simulando +90d...' : 'Simulador de Plazos (+90 días)'}</span>
            </button>

            <button
              onClick={onOpenSTDBandeja}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <Inbox className="w-4 h-4 text-undc-accent" />
              <span>Bandeja STD</span>
            </button>
          </div>
        </div>

        {/* Notificación de Simulación */}
        {mensajeSimulacion && (
          <div className="mt-4 p-3 bg-white/15 border border-white/30 rounded-xl text-xs text-undc-accent font-semibold flex items-center gap-2 animate-in fade-in duration-200">
            <Sparkles className="w-4 h-4 flex-shrink-0" />
            <span>{mensajeSimulacion}</span>
          </div>
        )}

        {/* Selector de Expediente y Rol Activo */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-blue-200 font-semibold">Expediente en Ejecución:</span>
            <select
              value={selectedExpedienteId}
              onChange={e => setSelectedExpedienteId(e.target.value)}
              className="bg-white/10 hover:bg-white/20 border border-white/30 rounded-lg px-3 py-1.5 text-xs text-white font-medium focus:outline-none focus:ring-2 focus:ring-undc-accent"
            >
              {expedientes.map(exp => (
                <option key={exp.id} value={exp.id} className="text-slate-900">
                  {exp.codigo_std} — {exp.tesista_nombre} (Etapa {exp.etapa_actual})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-blue-200">
              Docente Asesor: <strong className="text-white">{expedienteActivo?.asesor_nombre}</strong>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-mono font-bold text-[10px]">
              Rol Activo: {currentUser.rol}
            </span>
          </div>
        </div>
      </div>

      {/* Banner de Turno y Responsable Actual */}
      {expedienteActivo && (
        <TurnoEstadoBanner currentUser={currentUser} expediente={expedienteActivo} informes={informes} />
      )}

      {/* Línea de Tiempo de los 3 Plazos (90, 180, 270 días) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-undc-primary" />
            Línea de Tiempo Reglamentaria de Monitoreo (270 Días Totales)
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Resolución de Proyecto: <strong className="font-mono text-slate-800">{expedienteActivo?.resolucion_aprobacion_proyecto_data?.numero_resolucion || 'RD-N°-0445-2026-UNDC'}</strong>
          </span>
        </div>

        {/* Stepper horizontal de días */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* Hito 1: 90 días */}
          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
              inf1Aprobado
                ? 'bg-emerald-50/80 border-emerald-300'
                : 'bg-blue-50/70 border-blue-200'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs ${
                inf1Aprobado ? 'bg-emerald-600 text-white' : 'bg-undc-primary text-white'
              }`}
            >
              {inf1Aprobado ? '✓' : '90d'}
            </div>
            <div className="text-xs">
              <span className="font-bold block text-slate-900">Fase 1: Mes 3 (90 Días)</span>
              <span className="text-[11px] text-slate-600">
                {inf1Aprobado ? 'Conformidad Asesor: Aprobado' : 'Avance metodológico'}
              </span>
            </div>
          </div>

          {/* Hito 2: 180 días */}
          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
              inf2Aprobado
                ? 'bg-emerald-50/80 border-emerald-300'
                : bloqueadoInforme2
                ? 'bg-slate-100 border-slate-200 opacity-70'
                : 'bg-blue-50/70 border-blue-200'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs ${
                inf2Aprobado
                  ? 'bg-emerald-600 text-white'
                  : bloqueadoInforme2
                  ? 'bg-slate-300 text-slate-600'
                  : 'bg-undc-primary text-white'
              }`}
            >
              {inf2Aprobado ? '✓' : '180d'}
            </div>
            <div className="text-xs">
              <span className="font-bold block text-slate-900">Fase 2: Mes 6 (180 Días)</span>
              <span className="text-[11px] text-slate-600">
                {inf2Aprobado
                  ? 'Conformidad Asesor: Aprobado'
                  : bloqueadoInforme2
                  ? 'Bloqueado (Req. Inf. 1)'
                  : 'Procesamiento de datos'}
              </span>
            </div>
          </div>

          {/* Hito 3: 270 días */}
          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
              inf3Aprobado
                ? 'bg-emerald-50/80 border-emerald-300'
                : bloqueadoInforme3
                ? 'bg-slate-100 border-slate-200 opacity-70'
                : 'bg-blue-50/70 border-blue-200'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs ${
                inf3Aprobado
                  ? 'bg-emerald-600 text-white'
                  : bloqueadoInforme3
                  ? 'bg-slate-300 text-slate-600'
                  : 'bg-undc-primary text-white'
              }`}
            >
              {inf3Aprobado ? '✓' : '270d'}
            </div>
            <div className="text-xs">
              <span className="font-bold block text-slate-900">Fase 3: Mes 9 (270 Días)</span>
              <span className="text-[11px] text-slate-600">
                {inf3Aprobado
                  ? 'Conformidad Asesor: Aprobado'
                  : bloqueadoInforme3
                  ? 'Bloqueado (Req. Inf. 2)'
                  : 'Borrador consolidado'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ACTIVIDAD 1 & 2: Las 3 Tarjetas Secuenciales de Informes Parciales */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
            Panel de Control de Informes Parciales (Mes 3, Mes 6, Mes 9):
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            Permite carga de Tesista y evaluación con V°B° del Asesor
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tarjeta Informe 1 (90 días) */}
          {inf1 && (
            <TarjetaInformeParcial
              informe={inf1}
              expediente={expedienteActivo}
              currentUser={currentUser}
              estaBloqueado={false}
              onRefresh={() => setInformes(dbService.getInformesByExpediente(expedienteActivo.id))}
            />
          )}

          {/* Tarjeta Informe 2 (180 días - Bloqueado si Inf 1 no está aprobado) */}
          {inf2 && (
            <TarjetaInformeParcial
              informe={inf2}
              expediente={expedienteActivo}
              currentUser={currentUser}
              estaBloqueado={bloqueadoInforme2}
              motivoBloqueo="Requiere que el Informe Parcial 1 (90 días) cuente con la conformidad y visto bueno aprobado del docente asesor."
              onRefresh={() => setInformes(dbService.getInformesByExpediente(expedienteActivo.id))}
            />
          )}

          {/* Tarjeta Informe 3 (270 días - Bloqueado si Inf 2 no está aprobado) */}
          {inf3 && (
            <TarjetaInformeParcial
              informe={inf3}
              expediente={expedienteActivo}
              currentUser={currentUser}
              estaBloqueado={bloqueadoInforme3}
              motivoBloqueo="Requiere que el Informe Parcial 2 (180 días) cuente con la conformidad y visto bueno aprobado del docente asesor."
              onRefresh={() => setInformes(dbService.getInformesByExpediente(expedienteActivo.id))}
            />
          )}
        </div>
      </div>

      {/* ACTIVIDAD 3: Contenedor Dinámico de Habilitación del Informe Final */}
      <ContenedorHabilitacionInformeFinal
        expediente={expedienteActivo}
        informes={informes}
        currentUser={currentUser}
        onAdvanceToEtapa5={onAdvanceToEtapa5}
        onRefresh={() => setInformes(dbService.getInformesByExpediente(expedienteActivo.id))}
      />

      {/* REQUISITO TÉCNICO: Tabla de Trazabilidad de Actividades de la Etapa 4 */}
      <TrazabilidadEtapa4Table
        expediente={expedienteActivo}
        informes={informes}
      />
    </div>
  );
};

