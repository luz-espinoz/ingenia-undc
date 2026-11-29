import React, { useState, useEffect } from 'react';
import {
  Building,
  Search,
  Filter,
  FileText,
  Send,
  PlusCircle,
  Clock,
  CheckCircle,
  FileCheck,
  Download,
  AlertCircle,
  ArrowRight,
  Printer,
  Sparkles,
  QrCode,
  Tag,
  Eye,
  RefreshCw,
  FolderOpen,
  Award,
  Layers,
  CheckCircle2,
  Inbox,
  History,
  Globe
} from 'lucide-react';
import { TramiteSTDNotificacion, RolUsuario, Usuario } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { isRealPdfUrl, downloadRealPdf, getPdfDisplayName } from '../../utils/pdfViewer';

interface STDBandejaViewProps {
  currentUser: Usuario;
  onSelectExpediente?: (expedienteId: string) => void;
  onOpenBandejaIngresos?: () => void;
}

export const STDBandejaView: React.FC<STDBandejaViewProps> = ({
  currentUser,
  onSelectExpediente,
  onOpenBandejaIngresos
}) => {
  const [tabFlujo, setTabFlujo] = useState<'RECIBIDOS' | 'ENVIADOS' | 'TODOS'>('RECIBIDOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<'TODOS' | 'ETAPA1' | 'ETAPA2_3' | 'ETAPA5_6' | 'FINFO'>('TODOS');
  const [filtroTipoDoc, setFiltroTipoDoc] = useState<string>('TODOS');
  const [notificaciones, setNotificaciones] = useState<TramiteSTDNotificacion[]>([]);
  const [selectedNotif, setSelectedNotif] = useState<TramiteSTDNotificacion | null>(null);

  // Modal para nuevo proveído / derivación STD
  const [showDerivarModal, setShowDerivarModal] = useState(false);
  const [nuevoAsunto, setNuevoAsunto] = useState('');
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [nuevoDestino, setNuevoDestino] = useState<RolUsuario>('Decanato');
  const [nuevoTipoDoc, setNuevoTipoDoc] = useState<'OFICIO' | 'SOLICITUD' | 'RESOLUCION' | 'DICTAMEN' | 'INFORME_TECNICO' | 'CONSTANCIA'>('OFICIO');
  const [nuevoCanal, setNuevoCanal] = useState<'STD' | 'Correo Electrónico' | 'Ambos'>('Ambos');
  const [nuevoCodigoStd, setNuevoCodigoStd] = useState('STD-2026-00412');

  // Modal para ver documentos oficiales
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerTipo, setViewerTipo] = useState<TipoDocumentoOficial>('INFORME_TECNICO');
  const [viewerData, setViewerData] = useState<any>(null);
  const [viewerPdfUrl, setViewerPdfUrl] = useState<string | null>(null);
  const [viewerPdfNombre, setViewerPdfNombre] = useState<string | undefined>(undefined);

  // Modal para Hoja de Ruta STD
  const [hojaRutaNotif, setHojaRutaNotif] = useState<TramiteSTDNotificacion | null>(null);

  // Feedback toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const visibles = dbService.getNotificacionesVisiblesUsuario(currentUser.rol, currentUser.id);
      setNotificaciones(visibles);
      setSelectedNotif(prev => {
        if (prev && visibles.some(n => n.id === prev.id)) return prev;
        return visibles[0] || null;
      });
    };
    update();
    const unsub = dbService.subscribe(update);
    return () => unsub();
  }, [currentUser.id, currentUser.rol]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const recibidas = dbService.getNotificacionesRecibidas(currentUser.rol, currentUser.id);
  const enviadas = dbService.getNotificacionesEnviadas(currentUser.rol, currentUser.id);
  const visibles = dbService.getNotificacionesVisiblesUsuario(currentUser.rol, currentUser.id);

  const baseNotifs =
    tabFlujo === 'RECIBIDOS'
      ? recibidas
      : tabFlujo === 'ENVIADOS'
      ? enviadas
      : visibles;

  // Filtrado por categoría institucional
  const filteredNotifs = baseNotifs.filter(n => {
    // 1. Filtro de búsqueda textual
    const matchesSearch =
      n.codigo_std.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.asunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.mensaje.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.origen_rol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.destino_rol.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    // 2. Filtro por tipo de documento
    if (filtroTipoDoc !== 'TODOS' && n.tipo_documento !== filtroTipoDoc) {
      return false;
    }

    // 3. Filtro por categoría o flujo
    if (filtroCategoria === 'ETAPA1') {
      return n.asunto.includes('Asesor') || n.asunto.includes('Formato A1') || n.mensaje.includes('Informe Técnico N° 082');
    }
    if (filtroCategoria === 'ETAPA2_3') {
      return n.asunto.includes('Jurado') || n.asunto.includes('FUT') || n.asunto.includes('Acta N° 003');
    }
    if (filtroCategoria === 'ETAPA5_6') {
      return n.asunto.includes('Sustentación') || n.asunto.includes('Acta de Sustentación') || n.asunto.includes('Tasas');
    }
    if (filtroCategoria === 'FINFO') {
      return n.codigo_std.includes('FINFO') || n.asunto.includes('FINFO') || n.asunto.includes('Logística') || n.asunto.includes('SIAF');
    }

    return true;
  });

  const resolveExpedienteIdForNotif = (notif: TramiteSTDNotificacion): string | null => {
    const expedientes = dbService.getExpedientes();
    const codigo = (notif.codigo_std || '').trim();
    const text = `${notif.asunto || ''} ${notif.mensaje || ''}`;

    const directMatch = expedientes.find(
      e =>
        (codigo && (e.codigo_std === codigo || e.codigo_proyecto_institucional === codigo || e.id === codigo)) ||
        (e.codigo_std && text.includes(e.codigo_std)) ||
        (e.codigo_proyecto_institucional && text.includes(e.codigo_proyecto_institucional))
    );
    if (directMatch) return directMatch.id;

    const tramitesMp = dbService.getTramitesMesaPartes();
    const mpMatch = tramitesMp.find(
      t =>
        (codigo && t.codigo_std === codigo) ||
        (t.codigo_std && text.includes(t.codigo_std))
    );
    if (mpMatch?.expediente_id) return mpMatch.expediente_id;

    return expedientes[0]?.id || null;
  };

  const handleCardClick = (notif: TramiteSTDNotificacion) => {
    setSelectedNotif(notif);
    if (onSelectExpediente) {
      const targetExpId = resolveExpedienteIdForNotif(notif);
      if (targetExpId) {
        onSelectExpediente(targetExpId);
      }
    }
  };

  const handleOpenDerivarParaNotif = (notif: TramiteSTDNotificacion) => {
    setSelectedNotif(notif);
    setNuevoCodigoStd(notif.codigo_std || 'STD-2026-00001');
    setNuevoAsunto(
      notif.asunto.startsWith('Derivación:') ? notif.asunto : `Derivación: ${notif.asunto}`
    );
    setNuevoMensaje(
      `Se deriva el trámite ${notif.codigo_std} para su atención y evaluación correspondiente. Referencia: ${notif.mensaje}`
    );
    setNuevoDestino(
      currentUser.rol === 'Mesa de Partes (STD)' ? 'Unidad de Investigación' : 'Decanato'
    );
    setShowDerivarModal(true);
  };

  const handleCrearProveido = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoAsunto.trim()) return;

    dbService.agregarNotificacion({
      codigo_std: nuevoCodigoStd,
      origen_rol: currentUser.rol,
      origen_nombre: `${currentUser.nombre} (${currentUser.rol})`,
      destino_rol: nuevoDestino,
      tipo_documento: nuevoTipoDoc,
      canal: nuevoCanal,
      asunto: nuevoAsunto,
      mensaje: nuevoMensaje,
      leido: false,
      prioridad: 'ALTA'
    });

    setNuevoAsunto('');
    setNuevoMensaje('');
    setShowDerivarModal(false);
    showToast(`Pase STD registrado exitosamente hacia ${nuevoDestino}.`);
  };

  const handleOpenDocViewer = (notif: TramiteSTDNotificacion) => {
    if (!isRealPdfUrl(notif.documento_url)) return;
    let tipo: TipoDocumentoOficial = 'INFORME_TECNICO';
    if (notif.tipo_documento === 'RESOLUCION') {
      if (notif.asunto.includes('FINFO')) tipo = 'RESOLUCION_FINFO';
      else if (notif.asunto.includes('Sustentación')) tipo = 'RESOLUCION_SUSTENTACION';
      else if (notif.asunto.includes('Jurado')) tipo = 'RESOLUCION_JURADOS';
      else tipo = 'RESOLUCION_ASESOR';
    } else if (notif.tipo_documento === 'FUT') {
      tipo = 'FUT';
    } else if (notif.tipo_documento === 'CONSTANCIA') {
      tipo = 'CONSTANCIA_REPOSITORIO';
    }

    setViewerTipo(tipo);
    setViewerData({});
    setViewerPdfUrl(notif.documento_url || null);
    setViewerPdfNombre(
      notif.documento_nombre || getPdfDisplayName(notif.documento_url, `Documento_${notif.codigo_std}.pdf`)
    );
    setViewerOpen(true);
  };

  const getDocTypeBadge = (tipo: string) => {
    switch (tipo) {
      case 'RESOLUCION':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded border border-purple-200">R.D. OFICIAL</span>;
      case 'INFORME_TECNICO':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-200">INF. TÉCNICO</span>;
      case 'SOLICITUD':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-200">SOLICITUD</span>;
      case 'OFICIO':
        return <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded border border-indigo-200">OFICIO STD</span>;
      case 'CONSTANCIA':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">CONSTANCIA</span>;
      case 'FUT':
        return <span className="bg-cyan-100 text-cyan-800 text-[10px] font-bold px-2 py-0.5 rounded border border-cyan-200">FUT OFICIAL</span>;
      case 'ACTA':
        return <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded border border-rose-200">ACTA COMITÉ</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-200">{tipo}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner Institucional STD */}
      <div className="bg-gradient-to-r from-undc-primary via-undc-secondary to-slate-900 rounded-2xl p-6 text-white shadow-xl border-b-4 border-undc-accent">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border-2 border-undc-accent text-undc-accent shadow-inner flex-shrink-0">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-undc-accent text-slate-950 text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  MESA DE PARTES VIRTUAL & STD
                </span>
                <span className="text-xs text-amber-200">
                  Sistema de Trámite Documentario Oficial — UNDC
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Bandeja Centralizada de Expedientes y Pases Institucionales
              </h2>
              <p className="text-xs text-slate-200 mt-1 max-w-2xl">
                Trazabilidad inmutable de derivaciones entre Mesa de Partes, Unidad de Investigación, Decanato, Jurados, OPP y DGA.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowDerivarModal(true)}
              className="px-4 py-2 bg-undc-accent hover:bg-undc-accentHover text-slate-950 font-bold rounded-xl text-xs transition-all shadow flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Registrar Proveído STD</span>
            </button>
          </div>
        </div>

        {/* 4 Contadores Estadísticos STD */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-xs">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Total Registrados</span>
            <span className="text-xl font-black text-white">{notificaciones.length} Trámites</span>
            <span className="text-[10px] text-slate-300 block">Sede Central y Campus</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">En Trámite Activo</span>
            <span className="text-xl font-black text-amber-300">
              {notificaciones.filter(n => !n.leido).length} Pendientes
            </span>
            <span className="text-[10px] text-slate-300 block">Requieren Atención</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Atendidos / Derivados</span>
            <span className="text-xl font-black text-emerald-300">
              {notificaciones.filter(n => n.leido).length} Atendidos
            </span>
            <span className="text-[10px] text-slate-300 block">Con proveído oficial</span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <span className="text-[10px] text-amber-300 uppercase font-bold block">Canal Correo</span>
            <span className="text-xl font-black text-cyan-300">
              {notificaciones.filter(n => n.canal === 'Correo Electrónico' || n.canal === 'Ambos').length} Despachos
            </span>
            <span className="text-[10px] text-slate-300 block">@undc.edu.pe</span>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 bg-emerald-50 border-2 border-emerald-400 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-2 shadow animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Selector de Pestaña Principal: Recibidos vs Enviados vs Todos */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setTabFlujo('RECIBIDOS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              tabFlujo === 'RECIBIDOS'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'text-slate-700 hover:bg-white/60'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 text-undc-accent" />
            <span>Expedientes Recibidos ({recibidas.length})</span>
          </button>
          <button
            onClick={() => setTabFlujo('ENVIADOS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              tabFlujo === 'ENVIADOS'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'text-slate-700 hover:bg-white/60'
            }`}
          >
            <History className="w-3.5 h-3.5 text-sky-500" />
            <span>Mi Historial / Trámites Derivados ({enviadas.length})</span>
          </button>
          <button
            onClick={() => setTabFlujo('TODOS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              tabFlujo === 'TODOS'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'text-slate-700 hover:bg-white/60'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>Archivo General STD ({notificaciones.length})</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-500 font-semibold px-2">
          Rol Activo: <strong className="text-undc-primary">{currentUser.rol}</strong> • {filteredNotifs.length} resultado(s)
        </span>
      </div>

      {/* 2. Barra de Filtros por Etapa / Proceso */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFiltroCategoria('TODOS')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filtroCategoria === 'TODOS'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Todos los Trámites
          </button>

          <button
            onClick={() => setFiltroCategoria('ETAPA1')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filtroCategoria === 'ETAPA1'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Etapa 1: Formato A1 & Asesor
          </button>

          <button
            onClick={() => setFiltroCategoria('ETAPA2_3')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filtroCategoria === 'ETAPA2_3'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Etapa 2 & 3: FUT, Jurado & Dictamen
          </button>

          <button
            onClick={() => setFiltroCategoria('ETAPA5_6')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filtroCategoria === 'ETAPA5_6'
                ? 'bg-undc-primary text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Etapa 5 & 6: Sustentación & Actas
          </button>

          <button
            onClick={() => setFiltroCategoria('FINFO')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
              filtroCategoria === 'FINFO'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            Proceso 2: FINFO & Logística SIAF
          </button>
        </div>

        {/* Buscador */}
        <div className="relative min-w-[240px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por código STD, asunto o área..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-undc-primary"
          />
        </div>
      </div>

      {/* 3. Lista Principal de Derivaciones STD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Izquierda: Listado de Trámites (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          {filteredNotifs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-sm">No se encontraron expedientes con los filtros seleccionados</p>
              <p className="text-xs text-slate-400 mt-1">Pruebe limpiando el buscador o cambiando de categoría.</p>
            </div>
          ) : (
            filteredNotifs.map(notif => {
              const isSelected = selectedNotif?.id === notif.id;

              return (
                <div
                  key={notif.id}
                  onClick={() => handleCardClick(notif)}
                  className={`bg-white rounded-2xl border transition-all cursor-pointer p-4 shadow-sm hover:shadow-md ${
                    isSelected
                      ? 'border-undc-primary ring-2 ring-undc-primary/30 bg-blue-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-xs text-undc-primary bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {notif.codigo_std}
                      </span>
                      {getDocTypeBadge(notif.tipo_documento)}
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {notif.fecha}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {notif.prioridad === 'URGENTE' && (
                        <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 font-black text-[9px] rounded-full uppercase">
                          URGENTE
                        </span>
                      )}
                      <span className={`w-2 h-2 rounded-full ${notif.leido ? 'bg-slate-300' : 'bg-emerald-500 ring-2 ring-emerald-200'}`} />
                    </div>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 leading-snug mb-1">
                    {notif.asunto}
                  </h4>

                  <p className="text-[11.5px] text-slate-600 line-clamp-2 leading-relaxed mb-3">
                    {notif.mensaje}
                  </p>

                  {/* Ruta de derivación */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px]">
                    <div className="flex items-center gap-2 text-slate-700">
                      <span className="bg-slate-100 px-2 py-0.5 rounded font-semibold text-slate-700 max-w-[130px] truncate" title={notif.origen_rol}>
                        {notif.origen_rol}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span className="bg-undc-primary/10 text-undc-primary px-2 py-0.5 rounded font-bold max-w-[130px] truncate" title={notif.destino_rol}>
                        {notif.destino_rol}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isRealPdfUrl(notif.documento_url) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDocViewer(notif);
                          }}
                          className="px-2.5 py-1 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg text-[10px] flex items-center gap-1 shadow-sm transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Ver PDF</span>
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDerivarParaNotif(notif);
                        }}
                        className="px-2.5 py-1 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg text-[10px] flex items-center gap-1 shadow-sm transition-colors"
                      >
                        <Send className="w-3 h-3" />
                        <span>Derivar</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setHojaRutaNotif(notif);
                        }}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[10px] flex items-center gap-1 transition-colors"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>Hoja de Ruta</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Columna Derecha: Detalle de Trámite Seleccionado (1 col) */}
        <div className="space-y-4">
          {selectedNotif ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm sticky top-4">
              <div className="border-b pb-3 mb-4">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Detalle de Trámite</span>
                <h3 className="text-base font-black text-slate-900 mt-0.5 font-mono">
                  {selectedNotif.codigo_std}
                </h3>
                <div className="flex items-center gap-2 mt-1.5">
                  {getDocTypeBadge(selectedNotif.tipo_documento)}
                  <span className="text-[11px] font-semibold text-slate-500">
                    Canal: <strong className="text-slate-700">{selectedNotif.canal}</strong>
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-bold text-slate-400 block text-[10px] uppercase">Asunto Oficial</span>
                  <p className="font-bold text-slate-800 mt-0.5 leading-snug">
                    {selectedNotif.asunto}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Área Remitente</span>
                    <p className="font-bold text-slate-800">{selectedNotif.origen_rol}</p>
                    <p className="text-[10px] text-slate-500">{selectedNotif.origen_nombre}</p>
                  </div>

                  <div className="border-t border-slate-200 pt-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Área Receptora</span>
                    <p className="font-bold text-undc-primary">{selectedNotif.destino_rol}</p>
                  </div>

                  <div className="border-t border-slate-200 pt-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Fecha y Hora de Ingreso</span>
                    <p className="font-mono text-slate-700">{selectedNotif.fecha}</p>
                  </div>
                </div>

                <div>
                  <span className="font-bold text-slate-400 block text-[10px] uppercase">Texto del Proveído / Notificación</span>
                  <p className="text-slate-700 leading-relaxed mt-1 p-3 bg-blue-50/40 rounded-xl border border-blue-100 text-[11.5px]">
                    {selectedNotif.mensaje}
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  {isRealPdfUrl(selectedNotif.documento_url) ? (
                    <>
                      <button
                        onClick={() => handleOpenDocViewer(selectedNotif)}
                        className="w-full py-2 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-xl text-xs shadow flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-undc-accent" />
                        <span>Ver PDF Adjunto</span>
                      </button>
                      <button
                        onClick={() =>
                          void downloadRealPdf(
                            selectedNotif.documento_url,
                            selectedNotif.documento_nombre || `Documento_${selectedNotif.codigo_std}.pdf`
                          )
                        }
                        className="w-full py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-undc-primary" />
                        <span>Descargar PDF Original</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 text-center">
                      Proveído electrónico sin archivo PDF binario adjunto.
                    </div>
                  )}

                  <button
                    onClick={() => handleOpenDerivarParaNotif(selectedNotif)}
                    className="w-full py-2 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-xl text-xs shadow flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Derivar este Trámite (Proveído STD)</span>
                  </button>

                  {onOpenBandejaIngresos && (
                    <button
                      onClick={onOpenBandejaIngresos}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Inbox className="w-3.5 h-3.5" />
                      <span>Atender PDFs y Derivar a UI</span>
                    </button>
                  )}

                  <button
                    onClick={() => setHojaRutaNotif(selectedNotif)}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Hoja de Ruta STD</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-slate-400 text-xs">
              Seleccione un trámite para ver su historial detallado.
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: REGISTRAR PROVEÍDO / DERIVACIÓN STD */}
      {showDerivarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-300">
            <div className="bg-undc-primary p-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-undc-accent" />
                <h3 className="text-sm font-bold">Registrar Nuevo Proveído STD / Pase de Expediente</h3>
              </div>
              <button
                onClick={() => setShowDerivarModal(false)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCrearProveido} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Número de Expediente STD:</label>
                <input
                  type="text"
                  value={nuevoCodigoStd}
                  onChange={e => setNuevoCodigoStd(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold"
                  placeholder="ej. STD-2026-00412"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Documento:</label>
                  <select
                    value={nuevoTipoDoc}
                    onChange={e => setNuevoTipoDoc(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg font-bold"
                  >
                    <option value="OFICIO">OFICIO</option>
                    <option value="SOLICITUD">SOLICITUD</option>
                    <option value="INFORME_TECNICO">INFORME TÉCNICO</option>
                    <option value="RESOLUCION">RESOLUCIÓN</option>
                    <option value="DICTAMEN">DICTAMEN</option>
                    <option value="CONSTANCIA">CONSTANCIA</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Canal de Notificación:</label>
                  <select
                    value={nuevoCanal}
                    onChange={e => setNuevoCanal(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg font-bold"
                  >
                    <option value="Ambos">Ambos (STD + Email)</option>
                    <option value="STD">Solo STD Físico/Digital</option>
                    <option value="Correo Electrónico">Solo Correo Electrónico</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Área Receptora de Destino:</label>
                <select
                  value={nuevoDestino}
                  onChange={e => setNuevoDestino(e.target.value as any)}
                  className="w-full p-2 border border-slate-300 rounded-lg font-bold text-undc-primary"
                >
                  <option value="Decanato">Decanato de Facultad</option>
                  <option value="Unidad de Investigación">Unidad de Investigación</option>
                  <option value="Comité de Ética / Investigación">Comité de Ética / Investigación</option>
                  <option value="Jurado Evaluador">Jurado Evaluador</option>
                  <option value="Biblioteca Central">Biblioteca Central</option>
                  <option value="OPP">Oficina de Planificación y Presupuesto (OPP)</option>
                  <option value="DGA">Dirección General de Administración (DGA)</option>
                  <option value="Oficina de Abastecimiento">Oficina de Abastecimiento</option>
                  <option value="Contabilidad / Tesorería">Contabilidad / Tesorería</option>
                  <option value="Tesista">Tesista / Graduando</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Asunto Oficial:</label>
                <input
                  type="text"
                  value={nuevoAsunto}
                  onChange={e => setNuevoAsunto(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg font-bold"
                  placeholder="ej. Derivación de expediente para revisión de jurado..."
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Instrucción / Proveído:</label>
                <textarea
                  value={nuevoMensaje}
                  onChange={e => setNuevoMensaje(e.target.value)}
                  rows={3}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                  placeholder="Detalle la disposición administrativa o técnica..."
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowDerivarModal(false)}
                  className="px-3.5 py-1.5 border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg shadow flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-undc-accent" />
                  <span>Despachar Pase STD</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: HOJA DE RUTA INSTITUCIONAL (PRINT / PREVIEW) */}
      {hojaRutaNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border-2 border-undc-accent">
            <div className="bg-undc-primary p-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-undc-accent" />
                <h3 className="text-sm font-bold">Hoja de Ruta Institucional — STD UNDC</h3>
              </div>
              <button
                onClick={() => setHojaRutaNotif(null)}
                className="text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-slate-800 text-xs">
              <div className="border-b pb-3 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">UNIVERSIDAD NACIONAL DE CAÑETE</span>
                <h4 className="text-base font-black text-undc-primary font-mono mt-0.5">
                  EXPEDIENTE: {hojaRutaNotif.codigo_std}
                </h4>
                <div className="mt-2 flex items-center justify-center gap-2 font-mono text-[10px] text-slate-500 bg-slate-100 py-1 px-3 rounded-full mx-auto w-max">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Código de Verificación QR: UNDC-STD-2026-SEC-{hojaRutaNotif.id}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between border-b pb-1">
                  <span className="font-bold text-slate-500">Documento:</span>
                  <span className="font-bold text-slate-900">{hojaRutaNotif.tipo_documento}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-bold text-slate-500">Asunto:</span>
                  <span className="font-bold text-slate-900 text-right max-w-xs">{hojaRutaNotif.asunto}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-bold text-slate-500">Remitente:</span>
                  <span className="font-semibold text-slate-800">{hojaRutaNotif.origen_rol}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-bold text-slate-500">Destinatario:</span>
                  <span className="font-semibold text-undc-primary">{hojaRutaNotif.destino_rol}</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="font-bold text-slate-500">Fecha de Ingreso:</span>
                  <span className="font-mono text-slate-700">{hojaRutaNotif.fecha}</span>
                </div>
              </div>

              {/* Simulación Código de Barras */}
              <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center">
                <div className="font-mono text-2xl tracking-[6px] font-black text-slate-900 py-1">
                  ||| | ||||| || |||||| | |||
                </div>
                <span className="text-[10px] font-mono text-slate-500">{hojaRutaNotif.codigo_std} • UNDC</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => alert('Imprimiendo Hoja de Ruta Oficial con Código de Barras...')}
                  className="px-4 py-2 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-xl text-xs shadow flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Hoja de Ruta</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: VISOR OFICIAL DE DOCUMENTOS INSTITUCIONALES */}
      {viewerOpen && viewerData && (
        <DocumentViewerModal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          tipo={viewerTipo}
          data={viewerData}
          pdfUrl={viewerPdfUrl}
          pdfNombre={viewerPdfNombre}
        />
      )}
    </div>
  );
};

