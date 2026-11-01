import { useState } from 'react';
import { ShieldCheck, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

interface HoofAnatomyDiagramProps {
  cowId: string;
  isTreated?: boolean;
}

export default function HoofAnatomyDiagram({ cowId, isTreated = false }: HoofAnatomyDiagramProps) {
  const [activeZone, setActiveZone] = useState<number | null>(4); // Default to Zone 4 (Ulcer)

  const zones = [
    { id: 1, name: 'Vùng 1: Đỉnh Móng (Toe)', desc: 'Mặt trước móng, phát triển dài ra khi không được mài mòn tự nhiên.' },
    { id: 2, name: 'Vùng 2: Đường Trắng (White Line)', desc: 'Ranh giới giữa thành móng cứng và đế móng, dễ bị sỏi cát dăm gây nứt rách áp xe.' },
    { id: 3, name: 'Vùng 3: Góc Gót Ngoài (Abaxial Wall)', desc: 'Vùng chịu lực vặn xoắn khi bò quay đầu, nguy cơ tách thành móng.' },
    { id: 4, name: 'Vùng 4: Vùng Loét Đế Rusterholz (Sole Ulcer)', desc: 'Điểm tì đè của xương bàn chân (P3). Vị trí loét sâu 3cm trên cá thể #' + cowId + ' gây đau đớn dữ dội.', isAffected: true },
    { id: 5, name: 'Vùng 5: Gót Móng Mềm (Heel Bulb)', desc: 'Đệm mỡ giảm xóc gót chân. Bò đang đi kiễng gót để tránh đau vùng 4.' },
    { id: 6, name: 'Vùng 6: Kẽ Móng Ngón (Interdigital Cleft)', desc: 'Nhiễm khuẩn kẽ ngón Treponema gây Viêm kẽ móng M2 (Digital Dermatitis).', isAffected: true }
  ];

  return (
    <div className="p-4 rounded-xl border border-white/[0.08] bg-[#0c0e14] space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
        <div>
          <h4 className="text-xs font-bold text-white flex items-center gap-2">
            <span>Sơ Đồ Giải Phẫu Đáy Móng Bò Chân Sau Phải (Bovine Claw Map)</span>
            {isTreated ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                ĐÃ DÁN GUỐC GỖ NÂNG CAO 2.5CM
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/15 text-rose-300 border border-rose-500/30 animate-pulse">
                PHÁT HIỆN TỔN THƯƠNG VÙNG 4 & 6
              </span>
            )}
          </h4>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Tiêu chuẩn giải phẫu thú y quốc tế (ICAR Claw Health Atlas) · Đối chiếu cá thể #{cowId}
          </p>
        </div>

        <div className="text-[10px] font-mono text-neutral-400 hidden sm:block">
          Nhấp vào từng vùng móng để xem chẩn đoán
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* SVG Hoof Sole Claw Diagram (5 cols) */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-3 rounded-xl bg-black/60 border border-white/[0.06] relative">
          <div className="flex items-center justify-between w-full text-[10px] font-mono text-neutral-400 px-2 pb-2">
            <span>Móng Ngoài (Bệnh)</span>
            <span>Móng Trong (Lành)</span>
          </div>

          <svg viewBox="0 0 240 260" className="w-52 h-56 select-none">
            {/* Outer Claw (Affected) */}
            <g className="cursor-pointer">
              {/* Outer Claw Base Silhouette */}
              <path
                d="M 40,220 C 30,180 25,90 60,30 C 75,10 95,15 105,35 C 115,70 115,180 100,225 C 85,245 50,240 40,220 Z"
                fill="#181c26"
                stroke={activeZone === 4 || activeZone === 6 ? '#f43f5e' : '#475569'}
                strokeWidth="2"
              />

              {/* Zone 1: Toe Tip */}
              <path
                d="M 60,30 C 75,10 95,15 105,35 L 98,60 C 85,55 70,55 60,60 Z"
                fill={activeZone === 1 ? '#38bdf8' : '#262f40'}
                onClick={() => setActiveZone(1)}
                className="hover:opacity-80 transition-opacity"
              />

              {/* Zone 2: White line */}
              <path
                d="M 33,120 C 30,80 40,50 60,60 L 65,75 C 50,70 45,95 47,120 Z"
                fill={activeZone === 2 ? '#38bdf8' : '#334155'}
                onClick={() => setActiveZone(2)}
                className="hover:opacity-80 transition-opacity"
              />

              {/* Zone 4: Sole Ulcer Site (Rusterholz) - DISEASE FOCUS */}
              <circle
                cx="72"
                cy="145"
                r="18"
                fill={isTreated ? '#10b981' : '#f43f5e'}
                fillOpacity={activeZone === 4 ? '0.9' : '0.7'}
                stroke="#fff"
                strokeWidth="2"
                onClick={() => setActiveZone(4)}
                className="animate-pulse"
              />
              <text x="72" y="150" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle" pointerEvents="none">
                Z4
              </text>

              {/* Zone 5: Heel Bulb */}
              <path
                d="M 40,220 C 50,240 85,245 100,225 L 95,195 C 75,200 60,195 50,190 Z"
                fill={activeZone === 5 ? '#38bdf8' : '#1e293b'}
                onClick={() => setActiveZone(5)}
                className="hover:opacity-80 transition-opacity"
              />

              {/* Zone 6: Interdigital Cleft (Between the two claws) */}
              <rect
                x="106"
                y="80"
                width="28"
                height="70"
                rx="6"
                fill={isTreated ? '#10b981' : '#f43f5e'}
                fillOpacity="0.8"
                stroke="#fda4af"
                strokeWidth="1.5"
                onClick={() => setActiveZone(6)}
                className="animate-pulse"
              />
              <text x="120" y="120" fill="#fff" fontSize="10" fontWeight="bold" textAnchor="middle" pointerEvents="none">
                Z6
              </text>
            </g>

            {/* Inner Claw (Sound Claw - Wooden Block Attached) */}
            <g className="cursor-pointer">
              <path
                d="M 200,220 C 210,180 215,90 180,30 C 165,10 145,15 135,35 C 125,70 125,180 140,225 C 155,245 190,240 200,220 Z"
                fill="#1e293b"
                stroke="#64748b"
                strokeWidth="2"
              />

              {/* Wooden Block Overlay on Sound Claw */}
              <rect
                x="142"
                y="50"
                width="52"
                height="150"
                rx="8"
                fill="#d97706"
                fillOpacity="0.4"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 2"
              />
              <text x="168" y="130" fill="#fbbf24" fontSize="10" fontWeight="bold" textAnchor="middle" pointerEvents="none">
                GUỐC GỖ
              </text>
              <text x="168" y="145" fill="#fef3c7" fontSize="8" textAnchor="middle" pointerEvents="none">
                (+2.5cm)
              </text>
            </g>
          </svg>

          <div className="text-[10px] text-amber-400 font-mono mt-1 text-center">
            * Móng trong dán guốc gỗ nâng cao 2.5cm giúp móng ngoài đau không chạm sàn
          </div>
        </div>

        {/* Detailed Zone Description & Clinical Work Order (7 cols) */}
        <div className="md:col-span-7 space-y-3">
          <div className="space-y-1.5">
            {zones.map(z => {
              const isSelected = activeZone === z.id;
              return (
                <div
                  key={z.id}
                  onClick={() => setActiveZone(z.id)}
                  className={`p-2.5 rounded-lg border transition-all cursor-pointer text-xs ${
                    isSelected 
                      ? 'border-amber-500 bg-amber-500/[0.08] text-white shadow-sm ring-1 ring-amber-500/20' 
                      : (z.isAffected 
                          ? 'border-rose-500/30 bg-rose-950/15 text-neutral-300 hover:border-rose-400' 
                          : 'border-white/[0.05] bg-black/40 text-neutral-400 hover:border-white/[0.1]')
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      {z.isAffected && <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />}
                      <span>{z.name}</span>
                    </span>
                    {z.isAffected && (
                      <span className="text-[10px] font-mono font-bold text-rose-300 bg-rose-500/20 px-1.5 py-0.2 rounded border border-rose-500/30">
                        VỊ TRÍ TỔN THƯƠNG
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-300 mt-1 leading-relaxed">
                    {z.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-lg bg-black/60 border border-emerald-500/30 text-xs space-y-1">
            <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Chỉ Định Can Thiệp Gọt Móng (Treatment Protocol):</span>
            </div>
            <p className="text-neutral-300 text-[11px] leading-relaxed">
              Mài hạ thấp độ dày móng ngoài bị đau, cố định guốc gỗ (Technobase Polyurethane) vào móng trong khỏe mạnh. Bôi gel sát trùng đồng sunfat và băng kín 3 ngày.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
