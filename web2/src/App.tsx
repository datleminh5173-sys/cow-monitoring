import { useState, useCallback, useRef, useEffect } from 'react';
import Header from './components/Header';
import SidebarDrawer, { MainNavView } from './components/SidebarDrawer';
import OverviewView from './components/OverviewView';
import BarnOverview from './components/BarnOverview';
import VideoWallView from './components/VideoWallView';
import CameraSetupView from './components/CameraSetupView';
import CowHealthView from './components/CowHealthView';
import AdminPortalView from './components/AdminPortalView';
import AdminLiveStudioView from './components/AdminLiveStudioView';
import AddDeviceModal from './components/AddDeviceModal';
import IntroScreen from './components/IntroScreen';

import { initialDevices, initialAlerts } from './data/mockData';
import { Device, CowAlert } from './types';
import { CheckCircle2 } from 'lucide-react';
import { syncService, RemoteCommand } from './lib/syncService';

export default function App() {
  // Chế độ Admin Live Studio (Sumo Admin Tool điều khiển Web Khách)
  const [isAdminStudio, setIsAdminStudio] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      const s = new URLSearchParams(window.location.search);
      if (p === '/admin' || p.startsWith('/admin') || s.has('admin') || s.get('view') === 'admin_studio' || s.has('studio')) {
        return true;
      }
    }
    return false;
  });

  // Màn hình Intro: Mặc định tắt để vào thẳng Dashboard ngay lập tức
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('intro')) return true;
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
  const [activeView, setActiveView] = useState<MainNavView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v === 'admin' || v === 'admin_portal') return 'admin_portal';
      if (v === 'health' || v === 'cow_health') return 'cow_health';
      if (v === 'housing' || v === 'housing_barn') return 'housing_barn';
      if (v === 'milking' || v === 'milking_barn') return 'milking_barn';
      if (v === 'video' || v === 'video_wall') return 'video_wall';
    }
    return 'overview';
  });

  // Đồng bộ URL parameter khi chuyển view
  const handleSelectView = (view: MainNavView) => {
    if (view === 'admin_studio') {
      setIsAdminStudio(true);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('admin', '1');
        window.history.replaceState({}, '', url.toString());
      }
      return;
    }
    setActiveView(view);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (view === 'admin_portal') {
        url.searchParams.set('view', 'admin');
      } else if (view === 'overview') {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', view);
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Currently focused cow ID for Tra Cứu Thẻ Tai
  const [selectedCowId, setSelectedCowId] = useState<string>('VN-8842');

  // Shared Data States: Devices & Cow Alerts
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [alerts, setAlerts] = useState<CowAlert[]>(initialAlerts);
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState<boolean>(false);

  // ☀️ / 🌙 Chế độ Sáng / Tối (Light / Dark mode)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlTheme = urlParams.get('theme');
      if (urlTheme === 'light' || urlTheme === 'dark') return urlTheme;
      const saved = localStorage.getItem('theme_mode');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'light';
  });

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('theme_mode', next);
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (theme === 'light') {
        document.documentElement.classList.add('theme-light');
      } else {
        document.documentElement.classList.remove('theme-light');
      }
    }
  }, [theme]);



  // Toast notification state for automated dispatch actions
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

  // Lắng nghe lệnh điều khiển từ xa từ Sumo Admin Web
  useEffect(() => {
    const unsub = syncService.onCommand((cmd: RemoteCommand) => {
      if (cmd.type === 'INTRO') {
        setIsIntroActive(true);
        showToast('🎬 Lệnh Admin: Phát phim Intro giới thiệu');
      } else if (cmd.type === 'NAVIGATE' && cmd.payload?.view) {
        handleSelectView(cmd.payload.view);
        if (cmd.payload.camId && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cow_select_camera', { detail: cmd.payload }));
        }
        showToast(`🔄 Lệnh Admin: Chuyển trạm sang [${cmd.payload.title || cmd.payload.view}]`);
      } else if (cmd.type === 'SELECT_CAMERA' && cmd.payload?.camId) {
        if (cmd.payload.barnType === 'milking') {
          handleSelectView('milking_barn');
        } else if (cmd.payload.barnType === 'housing') {
          handleSelectView('housing_barn');
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cow_select_camera', {
            detail: cmd.payload
          }));
        }
        showToast(`📡 Lệnh Admin: Ép phát trực tiếp [${cmd.payload.camId}]${cmd.payload.zone ? ` · ${cmd.payload.zone}` : ''}`);
      } else if (cmd.type === 'SELECT_COW' && cmd.payload?.cowId) {
        setSelectedCowId(cmd.payload.cowId);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cow_select_camera', {
            detail: {
              cowId: cmd.payload.cowId,
              camId: cmd.payload.camId,
              barnType: cmd.payload.barnType
            }
          }));
        }
        showToast(`🎯 Lệnh Admin: Đang soi tiêu điểm bò [${cmd.payload.cowId}]`);
      } else if (cmd.type === 'TRIGGER_ALERT' && cmd.payload?.title) {
        showToast(`🚨 ${cmd.payload.title}`);
      }
    });
    return () => { unsub(); };
  }, [showToast]);

  const criticalAlertsCount = alerts.filter(a => a.severity === 'critical' && a.status !== 'treated').length;

  // Nếu đang ở chế độ Admin Live Studio (Sumo Admin Tool riêng biệt)
  if (isAdminStudio) {
    return (
      <AdminLiveStudioView
        onDispatchAction={showToast}
      />
    );
  }

  return (
    <div className={`h-screen w-screen flex flex-col ${theme === 'light' ? 'theme-light bg-[#f1f5f9] text-[#0f172a]' : 'theme-dark bg-[#07090e] text-[#f5f5f5]'} overflow-hidden select-none relative font-sans`}>
      
      {/* 🎬 1. Intro Screen */}
      {isIntroActive && (
        <IntroScreen onComplete={() => setIsIntroActive(false)} />
      )}

      {/* 🔝 2. Header Thanh Trên */}
      <Header
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        theme={theme}
        onToggleTheme={toggleTheme}
        isMenuOpen={isMenuOpen}
        onOpenIntro={() => setIsIntroActive(true)}
        onNavigateToView={handleSelectView}
      />

      {/* 🖥️ 3. Vùng Làm Việc Chính kèm Thanh Menu Bên Trái */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* 🧭 Thanh Menu Bên Trái (Nhấn nút 3 gạch ở thanh trên để đóng/mở) */}
        <SidebarDrawer
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          activeView={activeView}
          onSelectView={handleSelectView}
          alertsCount={criticalAlertsCount}
          theme={theme}
        />

        {/* Khu vực hiển thị trung tâm tương ứng với từng view */}
        <main className={`flex-1 flex flex-col overflow-hidden relative min-w-0 ${theme === 'light' ? 'bg-[#f0f2f5]' : 'bg-[#07090e]'}`}>
          
          <div className="flex-1 flex overflow-hidden relative min-w-0">
            {/* GROUP 1: VẬN HÀNH TRẠI */}
            {activeView === 'overview' && (
              <OverviewView
                alerts={alerts}
                devices={devices}
                onNavigateToTab={(tab) => {
                  if (tab === 'milking' || tab === 'milking_barn') setActiveView('milking_barn');
                  else if (tab === 'housing' || tab === 'housing_barn' || tab === 'barn_166m' || tab === 'feeding' || tab === 'barn_overview') setActiveView('housing_barn');
                  else if (tab === 'videowall' || tab === 'video_wall') setActiveView('video_wall');
                  else if (tab === 'vet' || tab === 'vet_command' || tab === 'cow' || tab === 'cows' || tab === 'cow_profile' || tab === 'cow_health') setActiveView('cow_health');
                  else setActiveView(tab);
                }}
                onDispatchAction={showToast}
                theme={theme}
              />
            )}

            {activeView === 'housing_barn' && (
              <BarnOverview initialType="housing" lockType={true} theme={theme} />
            )}

            {activeView === 'milking_barn' && (
              <BarnOverview initialType="milking" lockType={true} theme={theme} />
            )}

            {activeView === 'video_wall' && (
              <VideoWallView 
                devices={devices} 
                onDispatchAction={showToast} 
                theme={theme}
              />
            )}

            {/* HỒ SƠ SỨC KHỎE (TRA CỨU BỆNH THEO MÃ BÒ ĐƠN GIẢN, TRỰC QUAN) */}
            {(activeView === 'cow_health' || activeView === 'cow_profile' || activeView === 'vet_command') && (
              <CowHealthView
                alerts={alerts}
                selectedCowId={selectedCowId}
                onSelectCowId={setSelectedCowId}
                onDispatchAction={showToast}
                theme={theme}
              />
            )}

            {activeView === 'admin_portal' && (
              <AdminPortalView 
                onDispatchAction={showToast} 
                theme={theme}
              />
            )}

            {/* GROUP 4: HỆ THỐNG */}
            {(activeView === 'camera_setup' || activeView === 'cam_setup') && (
              <CameraSetupView 
                onBackToOverview={() => setActiveView('overview')} 
                theme={theme}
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
