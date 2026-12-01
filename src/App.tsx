import React, { useState, useEffect, Suspense, startTransition } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, ActiveView } from './components/layout/Sidebar';
import { Stepper } from './components/layout/Stepper';
import { LoginView } from './components/auth/LoginView';
import { Usuario, RolUsuario, EtapaTitulacion, ExpedienteTitulacion, TipoDocumentoOficial } from './types';
import { dbService } from './services/db';
import { ToastContainer } from './components/common/ToastContainer';
import { Download } from 'lucide-react';

// Code-Splitting con React.lazy para los 9 Dashboards por Rol (PERF-02)
const TesistaDashboard = React.lazy(() =>
  import('./components/dashboards/TesistaDashboard').then(m => ({ default: m.TesistaDashboard }))
);
const UnidadInvestigacionDashboard = React.lazy(() =>
  import('./components/dashboards/UnidadInvestigacionDashboard').then(m => ({ default: m.UnidadInvestigacionDashboard }))
);
const AsesorDashboard = React.lazy(() =>
  import('./components/dashboards/AsesorDashboard').then(m => ({ default: m.AsesorDashboard }))
);
const ComiteInvestigacionDashboard = React.lazy(() =>
  import('./components/dashboards/ComiteInvestigacionDashboard').then(m => ({ default: m.ComiteInvestigacionDashboard }))
);
const JuradoDashboard = React.lazy(() =>
  import('./components/dashboards/JuradoDashboard').then(m => ({ default: m.JuradoDashboard }))
);
const DecanatoDashboard = React.lazy(() =>
  import('./components/dashboards/DecanatoDashboard').then(m => ({ default: m.DecanatoDashboard }))
);
const MesaPartesDashboard = React.lazy(() =>
  import('./components/dashboards/MesaPartesDashboard').then(m => ({ default: m.MesaPartesDashboard }))
);
const BibliotecaDashboard = React.lazy(() =>
  import('./components/dashboards/BibliotecaDashboard').then(m => ({ default: m.BibliotecaDashboard }))
);
const LogisticaDashboard = React.lazy(() =>
  import('./components/dashboards/LogisticaDashboard').then(m => ({ default: m.LogisticaDashboard }))
);

// Code-Splitting para Vistas Principales Pesadas y Modales Globales (PERF-02)
const ProcesoTitulacionView = React.lazy(() =>
  import('./components/views/ProcesoTitulacionView').then(m => ({ default: m.ProcesoTitulacionView }))
);
const ProcesoFinfoView = React.lazy(() =>
  import('./components/views/ProcesoFinfoView').then(m => ({ default: m.ProcesoFinfoView }))
);
const STDBandejaView = React.lazy(() =>
  import('./components/views/STDBandejaView').then(m => ({ default: m.STDBandejaView }))
);
const AuditoriaProcesosView = React.lazy(() =>
  import('./components/views/AuditoriaProcesosView').then(m => ({ default: m.AuditoriaProcesosView }))
);
const InvestigacionDocenteView = React.lazy(() =>
  import('./components/views/InvestigacionDocenteView').then(m => ({ default: m.InvestigacionDocenteView }))
);
const TramitesEspecialesView = React.lazy(() =>
  import('./components/views/TramitesEspecialesView').then(m => ({ default: m.TramitesEspecialesView }))
);
const ReportesEstadisticosView = React.lazy(() =>
  import('./components/views/ReportesEstadisticosView').then(m => ({ default: m.ReportesEstadisticosView }))
);
const LoginModal = React.lazy(() =>
  import('./components/auth/LoginModal').then(m => ({ default: m.LoginModal }))
);
const STDBandejaModal = React.lazy(() =>
  import('./components/notifications/STDBandejaModal').then(m => ({ default: m.STDBandejaModal }))
);
const BuzonCorreoModal = React.lazy(() =>
  import('./components/notifications/BuzonCorreoModal').then(m => ({ default: m.BuzonCorreoModal }))
);
const GestionExpedientesModal = React.lazy(() =>
  import('./components/common/GestionExpedientesModal').then(m => ({ default: m.GestionExpedientesModal }))
);
const CentroDocumentosModal = React.lazy(() =>
  import('./components/common/CentroDocumentosModal').then(m => ({ default: m.CentroDocumentosModal }))
);
export const LazyDocumentViewerModal = React.lazy(() =>
  import('./components/common/DocumentViewerModal').then(m => ({ default: m.DocumentViewerModal }))
);

const ROLES_SOLO_LOGISTICA: RolUsuario[] = [
  'OPP',
  'DGA',
  'Oficina de Abastecimiento',
  'Contabilidad / Tesorería',
  'OPP / DGA / Logística'
];

const ROLES_CON_ACCESO_FINFO: RolUsuario[] = [
  'Unidad de Investigación',
  'Decanato',
  ...ROLES_SOLO_LOGISTICA
];

const ROLES_CON_ACCESO_AUDITORIA: RolUsuario[] = [
  'Unidad de Investigación',
  'Decanato'
];

// Guardia de Autorización por Vista y Rol Institucional (SEC-02)
export const canAccessView = (rol: RolUsuario, view: ActiveView | 'mi-panel'): boolean => {
  if (view === 'dashboard' || view === 'mi-panel' || view === 'std-bandeja' || view === 'formatos') {
    return true;
  }
  if (view === 'investigacion-docente') {
    return rol === 'Asesor / Coasesor' || rol === 'Comité de Investigación' || rol === 'Unidad de Investigación';
  }
  if (view === 'tramites-especiales') {
    return rol === 'Mesa de Partes (STD)' || rol === 'Unidad de Investigación' || rol === 'Decanato';
  }
  if (view === 'reportes' || view === 'auditoria') {
    return ROLES_CON_ACCESO_AUDITORIA.includes(rol);
  }
  if (view === 'finfo-ceplan' || view === 'finfo-siaf') {
    return ROLES_CON_ACCESO_FINFO.includes(rol);
  }
  if (view.startsWith('etapa-')) {
    if (ROLES_SOLO_LOGISTICA.includes(rol)) return false;
    if (rol === 'Tesista' && view === 'etapa-3') return false;
    return true;
  }
  return true;
};

const InstitutionalLoader: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
    <div className="w-11 h-11 rounded-full border-4 border-[#0b3d91]/20 border-t-[#0b3d91] border-r-[#d4af37] animate-spin mb-3" />
    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0b3d91]">
      Cargando módulo institucional UNDC...
    </p>
  </div>
);

export const App: React.FC = () => {
  // Authentication session state: defaults to false unless explicitly stored in session
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return sessionStorage.getItem('gedipi_is_logged_in') === 'true';
  });

  const [currentUser, setCurrentUser] = useState<Usuario>(dbService.getCurrentUser());
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [selectedEtapa, setSelectedEtapa] = useState<EtapaTitulacion>(4);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isSTDBandejaOpen, setIsSTDBandejaOpen] = useState(false);
  const [isBuzonCorreoOpen, setIsBuzonCorreoOpen] = useState(false);
  const [isGestionExpedientesOpen, setIsGestionExpedientesOpen] = useState(false);
  const [isCentroDocumentosOpen, setIsCentroDocumentosOpen] = useState(false);
  const [formatoPreviewModal, setFormatoPreviewModal] = useState<{
    isOpen: boolean;
    tipo: TipoDocumentoOficial;
    data: any;
  }>({
    isOpen: false,
    tipo: 'FORMATO_A1',
    data: null
  });
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(dbService.getExpedientes());
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(() => {
    return localStorage.getItem('gedipi_active_exp_id') || expedientes[0]?.id || '';
  });

  useEffect(() => {
    const handleUpdate = () => {
      const updatedUser = dbService.getCurrentUser();
      const updatedExpedientes = dbService.getExpedientes();
      startTransition(() => {
        setCurrentUser(updatedUser);
        setExpedientes(updatedExpedientes);
        setActiveView(prevView => (canAccessView(updatedUser.rol, prevView) ? prevView : 'dashboard'));
      });
    };
    const unsubscribe = dbService.subscribe(handleUpdate);
    return () => unsubscribe();
  }, []);

  const handleRoleChange = (rol: RolUsuario) => {
    dbService.switchRole(rol);
    void dbService.syncFromPostgres();
    startTransition(() => {
      setActiveView('dashboard');
      setActiveStepId(null);
    });
  };

  const handleSelectUser = (user: Usuario) => {
    dbService.setCurrentUser(user);
    void dbService.authenticateSessionWithBackend(user).catch(() => {});
    void dbService.syncFromPostgres();
    startTransition(() => {
      setCurrentUser(user);
      setActiveView('dashboard');
      setActiveStepId(null);
    });
  };

  const activeExpediente =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  const handleSelectExpediente = (id: string) => {
    localStorage.setItem('gedipi_active_exp_id', id);
    startTransition(() => {
      setSelectedExpedienteId(id);
    });
  };

  const handleResetFactoryData = () => {
    dbService.reiniciarDatosPrueba();
    localStorage.removeItem('gedipi_active_exp_id');
    const fresh = dbService.getExpedientes();
    startTransition(() => {
      setExpedientes(fresh);
      if (fresh.length > 0) {
        setSelectedExpedienteId(fresh[0].id);
      }
      setCurrentUser(dbService.getCurrentUser());
    });
    alert('Se han restaurado satisfactoriamente todos los expedientes, trámites STD y datos de fábrica iniciales de la UNDC.');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('gedipi_is_logged_in');
    sessionStorage.removeItem('gedipi_auth_token');
    startTransition(() => {
      setIsLoggedIn(false);
      setActiveView('dashboard');
      setActiveStepId(null);
    });
  };

  const handleLoginSuccess = (user: Usuario) => {
    void dbService.syncFromPostgres();
    startTransition(() => {
      setCurrentUser(user);
      setIsLoggedIn(true);
      setActiveView('dashboard');
      setActiveStepId(null);
    });
  };

  const handleOpenSTDBandeja = () => {
    startTransition(() => {
      setIsSTDBandejaOpen(true);
    });
  };

  const handleOpenLoginModal = () => {
    startTransition(() => {
      setIsLoginModalOpen(true);
    });
  };

  const handleOpenBuzonCorreo = () => {
    startTransition(() => {
      setIsBuzonCorreoOpen(true);
    });
  };

  const handleOpenGestionExpedientes = () => {
    startTransition(() => {
      setIsGestionExpedientesOpen(true);
    });
  };

  const handleOpenCentroDocumentos = () => {
    startTransition(() => {
      setIsCentroDocumentosOpen(true);
    });
  };

  const handleSelectStepIdSafe = (stepId: string | null) => {
    startTransition(() => {
      setActiveStepId(stepId);
    });
  };

  const handleOpenEtapaSafe = (etapa: number) => {
    startTransition(() => {
      setSelectedEtapa(etapa as EtapaTitulacion);
      setActiveView(`etapa-${etapa}` as ActiveView);
    });
  };

  const handleOpenFinfoSafe = (sub: 'ceplan' | 'siaf') => {
    startTransition(() => {
      setActiveView(sub === 'ceplan' ? 'finfo-ceplan' : 'finfo-siaf');
    });
  };

  const handleViewChange = (view: ActiveView | 'mi-panel') => {
    const normalizedView: ActiveView = view === 'mi-panel' ? 'dashboard' : view;
    if (!canAccessView(currentUser.rol, normalizedView)) {
      startTransition(() => {
        setActiveView('dashboard');
        setActiveStepId(null);
      });
      return;
    }
    startTransition(() => {
      if (normalizedView.startsWith('etapa-')) {
        const etapaNum = parseInt(normalizedView.split('-')[1], 10) as EtapaTitulacion;
        setSelectedEtapa(etapaNum);
      }
      setActiveView(normalizedView);
    });
  };

  const handleSelectView = (view: ActiveView) => {
    handleViewChange(view);
  };

  const handleSelectStageFromStepper = (stage: EtapaTitulacion) => {
    const targetView = `etapa-${stage}` as ActiveView;
    if (!canAccessView(currentUser.rol, targetView)) {
      startTransition(() => {
        setActiveView('dashboard');
      });
      return;
    }
    startTransition(() => {
      setSelectedEtapa(stage);
      setActiveView(targetView);
    });
  };

  // If not logged in, render the full institutional LoginView by Role
  if (!isLoggedIn) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const isLogisticsRole = [
    'OPP',
    'DGA',
    'Oficina de Abastecimiento',
    'Contabilidad / Tesorería',
    'OPP / DGA / Logística'
  ].includes(currentUser.rol);

  const shouldShowStepper = activeView.startsWith('etapa-');

  const renderDashboardByRole = () => {
    switch (currentUser.rol) {
      case 'Tesista':
        return (
          <TesistaDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Unidad de Investigación':
        return (
          <UnidadInvestigacionDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenFinfo={handleOpenFinfoSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Asesor / Coasesor':
        return (
          <AsesorDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Comité de Investigación':
        return (
          <ComiteInvestigacionDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Jurado Evaluador':
        return (
          <JuradoDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Decanato':
        return (
          <DecanatoDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'Mesa de Partes (STD)':
        return (
          <MesaPartesDashboard
            currentUser={currentUser}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
            onSelectExpediente={(expId, etapaOverride) => {
              const allExps = dbService.getExpedientes();
              const exp =
                dbService.getExpedienteById(expId) ||
                allExps.find(
                  e =>
                    e.codigo_std === expId ||
                    e.codigo_proyecto_institucional === expId
                );
              if (exp) {
                const etapaTarget = (etapaOverride || exp.etapa_actual || 1) as EtapaTitulacion;
                localStorage.setItem('gedipi_active_exp_id', exp.id);
                startTransition(() => {
                  setSelectedExpedienteId(exp.id);
                  setSelectedEtapa(etapaTarget);
                  setActiveView(`etapa-${etapaTarget}` as ActiveView);
                });
              }
            }}
          />
        );
      case 'Biblioteca Central':
        return (
          <BibliotecaDashboard
            currentUser={currentUser}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      case 'OPP / DGA / Logística':
      case 'OPP':
      case 'DGA':
      case 'Oficina de Abastecimiento':
      case 'Contabilidad / Tesorería':
        return (
          <LogisticaDashboard
            currentUser={currentUser}
            onOpenFinfo={handleOpenFinfoSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
      default:
        return (
          <TesistaDashboard
            currentUser={currentUser}
            onOpenEtapa={handleOpenEtapaSafe}
            onOpenSTDBandeja={handleOpenSTDBandeja}
            activeStepId={activeStepId}
            onSelectStepId={handleSelectStepIdSafe}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <ToastContainer />
      {/* 1. Encabezado Superior Fijo con Logo Oficial UNDC, Role Switcher y Cerrar Sesión */}
      <Header
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        onSelectUser={handleSelectUser}
        onOpenLoginModal={handleOpenLoginModal}
        onOpenSTDBandeja={handleOpenSTDBandeja}
        onOpenBuzonCorreo={handleOpenBuzonCorreo}
        onOpenGestionExpedientes={handleOpenGestionExpedientes}
        onOpenCentroDocumentos={handleOpenCentroDocumentos}
        onResetFactoryData={handleResetFactoryData}
        codigoStdActivo={activeExpediente?.codigo_std}
        onLogout={handleLogout}
        onSelectExpediente={expId => {
          handleSelectExpediente(expId);
          const exp = dbService.getExpedienteById(expId);
          if (exp) {
            startTransition(() => {
              setSelectedEtapa(exp.etapa_actual);
              setActiveView(`etapa-${exp.etapa_actual}` as ActiveView);
            });
          }
        }}
        onSelectStepId={stepId => {
          startTransition(() => {
            setActiveView('dashboard');
            setActiveStepId(stepId);
          });
        }}
      />

      {/* Main Content Layout below Header */}
      <div className="pt-[72px] flex flex-1 overflow-hidden">
        {/* 2. Menú Lateral Izquierdo con Filtrado Estricto por Rol */}
        <Sidebar
          activeView={activeView}
          onSelectView={handleSelectView}
          currentUserRole={currentUser.rol}
          expedientesCount={expedientes.length}
          etapaActualExpediente={selectedEtapa}
          activeStepId={activeStepId}
          onSelectStepId={handleSelectStepIdSafe}
        />

        {/* 3. Panel de Trabajo Central */}
        <main className="flex-1 flex flex-col overflow-y-auto h-[calc(100vh-72px)]">
          {/* Stepper de 7 Etapas (visible para Titulación o al navegar etapas) */}
          {shouldShowStepper && (
            <Stepper
              currentStage={selectedEtapa}
              onSelectStage={handleSelectStageFromStepper}
              codigoExpediente={activeExpediente?.codigo_std || 'STD-2026-00412'}
              expediente={activeExpediente}
            />
          )}

          {/* Dynamic Content Views envueltas en Suspense para evitar errores de suspensión síncrona */}
          <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1">
            <Suspense
              fallback={
                <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                  <InstitutionalLoader />
                </div>
              }
            >
              {activeView === 'dashboard' && renderDashboardByRole()}

              {activeView.startsWith('etapa-') && (
                <ProcesoTitulacionView
                  etapaNumero={selectedEtapa}
                  onSelectEtapa={stage => {
                    startTransition(() => {
                      setSelectedEtapa(stage);
                      setActiveView(`etapa-${stage}` as ActiveView);
                    });
                  }}
                  currentUser={currentUser}
                  onOpenSTDBandeja={handleOpenSTDBandeja}
                />
              )}

              {activeView === 'finfo-ceplan' && (
                <ProcesoFinfoView
                  initialSubseccion="ceplan"
                  currentUser={currentUser}
                  onOpenSTDBandeja={handleOpenSTDBandeja}
                  onSwitchUserRole={handleRoleChange}
                />
              )}

              {activeView === 'finfo-siaf' && (
                <ProcesoFinfoView
                  initialSubseccion="siaf"
                  currentUser={currentUser}
                  onOpenSTDBandeja={handleOpenSTDBandeja}
                  onSwitchUserRole={handleRoleChange}
                />
              )}

              {activeView === 'std-bandeja' && (
                <STDBandejaView
                  currentUser={currentUser}
                  onSelectExpediente={expId => {
                    const allExps = dbService.getExpedientes();
                    const exp =
                      dbService.getExpedienteById(expId) ||
                      allExps.find(
                        e =>
                          e.codigo_std === expId ||
                          e.codigo_proyecto_institucional === expId
                      );
                    if (exp) {
                      localStorage.setItem('gedipi_active_exp_id', exp.id);
                      startTransition(() => {
                        setSelectedExpedienteId(exp.id);
                        setSelectedEtapa(exp.etapa_actual);
                        setActiveView(`etapa-${exp.etapa_actual}` as ActiveView);
                      });
                    }
                  }}
                />
              )}

              {activeView === 'auditoria' && (
                <AuditoriaProcesosView
                  currentUser={currentUser}
                  onRefreshData={() => {
                    startTransition(() => {
                      setExpedientes(dbService.getExpedientes());
                    });
                  }}
                />
              )}

              {activeView === 'investigacion-docente' && (
                <InvestigacionDocenteView currentUser={currentUser} />
              )}

              {activeView === 'tramites-especiales' && (
                <TramitesEspecialesView currentUser={currentUser} />
              )}

              {activeView === 'reportes' && (
                <ReportesEstadisticosView currentUser={currentUser} />
              )}

              {activeView === 'formatos' && (
                <div className="space-y-6">
                  <div className="bg-undc-primary rounded-2xl p-6 text-white shadow-lg border-b-4 border-undc-accent">
                    <h2 className="text-xl font-bold">Repositorio Oficial de Formatos y Reglamentos</h2>
                    <p className="text-xs text-slate-200 mt-1">
                      Descargue los documentos estandarizados oficiales de la Universidad Nacional de Cañete
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">Etapa 1</span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1">Formato A1 — Solicitud de Asesor</h4>
                        <p className="text-xs text-slate-500 mt-1">Formato institucional con datos del tesista y propuesta de tema.</p>
                      </div>
                      <button
                        onClick={() =>
                          startTransition(() => {
                            setFormatoPreviewModal({
                              isOpen: true,
                              tipo: 'FORMATO_A1',
                              data: {
                                codigo_std: activeExpediente?.codigo_std || 'STD-2026-00412',
                                tesista_nombre: activeExpediente?.tesista_nombre || currentUser.nombre,
                                tesista_codigo: activeExpediente?.formato_a1_data?.tesista_codigo || '202010452',
                                facultad: activeExpediente?.facultad || 'Facultad de Ingeniería',
                                escuela_profesional: activeExpediente?.escuela_profesional || 'Ingeniería de Sistemas e Informática',
                                linea_investigacion: activeExpediente?.linea_investigacion || 'Inteligencia Artificial y Agricultura de Precisión en la Costa Sur',
                                titulo: activeExpediente?.titulo || 'Propuesta de Investigación Científica UNDC',
                                asesor_nombre: activeExpediente?.asesor_nombre || 'Dr. Víctor Raúl Sánchez Paredes',
                                resumen: activeExpediente?.resumen
                              }
                            });
                          })
                        }
                        className="mt-4 py-2 px-3 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> Abrir / Imprimir Formato A1 (PDF)
                      </button>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">Secretaría General</span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1">FUT — Formulario Único de Trámite</h4>
                        <p className="text-xs text-slate-500 mt-1">Documento único de ingreso por Mesa de Partes (STD).</p>
                      </div>
                      <button
                        onClick={() =>
                          startTransition(() => {
                            setFormatoPreviewModal({
                              isOpen: true,
                              tipo: 'FUT',
                              data: {
                                codigo_std: activeExpediente?.codigo_std || 'STD-2026-00412',
                                solicitante_nombre: activeExpediente?.tesista_nombre || currentUser.nombre,
                                solicitante_dni: activeExpediente?.formato_a1_data?.tesista_dni || '74125896',
                                solicitante_codigo: activeExpediente?.formato_a1_data?.tesista_codigo || '202010452',
                                facultad: activeExpediente?.facultad || 'Facultad de Ingeniería',
                                escuela: activeExpediente?.escuela_profesional || 'Ingeniería de Sistemas e Informática',
                                email: currentUser.email,
                                fundamentacion_petitorio:
                                  'Que, en cumplimiento del Reglamento General de Grados y Títulos de la UNDC, solicito formalmente el inicio de trámite administrativo de titulación universitaria ante la Facultad de Ingeniería.'
                              }
                            });
                          })
                        }
                        className="mt-4 py-2 px-3 bg-undc-secondary hover:bg-undc-secondary/90 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> Abrir / Imprimir FUT Oficial (PDF)
                      </button>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400">Proceso 2: FINFO</span>
                        <h4 className="text-sm font-bold text-slate-900 mt-1">Plantilla TDR Logístico para Ferias</h4>
                        <p className="text-xs text-slate-500 mt-1">Términos de Referencia con metas POI y catálogo SIAF.</p>
                      </div>
                      <button
                        onClick={() => {
                          const feriaActiva = dbService.getFeriasFinfo()[0];
                          startTransition(() => {
                            setFormatoPreviewModal({
                              isOpen: true,
                              tipo: 'TDR_LOGISTICO',
                              data: feriaActiva?.tdr_detalle_data || {
                                numero_tdr: 'TDR-N°-014-2026-UNDC/FIA-UI',
                                denominacion_contratacion: 'Servicio Integral de Organización, Montaje de Stands y Difusión Científica para la VII Feria FINFO 2026',
                                meta_presupuestal_poi: 'META 0042 — Promoción de la Investigación Formativa y Ferias Científicas',
                                valor_estimado: 48500
                              }
                            });
                          });
                        }}
                        className="mt-4 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> Abrir / Imprimir TDR FINFO (PDF)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* 4. Modales Lazy envueltos en Suspense fallback={null} */}
      <Suspense fallback={null}>
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => startTransition(() => setIsLoginModalOpen(false))}
          currentUser={currentUser}
          onLoginSuccess={user => {
            void dbService.syncFromPostgres();
            startTransition(() => {
              setCurrentUser(user);
              setActiveView('dashboard');
            });
          }}
        />

        <STDBandejaModal
          isOpen={isSTDBandejaOpen}
          onClose={() => startTransition(() => setIsSTDBandejaOpen(false))}
          currentUserRole={currentUser.rol}
          currentUserId={currentUser.id}
        />

        <BuzonCorreoModal
          isOpen={isBuzonCorreoOpen}
          onClose={() => startTransition(() => setIsBuzonCorreoOpen(false))}
          currentUser={currentUser}
        />

        <GestionExpedientesModal
          isOpen={isGestionExpedientesOpen}
          onClose={() => startTransition(() => setIsGestionExpedientesOpen(false))}
          expedienteActivoId={activeExpediente?.id}
          onSelectExpediente={handleSelectExpediente}
        />

        <CentroDocumentosModal
          isOpen={isCentroDocumentosOpen}
          onClose={() => startTransition(() => setIsCentroDocumentosOpen(false))}
          expedienteActual={activeExpediente}
        />

        {formatoPreviewModal.isOpen && (
          <LazyDocumentViewerModal
            isOpen={formatoPreviewModal.isOpen}
            onClose={() =>
              startTransition(() =>
                setFormatoPreviewModal(prev => ({ ...prev, isOpen: false }))
              )
            }
            tipo={formatoPreviewModal.tipo as any}
            data={formatoPreviewModal.data}
          />
        )}
      </Suspense>
    </div>
  );
};

export default App;
