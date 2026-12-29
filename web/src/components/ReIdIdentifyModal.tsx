import { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Fingerprint,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { aiUrl } from '../lib/apiConfig';

interface ReIdStatus {
  available: boolean;
  model_path: string;
  model_exists: boolean;
  loaded: boolean;
  embedding_dim: number;
  gallery_entries: number;
  unique_cows: string[];
  unique_cow_count: number;
  threshold: number;
}

interface ReIdCandidate {
  cow_id: string;
  similarity: number;
  best_view_similarity?: number;
  matched_view: string;
}

interface ReIdIdentifyResponse {
  status: string;
  cow_id: string | null;
  best_candidate_id?: string | null;
  similarity: number;
  matched_view: string | null;
  is_known: boolean;
  threshold: number;
  latency_ms: number;
  gallery_size: number;
  top_k: ReIdCandidate[];
  message?: string;
}

interface ReIdIdentifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCowProfile?: (cowId: string) => void;
  onDispatchToast?: (msg: string) => void;
  theme?: 'dark' | 'light';
}

export default function ReIdIdentifyModal({
  isOpen,
  onClose,
  onOpenCowProfile,
  onDispatchToast,
  theme = 'dark',
}: ReIdIdentifyModalProps) {
  const isLight = theme === 'light';
  const [tab, setTab] = useState<'identify' | 'enroll'>('identify');
  const [status, setStatus] = useState<ReIdStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Identify state
  const [queryFile, setQueryFile] = useState<File | null>(null);
  const [queryPreview, setQueryPreview] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(0.70);
  const [identifying, setIdentifying] = useState(false);
  const [identifyResult, setIdentifyResult] = useState<ReIdIdentifyResponse | null>(null);
  const [identifyError, setIdentifyError] = useState<string | null>(null);
  const queryInputRef = useRef<HTMLInputElement>(null);

  // Enroll state
  const [enrollCowId, setEnrollCowId] = useState('');
  const [enrollFiles, setEnrollFiles] = useState<File[]>([]);
  const [autoPartialViews, setAutoPartialViews] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMsg, setEnrollMsg] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const enrollInputRef = useRef<HTMLInputElement>(null);

  const fetchStatus = async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const res = await fetch(aiUrl('/api/reid/status'), { signal: AbortSignal.timeout(3000) });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: ReIdStatus = await res.json();
      setStatus(data);
    } catch {
      setStatus(null);
      setStatusError('Không kết nối được server AI (port 8090). Hãy khởi chạy src/live_stream/server.py.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (queryPreview) URL.revokeObjectURL(queryPreview);
    };
  }, [queryPreview]);

  if (!isOpen) return null;

  const handlePickQueryFile = (file: File | undefined) => {
    if (!file) return;
    if (queryPreview) URL.revokeObjectURL(queryPreview);
    setQueryFile(file);
    setQueryPreview(URL.createObjectURL(file));
    setIdentifyResult(null);
    setIdentifyError(null);
  };

  const handleIdentify = async () => {
    if (!queryFile) return;
    setIdentifying(true);
    setIdentifyError(null);
    setIdentifyResult(null);
    try {
      const fd = new FormData();
      fd.append('file', queryFile);
      fd.append('threshold', String(threshold));
      fd.append('top_k', '5');
      const res = await fetch(aiUrl('/api/reid/identify'), { method: 'POST', body: fd });
      const data: ReIdIdentifyResponse = await res.json();
      if (!res.ok || data.status === 'error') {
        throw new Error(data.message || `HTTP ${res.status}`);
      }
      setIdentifyResult(data);
      if (data.is_known && data.cow_id) {
        onDispatchToast?.(`Nhận diện thành công: #${data.cow_id} (${(data.similarity * 100).toFixed(1)}%)`);
      }
    } catch (err: any) {
      setIdentifyError(err?.message || 'Lỗi khi nhận diện vân bò.');
    } finally {
      setIdentifying(false);
    }
  };

  const handleEnroll = async () => {
    const cleanId = enrollCowId.trim();
    if (!cleanId || enrollFiles.length === 0) return;
    setEnrolling(true);
    setEnrollError(null);
    setEnrollMsg(null);
    try {
      const fd = new FormData();
      fd.append('cow_id', cleanId);
      fd.append('auto_partial_views', String(autoPartialViews));
      enrollFiles.forEach((f) => fd.append('files', f));
      const res = await fetch(aiUrl('/api/reid/enroll'), { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || data.status === 'error') {
        throw new Error(data.message || `HTTP ${res.status}`);
      }
      setEnrollMsg(`Đã đăng ký #${data.cow_id}: thêm ${data.added_views} góc nhìn (tổng ${data.unique_cows.length} con trong Gallery).`);
      setEnrollFiles([]);
      setEnrollCowId('');
      fetchStatus();
      onDispatchToast?.(`Đã nạp #${data.cow_id} vào Gallery Re-ID`);
    } catch (err: any) {
      setEnrollError(err?.message || 'Lỗi khi đăng ký bò mới.');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onMouseDown={onClose}
    >
      <div
        className={`w-full max-w-xl rounded-xl border overflow-hidden shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-[#141414] border-[#2c2c2c] text-neutral-100'
        }`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Nhận diện vân bò YOLO26s Re-ID 256-D"
      >
        {/* Header */}
        <div
          className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-[#262626] bg-[#171717]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-md bg-[#1a2b22] border border-[#274634] text-[#4ade80] flex items-center justify-center shrink-0">
              <Fingerprint className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-[13.5px] font-semibold truncate">Nhận diện vân bò (YOLO26s Re-ID 256-D)</h3>
              <p className={`text-[11px] font-mono truncate ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
                {status
                  ? `Gallery: ${status.unique_cow_count} bò (${status.gallery_entries} vectors)`
                  : 'Đang kiểm tra kết nối backend...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchStatus}
              className={`p-1.5 rounded-md border cursor-pointer ${
                isLight ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-[#2c2c2c] hover:bg-[#222222] text-neutral-400'
              }`}
              title="Làm mới trạng thái"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-md border cursor-pointer ${
                isLight ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-[#2c2c2c] hover:bg-[#222222] text-neutral-400'
              }`}
              aria-label="Đóng"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {statusError && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg border border-[#4c3a22] bg-[#2e2418] text-[#fbbf24] text-[12px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusError}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="px-4 pt-3">
          <div
            className={`grid grid-cols-2 p-0.5 rounded-md border text-[12px] ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#1b1b1b] border-[#2a2a2a]'
            }`}
          >
            <button
              type="button"
              onClick={() => setTab('identify')}
              className={`py-1.5 rounded flex items-center justify-center gap-1.5 font-medium cursor-pointer transition-colors ${
                tab === 'identify'
                  ? isLight ? 'bg-white text-slate-900 shadow-2xs' : 'bg-[#2a2a2a] text-neutral-100'
                  : isLight ? 'text-slate-500' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Nhận diện từ ảnh
            </button>
            <button
              type="button"
              onClick={() => setTab('enroll')}
              className={`py-1.5 rounded flex items-center justify-center gap-1.5 font-medium cursor-pointer transition-colors ${
                tab === 'enroll'
                  ? isLight ? 'bg-white text-slate-900 shadow-2xs' : 'bg-[#2a2a2a] text-neutral-100'
                  : isLight ? 'text-slate-500' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Đăng ký bò mới
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3 max-h-[68vh] overflow-y-auto">
          {tab === 'identify' ? (
            <>
              <div
                onClick={() => queryInputRef.current?.click()}
                className={`rounded-lg border border-dashed p-4 text-center cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 hover:border-slate-400 bg-slate-50'
                    : 'border-[#333333] hover:border-[#4d4d4d] bg-[#101010]'
                }`}
              >
                <input
                  ref={queryInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePickQueryFile(e.target.files?.[0])}
                />
                {queryPreview ? (
                  <img
                    src={queryPreview}
                    alt="Ảnh bò cần nhận diện"
                    className="max-h-48 mx-auto rounded-md object-contain"
                  />
                ) : (
                  <div className="py-5 space-y-1.5">
                    <Upload className={`w-6 h-6 mx-auto ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
                    <div className="text-[12.5px] font-medium">Chọn ảnh vân bò (trên cao / nửa trái / nửa phải)</div>
                    <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
                      JPG, PNG, WEBP — suy luận trực tiếp trên GPU CUDA
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 text-[12px]">
                <label className={isLight ? 'text-slate-600' : 'text-neutral-400'}>
                  Ngưỡng khớp (threshold): <span className="font-mono text-neutral-100">{threshold.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min={0.50}
                  max={0.90}
                  step={0.01}
                  value={threshold}
                  onChange={(e) => setThreshold(parseFloat(e.target.value))}
                  className="w-40 accent-emerald-500"
                />
              </div>

              <button
                type="button"
                disabled={!queryFile || identifying || !status?.available}
                onClick={handleIdentify}
                className="w-full py-2 rounded-md text-[12.5px] font-medium bg-[#1a2b22] hover:bg-[#21382c] disabled:opacity-40 disabled:cursor-not-allowed border border-[#274634] text-[#4ade80] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {identifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
                {identifying ? 'Đang đối chiếu vân bò...' : 'Nhận diện danh tính'}
              </button>

              {identifyError && (
                <div className="px-3 py-2 rounded-md border border-[#4d262d] bg-[#331b1f] text-[#fb7185] text-[12px]">
                  {identifyError}
                </div>
              )}

              {identifyResult && (
                <div
                  className={`rounded-lg border p-3 space-y-2.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#181818] border-[#2a2a2a]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {identifyResult.is_known ? (
                        <CheckCircle2 className="w-4 h-4 text-[#4ade80]" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-[#fbbf24]" />
                      )}
                      <span className="text-[13px] font-semibold font-mono">
                        {identifyResult.is_known ? `Khớp: #${identifyResult.cow_id}` : 'Chưa có trong Gallery'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                      {identifyResult.latency_ms} ms
                    </span>
                  </div>

                  {identifyResult.top_k && identifyResult.top_k.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[#262626]">
                      {identifyResult.top_k.map((cand) => (
                        <div key={cand.cow_id} className="flex items-center justify-between gap-2 text-[12px]">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenCowProfile?.(cand.cow_id);
                              onClose();
                            }}
                            className="font-mono hover:underline cursor-pointer text-left truncate"
                          >
                            #{cand.cow_id}{' '}
                            <span className="text-[11px] text-neutral-500">({cand.matched_view})</span>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-20 h-1.5 rounded-full bg-[#262626] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  cand.similarity >= threshold ? 'bg-emerald-400' : 'bg-amber-400'
                                }`}
                                style={{ width: `${Math.max(0, Math.min(100, cand.similarity * 100))}%` }}
                              />
                            </div>
                            <span className="font-mono tabular-nums text-[11px] w-11 text-right">
                              {(cand.similarity * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-1">
                <label className={`text-[12px] font-medium ${isLight ? 'text-slate-700' : 'text-neutral-300'}`}>
                  Mã danh tính bò (cow_id)
                </label>
                <input
                  value={enrollCowId}
                  onChange={(e) => setEnrollCowId(e.target.value)}
                  placeholder="Ví dụ: VN-8842"
                  className={`w-full px-3 py-2 rounded-md border text-[13px] font-mono outline-none ${
                    isLight
                      ? 'bg-white border-slate-300 focus:border-slate-500'
                      : 'bg-[#101010] border-[#2e2e2e] focus:border-[#4d4d4d] text-neutral-100'
                  }`}
                />
              </div>

              <div
                onClick={() => enrollInputRef.current?.click()}
                className={`rounded-lg border border-dashed p-4 text-center cursor-pointer transition-colors ${
                  isLight ? 'border-slate-300 bg-slate-50' : 'border-[#333333] bg-[#101010] hover:border-[#4d4d4d]'
                }`}
              >
                <input
                  ref={enrollInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => setEnrollFiles(Array.from(e.target.files || []))}
                />
                <Upload className="w-5 h-5 mx-auto mb-1 text-neutral-500" />
                <div className="text-[12.5px] font-medium">
                  {enrollFiles.length > 0
                    ? `Đã chọn ${enrollFiles.length} ảnh`
                    : 'Chọn 1–5 ảnh (nên có trên cao, trái, phải)'}
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px] text-neutral-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPartialViews}
                  onChange={(e) => setAutoPartialViews(e.target.checked)}
                  className="accent-emerald-500"
                />
                Tự sinh góc nửa trái / phải / trên / dưới / xoay 180° (không lật ngang)
              </label>

              <button
                type="button"
                disabled={!enrollCowId.trim() || enrollFiles.length === 0 || enrolling || !status?.available}
                onClick={handleEnroll}
                className="w-full py-2 rounded-md text-[12.5px] font-medium bg-[#1a2b22] hover:bg-[#21382c] disabled:opacity-40 disabled:cursor-not-allowed border border-[#274634] text-[#4ade80] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {enrolling ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                {enrolling ? 'Đang nạp vào Gallery...' : 'Lưu vào Gallery (không cần train lại)'}
              </button>

              {enrollError && (
                <div className="px-3 py-2 rounded-md border border-[#4d262d] bg-[#331b1f] text-[#fb7185] text-[12px]">
                  {enrollError}
                </div>
              )}
              {enrollMsg && (
                <div className="px-3 py-2 rounded-md border border-[#274634] bg-[#1a2b22] text-[#4ade80] text-[12px]">
                  {enrollMsg}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
