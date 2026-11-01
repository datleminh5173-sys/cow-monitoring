import { useState } from 'react';
import { 
  Search, 
  Layers, 
  Thermometer, 
  Bot, 
  X, 
  Camera, 
  ShieldAlert, 
  Send,
  Grid,
  List
} from 'lucide-react';
import { Barn } from '../types';

interface BarnMatrixViewProps {
  barns: Barn[];
  selectedClusterName: string;
  onOpenVideoWithCamera?: (cameraId: string) => void;
  onDispatchAction?: (msg: string) => void;
}

export default function BarnMatrixView({
  barns,
  selectedClusterName,
  onOpenVideoWithCamera,
  onDispatchAction
}: BarnMatrixViewProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectingBarn, setInspectingBarn] = useState<Barn | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'grid'>('cards');

  const filteredBarns = barns.filter(b => {
    const matchesGroup = selectedGroup === 'all' || b.groupName === selectedGroup;
    const matchesSearch = 
      b.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.flaggedCowId && b.flaggedCowId.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (b.flaggedIssue && b.flaggedIssue.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesGroup && matchesSearch;
  });

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
        {/* Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-white">
              Chuồng Trại · {selectedClusterName}
            </h2>
            <span className="text-xs text-neutral-400 font-mono">
              ({filteredBarns.length} ô chuồng)
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm mã chuồng (B142)..."
                className="pl-8 pr-3 py-1.5 bg-[#141721] border border-white/[0.08] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500/40 w-48"
              />
            </div>

            {/* Herd Group Filter */}
            <select
              value={selectedGroup}
              onChange={e => setSelectedGroup(e.target.value)}
              className="px-3 py-1.5 bg-[#141721] border border-white/[0.08] rounded-lg text-xs text-neutral-300 focus:outline-none focus:border-amber-500/40"
            >
              <option value="all">Tất Cả Nhóm Bò</option>
              <option value="Bò vắt sữa (Cao sản)">Bò vắt sữa (Cao sản)</option>
              <option value="Bò cạn sữa">Bò cạn sữa</option>
              <option value="Bò hậu bị">Bò hậu bị</option>
              <option value="Khu cách ly thú y">Khu cách ly thú y</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-[#141721] border border-white/[0.08] rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md ${viewMode === 'cards' ? 'bg-amber-500 text-black' : 'text-neutral-400 hover:text-white'}`}
                title="Dạng thẻ dễ đọc"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md ${viewMode === 'grid' ? 'bg-amber-500 text-black' : 'text-neutral-400 hover:text-white'}`}
                title="Dạng lưới chấm tổng thể"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Barns Render View */}
        <div className="flex-1 overflow-y-auto pr-1">
          {viewMode === 'cards' ? (
            /* Comfortable Spacious Cards Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {filteredBarns.map(barn => {
                const isSelected = inspectingBarn?.id === barn.id;
                const isCrit = barn.status === 'critical';
                const isWarn = barn.status === 'warning';

                return (
                  <div
                    key={barn.id}
                    onClick={() => setInspectingBarn(barn)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'border-amber-500 bg-amber-500/[0.08] shadow-md'
                        : (isCrit
                            ? 'border-rose-500/40 bg-rose-950/20 hover:border-rose-400'
                            : (isWarn
                                ? 'border-amber-500/30 bg-amber-950/15 hover:border-amber-400'
                                : 'border-white/[0.07] bg-[#141721] hover:border-white/[0.14]'))
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-white tracking-wide">
                        {barn.code}
                      </span>
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        isCrit ? 'bg-rose-500' : (isWarn ? 'bg-amber-400' : 'bg-emerald-400')
                      }`} />
                    </div>

                    <div className="text-xs text-neutral-400 truncate">
                      {barn.groupName}
                    </div>

                    <div className="space-y-1 pt-1 border-t border-white/[0.06] text-xs">
                      <div className="flex justify-between text-neutral-400">
                        <span>Đàn:</span>
                        <span className="text-white font-medium">{barn.cowCount} con</span>
                      </div>
                      <div className="flex justify-between text-neutral-400">
                        <span>Máng cỏ:</span>
                        <span className={barn.bunkScore < 1.0 ? 'text-rose-400 font-bold' : 'text-neutral-200'}>
                          {barn.residualKg} kg (Score {barn.bunkScore})
                        </span>
                      </div>
                    </div>

                    {barn.flaggedIssue && (
                      <div className={`p-1.5 rounded text-[11px] truncate ${
                        isCrit ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'
                      }`}>
                        {barn.flaggedIssue}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Simple Calm Dot Matrix */
            <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 lg:grid-cols-15 gap-2 p-4 rounded-xl bg-[#141721] border border-white/[0.08]">
              {filteredBarns.map(barn => (
                <button
                  key={barn.id}
                  onClick={() => setInspectingBarn(barn)}
                  className={`p-2 rounded-lg border text-center transition-all ${
                    inspectingBarn?.id === barn.id ? 'border-amber-500 bg-amber-500/20' : 'border-white/[0.06] bg-[#0c0e14] hover:border-white/20'
                  }`}
                >
                  <div className="text-[11px] font-mono font-bold text-neutral-200">{barn.code}</div>
                  <div className={`w-2 h-2 rounded-full mx-auto mt-1 ${
                    barn.status === 'critical' ? 'bg-rose-500' : (barn.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400')
                  }`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Drawer: Detailed Barn Inspection */}
      {inspectingBarn && (
        <div className="w-96 border-l border-white/[0.08] bg-[#141721] p-5 flex flex-col justify-between overflow-y-auto shadow-2xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold font-mono text-white">
                  Chuồng {inspectingBarn.code}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                  inspectingBarn.status === 'critical' 
                    ? 'bg-rose-500/20 text-rose-300' 
                    : (inspectingBarn.status === 'warning' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300')
                }`}>
                  {inspectingBarn.status.toUpperCase()}
                </span>
              </div>
              <button 
                onClick={() => setInspectingBarn(null)}
                className="p-1 rounded text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0c0e14] border border-white/[0.06] space-y-2 text-xs">
              <div className="flex justify-between text-neutral-400">
                <span>Nhóm bò:</span>
                <span className="text-white font-medium">{inspectingBarn.groupName}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Số lượng:</span>
                <span className="text-white font-medium">{inspectingBarn.cowCount} con</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Nhiệt độ chuồng:</span>
                <span className="text-white font-medium">{inspectingBarn.ambientTemp}°C · Độ ẩm {inspectingBarn.humidity}%</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Máng cỏ tồn dư:</span>
                <span className="text-amber-400 font-bold">{inspectingBarn.residualKg} kg</span>
              </div>
            </div>

            {inspectingBarn.flaggedIssue && (
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 space-y-1.5 text-xs">
                <div className="text-rose-300 font-semibold">Cảnh báo ghi nhận:</div>
                <div className="text-neutral-200">{inspectingBarn.flaggedIssue}</div>
              </div>
            )}

            <div className="rounded-lg border border-white/[0.08] overflow-hidden bg-black">
              <div className="px-3 py-1.5 bg-[#181c28] text-xs text-neutral-400 flex items-center justify-between">
                <span>Camera Chuồng {inspectingBarn.code}</span>
                <span className="text-emerald-400">● 30 FPS</span>
              </div>
              <div className="relative aspect-video">
                <video 
                  src="/media/real_model_cbvd100_ai.mp4" 
                  autoPlay 
                  loop 
                  muted 
                  playsInline 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08] space-y-2">
            <button
              onClick={() => {
                onDispatchAction?.(`Đã gửi lệnh khám thú y tới chuồng ${inspectingBarn.code}`);
              }}
              className="w-full py-2.5 px-3 bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Yêu Cầu Thú Y Khám Khẩn Cấp</span>
            </button>
            <button
              onClick={() => {
                onDispatchAction?.(`Đã điều robot rải thêm 200kg cỏ cho chuồng ${inspectingBarn.code}`);
              }}
              className="w-full py-2.5 px-3 bg-white/[0.06] hover:bg-white/[0.1] text-neutral-200 text-xs rounded-lg transition-colors flex items-center justify-center gap-2 border border-white/[0.08]"
            >
              <Send className="w-3.5 h-3.5 text-amber-400" />
              <span>Cấp Thức Ăn Bổ Sung</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
