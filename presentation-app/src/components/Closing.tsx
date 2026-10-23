import { Reveal, SectionHeading } from "./primitives";
import { ArrowUpRight } from "lucide-react";

const phases = [
  {
    tag: "Giai đoạn 1 (Sẵn sàng ngay)",
    title: "Triển khai Giám sát Thị giác Sức khỏe",
    items: [
      "Lắp đặt camera quang học IP67 chuyên dụng góc rộng",
      "Kích hoạt mô hình Phát hiện bò, Khung xương 16 khớp & Tracking",
      "Định danh thẻ tai tự động & Cảnh báo tật chân móng 24/7",
      "Bàn giao Dashboard điều hành số tập trung toàn cụm trang trại",
    ],
  },
  {
    tag: "Giai đoạn 2 (Nhân rộng)",
    title: "Mở rộng Toàn Hệ thống Trang trại",
    items: [
      "Nhân rộng quy mô trên toàn bộ 1,200 chuồng nuôi TH Nghĩa Đàn",
      "Tích hợp luồng cảnh báo SMS/Zalo tức thời cho Bác sĩ thú y trực ca",
      "Đồng bộ API với hệ thống phần mềm quản lý trang trại (ERP)",
      "Chuẩn hóa quy trình cách ly và nghiệm thu hồ sơ bệnh án số",
    ],
  },
  {
    tag: "Giai đoạn 3 (Lộ trình R&D mở rộng)",
    title: "Nghiên cứu Cảm biến Chuyên sâu",
    items: [
      "Thử nghiệm module trắc địa 3D đo thể tích thức ăn máng cỏ",
      "Nghiên cứu tích hợp cảm biến ảnh nhiệt hồng ngoại đo thân nhiệt & stress nhiệt",
      "Tối ưu hóa các thuật toán AI theo mùa vụ và khí hậu nhiệt đới",
    ],
  },
];

/** Rollout roadmap + closing statement. */
export default function Closing() {
  return (
    <section className="relative border-t border-line">
      <div className="mx-auto max-w-7xl px-6 py-28 md:py-36">
        <SectionHeading
          eyebrow="Lộ trình phát triển"
          title={<>Từ vận hành cốt lõi đến mở rộng R&D</>}
          lede="Triển khai theo giai đoạn, chứng minh giá trị và hiệu quả kinh tế trước khi mở rộng — kiểm soát rủi ro tuyệt đối cho trang trại."
        />

        <div className="mt-16 grid md:grid-cols-3 gap-px bg-line">
          {phases.map((p, i) => (
            <Reveal key={p.tag} delay={i * 0.1}>
              <div className="h-full glass p-7 relative">
                <div className="eyebrow">{p.tag}</div>
                <h3 className="mt-3 text-lg font-semibold text-white">{p.title}</h3>
                <ul className="mt-5 space-y-3">
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-2.5 text-[13px] text-white/55 leading-relaxed">
                      <span className="mt-1.5 w-1 h-1  bg-brand shrink-0" />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        {/* closing statement */}
        <Reveal delay={0.1}>
          <div className="mt-16 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-brand/10 to-transparent" />
            <div className="relative glass p-10 md:p-14 text-center">
              <h3 className="display text-2xl md:text-4xl text-white max-w-3xl mx-auto">
                AI hỗ trợ quyết định — con người giữ quyền điều trị.
              </h3>
              <p className="mt-5 text-white/55 max-w-2xl mx-auto leading-relaxed">
                Hệ thống phát hiện sớm dấu hiệu bất thường và tật chân móng, giúp đội ngũ thú y TH True Milk
                can thiệp đúng lúc, giảm tỷ lệ bò loại thải và bảo toàn tối đa sản lượng sữa trên toàn đàn.
              </p>
              <a
                href="#dashboard"
                className="mt-8 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-brand text-white hover:bg-brand-soft transition-colors"
              >
                Xem lại dashboard
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </Reveal>

        <footer className="mt-20 pt-8 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid place-items-center w-7 h-7 border border-line-strong bg-surface">
              <span className="w-2 h-2  bg-brand" />
            </span>
            <span className="text-xs text-white/50">TH True Milk · AI Cow Monitoring Initiative</span>
          </div>
          <span className="tabular text-[11px] text-white/30">Bản trình bày dự án · số liệu cập nhật 2026</span>
        </footer>
      </div>
    </section>
  );
}
