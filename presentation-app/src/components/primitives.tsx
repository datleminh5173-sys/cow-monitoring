import { motion, useInView } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Scroll-reveal wrapper. Fades + lifts children into view once.
 * `delay` staggers siblings; `as` sets the element tag.
 */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-12% 0px -8% 0px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Section eyebrow + display title + optional lede, left-aligned editorial block. */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  align = "left",
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center")}>
      <Reveal>
        <div className="flex items-center gap-3 mb-5">
          <span className="h-px w-8 bg-brand/70" />
          <span className="eyebrow">{eyebrow}</span>
        </div>
      </Reveal>
      <Reveal delay={0.06}>
        <h2 className="display text-3xl sm:text-4xl md:text-5xl text-white">{title}</h2>
      </Reveal>
      {lede && (
        <Reveal delay={0.12}>
          <p className="mt-5 text-base md:text-lg text-white/55 leading-relaxed">{lede}</p>
        </Reveal>
      )}
    </div>
  );
}
