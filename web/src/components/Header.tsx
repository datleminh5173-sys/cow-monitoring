import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Settings,
  Bell,
  User,
  X,
  Check,
  Shield,
  Play,
  Sliders,
  Volume2,
  VolumeX,
  Eye,
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Trash2,
  CheckCheck,
  RefreshCw,
  Layers,
  Sparkles,
  Stethoscope,
  Briefcase,
  Cpu,
  Sun,
  Moon,
  LogOut,
  Search,
  Download
} from 'lucide-react';
import {
  AISettings,
  NotificationItem,
  UserShiftSession,
  getStoredAISettings,
  saveStoredAISettings,
  DEFAULT_AI_SETTINGS,
  getStoredNotifications,
  saveStoredNotifications,
  getStoredUserSession,
  saveStoredUserSession
} from '../lib/settingsStore';
import { AuthUser } from '../lib/authStore';

interface HeaderProps {
  onToggleMenu: () => void;
  isMenuOpen: boolean;
  onOpenIntro?: () => void;
  onNavigateToView?: (view: any) => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  authUser?: AuthUser | null;
  onLogout?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenReIdModal?: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
}

export default function Header({
  onToggleMenu,
  isMenuOpen,
  onOpenIntro,
  onNavigateToView,
  theme = 'dark',
  onToggleTheme,
  authUser,
  onLogout,
  onOpenCommandPalette,
  onOpenReIdModal,
  canInstallPwa = false,
  onInstallPwa,
}: HeaderProps) {
  const isLight = theme === 'light';
  const [activePopup, setActivePopup] = useState<'settings' | 'notifications' | 'user' | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Settings State
  const [aiSettings, setAiSettings] = useState<AISettings>(() => getStoredAISettings());
  const [settingsSavedToast, setSettingsSavedToast] = useState(false);

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => getStoredNotifications());
  const [notifFilter, setNotifFilter] = useState<'all' | 'critical' | 'warning' | 'unread'>('all');

  // User Shift Session State
  const [userSession, setUserSession] = useState<UserShiftSession>(() => getStoredUserSession());
  const [isEditingHandover, setIsEditingHandover] = useState(false);
  const [tempHandover, setTempHandover] = useState(userSession.handoverNote);
  const [handoverSavedToast, setHandoverSavedToast] = useState(false);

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

  // Setting update helper
  const handleUpdateSetting = <K extends keyof AISettings>(key: K, value: AISettings[K]) => {
    const updated = { ...aiSettings, [key]: value };
    setAiSettings(updated);
    saveStoredAISettings(updated);
    setSettingsSavedToast(true);
    setTimeout(() => setSettingsSavedToast(false), 1500);
  };

  const handleResetSettings = () => {
    setAiSettings(DEFAULT_AI_SETTINGS);
    saveStoredAISettings(DEFAULT_AI_SETTINGS);
    setSettingsSavedToast(true);
    setTimeout(() => setSettingsSavedToast(false), 1500);
  };

  // Notification actions
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const filteredNotifications = notifications.filter(n => {
    if (notifFilter === 'critical') return n.severity === 'critical';
    if (notifFilter === 'warning') return n.severity === 'warning';
    if (notifFilter === 'unread') return !n.isRead;
    return true;
  });

  const handleMarkAllRead = () => {
    const updated = notifications.map(n => ({ ...n, isRead: true }));
    setNotifications(updated);
    saveStoredNotifications(updated);
  };

  const handleClearRead = () => {
    const updated = notifications.filter(n => !n.isRead);
    setNotifications(updated);
    saveStoredNotifications(updated);
  };

  const handleJumpToNotification = (item: NotificationItem) => {
    // Mark as read
    const updated = notifications.map(n => n.id === item.id ? { ...n, isRead: true } : n);
    setNotifications(updated);
    saveStoredNotifications(updated);

    // Close popup
    setActivePopup(null);

    // Navigate to target view
    const targetView = item.barnType === 'housing' ? 'housing_barn' : 'milking_barn';
    onNavigateToView?.(targetView);

    // Dispatch select camera event
    window.dispatchEvent(new CustomEvent('cow_select_camera', {
      detail: {
        camId: item.camId,
        cowId: item.cowId,
        barnType: item.barnType
      }
    }));
  };

  // Shift & Role Handlers
  const handleSelectShift = (shift: 'shift_1' | 'shift_2' | 'shift_3') => {
    const updated = { ...userSession, shift };
    setUserSession(updated);
    saveStoredUserSession(updated);
  };

  const handleSelectRole = (role: 'vet' | 'ai_engineer' | 'farm_manager') => {
    let operatorName = userSession.operatorName;
    if (role === 'vet' && !operatorName.startsWith('BS.')) {
      operatorName = 'BS. Nguyễn Văn Hùng';
    } else if (role === 'ai_engineer') {
      operatorName = 'KS. Trần Minh Đức (AI Vision)';
    } else if (role === 'farm_manager') {
      operatorName = 'QL. Lê Hoàng Nam (Trưởng Trại)';
    }
    const updated = { ...userSession, role, operatorName };
    setUserSession(updated);
    saveStoredUserSession(updated);
  };

  const handleSaveHandover = () => {
    const updated = { ...userSession, handoverNote: tempHandover };
    setUserSession(updated);
    saveStoredUserSession(updated);
    setIsEditingHandover(false);
    setHandoverSavedToast(true);
    setTimeout(() => setHandoverSavedToast(false), 2000);
  };

  return (
    <header className={`h-13 border-b px-3.5 flex items-center justify-between z-30 select-none shrink-0 relative ${isLight ? "bg-white border-slate-200 text-slate-800 shadow-2xs" : "bg-[#141414] border-[#262626] text-neutral-200"}`}>
      {/* LEFT: 3-Bar Hamburger Button + 2 Logos */}
      <div className="flex items-center gap-3">
        {/* Nút 3 gạch (Hamburger) để mở / đóng thanh menu bên trái */}
        <button
          onClick={onToggleMenu}
          className={`p-2.5 rounded-xl transition-all cursor-pointer border ${isMenuOpen
              ? (isLight ? 'bg-slate-200 text-slate-800 border-2 border-slate-300 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md')
              : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a] shadow-xs hover:-translate-y-0.5')
            }`}
          title="Bật/Tắt thanh menu"
          aria-label="Menu"
        >
          <Menu className={`w-4 h-4 ${isLight ? (isMenuOpen ? "text-slate-800" : "text-slate-700") : "text-white"}`} />
        </button>

        {/* Logo 1: Sumo Robotics */}
        <div
          onClick={() => onNavigateToView?.('overview')}
          className="flex items-center gap-2 pl-1 cursor-pointer hover:opacity-80 transition-opacity"
          title="Về Màn Hình Tổng Quan Điều Hành"
        >
          <img
            src="/assets/logos/logo-yellow.png"
            alt="Sumo Robotics"
            className="h-7 w-auto object-contain"
          />
          <span className={`hidden sm:inline-block text-xs font-semibold ${isLight ? "text-slate-700" : "text-neutral-300"}`}>
            Sumo Robotics
          </span>
        </div>

        {/* Subtle separator */}
        <div className={`h-5 w-[1px] ${isLight ? "bg-slate-300" : "bg-white/10"} hidden sm:block`} />

        {/* Logo 2: TH True Milk */}
        <div
          onClick={() => onNavigateToView?.('overview')}
          className="bg-white/95 rounded-lg px-2.5 py-1 flex items-center justify-center shadow-md cursor-pointer hover:opacity-85 transition-opacity"
          title="Về Màn Hình Tổng Quan TH True Milk"
        >
          <img
            src="/assets/logos/th_milk_clean.png"
            alt="TH True Milk"
            className="h-5 w-auto object-contain"
          />
        </div>
      </div>

      {/* CENTER: Corso-inspired Quick Search Pill (Ctrl+K) + Re-ID Status Item */}
      {onOpenCommandPalette && (
        <div className="hidden md:flex items-center gap-2.5 flex-1 max-w-md mx-4">
          <button
            onClick={onOpenCommandPalette}
            className={`w-full h-8 px-3 rounded-md border flex items-center justify-between gap-2 text-[12px] transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-500'
                : 'bg-[#1b1b1b] hover:bg-[#222222] border-[#2c2c2c] hover:border-[#3a3a3a] text-neutral-400'
            }`}
            title="Tìm nhanh mã bò, thẻ RFID, camera hoặc bản đồ (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Tìm mã bò, camera, khu vực...</span>
            </span>
            <kbd
              className={`px-1.5 py-0.5 rounded border text-[10px] font-mono tabular-nums shrink-0 ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-500'
                  : 'bg-[#141414] border-[#303030] text-neutral-400'
              }`}
            >
              Ctrl K
            </kbd>
          </button>
          <button
            onClick={() => (onOpenReIdModal ? onOpenReIdModal() : onNavigateToView?.('cow_health'))}
            className={`hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-[11px] font-mono tabular-nums shrink-0 transition-colors cursor-pointer ${
              isLight
                ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                : 'bg-[#1a2b22] hover:bg-[#21382c] border-[#274634] text-emerald-300'
            }`}
            title="Nhận diện vân bò & Đăng ký bò mới (YOLO26s Re-ID 256-D)"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Re-ID 256D</span>
          </button>
        </div>
      )}

      {/* RIGHT: Action Buttons (Tìm nhanh mobile, Cài PWA, Sáng/Tối, Bánh răng, Chuông, Tài khoản) */}
      <div className="flex items-center gap-1.5 sm:gap-2.5" ref={popupRef}>

        {/* Nút tìm nhanh gọn riêng cho Mobile */}
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className={`md:hidden p-2 rounded-lg border transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                : 'bg-[#1b1b1b] hover:bg-[#242424] border-[#2c2c2c] text-neutral-300'
            }`}
            title="Tìm mã bò, camera (Ctrl+K)"
            aria-label="Tìm nhanh"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        {/* Nút cài đặt PWA khi trình duyệt hỗ trợ */}
        {canInstallPwa && onInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className={`inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-lg border text-[11.5px] font-medium transition-colors cursor-pointer ${
              isLight
                ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-700'
                : 'bg-[#1a2b22] hover:bg-[#21382c] border-[#274634] text-emerald-300'
            }`}
            title="Cài đặt Cow IOC như ứng dụng"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cài App</span>
          </button>
        )}

        {/* 1. NÚT BÁNH RĂNG (CÀI ĐẶT THỊ GIÁC AI & HỆ THỐNG) */}
        {/* Nút chuyển đổi Theme Sáng / Tối */}
        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer shadow-sm ${isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a] shadow-xs'
              }`}
            title={theme === 'dark' ? "Chuyển sang Chế độ Sáng" : "Chuyển sang Chế độ Tối"}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        )}

        <button
          onClick={() => togglePopup('settings')}
          className={`p-2.5 rounded-xl transition-all cursor-pointer border ${activePopup === 'settings'
              ? (isLight ? 'bg-slate-200 text-slate-800 border-2 border-slate-300 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md')
              : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a] shadow-xs hover:-translate-y-0.5')
            }`}
          title="Cài đặt mô hình AI & Tham số hệ thống"
          aria-label="Cài đặt"
        >
          <Settings className={`w-4 h-4 ${isLight ? (activePopup === "settings" ? "text-slate-800" : "text-slate-700") : "text-white"}`} />
        </button>

        {/* 2. NÚT CHUÔNG THÔNG BÁO THỜI GIAN THỰC */}
        <div className="relative">
          <button
            onClick={() => togglePopup('notifications')}
            className={`p-2.5 rounded-xl transition-all cursor-pointer border relative ${activePopup === 'notifications'
                ? (isLight ? 'bg-slate-200 text-slate-800 border-2 border-slate-300 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md')
                : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a] shadow-xs hover:-translate-y-0.5')
              }`}
            title="Trung tâm cảnh báo chuồng trại thời gian thực"
            aria-label="Thông báo"
          >
            <Bell className={`w-4 h-4 ${isLight ? (activePopup === "notifications" ? "text-slate-800" : "text-slate-700") : "text-white"}`} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-[18px] h-[18px] rounded-full bg-white text-black text-[10px] font-mono font-black flex items-center justify-center border-2 border-[#0e0e0e] shadow-sm animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* 3. NÚT TÀI KHOẢN & CA TRỰC HÌNH NGƯỜI */}
        <button
          onClick={() => togglePopup('user')}
          className={`px-2.5 py-2 rounded-xl transition-all cursor-pointer border flex items-center gap-2 ${
            activePopup === 'user'
              ? (isLight ? 'bg-slate-200 text-slate-800 border-2 border-slate-300 shadow-xs' : 'bg-[#45454a] text-white border-2 border-[#71717a] shadow-md')
              : (isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a] shadow-xs hover:-translate-y-0.5')
          }`}
          title="Thông tin tài khoản & Bàn giao ca trực"
          aria-label="Tài khoản"
        >
          <div className="w-5 h-5 rounded-md bg-amber-400 text-black font-black text-[10px] flex items-center justify-center font-mono">
            {authUser?.username ? 'AD' : <User className="w-3.5 h-3.5" />}
          </div>
          <span className="hidden md:inline-block text-xs font-mono font-bold">
            {authUser?.username || 'admin'}
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse hidden sm:block" />
        </button>

        {/* ============================================================== */}
        {/* POPUP 1: CÀI ĐẶT THỊ GIÁC AI & HỆ THỐNG                       */}
        {/* ============================================================== */}
        {activePopup === 'settings' && (
          <div className={`absolute right-4 top-14 w-[380px] sm:w-[420px] rounded-2xl border-2 p-4 z-50 shadow-2xl max-h-[85vh] overflow-y-auto scrollbar-thin animate-fadeIn ${isLight ? "bg-white text-slate-800 border-slate-300" : "bg-[#141519] border-[#2e3037] text-white"}`}>

          {/* Header */}
          <div className={`flex items-center justify-between pb-3 border-b ${isLight ? "border-slate-200" : "border-[#666666]"}`}>
            <div className="flex items-center gap-2">
              <Sliders className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />
              <span className={`font-bold uppercase text-xs tracking-wider ${isLight ? "text-slate-900" : "text-white"}`}>Cài Đặt Thị Giác AI & Hệ Thống</span>
            </div>
            <button
              onClick={() => setActivePopup(null)}
              className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {settingsSavedToast && (
            <div className="my-2 p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono flex items-center gap-2 animate-fadeIn">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Đã lưu cấu hình tự động vào bộ nhớ hệ thống!</span>
            </div>
          )}

          <div className="space-y-4 py-2">

            {/* SECTION A: HIỂN THỊ LỚP PHỦ AI */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                1. Lớp Phủ Thị Giác AI Trên Video (Overlays)
              </div>

              <div className="bg-[#18181f] border border-white/10 rounded-xl p-2.5 space-y-2.5">
                {/* Bounding Box */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div>
                    <div className="font-bold text-white text-[11px] group-hover:text-emerald-400 transition-colors">
                      Khung Nhận Diện Bò (Bounding Box)
                    </div>
                    <div className="text-[10px] text-neutral-400">Khung viền tracking bám theo từng cá thể 24/7</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiSettings.showBoundingBoxes}
                    onChange={(e) => handleUpdateSetting('showBoundingBoxes', e.target.checked)}
                    className="w-4 h-4 accent-white rounded cursor-pointer"
                  />
                </label>

                <div className="h-[1px] bg-white/5" />

                {/* Skeleton Pose */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div>
                    <div className="font-bold text-white text-[11px] group-hover:text-emerald-400 transition-colors">
                      Khung Xương Dáng Đi (17 Khớp Pose)
                    </div>
                    <div className="text-[10px] text-neutral-400">Vẽ sơ đồ khớp chân móng chấm điểm Sprecher</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiSettings.showSkeletonPose}
                    onChange={(e) => handleUpdateSetting('showSkeletonPose', e.target.checked)}
                    className="w-4 h-4 accent-white rounded cursor-pointer"
                  />
                </label>

                <div className="h-[1px] bg-white/5" />

                {/* Ear-tag OCR */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div>
                    <div className="font-bold text-white text-[11px] group-hover:text-emerald-400 transition-colors">
                      Mã Số Thẻ Tai (Ear-Tag OCR) & Nhiệt Độ
                    </div>
                    <div className="text-[10px] text-neutral-400">Hiện số hiệu RFID và thân nhiệt động học trên đầu bò</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiSettings.showEarTagOcr}
                    onChange={(e) => handleUpdateSetting('showEarTagOcr', e.target.checked)}
                    className="w-4 h-4 accent-white rounded cursor-pointer"
                  />
                </label>

                <div className="h-[1px] bg-white/5" />

                {/* Confidence Score */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div>
                    <div className="font-bold text-white text-[11px] group-hover:text-emerald-400 transition-colors">
                      Độ Tin Cậy Mô Hình AI (% Confidence)
                    </div>
                    <div className="text-[10px] text-neutral-400">Hiển thị tỷ lệ chuẩn xác nhận dạng (VD: 98.4%)</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiSettings.showConfidenceScore}
                    onChange={(e) => handleUpdateSetting('showConfidenceScore', e.target.checked)}
                    className="w-4 h-4 accent-white rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* SECTION B: NGƯỠNG CẢNH BÁO LÂM SÀNG & HÀNH VI */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                2. Ngưỡng Cảnh Báo Lâm Sàng & Hành Vi
              </div>

              <div className="bg-[#18181f] border border-white/10 rounded-xl p-3 space-y-3 font-mono">
                {/* Sprecher threshold */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-300">Ngưỡng Báo Què (Sprecher Score):</span>
                    <strong className="text-white bg-white/10 px-2 py-0.5 rounded text-[10px]">
                      ≥ {aiSettings.sprecherThreshold.toFixed(1)} / 5.0
                    </strong>
                  </div>
                  <input
                    type="range"
                    min="2.0"
                    max="4.0"
                    step="0.1"
                    value={aiSettings.sprecherThreshold}
                    onChange={(e) => handleUpdateSetting('sprecherThreshold', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-white"
                  />
                  <div className="flex justify-between text-[9px] text-neutral-500">
                    <span>2.0 (Nhẹ)</span>
                    <span>3.0 (Chuẩn trang trại)</span>
                    <span>4.0 (Nghiêm trọng)</span>
                  </div>
                </div>

                <div className="h-[1px] bg-white/5" />

                {/* Thermal Fever Threshold */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-300">Ngưỡng Nghi Sốt Thân Nhiệt:</span>
                    <strong className="text-white bg-white/10 px-2 py-0.5 rounded text-[10px]">
                      ≥ {aiSettings.feverThreshold.toFixed(1)}°C
                    </strong>
                  </div>
                  <input
                    type="range"
                    min="38.5"
                    max="40.5"
                    step="0.1"
                    value={aiSettings.feverThreshold}
                    onChange={(e) => handleUpdateSetting('feverThreshold', parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-white"
                  />
                  <div className="flex justify-between text-[9px] text-neutral-500">
                    <span>38.5°C</span>
                    <span>39.5°C (Ngưỡng cảnh báo)</span>
                    <span>40.5°C (Sốt cao)</span>
                  </div>
                </div>

                <div className="h-[1px] bg-white/5" />

                {/* Estrus Sensitivity */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-neutral-300">Độ Nhạy Phát Hiện Động Dục (Nhảy Đè):</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['low', 'normal', 'high'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => handleUpdateSetting('estrusSensitivity', lvl)}
                        className={`py-1 rounded text-[10px] font-bold transition-all border cursor-pointer ${aiSettings.estrusSensitivity === lvl
                            ? 'bg-white text-black border-white'
                            : 'bg-[#121217] text-neutral-400 hover:text-white border-white/10'
                          }`}
                      >
                        {lvl === 'low' ? 'Thấp' : lvl === 'normal' ? 'Tiêu Chuẩn' : 'Độ Nhạy Cao'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION C: HỆ THỐNG, BĂNG THÔNG & ÂM THANH */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                3. Hạ Tầng Băng Thông & Âm Thanh Cảnh Báo
              </div>

              <div className="bg-[#18181f] border border-white/10 rounded-xl p-3 space-y-2.5">
                {/* Audio Buzzer */}
                <label className="flex items-center justify-between cursor-pointer group">
                  <div className="flex items-center gap-2">
                    {aiSettings.audioAlertEnabled ? (
                      <Volume2 className="w-4 h-4 text-white" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-neutral-500" />
                    )}
                    <div>
                      <div className="font-bold text-white text-[11px]">Âm Thanh Cảnh Báo Lâm Sàng</div>
                      <div className="text-[10px] text-neutral-400">Phát còi bíp khi AI phát hiện bò nguy cấp</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiSettings.audioAlertEnabled}
                    onChange={(e) => handleUpdateSetting('audioAlertEnabled', e.target.checked)}
                    className="w-4 h-4 accent-white rounded cursor-pointer"
                  />
                </label>

                <div className="h-[1px] bg-white/5" />

                {/* RTSP Stream Resolution */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-neutral-300">Độ Phân Giải Luồng RTSP Video:</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['1080p', '720p'] as const).map((q) => (
                      <button
                        key={q}
                        onClick={() => handleUpdateSetting('streamQuality', q)}
                        className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all border cursor-pointer ${aiSettings.streamQuality === q
                            ? 'bg-white text-black border-white shadow-sm'
                            : 'bg-[#121217] text-neutral-400 hover:text-white border-white/10'
                          }`}
                      >
                        {q === '1080p' ? '1080p FHD (25fps)' : '720p HD (Tiết kiệm LAN)'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Replay Intro */}
                {onOpenIntro && (
                  <div className="pt-2 border-t border-white/10">
                    <button
                      onClick={() => {
                        setActivePopup(null);
                        onOpenIntro();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#22222a] hover:bg-[#2c2c36] text-white flex items-center justify-between text-xs font-mono cursor-pointer transition-colors border border-white/15"
                    >
                      <span className="flex items-center gap-2 font-bold">
                        <Play className="w-3.5 h-3.5 text-white" />
                        <span>Phát Lại Intro Giới Thiệu Chuồng Trại</span>
                      </span>
                      <span className="text-[10px] text-neutral-400">Storyboard</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Reset to Defaults */}
            <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-neutral-400">
              <span>Cấu hình tự động lưu vào LocalStorage</span>
              <button
                onClick={handleResetSettings}
                className="text-neutral-400 hover:text-white underline cursor-pointer bg-transparent border-0"
              >
                Khôi phục mặc định
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* POPUP 2: TRUNG TÂM CẢNH BÁO THỜI GIAN THỰC                     */}
      {/* ============================================================== */}
      {activePopup === 'notifications' && (
        <div className={`absolute right-4 top-14 w-[380px] sm:w-[420px] rounded-2xl border-2 p-4 z-50 shadow-2xl max-h-[85vh] overflow-y-auto scrollbar-thin animate-fadeIn ${isLight ? "bg-white text-slate-800 border-slate-300" : "bg-[#141519] border-[#2e3037] text-white"}`}>

          {/* Header */}
          <div className={`flex items-center justify-between pb-3 border-b ${isLight ? "border-slate-200" : "border-[#666666]"}`}>
            <div className="flex items-center gap-2">
              <Bell className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />
              <span className={`font-bold uppercase text-xs tracking-wider ${isLight ? "text-slate-900" : "text-white"}`}>Trung Tâm Cảnh Báo Thời Gian Thực</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-white text-black">
                  {unreadCount} mới
                </span>
              )}
            </div>
            <button
              onClick={() => setActivePopup(null)}
              className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center justify-between gap-1.5 py-2.5 border-b border-white/10 font-mono text-[10.5px]">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {[
                { id: 'all', label: `Tất cả (${notifications.length})` },
                { id: 'critical', label: 'Nguy cấp' },
                { id: 'warning', label: 'Cảnh báo' },
                { id: 'unread', label: `Chưa đọc (${unreadCount})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setNotifFilter(tab.id as any)}
                  className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${notifFilter === tab.id
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-[#181820] text-neutral-400 hover:text-white border-white/10'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={handleMarkAllRead}
                title="Đánh dấu tất cả đã đọc"
                className="p-1 rounded bg-[#181820] hover:bg-[#22222a] text-neutral-400 hover:text-white transition-colors cursor-pointer border border-white/10"
              >
                <CheckCheck className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleClearRead}
                title="Xóa thông báo đã đọc"
                className="p-1 rounded bg-[#181820] hover:bg-[#22222a] text-neutral-400 hover:text-white transition-colors cursor-pointer border border-white/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="space-y-2 py-2">
            {filteredNotifications.length === 0 ? (
              <div className="py-8 text-center text-neutral-500 font-mono">
                Không có cảnh báo nào trong mục này
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                const isCrit = notif.severity === 'critical';
                const isWarn = notif.severity === 'warning';
                return (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xl border transition-all relative ${!notif.isRead
                        ? 'bg-[#1c1c24] border-white/30 shadow-md'
                        : 'bg-[#141418] border-white/10 opacity-75 hover:opacity-100'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <span
                          className={`px-2 py-0.5 rounded font-bold uppercase ${isCrit
                              ? 'bg-white text-black font-black'
                              : isWarn
                                ? 'bg-white/20 text-white border border-white/30'
                                : 'bg-white/10 text-neutral-300'
                            }`}
                        >
                          {isCrit ? 'NGUY CẤP' : isWarn ? 'CẢNH BÁO' : 'THÔNG TIN'}
                        </span>
                        <span className="text-white font-bold">{notif.camCode}</span>
                        <span className="text-neutral-500">·</span>
                        <span className="text-neutral-400 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {notif.timeAgo}
                        </span>
                      </div>

                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-white shrink-0 mt-1" />
                      )}
                    </div>

                    <div className="font-bold text-white text-xs mt-1.5 tracking-wide">
                      {notif.title}
                    </div>

                    <div className="text-[11px] text-neutral-300 mt-0.5 leading-relaxed">
                      {notif.message}
                    </div>

                    {/* 1-Click Action to Jump to Camera View */}
                    <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-neutral-400">
                        {notif.barnType === 'housing' ? 'Chuồng Nuôi 166m' : 'Chuồng Vắt Sữa'}
                      </span>
                      <button
                        onClick={() => handleJumpToNotification(notif)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-neutral-200 text-black font-bold font-mono text-[10.5px] transition-all flex items-center gap-1 cursor-pointer border-0 shadow-sm"
                      >
                        <span>XEM TRÊN CAM</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="pt-2 border-t border-white/10 text-[10px] font-mono text-neutral-400 flex items-center justify-between">
            <span>Hệ thống phân tích AI tự động phát hiện 24/7</span>
            <span>Độ trễ &lt; 200ms</span>
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* POPUP 3: TÀI KHOẢN VẬN HÀNH & QUẢN LÝ CA TRỰC                  */}
      {/* ============================================================== */}
      {activePopup === 'user' && (
        <div className={`absolute right-4 top-14 w-[380px] sm:w-[420px] rounded-2xl border-2 p-4 z-50 shadow-2xl max-h-[85vh] overflow-y-auto scrollbar-thin animate-fadeIn ${isLight ? "bg-white text-slate-800 border-slate-300" : "bg-[#141519] border-[#2e3037] text-white"}`}>

          {/* Header */}
          <div className={`flex items-center justify-between pb-3 border-b ${isLight ? "border-slate-200" : "border-[#666666]"}`}>
            <div className="flex items-center gap-2">
              <User className={`w-4 h-4 ${isLight ? "text-slate-700" : "text-white"}`} />
              <span className={`font-bold uppercase text-xs tracking-wider ${isLight ? "text-slate-900" : "text-white"}`}>Quản Lý Ca Trực & Tài Khoản</span>
            </div>
            <button
              onClick={() => setActivePopup(null)}
              className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {handoverSavedToast && (
            <div className="my-2 p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono flex items-center gap-2 animate-fadeIn">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Đã lưu ghi chú bàn giao ca trực thành công!</span>
            </div>
          )}

          <div className="space-y-4 py-2">

            {/* OPERATOR CARD */}
            <div className="p-3 bg-[#181820] border border-white/10 rounded-xl flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-400 text-black font-black text-base flex items-center justify-center font-mono shadow-md shrink-0">
                  {authUser?.username ? 'AD' : userSession.operatorName.split(' ').map(n => n[0]).slice(-2).join('')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-white text-sm truncate flex items-center gap-2">
                    <span>{authUser?.fullName || userSession.operatorName}</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                    <div className="text-[10px] font-mono text-amber-300/90 truncate font-semibold">
                      {authUser?.roleTitle || (
                        userSession.role === 'vet' ? 'Bác sĩ Thú y · Chuyên khoa Cơ Xương Khớp Móng' :
                          userSession.role === 'ai_engineer' ? 'Kỹ sư Vận hành Thị giác Máy tính AI' :
                            'Quản lý Trưởng Ca Vận hành Trang Trại'
                      )}
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono mt-0.5 truncate">
                      {authUser?.farmBranch || userSession.farmBranch}
                    </div>
                  </div>
                </div>

                {/* SECTION A: CHỌN CA TRỰC HIỆN TẠI */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                    1. Ca Trực Vận Hành Hiện Tại
                  </div>

                  <div className="grid grid-cols-1 gap-2 font-mono">
                    {[
                      {
                        id: 'shift_1' as const,
                        name: 'Ca 1 (04:30 – 12:30)',
                        sub: 'Khám móng, tiêm vaccine rào Headlock & vắt sữa đợt 1'
                      },
                      {
                        id: 'shift_2' as const,
                        name: 'Ca 2 (12:30 – 19:30)',
                        sub: 'Theo dõi động dục tại Crossover, ăn cỏ TMR & vắt sữa đợt 2'
                      },
                      {
                        id: 'shift_3' as const,
                        name: 'Ca 3 (19:30 – 04:30)',
                        sub: 'Giám sát đàn nghỉ ngơi ô đệm cát, nhai lại & quạt đêm'
                      }
                    ].map((s) => {
                      const isSelected = userSession.shift === s.id;
                      return (
                        <button
                          key={s.id}
                          onClick={() => handleSelectShift(s.id)}
                          className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${isSelected
                              ? 'bg-[#22222c] border-white text-white shadow-md'
                              : 'bg-[#14141a] border-white/10 text-neutral-400 hover:text-white hover:bg-[#1a1a22]'
                            }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>{s.name}</span>
                            {isSelected && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] bg-white text-black font-black uppercase">
                                ĐANG TRỰC
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-400 mt-0.5 font-normal">
                            {s.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION B: VAI TRÒ & PHÂN QUYỀN */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                    2. Chuyển Đổi Vai Trò Vận Hành
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'vet' as const, label: 'Thú Y Viên', icon: Stethoscope },
                      { id: 'ai_engineer' as const, label: 'Kỹ Sư AI', icon: Cpu },
                      { id: 'farm_manager' as const, label: 'Quản Lý', icon: Briefcase }
                    ].map((r) => {
                      const isSelected = userSession.role === r.id;
                      const IconComp = r.icon;
                      return (
                        <button
                          key={r.id}
                          onClick={() => handleSelectRole(r.id)}
                          className={`p-2 rounded-xl text-center border transition-all flex flex-col items-center gap-1.5 cursor-pointer ${isSelected
                              ? 'bg-white text-black border-white shadow-md'
                              : 'bg-[#14141a] border-white/10 text-neutral-400 hover:text-white hover:bg-[#1a1a22]'
                            }`}
                        >
                          <IconComp className="w-4 h-4" />
                          <span className="text-[10px] font-mono font-bold">{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION C: GHI CHÚ BÀN GIAO CA (HANDOVER LOG) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider font-bold">
                      3. Sổ Giao Ban Ca Trực (Handover Log)
                    </span>
                    {!isEditingHandover && (
                      <button
                        onClick={() => setIsEditingHandover(true)}
                        className="text-[10px] font-mono text-neutral-300 hover:text-white underline cursor-pointer bg-transparent border-0"
                      >
                        Sửa ghi chú
                      </button>
                    )}
                  </div>

                  <div className="bg-[#181820] border border-white/10 rounded-xl p-3 space-y-2 font-mono text-xs">
                    {isEditingHandover ? (
                      <div className="space-y-2">
                        <textarea
                          value={tempHandover}
                          onChange={(e) => setTempHandover(e.target.value)}
                          rows={3}
                          className="w-full bg-[#101014] border border-white/20 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-white font-mono"
                          placeholder="Nhập ghi chú giao ban ca trực..."
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setTempHandover(userSession.handoverNote);
                              setIsEditingHandover(false);
                            }}
                            className="px-2.5 py-1 rounded bg-[#202026] text-neutral-400 hover:text-white text-[10px] cursor-pointer border-0"
                          >
                            Hủy
                          </button>
                          <button
                            onClick={handleSaveHandover}
                            className="px-3 py-1 rounded bg-white text-black font-bold text-[10px] cursor-pointer border-0 shadow-sm"
                          >
                            Lưu Ghi Chú
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-neutral-300 leading-relaxed text-[11px]">
                        "{userSession.handoverNote}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <div className="text-[10px] font-mono text-neutral-400">
                    Phiên trực: 2026-11-04
                  </div>
                  <button
                    onClick={() => {
                      handleSelectShift(userSession.shift === 'shift_1' ? 'shift_2' : userSession.shift === 'shift_2' ? 'shift_3' : 'shift_1');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#22222a] hover:bg-[#2c2c36] text-white text-[11px] font-mono font-bold transition-all border border-white/15 cursor-pointer"
                  >
                    Chuyển Sang Ca Kế Tiếp →
                  </button>
                </div>

                {/* Đăng Xuất An Toàn */}
                {onLogout && (
                  <div className="pt-2 border-t border-white/10">
                    <button
                      onClick={() => {
                        setActivePopup(null);
                        onLogout();
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 border border-red-500/30 text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm hover:border-red-500/50"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>ĐĂNG XUẤT TÀI KHOẢN ({authUser?.username || 'admin'})</span>
                    </button>
                  </div>
                )}

              </div>
            </div>
        )}

          </div>
        </header>
      );
}
