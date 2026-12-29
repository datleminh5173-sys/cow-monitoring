import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Trash2, CheckCircle2, AlertCircle, ArrowLeft, Wifi, Play, X, RefreshCw, Video, Search, Save } from 'lucide-react';
import {
  CameraDef,
  BarnType,
  getStoredCameras,
  addCustomCamera,
  deleteStoredCamera,
  CAMERA_UPDATE_EVENT
} from '../lib/cameraStore';
import { aiUrl, videoFeedUrl } from '../lib/apiConfig';

interface CameraSetupViewProps {
  onBackToOverview: () => void;
  theme?: 'dark' | 'light';
}

interface ParsedLink {
  fullUrl: string;
  code: string;
  name: string;
  zone: string;
}

function parseCameraLink(raw: string): ParsedLink | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const normalized = /^[a-zA-Z]+:\/\//.test(trimmed) ? trimmed : `rtsp://${trimmed}`;
    const u = new URL(normalized);
    const lastOctet = u.hostname.split('.').pop() || 'CAM';
    const pathClean = (u.pathname && u.pathname !== '/') ? u.pathname : '/live';
    return {
      fullUrl: normalized,
      code: `CAM-${lastOctet}`,
      name: `CAM ${lastOctet} · ${u.hostname}`,
      zone: `Luồng trực tiếp ${pathClean}`,
    };
  } catch {
    return null;
  }
}

export default function CameraSetupView({ onBackToOverview, theme = 'dark' }: CameraSetupViewProps) {
  const isLight = theme === 'light';
  const [cameraList, setCameraList] = useState<CameraDef[]>([]);

  // Quick 1-link box
  const [quickLink, setQuickLink] = useState<string>('');
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  // Tracks the exact RTSP URL that just connected OK and is ready to be saved
  const [connectedUrl, setConnectedUrl] = useState<string>('');

  // Form states
  const [name, setName] = useState<string>('');
  const [barnType, setBarnType] = useState<BarnType>('housing');
  const [barnNumber, setBarnNumber] = useState<string>('01');
  const [zone, setZone] = useState<string>('');
  const [rtspUrl, setRtspUrl] = useState<string>('');
  const [aiFunction, setAiFunction] = useState<string>('Đo đếm số lượng bò');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(null);

  // Live preview state (works for both saved CameraDef and unsaved preview items)
  const [previewCam, setPreviewCam] = useState<{ id: string; code: string; name: string; rtspUrl?: string; streamUrl?: string } | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [previewMsg, setPreviewMsg] = useState<string>('');
  const [previewNonce, setPreviewNonce] = useState<number>(1);
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  // Explicitly abort Chromium's MJPEG socket whenever preview closes or component unmounts
  // so old <img> streams never leak and exhaust Chrome's 6-connection per-origin limit.
  const releasePreviewStream = () => {
    if (previewImgRef.current) {
      previewImgRef.current.src = '';
    }
  };

  useEffect(() => {
    return () => {
      releasePreviewStream();
    };
  }, []);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [listFilter, setListFilter] = useState<'all' | 'custom'>('all');

  const isCustomCam = (c: CameraDef) => c.id.startsWith('cam-custom-');

  // Sắp xếp camera tăng dần từ nhỏ đến lớn: CAM 01..20..25 -> CAM X-01..04 -> CAM V-01..06
  const sortCamerasAsc = (list: CameraDef[]) => {
    const getSortKey = (c: CameraDef): [number, number, string] => {
      const code = c.code.trim().toUpperCase();
      const plain = code.match(/^CAM\s+(\d+)$/);
      if (plain) return [0, parseInt(plain[1], 10), code];
      const xCam = code.match(/^CAM\s+X-?(\d+)$/);
      if (xCam) return [1, parseInt(xCam[1], 10), code];
      const vCam = code.match(/^CAM\s+V-?(\d+)$/);
      if (vCam) return [2, parseInt(vCam[1], 10), code];
      const anyNum = code.match(/(\d+)/);
      return [3, anyNum ? parseInt(anyNum[1], 10) : 9999, code];
    };
    return [...list].sort((a, b) => {
      const [ga, na, ca] = getSortKey(a);
      const [gb, nb, cb] = getSortKey(b);
      if (ga !== gb) return ga - gb;
      if (na !== nb) return na - nb;
      return ca.localeCompare(cb, undefined, { numeric: true });
    });
  };

  // Load cameras & sắp xếp tăng dần từ nhỏ đến lớn
  const refreshCameras = () => {
    const all = getStoredCameras();
    setCameraList(sortCamerasAsc(all));
  };

  const customCount = useMemo(() => cameraList.filter(isCustomCam).length, [cameraList]);

  // Helper to strip user:pass@ credentials from RTSP URL so searches like "25" don't match "th2025"
  const getSearchableHostPath = (rawUrl?: string) => {
    if (!rawUrl) return '';
    return rawUrl.replace(/\/\/[^@/]+@/, '//');
  };

  const filteredCameras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isNumericQuery = /^\d+$/.test(q);
    return cameraList.filter(cam => {
      if (listFilter === 'custom' && !isCustomCam(cam)) return false;
      if (!q) return true;
      const safeRtsp = getSearchableHostPath(cam.rtspUrl);
      const safeStream = getSearchableHostPath(cam.streamUrl);
      if (isNumericQuery) {
        const haystack = `${cam.code} ${cam.name} ${safeRtsp.split(':')[1] || safeRtsp}`.toLowerCase();
        // Match exact cam number/IP segment or substring in code/name/host
        return haystack.includes(q);
      }
      const haystack = `${cam.code} ${cam.name} ${cam.zone} ${safeRtsp} ${safeStream} ${cam.barnNumber}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [cameraList, searchQuery, listFilter]);

  useEffect(() => {
    refreshCameras();
    const handleUpdate = () => refreshCameras();
    window.addEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
  }, []);

  const connectStreamToBackend = async (
    camCode: string,
    streamUrl: string,
    locationName: string,
    forceReconnect = false,
  ) => {
    setPreviewStatus('connecting');
    setPreviewMsg(`Đang kết nối AI Backend tới ${streamUrl}...`);
    try {
      const res = await fetch(aiUrl('/api/camera/connect_tool'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cam_code: camCode,
          stream_url: streamUrl,
          location: locationName,
          force_reconnect: forceReconnect,
        }),
        signal: AbortSignal.timeout(20000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status !== 'error') {
        setPreviewStatus('live');
        setPreviewMsg(data.message || `Đã kết nối live ${camCode}!`);
        // Only open a fresh MJPEG stream if we aren't already streaming (or on explicit forceReconnect)
        if (forceReconnect || previewStatus !== 'live') {
          releasePreviewStream();
          setPreviewNonce(n => n + 1);
        }
        return { ok: true, message: data.message || `Đã kết nối thật ${camCode}!` };
      } else {
        setPreviewStatus('error');
        const msg = data.message || `Không thể mở luồng ${streamUrl} (kiểm tra IP, cổng RTSP hoặc mạng LAN).`;
        setPreviewMsg(msg);
        return { ok: false, message: msg };
      }
    } catch {
      setPreviewStatus('error');
      const msg = `Không kết nối được AI Backend (port 8090) hoặc quá thời gian chờ mở luồng ${streamUrl}.`;
      setPreviewMsg(msg);
      return { ok: false, message: msg };
    }
  };

  const handleQuickLinkChange = (val: string) => {
    setQuickLink(val);
    setConnectedUrl('');
    const parsed = parseCameraLink(val);
    if (parsed) {
      setName(parsed.name);
      setZone(parsed.zone);
      setRtspUrl(parsed.fullUrl);
    }
  };

  const isReadyToSave = Boolean(connectedUrl && rtspUrl.trim() === connectedUrl && name.trim());

  const handleQuickConnect = async () => {
    const parsed = parseCameraLink(quickLink);
    if (!parsed) {
      setFeedback({ type: 'err', text: 'Link chưa đúng định dạng (VD: rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101).' });
      return;
    }
    setIsConnecting(true);
    setConnectedUrl('');
    setName(parsed.name);
    setZone(parsed.zone);
    setRtspUrl(parsed.fullUrl);

    // Chỉ kết nối xem thử — KHÔNG lưu vào danh sách khi chưa nhấn "Lưu"
    setPreviewCam({
      id: 'preview-pending',
      code: parsed.code,
      name: `${parsed.name} (Chưa lưu)`,
      streamUrl: parsed.fullUrl,
      rtspUrl: parsed.fullUrl,
    });

    const result = await connectStreamToBackend(parsed.code, parsed.fullUrl, `${parsed.name} · ${parsed.zone}`);
    setIsConnecting(false);
    if (result.ok) {
      setConnectedUrl(parsed.fullUrl);
      setFeedback({ type: 'ok', text: `Kết nối thành công ${parsed.code}! Nhấn nút "Lưu" để thêm vào danh sách.` });
    } else {
      setConnectedUrl('');
      setFeedback({ type: 'err', text: `Không kết nối được nên CHƯA thêm vào danh sách: ${result.message}` });
    }
  };

  const handleConnectForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = rtspUrl.trim();
    if (!name.trim() || !trimmedUrl) return;

    setIsConnecting(true);
    setConnectedUrl('');
    const parsed = parseCameraLink(trimmedUrl);
    const previewCode = parsed?.code || 'CAM-TEST';

    setPreviewCam({
      id: 'preview-pending',
      code: previewCode,
      name: `${name.trim()} (Chưa lưu)`,
      streamUrl: trimmedUrl,
      rtspUrl: trimmedUrl,
    });

    const result = await connectStreamToBackend(previewCode, trimmedUrl, name.trim());
    setIsConnecting(false);

    if (result.ok) {
      setConnectedUrl(trimmedUrl);
      setFeedback({ type: 'ok', text: `Kết nối thành công ${name.trim()}! Nhấn nút "Lưu" để thêm vào danh sách.` });
    } else {
      setConnectedUrl('');
      setFeedback({ type: 'err', text: `Không kết nối được nên CHƯA thêm vào danh sách: ${result.message}` });
    }
  };

  const handleSaveConnectedCamera = () => {
    if (!isReadyToSave) {
      setFeedback({ type: 'warn', text: 'Hãy bấm "Kết nối" thành công trước khi nhấn "Lưu".' });
      return;
    }
    const newCam = addCustomCamera({
      name: name.trim(),
      barnType,
      barnNumber,
      zone: zone.trim() || 'Khu vực chung',
      rtspUrl: connectedUrl,
      aiFunction,
    });
    refreshCameras();
    setPreviewCam(newCam);
    setPreviewStatus('live');
    setFeedback({ type: 'ok', text: `Đã lưu ${newCam.code}: ${newCam.name} vào danh sách!` });
    setConnectedUrl('');
    setName('');
    setZone('');
    setRtspUrl('');
    setQuickLink('');
  };

  const handleViewCamera = async (
    cam: { id: string; code: string; name: string; rtspUrl?: string; streamUrl?: string },
    forceReconnect = false,
  ) => {
    setPreviewCam(cam);
    const targetUrl = cam.rtspUrl || cam.streamUrl;
    if (!targetUrl) {
      setPreviewStatus('error');
      setPreviewMsg('Camera này chưa có đường dẫn RTSP/Stream.');
      return;
    }
    await connectStreamToBackend(cam.code, targetUrl, cam.name, forceReconnect);
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteStoredCamera(id);
    if (previewCam?.id === id) {
      setPreviewCam(null);
      setPreviewStatus('idle');
    }
    refreshCameras();
  };

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0a0a0a] text-white'} p-4 overflow-y-auto select-none space-y-4`}>
      {/* Top Header */}
      <div className={`flex items-center justify-between pb-3 ${isLight ? 'border-slate-200' : 'border-[#24252a]'} border-b shrink-0`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToOverview}
            className={`px-3.5 py-2 rounded-xl ${isLight ? 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-xs' : 'bg-[#18191d] hover:bg-[#25262c] text-neutral-300 hover:text-white border border-[#28292f] hover:border-[#71717a]'} text-xs font-mono font-bold flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>VỀ TỔNG QUÁT SƠ ĐỒ</span>
          </button>

          <div>
            <h2 className={`text-sm sm:text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'} uppercase tracking-wide`}>
              CÀI ĐẶT CAMERA & KẾT NỐI LUỒNG RTSP
            </h2>
            <p className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Quản lý danh sách Camera IP & bấm trực tiếp vào từng camera để xem luồng AI
            </p>
          </div>
        </div>

        <div className={`text-xs font-mono ${isLight ? 'text-slate-600' : 'text-neutral-400'} hidden sm:flex items-center gap-2`}>
          <Wifi className={`w-4 h-4 ${isLight ? 'text-slate-700' : 'text-white'}`} />
          <span>Tổng số Camera kết nối: {cameraList.length}</span>
        </div>
      </div>

      {/* Main Grid: Form Left (45%) + List Right (55%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pb-6">

        {/* FORM THÊM CAMERA MỚI */}
        <div className={`lg:col-span-5 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a] shadow-xl'} border rounded-2xl p-4 flex flex-col space-y-4`}>
          <div className={`flex items-center gap-2 pb-2 ${isLight ? 'border-slate-200' : 'border-[#24252a]'} border-b`}>
            <Plus className={`w-4 h-4 ${isLight ? 'text-emerald-600' : 'text-white'}`} />
            <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-900' : 'text-white'} uppercase tracking-wider`}>
              THÊM CAMERA & KẾT NỐI RTSP MỚI
            </span>
          </div>

          {/* ⚡ Ô DÁN NHANH 1 LINK */}
          <div className={`p-3 rounded-xl border ${isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-500/10 border-emerald-500/30'} space-y-2`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-bold uppercase tracking-wide ${isLight ? 'text-emerald-800' : 'text-emerald-300'}`}>
                ⚡ Kết nối nhanh (chỉ cần dán 1 link)
              </span>
              <span className={`font-mono text-[10px] ${isLight ? 'text-emerald-700/80' : 'text-emerald-200/70'}`}>
                Tự điền hết
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101"
                value={quickLink}
                onChange={e => handleQuickLinkChange(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickConnect();
                  }
                }}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 ${isLight ? 'bg-white border border-emerald-300 text-slate-800' : 'bg-[#18191d] border border-emerald-500/40 text-white'}`}
              />
              <button
                type="button"
                onClick={handleQuickConnect}
                disabled={isConnecting || !quickLink.trim()}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer transition"
              >
                {isConnecting ? 'Đang nối...' : 'Kết nối'}
              </button>
              <button
                type="button"
                onClick={handleSaveConnectedCamera}
                disabled={!isReadyToSave}
                title={isReadyToSave ? 'Lưu camera đã kết nối vào danh sách' : 'Hãy kết nối thành công trước khi lưu'}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold shrink-0 flex items-center gap-1.5 transition ${
                  isReadyToSave
                    ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer shadow-sm'
                    : (isLight ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-white/10 text-neutral-500 cursor-not-allowed')
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div className={`p-2.5 rounded-xl text-xs flex items-start gap-2 border ${
              feedback.type === 'ok'
                ? (isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30')
                : feedback.type === 'warn'
                  ? (isLight ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-amber-500/15 text-amber-200 border-amber-500/30')
                  : (isLight ? 'bg-rose-50 text-rose-800 border-rose-300' : 'bg-rose-500/15 text-rose-200 border-rose-500/30')
            }`}>
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
              ) : (
                <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${feedback.type === 'warn' ? 'text-amber-500' : 'text-rose-500'}`} />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleConnectForm} className="space-y-3 text-xs">
            {/* Tên Camera */}
            <div>
              <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Tên hoặc Mã Camera:</label>
              <input
                type="text"
                placeholder="Ví dụ: CAM 07 · Máng Cỏ Phụ"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200 focus:bg-white' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500`}
              />
            </div>

            {/* Loại chuồng & Số chuồng */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Loại Chuồng:</label>
                <select
                  value={barnType}
                  onChange={e => setBarnType(e.target.value as BarnType)}
                  className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl focus:outline-none`}
                >
                  <option value="housing">Chuồng Nuôi</option>
                  <option value="milking">Chuồng Vắt Sữa</option>
                </select>
              </div>

              <div>
                <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Chuồng Số Mấy:</label>
                <select
                  value={barnNumber}
                  onChange={e => setBarnNumber(e.target.value)}
                  className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl focus:outline-none`}
                >
                  <option value="01">Chuồng 01</option>
                  <option value="02">Chuồng 02</option>
                  <option value="03">Chuồng 03</option>
                  <option value="04">Chuồng 04</option>
                </select>
              </div>
            </div>

            {/* Vị trí / Phân khu */}
            <div>
              <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Vị Trí Phân Khu:</label>
              <input
                type="text"
                placeholder="Ví dụ: Máng cỏ trung tâm, Khu ô nằm nghỉ..."
                value={zone}
                onChange={e => setZone(e.target.value)}
                className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200 focus:bg-white' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500`}
              />
            </div>

            {/* Đường dẫn luồng RTSP */}
            <div>
              <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Đường Dẫn Luồng RTSP (IP Camera):</label>
              <input
                type="text"
                placeholder="rtsp://admin:password@192.168.1.xxx:554/live/ch1"
                value={rtspUrl}
                onChange={e => {
                  setRtspUrl(e.target.value);
                  setConnectedUrl('');
                }}
                required
                className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200 focus:bg-white' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-emerald-500`}
              />
            </div>

            {/* Chức năng phân tích AI */}
            <div>
              <label className={`block ${isLight ? 'text-slate-700 font-semibold' : 'text-neutral-300 font-medium'} mb-1`}>Chức Năng Phân Tích AI:</label>
              <select
                value={aiFunction}
                onChange={e => setAiFunction(e.target.value)}
                className={`w-full ${isLight ? 'bg-slate-50 text-slate-800 border border-slate-200' : 'bg-[#18191d] text-white border border-[#28292f] focus:border-[#71717a]'} px-3 py-2 rounded-xl focus:outline-none`}
              >
                <option value="Đo độ dày lớp cỏ 3D & Điều phối robot AGV">Đo độ dày lớp cỏ 3D & Điều phối AGV</option>
                <option value="Phát hiện dáng đi gù lưng, đau chân lộc cộc">Phát hiện dáng đi gù lưng, đau chân</option>
                <option value="Đo thời gian nằm nghỉ tự do & nhai lại">Đo thời gian nằm nghỉ & nhai lại</option>
                <option value="Soi nhiệt FLIR 4 bầu vú & đọc RFID">Soi nhiệt FLIR 4 bầu vú & đọc RFID</option>
                <option value="Bắt hành vi cọ lưng & phát hiện động dục">Bắt hành vi cọ lưng & động dục</option>
                <option value="Tổng kiểm đếm đàn & an toàn rào chắn">Tổng kiểm đếm đàn & an toàn</option>
              </select>
            </div>

            {/* Connect & Save Buttons */}
            <div className="pt-2 grid grid-cols-2 gap-2">
              <button
                type="submit"
                disabled={isConnecting}
                className={`py-3 px-4 rounded-xl ${isLight ? 'bg-emerald-600 hover:bg-emerald-500 shadow-sm' : 'bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a]'} disabled:opacity-60 text-white font-bold text-xs uppercase tracking-wide transition-all cursor-pointer border-0 flex items-center justify-center gap-2`}
              >
                <Wifi className="w-4 h-4" />
                <span>{isConnecting ? 'ĐANG KẾT NỐI...' : 'KẾT NỐI THỬ'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveConnectedCamera}
                disabled={!isReadyToSave}
                title={isReadyToSave ? 'Lưu camera đã kết nối vào danh sách' : 'Hãy kết nối thành công trước khi lưu'}
                className={`py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wide transition-all border-0 flex items-center justify-center gap-2 ${
                  isReadyToSave
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm cursor-pointer'
                    : (isLight ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-white/10 text-neutral-500 cursor-not-allowed')
                }`}
              >
                <Save className="w-4 h-4" />
                <span>LƯU CAMERA</span>
              </button>
            </div>
          </form>
        </div>

        {/* DANH SÁCH CAMERA ĐANG KẾT NỐI + KHUNG XEM TRỰC TIẾP */}
        <div className={`lg:col-span-7 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a] shadow-xl'} border rounded-2xl p-4 flex flex-col space-y-3`}>
          {/* Khung Xem Trực Tiếp Camera Đang Chọn */}
          {previewCam && (
            <div className={`rounded-xl overflow-hidden border ${isLight ? 'border-slate-300 bg-slate-900' : 'border-emerald-500/40 bg-black'} shrink-0`}>
              <div className="px-3 py-2 bg-[#141519] text-white flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 min-w-0">
                  <Video className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-bold truncate">{previewCam.code}: {previewCam.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                    previewStatus === 'live'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : previewStatus === 'connecting'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {previewStatus === 'live' ? 'ĐANG PHÁT' : previewStatus === 'connecting' ? 'ĐANG KẾT NỐI' : 'LỖI LUỒNG'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleViewCamera(previewCam, true)}
                    className="p-1 rounded hover:bg-white/10 text-neutral-300 hover:text-white cursor-pointer"
                    title="Thử kết nối lại"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${previewStatus === 'connecting' ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => { releasePreviewStream(); setPreviewCam(null); setPreviewStatus('idle'); }}
                    className="p-1 rounded hover:bg-white/10 text-neutral-300 hover:text-white cursor-pointer"
                    title="Đóng xem trước"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative aspect-video max-h-[320px] w-full bg-black flex items-center justify-center">
                {previewStatus === 'live' ? (
                  <img
                    ref={previewImgRef}
                    src={videoFeedUrl(`t=${previewNonce}`)}
                    alt={previewCam.name}
                    className="w-full h-full object-contain"
                    onError={() => {
                      // Auto-retry MJPEG stream after brief reconnect hiccup
                      window.setTimeout(() => {
                        releasePreviewStream();
                        setPreviewNonce(n => n + 1);
                      }, 1200);
                    }}
                  />
                ) : (
                  <div className="px-6 text-center space-y-2">
                    <div className={`text-xs font-mono ${previewStatus === 'connecting' ? 'text-amber-300' : 'text-rose-300'}`}>
                      {previewMsg || 'Đang chờ kết nối...'}
                    </div>
                    <div className="text-[11px] font-mono text-neutral-500 break-all">
                      {previewCam.rtspUrl || previewCam.streamUrl}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Header danh sách + tab lọc */}
          <div className={`flex flex-wrap items-center justify-between gap-2 pb-2 ${isLight ? 'border-slate-200' : 'border-[#24252a]'} border-b`}>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-900' : 'text-white'} uppercase tracking-wider`}>
                DANH SÁCH CAMERA ({filteredCameras.length}/{cameraList.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setListFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition border ${
                  listFilter === 'all'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : (isLight ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200' : 'bg-[#18191d] text-neutral-300 border-[#28292f] hover:bg-[#25262c]')
                }`}
              >
                Tất cả ({cameraList.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('custom')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition border ${
                  listFilter === 'custom'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : (isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25')
                }`}
              >
                Mới thêm ({customCount})
              </button>
            </div>
          </div>

          {/* Ô tìm kiếm nhanh theo số cam / IP / tên */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && filteredCameras.length > 0) {
                    e.preventDefault();
                    handleViewCamera(filteredCameras[0]);
                  }
                }}
                placeholder="Nhập số cam, IP hoặc tên (VD: 29, 201, 202, 203, V-01) — Enter để xem ngay..."
                className={`w-full pl-9 pr-8 py-2 rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                  isLight
                    ? 'bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white'
                    : 'bg-[#18191d] border border-[#28292f] text-white'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded cursor-pointer ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-neutral-500 hover:text-white'}`}
                  title="Xóa từ khóa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5 overflow-y-auto min-h-[380px] max-h-[680px] pr-1">
            {filteredCameras.length === 0 && (
              <div className={`py-12 text-center text-xs font-mono ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
                Không tìm thấy camera nào khớp với "{searchQuery}".
              </div>
            )}
            {filteredCameras.map((cam) => {
              const isSelected = previewCam?.id === cam.id;
              const isCustom = isCustomCam(cam);
              return (
                <div
                  key={cam.id}
                  onClick={() => handleViewCamera(cam)}
                  className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs cursor-pointer ${
                    isSelected
                      ? (isLight ? 'bg-emerald-50 border-emerald-400 text-slate-900 shadow-sm' : 'bg-emerald-500/10 border-emerald-500/60 text-white shadow-md')
                      : (isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100/80 hover:border-emerald-300 text-slate-800' : 'bg-[#141519] border-[#24252a] hover:border-[#71717a] text-white shadow-md')
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-emerald-500 animate-pulse' : (isLight ? 'bg-emerald-500' : 'bg-white')}`} />
                      <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'} text-sm`}>{cam.code}: {cam.name}</span>
                      {isCustom && (
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${isLight ? 'bg-blue-100 text-blue-700' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}`}>
                          MỚI THÊM
                        </span>
                      )}
                      <span className={`text-[10px] font-mono ${isLight ? 'bg-slate-200/80 text-slate-700' : 'bg-[#18191d] text-neutral-300 border border-[#28292f]'} px-2 py-0.5 rounded`}>
                        {cam.barnType === 'housing' ? 'Chuồng Nuôi' : 'Chuồng Vắt Sữa'} #{cam.barnNumber}
                      </span>
                    </div>

                    <div className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                      Phân khu: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{cam.zone}</strong> · Chức năng: <span className={isLight ? 'text-slate-700' : 'text-neutral-300'}>{cam.functionDesc}</span>
                    </div>

                    <div className={`font-mono text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-500'} truncate max-w-md`}>
                      {cam.rtspUrl || cam.streamUrl}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewCamera(cam);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer transition border-0 ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : (isLight ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800' : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300')
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      <span>XEM</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, cam.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1 ${isLight ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200' : 'bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30'} transition-all cursor-pointer`}
                      title="Xóa camera này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Notice */}
          <div className={`pt-2 ${isLight ? 'border-slate-200 text-slate-500' : 'border-white/[0.08] text-neutral-500'} border-t text-[10px] font-mono flex items-center justify-between`}>
            <span>Hỗ trợ RTSP Camera: Hikvision, Dahua, Uniview, Axis...</span>
            <span className={isLight ? 'text-emerald-700 font-semibold' : 'text-white'}>PoE OK</span>
          </div>

        </div>

      </div>
    </div>
  );
}
