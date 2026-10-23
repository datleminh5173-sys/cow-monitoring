import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { pipelineStages } from "../data/deck";
import { SectionHeading } from "./primitives";

/**
 * Scrollytelling pipeline. Left column = stage copy that reveals as you scroll.
 * Right column = a STICKY viewport whose video/image swaps to match the active
 * stage. Each stage owns a tall scroll block; the stage nearest the viewport
 * center becomes active. Videos play only for the active stage.
 */
export default function Pipeline() {
  const [active, setActive] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const blockRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reqRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      if (reqRef.current) return;
      reqRef.current = requestAnimationFrame(() => {
        const mid = window.innerHeight * 0.5;
        let best = 0;
        let bestDist = Infinity;
        let activeProg = 0;

        blockRefs.current.forEach((el, i) => {
          if (!el) return;
          const r = el.getBoundingClientRect();
          const center = r.top + r.height / 2;
          const d = Math.abs(center - mid);
          if (d < bestDist) {
            bestDist = d;
            best = i;
            activeProg = Math.max(0, Math.min(1, (mid - r.top) / r.height));
          }
        });

        setActive(best);
        setScrollProgress(activeProg);
        reqRef.current = null;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (reqRef.current) cancelAnimationFrame(reqRef.current);
    };
  }, []);

  return (
    <section id="pipeline" className="relative border-t border-line">
      <div className="mx-auto max-w-7xl px-6 pt-28 md:pt-36 pb-16">
        <SectionHeading
          eyebrow="Quy trình giải pháp"
          title={
            <>
              Từ cảm biến chuồng trại
              <br />
              đến quyết định vận hành
            </>
          }
          lede="Cuộn để xem từng giai đoạn — video bên phải sẽ tự chuyển động tương ứng với chức năng."
        />
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-28">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          {/* left: scrollable stage copy */}
          <div>
            {pipelineStages.map((s, i) => (
              <StageBlock
                key={s.id}
                stage={s}
                index={i}
                isActive={active === i}
                refCb={(el) => (blockRefs.current[i] = el)}
              />
            ))}
          </div>

          {/* right: sticky media */}
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <div className="relative glass overflow-hidden aspect-[4/3]">
                {pipelineStages.map((s, i) => (
                  <MediaPane
                    key={s.id}
                    stage={s}
                    visible={active === i}
                    progress={active === i ? scrollProgress : undefined}
                  />
                ))}
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-ink to-transparent pointer-events-none">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5  bg-crit animate-pulse" />
                    <span className="tabular text-[11px] text-white/70 tracking-wider">
                      GIAI ĐOẠN {pipelineStages[active].id} / {pipelineStages.length} · {pipelineStages[active].title}
                    </span>
                  </div>
                </div>
                <div className="absolute top-4 right-4 flex gap-1.5">
                  {pipelineStages.map((s, i) => (
                    <span
                      key={s.id}
                      className={`w-6 h-1  transition-colors ${active === i ? "bg-brand" : "bg-white/15"}`}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-4 flex justify-between">
                {pipelineStages.map((s, i) => (
                  <span
                    key={s.id}
                    className={`tabular text-[11px] transition-colors ${active === i ? "text-white" : "text-white/25"}`}
                  >
                    0{i + 1}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* mobile: inline media */}
      <div className="lg:hidden mx-auto max-w-7xl px-6 pb-28 space-y-10">
        {pipelineStages.map((s) => (
          <div key={s.id} className="glass overflow-hidden aspect-[4/3]">
            <MediaPane stage={s} visible />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── sub-components ─────────────────────────────────────────────── */

function StageBlock({
  stage,
  index,
  isActive,
  refCb,
}: {
  stage: (typeof pipelineStages)[number];
  index: number;
  isActive: boolean;
  refCb: (el: HTMLDivElement | null) => void;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(innerRef, { margin: "-35% 0px -35% 0px" });

  // Merge the scroll-detection callback (parent) with the in-view ref (local).
  const setRef = (el: HTMLDivElement | null) => {
    innerRef.current = el;
    refCb(el);
  };

  return (
    <div ref={setRef} className="min-h-[88vh] flex items-center">
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={inView ? { opacity: 1, x: 0 } : { opacity: 0, x: -24 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center gap-3 mb-4">
          <span
            className={`grid place-items-center w-8 h-8 border text-xs tabular transition-colors ${
              isActive ? "border-brand bg-brand/10 text-brand" : "border-line-strong text-white/40"
            }`}
          >
            {index + 1}
          </span>
          <span className="eyebrow">{stage.kicker}</span>
        </div>
        <h3 className="display text-3xl md:text-4xl text-white">{stage.title}</h3>
        <p className="mt-4 text-base text-white/60 leading-relaxed max-w-md">{stage.body}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {stage.facts.map((f) => (
            <span key={f} className="px-3 py-1.5 text-[11px] tabular border border-line-strong bg-surface text-white/70">
              {f}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function MediaPane({
  stage,
  visible,
  progress,
}: {
  stage: (typeof pipelineStages)[number];
  visible: boolean;
  progress?: number;
}) {
  const vidRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!vidRef.current || !visible) return;
    if (typeof progress === "number" && vidRef.current.duration) {
      vidRef.current.currentTime = progress * vidRef.current.duration;
    }
  }, [visible, progress]);

  return (
    <div className={`absolute inset-0 transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      {stage.kind === "video" ? (
        <video
          ref={vidRef}
          key={stage.media + stage.id}
          src={stage.media}
          autoPlay={visible}
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <img src={stage.media} alt={stage.title} className="w-full h-full object-cover" />
      )}
    </div>
  );
}

