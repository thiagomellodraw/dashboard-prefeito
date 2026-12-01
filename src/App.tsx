import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar, NavView } from './components/Sidebar';
import { ExecutiveKpiCards } from './components/ExecutiveKpiCards';
import { MayorAttentionCenter } from './components/MayorAttentionCenter';
import { GanttChart } from './components/GanttChart';
import { ProcessListTable } from './components/ProcessListTable';
import { ProcessDetailModal } from './components/ProcessDetailModal';
import { StageDetailDrawer } from './components/StageDetailDrawer';
import { OperatorPanel } from './components/OperatorPanel';
import { AdminPanel } from './components/AdminPanel';
import { ExportReportModal } from './components/ExportReportModal';
import { SupabaseSetupModal } from './components/SupabaseSetupModal';
import { Lei14133PhasesGuide } from './components/Lei14133PhasesGuide';
import { GlobalSecretariatFilterBar } from './components/GlobalSecretariatFilterBar';
import { SecretariatAccessModal } from './components/SecretariatAccessModal';
import { GoogleSheetsSyncModal } from './components/GoogleSheetsSyncModal';
import { LoginScreen } from './components/LoginScreen';
import { Process } from './types/licitacao';

const DashboardContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<NavView>('dashboard');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);
  const [connectedSheetsCount, setConnectedSheetsCount] = useState(0);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [showAdminFormModal, setShowAdminFormModal] = useState(false);
  const [isFullscreenOverview, setIsFullscreenOverview] = useState(false);
  const { setSelectedProcessId, isAuthenticated } = useApp();

  const handleOpenFullscreenOverview = async () => {
    setIsFullscreenOverview(true);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore if blocked
    }
  };

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {/* Header Navbar */}
      <Navbar 
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        onOpenFullscreenOverview={handleOpenFullscreenOverview}
        onOpenGoogleSheetsModal={() => setIsGoogleSheetsModalOpen(true)}
        connectedSheetsCount={connectedSheetsCount}
        isSyncingSheets={isSyncingSheets}
      />

      {/* Main Workspace Layout */}
      <div className="flex-1 flex w-full">
        
        {/* Sidebar */}
        <Sidebar 
          currentView={currentView}
          onSelectView={setCurrentView}
          onOpenNewProcessModal={() => setShowAdminFormModal(true)}
        />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          
          {/* Global Secretariat Filter Bar across all pages */}
          <GlobalSecretariatFilterBar
            onOpenAccessModal={() => setIsAccessModalOpen(true)}
            onOpenNewProcessModal={() => setShowAdminFormModal(true)}
          />

          {/* Admin New Bidding Form Modal/Panel */}
          {showAdminFormModal && (
            <AdminPanel onClose={() => setShowAdminFormModal(false)} />
          )}

          {/* VIEW 1: EXECUTIVE DASHBOARD MAIN */}
          {currentView === 'dashboard' && (
            <>
              {/* Top Executive KPI Indicator Cards */}
              <ExecutiveKpiCards />

              {/* Mayor Attention Center */}
              <MayorAttentionCenter
                forceFullscreen={isFullscreenOverview}
                onExitForceFullscreen={() => setIsFullscreenOverview(false)}
              />

              {/* Guia do Rito da Nova Lei de Licitações (Lei 14.133/2021) */}
              <Lei14133PhasesGuide />

              {/* Interactive Gantt Chart Timeline */}
              <GanttChart />

              {/* Full Bidding Process Table */}
              <ProcessListTable 
                onOpenNewProcessModal={() => setShowAdminFormModal(true)}
              />
            </>
          )}

          {/* VIEW 2: DEDICATED GANTT TIMELINE */}
          {currentView === 'gantt' && (
            <GanttChart />
          )}

          {/* VIEW 3: DEDICATED ATTENTION CENTER */}
          {currentView === 'atencao' && (
            <MayorAttentionCenter
              forceFullscreen={isFullscreenOverview}
              onExitForceFullscreen={() => setIsFullscreenOverview(false)}
            />
          )}

          {/* Render Fullscreen Overview if triggered from another tab */}
          {isFullscreenOverview && currentView !== 'dashboard' && currentView !== 'atencao' && (
            <MayorAttentionCenter
              forceFullscreen={true}
              onExitForceFullscreen={() => setIsFullscreenOverview(false)}
            />
          )}

          {/* VIEW 4: DEDICATED PROCESSES TABLE */}
          {currentView === 'processos' && (
            <ProcessListTable 
              onOpenNewProcessModal={() => setShowAdminFormModal(true)}
            />
          )}

          {/* VIEW 5: OPERATOR PANEL */}
          {currentView === 'operador' && (
            <OperatorPanel />
          )}

          {/* VIEW 6: ADMIN PANEL */}
          {currentView === 'admin' && (
            <AdminPanel />
          )}

        </main>
      </div>

      {/* Global Modals & Drawers */}
      <ProcessDetailModal />
      <StageDetailDrawer />
      <ExportReportModal 
        isOpen={isExportModalOpen} 
        onClose={() => setIsExportModalOpen(false)} 
      />
      <SupabaseSetupModal 
        isOpen={isSupabaseModalOpen} 
        onClose={() => setIsSupabaseModalOpen(false)} 
      />
      <SecretariatAccessModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
      />
      <GoogleSheetsSyncModal
        isOpen={isGoogleSheetsModalOpen}
        onClose={() => setIsGoogleSheetsModalOpen(false)}
        onActiveCountChange={(count, syncing) => {
          setConnectedSheetsCount(count);
          setIsSyncingSheets(syncing);
        }}
      />

    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <DashboardContent />
    </AppProvider>
  );
}

export default App;
