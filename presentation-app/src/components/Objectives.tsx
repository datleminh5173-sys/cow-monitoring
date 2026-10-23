import { objectives } from "../data/deck";
import { Reveal, SectionHeading } from "./primitives";
import { AlertTriangle, ScanLine, ShieldCheck } from "lucide-react";

/** Two core objectives, presented as bordered panels with a left accent rail. */
export default function Objectives() {
  return (
    <section id="objectives" className="relative py-28 md:py-36 border-t border-line">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Mục tiêu dự án"
          title={
            <>
              Hai trụ cột của hệ thống
            </>
          }
          lede="Mọi công nghệ trong dự án đều nhằm phục vụ đúng hai mục tiêu vận hành sau của trang trại."
        />

        <div className="mt-16 grid lg:grid-cols-2 gap-6">
          {objectives.map((o, i) => (
            <Reveal key={o.code} delay={i * 0.1}>
              <article className="relative h-full glass p-8 md:p-10 overflow-hidden group hover:border-line-strong transition-colors">
                {/* corner accent */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex items-center justify-between">
                  <span className="tabular text-5xl font-bold text-white/8 select-none">{o.code}</span>
                  <span className="grid place-items-center w-10 h-10 border border-line-strong bg-surface text-brand">
                    {o.code === "01" ? <ScanLine className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                  </span>
                </div>

                <h3 className="mt-6 text-2xl font-semibold text-white tracking-tight">{o.title}</h3>
                <p className="mt-3 text-sm text-white/55 leading-relaxed">{o.summary}</p>

                <ul className="mt-6 space-y-3">
                  {o.points.map((p) => (
                    <li key={p} className="flex gap-3 text-sm text-white/70">
                      <span className="mt-1.5 w-1 h-1  bg-brand shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>

                <div className="mt-7 pt-6 border-t border-line">
                  <div className="text-[11px] eyebrow mb-2">Kết quả đầu ra</div>
                  <div className="text-sm font-medium text-white/85">{o.output}</div>
                  <div className="mt-4 flex gap-2 items-start text-[12px] text-warn/80">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{o.note}</span>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
