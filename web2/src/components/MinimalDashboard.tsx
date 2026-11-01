import { useState } from 'react';

export interface CameraItem {
  id: string;
  code: string;
  name: string;
  zone: string;
  group: 'milking' | 'housing';
  streamUrl: string;
  aiStatus: string;
  statusType: 'normal' | 'warning' | 'alert';
}

const CAMERAS: CameraItem[] = [
  {
    id: 'cam-1',
    code: 'CAM 1',
    name: 'Robot Vắt Sữa',
    zone: 'Phòng Robot AMS (Khu B & 1)',
    group: 'milking',
    streamUrl: '/media/demo_eartag.mp4',
    aiStatus: 'Bò đang vắt sữa · Thân nhiệt 38.5°C bình thường · Đọc thẻ tai TH-08421',
    statusType: 'normal'
  },
  {
    id: 'cam-2',
    code: 'CAM 2',
    name: 'Chờ Vắt & Cổng Tách',
    zone: 'Khu Chờ Vắt (Khu F & 5)',
    group: 'milking',
    streamUrl: '/media/real_model_cbvd100_ai.mp4',
    aiStatus: 'CẢNH BÁO: Bò gù lưng (điểm què 3.8) · Đã gạt cổng sang Bệnh Xá',
    statusType: 'alert'
  },
  {
    id: 'cam-3',
    code: 'CAM 3',
    name: 'Bệnh Xá & Gọt Móng',
    zone: 'Ô Cách Ly & Bàn Gọt (Khu G & E)',
    group: 'milking',
    streamUrl: '/media/demo_tracking.mp4',
    aiStatus: 'Đang theo dõi điều trị móng chân sau phải · Đã dán guốc gỗ nâng cao',
    statusType: 'warning'
  },
  {
    id: 'cam-4',
    code: 'CAM 4',
    name: 'Máng Cỏ TMR (Trục Giữa)',
    zone: 'Đường Xe TMR Chạy (Khu D)',
    group: 'housing',
    streamUrl: '/media/demo_depth.mp4',
    aiStatus: 'Đo cỏ 3D: Cỏ còn 4cm (hụt cỏ) · Đã tự động gọi Robot AGV đi vun cỏ',
    statusType: 'warning'
  },
  {
    id: 'cam-5',
    code: 'CAM 5',
    name: 'Dãy Đứng Ăn & Máng Nước',
    zone: 'Hành Lang Đứng Ăn (Khu C & 2)',
    group: 'housing',
    streamUrl: '/media/demo_4in1.mp4',
    aiStatus: '24 con bò đang đứng ăn · Máng nước uống hoạt động tốt',
    statusType: 'normal'
  },
  {
    id: 'cam-6',
    code: 'CAM 6',
    name: 'Dãy Ô Nằm Nghỉ',
    zone: 'Dãy Ô Đệm Cát (Khu A Cubicles)',
    group: 'housing',
    streamUrl: '/media/demo_behavior.mp4',
    aiStatus: '84% bò đang nằm nghỉ · Nhịp nhai lại đều đặn 58 nhịp/phút',
    statusType: 'normal'
  },
  {
    id: 'cam-7',
    code: 'CAM 7',
    name: 'Chổi Cọ Lưng & Cám Tinh',
    zone: 'Lối Quay Đầu (Khu 3 & 7)',
    group: 'housing',
    streamUrl: '/media/demo_box.mp4',
    aiStatus: 'Phát hiện 1 con bò nhảy bạn tình (dấu hiệu động dục cần phối giống)',
    statusType: 'warning'
  },
  {
    id: 'cam-8',
    code: 'CAM 8',
    name: 'Toàn Cảnh Chuồng',
    zone: 'Đầu Hồi Chuồng Nuôi',
    group: 'housing',
    streamUrl: '/media/demo_seg.mp4',
    aiStatus: 'Tổng kiểm đếm 420 con bò · Không có sự cố kẹt rào hay ngã quỵ',
    statusType: 'normal'
  }
];

export default function MinimalDashboard() {
  const [view, setView] = useState<'overview' | 'map'>('overview');
  const [selectedCamIndex, setSelectedCamIndex] = useState<number>(1); // Default CAM 2 (Pose)

  const activeCam = CAMERAS[selectedCamIndex] || CAMERAS[0];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a0f] text-white overflow-hidden select-none">
      
      {/* ============================================================== */}
      {/* 1. MÀN HÌNH TỔNG QUAN (OVERVIEW) — CỰC KỲ TỐI GIẢN & CHỮ TO     */}
      {/* ============================================================== */}
      {view === 'overview' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-5xl mx-auto w-full space-y-8 overflow-y-auto">
          
          {/* Main Title */}
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              TRANG TRẠI TH TRUE MILK · CHUỒNG B-01
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white uppercase">
              TỔNG QUAN THEO DÕI ĐÀN BÒ
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base max-w-xl mx-auto">
              Hệ thống thị giác máy tính AI theo dõi sức khỏe, phát hiện bò đau móng, viêm vú và điều khiển tự động 24/7.
            </p>
          </div>

          {/* 3 Big Status Cards (Chữ ngắn, số to, không icon rườm rà) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
            
            <div className="p-6 rounded-2xl bg-[#0f1420] border border-white/10 flex flex-col items-center text-center space-y-1 shadow-lg">
              <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
                Tổng Số Bò
              </span>
              <strong className="text-3xl sm:text-5xl font-extrabold text-white">
                420
              </strong>
              <span className="text-xs text-neutral-400">
                Chuồng vắt sữa cao sản
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-[#0f1420] border border-white/10 flex flex-col items-center text-center space-y-1 shadow-lg">
              <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
                Sức Khỏe Đàn
              </span>
              <strong className="text-3xl sm:text-5xl font-extrabold text-emerald-400">
                98.5%
              </strong>
              <span className="text-xs text-amber-300 font-bold">
                1 con phát hiện đau chân
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-[#0f1420] border border-white/10 flex flex-col items-center text-center space-y-1 shadow-lg">
              <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
                Hệ Thống Camera
              </span>
              <strong className="text-3xl sm:text-5xl font-extrabold text-cyan-400">
                8 / 8
              </strong>
              <span className="text-xs text-emerald-400 font-bold">
                Hoạt động trực tuyến
              </span>
            </div>

          </div>

          {/* BIG ACTION BUTTON: Vào Sơ Đồ & Chọn Camera */}
          <div className="pt-2 w-full max-w-md">
            <button
              onClick={() => setView('map')}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-base sm:text-lg tracking-wide uppercase shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all cursor-pointer transform hover:scale-[1.02] active:scale-[0.98]"
            >
              ➔ XEM SƠ ĐỒ & CHỌN CAMERA
            </button>
          </div>

          {/* Quick Notice */}
          <div className="text-xs font-mono text-neutral-500 text-center">
            Nhấn nút trên để mở sơ đồ 2D và chọn xem luồng video từng khu vực
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* 2. MÀN HÌNH SƠ ĐỒ 2D VÀ XEM CAMERA (MAP & CAMERA VIEW)          */}
      {/* ============================================================== */}
      {view === 'map' && (
        <div className="flex-1 flex flex-col h-full overflow-hidden p-3 gap-3">
          
          {/* Top Bar inside Map View */}
          <div className="flex items-center justify-between pb-1 shrink-0">
            <button
              onClick={() => setView('overview')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-mono text-xs font-bold border border-white/15 transition-all cursor-pointer"
            >
              ← VỀ TỔNG QUAN
            </button>

            <div className="font-bold text-sm sm:text-base text-white tracking-wide uppercase">
              SƠ ĐỒ 2D & CHỌN KHU VỰC CAMERA
            </div>

            <div className="text-xs font-mono text-neutral-400 hidden sm:block">
              Nhấp vào từng ô để xem camera
            </div>
          </div>

          {/* Main 2-Column Area: Left Video (55%) + Right 2D Map (45%) */}
          <div className="flex-1 grid grid-cols-12 gap-3 min-h-0 overflow-hidden">
            
            {/* LEFT: Live Video Feed */}
            <div className="col-span-12 lg:col-span-7 flex flex-col bg-[#0d121c] rounded-2xl border border-white/10 overflow-hidden shadow-lg">
              
              {/* Video Player */}
              <div className="relative flex-1 bg-black flex items-center justify-center min-h-[220px] overflow-hidden">
                <video
                  key={activeCam.streamUrl}
                  src={activeCam.streamUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />

                {/* Floating Tag */}
                <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur border border-white/15 text-xs font-mono font-bold text-amber-300">
                  {activeCam.code}: {activeCam.name}
                </div>
              </div>

              {/* One Big Clear Info Bar Under Video (Chữ to, ngắn gọn, dễ đọc) */}
              <div className="p-3 bg-[#0a0e16] border-t border-white/10 flex flex-col justify-center space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-neutral-400">
                    VỊ TRÍ: <strong className="text-white">{activeCam.zone}</strong>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                    activeCam.statusType === 'alert'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : activeCam.statusType === 'warning'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}>
                    {activeCam.statusType === 'alert' ? 'CẢNH BÁO BỆNH' : activeCam.statusType === 'warning' ? 'CẦN CHÚ Ý' : 'BÌNH THƯỜNG'}
                  </span>
                </div>

                <div className="text-sm sm:text-base font-bold text-amber-300">
                  {activeCam.aiStatus}
                </div>
              </div>

              {/* 8 Big Camera Buttons Under Video for Easy Switching */}
              <div className="p-2 bg-[#06080d] border-t border-white/10 grid grid-cols-4 sm:grid-cols-8 gap-1.5 shrink-0">
                {CAMERAS.map((cam, idx) => {
                  const isSel = selectedCamIndex === idx;
                  return (
                    <button
                      key={cam.id}
                      onClick={() => setSelectedCamIndex(idx)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                        isSel
                          ? 'bg-amber-500 text-black font-extrabold border-amber-400 shadow-md transform scale-105'
                          : 'bg-[#121824] text-neutral-300 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-xs font-mono font-bold">{cam.code}</span>
                      <span className="text-[10px] truncate max-w-full">{cam.name.split('(')[0]}</span>
                    </button>
                  );
                })}
              </div>

            </div>

            {/* RIGHT: Minimalist 2D Barn Diagram (Sơ đồ 2D dạng khối phẳng sạch sẽ) */}
            <div className="col-span-12 lg:col-span-5 flex flex-col bg-[#0d121c] rounded-2xl border border-white/10 p-3 overflow-y-auto space-y-3">
              
              <div className="text-xs font-mono font-bold text-neutral-300 uppercase pb-1 border-b border-white/10 flex items-center justify-between">
                <span>SƠ ĐỒ 2 KHU VỰC CHÍNH (BẤM ĐỂ CHỌN CAM)</span>
                <span className="text-amber-400">CHỌN: {activeCam.code}</span>
              </div>

              {/* Block 1: KHU VẮT SỮA (BÊN TRÁI) */}
              <div className="p-3 rounded-xl bg-[#08182b] border-2 border-cyan-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300 uppercase tracking-wide">
                    1. KHU VẮT SỮA & TÁCH ĐÀN
                  </span>
                  <span className="text-[11px] font-mono text-cyan-400">3 Camera</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => setSelectedCamIndex(0)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedCamIndex === 0
                        ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                        : 'bg-[#0f2942] text-white border-cyan-500/30 hover:border-cyan-400'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold">CAM 1</div>
                    <div className="text-xs font-bold mt-1">Robot Vắt Sữa (AMS)</div>
                    <div className="text-[10px] opacity-75 mt-0.5">Soi 4 bầu vú</div>
                  </button>

                  <button
                    onClick={() => setSelectedCamIndex(1)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedCamIndex === 1
                        ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                        : 'bg-[#0f2942] text-white border-cyan-500/30 hover:border-cyan-400'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold">CAM 2</div>
                    <div className="text-xs font-bold mt-1">Chờ Vắt & Cổng Tách</div>
                    <div className="text-[10px] opacity-75 mt-0.5">Soi què chân</div>
                  </button>

                  <button
                    onClick={() => setSelectedCamIndex(2)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedCamIndex === 2
                        ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                        : 'bg-[#0f2942] text-white border-cyan-500/30 hover:border-cyan-400'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold">CAM 3</div>
                    <div className="text-xs font-bold mt-1">Bệnh Xá & Gọt Móng</div>
                    <div className="text-[10px] opacity-75 mt-0.5">Trị móng chân</div>
                  </button>
                </div>
              </div>

              {/* Block 2: KHU CHUỒNG NUÔI (BÊN PHẢI) */}
              <div className="p-3 rounded-xl bg-[#111927] border-2 border-emerald-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wide">
                    2. KHU CHUỒNG NUÔI SINH HOẠT
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">5 Camera</span>
                </div>

                <div className="space-y-2">
                  
                  {/* Feeding Line (Máng cỏ giữa) */}
                  <button
                    onClick={() => setSelectedCamIndex(3)}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedCamIndex === 3
                        ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                        : 'bg-[#182335] text-white border-emerald-500/30 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold">CAM 4 · TRỤC GIỮA</span>
                      <span className="text-[10px] opacity-80">Đo 3D lớp cỏ</span>
                    </div>
                    <div className="text-xs font-bold mt-0.5">Máng Cỏ TMR & Tuyến Xe Bồn / Robot AGV</div>
                  </button>

                  {/* 2 bên: Đứng ăn & Nằm nghỉ */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedCamIndex(4)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedCamIndex === 4
                          ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                          : 'bg-[#182335] text-white border-emerald-500/30 hover:border-emerald-400'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold">CAM 5</div>
                      <div className="text-xs font-bold mt-1">Dãy Bò Đứng Ăn</div>
                      <div className="text-[10px] opacity-75 mt-0.5">Máng nước uống phao cơ</div>
                    </button>

                    <button
                      onClick={() => setSelectedCamIndex(5)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedCamIndex === 5
                          ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                          : 'bg-[#182335] text-white border-emerald-500/30 hover:border-emerald-400'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold">CAM 6</div>
                      <div className="text-xs font-bold mt-1">Dãy Ô Nằm Nghỉ</div>
                      <div className="text-[10px] opacity-75 mt-0.5">Đo nhai lại & nằm ngủ</div>
                    </button>
                  </div>

                  {/* Chổi cọ & Toàn cảnh */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedCamIndex(6)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedCamIndex === 6
                          ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                          : 'bg-[#182335] text-white border-emerald-500/30 hover:border-emerald-400'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold">CAM 7</div>
                      <div className="text-xs font-bold mt-1">Chổi Cọ Lưng Xoay</div>
                      <div className="text-[10px] opacity-75 mt-0.5">Bắt bò động dục</div>
                    </button>

                    <button
                      onClick={() => setSelectedCamIndex(7)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedCamIndex === 7
                          ? 'bg-amber-500 text-black font-bold border-amber-400 shadow-md'
                          : 'bg-[#182335] text-white border-emerald-500/30 hover:border-emerald-400'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold">CAM 8</div>
                      <div className="text-xs font-bold mt-1">Toàn Cảnh Chuồng</div>
                      <div className="text-[10px] opacity-75 mt-0.5">Kiểm đếm 420 con bò</div>
                    </button>
                  </div>

                </div>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
