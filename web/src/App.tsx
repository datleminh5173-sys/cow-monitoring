import { useState } from 'react';
import Header from './components/Header';
import SidebarDrawer, { MainNavView } from './components/SidebarDrawer';
import BarnOverview from './components/BarnOverview';
import CameraSetupView from './components/CameraSetupView';
import IntroScreen from './components/IntroScreen';

export default function App() {
  // Intro Screen on initial startup (skipped if ?nointro is present or user checked "Không hiển thị lại Intro")
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).has('nointro')) return false;
      return localStorage.getItem('skip_cow_intro') !== 'true';
    }
    return true;
  });

  // Left Sidebar Menu state (toggled by top-left 3-bar hamburger button, open by default)
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(true);

  // Active Main Navigation: 'overview' (Tổng quát) | 'cam_setup' (Setup Cam / Cài đặt Camera)
  const [activeView, setActiveView] = useState<MainNavView>('overview');

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0a0a0a] text-[#f5f5f5] overflow-hidden select-none relative font-sans">
      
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
          activeView={activeView}
          onSelectView={(view) => setActiveView(view)}
        />

        {/* Khu vực hiển thị trung tâm */}
        <main className="flex-1 flex overflow-hidden relative min-w-0">
          {activeView === 'overview' && <BarnOverview />}
          {activeView === 'cam_setup' && (
            <CameraSetupView onBackToOverview={() => setActiveView('overview')} />
          )}
        </main>
      </div>

    </div>
  );
}
