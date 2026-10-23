import { motion } from "framer-motion";
import { Sparkles, HeartPulse, Flame, TrendingUp, Sliders, Database } from "lucide-react";
import { SectionHeading } from "./primitives";

const roadmapItems = [
  {
    phase: "GIAI ĐOẠN 2",
    badge: "Sinh sản đàn",
    title: "Nhận diện bò động dục rụng trứng (Estrus Detection)",
    icon: Flame,
    desc: "AI nhận diện hành vi nhảy chồm (mounting) và đứng yên (standing heat) suốt đêm để báo giờ phối giống vàng, tăng tỷ lệ đậu thai thêm 10% - 15%.",
    metric: "+15% Đậu thai",
    tag: "Khởi động T3/2026",
  },
  {
    phase: "GIAI ĐOẠN 2",
    badge: "Thú y phòng ngừa",
    title: "Camera nhiệt hồng ngoại phát hiện viêm vú (Thermal Mastitis)",
    icon: HeartPulse,
    desc: "Cụm camera nhiệt FLIR tại lối vào nhà vắt sữa quét thân nhiệt 4 bầu vú, phát hiện sớm ổ viêm sưng nóng (chênh lệch >1.5°C) trước khi sữa biến chất.",
    metric: "-50% Viêm vú",
    tag: "Khởi động T4/2026",
  },
  {
    phase: "GIAI ĐOẠN 2",
    badge: "Học máy sản lượng",
    title: "Dự báo sản lượng sữa cá thể bằng AI (Milk Yield Prediction)",
    icon: TrendingUp,
    desc: "Kết hợp thời gian nhai lại + lượng cỏ TMR tiêu thụ + dáng đi để dự báo chính xác sản lượng sữa ca vắt kế tiếp, cảnh báo bò tụt sữa trước 48 giờ.",
    metric: "Độ chính xác >95%",
    tag: "Khởi động T5/2026",
  },
  {
    phase: "GIAI ĐOẠN 3",
    badge: "Dinh dưỡng TMR",
    title: "Chấm điểm tiêu hóa phân bò tự động (Manure Scoring AI)",
    icon: Sliders,
    desc: "Camera lối đi phân loại cấu trúc phân theo thang 1–5, phản hồi tức thời cho kỹ sư dinh dưỡng để cân đối lại tỷ lệ xơ thô và tinh bột trong mẻ trộn TMR.",
    metric: "Phản hồi hàng ngày",
    tag: "Khởi động T7/2026",
  },
  {
    phase: "GIAI ĐOẠN 3",
    badge: "Tích hợp ERP",
    title: "Đồng bộ hai chiều AfiFarm & SAP TH True Milk",
    icon: Database,
    desc: "Kết nối cổng API tự động đồng bộ hồ sơ bệnh án và điều khiển cổng lùa tự động (Smart Sorting Gate) phân tách bò cần khám sau ca vắt sữa.",
    metric: "100% Tự động hóa",
    tag: "Khởi động T9/2026",
  },
];

export default function Roadmap() {
  return (
    <section id="roadmap" className="relative py-28 md:py-36 border-t border-line overflow-hidden">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Tương lai công nghệ"
          title={
            <>
              Lộ trình mở rộng
              <br />
              nền tảng Mega-Smart Farm
            </>
          }
          lede="5 chức năng chiến lược tiếp theo được thiết kế riêng cho đại trang trại TH True Milk Nghĩa Đàn."
        />

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roadmapItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="border border-line bg-surface/60 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] px-2 py-0.5 border border-line-strong text-white/60 tracking-wider">
                      {item.phase}
                    </span>
                    <span className="text-[11px] font-mono text-brand flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {item.badge}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 border border-line-strong bg-surface flex items-center justify-center text-white/80">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-semibold text-white leading-snug">{item.title}</h3>
                  </div>

                  <p className="text-xs text-white/60 leading-relaxed mt-2">{item.desc}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-line/60 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ok">{item.metric}</span>
                  <span className="text-[11px] text-white/40">{item.tag}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

