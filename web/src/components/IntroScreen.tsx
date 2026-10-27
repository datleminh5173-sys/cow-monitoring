import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, AlertTriangle, ShieldCheck } from 'lucide-react';
import Cow2D from './Cow2D';

interface IntroScreenProps {
  onComplete: () => void;
}

// 10 Cows definition matching herd layout
interface CowItem {
  id: number;
  cowTag: string;
  x: number;
  y: number;
  scale: number;
  phaseOffset: number;
  isFlagged: boolean;
  type: 'lameness' | 'fever' | 'mastitis' | 'healthy';
}

const HERD_DATA: CowItem[] = [
  // 3 Target / Flagged Cows
  { id: 0, cowTag: 'VN-0842', x: 420, y: 480, scale: 1.05, phaseOffset: 0.0, isFlagged: true, type: 'lameness' },
  { id: 1, cowTag: 'VN-0193', x: 180, y: 340, scale: 0.80, phaseOffset: 1.2, isFlagged: false, type: 'healthy' },
  { id: 2, cowTag: 'VN-1029', x: 860, y: 440, scale: 1.10, phaseOffset: 2.1, isFlagged: true, type: 'fever' },
  { id: 3, cowTag: 'VN-0374', x: 610, y: 310, scale: 0.75, phaseOffset: 3.4, isFlagged: false, type: 'healthy' },
  { id: 4, cowTag: 'VN-0911', x: 1090, y: 330, scale: 0.82, phaseOffset: 0.8, isFlagged: false, type: 'healthy' },
  { id: 5, cowTag: 'VN-0517', x: 1300, y: 510, scale: 1.05, phaseOffset: 4.2, isFlagged: true, type: 'mastitis' },
  { id: 6, cowTag: 'VN-0688', x: 260, y: 660, scale: 1.15, phaseOffset: 1.9, isFlagged: false, type: 'healthy' },
  { id: 7, cowTag: 'VN-1145', x: 680, y: 670, scale: 1.12, phaseOffset: 5.1, isFlagged: false, type: 'healthy' },
  { id: 8, cowTag: 'VN-0422', x: 990, y: 640, scale: 0.98, phaseOffset: 2.7, isFlagged: false, type: 'healthy' },
  { id: 9, cowTag: 'VN-1290', x: 1440, y: 370, scale: 0.78, phaseOffset: 3.9, isFlagged: false, type: 'healthy' },
];

type IntroStage =
  | 'INIT_BLACK'      // 0.0s - 0.4s: Pure darkness
  | 'COWS_SPAWN'      // 0.4s - 3.0s: 10 cows appear one by one (1, 2, 3.. 10) with stroke-drawing
  | 'COWS_WALK'       // 3.0s - 4.6s: Herd walks forward together
  | 'ALERT_FLASH'     // 4.6s - 6.0s: [!] alert, screen flashes red, 3 cows flagged & filled red
  | 'ZOOM_COW_1'      // 6.0s - 9.2s: Zoom Cow 1 -> Skeleton lines, limp walk, right hind foot circle, English alert
  | 'ZOOM_OUT_1'      // 9.2s - 10.4s: Zoom OUT back to whole herd overview
  | 'ZOOM_COW_2'      // 10.4s - 13.6s: Zoom Cow 2 -> Lungs & head fever glow, English alert
  | 'ZOOM_OUT_2'      // 13.6s - 14.8s: Zoom OUT back to whole herd overview
  | 'ZOOM_COW_3'      // 14.8s - 18.0s: Zoom Cow 3 -> Mastitis udder inflammation glow, English alert
  | 'ZOOM_OUT_3'      // 18.0s - 19.2s: Zoom OUT back to whole herd overview
  | 'FADE_HERD'       // 19.2s - 20.2s: Herd overview fades to black
  | 'LOGOS_MERGE'     // 20.2s - 23.2s: Sumo & TH Logos slide from left & right, slogan fades in (3s)
  | 'LOGOS_FLY'       // 23.2s - 24.4s: Logos fly/scale up towards header, fade to dashboard
  | 'COMPLETE';

export default function IntroScreen({ onComplete }: IntroScreenProps) {
  const [stage, setStage] = useState<IntroStage>('INIT_BLACK');
  const [spawnedCount, setSpawnedCount] = useState<number>(0);
  const [isFlashRed, setIsFlashRed] = useState<boolean>(false);
  const [walkTime, setWalkTime] = useState<number>(0);
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(() => {
    return localStorage.getItem('skip_cow_intro') === 'true';
  });
  const [logosCountdown, setLogosCountdown] = useState<number>(3);
  const [renderMode, setRenderMode] = useState<'photo' | 'vector'>('photo');
  
  // Dimensions & Camera
  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const completedRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

  // 60FPS Animation Loop for fluid cow locomotion
  useEffect(() => {
    let lastT = performance.now();
    const loop = (now: number) => {
      const dt = (now - lastT) / 1000;
      lastT = now;
      setWalkTime((prev) => prev + dt);
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Main Storyboard Timeline Sequence
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    // T0: Start spawning cows at 400ms
    timers.push(setTimeout(() => setStage('COWS_SPAWN'), 400));

    // Spawn 10 cows sequentially (each cow every 250ms: from 400ms to 2900ms)
    for (let i = 1; i <= 10; i++) {
      timers.push(
        setTimeout(() => {
          setSpawnedCount(i);
        }, 400 + i * 250)
      );
    }

    // T1: All cows start walking together
    timers.push(setTimeout(() => setStage('COWS_WALK'), 3100));

    // T2: Alert [!] & Red screen flash (4600ms)
    timers.push(
      setTimeout(() => {
        setStage('ALERT_FLASH');
        setIsFlashRed(true);
        setTimeout(() => setIsFlashRed(false), 400);
      }, 4600)
    );

    // T3: Zoom in on Cow 1 (Què chân phải / Right Hind Lameness) (6000ms -> 9200ms)
    timers.push(setTimeout(() => setStage('ZOOM_COW_1'), 6000));

    // T3.5: Zoom OUT from Cow 1 back to overview (9200ms -> 10400ms)
    timers.push(setTimeout(() => setStage('ZOOM_OUT_1'), 9200));

    // T4: Zoom in on Cow 2 (Sốt & Phổi / Fever & Respiratory) (10400ms -> 13600ms)
    timers.push(setTimeout(() => setStage('ZOOM_COW_2'), 10400));

    // T4.5: Zoom OUT from Cow 2 back to overview (13600ms -> 14800ms)
    timers.push(setTimeout(() => setStage('ZOOM_OUT_2'), 13600));

    // T5: Zoom in on Cow 3 (Viêm vú / Clinical Mastitis) (14800ms -> 18000ms)
    timers.push(setTimeout(() => setStage('ZOOM_COW_3'), 14800));

    // T5.5: Zoom OUT from Cow 3 back to overview (18000ms -> 19200ms)
    timers.push(setTimeout(() => setStage('ZOOM_OUT_3'), 18000));

    // T6: Zoom out, fade cows to black (19200ms -> 20200ms)
    timers.push(setTimeout(() => setStage('FADE_HERD'), 19200));

    // T7: Logos slide in from both sides (20200ms -> 23200ms)
    timers.push(setTimeout(() => setStage('LOGOS_MERGE'), 20200));

    // Countdown 3s for Logos (20200ms -> 23200ms)
    timers.push(setTimeout(() => setLogosCountdown(2), 21200));
    timers.push(setTimeout(() => setLogosCountdown(1), 22200));

    // T8: After 3 seconds, logos fly up into the Header position (23200ms -> 24400ms)
    timers.push(setTimeout(() => setStage('LOGOS_FLY'), 23200));

    // T9: Transition into Dashboard complete
    timers.push(
      setTimeout(() => {
        setStage('COMPLETE');
        handleFinalComplete();
      }, 24400)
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

  // Immediate exit when user clicks "BỎ QUA INTRO"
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

  // Camera coordinates based on stage
  // Virtual space: 1600 x 900, Center is (800, 450)
  let cameraX = 800;
  let cameraY = 450;
  let cameraZoom = 1.0;

  if (stage === 'ZOOM_COW_1') {
    // Focus on Cow 0 (VN-0842, Lameness)
    cameraX = HERD_DATA[0].x + 90;
    cameraY = HERD_DATA[0].y + 60;
    cameraZoom = 2.65;
  } else if (stage === 'ZOOM_COW_2') {
    // Focus on Cow 2 (VN-1029, Fever)
    cameraX = HERD_DATA[2].x + 90;
    cameraY = HERD_DATA[2].y + 60;
    cameraZoom = 2.65;
  } else if (stage === 'ZOOM_COW_3') {
    // Focus on Cow 5 (VN-0517, Mastitis)
    cameraX = HERD_DATA[5].x + 90;
    cameraY = HERD_DATA[5].y + 60;
    cameraZoom = 2.65;
  }
  // For ZOOM_OUT_1, ZOOM_OUT_2, ZOOM_OUT_3, FADE_HERD: stays at 800, 450, zoom 1.0

  // Base scale to fit 1600x900 into window
  const baseScale = Math.min(windowSize.width / 1600, windowSize.height / 900);
  const camTx = 800 - cameraX * cameraZoom;
  const camTy = 450 - cameraY * cameraZoom;

  const isHerdVisible =
    stage !== 'INIT_BLACK' &&
    stage !== 'LOGOS_MERGE' &&
    stage !== 'LOGOS_FLY' &&
    stage !== 'COMPLETE';


  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none transition-all duration-1000 ${
        stage === 'LOGOS_FLY'
          ? 'bg-black/10 pointer-events-none'
          : stage === 'COMPLETE'
          ? 'opacity-0 pointer-events-none'
          : 'bg-[#0a0a0a] opacity-100'
      }`}
    >
      {/* 🔴 RED SCREEN FLASH OVERLAY (When [!] alert triggers) */}

      <div
        className={`absolute inset-0 z-30 pointer-events-none transition-opacity duration-300 ${
          isFlashRed
            ? 'opacity-100 bg-red-600/25 shadow-[inset_0_0_120px_rgba(239,68,68,0.8)]'
            : 'opacity-0 bg-transparent'
        }`}
      />

      {/* 🌌 SUBTLE HIGH-TECH CYBERNETIC BACKGROUND GRID */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />
        <div className="absolute inset-0 bg-radial from-transparent via-[#0a0a0a]/70 to-[#0a0a0a]" />
      </div>

      {/* 🔝 TOP TELEMETRY HUD BAR (Giai đoạn nhận diện đàn bò) */}
      {isHerdVisible && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#141416]/90 border border-white/10 backdrop-blur-md shadow-2xl transition-all duration-500">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                stage === 'ALERT_FLASH' ||
                stage.startsWith('ZOOM_COW')
                  ? 'bg-red-500 animate-ping'
                  : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <span className="text-[11px] font-mono font-bold tracking-wider text-neutral-300 uppercase">
              {stage === 'COWS_SPAWN' &&
                `AI SENSING MATRIX: ACQUIRING SUBJECTS [ ${spawnedCount} / 10 ]`}
              {stage === 'COWS_WALK' && 'HERD LOCOMOTION TRACKING ACTIVE · 10 TARGETS'}
              {stage === 'ALERT_FLASH' && 'CRITICAL ANOMALY DETECTED: 3 TARGETS FLAGGED'}
              {stage === 'ZOOM_COW_1' && 'DIAGNOSTIC FOCUS: TARGET #1 (VN-0842) · RIGHT HIND LAMENESS'}
              {stage === 'ZOOM_OUT_1' && 'HERD SURVEILLANCE OVERVIEW · 3 ANOMALIES FLAGGED'}
              {stage === 'ZOOM_COW_2' && 'DIAGNOSTIC FOCUS: TARGET #2 (VN-1029) · HIGH FEVER & PNEUMONIA'}
              {stage === 'ZOOM_OUT_2' && 'HERD SURVEILLANCE OVERVIEW · 3 ANOMALIES FLAGGED'}
              {stage === 'ZOOM_COW_3' && 'DIAGNOSTIC FOCUS: TARGET #3 (VN-0517) · CLINICAL MASTITIS'}
              {stage === 'ZOOM_OUT_3' && 'DIAGNOSTIC CYCLE COMPLETE · SYNCING TELEMETRY'}
              {stage === 'FADE_HERD' && 'TELEMETRY SYNC COMPLETE · TRANSITIONING TO DASHBOARD'}
            </span>
          </div>

          <div className="h-3 w-[1px] bg-white/20" />
          <span className="text-[10px] font-mono text-neutral-500">
            PEN: TH-NGHIADAN-04
          </span>
        </div>
      )}

      {/* ⚠️ HUGE [!] ALERT OVERLAY (Flash in Stage 3) */}
      {stage === 'ALERT_FLASH' && (
        <div className="absolute inset-0 z-35 flex flex-col items-center justify-center pointer-events-none transition-all duration-300">
          <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-red-600/30 border-2 border-red-500 text-red-400 shadow-[0_0_50px_rgba(239,68,68,0.8)] backdrop-blur-md">
            <AlertTriangle className="w-12 h-12 text-red-400 animate-bounce" />
          </div>
          <div className="mt-4 px-4 py-1 rounded bg-red-950/90 border border-red-500/80 text-xs font-mono font-bold text-red-200 tracking-widest uppercase shadow-lg">
            [!] 3 COWS REQUIRE IMMEDIATE VETERINARY ATTENTION
          </div>
        </div>
      )}

      {/* 🐄 1600x900 VIRTUAL STAGE FOR THE HERD & CAMERA */}
      <div
        className={`relative transition-opacity duration-700 ${
          isHerdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        style={{
          width: 1600,
          height: 900,
          transform: `scale(${baseScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Dynamic Drone Camera Container */}
        <div
          className="absolute inset-0"
          style={{
            transform: `translate(${camTx}px, ${camTy}px) scale(${cameraZoom})`,
            transformOrigin: '0 0',
            transition: 'transform 1.25s cubic-bezier(0.25, 1, 0.4, 1)',
          }}
        >
          {/* Subtle Ground Depth Lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-25">
            <line x1="100" y1="400" x2="1500" y2="400" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="80" y1="580" x2="1520" y2="580" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="60" y1="780" x2="1540" y2="780" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />
          </svg>

          {/* 10 COWS */}
          {HERD_DATA.map((cow, index) => {
            const isVisible = index < spawnedCount;
            if (!isVisible) return null;

            // Flags based on current storyboard stage
            const isFlaggedStage =
              stage === 'ALERT_FLASH' ||
              stage === 'ZOOM_COW_1' ||
              stage === 'ZOOM_OUT_1' ||
              stage === 'ZOOM_COW_2' ||
              stage === 'ZOOM_OUT_2' ||
              stage === 'ZOOM_COW_3' ||
              stage === 'ZOOM_OUT_3';

            const isCowFlagged = isFlaggedStage && cow.isFlagged;

            // Cow 1 (Index 0): Lameness zoom
            const isCow1Zoom = stage === 'ZOOM_COW_1' && cow.id === 0;

            // Cow 2 (Index 2): Fever lungs zoom
            const isCow2Zoom = stage === 'ZOOM_COW_2' && cow.id === 2;

            // Cow 3 (Index 5): Mastitis udder zoom
            const isCow3Zoom = stage === 'ZOOM_COW_3' && cow.id === 5;

            // Walking speed & phase
            const isWalking = stage !== 'COWS_SPAWN';
            const walkSpeed = cow.id === 0 && isCow1Zoom ? 4.2 : 3.8;
            const walkPhase = walkTime * walkSpeed + cow.phaseOffset;

            // Labels for Zoom HUD
            let alertTitle: string | undefined;
            let alertSubtitle: string | undefined;
            let alertMetric: string | undefined;

            if (isCow1Zoom) {
              alertTitle = 'ALERT: RIGHT HIND LEG LAMENESS';
              alertSubtitle = 'QUÈ CHÂN PHẢI · ASYMMETRICAL GAIT & WEIGHT AVOIDANCE';
              alertMetric = 'LOCOMOTION SCORE: 3.8 / 5.0 · ASYMMETRY: +42%';
            } else if (isCow2Zoom) {
              alertTitle = 'ALERT: HIGH FEVER & ELEVATED BODY TEMPERATURE';
              alertSubtitle = 'SỐT CAO & NHIỄM TRÙNG ĐƯỜNG HÔ HẤP · TACHYPNEA DETECTED';
              alertMetric = 'CORE TEMP: 39.8°C (HOT) · RESPIRATION: 68 BPM';
            } else if (isCow3Zoom) {
              alertTitle = 'ALERT: CLINICAL MASTITIS DETECTED (UDDER INFLAMMATION)';
              alertSubtitle = 'CẢNH BÁO VIÊM VÚ LÂM SÀNG · SƯNG TẤY BẦU VÚ';
              alertMetric = 'SCC ESTIMATE: >480k/mL · QUARTER: REAR-RIGHT';
            }

            return (
              <div
                key={cow.id}
                className="absolute transition-all duration-300"
                style={{
                  left: cow.x,
                  top: cow.y,
                  width: 200 * cow.scale,
                  height: 135 * cow.scale,
                }}
              >
                {/* Spawn Number Badge (#01 .. #10) */}
                {stage === 'COWS_SPAWN' && (
                  <div className="absolute -top-5 left-2 px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[9px] font-mono text-neutral-300">
                    #{String(cow.id + 1).padStart(2, '0')}
                  </div>
                )}

                <Cow2D
                  id={cow.id}
                  cowTag={cow.cowTag}
                  isFlagged={isCowFlagged}
                  isAlert={isCowFlagged}
                  isDrawing={stage === 'COWS_SPAWN' && index === spawnedCount - 1}
                  showSkeleton={isCow1Zoom}
                  isLimping={isCow1Zoom || (cow.id === 0 && isFlaggedStage)}
                  showFeverLungs={isCow2Zoom || (cow.id === 2 && isFlaggedStage)}
                  showMastitisUdder={isCow3Zoom || (cow.id === 5 && isFlaggedStage)}
                  walkPhase={walkPhase}
                  isWalking={isWalking}
                  alertTitle={alertTitle}
                  alertSubtitle={alertSubtitle}
                  alertMetric={alertMetric}
                  renderMode={renderMode}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* 🚀 2 LOGOS TRANSITION & SLOGAN (Stage 8 & 9) */}
      {(stage === 'LOGOS_MERGE' || stage === 'LOGOS_FLY') && (
        <div className="fixed inset-0 z-40 pointer-events-none">
          {/* Central / Flying Logos Container */}
          <div
            className="fixed flex flex-col items-center justify-center transition-all"
            style={
              stage === 'LOGOS_FLY'
                ? {
                    top: '28px',
                    left: '130px',
                    transform: 'translate(-50%, -50%) scale(0.38)',
                    opacity: 0,
                    transition: 'all 1.1s cubic-bezier(0.16, 1, 0.3, 1)',
                  }
                : {
                    top: '44%',
                    left: '50%',
                    transform: 'translate(-50%, -50%) scale(1.0)',
                    opacity: 1,
                    transition: 'all 0.8s ease-out',
                  }
            }
          >
            {/* Animated Logos Row (Sumo slides in from Left, TH slides in from Right) */}
            <div className="flex items-center justify-center gap-8 sm:gap-12 mb-8">
              {/* 1. Sumo Robotics Logo */}
              <div className="animate-logo-left flex items-center justify-center">
                <img
                  src="/assets/logos/logo-yellow.png"
                  alt="Sumo Robotics"
                  className="h-16 sm:h-20 w-auto object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)]"
                />
              </div>

              {/* Glowing Tech Divider */}
              <div className="h-14 w-[1px] bg-gradient-to-b from-transparent via-white/40 to-transparent" />

              {/* 2. TH True Milk Logo */}
              <div className="animate-logo-right bg-white/95 rounded-xl px-5 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.85)] flex items-center justify-center">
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
              <h1 className="text-lg sm:text-2xl font-bold text-white tracking-widest uppercase font-sans">
                AI-POWERED HERD HEALTH SURVEILLANCE & EARLY DISEASE PREDICTION
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 font-mono tracking-wider">
                HỆ THỐNG TRÍ TUỆ NHÂN TẠO GIÁM SÁT SỨC KHỎE ĐÀN BÒ TỰ ĐỘNG
              </p>
              <div className="pt-2 flex items-center justify-center gap-2 text-[11px] font-mono text-neutral-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>TRANG TRẠI TH TRUE MILK · SUMO ROBOTICS CORE AI</span>
              </div>
            </div>

            {/* 3s Entry Countdown Progress Bar */}
            {stage === 'LOGOS_MERGE' && (
              <div className="mt-8 flex flex-col items-center gap-2 transition-opacity duration-500">
                <div className="text-[11px] font-mono text-neutral-400">
                  ĐANG KẾT NỐI VÀO TRANG ĐIỀU KHIỂN CHÍNH ({logosCountdown}s)
                </div>
                <div className="w-52 h-1 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white/80 transition-all duration-1000 ease-linear rounded-full"
                    style={{ width: `${((3 - logosCountdown) / 3) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ⚙️ BOTTOM CONTROLS: "Bò Thật / CAD Vector", "Không hiện intro", "BỎ QUA INTRO" */}
      <div
        className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3.5 px-4 py-2 rounded-full bg-[#121214]/90 border border-white/10 shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
          stage === 'LOGOS_FLY' || stage === 'COMPLETE'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100'
        }`}
      >
        {/* Toggle Mode: Real Cow Photo vs CAD Vector */}
        <div className="flex items-center rounded-full bg-black/60 p-0.5 border border-white/10 text-[10.5px] font-mono">
          <button
            type="button"
            onClick={() => setRenderMode('photo')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all cursor-pointer ${
              renderMode === 'photo'
                ? 'bg-amber-500/25 text-amber-300 font-bold border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                : 'text-neutral-400 hover:text-white border border-transparent'
            }`}
            title="Hiển thị bò thật chụp thực tế (Photorealistic) đã bóc tách viền"
          >
            <span>🐄 Bò Thật</span>
          </button>
          <button
            type="button"
            onClick={() => setRenderMode('vector')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all cursor-pointer ${
              renderMode === 'vector'
                ? 'bg-sky-500/25 text-sky-300 font-bold border border-sky-500/40 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                : 'text-neutral-400 hover:text-white border border-transparent'
            }`}
            title="Hiển thị bản vẽ vector CAD 2D"
          >
            <span>📐 Bản Vẽ CAD</span>
          </button>
        </div>

        {/* Vertical divider */}
        <div className="h-3.5 w-[1px] bg-white/20" />

        {/* Checkbox: Do not show again */}
        <label className="flex items-center gap-2 cursor-pointer text-[11px] text-neutral-400 hover:text-white transition-colors">
          <input
            type="checkbox"
            checked={doNotShowAgain}
            onChange={handleToggleDoNotShow}
            className="w-3.5 h-3.5 rounded accent-amber-400 cursor-pointer"
          />
          <span className="select-none">Không hiện intro khi lặp lại</span>
        </label>

        {/* Vertical divider */}
        <div className="h-3.5 w-[1px] bg-white/20" />

        {/* Instant Skip Button */}
        <button
          onClick={handleImmediateExit}
          className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-neutral-300 hover:text-white hover:underline transition-all cursor-pointer border-0 bg-transparent p-0"
          title="Bỏ qua màn giới thiệu ngay lập tức [ESC]"
        >
          <span>BỎ QUA INTRO [ESC]</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

