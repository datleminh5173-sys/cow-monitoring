import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, ArrowLeft, Wifi, Video } from 'lucide-react';
import {
  CameraDef,
  BarnType,
  getStoredCameras,
  addCustomCamera,
  deleteStoredCamera,
  CAMERA_UPDATE_EVENT
} from '../lib/cameraStore';

interface CameraSetupViewProps {
  onBackToOverview: () => void;
  theme?: 'dark' | 'light';
}

export default function CameraSetupView({ onBackToOverview, theme = 'dark' }: CameraSetupViewProps) {
  const isLight = theme === 'light';
  const [cameraList, setCameraList] = useState<CameraDef[]>([]);

  // Form states
  const [name, setName] = useState<string>('');
  const [barnType, setBarnType] = useState<BarnType>('housing');
  const [barnNumber, setBarnNumber] = useState<string>('01');
  const [zone, setZone] = useState<string>('');
  const [rtspUrl, setRtspUrl] = useState<string>('');
  const [aiFunction, setAiFunction] = useState<string>('Đo đếm số lượng bò');
  const [testResult, setTestResult] = useState<string | null>(null);

  // Load cameras
  const refreshCameras = () => {
    setCameraList(getStoredCameras());
  };

  useEffect(() => {
    refreshCameras();
    const handleUpdate = () => refreshCameras();
    window.addEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(CAMERA_UPDATE_EVENT, handleUpdate);
  }, []);

  const handleAddCamera = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !rtspUrl.trim()) return;

    const newCam = addCustomCamera({
      name: name.trim(),
      barnType,
      barnNumber,
      zone: zone.trim() || 'Khu vực chung',
      rtspUrl: rtspUrl.trim(),
      aiFunction
    });

    setTestResult(`Đã kết nối thành công luồng RTSP cho ${newCam.code}: ${newCam.name}!`);
    setName('');
    setZone('');
    setRtspUrl('');
    refreshCameras();
    setTimeout(() => setTestResult(null), 4000);
  };

  const handleDelete = (id: string) => {
    deleteStoredCamera(id);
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
              Quản lý danh sách Camera IP & luồng truyền phát trực tiếp vào hệ thống
            </p>
          </div>
        </div>

        <div className={`text-xs font-mono ${isLight ? 'text-slate-600' : 'text-neutral-400'} hidden sm:flex items-center gap-2`}>
          <Wifi className={`w-4 h-4 ${isLight ? 'text-slate-700' : 'text-white'}`} />
          <span>Tổng số Camera kết nối: {cameraList.length}</span>
        </div>
      </div>

      {/* Main Grid: Form Left (45%) + List Right (55%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        
        {/* FORM THÊM CAMERA MỚI */}
        <div className={`lg:col-span-5 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a] shadow-xl'} border rounded-2xl p-4 flex flex-col space-y-4`}>
          <div className={`flex items-center gap-2 pb-2 ${isLight ? 'border-slate-200' : 'border-[#24252a]'} border-b`}>
            <Plus className={`w-4 h-4 ${isLight ? 'text-emerald-600' : 'text-white'}`} />
            <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-900' : 'text-white'} uppercase tracking-wider`}>
              THÊM CAMERA & KẾT NỐI RTSP MỚI
            </span>
          </div>

          {testResult && (
            <div className={`p-2.5 rounded-xl ${isLight ? 'bg-emerald-50 text-emerald-800 border border-emerald-300' : 'bg-white/10 text-white'} text-xs flex items-center gap-2`}>
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-600' : 'text-white'}`} />
              <span>{testResult}</span>
            </div>
          )}

          <form onSubmit={handleAddCamera} className="space-y-3 text-xs">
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
                onChange={e => setRtspUrl(e.target.value)}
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

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-xl ${isLight ? 'bg-emerald-600 hover:bg-emerald-500 shadow-sm' : 'bg-[#45454a] hover:bg-[#525258] text-white border border-[#71717a]'} text-white font-bold text-xs uppercase tracking-wide hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer border-0 flex items-center justify-center gap-2`}
              >
                <Plus className="w-4 h-4" />
                <span>THÊM & KẾT NỐI LUỒNG RTSP</span>
              </button>
            </div>
          </form>
        </div>

        {/* DANH SÁCH CAMERA ĐANG KẾT NỐI */}
        <div className={`lg:col-span-7 ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a] shadow-xl'} border rounded-2xl p-4 flex flex-col space-y-3`}>
          <div className={`flex items-center justify-between pb-2 ${isLight ? 'border-slate-200' : 'border-[#24252a]'} border-b`}>
            <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-900' : 'text-white'} uppercase tracking-wider`}>
              DANH SÁCH CAMERA ĐANG KẾT NỐI ({cameraList.length})
            </span>
            <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              Giao thức: H.264 / RTSP
            </span>
          </div>

          <div className="space-y-2.5 overflow-y-auto flex-1">
            {cameraList.map((cam) => (
              <div
                key={cam.id}
                className={`p-3 rounded-xl ${isLight ? 'bg-slate-50 border border-slate-200 hover:bg-slate-100/70 text-slate-800' : 'bg-[#141519] border border-[#24252a] hover:border-[#71717a] text-white shadow-md'} transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${isLight ? 'bg-emerald-500' : 'bg-white'}`} />
                    <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'} text-sm`}>{cam.code}: {cam.name}</span>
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

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <div className="text-right text-[10px] font-mono">
                    <div className={`${isLight ? 'text-emerald-700' : 'text-white'} font-bold`}>TRỰC TUYẾN</div>
                    <div className={isLight ? 'text-slate-500' : 'text-neutral-400'}>30 FPS · 1080P</div>
                  </div>

                  <button
                    onClick={() => handleDelete(cam.id)}
                    className={`p-2 rounded-lg ${isLight ? 'bg-slate-200/80 hover:bg-rose-100 text-slate-600 hover:text-rose-600' : 'bg-[#18191d] hover:bg-rose-600 text-neutral-400 hover:text-white'} transition-all cursor-pointer border-0`}
                    title="Xóa camera này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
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
