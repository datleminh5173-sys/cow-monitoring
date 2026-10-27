import { useState } from 'react';
import { 
  Plus, 
  Camera, 
  Cpu, 
  Radio, 
  Layers, 
  Search, 
  RefreshCw, 
  Trash2, 
  Play, 
  Server,
  Network,
  List,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Zap,
  Truck
} from 'lucide-react';
import { Device, DeviceType } from '../types';

interface DeviceManagerViewProps {
  devices: Device[];
  onOpenAddDevice: () => void;
  onSelectCameraToView?: (camId: string) => void;
  onDispatchAction?: (msg: string) => void;
  onDeleteDevice?: (deviceId: string) => void;
}

export default function DeviceManagerView({
  devices,
  onOpenAddDevice,
  onSelectCameraToView,
  onDispatchAction,
  onDeleteDevice
}: DeviceManagerViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'topology'>('inventory');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPingingAll, setIsPingingAll] = useState(false);

  const filteredDevices = devices.filter(d => {
    const matchesType = filterType === 'all' || d.type === filterType;
    const matchesSearch = 
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.ipAddress.includes(searchQuery) ||
      d.barnId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const getDeviceIcon = (type: DeviceType) => {
    switch (type) {
      case 'camera_colorvu':
      case 'camera_varifocal':
        return Camera;
      case 'camera_rgbd':
        return Layers;
      case 'edge_ai_box':
        return Cpu;
      case 'iot_sensor':
        return Radio;
      case 'tmr_truck':
        return Truck;
      default:
        return Server;
    }
  };

  const handlePingAll = () => {
    setIsPingingAll(true);
    onDispatchAction?.('[PING TEST] Đang gửi gói tin ICMP Ping kiểm tra toàn bộ 128 thiết bị trong mạng LAN 192.168.10.0/24...');
    setTimeout(() => {
      setIsPingingAll(false);
      onDispatchAction?.('[PING TEST] Toàn bộ thiết bị phản hồi tốt: Độ trễ trung bình 3.2ms. Không có thiết bị rớt mạng!');
    }, 2000);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-4 sm:p-6 space-y-4 bg-[#0c0e14]">
      {/* Top Header & Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">Quản Trị Hạ Tầng & Kết Nối Thiết Bị</h2>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              100% Online
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            Quản lý địa chỉ IP, luồng RTSP, mô hình AI gán trên từng camera và sơ đồ mạng PLC
          </p>
        </div>

        {/* View Switcher: Device Inventory vs Topology Diagram */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#141721] p-1 rounded-lg border border-white/[0.08]">
            <button
              onClick={() => setActiveSubTab('inventory')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                activeSubTab === 'inventory' 
                  ? 'bg-white/10 text-white font-semibold shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Danh Sách Thiết Bị ({devices.length})</span>
            </button>
            <button
              onClick={() => setActiveSubTab('topology')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                activeSubTab === 'topology' 
                  ? 'bg-white/10 text-white font-semibold shadow-sm' 
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Network className="w-3.5 h-3.5 text-amber-400" />
              <span>Sơ Đồ Kết Nối Hạ Tầng Mạng</span>
            </button>
          </div>

          <button
            onClick={handlePingAll}
            disabled={isPingingAll}
            className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-neutral-200 border border-white/[0.08] text-xs rounded-lg flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="Kiểm tra ping toàn bộ thiết bị"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPingingAll ? 'animate-spin text-amber-400' : 'text-neutral-400'}`} />
            <span>{isPingingAll ? 'Đang ping...' : 'Ping Toàn Mạng'}</span>
          </button>

          <button
            onClick={onOpenAddDevice}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-lg flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Thêm Thiết Bị Mới</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: DEVICE INVENTORY */}
      {activeSubTab === 'inventory' && (
        <div className="flex-1 flex flex-col overflow-hidden space-y-4">
          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo IP, Tên, Chuồng..."
                  className="pl-8 pr-3 py-1.5 bg-[#141721] border border-white/[0.08] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500/40 w-56"
                />
              </div>

              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="px-3 py-1.5 bg-[#141721] border border-white/[0.08] rounded-lg text-xs text-neutral-300 focus:outline-none focus:border-amber-500/40 cursor-pointer"
              >
                <option value="all">Tất Cả Loại Thiết Bị</option>
                <option value="camera_colorvu">Camera Hikvision ColorVu (Lối đi / Chuồng)</option>
                <option value="camera_rgbd">Camera Chiều Sâu Orbbec RGB-D (Máng cỏ)</option>
                <option value="camera_varifocal">Camera Varifocal Zoom 4K (Dàn Rotary)</option>
                <option value="edge_ai_box">Máy Trạm GPU Edge AI Box</option>
                <option value="iot_sensor">Cảm Biến Môi Trường THI / IoT</option>
              </select>
            </div>

            <div className="text-xs text-neutral-400 font-mono">
              Hiển thị <strong className="text-white">{filteredDevices.length}</strong> / {devices.length} thiết bị
            </div>
          </div>

          {/* Grid of Devices */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDevices.map(dev => {
                const Icon = getDeviceIcon(dev.type);
                return (
                  <div
                    key={dev.id}
                    className="p-5 rounded-xl border border-white/[0.08] bg-[#141721] flex flex-col justify-between space-y-3 hover:border-white/[0.14] transition-all shadow-sm group"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg border border-white/[0.08] bg-white/[0.03] flex items-center justify-center text-amber-400 group-hover:border-amber-500/30 transition-colors">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                              {dev.name}
                            </h3>
                            <p className="text-[11px] text-neutral-400 mt-0.5 font-mono">{dev.hardwareModel}</p>
                          </div>
                        </div>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-500/20" />
                      </div>

                      <div className="p-3 rounded-lg bg-[#0c0e14] border border-white/[0.06] my-3 space-y-1.5 text-xs font-mono">
                        <div className="flex justify-between text-neutral-400">
                          <span>Địa Chỉ IP:</span>
                          <span className="text-white font-semibold">{dev.ipAddress}:{dev.port}</span>
                        </div>
                        <div className="flex justify-between text-neutral-400">
                          <span>Vị Trí Ô Chuồng:</span>
                          <span className="text-amber-300 font-medium">{dev.clusterId} · Chuồng {dev.barnId}</span>
                        </div>
                        <div className="flex justify-between text-neutral-400">
                          <span>Giao Thức:</span>
                          <span className="text-emerald-400 font-medium">{dev.protocol}</span>
                        </div>
                        <div className="flex justify-between text-neutral-400">
                          <span>Độ Trễ / Ping:</span>
                          <span className="text-neutral-200">{dev.lastPing}</span>
                        </div>
                      </div>

                      {/* AI Capabilities Tags */}
                      <div className="flex flex-wrap gap-1">
                        {dev.aiCapabilities.map(cap => (
                          <span key={cap} className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] text-neutral-300 border border-white/[0.06]">
                            {cap}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {dev.streamUrl && (
                          <button
                            onClick={() => onSelectCameraToView?.(dev.id)}
                            className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 rounded-md text-[11px] flex items-center gap-1 font-medium transition-colors cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>Xem Luồng Live</span>
                          </button>
                        )}
                        <button
                          onClick={() => onDispatchAction?.(`Gói ICMP Ping tới ${dev.ipAddress} (${dev.name}): 3.2ms phản hồi`)}
                          className="px-2.5 py-1 bg-white/[0.04] hover:bg-white/[0.08] text-neutral-300 rounded-md text-[11px] transition-colors cursor-pointer"
                        >
                          Ping
                        </button>
                      </div>

                      <button
                        onClick={() => onDeleteDevice?.(dev.id)}
                        className="p-1 rounded text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Xóa thiết bị"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: NETWORK & HARDWARE TOPOLOGY DIAGRAM */}
      {activeSubTab === 'topology' && (
        <div className="flex-1 overflow-y-auto p-4 rounded-xl border border-white/[0.08] bg-[#141721] space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Network className="w-4 h-4 text-amber-400" />
                <span>Sơ Đồ Kết Nối Hạ Tầng Thiết Bị & Tích Hợp Cổng Phân Đàn TH True Milk</span>
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Mô hình đấu nối thực tế: Camera Hikvision/Orbbec → Switch PoE Công Nghiệp → Máy Trạm Edge AI → PLC S7-1200 Cổng Gạt & Hệ Thống Vắt Sữa Afimilk
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Sơ Đồ Chuẩn Trang Trại Số 01</span>
            </div>
          </div>

          {/* High-Resolution Diagram Preview */}
          <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-black p-4 flex items-center justify-center shadow-inner">
            <img 
              src="/media/so_do_ket_noi_thiet_bi.png" 
              alt="Sơ đồ kết nối thiết bị trang trại TH True Milk"
              className="max-h-[560px] w-auto object-contain rounded-lg shadow-lg"
            />
          </div>

          {/* Key Integration Explanations */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-2">
              <div className="font-bold text-amber-400 flex items-center gap-2">
                <Camera className="w-4 h-4" />
                <span>1. Tầng Thu Nhận Hình Ảnh</span>
              </div>
              <p className="text-neutral-300 leading-relaxed">
                Hệ thống camera ColorVu 4MP và RGB-D Depth truyền luồng RTSP qua cáp mạng quang nội bộ chống nhiễu về tủ rack kỹ thuật chuồng. Nguồn cấp chuẩn PoE 802.3at.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-2">
              <div className="font-bold text-blue-400 flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span>2. Tầng Tính Toán Edge AI</span>
              </div>
              <p className="text-neutral-300 leading-relaxed">
                Máy trạm GPU Edge Box đặt tại chuồng chạy mô hình YOLO26 Pose và Depth-Estimation với độ trễ dưới 20ms, đảm bảo phân tích dáng đi ngay khi bò vừa bước qua cổng.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0c0e14] border border-white/[0.06] space-y-2">
              <div className="font-bold text-emerald-400 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                <span>3. Tầng Chấp Hành PLC & Cổng Gạt</span>
              </div>
              <p className="text-neutral-300 leading-relaxed">
                Tín hiệu phân đàn từ phần mềm gửi qua giao thức Modbus-TCP / Profinet trực tiếp tới PLC Siemens S7-1200, điều khiển xi-lanh khí nén gạt bò bệnh vào ô thú y tự động.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
