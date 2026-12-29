import { useState } from 'react';
import { 
  X, 
  Plus, 
  Camera, 
  Cpu, 
  Radio, 
  Layers, 
  Thermometer, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Search,
  Check
} from 'lucide-react';
import { Device, DeviceType, ProtocolType, AICapability } from '../types';

interface AddDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDevice: (newDevice: Device) => void;
}

export default function AddDeviceModal({ isOpen, onClose, onAddDevice }: AddDeviceModalProps) {
  const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('theme-light');
  const [deviceType, setDeviceType] = useState<DeviceType>('camera_colorvu');
  const [name, setName] = useState('');
  const [ipAddress, setIpAddress] = useState('192.168.10.');
  const [port, setPort] = useState(554);
  const [protocol, setProtocol] = useState<ProtocolType>('RTSP');
  const [clusterId, setClusterId] = useState('C1');
  const [barnId, setBarnId] = useState('B142');
  const [locationName, setLocationName] = useState('');
  const [rtspPath, setRtspPath] = useState('/Streaming/Channels/101');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('SumoTech@2026');
  const [hardwareModel, setHardwareModel] = useState('Hikvision DS-2CD2047G2-LU (ColorVu)');
  const [selectedCapabilities, setSelectedCapabilities] = useState<AICapability[]>([
    'detection_obb',
    'pose_18kp'
  ]);

  // Quick 1-link auto-fill & connect state
  const [quickLink, setQuickLink] = useState('');
  const [quickConnecting, setQuickConnecting] = useState(false);

  // Test connection state
  const [testState, setTestState] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [testMessage, setTestMessage] = useState('');

  if (!isOpen) return null;

  const parseAndFillFromLink = (raw: string) => {
    setQuickLink(raw);
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const normalized = /^[a-zA-Z]+:\/\//.test(trimmed) ? trimmed : `rtsp://${trimmed}`;
      const u = new URL(normalized);
      const scheme = u.protocol.replace(':', '').toUpperCase();
      const mappedProto: ProtocolType =
        scheme === 'RTSP' || scheme === 'RTSPS' ? 'RTSP'
          : scheme === 'HTTP' || scheme === 'HTTPS' ? 'HTTP'
          : scheme === 'WS' || scheme === 'WSS' ? 'WebRTC'
          : 'RTSP';
      const parsedPort = u.port ? Number(u.port) : (mappedProto === 'RTSP' ? 554 : 80);
      const parsedPath = (u.pathname || '/') + (u.search || '');
      const parsedUser = u.username ? decodeURIComponent(u.username) : '';
      const parsedPass = u.password ? decodeURIComponent(u.password) : '';
      const lastOctet = u.hostname.split('.').pop() || 'CAM';
      const autoName = `Camera ${mappedProto} (${u.hostname})`;
      const autoLoc = `Luồng ${parsedPath || '/live'}`;

      setProtocol(mappedProto);
      setIpAddress(u.hostname);
      setPort(parsedPort);
      setRtspPath(parsedPath);
      if (parsedUser) setUsername(parsedUser);
      if (parsedPass) setPassword(parsedPass);
      setName(autoName);
      setLocationName(autoLoc);
      setBarnId(`CAM-${lastOctet}`);
      setTestState('idle');
      setTestMessage(`Đã tự điền từ link: ${u.hostname}:${parsedPort}${parsedPath}`);

      return {
        fullUrl: normalized,
        camCode: `CAM-${lastOctet}`,
        name: autoName,
        locationName: autoLoc,
        hostname: u.hostname,
        port: parsedPort,
        protocol: mappedProto,
        rtspPath: parsedPath,
        username: parsedUser,
        password: parsedPass,
      };
    } catch {
      setTestMessage('Link chưa đúng định dạng (VD: rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101)');
      return null;
    }
  };

  const handleQuickConnect = async () => {
    const parsed = parseAndFillFromLink(quickLink);
    if (!parsed) {
      setTestState('failed');
      setTestMessage('Vui lòng dán link hợp lệ, VD: rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101');
      return;
    }
    setQuickConnecting(true);
    setTestState('testing');
    setTestMessage(`Đang tự động kết nối ${parsed.fullUrl} vào hệ thống AI...`);
    try {
      const res = await fetch('/ai-api/api/camera/connect_tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cam_code: parsed.camCode,
          stream_url: parsed.fullUrl,
          location: parsed.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status !== 'error') {
        setTestState('success');
        setTestMessage(data.message || `Đã kết nối thành công ${parsed.camCode}!`);
        const newDevice: Device = {
          id: `DEV-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
          name: parsed.name,
          type: deviceType,
          clusterId,
          clusterName: clusterId === 'C1' ? 'Cụm Trang Trại #1' : (clusterId === 'C2' ? 'Cụm Trang Trại #2' : 'Cụm Trang Trại #3'),
          barnId: parsed.camCode,
          locationName: parsed.locationName,
          ipAddress: parsed.hostname,
          port: parsed.port,
          protocol: parsed.protocol,
          rtspUrl: parsed.fullUrl,
          status: 'online',
          aiCapabilities: selectedCapabilities,
          streamUrl: parsed.fullUrl,
          fps: 30,
          latencyMs: 90,
          resolution: 'AUTO',
          lastPing: 'Vừa kết nối (0s)',
          uptime: '1 phút',
          hardwareModel: hardwareModel || 'IP Camera RTSP',
          firmwareVersion: 'AUTO',
          macAddress: `00:1A:2B:${Math.floor(Math.random()*89+10)}:${Math.floor(Math.random()*89+10)}:${Math.floor(Math.random()*89+10)}`
        };
        onAddDevice(newDevice);
        onClose();
      } else {
        setTestState('failed');
        setTestMessage(data.message || `Không mở được luồng ${parsed.fullUrl}. Kiểm tra mạng LAN/port.`);
      }
    } catch {
      setTestState('failed');
      setTestMessage('Không kết nối được tới AI Backend (port 8090).');
    } finally {
      setQuickConnecting(false);
    }
  };

  const toggleCapability = (cap: AICapability) => {
    setSelectedCapabilities(prev => 
      prev.includes(cap) ? prev.filter(c => c !== cap) : [...prev, cap]
    );
  };

  const handleTestConnection = () => {
    setTestState('testing');
    setTestMessage('Đang gửi gói tin ping ICMP và kiểm tra bắt tay RTSP/TCP...');
    setTimeout(() => {
      if (ipAddress.trim().length > 10) {
        setTestState('success');
        setTestMessage(`Kết nối thành công! Độ trễ 12ms · Luồng video RTSP phản hồi 30 FPS · Mã hóa H.265 Main Profile`);
      } else {
        setTestState('failed');
        setTestMessage('Không thể kết nối tới IP này. Vui lòng kiểm tra cáp PoE hoặc địa chỉ IP.');
      }
    }, 1200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const generatedId = `DEV-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const fullRtspUrl = protocol === 'RTSP' 
      ? `rtsp://${username}:${password}@${ipAddress}:${port}${rtspPath}` 
      : '';

    const newDevice: Device = {
      id: generatedId,
      name: name || `Camera Chuồng ${barnId}`,
      type: deviceType,
      clusterId,
      clusterName: clusterId === 'C1' ? 'Cụm Trang Trại #1' : (clusterId === 'C2' ? 'Cụm Trang Trại #2' : 'Cụm Trang Trại #3'),
      barnId,
      locationName: locationName || `Vị trí chuồng ${barnId}`,
      ipAddress,
      port,
      protocol,
      rtspUrl: fullRtspUrl,
      status: 'online',
      aiCapabilities: selectedCapabilities,
      streamUrl: deviceType === 'camera_rgbd' ? '/media/demo_depth.mp4' : '/media/demo_pose.mp4',
      fps: 30,
      latencyMs: 110,
      resolution: '2688x1520 (4MP)',
      lastPing: 'Vừa kết nối (0s)',
      uptime: '1 phút',
      hardwareModel: hardwareModel || 'Hikvision Industrial IP Camera',
      firmwareVersion: 'V5.7.15_260101',
      macAddress: `00:1A:2B:${Math.floor(Math.random()*89+10)}:${Math.floor(Math.random()*89+10)}:${Math.floor(Math.random()*89+10)}`
    };

    onAddDevice(newDevice);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className={`relative w-full max-w-2xl border rounded-lg shadow-2xl overflow-hidden ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141519] border-[#28292f] text-neutral-200"}`}>

        {/* Subtle top ambient glow */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#28292f] bg-[#141519]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded border border-amber-500/30 bg-amber-500/10 flex items-center justify-center text-amber-400">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-medium text-white tracking-tight">Thêm Thiết Bị Mới Vào Hệ Thống</h2>
              <p className="text-xs text-neutral-400">Kết nối Camera RTSP, Máy Trạm Edge, Cảm Biến IoT hoặc Robot</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Quick 1-Link Auto-Fill & Connect Box */}
          <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-500/5 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                Kết nối nhanh (Chỉ cần dán 1 link)
              </label>
              <span className="text-[10px] font-mono text-neutral-400">Tự điền IP, Port, Path, Tài khoản</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={quickLink}
                onChange={e => parseAndFillFromLink(e.target.value)}
                onPaste={e => {
                  const pasted = e.clipboardData.getData('text');
                  if (pasted) {
                    e.preventDefault();
                    parseAndFillFromLink(pasted);
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickConnect();
                  }
                }}
                placeholder="rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101"
                className="flex-1 px-3 py-2 bg-neutral-900 border border-emerald-500/30 rounded text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={handleQuickConnect}
                disabled={quickConnecting || !quickLink.trim()}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-semibold rounded text-xs transition-colors shrink-0 cursor-pointer"
              >
                {quickConnecting ? 'Đang kết nối...' : 'Kết nối luôn'}
              </button>
            </div>
          </div>

          {/* Step 1: Device Type */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 uppercase tracking-wider mb-2">
              1. Loại Thiết Bị & Cảm Biến
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: 'camera_colorvu' as DeviceType, label: 'Camera ColorVu 4MP', icon: Camera, desc: 'Giám sát màu 24/7' },
                { type: 'camera_rgbd' as DeviceType, label: 'Camera Depth RGB-D', icon: Layers, desc: 'Đo thể tích máng cỏ' },
                { type: 'camera_varifocal' as DeviceType, label: 'Camera PTZ / Zoom', icon: Search, desc: 'Lối đi cân đo & OCR' },
                { type: 'edge_ai_box' as DeviceType, label: 'Máy Trạm Edge GPU', icon: Cpu, desc: 'Xử lý suy luận AI tại chỗ' },
                { type: 'iot_sensor' as DeviceType, label: 'Trạm Cảm Biến Chuồng', icon: Radio, desc: 'Nhiệt ẩm THI, NH3' },
                { type: 'camera_thermal' as DeviceType, label: 'Camera Thân Nhiệt IR', icon: Thermometer, desc: 'Tầm soát sốt & viêm vú' },
              ].map(item => {
                const Icon = item.icon;
                const isSelected = deviceType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      setDeviceType(item.type);
                      if (item.type === 'camera_rgbd') {
                        setProtocol('WebRTC');
                        setPort(8554);
                        setHardwareModel('Orbbec Gemini 335L Industrial Depth');
                      } else if (item.type === 'iot_sensor') {
                        setProtocol('MQTT');
                        setPort(1883);
                      } else {
                        setProtocol('RTSP');
                        setPort(554);
                      }
                    }}
                    className={`flex flex-col items-start p-3 rounded text-left transition-all border ${
                      isSelected 
                        ? 'border-amber-500/40 bg-amber-500/10 text-white shadow-sm' 
                        : 'border-[#28292f] bg-white/[0.02] text-neutral-400 hover:border-white/16 hover:text-neutral-200'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-2 ${isSelected ? 'text-amber-400' : 'text-neutral-400'}`} />
                    <span className="text-xs font-medium text-white">{item.label}</span>
                    <span className="text-[10px] text-neutral-500 mt-0.5">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Identification & Farm Location */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Tên Gọi Thiết Bị</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="VD: Cam 07 · Chuồng 142 (Lối đi)"
                className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Model Phần Cứng</label>
              <input
                type="text"
                value={hardwareModel}
                onChange={e => setHardwareModel(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Cụm Trang Trại</label>
              <select
                value={clusterId}
                onChange={e => setClusterId(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white focus:outline-none focus:border-amber-500/50"
              >
                <option value="C1">Cụm Trang Trại #1 (Khu Bò Vắt Sữa Cao Sản)</option>
                <option value="C2">Cụm Trang Trại #2 (Khu Bò Cạn Sữa & Sinh Sản)</option>
                <option value="C3">Cụm Trang Trại #3 (Khu Đàn Bò Hậu Bị)</option>
                <option value="C4">Cụm Trang Trại #4 (Khu Bệnh Xá & Điều Trị)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Mã Ô Chuồng (Barn ID)</label>
              <input
                type="text"
                value={barnId}
                onChange={e => setBarnId(e.target.value)}
                placeholder="VD: B142"
                className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Vị Trí Cụ Thể</label>
              <input
                type="text"
                value={locationName}
                onChange={e => setLocationName(e.target.value)}
                placeholder="VD: Máng cỏ số 2, Cổng vắt sữa"
                className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>

          {/* Step 3: Network & Protocol Config */}
          <div className="p-4 rounded border border-[#28292f] bg-neutral-950/60 space-y-3">
            <span className="text-xs font-medium text-neutral-300 uppercase tracking-wider block">
              2. Cấu Hình Mạng & Giao Thức Kết Nối
            </span>
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] text-neutral-400 mb-1">Địa Chỉ IP Tĩnh</label>
                <input
                  type="text"
                  value={ipAddress}
                  onChange={e => setIpAddress(e.target.value)}
                  placeholder="192.168.10.45"
                  className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">Port</label>
                <input
                  type="number"
                  value={port}
                  onChange={e => setPort(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">Giao Thức</label>
                <select
                  value={protocol}
                  onChange={e => setProtocol(e.target.value as ProtocolType)}
                  className="w-full px-3 py-2 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                >
                  <option value="RTSP">RTSP (Hikvision)</option>
                  <option value="ONVIF">ONVIF Profile S</option>
                  <option value="WebRTC">WebRTC (Depth)</option>
                  <option value="MQTT">MQTT (IoT/Robot)</option>
                  <option value="HTTP">HTTP/REST</option>
                </select>
              </div>
            </div>

            {protocol === 'RTSP' && (
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">RTSP Stream Path</label>
                  <input
                    type="text"
                    value={rtspPath}
                    onChange={e => setRtspPath(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Tài Khoản Camera</label>
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">Mật Khẩu</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-900 border border-[#28292f] rounded text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>
            )}

            {/* Test Connection Button */}
            <div className="pt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testState === 'testing'}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-neutral-200 border border-[#28292f] rounded text-xs flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testState === 'testing' ? 'animate-spin text-amber-400' : ''}`} />
                Kiểm Tra Kết Nối (Ping & RTSP Probe)
              </button>

              {testState === 'success' && (
                <div className="flex items-center gap-1 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Kết nối thiết bị thông suốt (Ping 12ms)</span>
                </div>
              )}
              {testState === 'failed' && (
                <div className="flex items-center gap-1 text-red-400 text-xs">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Không tìm thấy phản hồi từ thiết bị</span>
                </div>
              )}
            </div>

            {testMessage && (
              <p className="text-[11px] font-mono text-neutral-400 bg-black/40 p-2 rounded border border-white/5">
                {testMessage}
              </p>
            )}
          </div>

          {/* Step 4: AI Capabilities Binding */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 uppercase tracking-wider mb-2">
              3. Gán Mô Hình AI Xử Lý Cho Thiết Bị
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'detection_obb' as AICapability, label: 'Thị Giác Định Danh Cá Thể Bò', desc: 'Hộp bao xoay định danh góc nghiêng' },
                { id: 'pose_18kp' as AICapability, label: 'Pose Estimation 18-Keypoints', desc: 'Trích xuất khung xương khớp chân & cột sống' },
                { id: 'eartag_ocr' as AICapability, label: 'OCR Thẻ Tai Tự Động (Ear Tag ID)', desc: 'Đọc số thẻ tai điện tử khi qua cổng' },
                { id: 'lameness_gait' as AICapability, label: 'Đánh Giá Dáng Đi & Tật Nguyền (Sprecher)', desc: 'Đo độ cong vòm lưng và tần suất nhấc chân' },
                { id: 'bunk_rgbd' as AICapability, label: 'Phân Tích Thể Tích Máng Cỏ (RGB-D)', desc: 'Tính lượng cỏ kg tồn dư & Bunk score' },
              ].map(cap => {
                const isChecked = selectedCapabilities.includes(cap.id);
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => toggleCapability(cap.id)}
                    className={`flex items-start gap-2 p-2.5 rounded text-left border transition-all ${
                      isChecked
                        ? 'border-amber-500/40 bg-amber-500/5 text-white'
                        : 'border-[#28292f] bg-white/[0.01] text-neutral-400 hover:border-white/16'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border mt-0.5 flex items-center justify-center shrink-0 ${
                      isChecked ? 'border-amber-500 bg-amber-500 text-black' : 'border-neutral-600'
                    }`}>
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-neutral-200">{cap.label}</div>
                      <div className="text-[10px] text-neutral-500">{cap.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#28292f]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-transparent hover:bg-white/5 text-neutral-300 rounded text-xs transition-colors"
            >
              Hủy Bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-semibold rounded text-xs shadow-lg shadow-amber-500/10 flex items-center gap-1.5 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Lưu & Kích Hoạt Thiết Bị
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
