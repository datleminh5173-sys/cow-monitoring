import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Radio,
  Cpu,
  AlertTriangle,
  X,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Search,
  Layers,
  MapPin,
  Clock,
  Zap,
  Thermometer,
  Droplets,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { alertFeed, severityMeta, type BarnStatus } from "../data/deck";
import { SectionHeading } from "./primitives";

type BarnItem = {
  id: string;
  cluster: string;
  group: string;
  status: BarnStatus;
  cows: number;
  alerts: number;
  bunkScore: number;
  residualKg: number;
  temp: number;
  humidity: number;
  flaggedCowId?: string;
  flaggedIssue?: string;
};

const clusters = [
  { id: "C1", name: "Cụm TH Nghĩa Đàn #1", totalBarns: 300, activeCows: 18450, region: "Khu Tây" },
  { id: "C2", name: "Cụm TH Nghĩa Đàn #2", totalBarns: 300, activeCows: 17920, region: "Khu Đông" },
  { id: "C3", name: "Cụm TH Nghĩa Đàn #3", totalBarns: 300, activeCows: 17680, region: "Khu Nam" },
  { id: "C4", name: "Cụm TH Nghĩa Đàn #4", totalBarns: 300, activeCows: 16950, region: "Khu Bắc" },
];

const herdFilters = ["Tất cả", "Bò vắt sữa (Cao sản)", "Bò cạn sữa", "Bò hậu bị", "Khu cách ly thú y"];
const statusFilters = ["Tất cả trạng thái", "Bình thường (Cấp 1)", "Chớm đau móng (Cấp 2)", "Khập khiễng (Cấp 3+)"];

export default function Dashboard() {
  const [tick, setTick] = useState(0);
  const [selectedCluster, setSelectedCluster] = useState("C1");
  const [selectedFilter, setSelectedFilter] = useState("Tất cả");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("Tất cả trạng thái");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"matrix" | "digital_twin" | "roi_analytics">("matrix");
  const [inspectingBarn, setInspectingBarn] = useState<BarnItem | null>(null);
  const [cameraMode, setCameraMode] = useState<"tracking" | "pose" | "behavior" | "eartag" | "allinone">("tracking");
  const [actionNotif, setActionNotif] = useState<string | null>(null);

  // Time ticker for live command center clock
  const [timeStr, setTimeStr] = useState("");
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(id);
  }, []);

  // Generate 24 barn slots for the current cluster with detailed parameters
  const currentBarns: BarnItem[] = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const barnNum = i + 1;
      const id = `${selectedCluster}-${barnNum.toString().padStart(2, "0")}`;
      const baseStatus: BarnStatus =
        i === 1 || i === 8 || i === 15 ? "crit" : i === 3 || i === 7 || i === 12 || i === 19 ? "warn" : "ok";
      const groups = ["Bò vắt sữa (Cao sản)", "Bò cạn sữa", "Bò hậu bị", "Khu cách ly thú y"];
      const group = i === 15 ? "Khu cách ly thú y" : groups[i % 3];

      const cowIds = ["TH-NĐ-90318", "TH-NĐ-77120", "TH-NĐ-62455", "TH-NĐ-88901", "TH-NĐ-51209"];
      const issues = [
        "Bất đối xứng dáng đi (Khập khiễng độ 2)",
        "Giảm 42% thời gian tiếp cận máng cỏ",
        "Nằm quá lâu (6.2h liên tục lệch nền 3.1σ)",
        "Dấu hiệu nhai lại giảm, chớm sốt",
        "Phát hiện chu kỳ động dục đạt đỉnh",
      ];

      return {
        id,
        cluster: selectedCluster,
        group,
        status: baseStatus,
        cows: 120 + ((i * 7) % 35),
        alerts: baseStatus === "crit" ? 3 + (i % 3) : baseStatus === "warn" ? 1 + (i % 2) : 0,
        bunkScore: baseStatus === "crit" ? 1 : baseStatus === "warn" ? 2 : 3,
        residualKg: baseStatus === "crit" ? 18.5 : baseStatus === "warn" ? 28.2 : 42.6,
        temp: 26.2 + (i % 3) * 0.4,
        humidity: 74 + (i % 4),
        flaggedCowId: cowIds[i % cowIds.length],
        flaggedIssue: issues[i % issues.length],
      };
    });
  }, [selectedCluster]);

  const filteredBarns = useMemo(() => {
    return currentBarns.filter((b) => {
      const matchGroup = selectedFilter === "Tất cả" || b.group === selectedFilter;
      const matchStatus =
        selectedStatusFilter === "Tất cả trạng thái" ||
        (selectedStatusFilter === "Bình thường (Cấp 1)" && b.status === "ok") ||
        (selectedStatusFilter === "Chớm đau móng (Cấp 2)" && b.status === "warn") ||
        (selectedStatusFilter === "Khập khiễng (Cấp 3+)" && b.status === "crit");
      const matchSearch =
        searchQuery === "" ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.group.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.flaggedCowId && b.flaggedCowId.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchGroup && matchStatus && matchSearch;
    });
  }, [currentBarns, selectedFilter, selectedStatusFilter, searchQuery]);

  const jitter = (base: number, amp: number, seed: number) =>
    base + Math.round(Math.sin(tick * 0.7 + seed) * amp);

  const handleTriggerAction = (msg: string) => {
    setActionNotif(msg);
    setTimeout(() => setActionNotif(null), 3500);
  };

  return (
    <section id="dashboard" className="relative py-28 md:py-36 border-t border-line overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[55rem] h-[35rem] bg-brand/5 blur-[180px] pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Trung tâm chỉ huy & Điều hành số 24/7"
          title={
            <>
              Hệ thống giám sát trang trại
              <br />
              quy mô 1,200 chuồng nuôi
            </>
          }
          lede="Bản sao số (Digital Twin) theo dõi toàn diện hệ thống trang trại TH True Milk Nghĩa Đàn: telemetry thời gian thực, quản lý máng cỏ tự động và cảnh báo sức khỏe cá thể độc quyền."
        />

        {/* Action toast */}
        <AnimatePresence>
          {actionNotif && (
            <motion.div
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.96 }}
              className="fixed top-20 right-6 z-50 px-5 py-3.5 bg-brand border border-brand-soft text-white text-xs flex items-center gap-3 shadow-2xl backdrop-blur-xl"
            >
              <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
              <span className="font-medium tracking-wide">{actionNotif}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Control Bar: Cluster Selectors + Live Clock */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex flex-wrap gap-2">
            {clusters.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCluster(c.id)}
                className={`px-4 py-2 text-xs font-semibold tracking-wider transition-all border ${
                  selectedCluster === c.id
                    ? "border-brand bg-brand/15 text-white shadow-lg shadow-brand/10"
                    : "border-line text-white/50 hover:text-white hover:border-line-strong"
                }`}
              >
                <span>{c.name}</span>
                <span className="ml-2 text-[10px] text-white/40">({c.region})</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5 px-3 py-1.5 border border-ok/30 bg-ok/5 text-ok">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span className="font-semibold">MẠNG LƯỚI TRỰC TUYẾN 100%</span>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-white/60 border border-line px-3 py-1.5 bg-surface">
              <Clock className="w-3.5 h-3.5 text-brand" />
              <span>{timeStr || "10:15:00"} GMT+7</span>
            </div>
          </div>
        </div>

        {/* 5 Enterprise Top-Level KPI Cards */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-px bg-line">
          <Kpi
            icon={<Radio className="w-4 h-4" />}
            label="Chuồng kết nối"
            value={`${jitter(1198, 2, 1)}`}
            unit="/ 1,200"
            sub="Sẵn sàng 99.8%"
            live
          />
          <Kpi
            icon={<Activity className="w-4 h-4" />}
            label="Đàn bò giám sát"
            value="71,240"
            unit="con"
            sub="Bao quát toàn diện"
          />
          <Kpi
            icon={<Cpu className="w-4 h-4" />}
            label="Tốc độ AI Edge"
            value={`${jitter(32, 2, 4)}`}
            unit="fps"
            sub="Độ trễ < 25ms"
          />
          <Kpi
            icon={<DollarSign className="w-4 h-4" />}
            label="Lợi ích tích lũy hôm nay"
            value="+124.5"
            unit="Tr. VNĐ"
            sub="~45.4 Tỷ/Năm"
            highlight
          />
          <Kpi
            icon={<AlertTriangle className="w-4 h-4" />}
            label="Cảnh báo cần can thiệp"
            value={`${jitter(14, 2, 3)}`}
            unit="ca"
            sub="3 ca khẩn cấp móng"
            tone="warn"
          />
        </div>

        {/* View Mode Switcher Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex p-1 border border-line bg-surface/60 backdrop-blur-md">
            <button
              onClick={() => setActiveTab("matrix")}
              className={`px-4 py-2 text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "matrix"
                  ? "bg-brand text-white shadow-sm"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Ma trận 1,200 Chuồng Trại</span>
            </button>
            <button
              onClick={() => setActiveTab("digital_twin")}
              className={`px-4 py-2 text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "digital_twin"
                  ? "bg-brand text-white shadow-sm"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Bản Đồ Số Cụm TH Nghĩa Đàn</span>
            </button>
            <button
              onClick={() => setActiveTab("roi_analytics")}
              className={`px-4 py-2 text-xs font-semibold transition-all flex items-center gap-2 ${
                activeTab === "roi_analytics"
                  ? "bg-brand text-white shadow-sm"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Phân Tích Kinh Tế & Sản Lượng Sữa</span>
            </button>
          </div>

          {/* Quick Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                placeholder="Tìm mã chuồng / mã thẻ tai..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs bg-surface border border-line text-white placeholder-white/35 focus:outline-none focus:border-brand w-56 transition-colors"
              />
            </div>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-surface border border-line text-white/80 focus:outline-none focus:border-brand"
            >
              {statusFilters.map((s) => (
                <option key={s} value={s} className="bg-ink text-white">
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tab 1: Barn Matrix View */}
        {activeTab === "matrix" && (
          <div className="mt-6 grid lg:grid-cols-[1.65fr_1fr] gap-6">
            {/* Barn Grid Container */}
            <div className="glass p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      Ma trận vận hành ({selectedCluster} · {filteredBarns.length} chuồng hiển thị)
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 border border-brand/30 bg-brand/10 text-brand-soft">
                      Tự động làm mới mỗi 2.2s
                    </span>
                  </div>
                  <p className="text-[11px] text-white/40 mt-1">
                    Nhấp vào bất kỳ chuồng nào để mở trung tâm kiểm tra chuyên sâu, xem video live 4K và điều phối tác vụ.
                  </p>
                </div>
                <Legend />
              </div>

              {/* Barn sub-filters pills */}
              <div className="flex flex-wrap gap-1.5 mb-5">
                {herdFilters.map((hf) => (
                  <button
                    key={hf}
                    onClick={() => setSelectedFilter(hf)}
                    className={`px-2.5 py-1 text-[11px] border transition-colors ${
                      selectedFilter === hf
                        ? "border-white bg-white/10 text-white font-medium"
                        : "border-line text-white/45 hover:text-white"
                    }`}
                  >
                    {hf}
                  </button>
                ))}
              </div>

              {/* 24-slot Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {filteredBarns.map((b, i) => (
                  <div key={b.id} onClick={() => setInspectingBarn(b)} className="cursor-pointer">
                    <BarnCard
                      barn={b}
                      pulse={tick % 4 === i % 4 && b.status === "crit"}
                      isSelected={inspectingBarn?.id === b.id}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Live Event Feed & Edge Terminal */}
            <div className="glass p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-brand" />
                    <h3 className="text-sm font-semibold text-white">Nhật ký sự kiện AI thời gian thực</h3>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px] text-ok">
                    <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
                    LIVE FEED
                  </span>
                </div>

                <div className="space-y-2.5 overflow-y-auto max-h-[380px] thin-scroll pr-1">
                  {alertFeed.map((a, i) => (
                    <motion.div
                      key={a.id}
                      initial={{ opacity: 0, x: 12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className="border border-line bg-surface/50 p-3 hover:border-brand/40 transition-colors group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="tabular text-[11px] font-mono font-bold text-white/80">{a.id}</span>
                          <span className="text-[10px] text-white/35 font-mono">{i * 2 + 1}m trước</span>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 border ${severityMeta[a.severity].cls}`}>
                          {severityMeta[a.severity].label}
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] text-white/80 leading-snug">{a.msg}</p>
                      <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-line/40">
                        <div className="flex items-center gap-2 flex-1 max-w-[120px]">
                          <div className="flex-1 h-1 bg-white/10 overflow-hidden">
                            <div className="h-full bg-brand" style={{ width: `${a.conf * 100}%` }} />
                          </div>
                          <span className="tabular text-[10px] text-white/40">{Math.round(a.conf * 100)}%</span>
                        </div>
                        <button
                          onClick={() => {
                            const targetBarn = currentBarns[i % currentBarns.length];
                            setInspectingBarn(targetBarn);
                          }}
                          className="text-[10px] text-brand-soft group-hover:text-white flex items-center gap-0.5 font-semibold transition-colors"
                        >
                          Kiểm tra chuồng <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Edge Telemetry Terminal Log Snippet */}
              <div className="mt-5 p-3.5 bg-black/60 border border-line text-[11px] font-mono text-white/60 space-y-1">
                <div className="flex items-center justify-between text-brand-soft text-[10px] uppercase font-bold border-b border-line/40 pb-1">
                  <span>FarmAI-Edge Node #01 Stream Logs</span>
                  <span className="animate-pulse">● IDLE/ACTIVE</span>
                </div>
                <div className="text-white/40 truncate">[10:14:48] FrameSync: 32 FPS · Bounding box 48 cows tracking verified.</div>
                <div className="text-ok/80 truncate">[10:14:50] DepthSensor: Bunk section #04 residual 38.6kg (Bunk Score: 3).</div>
                <div className="text-warn/80 truncate">[10:14:52] KinematicsCore: Detected Gait asymmetry cow TH-NĐ-90318.</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Digital Twin Farm GIS View */}
        {activeTab === "digital_twin" && (
          <div className="mt-6 glass p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-line pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand" />
                  Bản đồ số hóa không gian cụm trang trại TH True Milk Nghĩa Đàn
                </h3>
                <p className="text-xs text-white/50 mt-1">
                  Hệ thống định vị không gian 3D: phân bố các dãy chuồng, hành lang vận hành Robot đẩy cỏ, và trạm xử lý AI Edge.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="px-2.5 py-1 border border-brand/30 bg-brand/5 text-brand">QUY MÔ: 1,200 CHUỒNG</span>
                <span className="px-2.5 py-1 border border-ok/30 bg-ok/5 text-ok">DIỆN TÍCH: 37,000 HECTA</span>
              </div>
            </div>

            {/* Farm Architectural Schematic Layout */}
            <div className="relative aspect-[21/9] w-full bg-black/60 border border-line overflow-hidden p-6 flex flex-col justify-between">
              {/* Grid overlay lines */}
              <div
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #3f7ddd 1px, transparent 1px), linear-gradient(to bottom, #3f7ddd 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 bg-brand animate-ping" />
                  <span className="text-xs font-mono font-bold text-white">TRẠM ĐIỀU HÀNH TRUNG TÂM · FARMAI EDGE HUB</span>
                </div>
                <div className="text-xs font-mono text-white/50">TỌA ĐỘ VỆ TINH: 19.3412° N, 105.4192° E</div>
              </div>

              {/* Farm Zones Grid */}
              <div className="relative z-10 grid grid-cols-4 gap-4 my-4">
                <div className="p-4 border border-line bg-surface/70 hover:border-brand transition-colors cursor-pointer">
                  <div className="text-[11px] font-mono text-brand font-bold">PHÂN KHU A (300 CHUỒNG)</div>
                  <div className="text-sm font-semibold text-white mt-1">Bò Vắt Sữa Nhóm 1</div>
                  <div className="text-xs text-white/45 mt-2">18,450 Cá thể · 100% Cảm biến quang học</div>
                  <div className="mt-3 text-[10px] px-2 py-0.5 border border-ok/40 text-ok inline-block">Trạng thái: Hoàn hảo</div>
                </div>

                <div className="p-4 border border-line bg-surface/70 hover:border-brand transition-colors cursor-pointer">
                  <div className="text-[11px] font-mono text-brand font-bold">PHÂN KHU B (300 CHUỒNG)</div>
                  <div className="text-sm font-semibold text-white mt-1">Bò Vắt Sữa Nhóm 2</div>
                  <div className="text-xs text-white/45 mt-2">17,920 Cá thể · Hệ thống Robot đẩy cỏ</div>
                  <div className="mt-3 text-[10px] px-2 py-0.5 border border-warn/40 text-warn inline-block">Cần cào cỏ: 4 chuồng</div>
                </div>

                <div className="p-4 border border-line bg-surface/70 hover:border-brand transition-colors cursor-pointer">
                  <div className="text-[11px] font-mono text-brand font-bold">PHÂN KHU C (300 CHUỒNG)</div>
                  <div className="text-sm font-semibold text-white mt-1">Bò Hậu Bị & Cạn Sữa</div>
                  <div className="text-xs text-white/45 mt-2">17,680 Cá thể · Giám sát phát hiện động dục</div>
                  <div className="mt-3 text-[10px] px-2 py-0.5 border border-ok/40 text-ok inline-block">Đậu thai tiềm năng: 94.2%</div>
                </div>

                <div className="p-4 border border-line bg-surface/70 hover:border-brand transition-colors cursor-pointer">
                  <div className="text-[11px] font-mono text-brand font-bold">PHÂN KHU D (300 CHUỒNG)</div>
                  <div className="text-sm font-semibold text-white mt-1">Khu Y Tế & Cách Ly Thú Y</div>
                  <div className="text-xs text-white/45 mt-2">16,950 Cá thể · Chế độ chẩn đoán sâu 24/7</div>
                  <div className="mt-3 text-[10px] px-2 py-0.5 border border-crit/40 text-crit inline-block">3 ca viêm móng độ 1</div>
                </div>
              </div>

              {/* Bottom Corridor description */}
              <div className="relative z-10 flex items-center justify-between text-xs text-white/50 pt-2 border-t border-line/40">
                <span>Hành lang số hóa: Tự động kết nối cáp quang Cat6 bọc kim & sóng công nghiệp 4G LTE Failover.</span>
                <span className="text-brand-soft">Sẵn sàng điều phối tự động →</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Financial & Milk Yield ROI Analytics View */}
        {activeTab === "roi_analytics" && (
          <div className="mt-6 glass p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-line pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-brand" />
                  Hiệu quả kinh tế & Giá trị hoàn vốn đầu tư (ROI) cho TH True Milk
                </h3>
                <p className="text-xs text-white/50 mt-1">
                  Mô hình phân tích tài chính dựa trên dữ liệu thực tế tại 71,000+ cá thể bò sữa Nghĩa Đàn.
                </p>
              </div>
              <div className="px-3.5 py-1.5 border border-brand bg-brand/10 text-brand-soft text-xs font-mono font-bold">
                DỰ KIẾN THU HỒI VỐN: 6 – 9 THÁNG
              </div>
            </div>

            {/* ROI Metrics Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="border border-brand/30 bg-brand/5 p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono uppercase text-brand tracking-wider font-semibold">1. Bảo toàn sản lượng sữa</div>
                  <div className="text-2xl font-bold text-white mt-2">+18.2 Tỷ VNĐ / Năm</div>
                  <p className="text-xs text-white/60 mt-3 leading-relaxed">
                    Phát hiện sớm viêm móng & tật chân móng trước 24–48h, giúp điều trị tức thời, tránh tình trạng bò đau đớn sụt 20–30% sản lượng sữa mỗi ngày.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-brand/20 text-[11px] text-white/40">
                  Cứu vãn trung bình 1,400 lít sữa/ngày toàn trang trại.
                </div>
              </div>

              <div className="border border-ok/30 bg-ok/5 p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono uppercase text-ok tracking-wider font-semibold">2. Tiết kiệm vòng đeo cổ IoT</div>
                  <div className="text-2xl font-bold text-white mt-2">+15.4 Tỷ VNĐ / Năm</div>
                  <p className="text-xs text-white/60 mt-3 leading-relaxed">
                    AI nhận diện thẻ tai từ xa thay thế hoàn toàn vòng đeo cổ cảm biến cơ học đắt tiền (2–3 triệu/vòng x 70,000 con), cắt giảm chi phí thay pin và bảo trì định kỳ hàng năm.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-ok/20 text-[11px] text-white/40">
                  Tiết kiệm 140+ Tỷ chi phí đầu tư ban đầu và 15.4 Tỷ phí duy trì.
                </div>
              </div>

              <div className="border border-warn/30 bg-warn/5 p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono uppercase text-warn tracking-wider font-semibold">3. Tối ưu chu kỳ sinh sản</div>
                  <div className="text-2xl font-bold text-white mt-2">+11.8 Tỷ VNĐ / Năm</div>
                  <p className="text-xs text-white/60 mt-3 leading-relaxed">
                    Nhận diện tự động chu kỳ động dục đạt độ nhạy 94.2%, thụ tinh nhân tạo chính xác giờ vàng, rút ngắn khoảng cách giữa 2 lứa đẻ thêm 18 ngày.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-warn/20 text-[11px] text-white/40">
                  Tăng thêm trung bình 1.2 chu kỳ sữa trọn đời của cá thể bò.
                </div>
              </div>
            </div>

            {/* Total Annual Value Banner */}
            <div className="mt-8 p-6 bg-surface border border-line-strong flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <div className="text-xs text-white/50 uppercase tracking-widest font-mono">TỔNG LỢI ÍCH KINH TẾ TÍCH LŨY MỖI NĂM</div>
                <div className="text-3xl md:text-4xl font-extrabold text-white mt-1">
                  45.4 TỶ ĐỒNG <span className="text-base text-brand-soft font-normal">/ Năm</span>
                </div>
                <p className="text-xs text-white/50 mt-1">
                  Đã khấu trừ toàn bộ chi phí đầu tư thiết bị và vận hành hệ thống.
                </p>
              </div>
              <button
                onClick={() => handleTriggerAction("Đã xuất hồ sơ nghiên cứu tính toán ROI chi tiết cho TH True Milk")}
                className="px-6 py-3 bg-brand text-white text-xs font-semibold hover:bg-brand-soft transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                <span>Xuất Báo Cáo Nghiên Cứu Khả Thi (PDF)</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobility & Gait Distribution Row */}
        <div className="mt-6 glass p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-white">Phân loại sức khỏe vận động & Dáng đi toàn đàn (Sprecher Scale)</h3>
              <p className="text-[11px] text-white/40">Đánh giá tự động từ mô hình Khung xương 16 khớp trên 1,200 chuồng nuôi</p>
            </div>
            <span className="tabular text-[11px] text-white/40">71,240 cá thể đang giám sát</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border border-ok/30 bg-ok/5 text-ok flex flex-col justify-between">
              <div className="text-xs uppercase tracking-wider font-semibold">Cấp 1 · Dáng đi chuẩn</div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="tabular text-2xl font-bold text-white">67,110</span>
                <span className="text-[11px] text-white/50">cá thể (94.2%)</span>
              </div>
            </div>
            <div className="p-4 border border-warn/30 bg-warn/5 text-warn flex flex-col justify-between">
              <div className="text-xs uppercase tracking-wider font-semibold">Cấp 2 · Chớm đau móng</div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="tabular text-2xl font-bold text-white">2,990</span>
                <span className="text-[11px] text-white/50">cá thể (4.2%)</span>
              </div>
            </div>
            <div className="p-4 border border-warn/30 bg-warn/5 text-warn flex flex-col justify-between">
              <div className="text-xs uppercase tracking-wider font-semibold">Cấp 3 · Khập khiễng nhẹ</div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="tabular text-2xl font-bold text-white">855</span>
                <span className="text-[11px] text-white/50">cá thể (1.2%)</span>
              </div>
            </div>
            <div className="p-4 border border-crit/30 bg-crit/5 text-crit flex flex-col justify-between">
              <div className="text-xs uppercase tracking-wider font-semibold">Cấp 4-5 · Cách ly thú y</div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="tabular text-2xl font-bold text-white">285</span>
                <span className="text-[11px] text-white/50">cá thể (0.4%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inspecting Barn Detail Modal / Slide-over */}
      <AnimatePresence>
        {inspectingBarn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto glass border border-line-strong p-6 bg-ink thin-scroll shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-line pb-4 mb-6">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 text-sm font-mono font-bold border border-brand bg-brand/10 text-brand">
                    {inspectingBarn.id}
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Hồ Sơ Giám Sát Chi Tiết Chuồng Nuôi · {inspectingBarn.cluster} ({inspectingBarn.group})
                    </h3>
                    <div className="text-xs text-white/50 flex flex-wrap items-center gap-3 mt-1 font-mono">
                      <span>{inspectingBarn.cows} cá thể bò</span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-warn" />
                        {inspectingBarn.temp}°C
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Droplets className="w-3.5 h-3.5 text-brand" />
                        {inspectingBarn.humidity}% độ ẩm
                      </span>
                      <span>·</span>
                      <span className="text-ok">Tình trạng cảm biến: HOẠT ĐỘNG TỐT</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setInspectingBarn(null)}
                  className="p-2 border border-line text-white/50 hover:text-white hover:border-line-strong transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* View mode switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCameraMode("tracking")}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                      cameraMode === "tracking" ? "border-brand bg-brand text-white" : "border-line text-white/60 hover:text-white"
                    }`}
                  >
                    Bám Vết Cá Thể (Live 4K)
                  </button>
                  <button
                    onClick={() => setCameraMode("pose")}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                      cameraMode === "pose" ? "border-brand bg-brand text-white" : "border-line text-white/60 hover:text-white"
                    }`}
                  >
                    Khung Xương 16 Khớp (Tư Thế)
                  </button>
                  <button
                    onClick={() => setCameraMode("behavior")}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                      cameraMode === "behavior" ? "border-brand bg-brand text-white" : "border-line text-white/60 hover:text-white"
                    }`}
                  >
                    Hành Vi Nằm &amp; Ăn (Behavior)
                  </button>
                  <button
                    onClick={() => setCameraMode("eartag")}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                      cameraMode === "eartag" ? "border-brand bg-brand text-white" : "border-line text-white/60 hover:text-white"
                    }`}
                  >
                    Đọc Thẻ Tai Từ Xa (OCR)
                  </button>
                  <button
                    onClick={() => setCameraMode("allinone")}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                      cameraMode === "allinone" ? "border-brand bg-brand text-white" : "border-line text-white/60 hover:text-white"
                    }`}
                  >
                    Vận Hành Đa Nhiệm 4-in-1
                  </button>
                </div>
                <span className="flex items-center gap-1.5 text-[11px] font-mono text-ok border border-ok/30 bg-ok/5 px-2.5 py-1">
                  <span className="w-2 h-2 rounded-full bg-ok animate-pulse" />
                  RTSP 30 FPS · ĐỘ TRỄ 24MS
                </span>
              </div>

              {/* Video viewport with High-Tech HUD */}
              <div className="relative aspect-[16/9] w-full bg-black border border-line overflow-hidden mb-6">
                {cameraMode === "tracking" && (
                  <video src="/media/demo_tracking.mp4" autoPlay loop muted playsInline className="w-full h-full object-cover" />
                )}
                {cameraMode === "pose" && (
                  <video src="/media/demo_pose.mp4" autoPlay loop muted playsInline className="w-full h-full object-cover" />
                )}
                {cameraMode === "behavior" && (
                  <video src="/media/demo_behavior.mp4" autoPlay loop muted playsInline className="w-full h-full object-cover" />
                )}
                {cameraMode === "eartag" && (
                  <video src="/media/demo_eartag.mp4" autoPlay loop muted playsInline className="w-full h-full object-cover" />
                )}
                {cameraMode === "allinone" && (
                  <video src="/media/demo_4in1.mp4" autoPlay loop muted playsInline className="w-full h-full object-cover" />
                )}

                {/* HUD Top Left */}
                <div className="absolute top-4 left-4 p-3 bg-black/75 backdrop-blur-md border border-line text-[11px] font-mono space-y-1">
                  <div>VÙNG GIÁM SÁT: {inspectingBarn.id}-CAM-01</div>
                  <div>GÓC QUAN SÁT: 104° ULTRA-WIDE (h = 2.0m)</div>
                  <div className="text-brand-soft">ĐỘ TRỄ XỬ LÝ BIÊN: 24MS (32 FPS REAL-TIME)</div>
                </div>

                {/* HUD Bottom Right */}
                <div className="absolute bottom-4 right-4 p-3 bg-black/75 backdrop-blur-md border border-line text-xs font-mono text-right">
                  <div>CHỈ SỐ DÁNG ĐI: <span className="font-bold text-ok">Sprecher Cấp 1 / 5</span></div>
                  <div>THỜI GIAN NẰM NGHỈ: <span className="font-bold text-white">12.8 h / ngày</span></div>
                  <div className="text-[10px] text-ok mt-1">ĐỊNH DANH THẺ TAI: 100% XÁC THỰC</div>
                </div>
              </div>

              {/* Individual Cow Passport & Actions Grid */}
              <div className="grid md:grid-cols-2 gap-6 pt-2 border-t border-line">
                {/* Cow Digital Passport */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold uppercase text-white/60 tracking-wider">
                      Hồ Sơ Sức Khỏe Số Hóa Cá Thể (Digital Cow Passport)
                    </h4>
                    <span className="text-[10px] text-brand-soft font-mono">ID: {inspectingBarn.flaggedCowId}</span>
                  </div>

                  <div className="p-4 border border-line bg-surface space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">{inspectingBarn.flaggedCowId}</span>
                        <span className="text-[10px] px-2 py-0.5 border border-brand/30 bg-brand/5 text-brand">HF Thuần Chủng</span>
                      </div>
                      <span className="text-xs font-bold text-crit">Mức Độ Nguy Cơ: 91%</span>
                    </div>

                    <div className="text-xs text-white/80">
                      <span className="text-white/40">Triệu chứng AI phát hiện: </span>
                      {inspectingBarn.flaggedIssue}
                    </div>

                    {/* Biometrics row */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-line/60 text-center font-mono text-xs">
                      <div className="p-2 border border-line bg-black/30">
                        <div className="text-[10px] text-white/40">Thời gian ăn</div>
                        <div className="font-bold text-crit mt-0.5">3.2h (-42%)</div>
                      </div>
                      <div className="p-2 border border-line bg-black/30">
                        <div className="text-[10px] text-white/40">Thời gian nằm</div>
                        <div className="font-bold text-warn mt-0.5">14.8h (+3.1σ)</div>
                      </div>
                      <div className="p-2 border border-line bg-black/30">
                        <div className="text-[10px] text-white/40">Nhai lại</div>
                        <div className="font-bold text-white mt-0.5">390 phút/ngày</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Direct Action Triggers */}
                <div>
                  <h4 className="text-xs font-semibold uppercase text-white/60 tracking-wider mb-3">
                    Bảng Điều Phối Tác Vụ Tức Thời
                  </h4>
                  <div className="space-y-2.5">
                    <button
                      onClick={() => handleTriggerAction(`Đã phát lệnh lập phiếu gọt móng & sát trùng móng chân cho cá thể ${inspectingBarn.flaggedCowId}`)}
                      className="w-full py-2.5 px-4 text-xs font-semibold bg-brand text-white hover:bg-brand-soft transition-colors flex items-center justify-center gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Lập phiếu điều phối kiểm tra móng chân Cấp 2</span>
                    </button>

                    <button
                      onClick={() => handleTriggerAction(`Đã gửi cảnh báo SMS & Video bằng chứng tới Bác sĩ Thú y phụ trách chuồng ${inspectingBarn.id}`)}
                      className="w-full py-2.5 px-4 text-xs font-semibold border border-crit/40 bg-crit/10 hover:bg-crit/20 transition-colors flex items-center justify-center gap-2 text-white"
                    >
                      <ShieldCheck className="w-4 h-4 text-crit" />
                      <span>Gửi yêu cầu Bác sĩ Thú y khám khẩn cấp</span>
                    </button>

                    <button
                      onClick={() => handleTriggerAction(`Đã lập lệnh điều chuyển cách ly cá thể ${inspectingBarn.flaggedCowId} sang chuồng điều trị`)}
                      className="w-full py-2 px-4 text-xs border border-line text-white/70 hover:text-white transition-colors flex items-center justify-center gap-2"
                    >
                      <span>Lập lệnh điều chuyển sang khu cách ly y tế</span>
                    </button>

                    <button
                      onClick={() => handleTriggerAction(`Đã kết xuất báo cáo hồ sơ Telemetry 24h & video bằng chứng có chữ ký số cho chuồng ${inspectingBarn.id}`)}
                      className="w-full py-2 px-4 text-[11px] border border-line text-white/45 hover:text-white transition-colors flex items-center justify-center gap-2"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Xuất hồ sơ Telemetry 24 giờ (PDF & Chữ ký số)</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ── helper sub-components ──────────────────────────────────────── */

function Kpi({
  icon,
  label,
  value,
  unit,
  sub,
  live,
  tone,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  sub?: string;
  live?: boolean;
  tone?: "warn";
  highlight?: boolean;
}) {
  return (
    <div className={`relative p-5 glass group hover:bg-surface-2 transition-colors ${highlight ? "border-brand/40 bg-brand/5" : ""}`}>
      {live && <span className="absolute top-4 right-4 w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />}
      <div
        className={`inline-grid place-items-center w-8 h-8 border border-line-strong bg-surface mb-3 ${
          highlight ? "text-brand border-brand/40" : tone === "warn" ? "text-warn" : "text-brand"
        }`}
      >
        {icon}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`tabular text-2xl md:text-3xl font-bold tracking-tight ${highlight ? "text-brand-soft" : "text-white"}`}>
          {value}
        </span>
        <span className="text-xs text-white/40">{unit}</span>
      </div>
      <div className="mt-1 text-xs text-white/60 font-medium">{label}</div>
      {sub && <div className="mt-0.5 text-[10px] text-white/35 font-mono">{sub}</div>}
    </div>
  );
}

function BarnCard({
  barn,
  pulse,
  isSelected,
}: {
  barn: BarnItem;
  pulse: boolean;
  isSelected?: boolean;
}) {
  const dot = barn.status === "crit" ? "bg-crit" : barn.status === "warn" ? "bg-warn" : "bg-ok";
  const ring = isSelected
    ? "border-brand bg-brand/20 ring-1 ring-brand shadow-lg shadow-brand/20"
    : barn.status === "crit"
      ? "border-crit/50 bg-crit/5 hover:border-crit shadow-sm shadow-crit/10"
      : barn.status === "warn"
        ? "border-warn/40 bg-warn/5 hover:border-warn"
        : "border-line bg-surface/30 hover:border-white/30";

  return (
    <div className={`relative border ${ring} p-3 transition-all text-left flex flex-col justify-between h-full`}>
      <div>
        <div className="flex items-center justify-between">
          <span className="tabular text-xs font-bold text-white font-mono">{barn.id}</span>
          <span className={`w-2 h-2 rounded-full ${dot} ${pulse ? "animate-ping" : ""}`} />
        </div>
        <div className="mt-1 text-[10px] text-white/50 truncate">{barn.group}</div>
      </div>

      <div className="mt-3 pt-2 border-t border-line/40">
        <div className="flex items-baseline justify-between text-[10px]">
          <span className="tabular text-white/60">{barn.cows} con</span>
          {barn.alerts > 0 ? (
            <span className={`tabular font-bold font-mono ${barn.status === "crit" ? "text-crit" : "text-warn"}`}>
              {barn.alerts} CB
            </span>
          ) : (
            <span className="text-ok font-mono font-semibold">OK</span>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[9px] text-white/40 font-mono">
          <span>Dáng đi: {barn.status === "crit" ? "Cấp 3" : barn.status === "warn" ? "Cấp 2" : "Cấp 1"}</span>
          <span className={barn.status === "crit" ? "text-crit" : barn.status === "warn" ? "text-warn" : "text-ok"}>
            {barn.status === "crit" ? "Cảnh báo" : barn.status === "warn" ? "Theo dõi" : "Tốt"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Legend() {
  const items = [
    { c: "bg-ok", t: "Dáng đi chuẩn (Cấp 1)" },
    { c: "bg-warn", t: "Chớm đau móng (Cấp 2)" },
    { c: "bg-crit", t: "Khập khiễng / Khẩn cấp" },
  ];
  return (
    <div className="flex items-center gap-3">
      {items.map((i) => (
        <span key={i.t} className="flex items-center gap-1.5 text-[11px] text-white/50">
          <span className={`w-2 h-2 rounded-full ${i.c}`} />
          {i.t}
        </span>
      ))}
    </div>
  );
}
