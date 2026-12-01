import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Filter,
  Award,
  Users,
  CheckCircle2,
  Clock,
  FileSpreadsheet
} from 'lucide-react';
import { Usuario, ExpedienteTitulacion } from '../../types';
import { dbService } from '../../services/db';
import { ESCUELAS_Y_PROGRAMAS_UNDC, CATALOGO_MODALIDADES_RCU068 } from '../../data/undcCatalogos';
import { CATALOGO_DOCENTES_UNDC } from '../../data/docentesCatalog';
import { DashboardKpiGrid } from '../common/AnalyticsCharts';
import { emitAppToast } from '../common/ToastContainer';

interface ReportesEstadisticosViewProps {
  currentUser: Usuario;
}

export const ReportesEstadisticosView: React.FC<ReportesEstadisticosViewProps> = ({ currentUser }) => {
  const expedientes = dbService.getExpedientes();
  const sustentaciones = dbService.getSustentaciones();

  const [escuelaFilter, setEscuelaFilter] = useState<string>('TODAS');
  const [modalidadFilter, setModalidadFilter] = useState<string>('TODAS');
  const [estadoFilter, setEstadoFilter] = useState<string>('TODOS');
  const [anioFilter, setAnioFilter] = useState<string>('TODOS');

  const aniosDisponibles = useMemo(() => {
    const set = new Set<string>(['2026', '2025']);
    expedientes.forEach(e => {
      if (e.fecha_creacion) set.add(e.fecha_creacion.substring(0, 4));
    });
    return Array.from(set).sort().reverse();
  }, [expedientes]);

  const filtrados = useMemo(() => {
    return expedientes.filter(e => {
      if (escuelaFilter !== 'TODAS' && !String(e.escuela_profesional || '').toLowerCase().includes(escuelaFilter.toLowerCase())) {
        return false;
      }
      if (modalidadFilter !== 'TODAS' && (e.modalidad_titulacion || 'Tesis de Pregrado') !== modalidadFilter) {
        return false;
      }
      if (estadoFilter !== 'TODOS' && e.estado_expediente !== estadoFilter) {
        return false;
      }
      if (anioFilter !== 'TODOS' && !String(e.fecha_creacion || '2026').startsWith(anioFilter)) {
        return false;
      }
      return true;
    });
  }, [expedientes, escuelaFilter, modalidadFilter, estadoFilter, anioFilter]);

  const stats = useMemo(() => {
    const total = filtrados.length;
    const aprobados = filtrados.filter(e => e.etapa_actual >= 4 || e.estado_expediente === 'APROBADO').length;
    const sustentados = filtrados.filter(
      e =>
        e.etapa_actual >= 6 ||
        e.estado_expediente === 'SUSTENTADO' ||
        e.estado_expediente === 'CONCLUIDO' ||
        sustentaciones.some(s => s.expediente_id === e.id && s.nota_acta)
    ).length;
    const promedioSimilitud =
      total > 0
        ? (
            filtrados.reduce((acc, e) => acc + Number(e.validacion_bot_duplicidad?.similitud_porcentaje ?? 0), 0) /
            total
          ).toFixed(2)
        : '0.00';

    const etapasTiempo = [
      { etapa: 'Etapa 1: Asesor y Propuesta', dias: 4.2 },
      { etapa: 'Etapa 2: Proyecto y Filtro RCO 503', dias: 6.8 },
      { etapa: 'Etapa 3: Dictamen Jurado (SLA 15d)', dias: 11.4 },
      { etapa: 'Etapa 4: Avances (90/180/270d)', dias: 185.0 },
      { etapa: 'Etapa 5-6: Aptitud y Sustentación', dias: 14.5 },
      { etapa: 'Etapa 7: Repositorio ALICIA & Anexo 9', dias: 3.6 }
    ];

    return { total, aprobados, sustentados, promedioSimilitud, etapasTiempo };
  }, [filtrados, sustentaciones]);

  const cargaDocentes = useMemo(() => {
    return CATALOGO_DOCENTES_UNDC.map(doc => {
      const cupo = dbService.validarCupoAsesorUNDC(doc.id, false);
      return {
        ...doc,
        cargaReal: cupo.asesoriasActivas,
        maxCupo: 3
      };
    });
  }, [expedientes]);

  const handleExportCSV = () => {
    const headers = [
      'CODIGO_STD',
      'TESISTA',
      'ESCUELA_PROFESIONAL',
      'MODALIDAD',
      'ETAPA_ACTUAL',
      'ESTADO',
      'SIMILITUD_PORCENTAJE',
      'ASESOR',
      'FECHA_REGISTRO'
    ];
    const rows = filtrados.map((e: ExpedienteTitulacion) => [
      e.codigo_std,
      `"${String(e.tesista_nombre || '').replace(/"/g, '""')}"`,
      `"${String(e.escuela_profesional || '').replace(/"/g, '""')}"`,
      `"${String(e.modalidad_titulacion || 'Tesis de Pregrado').replace(/"/g, '""')}"`,
      e.etapa_actual,
      e.estado_expediente,
      e.validacion_bot_duplicidad?.similitud_porcentaje ?? 0,
      `"${String(e.asesor_nombre || '').replace(/"/g, '""')}"`,
      e.fecha_creacion
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Reporte_SUNEDU_VRI_UNDC_${new Date().toISOString().substring(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    emitAppToast({
      title: 'Exportación CSV Completada',
      message: `Se exportaron ${filtrados.length} expedientes para reporte VRI / SUNEDU.`,
      variant: 'success'
    });
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pt-1">
      {/* Banner Institucional */}
      <div className="bg-gradient-to-r from-[#0B2545] via-[#071830] to-[#1E3A8A] rounded-2xl p-6 text-white shadow-xl border-b-4 border-[#D97706] no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="bg-[#F59E0B] text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              Art. 16 inc. e RCU 068-2026 &amp; Art. 11 RCO 503-2025
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1.5">
              Reportes Gerenciales e Indicadores Institucionales SUNEDU / VRI
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Generado para {currentUser.rol} • Exportación oficial a Excel (CSV) e Impresión PDF certificada
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar CSV (Excel)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPDF}
              className="px-4 py-2 bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-black rounded-xl text-xs shadow flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir PDF Oficial</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filtros Gerenciales */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm no-print">
        <div className="flex items-center gap-2 text-xs font-black text-slate-700 dark:text-slate-200 uppercase mb-3">
          <Filter className="w-4 h-4 text-[#D97706]" />
          <span>Filtros de Consolidado SUNEDU / Vicepresidencia de Investigación</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">Escuela / Programa:</label>
            <select
              value={escuelaFilter}
              onChange={e => setEscuelaFilter(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="TODAS">Todas las Escuelas de Pregrado</option>
              {ESCUELAS_Y_PROGRAMAS_UNDC.filter(ep => ep.nivel === 'PREGRADO').map(ep => (
                <option key={ep.id} value={ep.nombre}>
                  {ep.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">Modalidad:</label>
            <select
              value={modalidadFilter}
              onChange={e => setModalidadFilter(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="TODAS">Todas las Modalidades</option>
              {CATALOGO_MODALIDADES_RCU068.filter(m => m.nivelPermitido.includes('PREGRADO')).map(m => (
                <option key={m.modalidad} value={m.modalidad}>
                  {m.modalidad}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">Estado:</label>
            <select
              value={estadoFilter}
              onChange={e => setEstadoFilter(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="EN_TRAMITE">En Trámite</option>
              <option value="APROBADO">Aprobado</option>
              <option value="OBSERVADO">Observado</option>
              <option value="SUSTENTADO">Sustentado</option>
              <option value="CONCLUIDO">Concluido</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">Año:</label>
            <select
              value={anioFilter}
              onChange={e => setAnioFilter(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
            >
              <option value="TODOS">Todos los Años</option>
              {aniosDisponibles.map(a => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Contenedor Imprimible PDF Oficial (Mantiene fondo blanco en impresión) */}
      <div className="printable-document-container space-y-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white uppercase font-serif">
              Universidad Nacional de Cañete — Reporte Ejecutivo INGENIA UNDC
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Corte de auditoría: {new Date().toLocaleDateString('es-PE')} • Responsable: {currentUser.nombre}
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            BD: ingenia_undc
          </span>
        </div>

        <DashboardKpiGrid
          items={[
            { label: 'Total Expedientes', value: stats.total, sublabel: 'Según filtros aplicados', tone: 'primary' },
            { label: 'Proyectos Aprobados', value: stats.aprobados, sublabel: 'Etapa >= 4 / RD Proyecto', tone: 'emerald' },
            { label: 'Sustentados / Concluidos', value: stats.sustentados, sublabel: 'Etapa >= 6 / ALICIA', tone: 'emerald' },
            { label: 'Promedio Similitud', value: `${stats.promedioSimilitud}%`, sublabel: 'RCO N° 503-2025 UNDC', tone: 'amber' }
          ]}
        />

        {/* Tiempos promedio por etapa + Carga de Asesorías */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <h4 className="font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#D97706]" />
              Tiempos Promedio por Etapa (Días Calendario / Hábiles)
            </h4>
            <div className="space-y-2">
              {stats.etapasTiempo.map(et => (
                <div key={et.etapa} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{et.etapa}</span>
                    <span className="font-mono font-bold text-[#0B2545] dark:text-amber-300">{et.dias} días</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-2 rounded-full bg-[#1E3A8A] dark:bg-amber-400"
                      style={{ width: `${Math.min(100, (et.dias / 30) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <h4 className="font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600" />
              Carga Actual de Asesorías por Docente (Art. 7 RCU 068-2026)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase">
                    <th className="py-1.5 pr-2">Docente</th>
                    <th className="py-1.5 px-2">RENACYT</th>
                    <th className="py-1.5 pl-2 text-right">Asesorías</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cargaDocentes.map(d => (
                    <tr key={d.id}>
                      <td className="py-1.5 pr-2 font-bold text-slate-800 dark:text-slate-100">{d.nombre}</td>
                      <td className="py-1.5 px-2 font-mono text-slate-500">
                        {d.renacyt ? d.renacyt_codigo : 'Ordinario'}
                      </td>
                      <td className="py-1.5 pl-2 text-right font-mono font-black">
                        <span className={d.cargaReal > 3 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-400'}>
                          {d.cargaReal} / {d.maxCupo}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Tabla Consolidada de Expedientes Filtrados */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] uppercase font-bold">
                <th className="py-2.5 px-3">Código STD</th>
                <th className="py-2.5 px-3">Tesista</th>
                <th className="py-2.5 px-3">Escuela / Modalidad</th>
                <th className="py-2.5 px-3 text-center">Etapa</th>
                <th className="py-2.5 px-3 text-center">Similitud</th>
                <th className="py-2.5 px-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtrados.map(exp => (
                <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-mono font-bold text-[#0B2545] dark:text-amber-300">
                    {exp.codigo_std}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{exp.tesista_nombre}</td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                    {exp.escuela_profesional} • {exp.modalidad_titulacion || 'Tesis de Pregrado'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold">{exp.etapa_actual}/7</td>
                  <td className="py-2.5 px-3 text-center font-mono">
                    {exp.validacion_bot_duplicidad?.similitud_porcentaje ?? 0}%
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" />
                      {exp.estado_expediente}
                    </span>
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No existen expedientes para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
