import { LayoutGrid, Warehouse, Disc, Grid2X2, Stethoscope } from 'lucide-react';
import { MainNavView } from './SidebarDrawer';

interface MobileBottomNavProps {
  activeView: MainNavView;
  onSelectView: (view: MainNavView) => void;
  alertsCount?: number;
  theme?: 'dark' | 'light';
}

export default function MobileBottomNav({
  activeView,
  onSelectView,
  alertsCount = 0,
  theme = 'dark',
}: MobileBottomNavProps) {
  const isLight = theme === 'light';

  const tabs: Array<{
    id: MainNavView;
    label: string;
    icon: typeof LayoutGrid;
    aliases?: string[];
  }> = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
    { id: 'housing_barn', label: 'Chuồng', icon: Warehouse },
    { id: 'milking_barn', label: 'Vắt sữa', icon: Disc },
    { id: 'video_wall', label: 'Camera', icon: Grid2X2 },
    {
      id: 'cow_health',
      label: 'Hồ sơ',
      icon: Stethoscope,
      aliases: ['cow_profile', 'vet_command'],
    },
  ];

  return (
    <nav
      className={`md:hidden shrink-0 border-t px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] z-30 select-none ${
        isLight
          ? 'bg-white/95 border-slate-200 text-slate-500 backdrop-blur-md'
          : 'bg-[#171717]/95 border-[#262626] text-neutral-500 backdrop-blur-md'
      }`}
      aria-label="Điều hướng di động"
    >
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeView === tab.id ||
            Boolean(tab.aliases && tab.aliases.includes(activeView));

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg transition-colors cursor-pointer ${
                isActive
                  ? isLight
                    ? 'bg-slate-100 text-slate-900 font-medium'
                    : 'bg-[#262626] text-neutral-100 font-medium'
                  : isLight
                    ? 'text-slate-500 active:bg-slate-100'
                    : 'text-neutral-500 active:bg-[#202020]'
              }`}
            >
              <div className="relative">
                <Icon className="w-[18px] h-[18px] stroke-[1.8]" />
                {tab.id === 'video_wall' && alertsCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-mono leading-[14px] text-center">
                    {alertsCount > 9 ? '9+' : alertsCount}
                  </span>
                )}
              </div>
              <span className="text-[10.5px] leading-tight truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
