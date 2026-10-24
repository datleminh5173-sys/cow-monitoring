import { useState, useCallback, useRef } from 'react';
import Header from './components/Header';
import SidebarDrawer, { MainNavView } from './components/SidebarDrawer';
import BarnOverview from './components/BarnOverview';
import VideoWallView from './components/VideoWallView';
import DraftingGateView from './components/DraftingGateView';
import VetCommandView from './components/VetCommandView';
import CalfBarnView from './components/CalfBarnView';
import CowProfileView from './components/CowProfileView';
import FeedingAGVView from './components/FeedingAGVView';
import SmartCoolingView from './components/SmartCoolingView';
import CameraSetupView from './components/CameraSetupView';
import DeviceManagerView from './components/DeviceManagerView';
import AddDeviceModal from './components/AddDeviceModal';
import IntroScreen from './components/IntroScreen';
import PlcTicker from './components/PlcTicker';
import { initialDevices, initialAlerts } from './data/mockData';
import { Device, CowAlert } from './types';
import { CheckCircle2 } from 'lucide-react';

export default function App() {
  // Intro Screen on initial startup (skipped if ?nointro is present or user checked "Không hiển thị lại Intro")
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).has('nointro')) return false;
      return localStorage.getItem('skip_cow_intro') !== 'true';
    }
    return true;
  });

  // Left Sidebar Menu state (toggled by top-left 3-bar hamburger button, open by default on desktop)
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(true);

  // Active Main Navigation: default is 'overview' (Tổng Quát)
  const [activeView, setActiveView] = useState<MainNavView>('overview');

  // Currently focused cow ID for Tra Cứu Thẻ Tai
  const [selectedCowId, setSelectedCowId] = useState<string>('VN-8842');

  // Shared Data States: Devices & Cow Alerts
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [alerts, setAlerts] = useState<CowAlert[]>(initialAlerts);
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState<boolean>(false);

  // Toast notification state for live PLC / dispatch actions
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 4500);
  }, []);

  // Update Cow Alert (e.g. treated or acknowledged)
  const handleUpdateAlert = (updatedAlert: CowAlert) => {
    setAlerts(prev => prev.map(a => a.id === updatedAlert.id ? updatedAlert : a));
  };

  // Add Device
  const handleAddDevice = (newDevice: Device) => {
    setDevices(prev => [newDevice, ...prev]);
    showToast(`✓ Đã thêm thiết bị mới: ${newDevice.name} (${newDevice.ipAddress})`);
  };

  // Delete Device
  const handleDeleteDevice = (deviceId: string) => {
    setDevices(prev => prev.filter(d => d.id !== deviceId));
    showToast(`🗑️ Đã xóa thiết bị ID ${deviceId}`);
  };

  const criticalAlertsCount = alerts.filter(a => a.severity === 'critical' && a.status !== 'treated').length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#07090e] text-[#f5f5f5] overflow-hidden select-none relative font-sans">
      
      {/* 🎬 1. Intro Screen */}
      {isIntroActive && (
        <IntroScreen onComplete={() => setIsIntroActive(false)} />
      )}

      {/* 🔝 2. Header Thanh Trên */}
      <Header
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        isMenuOpen={isMenuOpen}
        onOpenIntro={() => setIsIntroActive(true)}
      />

      {/* 🖥️ 3. Vùng Làm Việc Chính kèm Thanh Menu Bên Trái */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* 🧭 Thanh Menu Bên Trái (Nhấn nút 3 gạch ở thanh trên để đóng/mở) */}
        <SidebarDrawer
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          activeView={activeView}
          onSelectView={(view) => setActiveView(view)}
          alertsCount={criticalAlertsCount}
        />

        {/* Khu vực hiển thị trung tâm tương ứng với từng view */}
        <main className="flex-1 flex flex-col overflow-hidden relative min-w-0 bg-[#07090e]">
          
          <div className="flex-1 flex overflow-hidden relative min-w-0">
            {/* GROUP 1: VẬN HÀNH TRẠI */}
            {activeView === 'overview' && (
              <BarnOverview />
            )}

            {activeView === 'video_wall' && (
              <VideoWallView 
                devices={devices} 
                onDispatchAction={showToast} 
              />
            )}

            {activeView === 'drafting_gate' && (
              <DraftingGateView 
                alerts={alerts} 
                onDispatchAction={showToast} 
              />
            )}

            {/* GROUP 2: SỨC KHỎE & AI CHUYÊN SÂU */}
            {activeView === 'vet_command' && (
              <VetCommandView 
                alerts={alerts} 
                onUpdateAlert={handleUpdateAlert}
                onDispatchAction={showToast} 
              />
            )}

            {activeView === 'calf_barn' && (
              <CalfBarnView 
                onDispatchAction={showToast} 
              />
            )}

            {activeView === 'cow_profile' && (
              <CowProfileView 
                alerts={alerts}
                onDispatchAction={showToast}
                onNavigateToView={(view) => setActiveView(view)}
                selectedCowId={selectedCowId}
                onSelectCowId={setSelectedCowId}
              />
            )}

            {/* GROUP 3: TỰ ĐỘNG HÓA & MÔI TRƯỜNG */}
            {activeView === 'feeding_agv' && (
              <FeedingAGVView 
                onDispatchAction={showToast} 
              />
            )}

            {activeView === 'smart_cooling' && (
              <SmartCoolingView 
                onDispatchAction={showToast} 
              />
            )}

            {/* GROUP 4: HỆ THỐNG */}
            {(activeView === 'camera_setup' || activeView === 'cam_setup') && (
              <CameraSetupView 
                onBackToOverview={() => setActiveView('overview')} 
              />
            )}

            {activeView === 'device_manager' && (
              <DeviceManagerView 
                devices={devices}
                onOpenAddDevice={() => setIsAddDeviceOpen(true)}
                onSelectCameraToView={() => setActiveView('video_wall')}
                onDispatchAction={showToast}
                onDeleteDevice={handleDeleteDevice}
              />
            )}
          </div>

          {/* 📡 4. Bottom Real-time PLC Telemetry Ticker */}
          <PlcTicker />

        </main>
      </div>

      {/* 🔔 Floating Action Toast Pill */}
      {toastMessage && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 max-w-2xl px-4 py-2.5 rounded-xl bg-[#141824]/95 backdrop-blur-md border border-amber-500/50 text-white text-xs shadow-[0_10px_35px_rgba(0,0,0,0.85)] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-mono text-neutral-200 leading-snug">{toastMessage}</span>
        </div>
      )}

      {/* ➕ Modal Thêm Thiết Bị Mới */}
      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        onAddDevice={handleAddDevice}
      />

    </div>
  );
}
