import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, ActiveView } from './components/layout/Sidebar';
import { Stepper } from './components/layout/Stepper';
import { LoginModal } from './components/auth/LoginModal';
import { LoginView } from './components/auth/LoginView';
import { STDBandejaModal } from './components/notifications/STDBandejaModal';
import { TesistaDashboard } from './components/dashboards/TesistaDashboard';
import { UnidadInvestigacionDashboard } from './components/dashboards/UnidadInvestigacionDashboard';
import { AsesorDashboard } from './components/dashboards/AsesorDashboard';
import { ComiteInvestigacionDashboard } from './components/dashboards/ComiteInvestigacionDashboard';
import { JuradoDashboard } from './components/dashboards/JuradoDashboard';
import { DecanatoDashboard } from './components/dashboards/DecanatoDashboard';
import { MesaPartesDashboard } from './components/dashboards/MesaPartesDashboard';
import { BibliotecaDashboard } from './components/dashboards/BibliotecaDashboard';
import { LogisticaDashboard } from './components/dashboards/LogisticaDashboard';
import { ProcesoTitulacionView } from './components/views/ProcesoTitulacionView';
import { ProcesoFinfoView } from './components/views/ProcesoFinfoView';
import { STDBandejaView } from './components/views/STDBandejaView';
import { AuditoriaProcesosView } from './components/views/AuditoriaProcesosView';
import { BuzonCorreoModal } from './components/notifications/BuzonCorreoModal';
import { GestionExpedientesModal } from './components/common/GestionExpedientesModal';
import { CentroDocumentosModal } from './components/common/CentroDocumentosModal';
import { Usuario, RolUsuario, EtapaTitulacion, ExpedienteTitulacion } from './types';
import { dbService } from './services/db';
import { Download } from 'lucide-react';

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
  const [expedientes, setExpedientes] = useState<ExpedienteTitulacion[]>(dbService.getExpedientes());
  const [selectedExpedienteId, setSelectedExpedienteId] = useState<string>(() => {
    return localStorage.getItem('gedipi_active_exp_id') || expedientes[0]?.id || '';
  });

  useEffect(() => {
    const handleUpdate = () => {
      setCurrentUser(dbService.getCurrentUser());
      setExpedientes(dbService.getExpedientes());
    };
    const unsubscribe = dbService.subscribe(handleUpdate);
    return () => unsubscribe();
  }, []);

  const handleRoleChange = (rol: RolUsuario) => {
    dbService.switchRole(rol);
    setActiveView('dashboard');
    setActiveStepId(null);
  };

  const activeExpediente =
    expedientes.find(e => e.id === selectedExpedienteId) || expedientes[0];

  const handleSelectExpediente = (id: string) => {
    setSelectedExpedienteId(id);
    localStorage.setItem('gedipi_active_exp_id', id);
  };

  const handleResetFactoryData = () => {
    dbService.reiniciarDatosPrueba();
    localStorage.removeItem('gedipi_active_exp_id');
    const fresh = dbService.getExpedientes();
    setExpedientes(fresh);
    if (fresh.length > 0) {
      setSelectedExpedienteId(fresh[0].id);
    }
    setCurrentUser(dbService.getCurrentUser());
    alert('Se han restaurado satisfactoriamente todos los expedientes, trámites STD y datos de fábrica iniciales de la UNDC.');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('gedipi_is_logged_in');
    setIsLoggedIn(false);
    setActiveView('dashboard');
    setActiveStepId(null);
  };

  const handleLoginSuccess = (user: Usuario) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    setActiveView('dashboard');
    setActiveStepId(null);
  };

  const handleSelectView = (view: ActiveView) => {
    if (view === 'std-bandeja') {
      setIsSTDBandejaOpen(true);
      return;
    }
    if (view.startsWith('etapa-')) {
      const etapaNum = parseInt(view.split('-')[1], 10) as EtapaTitulacion;
      setSelectedEtapa(etapaNum);
    }
    setActiveView(view);
  };

  const handleSelectStageFromStepper = (stage: EtapaTitulacion) => {
    setSelectedEtapa(stage);
    setActiveView(`etapa-${stage}` as ActiveView);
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
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Unidad de Investigación':
        return (
          <UnidadInvestigacionDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenFinfo={sub => {
              setActiveView(sub === 'ceplan' ? 'finfo-ceplan' : 'finfo-siaf');
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Asesor / Coasesor':
        return (
          <AsesorDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Comité de Investigación':
        return (
          <ComiteInvestigacionDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Jurado Evaluador':
        return (
          <JuradoDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Decanato':
        return (
          <DecanatoDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Mesa de Partes (STD)':
        return (
          <MesaPartesDashboard
            currentUser={currentUser}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      case 'Biblioteca Central':
        return (
          <BibliotecaDashboard
            currentUser={currentUser}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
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
            onOpenFinfo={sub => {
              setActiveView(sub === 'ceplan' ? 'finfo-ceplan' : 'finfo-siaf');
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
      default:
        return (
          <TesistaDashboard
            currentUser={currentUser}
            onOpenEtapa={etapa => {
              setSelectedEtapa(etapa as EtapaTitulacion);
              setActiveView(`etapa-${etapa}` as ActiveView);
            }}
            onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
            activeStepId={activeStepId}
            onSelectStepId={setActiveStepId}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col font-sans">
      {/* 1. Encabezado Superior Fijo con Logo Oficial UNDC, Role Switcher y Cerrar Sesión */}
      <Header
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
        onOpenBuzonCorreo={() => setIsBuzonCorreoOpen(true)}
        onOpenGestionExpedientes={() => setIsGestionExpedientesOpen(true)}
        onOpenCentroDocumentos={() => setIsCentroDocumentosOpen(true)}
        onResetFactoryData={handleResetFactoryData}
        codigoStdActivo={activeExpediente?.codigo_std}
        onLogout={handleLogout}
        onSelectExpediente={expId => {
          handleSelectExpediente(expId);
          const exp = dbService.getExpedienteById(expId);
          if (exp) {
            setSelectedEtapa(exp.etapa_actual);
            setActiveView(`etapa-${exp.etapa_actual}` as ActiveView);
          }
        }}
        onSelectStepId={(stepId) => {
          setActiveView('dashboard');
          setActiveStepId(stepId);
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
          onSelectStepId={setActiveStepId}
        />

        {/* 3. Panel de Trabajo Central */}
        <main className="flex-1 flex flex-col overflow-y-auto h-[calc(100vh-72px)]">
          {/* Stepper de 7 Etapas (visible para Titulación o al navegar etapas) */}
          {shouldShowStepper && (
            <Stepper
              currentStage={selectedEtapa}
              onSelectStage={handleSelectStageFromStepper}
              codigoExpediente="STD-2026-00412"
            />
          )}

          {/* Dynamic Content Views */}
          <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1">
            {activeView === 'dashboard' && renderDashboardByRole()}

            {activeView.startsWith('etapa-') && (
              <ProcesoTitulacionView
                etapaNumero={selectedEtapa}
                onSelectEtapa={stage => {
                  setSelectedEtapa(stage);
                  setActiveView(`etapa-${stage}` as ActiveView);
                }}
                currentUser={currentUser}
                onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
              />
            )}

            {activeView === 'finfo-ceplan' && (
              <ProcesoFinfoView
                initialSubseccion="ceplan"
                currentUser={currentUser}
                onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
                onSwitchUserRole={handleRoleChange}
              />
            )}

            {activeView === 'finfo-siaf' && (
              <ProcesoFinfoView
                initialSubseccion="siaf"
                currentUser={currentUser}
                onOpenSTDBandeja={() => setIsSTDBandejaOpen(true)}
                onSwitchUserRole={handleRoleChange}
              />
            )}

            {activeView === 'std-bandeja' && (
              <STDBandejaView
                currentUser={currentUser}
                onSelectExpediente={expId => {
                  const exp = dbService.getExpedienteById(expId);
                  if (exp) {
                    setSelectedEtapa(exp.etapa_actual);
                    setActiveView(`etapa-${exp.etapa_actual}` as ActiveView);
                  }
                }}
              />
            )}

            {activeView === 'auditoria' && (
              <AuditoriaProcesosView
                currentUser={currentUser}
                onRefreshData={() => setExpedientes(dbService.getExpedientes())}
              />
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
                      onClick={() => alert('Descargando Formato_A1_UNDC_2026.docx')}
                      className="mt-4 py-2 px-3 bg-undc-primary hover:bg-undc-primaryDark text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar Formato A1
                    </button>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Secretaría General</span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">FUT — Formulario Único de Trámite</h4>
                      <p className="text-xs text-slate-500 mt-1">Documento único de ingreso por Mesa de Partes (STD).</p>
                    </div>
                    <button
                      onClick={() => alert('Descargando FUT_UNDC_Oficial.pdf')}
                      className="mt-4 py-2 px-3 bg-undc-secondary hover:bg-undc-secondary/90 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar FUT Oficial
                    </button>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Proceso 2: FINFO</span>
                      <h4 className="text-sm font-bold text-slate-900 mt-1">Plantilla TDR Logístico para Ferias</h4>
                      <p className="text-xs text-slate-500 mt-1">Términos de Referencia con metas POI y catálogo SIAF.</p>
                    </div>
                    <button
                      onClick={() => alert('Descargando TDR_FINFO_2026_Modelo.docx')}
                      className="mt-4 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow"
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar TDR Modelo
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* 4. Modales: Login Institucional & Bandeja STD */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={user => {
          setCurrentUser(user);
          setActiveView('dashboard');
        }}
      />

      <STDBandejaModal
        isOpen={isSTDBandejaOpen}
        onClose={() => setIsSTDBandejaOpen(false)}
        currentUserRole={currentUser.rol}
      />

      <BuzonCorreoModal
        isOpen={isBuzonCorreoOpen}
        onClose={() => setIsBuzonCorreoOpen(false)}
        currentUser={currentUser}
      />

      <GestionExpedientesModal
        isOpen={isGestionExpedientesOpen}
        onClose={() => setIsGestionExpedientesOpen(false)}
        expedienteActivoId={activeExpediente?.id}
        onSelectExpediente={handleSelectExpediente}
      />

      <CentroDocumentosModal
        isOpen={isCentroDocumentosOpen}
        onClose={() => setIsCentroDocumentosOpen(false)}
        expedienteActual={activeExpediente}
      />
    </div>
  );
};

export default App;
