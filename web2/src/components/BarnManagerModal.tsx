import React, { useState } from 'react';
import { 
  X, 
  Warehouse, 
  Disc, 
  Stethoscope, 
  Plus, 
  Trash2, 
  Check, 
  AlertTriangle, 
  RefreshCw,
  Building2,
  Users,
  Video,
  Info
} from 'lucide-react';
import { 
  BarnMeta, 
  addBarn, 
  deleteBarn, 
  resetBarnsToDefault, 
  calculateBarnStats 
} from '../lib/barnStore';

interface BarnManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  barns: BarnMeta[];
  onBarnsChange: (updatedBarns: BarnMeta[]) => void;
  onDispatchAction?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

export default function BarnManagerModal({
  isOpen,
  onClose,
  barns,
  onBarnsChange,
  onDispatchAction,
  theme
}: BarnManagerModalProps) {
  const isLight = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.classList.contains('theme-light'));
  const [activeTab, setActiveTab] = useState<'list' | 'add'>('list');
  const [filterCategory, setFilterCategory] = useState<'all' | 'housing' | 'milking' | 'special'>('all');

  // Form State for Adding a Barn
  const [formData, setFormData] = useState<{
    name: string;
    shortCode: string;
    category: 'housing' | 'milking' | 'special';
    cowCount: number;
    capacity: number;
    cameraCount: number;
    notes: string;
  }>({
    name: '',
    shortCode: '',
    category: 'housing',
    cowCount: 350,
    capacity: 400,
    cameraCount: 24,
    notes: ''
  });

  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const stats = calculateBarnStats(barns);

  const filteredBarns = filterCategory === 'all' 
    ? barns 
    : barns.filter(b => b.category === filterCategory);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('Vui lòng nhập tên chuồng (ví dụ: Chuồng Nuôi 06)');
      return;
    }
    if (!formData.shortCode.trim()) {
      setFormError('Vui lòng nhập mã hiển thị ngắn (ví dụ: Chuồng 06)');
      return;
    }
    if (formData.cowCount < 0 || formData.capacity <= 0) {
      setFormError('Số lượng bò và sức chứa phải lớn hơn 0');
      return;
    }

    const newBarn = addBarn({
      name: formData.name.trim(),
      shortCode: formData.shortCode.trim(),
      category: formData.category,
      cowCount: Number(formData.cowCount),
      capacity: Number(formData.capacity),
      cameraCount: Number(formData.cameraCount),
      status: 'normal',
      notes: formData.notes.trim()
    });

    onBarnsChange(newBarn);
    onDispatchAction?.(`✓ Đã thêm phân vùng mới: ${formData.shortCode} (${formData.cowCount} con, sức chứa ${formData.capacity})`);
    
    // Reset form
    setFormData({
      name: '',
      shortCode: '',
      category: 'housing',
      cowCount: 350,
      capacity: 400,
      cameraCount: 24,
      notes: ''
    });
    setActiveTab('list');
  };

  const handleDelete = (barn: BarnMeta) => {
    if (barns.length <= 1) {
      alert('Hệ thống phải có ít nhất 1 chuồng nuôi hoặc vắt sữa!');
      return;
    }
    if (window.confirm(`Bạn có chắc chắn muốn xóa "${barn.name}" (${barn.shortCode}) khỏi hệ thống?`)) {
      const updated = deleteBarn(barn.id);
      onBarnsChange(updated);
      onDispatchAction?.(`🗑️ Đã xóa phân vùng: ${barn.shortCode} (-${barn.cowCount} con)`);
    }
  };

  const handleReset = () => {
    if (window.confirm('Khôi phục danh sách về 7 phân vùng chuẩn ban đầu (Chuồng 01 - 05, Mâm xoay 72, Cách ly T-02)?')) {
      const reset = resetBarnsToDefault();
      onBarnsChange(reset);
      onDispatchAction?.('↺ Đã khôi phục danh mục 7 chuồng chuẩn ban đầu');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-4xl border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#141519] border-[#28292f] text-neutral-200 shadow-[0_24px_70px_rgba(0,0,0,0.9)]"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${isLight ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-[#141519] border-[#28292f] text-white"}`}>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Quản Lý Phân Vùng Chuồng Trại</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                  {stats.totalBarns} Phân vùng · {stats.totalCows.toLocaleString()} Bò
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Phân biệt rõ ràng <strong className="text-emerald-400">Chuồng Nuôi</strong> và <strong className="text-cyan-400">Chuồng Vắt Sữa</strong> · Thêm bớt linh hoạt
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

        {/* Quick Summary Pill Row */}
        <div className="grid grid-cols-3 gap-2 px-5 py-3 border-b border-[#28292f] bg-[#141519] text-xs font-mono">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#141519] border border-emerald-500/30">
            <Warehouse className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-[10px] text-emerald-400 uppercase font-bold">Chuồng Nuôi</div>
              <div className="text-white font-bold">{stats.housing.count} Chuồng · {stats.housing.cows.toLocaleString()} con</div>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#141519] border border-cyan-500/30">
            <Disc className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] text-cyan-400 uppercase font-bold">Chuồng Vắt Sữa</div>
              <div className="text-white font-bold">{stats.milking.count} Khu · {stats.milking.cows.toLocaleString()} con</div>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2 rounded-lg bg-[#141519] border border-rose-500/30">
            <Stethoscope className="w-4 h-4 text-rose-400 shrink-0" />
            <div>
              <div className="text-[10px] text-rose-400 uppercase font-bold">Cách Ly & Y Tế</div>
              <div className="text-white font-bold">{stats.special.count} Khu · {stats.special.cows.toLocaleString()} con</div>
            </div>
          </div>
        </div>

        {/* Tab Navigator */}
        <div className="flex items-center justify-between px-5 pt-3 border-b border-[#28292f]">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-4 py-2 border-b-2 font-mono text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'list'
                  ? 'border-amber-400 text-amber-400'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Danh Sách Chuồng ({stats.totalBarns})
            </button>
            <button
              onClick={() => setActiveTab('add')}
              className={`px-4 py-2 border-b-2 font-mono text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'add'
                  ? 'border-amber-400 text-amber-400'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Thêm Chuồng Mới</span>
            </button>
          </div>

          {activeTab === 'list' && (
            <div className="flex items-center gap-1 pb-2">
              <span className="text-[11px] text-neutral-400 mr-1">Lọc loại:</span>
              <button
                onClick={() => setFilterCategory('all')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer border ${
                  filterCategory === 'all'
                    ? 'bg-white text-black border-white font-bold'
                    : 'bg-[#141519] text-neutral-400 border-[#28292f] hover:text-white'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => setFilterCategory('housing')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer border ${
                  filterCategory === 'housing'
                    ? 'bg-emerald-500 text-black border-emerald-500 font-bold'
                    : 'bg-[#141519] text-neutral-400 border-[#28292f] hover:text-emerald-400'
                }`}
              >
                Chuồng Nuôi
              </button>
              <button
                onClick={() => setFilterCategory('milking')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer border ${
                  filterCategory === 'milking'
                    ? 'bg-cyan-500 text-black border-cyan-500 font-bold'
                    : 'bg-[#141519] text-neutral-400 border-[#28292f] hover:text-cyan-400'
                }`}
              >
                Chuồng Vắt Sữa
              </button>
              <button
                onClick={() => setFilterCategory('special')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer border ${
                  filterCategory === 'special'
                    ? 'bg-rose-500 text-white border-rose-500 font-bold'
                    : 'bg-[#141519] text-neutral-400 border-[#28292f] hover:text-rose-400'
                }`}
              >
                Cách Ly
              </button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
          {activeTab === 'list' && (
            <div className="space-y-3">
              {filteredBarns.map((barn) => {
                const isHousing = barn.category === 'housing';
                const isMilking = barn.category === 'milking';
                const isSpecial = barn.category === 'special';
                const percent = Math.round((barn.cowCount / (barn.capacity || barn.cowCount)) * 100);

                return (
                  <div 
                    key={barn.id}
                    className="p-3.5 rounded-xl bg-[#141519] border border-[#28292f] hover:border-[#28292f] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {/* Left: Barn Info & Category Badge */}
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        isHousing 
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400' 
                          : isMilking 
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400' 
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                      }`}>
                        {isHousing ? <Warehouse className="w-5 h-5" /> : isMilking ? <Disc className="w-5 h-5" /> : <Stethoscope className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm">{barn.name}</span>
                          <span className="font-mono text-xs px-2 py-0.2 rounded bg-white/10 text-neutral-300">
                            {barn.shortCode}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                            isHousing 
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/40' 
                              : isMilking 
                                ? 'bg-cyan-950/60 text-cyan-300 border-cyan-600/40' 
                                : 'bg-rose-950/60 text-rose-300 border-rose-600/40'
                          }`}>
                            {isHousing ? 'Chuồng Nuôi' : isMilking ? 'Chuồng Vắt Sữa' : 'Khu Cách Ly'}
                          </span>
                        </div>
                        {barn.notes && (
                          <p className="text-xs text-neutral-400 mt-1 line-clamp-1">{barn.notes}</p>
                        )}
                      </div>
                    </div>

                    {/* Right: Metrics & Delete Button */}
                    <div className="flex items-center gap-4 shrink-0 justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-[#28292f]">
                      <div className="text-right font-mono text-xs">
                        <div className="text-white font-bold">
                          {barn.cowCount} / {barn.capacity} con ({percent}%)
                        </div>
                        <div className="text-[11px] text-neutral-400 flex items-center gap-1.5 justify-end">
                          <Video className="w-3 h-3 text-neutral-400" />
                          <span>{barn.cameraCount} Camera AI</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDelete(barn)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/30 transition-colors text-xs font-mono flex items-center gap-1 cursor-pointer"
                        title="Xóa bớt chuồng này khỏi hệ thống"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Xóa chuồng</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredBarns.length === 0 && (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  Không có phân vùng nào thuộc nhóm này.
                </div>
              )}
            </div>
          )}

          {activeTab === 'add' && (
            <form onSubmit={handleAddSubmit} className="space-y-4 max-w-2xl mx-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 1. Chọn Loại Chuồng */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>1. Phân loại Chuồng Trại:</span>
                  <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, category: 'housing' }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.category === 'housing'
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-sm'
                        : 'bg-[#141519] border-[#28292f] text-neutral-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs text-emerald-400">
                      <Warehouse className="w-4 h-4" />
                      <span>Chuồng Nuôi</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1">Dành cho bò vắt, cạn sữa, hậu bị, bê con</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, category: 'milking' }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.category === 'milking'
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm'
                        : 'bg-[#141519] border-[#28292f] text-neutral-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs text-cyan-400">
                      <Disc className="w-4 h-4" />
                      <span>Chuồng Vắt Sữa</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1">Mâm xoay Rotary, Dàn xương cá, Dàn song song</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, category: 'special' }))}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      formData.category === 'special'
                        ? 'bg-rose-500/20 border-rose-400 text-white shadow-sm'
                        : 'bg-[#141519] border-[#28292f] text-neutral-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs text-rose-400">
                      <Stethoscope className="w-4 h-4" />
                      <span>Cách Ly / Y Tế</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1">Khu gọt móng KVK, cách ly bệnh sốt</p>
                  </button>
                </div>
              </div>

              {/* 2. Tên & Mã ngắn */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-neutral-300 font-medium">Tên chuồng đầy đủ:</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder={
                      formData.category === 'housing' 
                        ? 'Ví dụ: Chuồng Nuôi 06 (Hậu Bị Lứa 2)' 
                        : formData.category === 'milking' 
                          ? 'Ví dụ: Dàn Vắt Sữa Xương Cá 2x16' 
                          : 'Ví dụ: Trạm Y Tế Cách Ly T-03'
                    }
                    className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-neutral-300 font-medium">Mã hiển thị trên thanh nút:</label>
                  <input
                    type="text"
                    value={formData.shortCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, shortCode: e.target.value }))}
                    placeholder={
                      formData.category === 'housing' ? 'Ví dụ: Chuồng 06' : formData.category === 'milking' ? 'Ví dụ: Dàn vắt 32' : 'Ví dụ: Cách ly T-03'
                    }
                    className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
              </div>

              {/* 3. Số lượng bò, Sức chứa, Camera */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-neutral-300 font-medium">Số bò hiện tại:</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.cowCount}
                    onChange={(e) => setFormData(prev => ({ ...prev, cowCount: parseInt(e.target.value, 10) || 0 }))}
                    className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-neutral-300 font-medium">Sức chứa tối đa:</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.capacity}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacity: parseInt(e.target.value, 10) || 1 }))}
                    className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-neutral-300 font-medium">Số Camera AI:</label>
                  <input
                    type="number"
                    min="1"
                    max="64"
                    value={formData.cameraCount}
                    onChange={(e) => setFormData(prev => ({ ...prev, cameraCount: parseInt(e.target.value, 10) || 1 }))}
                    className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
              </div>

              {/* 4. Ghi chú */}
              <div className="space-y-1">
                <label className="text-xs text-neutral-300 font-medium">Ghi chú đặc điểm chuồng (Tùy chọn):</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Ví dụ: Lắp quạt thông gió công suất cao, sàn đệm cát..."
                  className="w-full px-3 py-2 bg-[#141519] border border-[#28292f] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#28292f]">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 text-xs font-mono cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs font-mono flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Xác Nhận Thêm Chuồng Này</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#28292f] bg-[#141519] text-xs">
          <button
            onClick={handleReset}
            className="text-neutral-400 hover:text-white flex items-center gap-1.5 font-mono cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Khôi phục mặc định ban đầu</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-mono cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
