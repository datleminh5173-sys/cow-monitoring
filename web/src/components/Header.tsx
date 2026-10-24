import { useState, useRef, useEffect } from 'react';
import { Menu, Settings, Bell, User, X, Check, Shield, Play } from 'lucide-react';

interface HeaderProps {
  onToggleMenu: () => void;
  isMenuOpen: boolean;
  onOpenIntro?: () => void;
}

export default function Header({ onToggleMenu, isMenuOpen, onOpenIntro }: HeaderProps) {
  const [activePopup, setActivePopup] = useState<'settings' | 'notifications' | 'user' | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Close popup when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setActivePopup(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const togglePopup = (type: 'settings' | 'notifications' | 'user') => {
    setActivePopup(prev => prev === type ? null : type);
  };

  return (
    <header className="h-14 bg-[#0e0e0e] border-b border-white/[0.08] px-4 flex items-center justify-between z-30 select-none shrink-0 relative">
      {/* LEFT: 3-Bar Hamburger Button + 2 Logos */}
      <div className="flex items-center gap-3">
        {/* Nút 3 gạch (Hamburger) để mở / đóng thanh menu bên trái */}
        <button
          onClick={onToggleMenu}
          className={`p-2.5 rounded-xl text-white transition-all cursor-pointer border-0 ${
            isMenuOpen
              ? 'bg-[#2a2a2a] shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Bật/Tắt thanh menu"
          aria-label="Menu"
        >
          <Menu className="w-4 h-4 text-white" />
        </button>

        {/* Logo 1: Sumo Robotics */}
        <div className="flex items-center gap-2 pl-1">
          <img
            src="/assets/logos/logo-yellow.png"
            alt="Sumo Robotics"
            className="h-7 w-auto object-contain"
          />
          <span className="hidden sm:inline-block text-[11px] font-mono font-bold text-neutral-300 tracking-wider">
            SUMO ROBOTICS
          </span>
        </div>

        {/* Subtle separator */}
        <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />

        {/* Logo 2: TH True Milk */}
        <div className="bg-white/95 rounded-lg px-2.5 py-1 flex items-center justify-center shadow-md">
          <img
            src="/assets/logos/th_milk_clean.png"
            alt="TH True Milk"
            className="h-5 w-auto object-contain"
          />
        </div>
      </div>

      {/* RIGHT: Nút Xem Intro + 3 Action Buttons (Bánh răng, Chuông thông báo, Tài khoản) */}
      <div className="flex items-center gap-2.5" ref={popupRef}>
        {/* Nút Xem Lại Intro (luôn mở lại được intro ngay cả khi đã tick không hiển thị lại) */}
        {onOpenIntro && (
          <button
            onClick={onOpenIntro}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181818] hover:bg-[#242424] text-neutral-300 hover:text-white border border-white/10 hover:border-white/25 transition-all text-xs font-mono shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            title="Xem lại màn giới thiệu hoạt hình AI đàn bò"
          >
            <Play className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="hidden sm:inline font-bold tracking-wider text-[11px]">XEM INTRO</span>
          </button>
        )}

        {/* 1. Nút Bánh Răng (Cài đặt) */}
        <button
          onClick={() => togglePopup('settings')}
          className={`p-2.5 rounded-xl text-white transition-all cursor-pointer border-0 ${
            activePopup === 'settings'
              ? 'bg-[#2a2a2a] shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Cài đặt hệ thống"
          aria-label="Cài đặt"
        >
          <Settings className="w-4 h-4 text-white" />
        </button>

        {/* 2. Nút Chuông Thông Báo */}
        <div className="relative">
          <button
            onClick={() => togglePopup('notifications')}
            className={`p-2.5 rounded-xl text-white transition-all cursor-pointer border-0 relative ${
              activePopup === 'notifications'
                ? 'bg-[#2a2a2a] shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
                : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
            }`}
            title="Thông báo chuồng trại"
            aria-label="Thông báo"
          >
            <Bell className="w-4 h-4 text-white" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white" />
          </button>
        </div>

        {/* 3. Nút Tài Khoản Hình Người */}
        <button
          onClick={() => togglePopup('user')}
          className={`p-2.5 rounded-xl text-white transition-all cursor-pointer border-0 ${
            activePopup === 'user'
              ? 'bg-[#2a2a2a] shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Tài khoản kỹ thuật viên"
          aria-label="Tài khoản"
        >
          <User className="w-4 h-4 text-white" />
        </button>

        {/* ================= POPUPS / DROPDOWNS (TỐI GIẢN XÁM ĐEN TRẮNG) ================= */}
        {/* Settings Popup */}
        {activePopup === 'settings' && (
          <div className="absolute right-4 top-14 w-72 bg-[#141414] border border-white/10 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.9)] p-3.5 z-50 text-xs text-neutral-300 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="font-bold text-white uppercase text-[11px] tracking-wider">Cài Đặt Hệ Thống</span>
              <button onClick={() => setActivePopup(null)} className="text-neutral-400 hover:text-white p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1">
                <span>Chế độ luồng RTSP</span>
                <span className="font-mono text-white bg-white/10 px-2 py-0.5 rounded text-[10px]">1080p FHD</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>Tần số cập nhật dữ liệu</span>
                <span className="font-mono text-white bg-white/10 px-2 py-0.5 rounded text-[10px]">1000ms</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span>Cảnh báo âm thanh</span>
                <span className="flex items-center gap-1 text-white">
                  <Check className="w-3 h-3" /> Đang bật
                </span>
              </div>

              {/* Replay Intro Option in Settings */}
              {onOpenIntro && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    onClick={() => {
                      setActivePopup(null);
                      onOpenIntro();
                    }}
                    className="w-full py-2 px-2.5 rounded-lg bg-[#202022] hover:bg-[#2b2b2e] text-white flex items-center justify-between text-[11px] font-mono cursor-pointer transition-colors border border-white/10 hover:border-white/20"
                  >
                    <span className="flex items-center gap-1.5 font-bold">
                      <Play className="w-3 h-3 text-amber-400 fill-amber-400" /> Phát lại Intro giới thiệu
                    </span>
                    <span className="text-neutral-400 text-[10px]">2D Storyboard</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Notifications Popup */}
        {activePopup === 'notifications' && (
          <div className="absolute right-4 top-14 w-80 bg-[#141414] border border-white/10 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.9)] p-3.5 z-50 text-xs space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="font-bold text-white uppercase text-[11px] tracking-wider">Thông Báo Chuồng</span>
              <button onClick={() => setActivePopup(null)} className="text-neutral-400 hover:text-white p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              <div className="p-2.5 rounded-lg bg-[#1c1c1c] text-neutral-200 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-white">
                  <span>CAM 2 · CỔNG TÁCH ĐÀN</span>
                  <span className="text-neutral-400">2 phút trước</span>
                </div>
                <div className="text-[11px] text-neutral-300">Bò #VN-0842 phát hiện dáng đi gù lưng (điểm 3.8)</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#1c1c1c] text-neutral-200 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                  <span>CAM 1 · MÁNG CỎ TMR</span>
                  <span>14 phút trước</span>
                </div>
                <div className="text-[11px] text-neutral-300">Mức cỏ còn 4.2cm, tự động điều phối xe rải cỏ</div>
              </div>
            </div>
          </div>
        )}

        {/* User Account Popup */}
        {activePopup === 'user' && (
          <div className="absolute right-4 top-14 w-64 bg-[#141414] border border-white/10 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.9)] p-3.5 z-50 text-xs text-neutral-300 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="font-bold text-white uppercase text-[11px] tracking-wider">Tài Khoản Kỹ Thuật</span>
              <button onClick={() => setActivePopup(null)} className="text-neutral-400 hover:text-white p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1 py-1">
              <div className="font-bold text-white">Kỹ Sư Trực Vận Hành</div>
              <div className="text-[10px] font-mono text-neutral-400">trangtrai_nghiadan@thmilk.vn</div>
              <div className="text-[10px] text-neutral-300 pt-1 flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-white" /> Quyền truy cập: Quản trị viên
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
