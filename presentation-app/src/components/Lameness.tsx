import { lamenessSteps, lamenessLevels } from "../data/deck";
import { Reveal, SectionHeading } from "./primitives";
import { Activity, ShieldAlert, Award, Stethoscope, ChevronRight } from "lucide-react";

/** Core Clinical Capability: 16-Joint Pose & Sprecher Gait Analysis. */
export default function Lameness() {
  return (
    <section id="lameness" className="relative py-28 md:py-36 border-t border-line">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Phân tích vận động học lâm sàng"
          title={
            <>
              Phát hiện sớm đi khập khiễng
              <br />
              &amp; bệnh lý chân móng
            </>
          }
          lede="Ứng dụng thuật toán khung xương 16 khớp theo thời gian thực kết hợp thang đo lâm sàng quốc tế Sprecher (1–5) để phát hiện chớm đau móng trước 24–48 giờ khi mắt thường chưa nhận biết được."
        />

        {/* 5-step clinical analysis pipeline */}
        <div className="mt-16">
          <Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-line">
              {lamenessSteps.map((s, i) => (
                <div key={s.n} className="relative p-6 glass group hover:bg-surface-2 transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <span className="tabular text-2xl font-bold text-white/10 group-hover:text-brand/40 transition-colors">
                      {s.n}
                    </span>
                    <StepIcon i={i} />
                  </div>
                  <h4 className="text-sm font-semibold text-white">{s.t}</h4>
                  <p className="mt-2 text-[12px] text-white/50 leading-relaxed">{s.d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Sprecher Scale clinical evaluation table & Economic impact */}
        <div className="mt-14 grid lg:grid-cols-[1.65fr_1fr] gap-6">
          <Reveal>
            <div className="glass overflow-hidden border border-line">
              <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface/50">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-brand" />
                  <h3 className="text-sm font-semibold text-white">Thang phân loại khập khiễng Sprecher lâm sàng</h3>
                </div>
                <span className="tabular text-[11px] font-mono text-white/40">Thang đo quốc tế Sprecher 1–5</span>
              </div>
              <div className="overflow-x-auto thin-scroll">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] eyebrow border-b border-line">
                      <th className="px-5 py-3 font-normal">Cấp độ</th>
                      <th className="px-4 py-3 font-normal">Tư thế sống lưng</th>
                      <th className="px-4 py-3 font-normal">Đặc điểm dáng đi</th>
                      <th className="px-3 py-3 font-normal text-right">Suy giảm sữa</th>
                      <th className="px-5 py-3 font-normal text-right">Hành động thú y</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lamenessLevels.map((r) => {
                      const isAlert = r.status === "crit" ? "text-crit" : r.status === "warn" ? "text-warn" : "text-white/60";
                      return (
                        <tr key={r.level} className="border-b border-line/60 hover:bg-surface-2/50 transition-colors">
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span className="font-mono font-bold text-white">{r.level}</span>
                            <span className="block text-[11px] text-white/50">{r.name}</span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-white/75">{r.spine}</td>
                          <td className="px-4 py-3.5 text-xs text-white/75">{r.gait}</td>
                          <td className={`px-3 py-3.5 tabular text-right font-mono font-semibold ${isAlert}`}>
                            {r.milkLoss}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={`text-[10px] px-2 py-0.5 border ${
                                r.status === "crit"
                                  ? "border-crit/40 text-crit bg-crit/5"
                                  : r.status === "warn"
                                    ? "border-warn/40 text-warn bg-warn/5"
                                    : "border-ok/30 text-ok bg-ok/5"
                              }`}
                            >
                              {r.action}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

          {/* Right column: Economic impact of early detection */}
          <Reveal delay={0.1}>
            <div className="h-full flex flex-col justify-between glass p-6 border border-line">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Award className="w-4 h-4 text-brand" />
                  <h3 className="text-sm font-semibold text-white">Điểm đột phá: Phát hiện ở Cấp độ 2</h3>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">
                  Ở trang trại thông thường, thú y chỉ phát hiện khi bò đã chuyển sang <span className="text-warn font-semibold">Cấp 3 hoặc 4</span> (khi đã sụt 15–25% lượng sữa và khó điều trị).
                </p>
                <div className="mt-4 p-4 border border-brand/30 bg-brand/5">
                  <div className="text-xs font-semibold text-brand-soft">AI phát hiện chớm đau móng (Cấp 2)</div>
                  <p className="mt-1 text-[11px] text-white/60 leading-relaxed">
                    Nhờ phân tích độ bất đối xứng bước chân mili-giây, AI cảnh báo ngay khi độ cong lưng vừa xuất hiện. Chỉ cần gọt móng nhẹ hoặc sát trùng là bò hồi phục 100%, không bị mất sữa.
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-line space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-white/50">Bảo toàn sản lượng sữa</span>
                  <span className="tabular font-bold text-white font-mono">+18.2 Tỷ VNĐ / năm</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-white/50">Giảm tỷ lệ bò loại thải do móng</span>
                  <span className="tabular font-bold text-ok font-mono">-30% rủi ro loại thải</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-white/50">Tốc độ xử lý khung xương</span>
                  <span className="tabular font-bold text-brand-soft font-mono">30+ FPS Real-time</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function StepIcon({ i }: { i: number }) {
  const cls = "w-4 h-4 text-brand";
  if (i === 0) return <Activity className={cls} />;
  if (i === 1) return <ShieldAlert className={cls} />;
  if (i === 2) return <ChevronRight className={cls} />;
  if (i === 3) return <Stethoscope className={cls} />;
  return <Award className={cls} />;
}
