import React, { useState, useEffect, useMemo } from 'react';
import {
  Mail,
  X,
  Inbox,
  Send,
  Paperclip,
  Eye,
  CheckCircle2,
  ShieldCheck,
  Search,
  KeyRound,
  FileSignature,
  Award,
  Calendar,
  BookOpen,
  DollarSign,
  Download,
  CheckCheck,
  Building
} from 'lucide-react';
import { Usuario, TramiteSTDNotificacion } from '../../types';
import { dbService } from '../../services/db';
import { DocumentViewerModal, TipoDocumentoOficial } from '../common/DocumentViewerModal';
import { isRealPdfUrl, downloadRealPdf, getPdfDisplayName } from '../../utils/pdfViewer';

interface BuzonCorreoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: Usuario;
}

type CategoriaCorreo =
  | 'TODOS'
  | 'USUARIOS'
  | 'ASESOR'
  | 'JURADO'
  | 'SUSTENTACION'
  | 'REPOSITORIO'
  | 'FINFO'
  | 'STD';

type CarpetaCorreo = 'RECIBIDOS' | 'ENVIADOS';

function inferCategoriaCorreo(n: TramiteSTDNotificacion): Exclude<CategoriaCorreo, 'TODOS'> {
  const haystack = `${n.codigo_std || ''} ${n.asunto || ''} ${n.mensaje || ''}`.toLowerCase();
  if (haystack.includes('finfo') || haystack.includes('siaf') || haystack.includes('logística') || haystack.includes('logistica')) {
    return 'FINFO';
  }
  if (haystack.includes('credenciales') || haystack.includes('creación de usuario') || haystack.includes('creacion de usuario') || haystack.includes('solicitud de usuario')) {
    return 'USUARIOS';
  }
  if (haystack.includes('repositorio') || haystack.includes('alicia') || haystack.includes('renati')) {
    return 'REPOSITORIO';
  }
  if (haystack.includes('sustentación') || haystack.includes('sustentacion') || haystack.includes('defensa') || haystack.includes('acta de sustentación')) {
    return 'SUSTENTACION';
  }
  if (haystack.includes('jurado') || haystack.includes('terna') || haystack.includes('dictamen')) {
    return 'JURADO';
  }
  if (haystack.includes('asesor') || haystack.includes('formato a1') || haystack.includes('formato f1')) {
    return 'ASESOR';
  }
  return 'STD';
}

function inferRemitenteEmail(rol: string): string {
  const r = String(rol || '').toLowerCase();
  if (r.includes('unidad')) return 'unidad.investigacion@undc.edu.pe';
  if (r.includes('decanato')) return 'decanato@undc.edu.pe';
  if (r.includes('mesa de partes')) return 'mesadepartes.std@undc.edu.pe';
  if (r.includes('comité') || r.includes('comite')) return 'comite.investigacion@undc.edu.pe';
  if (r.includes('biblioteca')) return 'repositorio.biblioteca@undc.edu.pe';
  if (r.includes('opp')) return 'opp.presupuesto@undc.edu.pe';
  if (r.includes('dga')) return 'dga@undc.edu.pe';
  if (r.includes('abastecimiento')) return 'abastecimiento@undc.edu.pe';
  if (r.includes('tesorería') || r.includes('tesoreria') || r.includes('contabilidad')) return 'tesoreria.siaf@undc.edu.pe';
  return 'notificaciones.gedipi@undc.edu.pe';
}

function mapTipoDocViewer(n: TramiteSTDNotificacion): TipoDocumentoOficial {
  if (n.tipo_documento === 'RESOLUCION') {
    const a = n.asunto.toLowerCase();
    if (a.includes('finfo')) return 'RESOLUCION_FINFO';
    if (a.includes('sustentación') || a.includes('sustentacion')) return 'RESOLUCION_SUSTENTACION';
    if (a.includes('jurado')) return 'RESOLUCION_JURADOS';
    return 'RESOLUCION_ASESOR';
  }
  if (n.tipo_documento === 'FUT') return 'FUT';
  if (n.tipo_documento === 'CONSTANCIA') return 'CONSTANCIA_REPOSITORIO';
  return 'INFORME_TECNICO';
}

export const BuzonCorreoModal: React.FC<BuzonCorreoModalProps> = ({
  isOpen,
  onClose,
  currentUser
}) => {
  const [, setTick] = useState(0);
  const [carpeta, setCarpeta] = useState<CarpetaCorreo>('RECIBIDOS');
  const [filtroCat, setFiltroCat] = useState<CategoriaCorreo>('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Visor estricto de PDF binario adjunto
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerPdfUrl, setViewerPdfUrl] = useState<string | null>(null);
  const [viewerPdfNombre, setViewerPdfNombre] = useState<string | undefined>(undefined);
  const [viewerTipo, setViewerTipo] = useState<TipoDocumentoOficial>('INFORME_TECNICO');

  useEffect(() => {
    const unsub = dbService.subscribe(() => setTick(t => t + 1));
    return () => unsub();
  }, []);

  const recibidos = dbService.getNotificacionesRecibidas(currentUser.rol, currentUser.id);
  const enviados = dbService.getNotificacionesEnviadas(currentUser.rol, currentUser.id);
  const baseCorreos = carpeta === 'RECIBIDOS' ? recibidos : enviados;

  const correosFiltrados = useMemo(() => {
    return baseCorreos.filter(c => {
      const cat = inferCategoriaCorreo(c);
      const matchCat = filtroCat === 'TODOS' || cat === filtroCat;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.asunto.toLowerCase().includes(q) ||
        c.origen_nombre.toLowerCase().includes(q) ||
        c.origen_rol.toLowerCase().includes(q) ||
        c.destino_rol.toLowerCase().includes(q) ||
        c.codigo_std.toLowerCase().includes(q) ||
        c.mensaje.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [baseCorreos, filtroCat, searchTerm]);

  const selectedEmail = useMemo(() => {
    if (correosFiltrados.length === 0) return null;
    return correosFiltrados.find(c => c.id === selectedId) || correosFiltrados[0];
  }, [correosFiltrados, selectedId]);

  if (!isOpen) return null;

  const unreadCount = recibidos.filter(c => !(c.leidoPorDestino ?? c.leido)).length;

  const handleSelectEmail = (correo: TramiteSTDNotificacion) => {
    setSelectedId(correo.id);
    if (carpeta === 'RECIBIDOS' && !(correo.leidoPorDestino ?? correo.leido)) {
      dbService.marcarNotificacionLeida(correo.id);
    }
  };

  const handleMarcarTodosLeidos = () => {
    dbService.marcarTodasLeidas(currentUser.rol, currentUser.id);
  };

  const handleOpenRealPdf = (correo: TramiteSTDNotificacion) => {
    if (!isRealPdfUrl(correo.documento_url)) return;
    setViewerTipo(mapTipoDocViewer(correo));
    setViewerPdfUrl(correo.documento_url!);
    setViewerPdfNombre(
      correo.documento_nombre || getPdfDisplayName(correo.documento_url, `${correo.codigo_std}.pdf`)
    );
    setViewerOpen(true);
  };

  const handleDownloadAttachment = async (correo: TramiteSTDNotificacion) => {
    if (!isRealPdfUrl(correo.documento_url)) return;
    setDownloadingPdf(true);
    try {
      await downloadRealPdf(
        correo.documento_url,
        correo.documento_nombre || `${correo.codigo_std}.pdf`
      );
    } catch (err: any) {
      alert(err?.message || 'No se pudo descargar el PDF adjunto.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getCategoryIcon = (cat: Exclude<CategoriaCorreo, 'TODOS'>) => {
    switch (cat) {
      case 'USUARIOS':
        return <KeyRound className="w-4 h-4 text-amber-600" />;
      case 'ASESOR':
        return <FileSignature className="w-4 h-4 text-blue-600" />;
      case 'JURADO':
        return <Award className="w-4 h-4 text-purple-600" />;
      case 'SUSTENTACION':
        return <Calendar className="w-4 h-4 text-emerald-600" />;
      case 'REPOSITORIO':
        return <BookOpen className="w-4 h-4 text-cyan-600" />;
      case 'FINFO':
        return <DollarSign className="w-4 h-4 text-rose-600" />;
      default:
        return <Building className="w-4 h-4 text-slate-600" />;
    }
  };

  const selectedHasRealPdf = Boolean(selectedEmail && isRealPdfUrl(selectedEmail.documento_url));

  return (
    <>
      <div className="fixed inset-0 z-[10000] flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 font-sans">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden border border-slate-300">
          {/* Top Webmail Header */}
          <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between border-b-2 border-undc-accent">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-undc-primary flex items-center justify-center border border-undc-accent text-undc-accent shadow">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Buzón Institucional Sincronizado
                  </span>
                  <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                    {currentUser.email}
                  </span>
                </div>
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  Buzón Oficial de Correo & Notificaciones INGENIA UNDC — {currentUser.nombre}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarcarTodosLeidos}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-300 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Marcar todos como leídos ({unreadCount})</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Cerrar Buzón"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Main Layout: 3 Columns */}
          <div className="flex-1 flex overflow-hidden">
            {/* Column 1: Folders & Categories */}
            <div className="w-56 bg-slate-50 border-r border-slate-200 p-3 hidden md:flex flex-col justify-between">
              <div className="space-y-1">
                <p className="px-2.5 py-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Bandejas Personales
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setCarpeta('RECIBIDOS');
                    setSelectedId(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    carpeta === 'RECIBIDOS'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Inbox className="w-4 h-4" />
                    Recibidos ({recibidos.length})
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-undc-accent text-slate-950 font-black">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCarpeta('ENVIADOS');
                    setSelectedId(null);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    carpeta === 'ENVIADOS'
                      ? 'bg-undc-primary text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    Enviados ({enviados.length})
                  </span>
                </button>

                <p className="px-2.5 pt-4 pb-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Filtrar por Proceso
                </p>

                {(
                  [
                    { id: 'TODOS', label: 'Todas las categorías' },
                    { id: 'USUARIOS', label: '0. Accesos INGENIA UNDC' },
                    { id: 'ASESOR', label: '1. Asesoría y F1/A1' },
                    { id: 'JURADO', label: '2-3. Jurados y Dictamen' },
                    { id: 'SUSTENTACION', label: '5-6. Sustentación' },
                    { id: 'REPOSITORIO', label: '7. Repositorio ALICIA' },
                    { id: 'FINFO', label: 'FINFO & SIAF' },
                    { id: 'STD', label: 'Pases STD Generales' }
                  ] as { id: CategoriaCorreo; label: string }[]
                ).map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFiltroCat(item.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      filtroCat === item.id
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Aislamiento Individual</span>
                </div>
                <p className="text-[10px] text-emerald-700 leading-relaxed">
                  Solo visualiza notificaciones dirigidas o emitidas por <strong>{currentUser.nombre}</strong> ({currentUser.rol}).
                </p>
              </div>
            </div>

            {/* Column 2: Email List */}
            <div className="w-full sm:w-80 lg:w-96 border-r border-slate-200 flex flex-col bg-white">
              {/* Mobile Folder Switch + Search */}
              <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2">
                <div className="flex md:hidden gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCarpeta('RECIBIDOS')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                      carpeta === 'RECIBIDOS' ? 'bg-undc-primary text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    Recibidos ({recibidos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCarpeta('ENVIADOS')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                      carpeta === 'ENVIADOS' ? 'bg-undc-primary text-white' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    Enviados ({enviados.length})
                  </button>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Buscar asunto, código STD o remitente..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-undc-primary"
                  />
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {correosFiltrados.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No existen notificaciones en {carpeta === 'RECIBIDOS' ? 'Recibidos' : 'Enviados'} para este filtro.
                  </div>
                ) : (
                  correosFiltrados.map(correo => {
                    const isSelected = selectedEmail?.id === correo.id;
                    const isRead = carpeta === 'ENVIADOS' ? true : Boolean(correo.leidoPorDestino ?? correo.leido);
                    const cat = inferCategoriaCorreo(correo);
                    const hasRealPdf = isRealPdfUrl(correo.documento_url);

                    return (
                      <div
                        key={correo.id}
                        onClick={() => handleSelectEmail(correo)}
                        className={`p-3.5 cursor-pointer transition-all border-l-4 ${
                          isSelected
                            ? 'bg-blue-50/80 border-l-undc-primary'
                            : !isRead
                            ? 'bg-amber-50/40 border-l-undc-accent hover:bg-amber-50/70'
                            : 'border-l-transparent hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {getCategoryIcon(cat)}
                            <span
                              className={`text-xs truncate ${
                                !isRead ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-700'
                              }`}
                            >
                              {carpeta === 'RECIBIDOS' ? correo.origen_nombre : `Para: ${correo.destino_rol}`}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {String(correo.fecha || '').slice(0, 10)}
                          </span>
                        </div>

                        <p
                          className={`text-xs line-clamp-1 mb-1 ${
                            !isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-800'
                          }`}
                        >
                          {correo.asunto}
                        </p>

                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-snug">
                          {correo.mensaje}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-undc-primary bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                            {correo.codigo_std}
                          </span>
                          {hasRealPdf && (
                            <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              <Paperclip className="w-3 h-3 text-undc-primary shrink-0" />
                              <span className="truncate max-w-[120px]">
                                {correo.documento_nombre || 'PDF Adjunto'}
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

            {/* Column 3: Email Reading Pane */}
            <div className="hidden sm:flex flex-1 flex-col bg-slate-50 overflow-y-auto">
              {selectedEmail ? (
                <div className="p-6 max-w-3xl mx-auto w-full space-y-5">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    {/* Institutional Header Banner */}
                    <div className="bg-gradient-to-r from-undc-primary to-undc-secondary px-6 py-4 text-white flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-undc-accent">
                          Universidad Nacional de Cañete — Plataforma INGENIA UNDC
                        </p>
                        <h3 className="text-sm font-bold mt-0.5">
                          Notificación Electrónica Oficial • {selectedEmail.codigo_std}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-mono font-bold">
                        {selectedEmail.tipo_documento}
                      </span>
                    </div>

                    {/* Subject & Sender Metadata */}
                    <div className="p-6 border-b border-slate-100 space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                          Canal: {selectedEmail.canal}
                        </span>
                        {selectedEmail.prioridad === 'URGENTE' && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-rose-100 text-rose-800">
                            Prioridad Urgente
                          </span>
                        )}
                      </div>

                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                        {selectedEmail.asunto}
                      </h2>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                        <div className="space-y-0.5">
                          <p className="text-slate-800 font-bold">
                            De: {selectedEmail.origen_nombre}{' '}
                            <span className="text-slate-500 font-mono font-normal">
                              &lt;{inferRemitenteEmail(selectedEmail.origen_rol)}&gt;
                            </span>
                          </p>
                          <p className="text-slate-600">
                            Para:{' '}
                            <strong className="text-slate-800">
                              {carpeta === 'RECIBIDOS'
                                ? `${currentUser.nombre} (${currentUser.rol})`
                                : selectedEmail.destino_rol}
                            </strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> Trazabilidad STD Verificada
                          </span>
                          <p className="text-[11px] text-slate-400 font-mono mt-1">
                            {selectedEmail.fecha}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-6 space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                      <p className="whitespace-pre-line text-slate-800 leading-relaxed">
                        {selectedEmail.mensaje}
                      </p>

                      {/* PDF Attachment Block: ONLY when a real binary PDF URL is attached */}
                      {selectedHasRealPdf ? (
                        <div className="mt-4 p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-black text-xs shadow shrink-0">
                              PDF
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {selectedEmail.documento_nombre ||
                                  getPdfDisplayName(
                                    selectedEmail.documento_url,
                                    `Documento_${selectedEmail.codigo_std}.pdf`
                                  )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Archivo PDF binario oficial disponible para lectura y descarga
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenRealPdf(selectedEmail)}
                              className="px-3.5 py-2 bg-undc-primary hover:bg-undc-secondary text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 transition-all"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Ver PDF</span>
                            </button>
                            <button
                              type="button"
                              disabled={downloadingPdf}
                              onClick={() => void handleDownloadAttachment(selectedEmail)}
                              className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5 text-undc-primary" />
                              <span>{downloadingPdf ? 'Descargando...' : 'Descargar'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>
                            Comunicación electrónica institucional sin archivo PDF binario adjunto.
                          </span>
                        </div>
                      )}

                      {/* Institutional Signature Footer */}
                      <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                        <p className="font-bold text-slate-700">
                          Plataforma de Gestión de Investigación y Titulación INGENIA UNDC — UNDC
                        </p>
                        <p>
                          Fundo Don Luis s/n, San Luis — Cañete, Lima, Perú • Código STD:{' '}
                          <span className="font-mono font-semibold">{selectedEmail.codigo_std}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
                  Seleccione una notificación para leer su contenido.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Visor de PDF binario real adjunto */}
      {viewerOpen && viewerPdfUrl && (
        <DocumentViewerModal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          tipo={viewerTipo}
          data={{}}
          pdfUrl={viewerPdfUrl}
          pdfNombre={viewerPdfNombre}
        />
      )}
    </>
  );
};
