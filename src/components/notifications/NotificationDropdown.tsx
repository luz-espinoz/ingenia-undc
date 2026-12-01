import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Mail,
  Building,
  CheckCircle2,
  Bot,
  Send,
  ArrowRight,
  Clock,
  X,
  Inbox,
  History,
  Check,
  FileText
} from 'lucide-react';
import { TramiteSTDNotificacion, RolUsuario, TipoDocumentoOficial } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { isRealPdfUrl } from '../../utils/pdfViewer';

interface NotificationDropdownProps {
  onOpenSTDBandeja?: () => void;
  onSelectExpediente?: (expedienteId: string) => void;
  currentUserRole: RolUsuario;
  currentUserId?: string;
  onSelectStepId?: (stepId: string | null) => void;
}

type MainTab = 'RECIBIDOS' | 'ENVIADOS';
type SubFilter = 'TODAS' | 'BOT' | 'STD' | 'EMAIL';

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  onSelectExpediente,
  currentUserRole,
  currentUserId,
  onSelectStepId
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>('RECIBIDOS');
  const [subFilter, setSubFilter] = useState<SubFilter>('TODAS');
  const [, setTick] = useState(0);
  const [pdfModal, setPdfModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
    pdfUrl: string | null;
    pdfNombre?: string;
  }>({ isOpen: false, tipo: 'RESOLUCION_ASESOR', data: null, pdfUrl: null });

  useEffect(() => {
    const update = () => setTick(t => t + 1);
    const unsubscribe = dbService.subscribe(update);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isOpen) {
      void dbService.syncFromPostgres();
    }
  }, [isOpen]);

  // Separate received vs sent based strictly on current user's role and identity
  const notificacionesRecibidas = dbService.getNotificacionesRecibidas(currentUserRole, currentUserId);
  const notificacionesEnviadas = dbService.getNotificacionesEnviadas(currentUserRole, currentUserId);
  const alertasPendientesRol = dbService.getAlertasPendientesParaRol(currentUserRole, currentUserId);

  // Dynamic real count of unread incoming notifications + live pending trámites for THIS role only
  const unreadIncomingCount =
    notificacionesRecibidas.filter(n => !(n.leidoPorDestino ?? n.leido)).length +
    alertasPendientesRol.length;

  const currentList = mainTab === 'RECIBIDOS' ? notificacionesRecibidas : notificacionesEnviadas;

  const filteredList = currentList.filter(n => {
    if (subFilter === 'BOT') {
      const text = `${n.asunto} ${n.mensaje} ${n.origen_rol} ${n.origen_nombre}`.toLowerCase();
      return (
        text.includes('bot') ||
        text.includes('duplicidad') ||
        text.includes('similitud') ||
        text.includes('ingenia') ||
        text.includes('gedipi')
      );
    }
    if (subFilter === 'STD') {
      return n.canal === 'STD' || n.canal === 'Ambos';
    }
    if (subFilter === 'EMAIL') {
      return n.canal === 'Correo Electrónico' || n.canal === 'Ambos';
    }
    return true;
  });

  const handleAtender = (notif: TramiteSTDNotificacion) => {
    dbService.marcarNotificacionLeida(notif.id);
    if (notif.expediente_id && onSelectExpediente) {
      onSelectExpediente(notif.expediente_id);
    }
    if (onSelectStepId) {
      if (currentUserRole === 'Tesista' && notif.tipo_documento === 'RESOLUCION') {
        onSelectStepId('est-presentar-proyecto');
      } else if (
        (currentUserRole === 'Asesor / Coasesor' || currentUserRole === 'Jurado Evaluador') &&
        notif.tipo_documento === 'RESOLUCION'
      ) {
        onSelectStepId('doc-mis-asesorados');
      } else if (notif.moduloDestinoId) {
        onSelectStepId(notif.moduloDestinoId);
      }
    }
    setIsOpen(false);
  };

  const handleOpenNotifPdf = (notif: TramiteSTDNotificacion) => {
    dbService.marcarNotificacionLeida(notif.id);
    const exp = notif.expediente_id ? dbService.getExpedienteById(notif.expediente_id) : undefined;
    const asuntoLower = String(notif.asunto || '').toLowerCase();
    const tipoDoc: TipoDocumentoOficial =
      notif.tipo_documento === 'RESOLUCION'
        ? asuntoLower.includes('jurado')
          ? 'RESOLUCION_JURADOS'
          : asuntoLower.includes('sustent')
          ? 'RESOLUCION_SUSTENTACION'
          : asuntoLower.includes('aprobación') || asuntoLower.includes('aprobacion')
          ? 'RESOLUCION_APROBACION_PROYECTO'
          : 'RESOLUCION_ASESOR'
        : notif.tipo_documento === 'FUT'
        ? 'FUT'
        : 'INFORME_TECNICO';

    setPdfModal({
      isOpen: true,
      tipo: tipoDoc,
      data: exp || { id: notif.expediente_id, codigo_std: notif.codigo_std },
      pdfUrl: notif.documento_url || null,
      pdfNombre: notif.documento_nombre || `${notif.codigo_std}.pdf`
    });
    setIsOpen(false);
  };

  const handleMarkAllRead = (e: React.MouseEvent) => {
    e.stopPropagation();
    dbService.marcarTodasLeidas(currentUserRole, currentUserId);
  };

  const getDocTypeBadge = (tipo: string) => {
    switch (tipo) {
      case 'RESOLUCION':
        return <span className="bg-purple-100 text-purple-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">R.D.</span>;
      case 'DICTAMEN':
        return <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">Dictamen</span>;
      case 'INFORME_TECNICO':
        return <span className="bg-blue-100 text-blue-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">Inf. Técnico</span>;
      case 'OFICIO':
        return <span className="bg-indigo-100 text-indigo-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">Oficio STD</span>;
      case 'CONSTANCIA':
        return <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">Constancia</span>;
      case 'FUT':
        return <span className="bg-rose-100 text-rose-800 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">FUT</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">{tipo || 'DOC'}</span>;
    }
  };

  return (
    <div className="relative flex-shrink-0">
      {/* Botón Circular con Tooltip y Badge Numérico Visible */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all hover:scale-105 border border-white/15 relative flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-undc-accent"
        title={`Notificaciones (${unreadIncomingCount} pendientes)`}
        aria-label="Centro de Notificaciones"
      >
        <Bell className="w-4 h-4 text-undc-accent" />
        <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px]">
          {unreadIncomingCount > 0 && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
          )}
          <span
            className={`relative inline-flex rounded-full h-4 min-w-[16px] px-1 text-[9px] font-black items-center justify-center leading-none shadow ${
              unreadIncomingCount > 0
                ? 'bg-rose-600 text-white'
                : 'bg-amber-400 text-slate-950'
            }`}
          >
            {unreadIncomingCount > 9 ? '9+' : unreadIncomingCount}
          </span>
        </span>
      </button>

      {/* Panel Flotante Alineado hacia Adentro (right-0) */}
      {isOpen && (
        <>
          {/* Backdrop Transparente para cerrar al hacer clic afuera */}
          <div
            className="fixed inset-0 z-[9998] bg-black/20 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel de Notificaciones */}
          <div className="absolute right-0 top-full mt-2 z-[9999] w-[380px] sm:w-[420px] max-w-[calc(100vw-2rem)] max-h-[80vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 font-sans">
            {/* Header del Panel */}
            <div className="bg-[#0b3d91] text-white p-3.5 border-b-2 border-undc-accent">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-undc-accent flex-shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black leading-tight flex items-center gap-1.5">
                      <span>Notificaciones INGENIA UNDC</span>
                      {unreadIncomingCount > 0 && (
                        <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                          {unreadIncomingCount} pendientes
                        </span>
                      )}
                    </h4>
                    <p className="text-[10px] text-undc-accent font-medium">
                      Rol Activo: <strong className="text-white">{currentUserRole}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {mainTab === 'RECIBIDOS' && unreadIncomingCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-undc-accent hover:text-white flex items-center gap-1 font-semibold transition-colors bg-white/10 hover:bg-white/20 px-2 py-1 rounded-md"
                      title="Marcar todas como leídas"
                    >
                      <CheckCheck className="w-3 h-3" />
                      <span>Leídas</span>
                    </button>
                  )}
                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-7 h-7 rounded-lg text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                    title="Cerrar panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Selector de Pestañas Principales: Recibidos vs Enviados */}
              <div className="grid grid-cols-2 gap-1.5 mt-3 bg-white/10 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMainTab('RECIBIDOS')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    mainTab === 'RECIBIDOS'
                      ? 'bg-white text-undc-primary shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Inbox className="w-3.5 h-3.5 text-undc-accent" />
                  <span>Bandeja de Entrada ({notificacionesRecibidas.length})</span>
                  {unreadIncomingCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMainTab('ENVIADOS')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    mainTab === 'ENVIADOS'
                      ? 'bg-white text-undc-primary shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-sky-400" />
                  <span>Mi Historial ({notificacionesEnviadas.length})</span>
                </button>
              </div>
            </div>

            {/* Alertas en vivo de trámites pendientes exclusivos de este rol */}
            {mainTab === 'RECIBIDOS' && alertasPendientesRol.length > 0 && (
              <div className="bg-amber-50/90 border-b border-amber-200 px-3 py-2 space-y-1.5 max-h-44 overflow-y-auto">
                <div className="text-[10px] font-black uppercase tracking-wide text-amber-800 flex items-center justify-between">
                  <span>Trámites pendientes de {currentUserRole}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-950">
                    {alertasPendientesRol.length}
                  </span>
                </div>
                {alertasPendientesRol.map(alerta => (
                  <button
                    key={alerta.id}
                    type="button"
                    onClick={() => {
                      if (alerta.expediente_id && onSelectExpediente) {
                        onSelectExpediente(alerta.expediente_id);
                      }
                      setIsOpen(false);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-white hover:bg-amber-100/60 border border-amber-200/80 transition-colors flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-undc-primary text-white text-[9px] font-black">
                          {alerta.etapaLabel}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-undc-primary truncate">
                          {alerta.codigo}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-slate-900 line-clamp-1 mt-0.5">
                        {alerta.titulo}
                      </p>
                      <p className="text-[10px] text-slate-600 line-clamp-2">
                        {alerta.detalle}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-1" />
                  </button>
                ))}
              </div>
            )}

            {/* Subfiltros Rápidos */}
            <div className="bg-slate-50 px-3 py-1.5 border-b border-slate-200 flex gap-1 text-[11px] overflow-x-auto">
              <button
                onClick={() => setSubFilter('TODAS')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap ${
                  subFilter === 'TODAS'
                    ? 'bg-undc-primary text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                Todas ({currentList.length})
              </button>
              <button
                onClick={() => setSubFilter('BOT')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                  subFilter === 'BOT'
                    ? 'bg-undc-primary text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Bot className="w-3 h-3 text-emerald-600" />
                <span>BOT / INGENIA UNDC</span>
              </button>
              <button
                onClick={() => setSubFilter('STD')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                  subFilter === 'STD'
                    ? 'bg-undc-primary text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Building className="w-3 h-3 text-indigo-500" />
                <span>Trámite STD</span>
              </button>
              <button
                onClick={() => setSubFilter('EMAIL')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap flex items-center gap-1 ${
                  subFilter === 'EMAIL'
                    ? 'bg-undc-primary text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Mail className="w-3 h-3 text-sky-500" />
                <span>Correo UNDC</span>
              </button>
            </div>

            {/* Lista Interactiva de Notificaciones */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[380px]">
              {filteredList.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-semibold">
                    {mainTab === 'RECIBIDOS'
                      ? 'No hay notificaciones recibidas pendientes'
                      : 'No tienes trámites enviados registrados'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {mainTab === 'RECIBIDOS' ? 'Bandeja al día para este rol' : 'Tu historial está limpio'}
                  </p>
                </div>
              ) : (
                filteredList.map(notif => {
                  const isUnread = !(notif.leidoPorDestino ?? notif.leido);
                  return (
                    <div
                      key={notif.id}
                      className={`p-3 transition-colors relative flex gap-2.5 ${
                        mainTab === 'RECIBIDOS' && isUnread
                          ? 'bg-amber-50/60 hover:bg-amber-100/60'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      {/* Barra indicadora no leída en Recibidos */}
                      {mainTab === 'RECIBIDOS' && isUnread && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-undc-accent rounded-r" />
                      )}

                      {/* Ícono de Canal / Tipo */}
                      <div className="flex-shrink-0 mt-0.5">
                        {mainTab === 'ENVIADOS' ? (
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                            <Send className="w-3.5 h-3.5" />
                          </div>
                        ) : notif.asunto.toLowerCase().includes('bot') || notif.origen_rol.toLowerCase().includes('bot') ? (
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                            <Bot className="w-3.5 h-3.5" />
                          </div>
                        ) : notif.canal === 'STD' ? (
                          <div className="w-7 h-7 rounded-lg bg-undc-primary/10 text-undc-primary flex items-center justify-center shadow-xs">
                            <Building className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shadow-xs">
                            <Mail className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Contenido de la Notificación */}
                      <div className="flex-1 min-w-0">
                        {/* Meta superior */}
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getDocTypeBadge(notif.tipo_documento)}
                            <span className="font-mono text-[9px] text-slate-600 font-bold bg-slate-100 px-1 py-0.2 rounded border border-slate-200">
                              {notif.codigo_std}
                            </span>
                          </div>
                          <span className="text-[9px] text-slate-400 whitespace-nowrap flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {String(notif.fecha || (notif as any).fecha_envio || (notif as any).created_at || '').substring(5, 16)}
                          </span>
                        </div>

                        {/* Asunto */}
                        <h5 className="text-xs font-bold text-slate-900 leading-snug line-clamp-1">
                          {notif.asunto}
                        </h5>

                        {/* Mensaje */}
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                          {notif.mensaje}
                        </p>

                        {/* Footer de Tarjeta según Pestaña */}
                        {mainTab === 'RECIBIDOS' ? (
                          <div className="mt-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 flex-wrap">
                            <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                              De: <strong className="text-slate-800">{notif.origen_rol}</strong>
                            </span>

                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {isRealPdfUrl(notif.documento_url) && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenNotifPdf(notif)}
                                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg shadow-sm flex items-center gap-1 transition-all"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>Ver PDF</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAtender(notif)}
                                className="px-2.5 py-1 bg-undc-primary hover:bg-undc-primaryDark text-white text-[10px] font-bold rounded-lg shadow-sm flex items-center gap-1 transition-all hover:scale-[1.02]"
                              >
                                <span>Ir al Módulo</span>
                                <ArrowRight className="w-3 h-3 text-undc-accent" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10px]">
                            <span className="text-slate-600">
                              Enviado a: <strong className="text-slate-800">{notif.destino_rol}</strong>
                            </span>

                            <span className="flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Estado: Entregado</span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

      {pdfModal.isOpen && (
        <DocumentViewerModal
          isOpen={pdfModal.isOpen}
          onClose={() => setPdfModal(prev => ({ ...prev, isOpen: false }))}
          tipo={pdfModal.tipo}
          data={pdfModal.data}
          pdfUrl={pdfModal.pdfUrl}
          pdfNombre={pdfModal.pdfNombre}
        />
      )}
    </div>
  );
};
