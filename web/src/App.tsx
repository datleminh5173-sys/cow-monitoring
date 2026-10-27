import { useState, useCallback, useRef } from 'react';
import Header from './components/Header';
import SidebarDrawer, { MainNavView } from './components/SidebarDrawer';
import OverviewView from './components/OverviewView';
import BarnOverview from './components/BarnOverview';
import VideoWallView from './components/VideoWallView';
import CameraSetupView from './components/CameraSetupView';
import DeviceManagerView from './components/DeviceManagerView';
import AddDeviceModal from './components/AddDeviceModal';
import IntroScreen from './components/IntroScreen';
import PlcTicker from './components/PlcTicker';
import { initialDevices, initialAlerts } from './data/mockData';
import { Device, CowAlert } from './types';
import { CheckCircle2 } from 'lucide-react';

export default function App() {
  // Intro Screen off by default to enter Dashboard immediately
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).has('intro')) return true;
      return false;
    }
    return false;
  });

  // Left Sidebar Menu state (open by default on desktop >= 1024px, closed on tablet/mobile)
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });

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
        onNavigateToView={(view) => setActiveView(view)}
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
              <OverviewView
                alerts={alerts}
                devices={devices}
                onNavigateToTab={(tab) => {
                  if (tab === 'milking' || tab === 'milking_barn') setActiveView('milking_barn');
                  else if (tab === 'housing' || tab === 'housing_barn' || tab === 'barn_166m' || tab === 'cows' || tab === 'feeding' || tab === 'barn_overview') setActiveView('housing_barn');
                  else if (tab === 'videowall' || tab === 'video_wall') setActiveView('video_wall');
                  else setActiveView(tab);
                }}
                onDispatchAction={showToast}
              />
            )}

            {activeView === 'housing_barn' && (
              <BarnOverview initialType="housing" lockType={true} />
            )}

            {activeView === 'milking_barn' && (
              <BarnOverview initialType="milking" lockType={true} />
            )}

            {activeView === 'video_wall' && (
              <VideoWallView 
                devices={devices} 
                onDispatchAction={showToast} 
              />
            )}

            {/* GROUP 2: HỆ THỐNG */}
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
