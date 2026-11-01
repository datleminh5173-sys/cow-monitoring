import React, { useState } from 'react';
import {
  Camera,
  Cpu,
  Server,
  Network,
  Zap,
  Radio,
  Layers,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Play,
  RefreshCw,
  Maximize2,
  Minimize2,
  Info,
  Sliders,
  Shield,
  Activity,
  HardDrive,
  Eye,
  Wifi,
  ExternalLink,
  X
} from 'lucide-react';
import { Device } from '../types';

interface TopologyNode {
  id: string;
  name: string;
  tier: 'sensor' | 'network' | 'compute' | 'actuator';
  category: 'camera_colorvu' | 'camera_rgbd' | 'camera_varifocal' | 'sensor_thi' | 'switch_poe' | 'router_4g' | 'workstation' | 'ssd_storage' | 'plc_siemens' | 'gate_actuator' | 'cloud_server';
  model: string;
  ip: string;
  port?: string;
  mac: string;
  status: 'online' | 'warning' | 'offline';
  poeWatt?: number;
  pingMs: number;
  bandwidthMbps: number;
  protocol: string;
  location: string;
  description: string;
  connectedTo: string[]; // Node IDs this connects to
  streamUrl?: string;
  pos: { x: number; y: number }; // Relative percentage on canvas
}

interface DeviceTopologyDiagramProps {
  theme?: 'dark' | 'light';
  onSelectCameraToView?: (camId: string) => void;
  onDispatchAction?: (msg: string) => void;
  devices?: Device[];
}

export default function DeviceTopologyDiagram({
  theme = 'dark',
  onSelectCameraToView,
  onDispatchAction,
  devices = []
}: DeviceTopologyDiagramProps) {
  const isLight = theme === 'light';

  // Component States
  const [selectedNodeId, setSelectedNodeId] = useState<string>('EDGE-GPU-01');
  const [filterTier, setFilterTier] = useState<'all' | 'sensor' | 'network' | 'compute' | 'actuator'>('all');
  const [showAnimation, setShowAnimation] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [pingingNode, setPingingNode] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    onDispatchAction?.(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Comprehensive Hardware Nodes Topology
  const nodes: TopologyNode[] = [
    // TẦNG 1: THIẾT BỊ ĐẦU CUỐI & THU NHẬN (Cột 1: x: 10%)
    {
      id: 'CAM-01',
      name: 'Cam 01 · Lối Đi Cân Đo',
      tier: 'sensor',
      category: 'camera_colorvu',
      model: 'Hikvision DS-2CD2047G2-LU (ColorVu)',
      ip: '192.168.10.41',
      port: 'Port 1 (PoE+ 30W)',
      mac: 'BC:54:36:A1:09:41',
      status: 'online',
      poeWatt: 7.2,
      pingMs: 2.8,
      bandwidthMbps: 6.4,
      protocol: 'RTSP (H.265 / 4MP)',
      location: 'Cổng vào Chuồng Nuôi B142',
      description: 'Giám sát dáng đi (YOLO-Pose), phát hiện bò què Sprecher 1-5 & đọc OCR thẻ tai',
      connectedTo: ['SW-POE-01'],
      streamUrl: '/media/real_model_cbvd100_ai.mp4',
      pos: { x: 90, y: 110 }
    },
    {
      id: 'CAM-02',
      name: 'Cam 02 · Máng Cỏ 3D',
      tier: 'sensor',
      category: 'camera_rgbd',
      model: 'Orbbec Femto Bolt RGB-D Depth',
      ip: '192.168.10.42',
      port: 'Port 2 (PoE+ 30W)',
      mac: '44:85:00:2B:11:02',
      status: 'online',
      poeWatt: 9.8,
      pingMs: 3.1,
      bandwidthMbps: 12.8,
      protocol: 'WebRTC / PointCloud',
      location: 'Máng ăn trung tâm Chuồng Nuôi',
      description: 'Đo thể tích lớp cỏ TMR theo thời gian thực và phân tích hành vi ăn',
      connectedTo: ['SW-POE-01'],
      streamUrl: '/media/cbvd5_feedline.mp4',
      pos: { x: 90, y: 220 }
    },
    {
      id: 'CAM-05',
      name: 'Cam 05 · Lối Cào Phân',
      tier: 'sensor',
      category: 'camera_colorvu',
      model: 'Hikvision DS-2CD2047G2-LU (ColorVu)',
      ip: '192.168.10.45',
      port: 'Port 5 (PoE+ 30W)',
      mac: 'BC:54:36:A1:09:45',
      status: 'online',
      poeWatt: 7.0,
      pingMs: 2.4,
      bandwidthMbps: 6.2,
      protocol: 'RTSP (1080P 60FPS)',
      location: 'Hành lang di chuyển Bắc 28m',
      description: 'Nhận diện cá thể bò bị thương, tách đàn và di chuyển khập khiễng',
      connectedTo: ['SW-POE-01'],
      streamUrl: '/media/cow_ai_detect_overlay.mp4',
      pos: { x: 90, y: 330 }
    },
    {
      id: 'CAM-V01',
      name: 'Cam V-01 · Dàn Vắt Sữa',
      tier: 'sensor',
      category: 'camera_varifocal',
      model: 'Hikvision DS-2CD2647G2-LZS (Motorized Zoom)',
      ip: '192.168.10.71',
      port: 'Port 1 (PoE+ 30W)',
      mac: 'BC:54:36:B2:10:71',
      status: 'online',
      poeWatt: 8.5,
      pingMs: 3.4,
      bandwidthMbps: 8.0,
      protocol: 'RTSP 4K UltraHD',
      location: 'Cửa vào Mâm xoay Rotary 72 chỗ',
      description: 'Camera Zoom quang học bắt góc đọc mã tai RFID từ khoảng cách 12 mét',
      connectedTo: ['SW-POE-02'],
      streamUrl: '/media/cbvd5_milking_barn.mp4',
      pos: { x: 90, y: 440 }
    },
    {
      id: 'CAM-V04',
      name: 'Cam V-04 · Soi Nhiệt FLIR',
      tier: 'sensor',
      category: 'camera_varifocal',
      model: 'FLIR A500 Thermal Core + Optical',
      ip: '192.168.10.74',
      port: 'Port 4 (PoE+ 30W)',
      mac: '00:40:7F:E4:20:74',
      status: 'online',
      poeWatt: 11.2,
      pingMs: 3.8,
      bandwidthMbps: 14.5,
      protocol: 'RTSP / FLIR Radiometric',
      location: 'Trạm rửa & khử trùng vú trước vắt',
      description: 'Quét bản đồ nhiệt độ 4 bầu vú phát hiện sớm viêm vú thể tiềm ẩn (>39.5°C)',
      connectedTo: ['SW-POE-02'],
      streamUrl: '/media/cbvd5_housing_barn.mp4',
      pos: { x: 90, y: 550 }
    },
    {
      id: 'IOT-THI-01',
      name: 'Sensor THI · Môi Trường',
      tier: 'sensor',
      category: 'sensor_thi',
      model: 'Davis EnviroMonitor IoT + NH3/H2S',
      ip: '192.168.10.91',
      port: 'RS485 / Modbus-RTU',
      mac: 'E0:4F:43:9A:88:12',
      status: 'online',
      poeWatt: 1.8,
      pingMs: 5.2,
      bandwidthMbps: 0.1,
      protocol: 'MQTT / Modbus',
      location: 'Ô nằm cát Trung tâm Chuồng 01',
      description: 'Đo chỉ số Stress nhiệt THI, nồng độ khí amoniac và điều khiển quạt phun sương',
      connectedTo: ['SW-POE-01'],
      pos: { x: 90, y: 660 }
    },

    // TẦNG 2: HẠ TẦNG TRUYỀN DẪN QUANG & SWITCH POE+ (Cột 2: x: 38%)
    {
      id: 'SW-POE-01',
      name: 'Switch PoE+ Chuồng Nuôi',
      tier: 'network',
      category: 'switch_poe',
      model: 'TP-Link JetStream TL-SG3428MP (24-Port Gigabit)',
      ip: '192.168.10.2',
      port: '24x RJ45 PoE+ 802.3at + 4x SFP+ 10G',
      mac: 'E8:48:B8:31:AA:02',
      status: 'online',
      poeWatt: 168.4,
      pingMs: 1.1,
      bandwidthMbps: 210.5,
      protocol: 'IEEE 802.3at / LACP 10Gbps',
      location: 'Tủ Rack Kỹ Thuật Chuồng Nuôi 166m',
      description: 'Cấp nguồn PoE 48V cho 24 Camera IP chống ẩm, gom luồng cáp mạng Cat6 STP',
      connectedTo: ['EDGE-GPU-01', 'ROUTER-RUT200'],
      pos: { x: 380, y: 230 }
    },
    {
      id: 'SW-POE-02',
      name: 'Switch PoE+ Mâm Xoay',
      tier: 'network',
      category: 'switch_poe',
      model: 'Moxa EDS-P506E Industrial IP65 (8-Port)',
      ip: '192.168.10.3',
      port: '8x PoE+ Gigabit M12 Chống Rung',
      mac: '00:90:E8:22:1B:03',
      status: 'online',
      poeWatt: 72.0,
      pingMs: 1.3,
      bandwidthMbps: 88.0,
      protocol: 'IEEE 802.3at / RSTP Redundant',
      location: 'Tủ điện cách ly Trạm vắt sữa Rotary',
      description: 'Switch công nghiệp chịu ẩm 95% và môi trường amoniac, gom 6 Camera mâm xoay',
      connectedTo: ['EDGE-GPU-01'],
      pos: { x: 380, y: 500 }
    },
    {
      id: 'ROUTER-RUT200',
      name: 'Router Gateway Teltonika',
      tier: 'network',
      category: 'router_4g',
      model: 'Teltonika RUT200 Industrial Dual-SIM LTE',
      ip: '192.168.10.1',
      port: '2x 100M LAN/WAN + 4G LTE Cat 4',
      mac: '00:1E:42:FE:80:01',
      status: 'online',
      poeWatt: 4.5,
      pingMs: 12.4,
      bandwidthMbps: 45.0,
      protocol: 'WireGuard VPN / WAN Optical',
      location: 'Tủ Trung tâm Trại Số 01',
      description: 'Cổng kết nối Internet an toàn, định tuyến VPN mã hóa về máy chủ đám mây',
      connectedTo: ['CLOUD-SERVER'],
      pos: { x: 380, y: 680 }
    },

    // TẦNG 3: MÁY TRẠM XỬ LÝ BIÊN EDGE AI & LƯU TRỮ (Cột 3: x: 67%)
    {
      id: 'EDGE-GPU-01',
      name: 'Máy Trạm Edge AI GPU',
      tier: 'compute',
      category: 'workstation',
      model: 'NVIDIA RTX 4090 24GB + Intel Core i9-14900K',
      ip: '192.168.10.10',
      port: '2x 2.5GbE LAN + 10GbE SFP+ Quang',
      mac: 'D8:5E:D3:44:81:10',
      status: 'online',
      poeWatt: 420.0,
      pingMs: 0.8,
      bandwidthMbps: 340.0,
      protocol: 'CUDA 12.4 / TensorRT 10 / PyTorch',
      location: 'Phòng Điều Hành Kỹ Thuật Trại',
      description: 'Chạy suy luận YOLO-Vision 4-in-1, YOLO-Pose 18 khớp xương, độ trễ 11.8ms cho 30 camera',
      connectedTo: ['SSD-STORAGE', 'PLC-S71200', 'ROUTER-RUT200'],
      pos: { x: 670, y: 280 }
    },
    {
      id: 'SSD-STORAGE',
      name: 'Cụm Lưu Trữ NVMe Kép',
      tier: 'compute',
      category: 'ssd_storage',
      model: '2x Hiksemi WAVE 2TB PCIe Gen4 RAID-1',
      ip: 'Local Bus / PCIe x4',
      port: 'PCIe NVMe 7450 MB/s',
      mac: 'Internal SSD Hardware',
      status: 'online',
      poeWatt: 12.0,
      pingMs: 0.1,
      bandwidthMbps: 1200.0,
      protocol: 'NVMe Gen4 Direct DMA',
      location: 'Tích hợp bên trong Máy Trạm Edge AI',
      description: 'Lưu buffer rolling 30 ngày video MP4 CCTV, kho ảnh crop bò bệnh & telemetry AI',
      connectedTo: ['EDGE-GPU-01'],
      pos: { x: 670, y: 480 }
    },

    // TẦNG 4: TẦNG CHẤP HÀNH CÔNG NGHIỆP & CLOUD (Cột 4: x: 92%)
    {
      id: 'PLC-S71200',
      name: 'PLC Siemens Cổng Phân Đàn',
      tier: 'actuator',
      category: 'plc_siemens',
      model: 'Siemens SIMATIC S7-1200 (CPU 1214C DC/DC/DC)',
      ip: '192.168.10.20',
      port: 'Profinet RJ45 + 14 DI / 10 DQ Relay',
      mac: '00:1B:1B:5A:12:20',
      status: 'online',
      poeWatt: 18.5,
      pingMs: 1.5,
      bandwidthMbps: 1.2,
      protocol: 'Modbus-TCP / Profinet',
      location: 'Tủ điều khiển Cổng phân đàn ngã 3 chuồng',
      description: 'Nhận lệnh phân đàn từ máy trạm AI trong 20ms, kích hoạt xi-lanh gạt bò sang ô thú y',
      connectedTo: ['GATE-ACTUATOR'],
      pos: { x: 920, y: 230 }
    },
    {
      id: 'GATE-ACTUATOR',
      name: 'Xi-Lanh Khí Nén Cổng Gạt',
      tier: 'actuator',
      category: 'gate_actuator',
      model: 'SMC Pneumatic Double-Acting Cylinder (6 Bar)',
      ip: 'I/O Relay Q0.1 - Q0.4',
      port: 'Khí nén 6-8 Bar + Solenoid 24VDC',
      mac: 'Hardware Actuator Unit',
      status: 'online',
      poeWatt: 24.0,
      pingMs: 0.5,
      bandwidthMbps: 0.0,
      protocol: 'Digital 24V I/O Relay',
      location: 'Ngã 3 Phân Làn Hành Lang Về Chuồng',
      description: 'Cánh cửa gạt tự động mở 45 độ đưa bò bệnh (Què Sprecher 3+, sốt cao) vào ô T-02',
      connectedTo: [],
      pos: { x: 920, y: 420 }
    },
    {
      id: 'CLOUD-SERVER',
      name: 'TH True Milk / Sumo Cloud',
      tier: 'actuator',
      category: 'cloud_server',
      model: 'Cloud Platform (WebRTC + TimescaleDB)',
      ip: '103.20.144.88 (WAN Secure)',
      port: 'HTTPS 443 / WSS 8443 / WebRTC 50000',
      mac: 'Cloud Virtual Host',
      status: 'online',
      poeWatt: 0,
      pingMs: 18.2,
      bandwidthMbps: 65.0,
      protocol: 'HTTPS / WSS / WebRTC Live',
      location: 'Trung Tâm Dữ Liệu Tập Đoàn TH',
      description: 'Đồng bộ hồ sơ sức khỏe thú y, báo cáo KPI sản lượng sữa và truyền live video tới Mobile App',
      connectedTo: [],
      pos: { x: 920, y: 650 }
    }
  ];

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];

  // Helper filter
  const visibleNodes = nodes.filter(n => filterTier === 'all' || n.tier === filterTier);

  // Ping test handler
  const handlePingNode = (nodeId: string, nodeName: string, ip: string) => {
    setPingingNode(nodeId);
    showToast(`[PING TEST] Đang gửi 4 gói tin ICMP tới ${ip} (${nodeName})...`);
    setTimeout(() => {
      setPingingNode(null);
      showToast(`[PING TEST THÀNH CÔNG] ${ip}: 0% Packet Loss · Thời gian phản hồi 2.8ms.`);
    }, 1200);
  };

  const getNodeIcon = (cat: TopologyNode['category']) => {
    switch (cat) {
      case 'camera_colorvu':
      case 'camera_varifocal':
        return Camera;
      case 'camera_rgbd':
        return Layers;
      case 'sensor_thi':
        return Radio;
      case 'switch_poe':
        return Network;
      case 'router_4g':
        return Wifi;
      case 'workstation':
        return Cpu;
      case 'ssd_storage':
        return HardDrive;
      case 'plc_siemens':
        return Zap;
      case 'gate_actuator':
        return ArrowRight;
      case 'cloud_server':
        return Server;
      default:
        return Server;
    }
  };

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0c0e14] text-white'} select-none overflow-hidden`}>
      
      {/* 1. TOP TOOLBAR & CONTROLS */}
      <div className={`px-4 py-2.5 ${isLight ? 'bg-white border-slate-200' : 'bg-[#131418] border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        
        {/* Title & Live Status */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#18191d] border border-[#28292f] flex items-center justify-center text-neutral-200 shadow-sm">
            <Network className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-xs sm:text-sm font-bold uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-white'} font-mono`}>
                Sơ Đồ Hạ Tầng Mạng & Kết Nối Thiết Bị IoT / AI
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                12/12 Nút Hoạt Động
              </span>
            </div>
            <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-400'} font-sans mt-0.5`}>
              Mô hình đấu nối thực tế: Camera Hikvision/Orbbec → Switch PoE+ → Máy Trạm Edge AI GPU → PLC S7-1200 Cổng Gạt & TH Cloud
            </p>
          </div>
        </div>

        {/* Filter Pills & Interactive Toggles */}
        <div className="flex items-center gap-2">
          
          {/* Subsystem Tier Filter */}
          <div className={`flex items-center p-0.5 rounded-lg border ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} text-xs font-mono`}>
            {[
              { id: 'all', label: 'Toàn Bộ' },
              { id: 'sensor', label: 'Camera / Cảm Biến' },
              { id: 'network', label: 'Switch & Router' },
              { id: 'compute', label: 'Edge AI & SSD' },
              { id: 'actuator', label: 'PLC & Cổng Gạt' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterTier(tab.id as any)}
                className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                  filterTier === tab.id
                    ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                    : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Pulse Animation Toggle */}
          <button
            onClick={() => setShowAnimation(prev => !prev)}
            className={`px-2.5 py-1 rounded text-xs font-mono transition-all border cursor-pointer flex items-center gap-1.5 ${
              showAnimation
                ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                : 'bg-[#18191d] text-neutral-400 border border-[#28292f] hover:text-white'
            }`}
            title="Bật/Tắt dòng xung tín hiệu truyền dữ liệu trên dây cáp"
          >
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Xung Tín Hiệu</span>
          </button>

          {/* Toggle Cable Labels */}
          <button
            onClick={() => setShowLabels(prev => !prev)}
            className={`px-2.5 py-1 rounded text-xs font-mono transition-all border cursor-pointer flex items-center gap-1.5 ${
              showLabels
                ? 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                : 'bg-[#18191d] text-neutral-400 border border-[#28292f] hover:text-white'
            }`}
            title="Bật/Tắt nhãn chuẩn cáp mạng & giao thức"
          >
            <Info className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Nhãn Cáp</span>
          </button>

          {/* Zoom toggle */}
          <button
            onClick={() => setIsZoomed(prev => !prev)}
            className="p-1.5 rounded bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] cursor-pointer"
            title={isZoomed ? "Thu nhỏ kích thước tiêu chuẩn" : "Mở rộng góc nhìn sơ đồ"}
          >
            {isZoomed ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

        </div>

      </div>

      {/* 2. MAIN BODY: INTERACTIVE TOPOLOGY CANVAS (LEFT) + NODE INSPECTOR (RIGHT) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden p-3 gap-3">
        
        {/* ======================================================================= */}
        {/* CỘT TRÁI (8 COLS / 9 COLS): CANVAS SƠ ĐỒ ĐẤU NỐI KỸ THUẬT SVG          */}
        {/* ======================================================================= */}
        <div className={`lg:col-span-8 xl:col-span-9 flex flex-col rounded-xl border ${isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0f1013] border-[#24252a]'} overflow-hidden relative shadow-lg`}>
          
          {/* Header Bar of Diagram */}
          <div className={`px-4 py-2 border-b ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#131418] border-[#24252a]'} flex items-center justify-between text-xs font-mono shrink-0`}>
            {/* 4 Tier Markers Header */}
            <div className="grid grid-cols-4 w-full text-center">
              <div className="text-left pl-2">
                <span className="font-bold text-amber-400">1. THU NHẬN HÌNH ẢNH</span>
                <span className="text-[10px] text-neutral-500 block">30 Camera & Cảm Biến</span>
              </div>
              <div>
                <span className="font-bold text-sky-400">2. SWITCH POE+ & MẠNG</span>
                <span className="text-[10px] text-neutral-500 block">Cat6 STP · 48V PoE</span>
              </div>
              <div>
                <span className="font-bold text-emerald-400">3. EDGE AI & LƯU TRỮ</span>
                <span className="text-[10px] text-neutral-500 block">GPU RTX 4090 · 11.8ms</span>
              </div>
              <div className="text-right pr-2">
                <span className="font-bold text-purple-400">4. CHẤP HÀNH & CLOUD</span>
                <span className="text-[10px] text-neutral-500 block">PLC S7-1200 · Cổng Gạt</span>
              </div>
            </div>
          </div>

          {/* SVG Diagram Canvas */}
          <div className="flex-1 overflow-auto p-4 flex items-center justify-center relative">
            <svg
              viewBox="0 0 1060 760"
              className={`w-full h-full max-h-[720px] object-contain select-none transition-all duration-300 ${isZoomed ? 'scale-105' : 'scale-100'}`}
              style={{ minWidth: '880px' }}
            >
              <defs>
                {/* Grid pattern background */}
                <pattern id="topologyGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke={isLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.03)"} strokeWidth="1" />
                </pattern>

                {/* Cable Glow Filter */}
                <filter id="cableGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>

                {/* Animated dash animations for pulse signal flows */}
                <style>
                  {`
                    @keyframes cableFlow {
                      from { stroke-dashoffset: 40; }
                      to { stroke-dashoffset: 0; }
                    }
                    .animate-cable-flow {
                      animation: cableFlow 1.8s linear infinite;
                    }
                    .animate-cable-fast {
                      animation: cableFlow 0.9s linear infinite;
                    }
                  `}
                </style>
              </defs>

              {/* Grid Background */}
              <rect width="1060" height="760" fill="url(#topologyGrid)" />

              {/* ============================================================== */}
              {/* VẼ CÁC ĐƯỜNG DÂY CÁP KẾT NỐI (PHYSICAL CABLE PATHS)             */}
              {/* ============================================================== */}

              {/* Group 1: 4 Cáp Cat6 PoE từ Camera Chuồng Nuôi -> Switch PoE 01 */}
              {[
                { start: { x: 195, y: 110 }, end: { x: 380, y: 220 } },
                { start: { x: 195, y: 220 }, end: { x: 380, y: 230 } },
                { start: { x: 195, y: 330 }, end: { x: 380, y: 240 } },
                { start: { x: 195, y: 660 }, end: { x: 380, y: 260 } }
              ].map((c, i) => (
                <g key={`cable-p1-${i}`}>
                  {/* Outer base cable */}
                  <path
                    d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 90} ${c.start.y}, ${c.end.x - 90} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="2.5"
                    strokeOpacity="0.4"
                  />
                  {/* Flowing animated pulse */}
                  {showAnimation && (
                    <path
                      d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 90} ${c.start.y}, ${c.end.x - 90} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                      fill="none"
                      stroke="#fb923c"
                      strokeWidth="2.5"
                      strokeDasharray="6 8"
                      className="animate-cable-flow"
                    />
                  )}
                </g>
              ))}

              {/* Group 2: Cáp Cat6 từ Camera Mâm Xoay -> Switch PoE 02 */}
              {[
                { start: { x: 195, y: 440 }, end: { x: 380, y: 495 } },
                { start: { x: 195, y: 550 }, end: { x: 380, y: 510 } }
              ].map((c, i) => (
                <g key={`cable-p2-${i}`}>
                  <path
                    d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 80} ${c.start.y}, ${c.end.x - 80} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="2.5"
                    strokeOpacity="0.4"
                  />
                  {showAnimation && (
                    <path
                      d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 80} ${c.start.y}, ${c.end.x - 80} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                      fill="none"
                      stroke="#fb923c"
                      strokeWidth="2.5"
                      strokeDasharray="6 8"
                      className="animate-cable-flow"
                    />
                  )}
                </g>
              ))}

              {/* Group 3: Cáp Quang 10Gbps Uplink: Switch PoE 01 & 02 -> Máy Trạm Edge AI */}
              {[
                { start: { x: 485, y: 230 }, end: { x: 670, y: 270 } },
                { start: { x: 485, y: 500 }, end: { x: 670, y: 290 } }
              ].map((c, i) => (
                <g key={`cable-fiber-${i}`}>
                  <path
                    d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 80} ${c.start.y}, ${c.end.x - 80} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="3.5"
                    strokeOpacity="0.5"
                  />
                  {showAnimation && (
                    <path
                      d={`M ${c.start.x} ${c.start.y} C ${c.start.x + 80} ${c.start.y}, ${c.end.x - 80} ${c.end.y}, ${c.end.x} ${c.end.y}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="3.5"
                      strokeDasharray="8 10"
                      className="animate-cable-fast"
                    />
                  )}
                </g>
              ))}

              {/* Group 4: Local PCIe Direct DMA: Máy Trạm Edge AI -> SSD Storage */}
              <path
                d="M 720 340 L 720 480"
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeOpacity="0.5"
              />
              {showAnimation && (
                <path
                  d="M 720 340 L 720 480"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="3"
                  strokeDasharray="4 6"
                  className="animate-cable-flow"
                />
              )}

              {/* Group 5: Điều khiển Công Nghiệp Modbus-TCP: Máy Trạm AI -> PLC Siemens S7-1200 */}
              <path
                d="M 770 270 C 830 270, 860 230, 920 230"
                fill="none"
                stroke="#a855f7"
                strokeWidth="3.5"
                strokeOpacity="0.5"
              />
              {showAnimation && (
                <path
                  d="M 770 270 C 830 270, 860 230, 920 230"
                  fill="none"
                  stroke="#c084fc"
                  strokeWidth="3.5"
                  strokeDasharray="7 9"
                  className="animate-cable-fast"
                />
              )}

              {/* Group 6: Tín hiệu Relay 24VDC: PLC S7-1200 -> Xi Lanh Cổng Gạt */}
              <path
                d="M 970 280 L 970 420"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="3"
                strokeOpacity="0.5"
              />
              {showAnimation && (
                <path
                  d="M 970 280 L 970 420"
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="3"
                  strokeDasharray="5 7"
                  className="animate-cable-flow"
                />
              )}

              {/* Group 7: Uplink Internet & WireGuard VPN: Switch / Router -> Cloud */}
              <path
                d="M 485 240 C 560 240, 560 670, 920 650"
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                strokeDasharray="5 5"
                strokeOpacity="0.3"
              />
              <path
                d="M 485 680 L 920 650"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeOpacity="0.5"
              />

              {/* Labels on Cables */}
              {showLabels && (
                <g className="text-[9px] font-mono select-none" fill="#94a3b8">
                  {/* Cat6 PoE badge */}
                  <rect x="250" y="150" width="76" height="18" rx="4" fill="#0f1013" stroke="#ea580c" strokeWidth="1" />
                  <text x="288" y="162" textAnchor="middle" fill="#fb923c" fontSize="8.5" fontWeight="bold">Cat6 PoE 48V</text>

                  {/* 10G SFP+ badge */}
                  <rect x="540" y="235" width="76" height="18" rx="4" fill="#0f1013" stroke="#0284c7" strokeWidth="1" />
                  <text x="578" y="247" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontWeight="bold">Quang 10G SFP+</text>

                  {/* Modbus-TCP badge */}
                  <rect x="815" y="235" width="80" height="18" rx="4" fill="#0f1013" stroke="#a855f7" strokeWidth="1" />
                  <text x="855" y="247" textAnchor="middle" fill="#c084fc" fontSize="8.5" fontWeight="bold">Modbus-TCP 20ms</text>

                  {/* Relay 24V badge */}
                  <rect x="980" y="340" width="65" height="18" rx="4" fill="#0f1013" stroke="#f43f5e" strokeWidth="1" />
                  <text x="1012" y="352" textAnchor="middle" fill="#fb7185" fontSize="8.5" fontWeight="bold">Relay 24VDC</text>
                </g>
              )}

              {/* ============================================================== */}
              {/* VẼ CÁC NÚT THIẾT BỊ (INTERACTIVE TOPOLOGY NODES)                */}
              {/* ============================================================== */}
              {visibleNodes.map((node) => {
                const isSelected = selectedNodeId === node.id;
                const Icon = getNodeIcon(node.category);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.pos.x}, ${node.pos.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer transition-all duration-200"
                  >
                    {/* Selected Node Glow Halo */}
                    {isSelected && (
                      <rect
                        x="-10"
                        y="-10"
                        width="125"
                        height="75"
                        rx="12"
                        fill="none"
                        stroke="#71717a"
                        strokeWidth="2.5"
                        strokeDasharray="4 4"
                        className="animate-cable-flow"
                      />
                    )}

                    {/* Node Box Card */}
                    <rect
                      x="0"
                      y="0"
                      width="105"
                      height="56"
                      rx="8"
                      fill={isSelected ? '#2a2b30' : (isLight ? '#ffffff' : '#141519')}
                      stroke={isSelected ? '#71717a' : (isLight ? '#cbd5e1' : '#28292f')}
                      strokeWidth={isSelected ? '2' : '1.2'}
                      className="filter drop-shadow-md transition-colors"
                    />

                    {/* Top status LED indicator */}
                    <circle cx="12" cy="12" r="3.5" fill="#10b981" />
                    <circle cx="12" cy="12" r="6" fill="#10b981" opacity="0.25" />

                    {/* Node Name */}
                    <text
                      x="22"
                      y="15"
                      fill={isLight ? '#0f172a' : '#ffffff'}
                      fontSize="9.5"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {node.name.length > 13 ? node.name.slice(0, 12) + '…' : node.name}
                    </text>

                    {/* Node Category & IP */}
                    <text
                      x="10"
                      y="32"
                      fill={isLight ? '#475569' : '#94a3b8'}
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {node.model.length > 17 ? node.model.slice(0, 16) + '…' : node.model}
                    </text>

                    {/* IP Badge */}
                    <rect
                      x="10"
                      y="38"
                      width="85"
                      height="13"
                      rx="3"
                      fill={isLight ? '#f1f5f9' : '#18191d'}
                      stroke={isLight ? '#cbd5e1' : '#2e3037'}
                      strokeWidth="0.8"
                    />
                    <text
                      x="14"
                      y="47"
                      fill={node.tier === 'actuator' ? '#f43f5e' : (node.tier === 'compute' ? '#10b981' : '#38bdf8')}
                      fontSize="8"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {node.ip}
                    </text>
                  </g>
                );
              })}

            </svg>
          </div>

          {/* Bottom Legend of Diagram */}
          <div className={`px-4 py-2 border-t ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#131418] border-[#24252a]'} flex flex-wrap items-center justify-between text-xs font-mono shrink-0`}>
            <div className="flex flex-wrap items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#ea580c]" />
                <span className="text-neutral-300">Cáp Cat6 PoE 48V (30W)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#0284c7]" />
                <span className="text-neutral-300">Quang 10Gbps SFP+ Uplink</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#a855f7]" />
                <span className="text-neutral-300">Modbus-TCP Điều Khiển PLC</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#10b981]" />
                <span className="text-neutral-300">WireGuard VPN / WAN Cloud</span>
              </span>
            </div>

            <div className="text-[10px] text-neutral-500">
              Click vào từng thiết bị để xem bảng phân tích cổng & thông số kỹ thuật
            </div>
          </div>

        </div>

        {/* ======================================================================= */}
        {/* CỘT PHẢI (4 COLS / 3 COLS): BẢNG THANH TRA THIẾT BỊ (NODE INSPECTOR)    */}
        {/* ======================================================================= */}
        <div className={`lg:col-span-4 xl:col-span-3 flex flex-col rounded-xl border ${isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111215] border-[#24252a]'} overflow-hidden shadow-lg`}>
          
          {/* Header of Inspector */}
          <div className={`px-4 py-3 border-b ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border-[#24252a]'} flex items-center justify-between shrink-0`}>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-500/20" />
              <span className={`text-xs font-bold font-mono uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Thông Số Thiết Bị Đang Chọn
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#18191d] text-neutral-300 border border-[#28292f]">
              {selectedNode.tier.toUpperCase()}
            </span>
          </div>

          {/* Inspector Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            
            {/* 1. Main Hardware Card */}
            <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border-[#28292f]'} space-y-2.5`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#18191d] border border-[#28292f] flex items-center justify-center text-amber-400 shrink-0">
                  {React.createElement(getNodeIcon(selectedNode.category), { className: 'w-5 h-5' })}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'} truncate`}>
                    {selectedNode.name}
                  </h3>
                  <p className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'} truncate mt-0.5`}>
                    {selectedNode.model}
                  </p>
                </div>
              </div>

              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-700' : 'text-neutral-300'} pt-1 border-t ${isLight ? 'border-slate-200' : 'border-[#24252a]'}`}>
                {selectedNode.description}
              </p>
            </div>

            {/* 2. Real-time Telemetry Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#141519] border-[#24252a]'}`}>
                <span className="text-[10px] text-neutral-400 block">ĐỊA CHỈ IP:</span>
                <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'} block mt-0.5`}>
                  {selectedNode.ip}
                </span>
              </div>

              <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#141519] border-[#24252a]'}`}>
                <span className="text-[10px] text-neutral-400 block">ĐỘ TRỄ PING:</span>
                <span className="text-xs font-bold text-emerald-400 block mt-0.5">
                  {selectedNode.pingMs} ms
                </span>
              </div>

              <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#141519] border-[#24252a]'}`}>
                <span className="text-[10px] text-neutral-400 block">BĂNG THÔNG LIVE:</span>
                <span className="text-xs font-bold text-sky-400 block mt-0.5">
                  {selectedNode.bandwidthMbps} Mbps
                </span>
              </div>

              <div className={`p-2.5 rounded-lg border ${isLight ? 'bg-white border-slate-200' : 'bg-[#141519] border-[#24252a]'}`}>
                <span className="text-[10px] text-neutral-400 block">CÔNG SUẤT POE:</span>
                <span className="text-xs font-bold text-amber-400 block mt-0.5">
                  {selectedNode.poeWatt ? `${selectedNode.poeWatt} W` : 'Nguồn 220V'}
                </span>
              </div>
            </div>

            {/* 3. Detailed Network Ports & Configuration */}
            <div className={`p-3.5 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-[#141519] border-[#24252a]'} space-y-2 text-xs font-mono`}>
              <div className="flex items-center justify-between pb-1.5 border-b border-[#24252a]">
                <span className="text-neutral-400 text-[11px]">Cổng / Giao Tiếp:</span>
                <span className="text-white font-bold">{selectedNode.port || 'Ethernet RJ45'}</span>
              </div>
              <div className="flex items-center justify-between pb-1.5 border-b border-[#24252a]">
                <span className="text-neutral-400 text-[11px]">Giao Thức:</span>
                <span className="text-emerald-400 font-bold">{selectedNode.protocol}</span>
              </div>
              <div className="flex items-center justify-between pb-1.5 border-b border-[#24252a]">
                <span className="text-neutral-400 text-[11px]">Địa Chỉ MAC:</span>
                <span className="text-neutral-300">{selectedNode.mac}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400 text-[11px]">Vị Trí Lắp Đặt:</span>
                <span className="text-amber-300 font-medium truncate max-w-[140px]">{selectedNode.location}</span>
              </div>
            </div>

            {/* 4. Action Buttons */}
            <div className="space-y-2 pt-1">
              
              {/* Ping Test Button */}
              <button
                onClick={() => handlePingNode(selectedNode.id, selectedNode.name, selectedNode.ip)}
                disabled={pingingNode === selectedNode.id}
                className={`w-full py-2.5 px-3 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-2 border ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-[#18191d] hover:bg-[#25262c] text-white border-[#28292f] hover:border-[#71717a]'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${pingingNode === selectedNode.id ? 'animate-spin text-amber-400' : 'text-neutral-400'}`} />
                <span>{pingingNode === selectedNode.id ? 'Đang gửi gói tin ICMP...' : 'Ping Kiểm Tra Độ Trễ (ICMP)'}</span>
              </button>

              {/* View Live Stream if Camera */}
              {selectedNode.streamUrl && (
                <button
                  onClick={() => {
                    onSelectCameraToView?.(selectedNode.id);
                    showToast(`Đang chuyển tới xem luồng trực tiếp của ${selectedNode.name}`);
                  }}
                  className="w-full py-2.5 px-3 rounded-lg text-xs font-mono font-bold bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Xem Luồng Trực Tiếp 4K RTSP</span>
                </button>
              )}

              {/* Trigger Gate Actuator if PLC / Gate */}
              {(selectedNode.id === 'PLC-S71200' || selectedNode.id === 'GATE-ACTUATOR') && (
                <button
                  onClick={() => showToast(`[PLC COMMAND] Đã gửi lệnh Modbus-TCP tới ${selectedNode.ip}: Kích hoạt xi-lanh gạt phân làn!`)}
                  className="w-full py-2.5 px-3 rounded-lg text-xs font-mono font-bold bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Kích Hoạt Thử Cổng Gạt (Test Solenoid)</span>
                </button>
              )}

            </div>

          </div>

          {/* Bottom Footer Note */}
          <div className={`p-3 border-t ${isLight ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-[#131418] border-[#24252a] text-neutral-400'} text-[11px] font-mono flex items-center justify-between`}>
            <span>Bảo Mật: WireGuard VPN</span>
            <span className="text-emerald-400 font-bold">PoE 802.3at OK</span>
          </div>

        </div>

      </div>

      {/* Floating Action Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-[#141418]/95 backdrop-blur-xl border border-white/20 text-white text-xs font-mono shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMsg}</span>
        </div>
      )}

    </div>
  );
}

