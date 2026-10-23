import { CheckCircle2, ShieldCheck, Wifi } from 'lucide-react';

interface FooterTelemetryProps {
  toastMessage: string | null;
}

export default function FooterTelemetry({ toastMessage }: FooterTelemetryProps) {
  return (
    <footer className="h-9 border-t border-white/[0.08] bg-[#0c0e14] px-6 flex items-center justify-between z-20 text-xs text-neutral-400 select-none">
      {/* Left */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-neutral-200 font-medium">Trạm Máy Chủ Edge AI · Cụm Trang Trại #1</span>
        </div>
        <span className="text-neutral-700">|</span>
        <div className="hidden sm:flex items-center gap-1.5 text-neutral-400 font-mono text-[11px]">
          <span>GPU RTX 4090:</span>
          <span className="text-emerald-400 font-medium">Hoạt động bình thường (30 FPS)</span>
        </div>
      </div>

      {/* Middle: Toast Alert Notification Pill */}
      {toastMessage && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-12 z-50 px-4 py-2 rounded-lg bg-[#1a1e2b] border border-amber-500/40 text-amber-200 text-xs shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Right */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          <span>Mạng LAN: 45 Mbps</span>
        </div>
        <span className="text-neutral-700">|</span>
        <div className="flex items-center gap-1.5 text-[11px]">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
          <span>Hệ thống bảo vệ 24/7</span>
        </div>
      </div>
    </footer>
  );
}
