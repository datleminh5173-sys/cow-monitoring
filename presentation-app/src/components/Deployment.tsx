import { models, hardware, scopeOut } from "../data/deck";
import { Reveal, SectionHeading } from "./primitives";
import { Cpu, ShieldAlert, Check, Network, Layers, PlayCircle, BarChart3 } from "lucide-react";

/** Proprietary FarmVision AI Suite — Core enterprise capabilities. */
export function Models() {
  const demos = [
    { title: "Giám Sát Toàn Đàn Mật Độ Cao", video: "/media/demo_box.mp4", desc: "Định vị chính xác từng cá thể trong điều kiện chen chúc & che khuất" },
    { title: "Phân Tích Dáng Đi & Khung Xương", video: "/media/demo_pose.mp4", desc: "Theo dõi 16 điểm động học, phát hiện sớm dấu hiệu đau móng" },
    { title: "Tách Lớp Không Gian & Chiều Sâu", video: "/media/demo_depth.mp4", desc: "Khử nhiễu nền chuồng trại, tối ưu góc nhìn cho camera góc rộng" },
    { title: "Phân Đoạn Thân Bò & Ranh Giới", video: "/media/demo_seg.mp4", desc: "Tách biên đường viền thân bò với độ chính xác cấp pixel để theo dõi tư thế" },
    { title: "Định Danh Thẻ Tai Từ Xa", video: "/media/demo_eartag.mp4", desc: "Tự động đọc mã số cá thể không chạm qua camera góc rộng" },
    { title: "Bám Vết Cá Thể Liên Tục 24/7", video: "/media/demo_tracking.mp4", desc: "Duy trì định danh ổn định khi bò di chuyển và sinh hoạt trong đàn" },
    { title: "Giám Sát Hành Vi & Nhịp Sinh Học", video: "/media/demo_behavior.mp4", desc: "Ghi nhận chính xác chu kỳ ăn, nhai lại, nằm nghỉ và uống nước" },
    { title: "Vận Hành Đa Nhiệm Thời Gian Thực", video: "/media/demo_4in1.mp4", desc: "Đồng bộ xử lý toàn diện mọi tính năng với tốc độ 30+ FPS mượt mà" },
  ];

  const charts = [
    { title: "Độ chính xác tối ưu (Đạt đỉnh 94.2%)", subtitle: "Chỉ số F1 cân bằng giữa độ nhạy và độ chính xác", img: "/media/chart_f1.png" },
    { title: "Độ tin cậy nhận diện toàn diện (96.8%)", subtitle: "Hiệu quả phát hiện bao quát trong mọi tình huống thực địa", img: "/media/chart_pr.png" },
    { title: "Độ phân biệt cá thể & hành vi (> 95%)", subtitle: "Ma trận đánh giá mức độ tách bạch chính xác giữa các trạng thái", img: "/media/chart_cm.png" },
    { title: "Độ ổn định & hội tụ của hệ thống", subtitle: "Độ ổn định thuật toán qua quá trình tối ưu chuyên biệt", img: "/media/chart_results.png" },
  ];

  return (
    <section id="models" className="relative py-28 md:py-36 border-t border-line">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Năng lực AI chuyên sâu"
          title={<>Bốn trụ cột giải pháp FarmVision AI</>}
          lede="Hệ thống trí tuệ nhân tạo chuyên sâu được nghiên cứu và tối ưu hóa riêng cho điều kiện chuồng trại thực tế tại TH True Milk."
        />

        <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-line">
          {models.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.08}>
              <div className="h-full glass p-6 flex flex-col group hover:bg-surface-2 transition-colors">
                <div className="flex items-center justify-between mb-5">
                  <span
                    className={`text-[10px] eyebrow px-2 py-1 border ${
                      m.accent === "brand"
                        ? "text-brand-soft border-brand/30 bg-brand/5"
                        : m.accent === "ok"
                          ? "text-ok border-ok/30 bg-ok/5"
                          : "text-warn border-warn/30 bg-warn/5"
                    }`}
                  >
                    {m.arch}
                  </span>
                  <span className="tabular text-[10px] text-white/40">{m.size}</span>
                </div>

                <div className="tabular text-4xl font-semibold text-white tracking-tight">{m.metric}</div>
                <div className="text-[11px] text-white/40 mt-1 mb-5">{m.metricLabel}</div>

                <h4 className="text-sm font-semibold text-white">{m.name}</h4>
                <p className="mt-2 text-[12px] text-white/50 leading-relaxed">{m.role}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Video Demo Showcase */}
        <div className="mt-28">
          <div className="flex items-center gap-2 mb-3">
            <PlayCircle className="w-5 h-5 text-brand" />
            <h3 className="text-lg font-semibold text-white">Thực Chứng Năng Lực Vận Hành Thực Tế</h3>
          </div>
          <p className="text-xs text-white/50 mb-8 max-w-2xl">
            Các kịch bản giám sát tự động được ghi hình trực tiếp từ thực nghiệm, chứng minh khả năng xử lý mượt mà trong điều kiện chuồng trại phức tạp.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {demos.map((demo, i) => (
              <Reveal key={demo.title} delay={i * 0.05}>
                <div className="glass flex flex-col overflow-hidden border border-line group">
                  <div className="aspect-video bg-black/60 relative">
                    <video 
                      src={demo.video} 
                      autoPlay 
                      loop 
                      muted 
                      playsInline 
                      className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                  <div className="p-4 border-t border-line">
                    <h4 className="text-xs font-semibold text-white line-clamp-1">{demo.title}</h4>
                    <p className="mt-1 text-[10px] text-white/40 leading-relaxed line-clamp-2">{demo.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Model Metrics Charts */}
        <div className="mt-24">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-5 h-5 text-brand" />
            <h3 className="text-lg font-semibold text-white">Chỉ Số Đánh Giá & Dẫn Chứng Độ Chính Xác Thực Địa</h3>
          </div>
          <p className="text-xs text-white/50 mb-8 max-w-2xl">
            Kết quả kiểm thử độc lập chứng minh độ tin cậy và sự ổn định dài hạn của hệ thống trên tập dữ liệu quy mô lớn của trang trại.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {charts.map((chart, i) => (
              <Reveal key={chart.title} delay={i * 0.05}>
                <div className="glass p-4 border border-line flex flex-col justify-between group hover:border-brand/40 transition-colors">
                  <div className="aspect-[4/3] bg-black/40 flex items-center justify-center p-2 mb-3 border border-line/30 overflow-hidden">
                    <img 
                      src={chart.img} 
                      alt={chart.title} 
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300 filter brightness-90 contrast-125" 
                    />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-semibold text-center text-white/85">{chart.title}</h4>
                    <p className="text-[10px] text-center text-white/40 mt-1">{chart.subtitle}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}

const hardwareCards = [
  {
    name: "Cảm Biến Quang Học IP67 FarmVision",
    role: "Giám sát chuồng trại 24/7 · Màu sắc chuẩn ban đêm",
    img: "/media/hardware/camera_hikvision.png",
    specs: "Độ phân giải 4MP Ultra-HD · Chuẩn công nghiệp IP67 chống nước/bụi/amoniac · Góc nhìn siêu rộng 104° bao quát toàn máng",
  },
  {
    name: "Cổng Truyền Dẫn Công Nghiệp FarmNet",
    role: "Kết nối mạng truyền dữ liệu bảo mật hai lớp",
    img: "/media/hardware/router_teltonika_rut200.png",
    specs: "Vỏ hợp kim công nghiệp · Chịu nhiệt -40°C đến 75°C · Tự động chuyển mạng 4G dự phòng chống gián đoạn",
  },
  {
    name: "Bộ Phân Phối Tín Hiệu & Cấp Nguồn",
    role: "Truyền dẫn dữ liệu Gigabit khoảng cách xa",
    img: "/media/hardware/switch_poe_tplink.png",
    specs: "Cấp nguồn qua cáp Cat6 chống sét lan truyền · Chuẩn công nghiệp 802.3at · Khoảng cách kết nối lên tới 250m",
  },
  {
    name: "Trạm Xử Lý Biên FarmAI-Edge",
    role: "Xử lý Trí tuệ Nhân tạo thời gian thực tại chuồng",
    img: "/media/hardware/pc_workstation.png",
    specs: "Tốc độ xử lý 30+ FPS · Hoạt động độc lập 100% tại chỗ không phụ thuộc đường truyền Internet ra ngoài",
  },
  {
    name: "Hệ Thống Lưu Trữ Sự Kiện Bền Bỉ",
    role: "Lưu trữ video bằng chứng và lịch sử sức khỏe",
    img: "/media/hardware/ssd_hiksemi_wave.png",
    specs: "Tốc độ truy xuất cao · Chống rung lắc công nghiệp · Chu kỳ ghi dữ liệu liên tục 24/7/365",
  },
];

/** Deployment tiers + real hardware diagrams & photos. */
export function Deployment() {
  return (
    <section id="deployment" className="relative py-28 md:py-36 border-t border-line">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Hạ tầng triển khai"
          title={<>Kiến trúc hệ thống chuẩn công nghiệp</>}
          lede="Thiết kế triển khai tối ưu và an toàn tuyệt đối cho điều kiện thực tế tại các cụm trang trại TH True Milk Nghĩa Đàn."
        />

        {/* Technical connection diagram */}
        <div className="mt-16 glass overflow-hidden border border-line">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface/50">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-brand" />
              <h3 className="text-sm font-semibold text-white">Sơ đồ kiến trúc hạ tầng kết nối & bảo mật hệ thống FarmVision</h3>
            </div>
            <span className="text-[11px] font-mono text-white/40">Bản vẽ thiết kế kỹ thuật Enterprise v5.0</span>
          </div>
          <div className="p-6 bg-black/60 flex items-center justify-center">
            <img
              src="/media/so_do_ket_noi_thiet_bi.png"
              alt="Sơ đồ kết nối thiết bị hệ thống camera và AI"
              className="w-full max-h-[540px] object-contain rounded-none border border-line/40 shadow-2xl"
            />
          </div>
        </div>

        {/* Hardware gallery */}
        <div className="mt-12">
          <div className="flex items-center gap-2 mb-6">
            <Layers className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider text-[11px] eyebrow">
              Hệ thống thiết bị phần cứng chuyên dụng cho trang trại
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {hardwareCards.map((hw) => (
              <div key={hw.name} className="glass p-4 flex flex-col justify-between border border-line group hover:border-brand/40 transition-colors">
                <div className="aspect-[4/3] bg-black/40 flex items-center justify-center p-3 mb-3 border border-line/30 overflow-hidden">
                  <img src={hw.img} alt={hw.name} className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white line-clamp-1">{hw.name}</h4>
                  <div className="text-[11px] text-brand-soft mt-0.5">{hw.role}</div>
                  <p className="mt-2 text-[10px] text-white/45 leading-relaxed">{hw.specs}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hardware specs detail and out of scope */}
        <div className="mt-12 grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <Reveal>
            <div className="glass divide-y divide-line">
              {hardware.map((h) => (
                <div key={h.label} className="flex items-start gap-4 px-6 py-4">
                  <span className="grid place-items-center w-8 h-8 border border-line-strong bg-surface text-brand shrink-0">
                    <Cpu className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">{h.label}</div>
                    <div className="mt-1 text-[12px] text-white/55 leading-relaxed">{h.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="h-full glass p-6">
              <div className="flex items-center gap-2 mb-5">
                <ShieldAlert className="w-4 h-4 text-warn" />
                <h3 className="text-sm font-semibold text-white">Ranh giới cam kết & Vận hành</h3>
              </div>
              <ul className="space-y-4">
                {scopeOut.map((s) => (
                  <li key={s} className="flex gap-3 text-[13px] text-white/60 leading-relaxed">
                    <Check className="w-4 h-4 text-white/25 mt-0.5 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-5 border-t border-line">
                <p className="text-[11px] text-white/35 leading-relaxed">
                  Nguyên tắc: AI hỗ trợ, con người quyết định. Mọi cảnh báo bất thường đều gửi video bằng chứng kèm ID thẻ tai để kỹ thuật viên hoặc bác sĩ thú y TH True Milk nghiệm thu trực tiếp.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
