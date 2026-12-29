import React, { useEffect, useState } from 'react';
import { 
  LayoutGrid, 
  Grid2X2, 
  Video, 
  Network, 
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Warehouse,
  Disc,
  Activity,
  Stethoscope,
  Tag,
  Thermometer,
  Sliders,
  Radio,
  Droplets,
  ScanSearch
} from 'lucide-react';

export type MainNavView = 
  // VẬN HÀNH TRẠI
  | 'overview'
  | 'housing_barn'
  | 'milking_barn'
  | 'video_wall'
  | 'video_wall_barn'
  | 'video_wall_corridor'
  | 'cow_health'
  // THÚ Y & ĐÀN BÒ (Yêu cầu 1 & 3)
  | 'vet_command'
  | 'cow_profile'
  // KHÍ HẬU & PHÚC LỢI ESG (Yêu cầu 5)
  | 'smart_cooling'
  // HỆ THỐNG
  | 'camera_setup'
  | 'device_manager'
  | 'admin_portal'
  | 'admin_studio'
  // Backward compatibility alias
  | 'cam_setup';

export interface SidebarDrawerProps {
  isOpen: boolean;
  onClose?: () => void;
  onToggleCollapse?: () => void;
  activeView: MainNavView;
  onSelectView: (view: MainNavView) => void;
  alertsCount?: number;
  theme?: 'dark' | 'light';
}

interface NavItemConfig {
  id: MainNavView;
  symbol?: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeType?: 'danger' | 'warning' | 'success' | 'cyan' | 'neutral';
  aliases?: string[];
}

interface NavGroupConfig {
  id: string;
  groupTitle: string;
  groupTag: string;
  items: NavItemConfig[];
}

export default function SidebarDrawer({
  isOpen,
  onClose,
  onToggleCollapse,
  activeView,
  onSelectView,
  alertsCount = 3,
  theme = 'dark'
}: SidebarDrawerProps) {
  const isLight = theme === 'light';
  const [isVideoWallExpanded, setIsVideoWallExpanded] = useState<boolean>(() => {
    return (
      activeView === 'video_wall' ||
      activeView === 'video_wall_barn' ||
      activeView === 'video_wall_corridor'
    );
  });

  useEffect(() => {
    if (
      activeView === 'video_wall' ||
      activeView === 'video_wall_barn' ||
      activeView === 'video_wall_corridor'
    ) {
      setIsVideoWallExpanded(true);
    }
  }, [activeView]);

  // Close drawer on Escape key (mobile / responsive UX)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Clean Navigation Groups (Ngắn gọn, không số, không cụt chữ)
  const navGroups: NavGroupConfig[] = [
    {
      id: 'operations',
      groupTitle: 'Vận Hành Trại',
      groupTag: 'Điều Hành',
      items: [
        {
          id: 'overview',
          title: 'Tổng Quan',
          subtitle: 'Chỉ số KPI & Trại',
          icon: LayoutGrid,
          badge: 'KPIs',
          badgeType: 'cyan'
        },
        {
          id: 'housing_barn',
          title: 'Chuồng Nuôi',
          subtitle: 'Mặt bằng 166m',
          icon: Warehouse,
          badge: '24 Cam',
          badgeType: 'neutral'
        },
        {
          id: 'milking_barn',
          title: 'Chuồng Vắt Sữa',
          subtitle: 'Mâm xoay 72 chỗ',
          icon: Disc,
          badge: '6 Cam · Rotary',
          badgeType: 'neutral'
        },
        {
          id: 'video_wall',
          title: 'Giám Sát Đa Kênh',
          subtitle: 'Ma trận 30 Camera Live',
          icon: Grid2X2,
          badge: alertsCount > 0 ? `${alertsCount} Cảnh báo` : '30 Luồng',
          badgeType: alertsCount > 0 ? 'danger' : 'cyan'
        },
        {
          id: 'cow_health',
          title: 'Hồ Sơ Sức Khỏe',
          subtitle: 'Tra cứu bệnh theo mã bò',
          icon: Stethoscope,
          badge: 'Tra cứu',
          badgeType: 'cyan',
          aliases: ['cows', 'cow_profile', 'vet_command']
        }
      ]
    },
    {
      id: 'system_mgmt',
      groupTitle: 'Hệ Thống',
      groupTag: 'Hạ Tầng',
      items: [
        {
          id: 'camera_setup',
          title: 'Cài Đặt Cam',
          subtitle: 'Cấu hình RTSP',
          icon: Video,
          badge: 'PoE 4K',
          badgeType: 'neutral',
          aliases: ['cam_setup']
        }
      ]
    }
  ];

  // Helper to determine if item is active
  const isItemActive = (item: NavItemConfig): boolean => {
    if (activeView === item.id) return true;
    if (
      item.id === 'video_wall' &&
      (activeView === 'video_wall_barn' || activeView === 'video_wall_corridor')
    ) {
      return true;
    }
    if (item.aliases && item.aliases.includes(activeView as string)) return true;
    return false;
  };

  const handleItemClick = (id: MainNavView) => {
    onSelectView(id);
    // On mobile screens, auto-close the drawer on navigation
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose?.();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay (only on small screens when drawer is open) */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity cursor-pointer"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Container (Kestrel Matte Charcoal w-60) */}
      <aside
        className={`fixed lg:relative top-0 bottom-0 left-0 z-50 lg:z-20 h-full ${isLight ? 'bg-white border-r border-slate-200 text-slate-800' : 'bg-[#171717] border-r border-[#262626] text-neutral-200'} transition-all duration-200 ease-out select-none shrink-0 flex flex-col overflow-hidden shadow-2xl lg:shadow-none ${
          isOpen ? 'w-60 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-full lg:translate-x-0 pointer-events-none border-r-0'
        }`}
      >
        <div className="w-60 h-full flex flex-col justify-between overflow-hidden shrink-0">
          
          {/* 1. TOP COMPACT WORKSPACE LABEL */}
          <div className={`px-3.5 h-11 border-b ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#171717] border-[#262626]'} flex items-center justify-between shrink-0`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className={`text-[12.5px] font-medium truncate ${isLight ? 'text-slate-800' : 'text-neutral-200'}`}>
                Trang trại TH · AI
              </span>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden p-1 rounded text-neutral-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Đóng menu"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 2. ULTRA-CLEAN SINGLE-LINE NAVIGATION LIST */}
          <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="px-2.5 pb-1">
                  <span className={`text-[11px] font-medium ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
                    {group.groupTitle}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isItemActive(item);
                    const IconComponent = item.icon;
                    const isVideoWall = item.id === 'video_wall';

                    return (
                      <div key={item.id} className="space-y-0.5">
                        <button
                          onClick={() => {
                            if (isVideoWall) {
                              setIsVideoWallExpanded((prev) => !prev);
                              return;
                            }
                            handleItemClick(item.id);
                          }}
                          className={`w-full px-2.5 py-2 rounded-md text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? (isLight ? 'bg-slate-100 text-slate-900 font-medium' : 'bg-[#262626] text-neutral-100 font-medium')
                              : (isLight ? 'text-slate-600 hover:bg-slate-50 hover:text-slate-900' : 'text-neutral-400 hover:bg-[#1f1f1f] hover:text-neutral-200')
                          }`}
                          title={item.subtitle}
                          aria-expanded={isVideoWall ? isVideoWallExpanded : undefined}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <IconComponent className={`w-4 h-4 shrink-0 stroke-[1.75] ${active ? (isLight ? 'text-slate-900' : 'text-neutral-100') : (isLight ? 'text-slate-400' : 'text-neutral-500')}`} />
                            <span className="text-[13px] truncate notranslate" translate="no">
                              {item.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.badge && item.id === 'video_wall' && alertsCount > 0 ? (
                              <span className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono tabular-nums shrink-0 ${isLight ? 'bg-rose-50 text-rose-700' : 'bg-[#3a1f24] text-rose-300'}`}>
                                {alertsCount}
                              </span>
                            ) : item.badge && (item.id === 'housing_barn' || item.id === 'milking_barn') ? (
                              <span className={`text-[11px] font-mono tabular-nums shrink-0 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
                                {item.id === 'housing_barn' ? '24' : '6'}
                              </span>
                            ) : null}

                            {isVideoWall && (
                              isVideoWallExpanded
                                ? <ChevronDown className={`w-3.5 h-3.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`} />
                                : <ChevronRight className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
                            )}
                          </div>
                        </button>

                        {/* 2 mục con xổ xuống của Giám Sát Đa Kênh */}
                        {isVideoWall && isVideoWallExpanded && (
                          <div className={`ml-4 pl-2.5 py-1 space-y-0.5 border-l ${isLight ? 'border-slate-200' : 'border-[#2f2f35]'}`}>
                            <button
                              type="button"
                              onClick={() => handleItemClick('video_wall_barn')}
                              className={`w-full px-2.5 py-1.5 rounded-md text-left flex items-center gap-2 transition-colors cursor-pointer ${
                                activeView === 'video_wall_barn'
                                  ? (isLight ? 'bg-cyan-50 text-cyan-900 font-medium border border-cyan-200' : 'bg-cyan-500/15 text-cyan-200 font-medium border border-cyan-500/30')
                                  : (isLight ? 'text-slate-600 hover:bg-slate-50 hover:text-slate-900' : 'text-neutral-400 hover:bg-[#1f1f1f] hover:text-neutral-200')
                              }`}
                              title="Khoanh vùng ô van phun sương tự động khi có bò vào ô"
                            >
                              <Droplets className={`w-3.5 h-3.5 shrink-0 ${activeView === 'video_wall_barn' ? (isLight ? 'text-cyan-700' : 'text-cyan-300') : (isLight ? 'text-slate-400' : 'text-neutral-500')}`} />
                              <div className="min-w-0">
                                <div className="text-[12.5px] leading-tight truncate">Cam Chuồng</div>
                                <div className={`text-[10.5px] leading-tight truncate ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
                                  Phun sương tự động
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleItemClick('video_wall_corridor')}
                              className={`w-full px-2.5 py-1.5 rounded-md text-left flex items-center gap-2 transition-colors cursor-pointer ${
                                activeView === 'video_wall_corridor'
                                  ? (isLight ? 'bg-amber-50 text-amber-900 font-medium border border-amber-200' : 'bg-amber-500/15 text-amber-200 font-medium border border-amber-500/30')
                                  : (isLight ? 'text-slate-600 hover:bg-slate-50 hover:text-slate-900' : 'text-neutral-400 hover:bg-[#1f1f1f] hover:text-neutral-200')
                              }`}
                              title="Nhận diện bệnh và định danh chính xác từng cá thể bò"
                            >
                              <ScanSearch className={`w-3.5 h-3.5 shrink-0 ${activeView === 'video_wall_corridor' ? (isLight ? 'text-amber-700' : 'text-amber-300') : (isLight ? 'text-slate-400' : 'text-neutral-500')}`} />
                              <div className="min-w-0">
                                <div className="text-[12.5px] leading-tight truncate">Cam Hành Lang</div>
                                <div className={`text-[10.5px] leading-tight truncate ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
                                  Nhận diện bệnh & định danh
                                </div>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 3. QUIET FOOTER */}
          <div className={`px-3.5 py-3 border-t ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#171717] border-[#262626]'} shrink-0 space-y-1.5`}>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className={isLight ? 'text-slate-500' : 'text-neutral-500'}>Hạ tầng PoE</span>
              <span className={isLight ? 'text-emerald-700' : 'text-emerald-400'}>100% online</span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className={isLight ? 'text-slate-500' : 'text-neutral-500'}>Re-ID Model</span>
              <span className={isLight ? 'text-slate-700' : 'text-neutral-300'}>YOLO26s · 256D</span>
            </div>
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className={`w-full h-9 px-3 rounded-lg border flex items-center gap-2.5 text-[12.5px] font-medium transition-colors cursor-pointer ${isLight ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#1f1f1f] hover:bg-[#262626] border-white/10 text-neutral-200'}`}
                title="Thu gọn thanh menu"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Thu gọn</span>
              </button>
            )}
          </div>

        </div>
      </aside>

      {/* Khi đã thu gọn trên desktop: dải hẹp với nút mở lại menu */}
      {!isOpen && onToggleCollapse && (
        <div className={`hidden lg:flex w-12 h-full shrink-0 flex-col items-center justify-end pb-3 border-r ${isLight ? 'bg-white border-slate-200' : 'bg-[#171717] border-[#262626]'}`}>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${isLight ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#1f1f1f] hover:bg-[#262626] border-white/10 text-neutral-200'}`}
            title="Mở rộng thanh menu"
            aria-label="Mở rộng thanh menu"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
