import { useEffect, useState } from 'react';
import { 
  Search, 
  Camera, 
  Building2, 
  Droplets, 
  Bot, 
  GitBranch, 
  RotateCw, 
  Plus, 
  Zap,
  X
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action: string) => void;
  onOpenAddDevice: () => void;
}

export default function CommandPalette({
  isOpen,
  onClose,
  onSelectAction,
  onOpenAddDevice
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands = [
    { id: 'tab_multi_barn', label: 'Quản Lý Đa Chuồng — Ma Trận 12 Chuồng Quy Chuẩn 60m × 24m', category: 'Phân Hệ SumoLab', icon: Building2, hotkey: '1' },
    { id: 'tab_standard_cameras', label: 'Mặt Bằng Chuồng Nuôi & Vắt Sữa — 8 Camera AI 2D/3D (Fig. 3 TH True Milk)', category: 'Phân Hệ SumoLab', icon: Camera, hotkey: '1' },
    { id: 'tab_smart_cooling', label: 'Làm Mát Thông Minh — Thân Nhiệt Hồng Ngoại & Tiết Kiệm 50% Nước (Slide 14)', category: 'Phân Hệ SumoLab', icon: Droplets, hotkey: '3' },
    { id: 'tab_feed_agv', label: 'Robot AGV Máng Cỏ — AI Ước Lượng Thể Tích & Giảm 70% Nhân Công (Slide 14)', category: 'Phân Hệ SumoLab', icon: Bot, hotkey: '4' },
    { id: 'tab_drafting_gate', label: 'Cổng Tách Đàn & Bệnh Xá — AI Dáng Đi & Gạt Bò Què PLC (Slide 06 & 08)', category: 'Phân Hệ SumoLab', icon: GitBranch, hotkey: '5' },
    { id: 'tab_closed_loop', label: 'Quy Trình 6 Bước O&M — Đánh Giá Mô Hình AI 20.717 Cá Thể (Slide 07 & 12)', category: 'Phân Hệ SumoLab', icon: RotateCw, hotkey: '6' },
    { id: 'action_heat_stress', label: 'Kích Hoạt Làm Mát Cấp Tốc Trước Vắt Sữa (Pre-Milking Boost)', category: 'Điều Khiển Chấp Hành', icon: Zap, hotkey: 'B' },
    { id: 'action_start_agv', label: 'Khởi Động Robot AGV Vun Cỏ Máng Ăn Tự Động', category: 'Điều Khiển Chấp Hành', icon: Bot, hotkey: 'A' },
    { id: 'action_route_cow', label: 'Lệnh PLC Gạt Bò Khập Khiễng #VN-8842 Sang Bệnh Xá T-02', category: 'Điều Khiển Chấp Hành', icon: GitBranch, hotkey: 'G' },
    { id: 'action_add_device', label: 'Thêm Camera / Cảm Biến Chuồng Trại Mới', category: 'Cài Đặt', icon: Plus, hotkey: 'N' },
  ];

  const filteredCommands = commands.filter(cmd =>
    cmd.label.toLowerCase().includes(query.toLowerCase()) ||
    cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 p-4 select-none">
      <div 
        className="w-full max-w-2xl bg-[#0c0e14] border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-3.5 border-b border-white/[0.08] flex items-center gap-3 bg-[#121620]">
          <Search className="w-5 h-5 text-amber-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Tìm kiếm phân hệ SumoLab, điều khiển quạt, béc phun, AGV, lệnh PLC... (Esc để thoát)"
            className="flex-1 bg-transparent text-sm text-white placeholder-neutral-500 focus:outline-none font-sans"
            autoFocus
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/[0.06] text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Command List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-xs font-mono text-neutral-500">
              Không tìm thấy lệnh hoặc phân hệ phù hợp.
            </div>
          ) : (
            filteredCommands.map(cmd => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  onClick={() => {
                    if (cmd.id === 'action_add_device') {
                      onClose();
                      onOpenAddDevice();
                    } else {
                      onSelectAction(cmd.id);
                      onClose();
                    }
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-amber-500/10 hover:border-amber-500/30 border border-transparent text-left transition-all group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/[0.04] group-hover:bg-amber-500/20 text-neutral-400 group-hover:text-amber-400 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-white group-hover:text-amber-300 transition-colors">
                        {cmd.label}
                      </div>
                      <div className="text-[10px] font-mono text-neutral-500">
                        {cmd.category}
                      </div>
                    </div>
                  </div>

                  <kbd className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] border border-white/[0.08] text-neutral-400 group-hover:text-white">
                    {cmd.hotkey}
                  </kbd>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-2.5 bg-[#080a0f] border-t border-white/[0.08] flex items-center justify-between text-[10.5px] font-mono text-neutral-500">
          <span>Hệ Thống SumoLab × TH True Milk</span>
          <span>Dùng phím ↑ ↓ để di chuyển · Enter để chọn</span>
        </div>
      </div>
    </div>
  );
}
