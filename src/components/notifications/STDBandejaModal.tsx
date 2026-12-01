import React, { useState, useEffect } from 'react';
import {
  X,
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
  Inbox,
  History,
  Globe,
  Check,
  Eye
} from 'lucide-react';
import { TramiteSTDNotificacion, RolUsuario } from '../../types';
import { dbService } from '../../services/db';
import { isRealPdfUrl, downloadRealPdf, openRealPdfInNewTab, getPdfDisplayName } from '../../utils/pdfViewer';

interface STDBandejaModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserRole: RolUsuario;
  currentUserId?: string;
}

type MainTab = 'RECIBIDOS' | 'ENVIADOS' | 'TODOS';

export const STDBandejaModal: React.FC<STDBandejaModalProps> = ({
  isOpen,
  onClose,
  currentUserRole,
  currentUserId
}) => {
  const [mainTab, setMainTab] = useState<MainTab>('RECIBIDOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState<string>('TODOS');
  const [selectedNotif, setSelectedNotif] = useState<TramiteSTDNotificacion | null>(null);
  const [showNewTramiteModal, setShowNewTramiteModal] = useState(false);
  const [notificaciones, setNotificaciones] = useState<TramiteSTDNotificacion[]>([]);

  // New tramite form state
  const [nuevoAsunto, setNuevoAsunto] = useState('');
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [nuevoDestino, setNuevoDestino] = useState<RolUsuario>('Unidad de Investigación');
  const [nuevoTipoDoc, setNuevoTipoDoc] = useState<'OFICIO' | 'SOLICITUD' | 'RESOLUCION' | 'DICTAMEN' | 'INFORME_TECNICO'>('SOLICITUD');
  const [nuevoCanal, setNuevoCanal] = useState<'STD' | 'Correo Electrónico' | 'Ambos'>('Ambos');

  useEffect(() => {
    const update = () => {
      const all = dbService.getNotificaciones();
      setNotificaciones(all);
    };
    update();
    const unsub = dbService.subscribe(update);
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  // Filtrado según la pestaña activa:
  // RECIBIDOS: destino === currentUserRole && origen !== currentUserRole
  // ENVIADOS: origen === currentUserRole
  // TODOS: todos los registros institucionales
  const notificacionesRecibidas = dbService.getNotificacionesRecibidas(currentUserRole, currentUserId);
  const notificacionesEnviadas = dbService.getNotificacionesEnviadas(currentUserRole, currentUserId);
  const notificacionesVisibles = dbService.getNotificacionesVisiblesUsuario(currentUserRole, currentUserId);

  const baseList =
    mainTab === 'RECIBIDOS'
      ? notificacionesRecibidas
      : mainTab === 'ENVIADOS'
      ? notificacionesEnviadas
      : notificacionesVisibles;

  const filtered = baseList.filter(n => {
    const matchSearch =
      n.asunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.codigo_std.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.mensaje.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.origen_rol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.destino_rol.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTipo = tipoFilter === 'TODOS' || n.tipo_documento === tipoFilter;
    return matchSearch && matchTipo;
  });

  const handleCrearTramite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoAsunto.trim()) return;

    const stdNumber = Math.floor(100 + Math.random() * 900);
    dbService.agregarNotificacion({
      codigo_std: `STD-2026-00${stdNumber}`,
      origen_rol: currentUserRole,
      origenRol: currentUserRole,
      origen_nombre: `Usuario Activo (${currentUserRole})`,
      destino_rol: nuevoDestino,
      destinoRol: nuevoDestino,
      tipo_documento: nuevoTipoDoc,
      canal: nuevoCanal,
      asunto: nuevoAsunto,
      mensaje: nuevoMensaje,
      leido: false,
      leidoPorDestino: false,
      prioridad: 'ALTA'
    });

    setNuevoAsunto('');
    setNuevoMensaje('');
    setShowNewTramiteModal(false);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-slate-300 font-sans">
        {/* Header Modal */}
        <div className="bg-undc-primary px-6 py-4 text-white flex items-center justify-between border-b-2 border-undc-accent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-undc-accent text-undc-accent shadow-inner">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold tracking-wide">
                  Sistema de Trámite Documentario (STD) — UNDC
                </h3>
                <span className="bg-undc-accent text-slate-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                  Rol: {currentUserRole}
                </span>
              </div>
              <p className="text-xs text-white/80">
                Gestión de expedientes, solicitudes FUT, Resoluciones y comunicaciones de Titulación & FINFO
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNewTramiteModal(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-undc-accent hover:bg-undc-accentHover text-undc-primaryDark text-xs font-bold rounded-lg shadow transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nuevo Trámite STD</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pestañas Principales: Recibidos vs Enviados vs Archivo General */}
        <div className="bg-slate-100 px-4 pt-2.5 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMainTab('RECIBIDOS');
                setSelectedNotif(null);
              }}
              className={`px-3 py-2 rounded-t-xl text-xs font-bold transition-all flex items-center gap-1.5 border-t border-x ${
                mainTab === 'RECIBIDOS'
                  ? 'bg-white text-undc-primary border-slate-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border-transparent'
              }`}
            >
              <Inbox className="w-3.5 h-3.5 text-undc-accent" />
              <span>Expedientes Recibidos ({notificacionesRecibidas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMainTab('ENVIADOS');
                setSelectedNotif(null);
              }}
              className={`px-3 py-2 rounded-t-xl text-xs font-bold transition-all flex items-center gap-1.5 border-t border-x ${
                mainTab === 'ENVIADOS'
                  ? 'bg-white text-undc-primary border-slate-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border-transparent'
              }`}
            >
              <History className="w-3.5 h-3.5 text-sky-500" />
              <span>Mi Historial / Trámites Derivados ({notificacionesEnviadas.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMainTab('TODOS');
                setSelectedNotif(null);
              }}
              className={`px-3 py-2 rounded-t-xl text-xs font-bold transition-all flex items-center gap-1.5 border-t border-x ${
                mainTab === 'TODOS'
                  ? 'bg-white text-undc-primary border-slate-200 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 border-transparent'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span>Archivo General ({notificaciones.length})</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            {filtered.length} registro(s)
          </span>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-2.5 items-center justify-between text-xs">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={
                mainTab === 'RECIBIDOS'
                  ? 'Buscar en expedientes recibidos...'
                  : mainTab === 'ENVIADOS'
                  ? 'Buscar en trámites derivados...'
                  : 'Buscar por código STD, asunto o rol...'
              }
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-undc-primary/40 focus:border-undc-primary"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-medium text-slate-600">Tipo:</span>
            {['TODOS', 'SOLICITUD', 'INFORME_TECNICO', 'RESOLUCION', 'DICTAMEN', 'OFICIO', 'CONSTANCIA'].map(tipo => (
              <button
                key={tipo}
                onClick={() => setTipoFilter(tipo)}
                className={`text-[10px] px-2 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                  tipoFilter === tipo
                    ? 'bg-undc-primary text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tipo.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body: Split view (List & Details) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left: Records List */}
          <div className="w-full sm:w-1/2 border-r border-slate-200 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <AlertCircle className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-medium">
                  {mainTab === 'RECIBIDOS'
                    ? 'No hay expedientes recibidos para este filtro'
                    : mainTab === 'ENVIADOS'
                    ? 'No hay trámites derivados registrados'
                    : 'No se encontraron expedientes en el STD'}
                </p>
              </div>
            ) : (
              filtered.map(item => {
                const isSelected = selectedNotif?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedNotif(item);
                      dbService.marcarNotificacionLeida(item.id);
                    }}
                    className={`p-3.5 cursor-pointer transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-blue-50/70 border-l-undc-primary'
                        : item.leido
                        ? 'border-l-transparent hover:bg-slate-50'
                        : 'border-l-undc-accent bg-amber-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono font-bold text-undc-primary bg-blue-100 px-2 py-0.5 rounded">
                          {item.codigo_std}
                        </span>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                          {item.tipo_documento}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {String(item.fecha || (item as any).fecha_envio || (item as any).created_at || '').substring(5, 16)}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-800 line-clamp-1 mb-1">
                      {item.asunto}
                    </h4>

                    <div className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                      {item.mensaje}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] pt-1 border-t border-slate-100">
                      {mainTab === 'ENVIADOS' ? (
                        <>
                          <span className="text-slate-600">
                            Enviado a: <strong className="text-slate-800">{item.destino_rol}</strong>
                          </span>
                          <span className="text-emerald-700 font-bold flex items-center gap-0.5 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Entregado</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-500 font-medium">
                            De: <span className="text-slate-700 font-bold">{item.origen_rol}</span>
                          </span>
                          <span className="text-slate-500 font-medium">
                            Para: <span className="text-slate-700 font-bold">{item.destino_rol}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Selected Detail */}
          <div className="hidden sm:flex flex-1 flex-col bg-slate-50 overflow-y-auto p-6">
            {selectedNotif ? (
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5 animate-in fade-in">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="bg-undc-primary text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded">
                        {selectedNotif.codigo_std}
                      </span>
                      <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2 py-0.5 rounded">
                        Canal: {selectedNotif.canal}
                      </span>
                      <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2 py-0.5 rounded">
                        {selectedNotif.tipo_documento}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-2">
                      {selectedNotif.asunto}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Registrado: {selectedNotif.fecha}
                  </span>
                </div>

                {/* Sender / Receiver Flow */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold block mb-0.5">
                      Remitente / Origen
                    </span>
                    <p className="font-bold text-slate-800">{selectedNotif.origen_nombre}</p>
                    <p className="text-undc-secondary font-medium">{selectedNotif.origen_rol}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold block mb-0.5">
                      Destinatario Oficial
                    </span>
                    <p className="font-bold text-slate-800">{selectedNotif.destino_rol}</p>
                    <p className="text-emerald-600 font-medium flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Estado: Derivado / Conforme
                    </p>
                  </div>
                </div>

                {/* Message / Dictamen Body */}
                <div>
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Contenido del Documento / Proveído
                  </h5>
                  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                    {selectedNotif.mensaje}
                  </div>
                </div>

                {/* Institutional Attachments */}
                <div className="pt-2">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Documentos Oficiales Adjuntos
                  </h5>
                  <div className="space-y-2">
                    {isRealPdfUrl(selectedNotif.documento_url) ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-blue-50/50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileCheck className="w-5 h-5 text-undc-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {selectedNotif.documento_nombre ||
                                getPdfDisplayName(selectedNotif.documento_url, `Documento_${selectedNotif.codigo_std}.pdf`)}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Documento PDF institucional almacenado en el servidor UNDC
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openRealPdfInNewTab(selectedNotif.documento_url)}
                            className="px-2.5 py-1 text-xs bg-white border border-undc-primary text-undc-primary rounded font-medium hover:bg-slate-100 flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Ver PDF
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void downloadRealPdf(
                                selectedNotif.documento_url,
                                selectedNotif.documento_nombre || `Documento_${selectedNotif.codigo_std}.pdf`
                              )
                            }
                            className="px-2.5 py-1 text-xs bg-undc-primary text-white rounded font-medium hover:bg-undc-primaryDark flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Descargar PDF
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
                        Trámite registrado sin archivo PDF adjunto (Proveído STD: {selectedNotif.codigo_std}).
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <FileText className="w-12 h-12 text-slate-300 mb-2" />
                <p className="text-sm">Seleccione un trámite de la lista para ver el expediente</p>
              </div>
            )}
          </div>
        </div>

        {/* Submodal: Registrar Nuevo Trámite */}
        {showNewTramiteModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Send className="w-4 h-4 text-undc-primary" />
                  <span>Generar Nuevo Trámite / Proveído STD</span>
                </h4>
                <button
                  onClick={() => setShowNewTramiteModal(false)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCrearTramite} className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Área o Rol Destinatario:
                  </label>
                  <select
                    value={nuevoDestino}
                    onChange={e => setNuevoDestino(e.target.value as RolUsuario)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Unidad de Investigación">Unidad de Investigación</option>
                    <option value="Decanato">Decanato</option>
                    <option value="Comité de Investigación">Comité de Investigación</option>
                    <option value="Jurado Evaluador">Jurado Evaluador</option>
                    <option value="Asesor / Coasesor">Asesor / Coasesor</option>
                    <option value="Tesista">Tesista</option>
                    <option value="Biblioteca Central">Biblioteca Central</option>
                    <option value="Mesa de Partes (STD)">Mesa de Partes (STD)</option>
                    <option value="OPP">OPP</option>
                    <option value="DGA">DGA</option>
                    <option value="Oficina de Abastecimiento">Oficina de Abastecimiento</option>
                    <option value="Contabilidad / Tesorería">Contabilidad / Tesorería</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Tipo Documental:</label>
                    <select
                      value={nuevoTipoDoc}
                      onChange={e => setNuevoTipoDoc(e.target.value as any)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="SOLICITUD">SOLICITUD / FUT</option>
                      <option value="OFICIO">OFICIO</option>
                      <option value="INFORME_TECNICO">INFORME TÉCNICO</option>
                      <option value="DICTAMEN">DICTAMEN</option>
                      <option value="RESOLUCION">RESOLUCIÓN</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Canal:</label>
                    <select
                      value={nuevoCanal}
                      onChange={e => setNuevoCanal(e.target.value as any)}
                      className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Ambos">Ambos (STD + Email)</option>
                      <option value="STD">Solo STD</option>
                      <option value="Correo Electrónico">Solo Correo Institucional</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Asunto del Trámite:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Derivación de expediente para revisión de jurados..."
                    value={nuevoAsunto}
                    onChange={e => setNuevoAsunto(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Cuerpo / Proveído Oficial:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Detalle de la disposición, plazos o documentación adjunta..."
                    value={nuevoMensaje}
                    onChange={e => setNuevoMensaje(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setShowNewTramiteModal(false)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-undc-primary hover:bg-undc-primaryDark text-white font-bold rounded-lg shadow"
                  >
                    Ingresar a Mesa de Partes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
