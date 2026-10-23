import { useEffect, useState } from 'react';
import { 
  Search, 
  Clock,
  Activity,
  Wifi,
  Cpu,
  Droplets,
  Bot
} from 'lucide-react';
import { ClusterInfo } from '../types';

interface HeaderProps {
  clusters: ClusterInfo[];
  selectedClusterId: string;
  onSelectCluster: (clusterId: string) => void;
  onOpenAddDevice: () => void;
  onOpenCommandPalette: () => void;
  criticalAlertsCount: number;
  onlineDevicesCount: number;
  totalDevicesCount: number;
}

export default function Header({
  clusters,
  selectedClusterId,
  onSelectCluster,
  onOpenAddDevice,
  onOpenCommandPalette,
  criticalAlertsCount,
  onlineDevicesCount,
  totalDevicesCount,
}: HeaderProps) {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        })
      );
      setDateStr(
        now.toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 border-b border-[#1E293B] bg-[#070B14] px-5 flex items-center justify-between z-30 select-none shrink-0 w-full relative">
      
      {/* 1. LEFT: Sumo Robotics Logo + SCADA System Title + PLC/PoE Badges */}
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-3">
          <img 
            src="/assets/logos/logo-yellow.png" 
            alt="Sumo Robotics" 
            className="h-10 w-auto object-contain cursor-pointer hover:opacity-90 transition-opacity"
            title="Sumo Robotics Vietnam (SumoLab)"
          />
          <div>
            <div className="text-[12px] font-mono font-bold text-amber-400 tracking-wider flex items-center gap-1.5">
              <span>SUMOLAB AI-SCADA IOC</span>
              <span className="text-[10px] text-neutral-500">//</span>
              <span className="text-white text-[11px]">SMART DAIRY</span>
            </div>
            <div className="text-[10px] font-mono text-neutral-400 flex items-center gap-2 mt-0.5">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                PLC S7-1200: ONLINE (12ms)
              </span>
              <span className="text-neutral-600">|</span>
              <span className="text-cyan-400 hidden sm:inline">PoE Switch: 72/72 Cam Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MIDDLE: Master Farm Overview Status Bar (100% Ground Truth KPIs) */}
      <div className="hidden xl:flex items-center gap-4 text-xs font-mono bg-[#0F172A]/80 border border-[#1E293B] px-3.5 py-1.5 rounded-lg">
        <div className="flex items-center gap-1.5">
          <span className="text-neutral-400">Tổng đàn:</span>
          <strong className="text-white font-bold">20.717</strong>
          <span className="text-[10px] text-neutral-500">(12 chuồng)</span>
        </div>

        <span className="h-3 w-[1px] bg-white/[0.1]" />

        <div className="flex items-center gap-1.5">
          <span className="text-neutral-400">THI TB:</span>
          <strong className="text-emerald-400 font-bold">71.4</strong>
          <span className="text-[10px] text-emerald-300">An toàn</span>
        </div>

        <span className="h-3 w-[1px] bg-white/[0.1]" />

        <div className="flex items-center gap-1.5">
          <Droplets className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-neutral-400">Tiết kiệm nước:</span>
          <strong className="text-cyan-300 font-bold">-51.6%</strong>
        </div>

        <span className="h-3 w-[1px] bg-white/[0.1]" />

        <div className="flex items-center gap-1.5">
          <Bot className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-neutral-400">Robot AGV:</span>
          <strong className="text-purple-300 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
            ACTIVE
          </strong>
        </div>
      </div>

      {/* 3. RIGHT: Search (Ctrl+K) + Real-time Clock + TH True Milk Logo on Crisp White Card */}
      <div className="flex items-center gap-3">
        {/* Search / Command Palette */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] border border-[#1E293B] rounded-lg text-xs font-mono text-neutral-400 hover:text-white transition-all cursor-pointer"
          title="Tìm kiếm nhanh (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-amber-400" />
          <span>Tìm nhanh...</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white/[0.06] rounded text-neutral-400">
            Ctrl K
          </kbd>
        </button>

        {/* Digital Clock */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A] border border-[#1E293B] font-mono text-xs text-neutral-300">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-white font-bold">{timeStr}</span>
          <span className="text-neutral-500">·</span>
          <span className="text-neutral-400 text-[11px]">{dateStr}</span>
        </div>

        {/* Vertical Divider */}
        <div className="h-6 w-[1px] bg-white/[0.1] hidden sm:block" />

        {/* TH True Milk Logo on Pure White Card (Exact Ground Truth Requirement) */}
        <div 
          className="bg-white rounded-lg px-3 py-1.5 shadow-md flex items-center justify-center hover:bg-neutral-50 transition-colors"
          title="Tập đoàn TH True Milk — Đối tác đồng hành"
        >
          <img 
            src="/assets/logos/th_milk_clean.png" 
            alt="TH True Milk" 
            className="h-8 w-auto object-contain"
          />
        </div>
      </div>

    </header>
  );
}
