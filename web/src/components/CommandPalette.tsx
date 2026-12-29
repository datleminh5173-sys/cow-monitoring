import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  Map,
  Video,
  HeartPulse,
  LayoutDashboard,
  Camera,
  Shield,
  ArrowRight,
  Fingerprint,
  X,
  AlertTriangle,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { MainNavView } from './SidebarDrawer';
import { getStoredCowProfiles, CowProfile } from '../lib/cowStore';
import { getStoredCameras, CameraDef } from '../lib/cameraStore';

interface CommandItem {
  id: string;
  group: 'views' | 'cows' | 'cameras';
  title: string;
  subtitle: string;
  badge?: string;
  badgeTone?: 'emerald' | 'rose' | 'amber' | 'sky' | 'slate';
  monoTag?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectView: (view: MainNavView) => void;
  onSelectCow: (cowId: string) => void;
  onDispatchToast?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

const BADGE_CLASSES: Record<string, Record<'dark' | 'light', string>> = {
  emerald: {
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    light: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  rose: {
    dark: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    light: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  amber: {
    dark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    light: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  sky: {
    dark: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    light: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  slate: {
    dark: 'bg-white/5 text-slate-300 border-white/10',
    light: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export default function CommandPalette({
  isOpen,
  onClose,
  onSelectView,
  onSelectCow,
  onDispatchToast,
  theme = 'dark',
}: CommandPaletteProps) {
  const isLight = theme === 'light';
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const cows: CowProfile[] = useMemo(() => {
    if (!isOpen) return [];
    try {
      return getStoredCowProfiles();
    } catch {
      return [];
    }
  }, [isOpen]);

  const cameras: CameraDef[] = useMemo(() => {
    if (!isOpen) return [];
    try {
      return getStoredCameras();
    } catch {
      return [];
    }
  }, [isOpen]);

  const items: CommandItem[] = useMemo(() => {
    const viewItems: CommandItem[] = [
      {
        id: 'view-overview',
        group: 'views',
        title: 'Tổng quan điều hành',
        subtitle: 'KPI đàn bò, cảnh báo sức khỏe & trạng thái camera AI',
        badge: 'Bento',
        badgeTone: 'sky',
        onSelect: () => onSelectView('overview'),
      },
      {
        id: 'view-housing',
        group: 'views',
        title: 'Bản đồ Chuồng Nuôi',
        subtitle: 'Sơ đồ không gian 166m × 33.3m, vùng ăn & camera trần',
        badge: 'Map',
        badgeTone: 'emerald',
        onSelect: () => onSelectView('housing_barn'),
      },
      {
        id: 'view-milking',
        group: 'views',
        title: 'Bản đồ Chuồng Vắt Sữa Rotary',
        subtitle: 'Giám sát mâm xoay vắt sữa, hố nhúng móng & khu khám',
        badge: 'Map',
        badgeTone: 'emerald',
        onSelect: () => onSelectView('milking_barn'),
      },
      {
        id: 'view-video',
        group: 'views',
        title: 'Tường Camera Live AI',
        subtitle: 'Xem đồng thời các luồng RTSP & bounding box YOLO26',
        badge: 'Live',
        badgeTone: 'sky',
        onSelect: () => onSelectView('video_wall'),
      },
      {
        id: 'view-health',
        group: 'views',
        title: 'Hồ sơ Bò & Tra cứu Danh tính',
        subtitle: 'Thẻ tai RFID, nhận diện vân bò (Re-ID 256-D) & bệnh án',
        badge: 'Re-ID',
        badgeTone: 'amber',
        onSelect: () => onSelectView('cow_health'),
      },
      {
        id: 'view-cam-setup',
        group: 'views',
        title: 'Cấu hình Camera & RTSP',
        subtitle: 'Quản lý nguồn video, vị trí lắp đặt & độ phân giải',
        badge: 'Config',
        badgeTone: 'slate',
        onSelect: () => onSelectView('camera_setup'),
      },
      {
        id: 'view-admin',
        group: 'views',
        title: 'Cổng Quản trị Hệ thống',
        subtitle: 'Nhật ký vận hành, phân quyền & cấu hình trang trại',
        badge: 'Admin',
        badgeTone: 'slate',
        onSelect: () => onSelectView('admin_portal'),
      },
    ];

    const cowItems: CommandItem[] = cows.map((cow) => {
      const tone =
        cow.healthStatus === 'critical'
          ? 'rose'
          : cow.healthStatus === 'warning'
            ? 'amber'
            : 'emerald';
      const label =
        cow.healthStatus === 'critical'
          ? 'Nguy cấp'
          : cow.healthStatus === 'warning'
            ? 'Theo dõi'
            : 'Bình thường';
      return {
        id: `cow-${cow.cowId}`,
        group: 'cows',
        title: `${cow.cowId} · ${cow.breed}`,
        subtitle: `${cow.barnLocation} · ${cow.diseaseName || 'Không phát hiện bất thường'}`,
        monoTag: cow.rfidTag,
        badge: label,
        badgeTone: tone,
        onSelect: () => {
          onSelectCow(cow.cowId);
          onSelectView('cow_health');
          onDispatchToast?.(`Đã mở hồ sơ cá thể ${cow.cowId} (${cow.rfidTag})`);
        },
      };
    });

    const camItems: CommandItem[] = cameras.slice(0, 24).map((cam) => ({
      id: `cam-${cam.id}`,
      group: 'cameras',
      title: `${cam.code} — ${cam.name || cam.barnType}`,
      subtitle: cam.barnType === 'milking' ? 'Khu vực Chuồng Vắt Sữa Rotary' : 'Khu vực Chuồng Nuôi',
      monoTag: cam.id,
      badge: cam.barnType === 'milking' ? 'Vắt sữa' : 'Chuồng nuôi',
      badgeTone: 'sky',
      onSelect: () => {
        onSelectView(cam.barnType === 'milking' ? 'milking_barn' : 'housing_barn');
        onDispatchToast?.(`Đã chuyển tới bản đồ chứa ${cam.code}`);
      },
    }));

    return [...viewItems, ...cowItems, ...camItems];
  }, [cows, cameras, onSelectView, onSelectCow, onDispatchToast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show all views + first 6 cows + first 4 cameras by default for crisp scanability
      return [
        ...items.filter((i) => i.group === 'views'),
        ...items.filter((i) => i.group === 'cows').slice(0, 6),
        ...items.filter((i) => i.group === 'cameras').slice(0, 4),
      ];
    }
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        (i.monoTag && i.monoTag.toLowerCase().includes(q)) ||
        (i.badge && i.badge.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, activeIndex, onClose]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-idx="${activeIndex}"]`);
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  if (!isOpen) return null;

  const groupMeta: Record<CommandItem['group'], { label: string }> = {
    views: { label: 'Màn hình & Bản đồ' },
    cows: { label: 'Cá thể bò (Mã / RFID / Vân bò)' },
    cameras: { label: 'Camera AI' },
  };

  const orderedGroups: CommandItem['group'][] = ['views', 'cows', 'cameras'];

  const renderIcon = (item: CommandItem) => {
    if (item.group === 'cameras') return <Camera className="w-4 h-4 shrink-0" />;
    if (item.group === 'cows') {
      if (item.badgeTone === 'rose') return <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />;
      if (item.badgeTone === 'amber') return <Activity className="w-4 h-4 shrink-0 text-amber-400" />;
      return <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />;
    }
    if (item.id === 'view-overview') return <LayoutDashboard className="w-4 h-4 shrink-0" />;
    if (item.id === 'view-housing' || item.id === 'view-milking') return <Map className="w-4 h-4 shrink-0" />;
    if (item.id === 'view-video') return <Video className="w-4 h-4 shrink-0" />;
    if (item.id === 'view-health') return <HeartPulse className="w-4 h-4 shrink-0" />;
    if (item.id === 'view-admin') return <Shield className="w-4 h-4 shrink-0" />;
    return <Fingerprint className="w-4 h-4 shrink-0" />;
  };

  let runningIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-[11vh] px-4 bg-black/65 backdrop-blur-[2px]"
      onMouseDown={onClose}
    >
      <div
        className={`w-full max-w-2xl rounded-xl border overflow-hidden shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-[#161616] border-[#2c2c2c] text-neutral-100'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Tìm nhanh mã bò, camera hoặc bản đồ"
      >
        {/* Top Search Bar (Corso floating search anatomy) */}
        <div
          className={`flex items-center gap-3 px-4 py-3.5 border-b ${
            isLight ? 'border-slate-200 bg-slate-50/70' : 'border-[#262626] bg-[#121212]'
          }`}
        >
          <Search className={`w-4 h-4 shrink-0 ${isLight ? 'text-slate-500' : 'text-sky-400'}`} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mã bò (VD: VN-0002), thẻ RFID, camera (CAM-05) hoặc bản đồ..."
            className={`w-full bg-transparent text-sm outline-none ${
              isLight
                ? 'placeholder:text-slate-400 text-slate-900'
                : 'placeholder:text-slate-500 text-slate-100'
            }`}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className={`p-1 rounded-md cursor-pointer ${
                isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'
              }`}
              aria-label="Xóa từ khóa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd
            className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border text-[11px] font-mono ${
              isLight
                ? 'bg-white border-slate-200 text-slate-500'
                : 'bg-[#111624] border-white/10 text-slate-400'
            }`}
          >
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[58vh] overflow-y-auto p-2 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center">
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Không tìm thấy kết quả cho <span className="font-mono">{query}</span>
              </p>
            </div>
          ) : (
            orderedGroups.map((groupKey) => {
              const groupItems = filtered.filter((item) => item.group === groupKey);
              if (groupItems.length === 0) return null;
              return (
                <div key={groupKey}>
                  <div
                    className={`px-2.5 py-1 text-[11px] font-medium ${
                      isLight ? 'text-slate-500' : 'text-slate-500'
                    }`}
                  >
                    {groupMeta[groupKey].label}
                  </div>
                  <div className="space-y-0.5">
                    {groupItems.map((item) => {
                      runningIdx += 1;
                      const currentIdx = runningIdx;
                      const isActive = currentIdx === activeIndex;
                      const badgeClass =
                        BADGE_CLASSES[item.badgeTone || 'slate'][isLight ? 'light' : 'dark'];

                      return (
                        <button
                          key={item.id}
                          data-idx={currentIdx}
                          onMouseEnter={() => setActiveIndex(currentIdx)}
                          onClick={() => {
                            item.onSelect();
                            onClose();
                          }}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            isActive
                              ? isLight
                                ? 'bg-sky-50 border-sky-200 text-slate-900'
                                : 'bg-[#111624] border-sky-500/40 text-white'
                              : isLight
                                ? 'border-transparent hover:bg-slate-50 text-slate-800'
                                : 'border-transparent hover:bg-white/[0.03] text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${
                                isLight
                                  ? 'bg-white border-slate-200 text-slate-600'
                                  : 'bg-[#080a0f] border-white/[0.08] text-slate-400'
                              }`}
                            >
                              {renderIcon(item)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium truncate flex items-center gap-2">
                                <span className="truncate">{item.title}</span>
                                {item.monoTag && (
                                  <span
                                    className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                                      isLight
                                        ? 'bg-slate-100 text-slate-600'
                                        : 'bg-white/[0.05] text-slate-400'
                                    }`}
                                  >
                                    {item.monoTag}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[12px] truncate ${
                                  isLight ? 'text-slate-500' : 'text-slate-400'
                                }`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.badge && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${badgeClass}`}
                              >
                                {item.badge}
                              </span>
                            )}
                            {isActive && (
                              <ArrowRight
                                className={`w-3.5 h-3.5 ${
                                  isLight ? 'text-sky-600' : 'text-sky-400'
                                }`}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Status Bar (Qiaomu Menu Bar Extra style) */}
        <div
          className={`flex items-center justify-between gap-2 px-4 py-2 border-t text-[11px] ${
            isLight
              ? 'border-slate-200 bg-slate-50 text-slate-500'
              : 'border-[#262626] bg-[#121212] text-neutral-500'
          }`}
        >
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              YOLO26s Re-ID 256-D sẵn sàng
            </span>
            <span className="hidden sm:inline">↑↓ chọn · Enter mở</span>
          </div>
          <span className="font-mono tabular-nums">Ctrl K</span>
        </div>
      </div>
    </div>
  );
}
