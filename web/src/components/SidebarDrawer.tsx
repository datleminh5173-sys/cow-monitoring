import React, { useEffect } from 'react';
import { 
  LayoutGrid, 
  Grid2X2, 
  GitBranch, 
  Stethoscope, 
  Flame, 
  Tag, 
  Bot, 
  Snowflake, 
  Video, 
  Network, 
  ChevronRight,
  X
} from 'lucide-react';

export type MainNavView = 
  // VẬN HÀNH TRẠI
  | 'overview'
  | 'video_wall'
  | 'drafting_gate'
  // SỨC KHỎE & AI CHUYÊN SÂU
  | 'vet_command'
  | 'calf_barn'
  | 'cow_profile'
  // TỰ ĐỘNG HÓA & MÔI TRƯỜNG
  | 'feeding_agv'
  | 'smart_cooling'
  // HỆ THỐNG
  | 'camera_setup'
  | 'device_manager'
  // Backward compatibility alias
  | 'cam_setup';

export interface SidebarDrawerProps {
  isOpen: boolean;
  onClose?: () => void;
  activeView: MainNavView;
  onSelectView: (view: MainNavView) => void;
  alertsCount?: number;
}

interface NavItemConfig {
  id: MainNavView;
  symbol: string;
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
  alertsCount = 3
}: SidebarDrawerProps) {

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

  // Exact 4 Groups aligned with User Specification:
  const navGroups: NavGroupConfig[] = [
    {
      id: 'operations',
      groupTitle: 'VẬN HÀNH TRẠI',
      groupTag: 'IOC CORE',
      items: [
        {
          id: 'overview',
          symbol: '⊞',
          title: 'Tổng Quát',
          subtitle: 'Sơ đồ & Giám sát tổng',
          icon: LayoutGrid,
          badge: 'Live CAD',
          badgeType: 'neutral'
        },
        {
          id: 'video_wall',
          symbol: '▤',
          title: 'Tường Cam',
          subtitle: 'Video Wall đa kênh',
          icon: Grid2X2,
          badge: '6 Luồng',
          badgeType: 'cyan'
        },
        {
          id: 'drafting_gate',
          symbol: '⇶',
          title: 'Cổng Phân Loại',
          subtitle: 'Drafting Gate PLC',
          icon: GitBranch,
          badge: 'PLC S7',
          badgeType: 'warning'
        }
      ]
    },
    {
      id: 'health_ai',
      groupTitle: 'SỨC KHỎE & AI CHUYÊN SÂU',
      groupTag: 'CLINICAL AI',
      items: [
        {
          id: 'vet_command',
          symbol: '⚕',
          title: 'Bệnh Xá Thú Y',
          subtitle: 'Phát hiện què & viêm vú',
          icon: Stethoscope,
          badge: alertsCount > 0 ? `${alertsCount} ca què` : 'Ổn định',
          badgeType: alertsCount > 0 ? 'danger' : 'success'
        },
        {
          id: 'calf_barn',
          symbol: '♨',
          title: 'Chuồng Bê & Thân Nhiệt',
          subtitle: 'Calf Thermal',
          icon: Flame,
          badge: 'Hồng ngoại',
          badgeType: 'warning'
        },
        {
          id: 'cow_profile',
          symbol: '🏷',
          title: 'Tra Cứu Thẻ Tai',
          subtitle: 'Hồ sơ bò',
          icon: Tag,
          badge: 'RFID OCR',
          badgeType: 'neutral'
        }
      ]
    },
    {
      id: 'automation_env',
      groupTitle: 'TỰ ĐỘNG HÓA & MÔI TRƯỜNG',
      groupTag: 'ROBOTICS',
      items: [
        {
          id: 'feeding_agv',
          symbol: '⚙',
          title: 'Máng Ăn & Robot AGV',
          subtitle: 'Đo mức thức ăn',
          icon: Bot,
          badge: '-70% NC',
          badgeType: 'cyan'
        },
        {
          id: 'smart_cooling',
          symbol: '❄',
          title: 'Làm Mát Vi Khí Hậu',
          subtitle: 'Quạt & THI',
          icon: Snowflake,
          badge: 'THI 71.4',
          badgeType: 'success'
        }
      ]
    },
    {
      id: 'system_mgmt',
      groupTitle: 'HỆ THỐNG',
      groupTag: 'INFRA',
      items: [
        {
          id: 'camera_setup',
          symbol: '📹',
          title: 'Cài Đặt Camera',
          subtitle: 'Setup RTSP',
          icon: Video,
          badge: 'PoE 4K',
          badgeType: 'neutral',
          aliases: ['cam_setup']
        },
        {
          id: 'device_manager',
          symbol: '🖧',
          title: 'Sơ Đồ Thiết Bị',
          subtitle: 'Hardware & Network',
          icon: Network,
          badge: '124/128',
          badgeType: 'success'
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
        className={`fixed lg:relative top-0 bottom-0 left-0 z-50 lg:z-20 h-full bg-[#090b10] border-r border-white/[0.08] transition-all duration-300 ease-in-out select-none shrink-0 flex flex-col overflow-hidden shadow-2xl lg:shadow-none ${
          isOpen ? 'w-80 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-full lg:translate-x-0 pointer-events-none border-r-0'
        }`}
      >
        <div className="w-80 h-full flex flex-col justify-between overflow-hidden shrink-0">
          
          {/* 1. TOP HEADER: Navigation Title & Live Pulse */}
          <div className="p-3.5 border-b border-white/[0.08] bg-[#0c0e14] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <div>
                <span className="text-xs font-mono font-bold text-white uppercase tracking-wider block">
                  TRUNG TÂM ĐIỀU HÀNH IOC
                </span>
                <span className="text-[10px] text-neutral-400 font-mono leading-none block mt-0.5">
                  TH True Milk · Sumo Robotics
                </span>
              </div>
            </div>

            {/* Mobile close button */}
            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-neutral-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-all cursor-pointer"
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
                    <span className="text-[10.5px] font-mono font-bold text-neutral-400 uppercase tracking-wider">
                      {group.groupTitle}
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/[0.03] border border-white/[0.04]">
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
                        className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer relative group border ${
                          active
                            ? 'bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent text-white border-amber-500/40 shadow-[0_2px_12px_rgba(245,158,11,0.12)] translate-x-0.5'
                            : 'bg-white/[0.015] hover:bg-white/[0.05] text-neutral-300 hover:text-white border-transparent hover:border-white/[0.08]'
                        }`}
                      >
                        {/* Active Left Indicator Bar */}
                        {active && (
                          <div className="absolute left-0 top-2 bottom-2 w-1 bg-amber-400 rounded-r" />
                        )}

                        {/* Icon & Label */}
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <div 
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              active
                                ? 'bg-amber-400 text-black shadow-sm font-bold'
                                : 'bg-[#141721] text-neutral-300 border border-white/[0.06] group-hover:text-white group-hover:border-white/[0.12]'
                            }`}
                          >
                            <IconComponent className="w-4 h-4 stroke-[2]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-[12.5px] font-bold text-white tracking-wide truncate flex items-center gap-1.5">
                              <span className="text-[11px] font-mono opacity-60">[{item.symbol}]</span>
                              <span className="truncate">{item.title}</span>
                            </div>
                            <div className="text-[10px] text-neutral-400 font-mono truncate mt-0.5 leading-tight">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        {/* Right: Badge / Chevron */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span 
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono leading-none font-semibold ${
                                item.badgeType === 'danger'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                                  : item.badgeType === 'warning'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : item.badgeType === 'success'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : item.badgeType === 'cyan'
                                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                  : 'bg-white/[0.05] text-neutral-400 border border-white/[0.06]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight 
                            className={`w-3.5 h-3.5 transition-transform ${
                              active ? 'text-amber-400 translate-x-0.5' : 'text-neutral-600 group-hover:text-neutral-400'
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
          <div className="p-3 border-t border-white/[0.08] bg-[#0c0e14] shrink-0 space-y-2">
            <div className="p-2 rounded-lg bg-[#07090e] border border-white/[0.05] text-[10px] font-mono space-y-1">
              <div className="flex items-center justify-between text-neutral-400">
                <span>Hạ Tầng Nguồn:</span>
                <strong className="text-cyan-300">100% Cat6 PoE</strong>
              </div>
              <div className="flex items-center justify-between text-neutral-400">
                <span>An Toàn Sinh Học:</span>
                <span className="text-emerald-400 font-bold">Không Điện 220V</span>
              </div>
            </div>

            <div className="px-1 flex items-center justify-between text-[9.5px] font-mono text-neutral-500">
              <span>HỆ THỐNG IOC ONLINE</span>
              <span>v2.4.0 · 2026</span>
            </div>
          </div>

        </div>
      </aside>
    </>
  );
}
