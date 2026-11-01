import React, { useEffect } from 'react';
import { 
  LayoutGrid, 
  Grid2X2, 
  Video, 
  Network, 
  ChevronRight,
  X,
  Warehouse,
  Disc,
  Activity,
  Stethoscope,
  Tag,
  Thermometer,
  Sliders,
  Radio
} from 'lucide-react';

export type MainNavView = 
  // VẬN HÀNH TRẠI
  | 'overview'
  | 'housing_barn'
  | 'milking_barn'
  | 'video_wall'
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
  activeView,
  onSelectView,
  alertsCount = 3,
  theme = 'dark'
}: SidebarDrawerProps) {
  const isLight = theme === 'light';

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

      {/* Main Sidebar Container */}
      <aside
        className={`fixed lg:relative top-0 bottom-0 left-0 z-50 lg:z-20 h-full ${isLight ? 'bg-white border-r border-slate-200 text-slate-800' : 'bg-[#0f1013] border-r border-[#24252a] text-white'} transition-all duration-300 ease-in-out select-none shrink-0 flex flex-col overflow-hidden shadow-2xl lg:shadow-none ${
          isOpen ? 'w-80 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-full lg:translate-x-0 pointer-events-none border-r-0'
        }`}
      >
        <div className="w-80 h-full flex flex-col justify-between overflow-hidden shrink-0">
          
          {/* 1. TOP HEADER: Navigation Title & Live Pulse */}
          <div className={`p-3.5 border-b ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#131418] border-[#24252a]'} flex items-center justify-between shrink-0`}>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <div>
                <span className={`text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-white'} block`}>
                  Trung tâm điều hành
                </span>
                <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-neutral-400'} leading-none block mt-0.5`}>
                  Camera AI giám sát đàn bò
                </span>
              </div>
            </div>

            {/* Mobile close button */}
            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded text-neutral-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-all cursor-pointer"
                title="Đóng menu"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* 2. SCROLLABLE NAVIGATION LIST WITH 4 GROUPS */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-1.5">
                
                {/* Group Section Header */}
                <div className="px-2 pt-1 pb-1 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-medium ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                      {group.groupTitle}
                    </span>
                  </div>
                  <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${isLight ? 'bg-slate-100 border border-slate-200 text-slate-600' : 'bg-[#363636] border border-[#666666] text-neutral-300'}`}>
                    {group.groupTag}
                  </span>
                </div>

                {/* Group Menu Items */}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = isItemActive(item);
                    const IconComponent = item.icon;

                    return (
                      <button
                        key={item.id}
                        onClick={() => handleItemClick(item.id)}
                        className={`w-full p-2.5 rounded text-left flex items-center justify-between transition-all cursor-pointer relative group border ${
                          active ? (isLight ? 'bg-emerald-50 text-emerald-900 border-emerald-300 shadow-xs translate-x-0.5 font-semibold' : 'bg-[#38383e] text-white border-2 border-[#71717a] shadow-md translate-x-0.5') : (isLight ? 'bg-slate-50/70 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200/60 hover:border-slate-300' : 'bg-[#141518]/70 hover:bg-[#202126] text-neutral-400 hover:text-white border border-transparent hover:border-[#2e3037]')
                        }`}
                      >
                        {/* Active Left Indicator Bar */}
                        {active && (
                          <div className={`absolute left-0 top-2 bottom-2 w-1 ${isLight ? 'bg-emerald-500' : 'bg-[#9ca3af]'} rounded-r`} />
                        )}

                        {/* Icon & Label */}
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <div 
                            className={`w-7 h-7 rounded flex items-center justify-center shrink-0 transition-colors ${
                              active ? (isLight ? 'bg-emerald-500 text-white shadow-sm font-bold' : 'bg-white text-black shadow-sm font-bold') : (isLight ? 'bg-white text-slate-500 border border-slate-200 group-hover:text-slate-900 group-hover:border-slate-300' : 'bg-transparent text-neutral-400 border border-white/[0.06] group-hover:text-white group-hover:border-white/[0.12]')
                            }`}
                          >
                            <IconComponent className="w-3.5 h-3.5 stroke-[2]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className={`text-[12.5px] font-semibold ${active ? (isLight ? 'text-emerald-950 font-bold' : 'text-white') : (isLight ? 'text-slate-800 group-hover:text-slate-900' : 'text-white')} truncate notranslate`} translate="no">
                              {item.title}
                            </div>
                            <div className={`text-[11px] ${active ? (isLight ? 'text-emerald-700' : 'text-neutral-300') : (isLight ? 'text-slate-500 group-hover:text-slate-700' : 'text-neutral-400')} truncate mt-0.5 leading-tight notranslate`} translate="no">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        {/* Right: Badge / Chevron */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span 
                              className={`px-1.5 py-0.5 rounded text-[11px] font-mono leading-none font-semibold ${
                                active
                                  ? (isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#27272a] text-neutral-200 border border-[#52525b]')
                                  : (isLight ? 'bg-slate-100 text-slate-700 border border-slate-200' : 'bg-[#18191d] text-neutral-400 border border-[#28292f]')
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight 
                            className={`w-3.5 h-3.5 transition-transform ${
                              active ? (isLight ? 'text-emerald-600 translate-x-0.5' : 'text-neutral-200 translate-x-0.5') : (isLight ? 'text-slate-400 group-hover:text-slate-600' : 'text-neutral-600 group-hover:text-neutral-400')
                            }`} 
                          />
                        </div>

                      </button>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>

          {/* 3. BOTTOM FOOTER: Hardware PoE & Network Health */}
          <div className={`p-3 border-t ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#131418] border-[#24252a]'} shrink-0 space-y-2`}>
            <div className={`p-2 rounded ${isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-[#18191d] border border-[#28292f]'} text-xs font-mono space-y-1`}>
              <div className="flex items-center justify-between text-neutral-400">
                <span>Hạ Tầng Nguồn:</span>
                <strong className={isLight ? "text-slate-900 font-bold" : "text-white"}>Cat6 PoE</strong>
              </div>
              <div className="flex items-center justify-between text-neutral-400">
                <span>Hệ Thống Camera AI:</span>
                <span className={isLight ? "text-slate-900 font-bold" : "text-white font-bold"}>100% Hoạt Động</span>
              </div>
            </div>

            <div className="px-1 flex items-center justify-between text-xs text-neutral-400">
              <span>Giám Sát Bò Sữa AI</span>
              <span>2026</span>
            </div>
          </div>

        </div>
      </aside>
    </>
  );
}
