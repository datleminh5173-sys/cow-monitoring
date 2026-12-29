import { useState, useCallback, useRef, useEffect, lazy, Suspense } from 'react';
import Header from './components/Header';
import SidebarDrawer, { MainNavView } from './components/SidebarDrawer';
import OverviewView from './components/OverviewView';
import LoginScreen from './components/LoginScreen';
import MobileBottomNav from './components/MobileBottomNav';

// Lazy-load secondary heavy views & modals to speed up initial load
const BarnOverview = lazy(() => import('./components/BarnOverview'));
const VideoWallView = lazy(() => import('./components/VideoWallView'));
const BarnMistingCamView = lazy(() => import('./components/BarnMistingCamView'));
const CorridorAiCamView = lazy(() => import('./components/CorridorAiCamView'));
const CameraSetupView = lazy(() => import('./components/CameraSetupView'));
const CowHealthView = lazy(() => import('./components/CowHealthView'));
const AdminPortalView = lazy(() => import('./components/AdminPortalView'));
const AdminLiveStudioView = lazy(() => import('./components/AdminLiveStudioView'));
const AddDeviceModal = lazy(() => import('./components/AddDeviceModal'));
const IntroScreen = lazy(() => import('./components/IntroScreen'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const ReIdIdentifyModal = lazy(() => import('./components/ReIdIdentifyModal'));

import { initialDevices, initialAlerts } from './data/mockData';
import { Device, CowAlert } from './types';
import { CheckCircle2 } from 'lucide-react';
import { syncService, RemoteCommand } from './lib/syncService';
import { getStoredAuth, logout, AuthState, AUTH_CHANGED_EVENT } from './lib/authStore';

export default function App() {
  // Trạng thái Đăng Nhập Tài Khoản (admin / Sumo@123)
  const [authState, setAuthState] = useState<AuthState>(() => getStoredAuth());

  // Đồng bộ trạng thái đăng nhập liên tab & sự kiện nội bộ
  useEffect(() => {
    const handleAuthChange = () => {
      setAuthState(getStoredAuth());
    };
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
    window.addEventListener('storage', handleAuthChange);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setAuthState({ isAuthenticated: false, user: null });
    showToast('👋 Đã đăng xuất an toàn khỏi hệ thống!');
  };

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
      if (v === 'video_wall_barn') return 'video_wall_barn';
      if (v === 'video_wall_corridor') return 'video_wall_corridor';
      if (v === 'camera_setup' || v === 'cameras') return 'camera_setup';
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
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [isReIdModalOpen, setIsReIdModalOpen] = useState<boolean>(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  // Lắng nghe sự kiện cài đặt PWA (Android / Chrome / Edge)
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onInstalled = () => setDeferredInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('Đã cài đặt Cow IOC về màn hình chính!');
    }
    setDeferredInstallPrompt(null);
  };

  // Phím tắt toàn cục Ctrl+K / Cmd+K mở Command Palette tìm nhanh bò / camera / bản đồ
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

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

  // 🔒 NẾU CHƯA ĐĂNG NHẬP: HIỂN THỊ MÀN HÌNH ĐĂNG NHẬP (TÀI KHOẢN: admin / Sumo@123)
  if (!authState.isAuthenticated) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setAuthState({ isAuthenticated: true, user });
          showToast(`👋 Chào mừng Quản trị viên [${user.username}] đã đăng nhập thành công!`);
        }}
      />
    );
  }

  // Nếu đang ở chế độ Admin Live Studio (Sumo Admin Tool riêng biệt)
  if (isAdminStudio) {
    return (
      <Suspense fallback={<div className="h-[100dvh] w-screen flex items-center justify-center bg-[#121212] text-neutral-400 text-xs font-mono">Đang tải Admin Live Studio...</div>}>
        <AdminLiveStudioView
          onDispatchAction={showToast}
          onBackToClientWeb={() => {
            setIsAdminStudio(false);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('admin');
              url.searchParams.delete('studio');
              window.history.replaceState({}, '', url.toString());
            }
          }}
          onNavigateToView={(view: MainNavView) => {
            setIsAdminStudio(false);
            handleSelectView(view);
          }}
        />
      </Suspense>
    );
  }

  const viewFallback = (
    <div className={`flex-1 flex items-center justify-center text-xs font-mono ${theme === 'light' ? 'text-slate-500' : 'text-neutral-400'}`}>
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
        <span>Đang tải module...</span>
      </div>
    </div>
  );

  return (
    <div className={`h-[100dvh] w-screen flex flex-col ${theme === 'light' ? 'theme-light bg-[#f1f5f9] text-[#0f172a]' : 'theme-dark bg-[#121212] text-neutral-100'} overflow-hidden select-none relative font-sans`}>
      
      {/* 🎬 1. Intro Screen */}
      {isIntroActive && (
        <Suspense fallback={null}>
          <IntroScreen onComplete={() => setIsIntroActive(false)} />
        </Suspense>
      )}

      {/* 🔝 2. Header Thanh Trên */}
      <Header
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        theme={theme}
        onToggleTheme={toggleTheme}
        isMenuOpen={isMenuOpen}
        onOpenIntro={() => setIsIntroActive(true)}
        onNavigateToView={handleSelectView}
        authUser={authState.user}
        onLogout={handleLogout}
        onOpenCommandPalette={() => setIsCommandOpen(true)}
        onOpenReIdModal={() => setIsReIdModalOpen(true)}
        canInstallPwa={Boolean(deferredInstallPrompt)}
        onInstallPwa={handleInstallPwa}
      />

      {/* 🖥️ 3. Vùng Làm Việc Chính kèm Thanh Menu Bên Trái */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* 🧭 Thanh Menu Bên Trái (Nhấn nút Thu gọn ở dưới để thu vô/mở ra) */}
        <SidebarDrawer
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          onToggleCollapse={() => setIsMenuOpen((prev) => !prev)}
          activeView={activeView}
          onSelectView={handleSelectView}
          alertsCount={criticalAlertsCount}
          theme={theme}
        />

        {/* Khu vực hiển thị trung tâm tương ứng với từng view */}
        <main className={`flex-1 flex flex-col overflow-hidden relative min-w-0 ${theme === 'light' ? 'bg-[#f0f2f5]' : 'bg-[#121212]'}`}>
          
          <div className="flex-1 flex overflow-hidden relative min-w-0">
            <Suspense fallback={viewFallback}>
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

            {activeView === 'video_wall_barn' && (
              <BarnMistingCamView
                theme={theme}
                onDispatchAction={showToast}
              />
            )}

            {activeView === 'video_wall_corridor' && (
              <CorridorAiCamView
                theme={theme}
                onDispatchAction={showToast}
                onSelectCow={(cowId) => {
                  setSelectedCowId(cowId);
                  handleSelectView('cow_health');
                }}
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
            </Suspense>

          </div>
        </main>
      </div>

      {/* 📱 Mobile Bottom Navigation Bar (chỉ hiện trên màn hình < md) */}
      <MobileBottomNav
        activeView={activeView}
        onSelectView={handleSelectView}
        alertsCount={criticalAlertsCount}
        theme={theme}
      />

      {/* 🔔 Floating Action Toast Pill */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-12 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] md:max-w-2xl px-4 py-2.5 rounded-xl bg-[#181818]/95 backdrop-blur-md border border-[#333333] text-white text-xs shadow-[0_10px_35px_rgba(0,0,0,0.85)] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-mono text-neutral-200 leading-snug">{toastMessage}</span>
        </div>
      )}

      {/* ➕ Modal Thêm Thiết Bị Mới */}
      {isAddDeviceOpen && (
        <Suspense fallback={null}>
          <AddDeviceModal
            isOpen={isAddDeviceOpen}
            onClose={() => setIsAddDeviceOpen(false)}
            onAddDevice={handleAddDevice}
          />
        </Suspense>
      )}

      {/* 🔎 Corso-style Command Palette (Ctrl+K) */}
      {isCommandOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            isOpen={isCommandOpen}
            onClose={() => setIsCommandOpen(false)}
            onSelectView={handleSelectView}
            onSelectCow={(cowId) => setSelectedCowId(cowId)}
            onDispatchToast={showToast}
            theme={theme}
          />
        </Suspense>
      )}

      {/* 🧬 Real YOLO26s Coat-Pattern Re-ID Modal */}
      {isReIdModalOpen && (
        <Suspense fallback={null}>
          <ReIdIdentifyModal
            isOpen={isReIdModalOpen}
            onClose={() => setIsReIdModalOpen(false)}
            onOpenCowProfile={(cowId) => {
              setSelectedCowId(cowId);
              handleSelectView('cow_health');
            }}
            onDispatchToast={showToast}
            theme={theme}
          />
        </Suspense>
      )}

      
    </div>
  );
}
