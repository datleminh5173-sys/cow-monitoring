import { LayoutGrid, Video, ChevronRight } from 'lucide-react';

export type MainNavView = 'overview' | 'cam_setup';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose?: () => void;
  activeView: MainNavView;
  onSelectView: (view: MainNavView) => void;
}

export default function SidebarDrawer({
  isOpen,
  activeView,
  onSelectView,
}: SidebarDrawerProps) {
  return (
    <aside
      className={`h-full bg-[#0e0e0e] border-r border-white/[0.08] transition-all duration-300 ease-in-out select-none shrink-0 flex flex-col z-20 overflow-hidden ${
        isOpen ? 'w-64 sm:w-72 opacity-100' : 'w-0 opacity-0 pointer-events-none border-r-0'
      }`}
    >
      <div className="w-64 sm:w-72 h-full flex flex-col justify-between p-3.5">
        
        {/* Top: Menu Items */}
        <div className="space-y-3">
          <div className="px-2 py-1 flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-neutral-400 uppercase tracking-widest">
              MENU ĐIỀU KHIỂN
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
          </div>

          {/* NÚT 1: TỔNG QUÁT (Nhấn vào hiện sơ đồ bố cục chuồng nuôi) */}
          <button
            onClick={() => onSelectView('overview')}
            className={`w-full p-3.5 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer border-0 ${
              activeView === 'overview'
                ? 'bg-[#282828] text-white shadow-[0_6px_20px_rgba(0,0,0,0.9)] translate-x-1'
                : 'bg-[#181818] hover:bg-[#222222] text-neutral-200 shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#121212] text-white">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white uppercase tracking-wide">
                  Tổng quát
                </div>
                <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                  Sơ đồ chuồng & Live Cam
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          </button>

          {/* NÚT 2: SETUP CAM (Kết nối luồng RTSP vô web & Thêm camera) */}
          <button
            onClick={() => onSelectView('cam_setup')}
            className={`w-full p-3.5 rounded-xl text-left flex items-center justify-between transition-all cursor-pointer border-0 ${
              activeView === 'cam_setup'
                ? 'bg-[#282828] text-white shadow-[0_6px_20px_rgba(0,0,0,0.9)] translate-x-1'
                : 'bg-[#181818] hover:bg-[#222222] text-neutral-200 shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#121212] text-white">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white uppercase tracking-wide">
                  Setup Cam
                </div>
                <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                  Kết nối RTSP & Thêm cam
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-500" />
          </button>
        </div>

        {/* Bottom: Minimal Footer Info */}
        <div className="px-2 py-2 border-t border-white/[0.08] text-[10px] font-mono text-neutral-500 flex items-center justify-between">
          <span>TH TRUE MILK · SUMO</span>
          <span>v1.0</span>
        </div>

      </div>
    </aside>
  );
}
