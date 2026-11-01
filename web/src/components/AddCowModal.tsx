import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  Plus, 
  AlertTriangle, 
  Check, 
  Camera, 
  Tag, 
  Warehouse, 
  MapPin, 
  Heart, 
  UserCheck 
} from 'lucide-react';
import { CowProfile, addCowProfile } from '../lib/cowStore';
import { getStoredBarns } from '../lib/barnStore';

interface AddCowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCowAdded: (newCow: CowProfile) => void;
  onDispatchAction?: (msg: string) => void;
}

const SAMPLE_PHOTOS = [
  { url: '/media/demo_pose_cow.jpg', label: 'Camera AI Dáng Đi' },
  { url: '/media/sample_4in1.jpg', label: 'Camera Lối Đi 4-in-1' },
  { url: '/media/sample_100.mp4.jpg', label: 'Camera Máng Ăn TMR' },
  { url: '/media/real_cbvd_1.jpg', label: 'Camera Sân Chờ Vắt Sữa' },
  { url: '/media/sample_700.mp4.jpg', label: 'Camera Chuồng Nuôi Bê' },
  { url: '/media/pred_100_detect.jpg', label: 'Nhận Diện AI Thân Bò' }
];

export default function AddCowModal({
  isOpen,
  onClose,
  onCowAdded,
  onDispatchAction
}: AddCowModalProps) {
  const isLight = typeof document !== 'undefined' && document.documentElement.classList.contains('theme-light');
  const barns = getStoredBarns();

  const [cowId, setCowId] = useState('');
  const [rfidTag, setRfidTag] = useState('');
  const [selectedBarnId, setSelectedBarnId] = useState(barns[0]?.id || 'B142');
  const [photoUrl, setPhotoUrl] = useState('/media/demo_pose_cow.jpg');
  const [customPhotoBase64, setCustomPhotoBase64] = useState<string | null>(null);
  const [breed, setBreed] = useState('Holstein Friesian (HF) Thuần Chủng');
  const [lactation, setLactation] = useState(2);
  const [daysInMilk, setDaysInMilk] = useState(90);
  const [milkToday, setMilkToday] = useState(30.0);
  const [milkNormal, setMilkNormal] = useState(32.0);
  const [healthStatus, setHealthStatus] = useState<'healthy' | 'warning' | 'critical'>('healthy');
  const [initialTaskWorker, setInitialTaskWorker] = useState('Công nhân: Lê Văn Tuấn');
  const [initialTaskTitle, setInitialTaskTitle] = useState('Kiểm tra thể trạng & gắn thẻ tai điện tử RFID');
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setFormError('Kích thước ảnh tối đa là 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setCustomPhotoBase64(result);
        setPhotoUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanId = cowId.trim().toUpperCase();
    if (!cleanId) {
      setFormError('Vui lòng nhập mã số tai cho con bò (ví dụ: VN-9102)');
      return;
    }

    const matchedBarn = barns.find(b => b.id === selectedBarnId);
    const barnLoc = matchedBarn ? `${matchedBarn.name} · ${matchedBarn.shortCode}` : 'Chuồng Nuôi 01';

    const newCow: CowProfile = {
      cowId: cleanId,
      rfidTag: rfidTag.trim() || `982-00${Math.floor(1000 + Math.random() * 9000)}`,
      photoUrl: photoUrl || '/media/demo_pose_cow.jpg',
      breed,
      barnLocation: barnLoc,
      barnId: selectedBarnId,
      lactation: Number(lactation),
      daysInMilk: Number(daysInMilk),
      milkToday: Number(milkToday),
      milkNormal: Number(milkNormal),
      healthStatus,
      diseaseName: healthStatus === 'healthy' ? 'Sức Khỏe Bình Thường — Mới Nhập Đàn' : 'Cần Theo Dõi Sức Khỏe Ban Đầu',
      severityText: healthStatus === 'healthy' ? 'Khỏe mạnh' : 'Cảnh báo',
      detectedTime: 'Vừa đăng ký hôm nay',
      detectedBy: 'Cán bộ quản lý nhập hồ sơ',
      symptoms: healthStatus === 'healthy' ? 'Thể trạng tốt, dáng đi chuẩn, ăn uống bình thường.' : 'Cần kiểm tra lại sau khi nhập chuồng.',
      treatmentPlan: healthStatus === 'healthy' ? 'Khẩu phần dinh dưỡng tiêu chuẩn.' : 'Cách ly theo dõi 24h.',
      vetNotes: 'Đã hoàn tất kiểm tra hồ sơ nguồn gốc & tiêm phòng đầy đủ.',
      withholdingDays: 0,
      tasks: initialTaskTitle ? [
        {
          id: `TASK-${Date.now()}`,
          title: initialTaskTitle,
          assignedWorker: initialTaskWorker || 'Công nhân trực ban',
          shift: 'Ca sáng (07h - 11h)',
          isCompleted: false,
          notes: 'Nhiệm vụ ban đầu khi nhập chuồng'
        }
      ] : [],
      workerNotes: [
        {
          id: `NOTE-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('vi-VN'),
          author: 'Cán bộ quản lý đàn',
          content: `Đã đăng ký cá thể mới #${cleanId} vào ${barnLoc}.`
        }
      ],
      history: [
        {
          date: new Date().toLocaleDateString('vi-VN'),
          issue: 'Nhập hồ sơ mới vào hệ thống',
          method: 'Đăng ký điện tử',
          result: 'Đạt chuẩn',
          vet: 'Cán bộ kỹ thuật'
        }
      ]
    };

    addCowProfile(newCow);
    onCowAdded(newCow);
    onDispatchAction?.(`✓ Đã thêm thành công cá thể #${cleanId} (${barnLoc}) kèm ảnh đại diện`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-3xl border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141519] border-[#28292f] text-neutral-200 shadow-[0_24px_70px_rgba(0,0,0,0.9)]"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#28292f] bg-[#141519]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Nhập Hồ Sơ Cá Thể Bò Mới</span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                  Mã riêng & Ảnh riêng
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Nhập mã số tai, tải ảnh chân dung, phân bổ chuồng và phân công công nhân phụ trách
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin">
          {formError && (
            <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* 1. MÃ SỐ BÒ, RFID & CHUỒNG PHÂN BỔ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mã số tai con bò:*</span>
              </label>
              <input
                type="text"
                required
                value={cowId}
                onChange={(e) => setCowId(e.target.value)}
                placeholder="Ví dụ: VN-9102"
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-400 font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium">Mã chip RFID:</label>
              <input
                type="text"
                value={rfidTag}
                onChange={(e) => setRfidTag(e.target.value)}
                placeholder="Ví dụ: 982-000914"
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium flex items-center gap-1.5">
                <Warehouse className="w-3.5 h-3.5 text-cyan-400" />
                <span>Chuồng phân bổ:*</span>
              </label>
              <select
                value={selectedBarnId}
                onChange={(e) => setSelectedBarnId(e.target.value)}
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 font-mono cursor-pointer"
              >
                {barns.map(b => (
                  <option key={b.id} value={b.id} className="bg-[#141519] text-white">
                    {b.shortCode} - {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. CHỌN HOẶC TẢI ẢNH ĐẠI DIỆN RIÊNG CHO CON BÒ */}
          <div className="space-y-2 p-3.5 rounded-xl bg-[#141519] border border-[#28292f]">
            <label className="text-xs text-neutral-200 font-bold flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-amber-400" />
                <span>Ảnh Đại Diện Riêng Của Con Bò:*</span>
              </span>
              <span className="text-[11px] text-neutral-400 font-normal">Tải ảnh lên hoặc chọn ảnh mẫu Camera AI</span>
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Ảnh Preview */}
              <div className="w-28 h-28 rounded-xl overflow-hidden border-2 border-emerald-500/50 bg-black/60 shrink-0 relative shadow-md">
                <img 
                  src={photoUrl} 
                  alt="Preview" 
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 right-1 px-1.5 py-0.2 rounded bg-black/70 text-[9px] font-mono text-emerald-400">
                  Xem trước
                </span>
              </div>

              {/* Tùy chọn Tải file & Chọn ảnh mẫu */}
              <div className="flex-1 space-y-2 w-full">
                {/* Nút Upload ảnh từ máy tính */}
                <div className="flex items-center gap-2">
                  <label className="px-3 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-sm">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải Ảnh Từ Thiết Bị...</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {customPhotoBase64 && (
                    <span className="text-[11px] text-emerald-400 font-mono">✓ Đã nạp ảnh tự chọn</span>
                  )}
                </div>

                {/* Danh sách ảnh mẫu từ Camera AI */}
                <div className="space-y-1">
                  <span className="text-[10px] text-neutral-400 uppercase font-mono">Hoặc chọn từ kho ảnh Camera AI:</span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {SAMPLE_PHOTOS.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPhotoUrl(sample.url);
                          setCustomPhotoBase64(null);
                        }}
                        className={`w-14 h-14 rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                          photoUrl === sample.url && !customPhotoBase64
                            ? 'border-emerald-400 ring-2 ring-emerald-500/50 scale-105'
                            : 'border-[#28292f] opacity-60 hover:opacity-100'
                        }`}
                        title={sample.label}
                      >
                        <img src={sample.url} alt={sample.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. THÔNG SỐ SINH HỌC & SẢN LƯỢNG */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium">Giống bò:</label>
              <input
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium">Lứa đẻ (Lactation):</label>
              <input
                type="number"
                min="1"
                max="8"
                value={lactation}
                onChange={(e) => setLactation(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium">Số ngày cho sữa (DIM):</label>
              <input
                type="number"
                min="0"
                value={daysInMilk}
                onChange={(e) => setDaysInMilk(parseInt(e.target.value, 10) || 0)}
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-neutral-300 font-medium">Sản lượng sữa (L/ngày):</label>
              <input
                type="number"
                step="0.1"
                value={milkToday}
                onChange={(e) => setMilkToday(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 font-mono"
              />
            </div>
          </div>

          {/* 4. PHÂN CÔNG CÔNG VIỆC BAN ĐẦU CHO CÔNG NHÂN */}
          <div className="space-y-2 p-3.5 rounded-xl bg-[#141519] border border-[#28292f]">
            <label className="text-xs text-neutral-200 font-bold flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Phân Công Nhiệm Vụ Cho Công Nhân Phụ Trách:</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] text-neutral-400">Nội dung công việc cần làm:</span>
                <input
                  type="text"
                  value={initialTaskTitle}
                  onChange={(e) => setInitialTaskTitle(e.target.value)}
                  placeholder="Ví dụ: Kiểm tra móng, tiêm vaccine, theo dõi ăn..."
                  className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-neutral-400">Công nhân / Bác sĩ phụ trách:</span>
                <select
                  value={initialTaskWorker}
                  onChange={(e) => setInitialTaskWorker(e.target.value)}
                  className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-emerald-400 font-mono cursor-pointer"
                >
                  <option value="Công nhân: Lê Văn Tuấn">Công nhân: Lê Văn Tuấn (Khu chuồng nuôi)</option>
                  <option value="KTV. Nguyễn Văn Hùng">KTV. Nguyễn Văn Hùng (Chuyên viên móng)</option>
                  <option value="Tổ vắt: Trần Thị Lan">Tổ vắt: Trần Thị Lan (Mâm xoay)</option>
                  <option value="BS. Lê Minh Tuấn">BS. Lê Minh Tuấn (Bác sĩ thú y trực ban)</option>
                  <option value="KTV. Đặng Văn Long">KTV. Đặng Văn Long (Gieo tinh nhân tạo)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#28292f]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 text-xs font-mono cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs font-mono flex items-center gap-2 cursor-pointer shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Lưu Hồ Sơ Con Bò Này</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
