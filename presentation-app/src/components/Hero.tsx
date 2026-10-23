import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { heroStats } from "../data/deck";
import { useCountUp } from "../lib/useCountUp";
import { Reveal } from "./primitives";

function Stat({ value, label, sub }: { value: string; label: string; sub: string }) {
  const isRangeOrComplex = value.includes("-");
  const rawNum = parseFloat(value.replace(/[^0-9.]/g, ""));
  const suffix = value.includes("%") ? "%" : value.includes("+") ? "+" : value.includes("h") ? "h" : "";
  const { ref, value: v } = useCountUp<HTMLDivElement>(isNaN(rawNum) ? 0 : rawNum, 1200);

  const display = isRangeOrComplex || isNaN(rawNum)
    ? value
    : `${rawNum % 1 !== 0 ? v.toFixed(1) : Math.round(v).toLocaleString()}${suffix}`;

  return (
    <div className="relative p-5 glass">
      <div className="absolute left-0 top-5 bottom-5 w-px bg-brand/60" />
      <div className="tabular text-3xl md:text-4xl font-semibold text-white" ref={ref}>
        {display}
      </div>
      <div className="mt-2 text-xs font-medium text-white/70 tracking-wide">{label}</div>
      <div className="text-[11px] text-white/35 mt-0.5">{sub}</div>
    </div>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative min-h-screen flex flex-col justify-end overflow-hidden">
      {/* background video + dark grade */}
      <div className="absolute inset-0 z-0">
        <video autoPlay loop muted playsInline className="w-full h-full object-cover opacity-[0.28]">
          <source src="/media/media1.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/80 to-ink" />
        <div className="absolute -top-40 -left-40 w-[36rem] h-[36rem] bg-brand/10  blur-[160px]" />
        <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-brand/5  blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl w-full px-6 pt-32 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-line-strong bg-surface backdrop-blur-md mb-8">
            <span className="w-1.5 h-1.5  bg-brand" />
            <span className="text-[11px] eyebrow">Hệ thống AI Giám sát Trang trại Bò sữa Thông minh</span>
          </div>

          <h1 className="display text-white text-[2.6rem] leading-[1.05] sm:text-6xl md:text-7xl">
            Giám sát đàn bò
            <br />
            <span className="text-white/40">bằng AI thị giác máy tính</span>
          </h1>

          <p className="mt-7 text-lg md:text-xl text-white/60 max-w-2xl leading-relaxed">
            Cảnh báo sớm dấu hiệu bệnh, tật chân móng và tự động định danh thẻ tai theo thời gian thực,
            thiết kế mở rộng cho hàng nghìn chuồng bò trên toàn hệ thống TH True Milk.
          </p>

          <div className="mt-8 flex items-center gap-4">
            <a
              href="#pipeline"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-brand text-white hover:bg-brand-soft transition-colors"
            >
              Xem quy trình giải pháp
              <ArrowDown className="w-4 h-4" />
            </a>
            <a href="#dashboard" className="text-sm font-medium text-white/60 hover:text-white transition-colors">
              Trung tâm chỉ huy 24/7 →
            </a>
          </div>
        </motion.div>

        {/* headline stats */}
        <Reveal delay={0.3} className="mt-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line">
            {heroStats.map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

