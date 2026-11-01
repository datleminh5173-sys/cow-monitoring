import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, ShieldCheck, Activity, Radio } from 'lucide-react';

interface IntroScreenProps {
  onComplete: () => void;
}

type IntroStage =
  | 'VIDEO_PLAY'      // 0.0s - 0.8s: Real cow detection overlay video plays
  | 'LOGOS_MERGE'     // 0.8s - 3.8s: 2 Logos fly in from left & right to center with slogan & progress bar
  | 'LOGOS_FLY'       // 3.8s - 4.8s: Logos fly up towards Header position, intro fades out into main dashboard
  | 'COMPLETE';

export default function IntroScreen({ onComplete }: IntroScreenProps) {
  const [stage, setStage] = useState<IntroStage>('VIDEO_PLAY');
  const [logosCountdown, setLogosCountdown] = useState<number>(3);
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(() => {
    return localStorage.getItem('skip_cow_intro') === 'true';
  });
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);

  // Explicitly ensure video plays immediately on mount
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((err) => {
        console.warn("Video autoplay prevented:", err);
      });
    }
  }, []);

  // Keyboard shortcut: ESC or Space to skip immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        handleImmediateExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Storyboard timeline sequence
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    // T1: 2 Logos slide in from both sides into center at 800ms
    timers.push(setTimeout(() => setStage('LOGOS_MERGE'), 800));

    // Countdown 3s for Logos (800ms -> 3800ms)
    timers.push(setTimeout(() => setLogosCountdown(2), 1800));
    timers.push(setTimeout(() => setLogosCountdown(1), 2800));

    // T2: Logos fly up into Header position (3800ms -> 4800ms)
    timers.push(setTimeout(() => setStage('LOGOS_FLY'), 3800));

    // T3: Transition into main dashboard complete at 4800ms
    timers.push(
      setTimeout(() => {
        setStage('COMPLETE');
        handleFinalComplete();
      }, 4800)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Checkbox toggle: Save preference to localStorage
  const handleToggleDoNotShow = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setDoNotShowAgain(checked);
    if (checked) {
      localStorage.setItem('skip_cow_intro', 'true');
    } else {
      localStorage.removeItem('skip_cow_intro');
    }
  };

  const handleImmediateExit = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStage('COMPLETE');
    onComplete();
  };

  const handleFinalComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none transition-all duration-700 ${
        stage === 'LOGOS_FLY'
          ? 'bg-black/10 opacity-0 pointer-events-none'
          : stage === 'COMPLETE'
          ? 'opacity-0 pointer-events-none'
          : 'bg-[#07090e] opacity-100'
      }`}
    >
      {/* 📹 1. BACKGROUND VIDEO (AI Detection Overlay) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <video
          ref={videoRef}
          src="/media/cow_ai_detect_overlay.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover scale-[1.02]"
        />

        {/* 🌑 NỀN HƠI MỜ MỜ ĐEN (Cinematic Dark Blur Overlay) */}
        <div className="absolute inset-0 bg-black/30 backdrop-blur-[1.5px]" />

        {/* Subtle Dark Vignette for text contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090e]/75 via-transparent to-[#07090e]/50" />

        {/* Subtle Cybernetic Grid Pattern */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '90px 90px',
          }}
        />
      </div>

      {/* 🔝 2. TOP TELEMETRY HUD BAR */}
      <div
        className={`absolute top-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#101216]/85 border border-white/10 backdrop-blur-md shadow-2xl transition-all duration-500 ${
          stage === 'LOGOS_FLY' ? 'opacity-0 -translate-y-4' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono font-bold tracking-wider text-neutral-200 uppercase">
            LIVE AI INFERENCE STREAM · TỰ ĐỘNG ĐỊNH DANH ĐÀN & PHÂN TÍCH DÁNG ĐI
          </span>
        </div>
        <div className="h-3 w-[1px] bg-white/20" />
        <span className="text-[10px] font-mono text-neutral-400 hidden sm:inline">
          TH TRUE MILK × SUMO ROBOTICS CORE AI
        </span>
      </div>

      {/* 🚀 3. CENTRAL / FLYING LOGOS CONTAINER */}
      {(stage === 'LOGOS_MERGE' || stage === 'LOGOS_FLY') && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center">
          <div
            className="fixed flex flex-col items-center justify-center transition-all"
            style={
              stage === 'LOGOS_FLY'
                ? {
                    top: '28px',
                    left: '135px',
                    transform: 'translate(-50%, -50%) scale(0.36)',
                    opacity: 0,
                    transition: 'all 1.0s cubic-bezier(0.16, 1, 0.3, 1)',
                  }
                : {
                    top: '45%',
                    left: '50%',
                    transform: 'translate(-50%, -50%) scale(1.0)',
                    opacity: 1,
                    transition: 'all 0.8s ease-out',
                  }
            }
          >
            {/* 2 Logos Row: Sumo Robotics (từ trái) & TH True Milk (từ phải) vào giữa */}
            <div className="flex items-center justify-center gap-8 sm:gap-12 mb-7">
              {/* Logo 1: Sumo Robotics (Slides in from Left) */}
              <div className="animate-logo-left flex items-center justify-center drop-shadow-[0_12px_30px_rgba(0,0,0,0.95)]">
                <img
                  src="/assets/logos/logo-yellow.png"
                  alt="Sumo Robotics"
                  className="h-16 sm:h-20 w-auto object-contain filter drop-shadow-[0_4px_16px_rgba(245,158,11,0.25)]"
                />
              </div>

              {/* Glowing High-Tech Divider */}
              <div className="h-16 w-[1.5px] bg-gradient-to-b from-transparent via-white/50 to-transparent shadow-[0_0_12px_rgba(255,255,255,0.4)]" />

              {/* Logo 2: TH True Milk (Slides in from Right) */}
              <div className="animate-logo-right bg-white/95 rounded-xl px-5 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.9)] flex items-center justify-center border border-white/20">
                <img
                  src="/assets/logos/th_milk_clean.png"
                  alt="TH True Milk"
                  className="h-11 sm:h-14 w-auto object-contain"
                />
              </div>
            </div>

            {/* High-Tech Slogan & Subtitle */}
            <div
              className={`space-y-2 text-center max-w-2xl px-6 transition-opacity duration-300 ${
                stage === 'LOGOS_FLY' ? 'opacity-0' : 'animate-slogan-fade'
              }`}
            >
              <h1 className="text-lg sm:text-2xl font-bold text-white tracking-widest uppercase font-sans drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                AI-POWERED HERD HEALTH SURVEILLANCE & EARLY DISEASE PREDICTION
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 font-mono tracking-wider drop-shadow-md">
                HỆ THỐNG TRÍ TUỆ NHÂN TẠO GIÁM SÁT SỨC KHỎE ĐÀN BÒ TỰ ĐỘNG
              </p>
              <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-mono text-neutral-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>TRANG TRẠI TH TRUE MILK · CÔNG NGHỆ THỊ GIÁC MÁY SUMO ROBOTICS</span>
              </div>
            </div>

            {/* 3s Connection Countdown Progress Bar */}
            {stage === 'LOGOS_MERGE' && (
              <div className="mt-7 flex flex-col items-center gap-2 transition-opacity duration-500">
                <div className="text-[11px] font-mono text-neutral-300 tracking-wider flex items-center gap-1.5 bg-black/60 px-3 py-1 rounded-full border border-white/10">
                  <Activity className="w-3 h-3 text-emerald-400 animate-spin" />
                  <span>ĐANG KẾT NỐI VÀO TRANG ĐIỀU KHIỂN CHÍNH ({logosCountdown}s)</span>
                </div>
                <div className="w-56 h-1.5 bg-white/15 rounded-full overflow-hidden shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-1000 ease-linear rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                    style={{ width: `${((3 - logosCountdown) / 3) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ⚙️ 4. BOTTOM CONTROLS: "Không hiện lại", "BỎ QUA INTRO" */}
      <div
        className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3.5 px-4 py-2 rounded-full bg-[#101216]/90 border border-white/10 shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
          stage === 'LOGOS_FLY' || stage === 'COMPLETE'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        }`}
      >
        <span className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-300">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>Demo Video AI Trực Tiếp</span>
        </span>

        {/* Vertical divider */}
        <div className="h-3.5 w-[1px] bg-white/20" />

        {/* Checkbox: Do not show again */}
        <label className="flex items-center gap-2 cursor-pointer text-[11px] text-neutral-300 hover:text-white transition-colors">
          <input
            type="checkbox"
            checked={doNotShowAgain}
            onChange={handleToggleDoNotShow}
            className="w-3.5 h-3.5 rounded accent-amber-400 cursor-pointer"
          />
          <span className="select-none">Không hiện intro khi vào lại</span>
        </label>

        {/* Vertical divider */}
        <div className="h-3.5 w-[1px] bg-white/20" />

        {/* Instant Skip Button */}
        <button
          onClick={handleImmediateExit}
          className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-neutral-200 hover:text-white hover:underline transition-all cursor-pointer border-0 bg-transparent p-0"
          title="Bỏ qua màn giới thiệu ngay lập tức [ESC]"
        >
          <span>VÀO WEB CHÍNH [ESC]</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
