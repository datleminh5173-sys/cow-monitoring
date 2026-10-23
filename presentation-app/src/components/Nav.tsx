import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Maximize2, Minimize2 } from "lucide-react";

const links = [
  { id: "objectives", label: "Mục tiêu" },
  { id: "pipeline", label: "Quy trình" },
  { id: "lameness", label: "Phân tích vận động" },
  { id: "models", label: "Năng lực AI" },
  { id: "dashboard", label: "Trung tâm chỉ huy" },
  { id: "roadmap", label: "Lộ trình mở rộng" },
  { id: "deployment", label: "Hạ tầng" },
];

/** Fixed top bar: brand mark, section nav, and a scroll-progress rail. */
export default function Nav() {
  const { scrollYProgress } = useScroll();
  const width = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const [active, setActive] = useState<string>("objectives");
  const [solid, setSolid] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 40);
      // Determine the section currently under the upper third of the viewport.
      let current = links[0].id;
      for (const l of links) {
        const el = document.getElementById(l.id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = l.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* scroll progress rail */}
      <motion.div
        style={{ scaleX: width }}
        className="fixed top-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-brand to-brand-soft z-[70]"
      />
      <header
        className={`fixed top-0 inset-x-0 z-[65] transition-colors duration-500 ${
          solid ? "bg-ink/70 backdrop-blur-xl border-b border-line" : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
          <a href="#top" className="flex items-center gap-3 group">
            <img src="/logo-sumo.svg" alt="Sumo Logo" className="h-8 w-auto object-contain filter brightness-110" />
            <div className="leading-none border-l border-line pl-3">
              <div className="text-sm font-semibold tracking-tight text-white flex items-center gap-2">
                <span>SUMO AI</span>
                <span className="text-[10px] px-1.5 py-0.5 bg-white/10 text-white/70 border border-line uppercase">TH True Milk</span>
              </div>
              <div className="text-[10px] eyebrow mt-1">Industrial Cow Monitoring</div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                className={`px-3 py-2 text-xs font-medium tracking-wide  transition-colors ${
                  active === l.id ? "text-white" : "text-white/45 hover:text-white/80"
                }`}
              >
                {l.label}
                {active === l.id && <span className="block h-px mt-1 bg-brand" />}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#dashboard"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide border border-line-strong bg-surface hover:bg-surface-2 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
              Xem Live
            </a>

            <button
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-line-strong bg-surface text-white/70 hover:text-white hover:bg-surface-2 transition-colors"
              title={isFullscreen ? "Thoát toàn màn hình" : "Chế độ thuyết trình toàn màn hình"}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden lg:inline">{isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
