import { useEffect, useState } from 'react';
import { Terminal, ShieldCheck, Activity } from 'lucide-react';

interface PlcLog {
  time: string;
  source: string;
  payload: string;
  type: 'plc' | 'ai' | 'iot' | 'alert';
}

export default function PlcTicker() {
  const [logs, setLogs] = useState<PlcLog[]>([
    { time: '14:22:05', source: 'PLC-S7-1200', payload: 'Write %Q0.1 = 1 (Mist Valve ON - Chu kỳ 3m/5m Chuồng B-01)', type: 'plc' },
    { time: '14:22:01', source: 'EDGE-AI-CAM02', payload: 'Cá thể #VN-8842 phát hiện dáng đi Sprecher 3.8 -> Lập trình xung %Q0.4 mở Cổng T-01', type: 'alert' },
    { time: '14:21:55', source: 'ORBBEC-CAM04', payload: 'Máng ăn B-01 quét 3D PointCloud: Hụt cỏ tầm với 0-80cm -> Kích hoạt AGV #01', type: 'ai' },
    { time: '14:21:40', source: 'FLIR-CAM06', payload: 'Nhiệt độ bề mặt da lưng trung bình: 38.7°C | Chỉ số THI = 71.4 (Bình thường)', type: 'iot' },
    { time: '14:21:30', source: 'POE-SWITCH-GIGABIT', payload: '72/72 Luồng Camera Cat6 PoE kết nối ổn định · Băng thông 184 Mbps', type: 'plc' },
  ]);

  const [activeLogIndex, setActiveLogIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveLogIndex(prev => (prev + 1) % logs.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [logs.length]);

  const current = logs[activeLogIndex];

  return (
    <div className="h-9 bg-[#05080f] border-t border-[#1E293B] px-4 flex items-center justify-between text-xs font-mono select-none shrink-0 z-20">
      {/* Left indicator */}
      <div className="flex items-center gap-2 text-neutral-400">
        <Terminal className="w-3.5 h-3.5 text-cyan-400" />
        <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
          PLC TELEMETRY & EVENT BUS:
        </span>
      </div>

      {/* Center scrolling active log */}
      <div className="flex-1 overflow-hidden px-4">
        <div className="flex items-center gap-2 truncate animate-in fade-in duration-300">
          <span className="text-neutral-500 text-[10px]">[{current.time}]</span>
          <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold ${
            current.type === 'alert' 
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
              : (current.type === 'plc' 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                  : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30')
          }`}>
            {current.source}
          </span>
          <span className="text-neutral-200 text-[11px] truncate">
            {current.payload}
          </span>
        </div>
      </div>

      {/* Right status */}
      <div className="hidden md:flex items-center gap-3 text-[10px] text-neutral-400">
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          PROFINET: Chu kỳ 12ms
        </span>
        <span className="text-neutral-600">|</span>
        <span className="text-neutral-300">Giao thức: S7Comm / Modbus TCP</span>
      </div>
    </div>
  );
}
