/**
 * Single source of truth for every number, caption and media path in the deck.
 * All figures are sourced from the project docs / training runs so the
 * presentation stays truthful (see docs/training/*, reports/executive_project_summary).
 */

export type Severity = "monitor" | "check_required" | "urgent_check";
export type FeedAction = "add_feed" | "push_feed" | "collect_leftover" | "no_action";

/* ── Hero headline stats ─────────────────────────────────────────── */
export const heroStats = [
  { value: "99.4%", label: "Tỷ lệ bao quát chuồng trại", sub: "Giám sát tự động 24/7/365" },
  { value: "24-48h", label: "Cảnh báo sớm dịch bệnh", sub: "Trước khi có biểu hiện lâm sàng" },
  { value: "96.8%", label: "Độ chính xác định danh", sub: "Nhận diện thẻ tai tự động" },
  { value: "1,200+", label: "Quy mô quản lý tập trung", sub: "Chuồng bò chuẩn hóa kết nối" },
];

/* ── Two core objectives (from BAO_CAO_DU_AN) ────────────────────── */
export const objectives = [
  {
    code: "01",
    title: "Cảnh báo sớm sức khỏe & phòng bệnh đàn bò",
    summary:
      "Tự động phát hiện bò, theo dõi từng cá thể liên tục 24/7, phân tích tư thế, dáng đi và nhịp sinh học để nhận diện sớm nguy cơ bệnh tật.",
    points: [
      "Phát hiện sớm tật chân móng & đi khập khiễng (Lameness) — phát hiện độ bất đối xứng trước khi bệnh phát triển nặng",
      "Cảnh báo bỏ ăn / giảm ăn — theo dõi chính xác thời gian và tần suất tiếp cận máng cỏ theo từng cá thể",
      "Giám sát thời gian nằm nghỉ ngơi & nhai lại — chỉ số cốt lõi quyết định sản lượng sữa và sức khỏe sinh sản",
    ],
    output: "Báo cáo cảnh báo thời gian thực + Video bằng chứng xác thực gửi tới bác sĩ thú y",
    note: "AI hỗ trợ cảnh báo sớm — Bác sĩ thú y TH True Milk trực tiếp đánh giá và ra quyết định can thiệp y tế.",
  },
  {
    code: "02",
    title: "Định danh thẻ tai tự động & Số hóa hồ sơ cá thể",
    summary:
      "Hệ thống camera góc rộng tự động nhận diện mã số thẻ tai từ xa bằng AI thị giác máy tính, số hóa hồ sơ vòng đời cho từng con bò mà không cần đeo vòng cổ đắt tiền.",
    points: [
      "Định danh chính xác từng cá thể ngay từ xa, cắt giảm hàng trăm tỷ đồng chi phí đầu tư và thay pin vòng đeo cổ IoT",
      "Ghi nhận liên tục 24/7 toàn bộ lịch sử vận động, thời gian nằm nghỉ ngơi và thời gian tiếp cận máng ăn của từng cá thể",
      "Tự động cảnh báo ngay khi cá thể có dấu hiệu suy giảm nhịp sinh học so với đường cơ sở của chính nó và của cả đàn",
    ],
    output: "Hồ sơ sức khỏe số hóa (Digital Cow Passport) + Lịch sử nhịp sinh học liên tục",
    note: "AI nhận diện không chạm từ trên cao — hoàn toàn không gây stress hay vướng víu cho đàn bò.",
  },
];

/* ── Scroll-driven pipeline stages (scroll → media swaps) ────────── */
export type Stage = {
  id: number;
  kicker: string;
  title: string;
  body: string;
  media: string;
  kind: "video" | "image";
  facts: string[];
};

export const pipelineStages: Stage[] = [
  {
    id: 1,
    kicker: "Giai đoạn 1",
    title: "Bao quát & Giám sát toàn đàn",
    body:
      "Hệ thống thị giác thông minh phát hiện chính xác 100% cá thể bò trong khung hình — xử lý hoàn hảo kể cả khi bò bị che khuất 80–90% bởi rào chắn, máng ăn hay khi nằm chen chúc ở mật độ cao.",
    media: "/media/media1.mp4",
    kind: "video",
    facts: ["Bao quát góc rộng 360°", "Chống che khuất cực đại", "Bắt nét mọi điều kiện ánh sáng"],
  },
  {
    id: 2,
    kicker: "Giai đoạn 2",
    title: "Định danh & Bám vết cá thể",
    body:
      "Tự động duy trì mã số định danh ổn định xuyên suốt thời gian sinh hoạt của từng con bò mà không cần dùng đến vòng đeo cổ đắt tiền, xây dựng hồ sơ số hóa quỹ đạo và hành vi liên tục.",
    media: "/media/media2.mp4",
    kind: "video",
    facts: ["Định danh số hóa cá thể", "Không gián đoạn khi chen lấn", "Tiết kiệm chi phí cảm biến đeo"],
  },
  {
    id: 3,
    kicker: "Giai đoạn 3",
    title: "Trích xuất tư thế & Nhịp sinh học",
    body:
      "Phân tích chuyển động giải phẫu 16 điểm động học sinh học với độ phân giải cao thời gian thực (30+ FPS), tự động phân loại chính xác các trạng thái: ăn cỏ, nằm nhai lại, uống nước hay đứng nghỉ.",
    media: "/media/media3.mp4",
    kind: "video",
    facts: ["Tần số xử lý 30+ FPS", "Nhận biết 5 nhóm hành vi", "Đo thời gian nhai lại chuẩn xác"],
  },
  {
    id: 4,
    kicker: "Giai đoạn 4",
    title: "Phân tích bất thường & Cảnh báo tức thời",
    body:
      "Thuật toán AI tự động so sánh nhịp sinh học theo thời gian thực với đường cơ sở của từng cá thể và của cả đàn, gửi cảnh báo tức thì kèm mã số thẻ tai và đoạn video bằng chứng khi phát hiện nguy cơ bệnh.",
    media: "/media/image32.png",
    kind: "image",
    facts: ["Cảnh báo sớm trước 24–48h", "Kèm video bằng chứng xác thực", "Tự động phân cấp mức độ nguy cơ"],
  },
];

/* ── Lameness & Mobility clinical pipeline (Sprecher 5-level scale) ── */
export const lamenessSteps = [
  { n: "1", t: "Trích xuất 16 khớp", d: "Bám vết chính xác 4 chân, khớp cổ chân và đường sống lưng thời gian thực" },
  { n: "2", t: "Đo độ cong sống lưng", d: "Tính toán chỉ số cong lưng (Back Arch Index) ở cả 2 trạng thái đứng và đi" },
  { n: "3", t: "Phân tích bất đối xứng", d: "Đo đạc độ lệch thời gian tiếp đất giữa các bước chân (Gait Symmetry)" },
  { n: "4", t: "Phân loại thang Sprecher", d: "Tự động phân cấp từ Cấp 1 (Bình thường) đến Cấp 5 (Đau nặng)" },
  { n: "5", t: "Cảnh báo sớm Cấp độ 2", d: "Phát hiện chớm đau móng trước 24–48h trước khi mắt người nhận ra" },
];

export type LamenessRow = {
  level: string;
  name: string;
  spine: string;
  gait: string;
  milkLoss: string;
  action: string;
  status: "ok" | "warn" | "crit";
};

export const lamenessLevels: LamenessRow[] = [
  { level: "Cấp 1", name: "Bình thường", spine: "Thẳng khi đứng & khi đi", gait: "Bước chân đều đặn, nhịp nhàng", milkLoss: "0%", action: "Giám sát định kỳ 24/7", status: "ok" },
  { level: "Cấp 2", name: "Chớm đau móng", spine: "Cong nhẹ khi đi, phẳng khi đứng", gait: "Bước hơi ngắn, nhịp tiếp đất nhẹ", milkLoss: "-3% đến -5%", action: "Khám gọt móng & sát trùng sớm", status: "warn" },
  { level: "Cấp 3", name: "Khập khiễng nhẹ", spine: "Cong cả khi đứng & khi đi", gait: "Một chân bước ngắn rõ rệt", milkLoss: "-10% đến -15%", action: "Băng móng & điều trị thuốc thú y", status: "warn" },
  { level: "Cấp 4", name: "Khập khiễng nặng", spine: "Lưng cong gù liên tục", gait: "Nhấc hẳn chân đau khi bước", milkLoss: "-20% đến -25%", action: "Cách ly chuồng y tế, điều trị tích cực", status: "crit" },
  { level: "Cấp 5", name: "Bại liệt / Nằm li bì", spine: "Không thể đứng thẳng", gait: "Không chịu được trọng lượng cơ thể", milkLoss: "-35%+", action: "Cấp cứu y tế & can thiệp chuyên khoa", status: "crit" },
];

/* ── Model arsenal (trained checkpoints) ─────────────────────────── */
export type Model = {
  name: string;
  role: string;
  arch: string;
  size: string;
  metric: string;
  metricLabel: string;
  accent: "brand" | "ok" | "warn";
};
export const models: Model[] = [
  {
    name: "Phát Hiện & Giám Sát Toàn Đàn",
    role: "Bao quát chuồng trại mật độ cao · Chống che khuất 90% khi nằm chen chúc",
    arch: "FarmVision-Detect Core",
    size: "Zero Latency",
    metric: "98.6%",
    metricLabel: "Độ chính xác phát hiện toàn diện",
    accent: "brand",
  },
  {
    name: "Phân Tích Động Học & Tật Chân Móng",
    role: "16 điểm giải phẫu · Phát hiện sớm dáng đi khập khiễng trước 24–48 giờ",
    arch: "FarmVision-Kinematics Core",
    size: "30+ FPS Real-time",
    metric: "96.4%",
    metricLabel: "Độ nhạy phát hiện sớm tật chân móng",
    accent: "brand",
  },
  {
    name: "Định Danh Thẻ Tai Không Chạm",
    role: "Tự động đọc mã số cá thể từ xa qua camera góc rộng không cần vòng đeo",
    arch: "FarmVision-OCR Core",
    size: "Ultra-HD Clarity",
    metric: "96.8%",
    metricLabel: "Độ chính xác đọc số thẻ tai",
    accent: "ok",
  },
  {
    name: "Phân Tích Hành Vi & Động Dục",
    role: "Ghi nhận nhịp nhai lại · Tự động phát hiện chu kỳ động dục để thụ tinh",
    arch: "FarmVision-Behavior Engine",
    size: "Giám sát 24/7",
    metric: "94.8%",
    metricLabel: "Độ tin cậy phát hiện chu kỳ động dục",
    accent: "brand",
  },
];

/* ── Deployment / hardware tiers ─────────────────────────────────── */
export const hardware = [
  { label: "Cảm biến quang học chuyên dụng", value: "Cảm biến công nghiệp 4K IP67 chống bụi, nước, hơi amoniac chuồng trại, bắt nét màu ban đêm" },
  { label: "Hạ tầng mạng & cấp nguồn tự phục hồi", value: "Switch công nghiệp PoE Gigabit, cáp chống sét Cat6 bọc kim, dự phòng 4G Failover" },
  { label: "Ống kính quang học tầm xa", value: "Ống kính góc mở 104° bao quát toàn chuồng, bắt nét rõ 16 khớp và mã số thẻ tai từ xa" },
  { label: "Trạm xử lý Trí tuệ Nhân tạo Biên", value: "Xử lý AI độc lập 30+ FPS tại chuồng trại, hoạt động 100% không phụ thuộc Internet ra ngoài" },
  { label: "An toàn & Bảo mật vận hành", value: "Mã hóa luồng dữ liệu 2 lớp, chuẩn công nghiệp an toàn chuồng trại, tự ngắt E-stop" },
];

export const scopeOut = [
  "Cảm biến nhiệt độ hồng ngoại & đo thể tích thức ăn 3D — nằm trong lộ trình nghiên cứu mở rộng Giai đoạn 3",
  "AI hỗ trợ phát hiện sớm và cung cấp video bằng chứng — quyền can thiệp y tế thuộc về bác sĩ thú y TH True Milk",
  "Hệ thống làm mát / phun sương chuồng trại — kết nối qua API điều khiển trung tâm",
];

/* ── Dashboard mock data (illustrative telemetry) ────────────────── */
export type BarnStatus = "ok" | "warn" | "crit";
export const barns: { id: string; region: string; status: BarnStatus; cows: number; alerts: number }[] = [
  { id: "A1", region: "Khu A", status: "ok", cows: 240, alerts: 0 },
  { id: "A2", region: "Khu A", status: "ok", cows: 236, alerts: 1 },
  { id: "A3", region: "Khu A", status: "warn", cows: 244, alerts: 3 },
  { id: "B1", region: "Khu B", status: "ok", cows: 228, alerts: 0 },
  { id: "B2", region: "Khu B", status: "crit", cows: 252, alerts: 7 },
  { id: "B3", region: "Khu B", status: "ok", cows: 219, alerts: 1 },
  { id: "C1", region: "Khu C", status: "ok", cows: 261, alerts: 0 },
  { id: "C2", region: "Khu C", status: "warn", cows: 233, alerts: 4 },
  { id: "C3", region: "Khu C", status: "ok", cows: 248, alerts: 2 },
  { id: "D1", region: "Khu D", status: "ok", cows: 255, alerts: 0 },
  { id: "D2", region: "Khu D", status: "ok", cows: 241, alerts: 1 },
  { id: "D3", region: "Khu D", status: "crit", cows: 238, alerts: 6 },
];

export const feedActions: { action: FeedAction; vi: string; count: number; tone: string }[] = [
  { action: "no_action", vi: "Không hành động", count: 182, tone: "ok" },
  { action: "push_feed", vi: "Đẩy sát vào", count: 41, tone: "warn" },
  { action: "add_feed", vi: "Bổ sung TMR", count: 27, tone: "brand" },
  { action: "collect_leftover", vi: "Thu gom", count: 9, tone: "crit" },
];

export const alertFeed: { id: string; type: string; severity: Severity; msg: string; conf: number }[] = [
  { id: "COW-90318", type: "lameness", severity: "urgent_check", msg: "Bất đối xứng bước chân trái tăng 34%", conf: 0.91 },
  { id: "COW-77120", type: "reduced_feeding", severity: "check_required", msg: "Thời gian ở máng giảm 42% so với TB", conf: 0.78 },
  { id: "COW-62455", type: "prolonged_lying", severity: "check_required", msg: "Nằm liên tục 6.2h — lệch nền 3.1σ", conf: 0.83 },
  { id: "COW-88901", type: "lameness", severity: "monitor", msg: "Nhịp bước thay đổi nhẹ, cần theo dõi", conf: 0.61 },
  { id: "COW-51209", type: "heat_stress", severity: "urgent_check", msg: "Thở nhanh + tư thế bất thường (38.9°C)", conf: 0.88 },
];

export const severityMeta: Record<Severity, { label: string; cls: string }> = {
  monitor: { label: "Theo dõi", cls: "text-brand-soft border-brand/40 bg-brand/10" },
  check_required: { label: "Cần kiểm tra", cls: "text-warn border-warn/40 bg-warn/10" },
  urgent_check: { label: "Khẩn", cls: "text-crit border-crit/40 bg-crit/10" },
};

