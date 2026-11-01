import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Stethoscope, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  FileText, 
  Activity, 
  Pill, 
  Check, 
  ShieldAlert, 
  X,
  Calendar,
  Eye,
  Camera,
  Upload,
  Plus,
  Square,
  CheckSquare,
  UserCheck,
  MessageSquare,
  Send,
  Trash2,
  Tag
} from 'lucide-react';
import { CowAlert } from '../types';
import { 
  CowProfile, 
  getStoredCowProfiles, 
  saveStoredCowProfiles, 
  toggleCowTask, 
  addCowTask, 
  addWorkerNote,
  updateCowProfile,
  deleteCowProfile
} from '../lib/cowStore';
import AddCowModal from './AddCowModal';

interface CowHealthViewProps {
  alerts?: CowAlert[];
  selectedCowId?: string;
  onSelectCowId?: (id: string) => void;
  onDispatchAction?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

export default function CowHealthView({
  selectedCowId = 'VN-8842',
  onSelectCowId,
  onDispatchAction,
  theme = 'dark'
}: CowHealthViewProps) {
  const isLight = theme === 'light';
  const [records, setRecords] = useState<CowProfile[]>(() => getStoredCowProfiles());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'sick' | 'healthy'>('all');
  const [activeCowId, setActiveCowId] = useState(selectedCowId);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form giao việc mới
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskWorker, setNewTaskWorker] = useState('Công nhân: Lê Văn Tuấn');
  const [newTaskShift, setNewTaskShift] = useState('Ca sáng (07h - 11h)');

  // Form ghi chú công nhân
  const [noteAuthor, setNoteAuthor] = useState('Công nhân trực ban');
  const [noteContent, setNoteContent] = useState('');

  // Sync external events
  useEffect(() => {
    const handleUpdate = () => {
      setRecords(getStoredCowProfiles());
    };
    window.addEventListener('farm_cows_updated', handleUpdate);
    return () => window.removeEventListener('farm_cows_updated', handleUpdate);
  }, []);

  // Sync when prop changes
  useEffect(() => {
    if (selectedCowId && selectedCowId !== activeCowId) {
      setActiveCowId(selectedCowId);
    }
  }, [selectedCowId]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        r.cowId.toLowerCase().includes(q) ||
        (r.rfidTag && r.rfidTag.toLowerCase().includes(q)) ||
        r.diseaseName.toLowerCase().includes(q) ||
        r.barnLocation.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (filterType === 'sick') {
        return r.healthStatus === 'critical' || r.healthStatus === 'warning';
      }
      if (filterType === 'healthy') {
        return r.healthStatus === 'healthy';
      }
      return true;
    });
  }, [records, searchQuery, filterType]);

  // Current selected cow record
  const currentRecord = useMemo(() => {
    const found = records.find((r) => r.cowId.toLowerCase() === activeCowId.toLowerCase());
    return found || filteredRecords[0] || records[0];
  }, [records, activeCowId, filteredRecords]);

  const handleSelectCow = (cowId: string) => {
    setActiveCowId(cowId);
    onSelectCowId?.(cowId);
  };

  // Toggle tick hoàn thành công việc
  const handleToggleTask = (taskId: string) => {
    if (!currentRecord) return;
    const updated = toggleCowTask(currentRecord.cowId, taskId);
    setRecords(updated);
    const task = currentRecord.tasks.find(t => t.id === taskId);
    const stateStr = task?.isCompleted ? 'Chưa hoàn thành' : 'ĐÃ HOÀN THÀNH';
    onDispatchAction?.(`✓ Đã cập nhật công việc: [${task?.title}] -> ${stateStr}`);
  };

  // Thêm công việc mới
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !currentRecord) return;

    const updated = addCowTask(currentRecord.cowId, {
      title: newTaskTitle.trim(),
      assignedWorker: newTaskWorker,
      shift: newTaskShift
    });
    setRecords(updated);
    onDispatchAction?.(`✓ Đã giao việc mới cho con bò #${currentRecord.cowId}: ${newTaskTitle}`);
    setNewTaskTitle('');
    setIsAddingTask(false);
  };

  // Thêm ghi chú công nhân
  const handleAddWorkerNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() || !currentRecord) return;

    const updated = addWorkerNote(currentRecord.cowId, {
      author: noteAuthor,
      content: noteContent
    });
    setRecords(updated);
    onDispatchAction?.(`✓ Đã lưu ghi chú mới vào hồ sơ con bò #${currentRecord.cowId}`);
    setNoteContent('');
  };

  // Đánh dấu đã khỏi bệnh
  const handleMarkTreated = (cowId: string) => {
    const updated = updateCowProfile(cowId, {
      healthStatus: 'healthy',
      diseaseName: 'Đã hoàn thành điều trị — Phục hồi hoàn hảo',
      severityText: 'Đã khỏi bệnh',
      treatmentPlan: 'Tiếp tục theo dõi thường quy.',
      withholdingDays: 0,
      history: [
        {
          date: new Date().toLocaleDateString('vi-VN'),
          issue: 'Khám kiểm tra sau điều trị: Móng lành lặn',
          method: 'Khám thú y trực tiếp',
          result: 'Đã khỏi bệnh',
          vet: 'BS. Lê Minh Tuấn'
        },
        ...(currentRecord?.history || [])
      ]
    });
    setRecords(updated);
    onDispatchAction?.(`✓ Đã cập nhật hồ sơ: Con bò #${cowId} đã bình phục hoàn toàn!`);
  };

  // Xóa con bò
  const handleDeleteCow = (cowId: string) => {
    if (records.length <= 1) {
      alert('Phải giữ lại ít nhất 1 hồ sơ con bò trong hệ thống!');
      return;
    }
    if (window.confirm(`Bạn có chắc chắn muốn xóa hồ sơ con bò #${cowId}?`)) {
      const updated = deleteCowProfile(cowId);
      setRecords(updated);
      if (activeCowId === cowId) {
        setActiveCowId(updated[0]?.cowId || '');
      }
      onDispatchAction?.(`🗑️ Đã xóa hồ sơ con bò #${cowId}`);
    }
  };

  return (
    <div className={`flex-1 flex flex-col h-full ${isLight ? 'bg-[#f0f2f5] text-slate-800' : 'bg-[#0a0a0c] text-white'} overflow-hidden select-none`}>
      
      {/* 1. TOP HEADER & THANH TRA CỨU */}
      <header className={`px-4 py-3 ${isLight ? 'bg-white border-slate-200' : 'bg-[#131418] border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3 shrink-0`}>
        
        {/* Title */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div>
            <h1 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'} flex items-center gap-2`}>
              <span>Hồ Sơ Điện Tử & Phân Công Từng Cá Thể Bò</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                Ảnh Riêng & Hồ Sơ Riêng
              </span>
            </h1>
            <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-400'} mt-0.5`}>
              Tra cứu mã tai, xem ảnh riêng của từng con, phân công công việc & công nhân tick hoàn thành
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Ô nhập mã số tai tra cứu */}
          <div className="relative flex items-center">
            <Search className={`w-4 h-4 absolute left-3 ${isLight ? 'text-slate-400' : 'text-neutral-400'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nhập mã tai hoặc RFID (VD: 8842, 7612)..."
              className={`${isLight ? 'bg-slate-50 border-slate-300 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border text-xs rounded-lg pl-9 pr-8 py-2 w-56 md:w-72 focus:outline-none focus:border-emerald-500 font-mono shadow-xs`}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className={`absolute right-2.5 ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-neutral-400 hover:text-white'} p-0.5 cursor-pointer`}
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Bộ lọc trạng thái */}
          <div className={`flex items-center rounded-lg ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141519] border-[#28292f]'} p-0.5 border text-xs`}>
            <button
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1.5 rounded-md transition font-medium cursor-pointer ${
                filterType === 'all'
                  ? isLight ? 'bg-white text-slate-900 font-bold shadow-xs' : 'bg-[#45454a] text-white font-bold border-2 border-[#71717a] shadow-md'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
              }`}
            >
              Tất Cả ({records.length})
            </button>
            <button
              onClick={() => setFilterType('sick')}
              className={`px-2.5 py-1.5 rounded-md transition font-medium cursor-pointer ${
                filterType === 'sick'
                  ? 'bg-rose-500 text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
              }`}
            >
              Có Bệnh ({records.filter(r => r.healthStatus !== 'healthy').length})
            </button>
            <button
              onClick={() => setFilterType('healthy')}
              className={`px-2.5 py-1.5 rounded-md transition font-medium cursor-pointer ${
                filterType === 'healthy'
                  ? 'bg-emerald-500 text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-white hover:bg-[#25262c]'
              }`}
            >
              Khỏe Mạnh ({records.filter(r => r.healthStatus === 'healthy').length})
            </button>
          </div>

          {/* NÚT THÊM CÁ THỂ BÒ MỚI */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className={`px-3.5 py-2 rounded-lg font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-md transition-all hover:scale-[1.02] border ${
      isLight ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600' : 'bg-[#838B83] hover:bg-[#666666] text-white border-[#838B83]'
    }`}
            title="Đăng ký thêm cá thể bò mới vào hệ thống"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nhập Bò Mới</span>
          </button>

        </div>

      </header>

      {/* 2. BODY CHÍNH: 2 CỘT */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden p-3 gap-3">
        
        {/* ======================================================================= */}
        {/* CỘT TRÁI (4 COLS): DANH SÁCH BÒ VỚI AVATAR ẢNH THỰC TẾ                 */}
        {/* ======================================================================= */}
        <div className={`lg:col-span-4 flex flex-col rounded-xl ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a]'} border overflow-hidden`}>
          
          <div className={`px-3 py-2.5 border-b ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#141519] border-b border-[#24252a]'} flex items-center justify-between`}>
            <span className={`text-xs font-bold ${isLight ? 'text-slate-800' : 'text-neutral-300'} uppercase tracking-wider font-mono`}>
              Danh Sách Đàn ({filteredRecords.length} cá thể)
            </span>
            <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-500'} font-mono`}>Chọn để xem hồ sơ riêng</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin">
            {filteredRecords.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-4 text-neutral-400">
                <AlertTriangle className="w-6 h-6 text-amber-400 mb-2" />
                <p className={`text-xs font-semibold ${isLight ? 'text-slate-800' : 'text-white'}`}>Không tìm thấy mã bò "{searchQuery}"</p>
                <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-500'} mt-1`}>Bấm nút "+ Nhập Bò Mới" ở góc trên để tạo mới</p>
              </div>
            ) : (
              filteredRecords.map((cow) => {
                const isSelected = cow.cowId === currentRecord?.cowId;
                const isCritical = cow.healthStatus === 'critical';
                const isWarning = cow.healthStatus === 'warning';
                const doneTasks = (cow.tasks || []).filter(t => t.isCompleted).length;
                const totalTasks = (cow.tasks || []).length;

                return (
                  <button
                    key={cow.cowId}
                    onClick={() => handleSelectCow(cow.cowId)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isSelected
                        ? isLight ? 'bg-emerald-50/70 border-emerald-400 shadow-sm ring-1 ring-emerald-400/40' : 'bg-[#2a2b30] border-2 border-[#71717a] shadow-md ring-1 ring-white/10 text-white'
                        : isLight ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700' : 'bg-[#141519] hover:bg-[#1f2025] border-[#24252a] text-neutral-300 hover:text-white'
                    }`}
                  >
                    {/* Ảnh đại diện riêng của con bò */}
                    <div className="w-14 h-14 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-black/60 relative">
                      <img 
                        src={cow.photoUrl} 
                        alt={cow.cowId} 
                        className="w-full h-full object-cover" 
                      />
                    </div>

                    {/* Thông tin vắn tắt */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-800 bg-slate-100 border border-slate-200' : 'text-white bg-black/40 border border-white/10'} px-2 py-0.5 rounded`}>
                          #{cow.cowId}
                        </span>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${
                            isCritical
                              ? 'bg-rose-500/20 text-rose-600 border border-rose-500/30'
                              : isWarning
                              ? 'bg-amber-500/20 text-amber-700 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-700 border border-emerald-500/30'
                          }`}
                        >
                          {isCritical ? 'Nguy Cấp' : isWarning ? 'Cảnh Báo' : 'Khỏe Mạnh'}
                        </span>
                      </div>

                      <div className={`text-xs font-medium ${isLight ? 'text-slate-900 font-semibold' : 'text-white'} truncate mt-1`}>
                        {cow.diseaseName}
                      </div>

                      <div className={`flex items-center justify-between text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-400'} font-mono mt-1`}>
                        <span>{cow.barnLocation.split('·')[0]}</span>
                        {totalTasks > 0 ? (
                          <span className={doneTasks === totalTasks ? (isLight ? 'text-emerald-700 font-bold' : 'text-emerald-400 font-bold') : (isLight ? 'text-amber-700 font-bold' : 'text-amber-400')}>
                            {doneTasks}/{totalTasks} việc xong
                          </span>
                        ) : (
                          <span>Chưa có việc</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

        </div>

        {/* ======================================================================= */}
        {/* CỘT PHẢI (8 COLS): CHI TIẾT HỒ SƠ RIÊNG & PHÂN CÔNG CÔNG NHÂN           */}
        {/* ======================================================================= */}
        <div className={`lg:col-span-8 flex flex-col rounded-xl ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111215] border border-[#24252a]'} border overflow-hidden`}>
          
          {currentRecord ? (
            <>
              {/* Header Thông Tin Con Bò */}
              <div className={`px-4 py-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#363636] border-b border-[#24252a]'} border-b flex flex-wrap items-center justify-between gap-3`}>
                <div className="flex items-center gap-3">
                  <div className={`text-lg font-mono font-black ${isLight ? 'text-slate-900 bg-white border-slate-300 shadow-xs' : 'text-white bg-[#18191d] border border-[#28292f]'} px-3 py-1 rounded-lg border`}>
                    #{currentRecord.cowId}
                  </div>
                  <div>
                    <div className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'} flex items-center gap-2`}>
                      <span>{currentRecord.breed}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                          currentRecord.healthStatus === 'critical'
                            ? 'bg-rose-500 text-white'
                            : currentRecord.healthStatus === 'warning'
                            ? 'bg-amber-500 text-black'
                            : 'bg-emerald-500 text-black'
                        }`}
                      >
                        {currentRecord.healthStatus === 'critical'
                          ? '● CẦN ĐIỀU TRỊ'
                          : currentRecord.healthStatus === 'warning'
                          ? '▲ THEO DÕI'
                          : '✓ KHỎE MẠNH'}
                      </span>
                    </div>
                    <div className={`text-xs ${isLight ? 'text-slate-500' : 'text-neutral-400'} flex items-center gap-1.5 mt-0.5 font-mono`}>
                      <MapPin className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
                      <span>{currentRecord.barnLocation}</span>
                      {currentRecord.rfidTag && (
                        <span className={`${isLight ? 'text-slate-400' : 'text-neutral-500'} ml-2`}>· RFID: {currentRecord.rfidTag}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Thao tác */}
                <div className="flex items-center gap-2">
                  {currentRecord.healthStatus !== 'healthy' && (
                    <button
                      onClick={() => handleMarkTreated(currentRecord.cowId)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đánh Dấu Khỏi Bệnh</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteCow(currentRecord.cowId)}
                    className={`p-1.5 rounded-lg ${isLight ? 'bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 border border-slate-200' : 'bg-white/5 hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 border border-white/10'} transition-colors cursor-pointer`}
                    title="Xóa con bò này khỏi hệ thống"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Nội dung hồ sơ cá thể (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
                
                {/* 1. THẺ HERO: ẢNH RIÊNG CON BÒ & CHỈ SỐ SINH HỌC */}
                <div className={`p-4 rounded-xl ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border border-[#24252a]'} border flex flex-col md:flex-row items-center gap-4 shadow-xs`}>
                  {/* Ảnh riêng to rõ ràng */}
                  <div className="w-full md:w-56 h-40 rounded-xl overflow-hidden border-2 border-emerald-500/40 bg-black shrink-0 relative shadow-md group">
                    <img 
                      src={currentRecord.photoUrl} 
                      alt={`Ảnh bò #${currentRecord.cowId}`} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[10px] font-mono text-emerald-400 border border-emerald-500/30">
                      Ảnh Cá Thể #{currentRecord.cowId}
                    </div>
                  </div>

                  {/* Chỉ số sinh học bên cạnh */}
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5 w-full font-mono">
                    <div className={`p-2.5 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#18191d] border border-[#28292f]'} border`}>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>Sản Lượng Sữa</div>
                      <div className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'} mt-0.5`}>
                        {currentRecord.milkToday} <span className={`text-[11px] font-normal ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>L/ngày</span>
                      </div>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>Chuẩn: {currentRecord.milkNormal}L</div>
                    </div>

                    <div className={`p-2.5 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#18191d] border border-[#28292f]'} border`}>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>Số Ngày Cho Sữa</div>
                      <div className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'} mt-0.5`}>
                        {currentRecord.daysInMilk} <span className={`text-[11px] font-normal ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>ngày</span>
                      </div>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>Lứa đẻ: {currentRecord.lactation}</div>
                    </div>

                    <div className={`p-2.5 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#18191d] border border-[#28292f]'} border`}>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>Cách Ly Kháng Sinh</div>
                      <div className={`text-base font-bold mt-0.5 ${currentRecord.withholdingDays > 0 ? (isLight ? 'text-rose-600' : 'text-rose-400') : (isLight ? 'text-emerald-600' : 'text-emerald-400')}`}>
                        {currentRecord.withholdingDays > 0 ? `${currentRecord.withholdingDays} ngày` : 'An toàn'}
                      </div>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>{currentRecord.withholdingDays > 0 ? 'Khóa van sữa' : 'Đạt chuẩn'}</div>
                    </div>

                    <div className={`p-2.5 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#18191d] border border-[#28292f]'} border col-span-2 sm:col-span-3`}>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>Chẩn Đoán Hiện Tại</div>
                      <div className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'} mt-0.5 truncate`}>{currentRecord.diseaseName}</div>
                      <div className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-neutral-400'} truncate mt-0.5`}>{currentRecord.symptoms}</div>
                    </div>
                  </div>
                </div>

                {/* 2. KHỐI PHÂN CÔNG CÔNG NHÂN & TICK HOÀN THÀNH (CHECKBOX WORK TASKS) */}
                <div className={`p-4 rounded-xl ${isLight ? 'bg-amber-50/50 border-amber-200' : 'bg-[#141519] border border-[#24252a]'} border space-y-3`}>
                  <div className={`flex items-center justify-between pb-2 border-b ${isLight ? 'border-amber-200' : 'border-[#24252a]'}`}>
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-amber-500" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-amber-900' : 'text-white'} font-mono`}>
                        Phân Công Nhiệm Vụ Cho Công Nhân (Tick Để Hoàn Thành)
                      </span>
                    </div>

                    <button
                      onClick={() => setIsAddingTask(prev => !prev)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors border ${
                        isLight
                          ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-xs"
                          : "bg-[#45454a] hover:bg-[#525258] text-white border-[#71717a]"
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Giao Việc Mới</span>
                    </button>
                  </div>

                  {/* Form Giao Việc Mới */}
                  {isAddingTask && (
                    <form onSubmit={handleCreateTask} className={`p-3 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#18191d] border border-[#28292f]'} border space-y-2.5 animate-in fade-in duration-150`}>
                      <div className="text-xs font-bold text-amber-600 font-mono">Giao việc chăm sóc / điều trị mới:</div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            required
                            value={newTaskTitle}
                            onChange={(e) => setNewTaskTitle(e.target.value)}
                            placeholder="Ví dụ: Gọt tỉa móng, tiêm hạ sốt, rửa hố ngâm..."
                            className={`w-full px-3 py-1.5 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border rounded-lg text-xs focus:outline-none focus:border-amber-400`}
                          />
                        </div>

                        <div>
                          <select
                            value={newTaskWorker}
                            onChange={(e) => setNewTaskWorker(e.target.value)}
                            className={`w-full px-3 py-1.5 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-[#18191d] border-[#28292f] text-white'} border rounded-lg text-xs focus:outline-none focus:border-amber-400 font-mono cursor-pointer`}
                          >
                            <option value="KTV. Nguyễn Văn Hùng">KTV. Nguyễn Văn Hùng (Móng)</option>
                            <option value="Công nhân: Lê Văn Tuấn">Công nhân: Lê Văn Tuấn (Chuồng)</option>
                            <option value="Tổ vắt: Trần Thị Lan">Tổ vắt: Trần Thị Lan (Mâm xoay)</option>
                            <option value="BS. Lê Minh Tuấn">BS. Lê Minh Tuấn (Thú y)</option>
                            <option value="KTV. Đặng Văn Long">KTV. Đặng Văn Long (Phối giống)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingTask(false)}
                          className={`px-3 py-1 rounded ${isLight ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-white/5 hover:bg-white/10 text-neutral-300'} text-xs font-mono cursor-pointer`}
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs font-mono cursor-pointer"
                        >
                          Lưu Việc
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Danh Sách Task Có Checkbox Tick */}
                  <div className="space-y-2">
                    {(!currentRecord.tasks || currentRecord.tasks.length === 0) ? (
                      <div className={`text-xs py-3 text-center font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                        Chưa có phân công việc nào cho cá thể này. Bấm "+ Giao Việc Mới" ở trên.
                      </div>
                    ) : (
                      currentRecord.tasks.map((task) => (
                        <div
                          key={task.id}
                          onClick={() => handleToggleTask(task.id)}
                          className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            task.isCompleted
                              ? isLight ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-emerald-950/20 border-emerald-500/40 text-neutral-300'
                              : isLight ? 'bg-white border-slate-200 hover:border-amber-400 text-slate-800 shadow-2xs' : 'bg-[#18191d] border border-[#28292f] hover:border-[#71717a] text-white'
                          }`}
                        >
                          {/* Checkbox Tick */}
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              className={`w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors ${
                                task.isCompleted
                                  ? 'bg-emerald-500 text-black shadow-sm'
                                  : isLight ? 'border-2 border-slate-300 hover:border-amber-500' : 'border-2 border-neutral-400 hover:border-amber-400'
                              }`}
                            >
                              {task.isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </button>

                            <div className="min-w-0">
                              <div className={`text-xs font-medium ${task.isCompleted ? (isLight ? 'line-through text-slate-500' : 'line-through text-neutral-400') : (isLight ? 'text-slate-900' : 'text-white')}`}>
                                {task.title}
                              </div>
                              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-400'} font-mono mt-0.5 flex items-center gap-2`}>
                                <span className={isLight ? 'text-amber-700 font-semibold' : 'text-amber-300 font-semibold'}>{task.assignedWorker}</span>
                                <span>· {task.shift}</span>
                                {task.notes && <span>· {task.notes}</span>}
                              </div>
                            </div>
                          </div>

                          {/* Trạng thái */}
                          <div className="shrink-0 text-right font-mono text-[11px]">
                            {task.isCompleted ? (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 border border-emerald-500/40 font-bold">
                                ✓ ĐÃ XONG ({task.completedAt || 'Hôm nay'})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 border border-amber-500/30">
                                ⏳ Chờ xử lý (Tick để xong)
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 3. KHỐI NHẬT KÝ & GHI CHÚ TIẾN ĐỘ CỦA CÔNG NHÂN */}
                <div className={`p-4 rounded-xl ${isLight ? 'bg-cyan-50/50 border-cyan-200' : 'bg-[#141519] border border-[#24252a]'} border space-y-3`}>
                  <div className={`flex items-center justify-between pb-2 border-b ${isLight ? 'border-cyan-200' : 'border-[#24252a]'}`}>
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-cyan-600" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-cyan-900' : 'text-white'} font-mono`}>
                        Nhật Ký & Ghi Chú Tiến Độ Của Công Nhân Tại Chuồng
                      </span>
                    </div>
                    <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                      {(currentRecord.workerNotes || []).length} ghi chú
                    </span>
                  </div>

                  {/* Form Nhập Ghi Chú Mới */}
                  <form onSubmit={handleAddWorkerNote} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={noteAuthor}
                        onChange={(e) => setNoteAuthor(e.target.value)}
                        placeholder="Tên công nhân / người ghi..."
                        className={`w-48 px-3 py-1.5 ${isLight ? 'bg-white border-slate-300 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border rounded-lg text-xs focus:outline-none focus:border-cyan-400 font-mono`}
                      />
                      <input
                        type="text"
                        required
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder="Nhập tiến độ xử lý, phản ứng của bò, tình trạng vết thương..."
                        className={`flex-1 px-3 py-1.5 ${isLight ? 'bg-white border-slate-300 text-slate-800 placeholder-slate-400' : 'bg-[#18191d] border-[#28292f] text-white placeholder-neutral-400'} border rounded-lg text-xs focus:outline-none focus:border-cyan-400`}
                      />
                      <button
                        type="submit"
                        className={`px-4 py-1.5 rounded-lg font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer shrink-0 border ${
                          isLight ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900 shadow-sm' : 'bg-[#838B83] hover:bg-[#666666] text-white border-[#838B83]'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Lưu Ghi Chú</span>
                      </button>
                    </div>
                  </form>

                  {/* Danh sách ghi chú theo dòng thời gian */}
                  <div className="space-y-2 pt-1">
                    {(!currentRecord.workerNotes || currentRecord.workerNotes.length === 0) ? (
                      <div className={`text-xs py-2 text-center font-mono ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
                        Chưa có nhật ký nào cho con bò này. Nhập ghi chú ở trên để lưu vào hồ sơ.
                      </div>
                    ) : (
                      currentRecord.workerNotes.map((note) => (
                        <div key={note.id} className={`p-3 rounded-lg ${isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#18191d] border border-[#28292f]'} border space-y-1`}>
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className={`font-bold ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>{note.author}</span>
                            <span className={isLight ? 'text-slate-500' : 'text-neutral-500'}>{note.timestamp}</span>
                          </div>
                          <p className={`text-xs ${isLight ? 'text-slate-700' : 'text-neutral-300'} leading-relaxed font-sans`}>{note.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 4. PHÁC ĐỒ ĐIỀU TRỊ THÚ Y */}
                <div className={`p-4 rounded-xl ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border border-[#24252a]'} border space-y-2`}>
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                    <Pill className="w-4 h-4 text-emerald-600" />
                    <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-neutral-300'} font-mono`}>
                      Phác Đồ & Thuốc Điều Trị Chỉ Định
                    </span>
                  </div>
                  <div className={`p-3 rounded-lg ${isLight ? 'bg-white border-slate-200 text-slate-800 shadow-2xs' : 'bg-[#18191d] border border-[#28292f] text-neutral-300'} border text-xs space-y-1`}>
                    <div><strong className={`${isLight ? 'text-slate-900' : 'text-white'} font-mono`}>Thuốc / Biện pháp:</strong> {currentRecord.treatmentPlan}</div>
                    <div><strong className={`${isLight ? 'text-slate-900' : 'text-white'} font-mono`}>Lưu ý thú y:</strong> {currentRecord.vetNotes}</div>
                  </div>
                </div>

                {/* 5. LỊCH SỬ BỆNH ÁN */}
                <div className={`p-4 rounded-xl ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141519] border border-[#24252a]'} border space-y-2`}>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-cyan-600" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-neutral-300'} font-mono`}>
                        Lịch Sử Khám & Bệnh Án
                      </span>
                    </div>
                    <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
                      {(currentRecord.history || []).length} lần khám
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className={`border-b ${isLight ? 'border-slate-200 text-slate-500 bg-slate-100/50' : 'border-[#24252a] text-neutral-300 bg-[#141519]'} text-[11px]`}>
                          <th className="py-2 pr-3">Ngày</th>
                          <th className="py-2 px-3">Bệnh / Sự Cố</th>
                          <th className="py-2 px-3">Bác Sĩ</th>
                          <th className="py-2 pl-3 text-right">Kết Quả</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-[#24252a]'}`}>
                        {(currentRecord.history || []).map((h, i) => (
                          <tr key={i} className={isLight ? 'hover:bg-slate-100/70' : 'hover:bg-[#666666]/30'}>
                            <td className={`py-2 pr-3 ${isLight ? 'text-slate-900 font-semibold' : 'text-white'} whitespace-nowrap`}>{h.date}</td>
                            <td className={`py-2 px-3 ${isLight ? 'text-slate-700' : 'text-neutral-300'}`}>{h.issue}</td>
                            <td className={`py-2 px-3 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>{h.vet}</td>
                            <td className="py-2 pl-3 text-right">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-700">
                                {h.result}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-neutral-400">
              <Stethoscope className="w-8 h-8 text-neutral-500 mb-2" />
              <p className="text-sm font-bold text-white">Chưa chọn con bò nào</p>
              <p className="text-xs text-neutral-500 mt-1">Chọn từ danh sách bên trái hoặc bấm "+ Nhập Bò Mới"</p>
            </div>
          )}

        </div>

      </div>

      {/* MODAL NHẬP BÒ MỚI KÈM ẢNH */}
      <AddCowModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onCowAdded={(newCow) => {
          setRecords(getStoredCowProfiles());
          setActiveCowId(newCow.cowId);
          onSelectCowId?.(newCow.cowId);
        }}
        onDispatchAction={onDispatchAction}
      />

    </div>
  );
}
