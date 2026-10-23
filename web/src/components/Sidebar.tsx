import { useState } from 'react';
import { 
  Building2, 
  Camera, 
  Droplets, 
  Bot, 
  GitBranch, 
  RotateCw,
  ChevronLeft, 
  ChevronRight
} from 'lucide-react';

export type ActiveModule = 
  | 'multi_barn' 
  | 'standard_cameras' 
  | 'smart_cooling' 
  | 'feed_agv' 
  | 'drafting_gate' 
  | 'closed_loop';

interface SidebarProps {
  activeModule: ActiveModule;
  onSelectModule: (module: ActiveModule) => void;
  alertsCount: number;
}

export default function Sidebar({
  activeModule,
  onSelectModule,
  alertsCount
}: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Exactly aligned with the SumoLab Ground Truth Specification
  const navItems = [
    {
      id: 'standard_cameras' as ActiveModule,
      num: '01',
      label: 'Chuồng Nuôi & Vắt Sữa',
      sublabel: 'Mặt Bằng 2D/3D · Fig. 3',
      icon: Camera,
      badge: '2D/3D CAD',
      color: 'amber',
      highlight: true
    },
    {
      id: 'multi_barn' as ActiveModule,
      num: '02',
      label: 'Quản Lý Đa Chuồng',
      sublabel: '12 Chuồng 60m × 24m',
      icon: Building2,
      badge: '12 Barns',
      color: 'cyan'
    },
    {
      id: 'smart_cooling' as ActiveModule,
      num: '03',
      label: 'Làm Mát Thông Minh',
      sublabel: 'Tiết Kiệm 50% Nước',
      icon: Droplets,
      badge: '-51.6% H2O',
      color: 'cyan',
      highlight: true
    },
    {
      id: 'feed_agv' as ActiveModule,
      num: '04',
      label: 'Robot AGV Máng Cỏ',
      sublabel: 'Giảm 70% Nhân Công',
      icon: Bot,
      badge: '-70% NC',
      color: 'purple',
      highlight: true
    },
    {
      id: 'drafting_gate' as ActiveModule,
      num: '05',
      label: 'Cổng Tách Đàn & BV',
      sublabel: 'Xung PLC S7-1200',
      icon: GitBranch,
      badge: alertsCount > 0 ? `${alertsCount} ca què` : 'PLC Ready',
      isCrit: alertsCount > 0,
      color: 'rose'
    },
    {
      id: 'closed_loop' as ActiveModule,
      num: '06',
      label: 'Quy Trình 6 Bước O&M',
      sublabel: 'Thực Địa 20.717 Bò',
      icon: RotateCw,
      badge: 'TP 79%',
      color: 'emerald'
    }
  ];

  return (
    <aside 
      className={`h-full bg-[#070B14] border-r border-[#1E293B] flex flex-col justify-between transition-all duration-300 z-20 select-none shrink-0 ${
        isCollapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
    >
      {/* 1. TOP TITLE */}
      <div className="p-3.5 border-b border-[#1E293B] flex items-center justify-between">
        {!isCollapsed ? (
          <div>
            <div className="text-[11px] font-mono font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>PHÂN HỆ VẬN HÀNH</span>
            </div>
            <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
              Non-Invasive AI System
            </div>
          </div>
        ) : (
          <div className="mx-auto">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 block" />
          </div>
        )}
      </div>

      {/* 2. CORE OPERATIONAL NAVIGATION */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectModule(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer relative group ${
                isActive
                  ? 'bg-amber-500/10 text-white font-semibold border border-amber-500/40 shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              } ${isCollapsed ? 'justify-center px-0' : ''}`}
              title={isCollapsed ? `${item.num}. ${item.label}` : undefined}
            >
              <div className="relative shrink-0">
                <Icon className={`w-4 h-4 transition-colors ${
                  isActive ? 'text-amber-400' : 'text-neutral-400 group-hover:text-neutral-200'
                }`} />
                {item.highlight && !isCollapsed && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-cyan-400" />
                )}
              </div>

              {!isCollapsed && (
                <>
                  <div className="flex-1 text-left truncate">
                    <div className="text-[12px] font-medium leading-tight flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-neutral-500">{item.num}.</span>
                      <span className="truncate">{item.label}</span>
                    </div>
                    <div className="text-[9.5px] text-neutral-500 font-mono leading-none mt-0.5">{item.sublabel}</div>
                  </div>

                  {item.badge && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono leading-none shrink-0 ${
                      item.isCrit
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold animate-pulse'
                        : (item.badge.includes('-51') || item.badge.includes('-70')
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold'
                            : 'bg-white/[0.06] text-neutral-300 border border-white/[0.08]')
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </>
              )}

              {/* Active left indicator bar */}
              {isActive && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
              )}
            </button>
          );
        })}
      </div>

      {/* 3. BOTTOM HARDWARE LINK STATUS & COLLAPSE TOGGLE */}
      <div className="p-2.5 border-t border-[#1E293B] bg-[#070B14] space-y-2">
        {!isCollapsed && (
          <div className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] space-y-1 font-mono text-[10px]">
            <div className="flex items-center justify-between text-neutral-400">
              <span>Hạ tầng nguồn:</span>
              <strong className="text-cyan-300">100% Cat6 PoE</strong>
            </div>
            <div className="flex items-center justify-between text-neutral-400">
              <span>An toàn sinh học:</span>
              <span className="text-emerald-400 font-bold">Không điện 220V</span>
            </div>
          </div>
        )}

        {/* Collapse / Expand Toggle Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-neutral-400 hover:text-white border border-white/[0.06] text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          title={isCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span className="text-[11px] font-mono">Thu Gọn Sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
