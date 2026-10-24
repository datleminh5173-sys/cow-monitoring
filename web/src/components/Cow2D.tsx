import React from 'react';

export interface Cow2DProps {
  id: number;
  cowTag: string;
  isFlagged?: boolean;
  isAlert?: boolean;
  showSkeleton?: boolean;
  isLimping?: boolean;
  showFeverLungs?: boolean;
  showMastitisUdder?: boolean;
  walkPhase?: number;
  isWalking?: boolean;
  isDrawing?: boolean;
  className?: string;
  style?: React.CSSProperties;
  alertTitle?: string;
  alertSubtitle?: string;
  alertMetric?: string;
}

// Rotates point (px, py) around (cx, cy) by deg degrees
function rotatePoint(px: number, py: number, cx: number, cy: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - cx;
  const dy = py - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

export const Cow2D: React.FC<Cow2DProps> = ({
  id,
  cowTag,
  isFlagged = false,
  isAlert = false,
  showSkeleton = false,
  isLimping = false,
  showFeverLungs = false,
  showMastitisUdder = false,
  walkPhase = 0,
  isWalking = true,
  isDrawing = false,
  className = '',
  style = {},
  alertTitle,
  alertSubtitle,
  alertMetric,
}) => {
  // Gait angles calculation
  // Quadruped walk cycle: FL (0), RL (PI/2), FR (PI), RR (3PI/2)
  const baseAmp = isWalking ? 16 : 0;
  
  // Limp calculations
  let flAngle = Math.sin(walkPhase) * baseAmp;
  let rlAngle = Math.sin(walkPhase + Math.PI * 0.5) * baseAmp;
  let frAngle = Math.sin(walkPhase + Math.PI) * baseAmp;
  
  // Rear Right Leg is the injured leg for Cow 1!
  let rrAngle = Math.sin(walkPhase + Math.PI * 1.5) * baseAmp;
  let bodyBobY = Math.sin(walkPhase * 2) * (isWalking ? 1.5 : 0);
  let headTilt = 0;

  if (isLimping && isWalking) {
    // The hurt leg (RR) has a truncated, hesitant stride
    const phaseRR = walkPhase + Math.PI * 1.5;
    const sinRR = Math.sin(phaseRR);
    rrAngle = sinRR * 7 - 4; // Stride is reduced from 16 to 7 deg and stays back
    
    // Asymmetric head and body bobbing:
    // Cow dips sharply and jerks up to unload weight from the right hind foot
    if (sinRR > 0.15) {
      bodyBobY = -4.5;
      headTilt = -3.5; // Head jerks up in pain/relief
    } else {
      bodyBobY = 2.0;
      headTilt = 1.5;
    }
  }

  // Pivots
  const pivotFL = { x: 126, y: 64 };
  const pivotFR = { x: 114, y: 66 };
  const pivotRL = { x: 48, y: 60 };
  const pivotRR = { x: 36, y: 60 }; // Right Hind hip pivot

  // Calculate animated joint positions for skeleton tracking
  const kneeFR = rotatePoint(114, 88, pivotFR.x, pivotFR.y, frAngle);
  const hoofFR = rotatePoint(114, 114, pivotFR.x, pivotFR.y, frAngle);

  const kneeFL = rotatePoint(126, 88, pivotFL.x, pivotFL.y, flAngle);
  const hoofFL = rotatePoint(126, 114, pivotFL.x, pivotFL.y, flAngle);

  const hockRL = rotatePoint(42, 88, pivotRL.x, pivotRL.y, rlAngle);
  const hoofRL = rotatePoint(46, 114, pivotRL.x, pivotRL.y, rlAngle);

  const hockRR = rotatePoint(30, 88, pivotRR.x, pivotRR.y, rrAngle);
  const hoofRR = rotatePoint(32, 114, pivotRR.x, pivotRR.y, rrAngle); // Injured hoof!

  // Spine & Head keypoints (with body bob and head tilt)
  const snout = { x: 172, y: 44 + bodyBobY + headTilt };
  const eye = { x: 160, y: 32 + bodyBobY + headTilt };
  const poll = { x: 150, y: 24 + bodyBobY + headTilt };
  const withers = { x: 114, y: 30 + bodyBobY };
  const midSpine = { x: 76, y: 34 + bodyBobY };
  const hip = { x: 40, y: 32 + bodyBobY };
  const tailBase = { x: 18, y: 48 + bodyBobY };

  // Stroke color and body fill styling
  // "đóng khung 3 con bò trong 10 con đó và tô màu đỏ lên"
  let strokeColor = '#e2e8f0'; // Clean crisp silver white
  let bodyFill = '#0a0a0a';
  let bodyFillOpacity = 0.45;
  let legFillOpacity = 0.15;
  let filterGlow = 'drop-shadow(0 0 4px rgba(255,255,255,0.25))';
  
  if (isFlagged || isAlert) {
    strokeColor = '#ff3b30'; // Neon alert red
    bodyFill = '#dc2626'; // Vivid red fill inside the cow silhouette
    bodyFillOpacity = 0.42;
    legFillOpacity = 0.32;
    filterGlow = 'drop-shadow(0 0 12px rgba(239,68,68,0.85))';
  }


  // Respiratory pulse for Cow 2 (Fever & Lungs)
  const lungPulse = showFeverLungs ? 1 + Math.sin(walkPhase * 2.5) * 0.08 : 1;

  // Mastitis wave pulse for Cow 3
  const udderPulse = showMastitisUdder ? (walkPhase * 10) % 20 : 0;

  return (
    <div
      className={`relative select-none pointer-events-none transition-all duration-300 ${className}`}
      style={style}
    >
      {/* 1. FLOATING BARS / HUD LABELS */}
      {/* A. Bounding Box & AI Target Bracket */}
      {isFlagged && (
        <div className="absolute -inset-4 border border-red-500/80 rounded-lg pointer-events-none animate-pulse">
          {/* 4 Tech Corner Brackets */}
          <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-red-400" />
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-red-400" />
          <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-red-400" />
          <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-red-400" />
          
          {/* Top Detection Tag */}
          <div className="absolute -top-6 left-0 flex items-center gap-1.5 bg-red-950/90 border border-red-500/80 px-2 py-0.5 rounded text-[10px] font-mono text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.6)]">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
            <span className="font-bold">COW #{cowTag}</span>
            <span className="text-red-400/80">· CONF: 98.6%</span>
          </div>
        </div>
      )}

      {/* B. Detailed Zoom Alert Banner (When zoomed in) */}
      {alertTitle && (
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 bg-[#0c0c0e]/95 border border-red-500/90 rounded-xl p-2.5 shadow-[0_8px_30px_rgba(239,68,68,0.45)] backdrop-blur-md z-40 text-left">
          <div className="flex items-center justify-between pb-1 mb-1 border-b border-red-500/30">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-red-400 tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping inline-block" />
              <span>AI ANOMALY IDENTIFIED</span>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">COW #{cowTag}</span>
          </div>
          <div className="text-xs font-bold text-white tracking-wide uppercase leading-tight text-red-100">
            {alertTitle}
          </div>
          {alertSubtitle && (
            <div className="text-[10px] text-neutral-300 font-mono mt-0.5">
              {alertSubtitle}
            </div>
          )}
          {alertMetric && (
            <div className="mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between text-[9px] font-mono text-amber-300">
              <span>{alertMetric}</span>
              <span className="text-neutral-400">LOC: PEN-B4</span>
            </div>
          )}
        </div>
      )}

      {/* 2. THE 2D COW VECTOR GRAPHIC */}
      <svg
        viewBox="0 0 200 135"
        className="w-full h-full overflow-visible"
        style={{ filter: filterGlow }}
      >
        <defs>
          {/* Lungs Gradient */}
          <radialGradient id={`lungGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff2200" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#ff6600" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ff0000" stopOpacity="0.1" />
          </radialGradient>

          {/* Head Fever Glow */}
          <radialGradient id={`headFever-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff1100" stopOpacity="0.9" />
            <stop offset="70%" stopColor="#ff7700" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ff0000" stopOpacity="0" />
          </radialGradient>

          {/* Mastitis Udder Glow */}
          <radialGradient id={`udderGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff0055" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#ff3366" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ff0044" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ================= FAR LIMBS (Drawn behind body) ================= */}
        {/* Far Front Leg (FL) */}
        <g
          transform={`translate(0, ${bodyBobY}) rotate(${flAngle} ${pivotFL.x} ${pivotFL.y})`}
          className="transition-transform duration-75"
        >
          <path
            d="M 126 64 C 126 78 125 92 125 102 C 125 108 127 114 125 115 C 123 115 122 108 122 102 C 122 92 123 78 123 64 Z"
            fill={isFlagged ? '#dc2626' : strokeColor}
            fillOpacity={legFillOpacity}
            stroke={strokeColor}
            strokeWidth={isFlagged ? "2.6" : "2.2"}
            strokeLinecap="round"
            strokeOpacity={isFlagged ? 0.95 : 0.65}
          />
        </g>

        {/* Far Rear Leg (RL) */}
        <g
          transform={`translate(0, ${bodyBobY}) rotate(${rlAngle} ${pivotRL.x} ${pivotRL.y})`}
          className="transition-transform duration-75"
        >
          <path
            d="M 48 60 C 44 72 38 84 38 94 C 38 104 42 110 42 115 C 40 115 36 108 36 94 C 36 84 42 72 46 60 Z"
            fill={isFlagged ? '#dc2626' : strokeColor}
            fillOpacity={legFillOpacity}
            stroke={strokeColor}
            strokeWidth={isFlagged ? "2.6" : "2.2"}
            strokeLinecap="round"
            strokeOpacity={isFlagged ? 0.95 : 0.65}
          />
        </g>

        {/* ================= MAIN COW BODY & HEAD ================= */}
        {/* Bobbing group for torso, head, neck, belly, udder, tail */}
        <g transform={`translate(0, ${bodyBobY})`}>
          {/* Cow Silhouette Contour matching user's minimalist continuous sketch */}
          <path
            d="
              M 18 48
              C 16 58 17 76 18 88
              C 19 91 21 91 20 88
              C 19 76 19 58 20 48
              C 17 40 24 32 40 31
              C 60 33 75 35 95 33
              C 105 32 112 29 118 29
              C 130 27 142 22 150 22
              C 146 25 140 29 143 33
              C 146 34 150 30 152 26
              C 160 25 170 32 173 40
              C 174 44 171 47 167 48
              C 158 50 150 51 144 54
              C 134 60 126 68 116 70
              C 100 73 80 73 66 72
              C 64 78 63 84 61 86
              C 59 87 57 85 57 80
              C 55 85 53 86 51 86
              C 49 84 48 78 48 72
              C 38 72 26 70 20 58
              Z
            "
            className={isDrawing ? 'animate-cow-draw' : ''}
            fill={bodyFill}
            fillOpacity={bodyFillOpacity}
            stroke={strokeColor}
            strokeWidth={isFlagged ? "3.2" : "2.6"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Minimalist eye dot */}
          <circle cx="160" cy="36" r="1.6" fill={strokeColor} />

          {/* ================= COW 2: THERMAL LUNGS & HEAD FEVER OVERLAY ================= */}
          {showFeverLungs && (
            <g className="transition-all duration-300">
              {/* Lungs anatomical silhouette in ribcage */}
              <g
                transform={`translate(108, 54) scale(${lungPulse}) translate(-108, -54)`}
              >
                {/* Glowing fiery aura */}
                <ellipse
                  cx="108"
                  cy="54"
                  rx="18"
                  ry="12"
                  fill={`url(#lungGlow-${id})`}
                />
                {/* Detailed Bronchial / Lung Lobes */}
                <path
                  d="M 118 42 C 114 47 114 52 116 62 C 114 64 104 64 100 58 C 96 52 100 44 110 44 Z"
                  fill="#ff2200"
                  fillOpacity="0.8"
                  stroke="#ffdd00"
                  strokeWidth="1.2"
                />
                <path
                  d="M 118 42 C 120 47 122 52 121 62 C 123 64 128 64 130 58 C 132 52 128 44 120 44 Z"
                  fill="#ff4400"
                  fillOpacity="0.8"
                  stroke="#ffdd00"
                  strokeWidth="1.2"
                />
              </g>

              {/* Head & Muzzle Fever Heat Glow */}
              <ellipse
                cx="162"
                cy="38"
                rx="14"
                ry="10"
                fill={`url(#headFever-${id})`}
              />
              <circle
                cx="169"
                cy="44"
                r="4.5"
                fill="#ff1100"
                fillOpacity="0.9"
                className="animate-ping"
              />

              {/* Thermal Sweep Line */}
              <line
                x1={90 + ((walkPhase * 15) % 85)}
                y1="25"
                x2={90 + ((walkPhase * 15) % 85)}
                y2="75"
                stroke="#ff4444"
                strokeWidth="1"
                strokeDasharray="2 2"
                strokeOpacity="0.7"
              />
            </g>
          )}

          {/* ================= COW 3: MASTITIS UDDER INFLAMMATION ================= */}
          {showMastitisUdder && (
            <g className="transition-all duration-300">
              {/* Hot glowing aura over the udder */}
              <ellipse
                cx="56"
                cy="82"
                rx="14"
                ry="10"
                fill={`url(#udderGlow-${id})`}
              />
              {/* Swollen udder hotspot */}
              <path
                d="M 64 74 C 64 84 62 90 59 91 C 56 92 53 90 53 84 C 51 90 48 91 46 90 C 44 88 44 80 46 73 Z"
                fill="#ff0055"
                stroke="#ffdd00"
                strokeWidth="1.5"
              />
              {/* Concentric inflammation shockwaves */}
              <circle
                cx="56"
                cy="84"
                r={6 + udderPulse}
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeOpacity={1 - udderPulse / 20}
              />
              <circle
                cx="56"
                cy="84"
                r={10 + udderPulse}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="0.8"
                strokeOpacity={Math.max(0, 0.8 - udderPulse / 20)}
              />
            </g>
          )}
        </g>

        {/* ================= NEAR LIMBS (Drawn in front of body) ================= */}
        {/* Near Front Leg (FR) */}
        <g
          transform={`translate(0, ${bodyBobY}) rotate(${frAngle} ${pivotFR.x} ${pivotFR.y})`}
          className="transition-transform duration-75"
        >
          <path
            d="M 114 66 C 114 80 113 94 113 104 C 113 110 115 116 113 116 C 111 116 110 110 110 104 C 110 94 111 80 111 66 Z"
            fill={isFlagged ? '#dc2626' : strokeColor}
            fillOpacity={legFillOpacity}
            stroke={strokeColor}
            strokeWidth={isFlagged ? "3.0" : "2.5"}
            strokeLinecap="round"
          />
        </g>

        {/* Near Rear Leg (RR) - THE HURT LEG FOR COW 1! */}
        <g
          transform={`translate(0, ${bodyBobY}) rotate(${rrAngle} ${pivotRR.x} ${pivotRR.y})`}
          className="transition-transform duration-75"
        >
          <path
            d="M 36 60 C 32 72 26 84 26 94 C 26 104 30 110 30 116 C 28 116 24 108 24 94 C 24 84 30 72 34 60 Z"
            fill={isFlagged ? '#dc2626' : strokeColor}
            fillOpacity={legFillOpacity}
            stroke={strokeColor}
            strokeWidth={isFlagged ? "3.0" : "2.5"}
            strokeLinecap="round"
          />
        </g>


        {/* ================= COW 1: POSE SKELETON & LAMENESS TARGET ================= */}
        {showSkeleton && (
          <g className="transition-all duration-300">
            {/* 1. SKELETON CONNECTING BONES (Neon Cyan / Electric Blue) */}
            <g stroke="#00e5ff" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.85">
              {/* Spine & Head */}
              <line x1={snout.x} y1={snout.y} x2={eye.x} y2={eye.y} />
              <line x1={eye.x} y1={eye.y} x2={poll.x} y2={poll.y} />
              <line x1={poll.x} y1={poll.y} x2={withers.x} y2={withers.y} />
              <line x1={withers.x} y1={withers.y} x2={midSpine.x} y2={midSpine.y} />
              <line x1={midSpine.x} y1={midSpine.y} x2={hip.x} y2={hip.y} />
              <line x1={hip.x} y1={hip.y} x2={tailBase.x} y2={tailBase.y} />

              {/* Front Right Limb */}
              <line x1={withers.x} y1={withers.y} x2={pivotFR.x} y2={pivotFR.y + bodyBobY} />
              <line x1={pivotFR.x} y1={pivotFR.y + bodyBobY} x2={kneeFR.x} y2={kneeFR.y + bodyBobY} />
              <line x1={kneeFR.x} y1={kneeFR.y + bodyBobY} x2={hoofFR.x} y2={hoofFR.y + bodyBobY} />

              {/* Front Left Limb */}
              <line x1={pivotFL.x} y1={pivotFL.y + bodyBobY} x2={kneeFL.x} y2={kneeFL.y + bodyBobY} strokeOpacity="0.5" />
              <line x1={kneeFL.x} y1={kneeFL.y + bodyBobY} x2={hoofFL.x} y2={hoofFL.y + bodyBobY} strokeOpacity="0.5" />

              {/* Rear Left Limb */}
              <line x1={pivotRL.x} y1={pivotRL.y + bodyBobY} x2={hockRL.x} y2={hockRL.y + bodyBobY} strokeOpacity="0.5" />
              <line x1={hockRL.x} y1={hockRL.y + bodyBobY} x2={hoofRL.x} y2={hoofRL.y + bodyBobY} strokeOpacity="0.5" />

              {/* Rear Right Limb (Hurt) */}
              <line x1={hip.x} y1={hip.y} x2={pivotRR.x} y2={pivotRR.y + bodyBobY} />
              <line x1={pivotRR.x} y1={pivotRR.y + bodyBobY} x2={hockRR.x} y2={hockRR.y + bodyBobY} />
              <line x1={hockRR.x} y1={hockRR.y + bodyBobY} x2={hoofRR.x} y2={hoofRR.y + bodyBobY} stroke="#ff3b30" strokeWidth="2.2" />
            </g>

            {/* 2. SKELETON JOINT KEYPOINT DOTS */}
            <g fill="#00e5ff">
              <circle cx={snout.x} cy={snout.y} r="2.5" />
              <circle cx={eye.x} cy={eye.y} r="2.5" />
              <circle cx={poll.x} cy={poll.y} r="2.5" />
              <circle cx={withers.x} cy={withers.y} r="3" />
              <circle cx={midSpine.x} cy={midSpine.y} r="2.5" />
              <circle cx={hip.x} cy={hip.y} r="3" />
              <circle cx={tailBase.x} cy={tailBase.y} r="2" />

              <circle cx={pivotFR.x} cy={pivotFR.y + bodyBobY} r="2.5" />
              <circle cx={kneeFR.x} cy={kneeFR.y + bodyBobY} r="2.5" />
              <circle cx={hoofFR.x} cy={hoofFR.y + bodyBobY} r="2.5" />

              <circle cx={pivotRR.x} cy={pivotRR.y + bodyBobY} r="2.5" />
              <circle cx={hockRR.x} cy={hockRR.y + bodyBobY} r="2.5" />
            </g>

            {/* 3. PULSING RED TARGET CIRCLE ON THE HURT RIGHT HIND FOOT */}
            {isLimping && (
              <g transform={`translate(${hoofRR.x}, ${hoofRR.y + bodyBobY})`}>
                {/* Concentric shockwave rings */}
                <circle cx="0" cy="0" r="6" fill="#ef4444" fillOpacity="0.8" />
                <circle cx="0" cy="0" r="14" fill="none" stroke="#ef4444" strokeWidth="1.8" className="animate-ping" />
                <circle cx="0" cy="0" r="22" fill="none" stroke="#ef4444" strokeWidth="1" strokeDasharray="3 3" />
                
                {/* Crosshairs reticle */}
                <line x1="-16" y1="0" x2="16" y2="0" stroke="#ff3b30" strokeWidth="1.5" />
                <line x1="0" y1="-16" x2="0" y2="16" stroke="#ff3b30" strokeWidth="1.5" />
                
                {/* Micro focus label */}
                <text
                  x="20"
                  y="4"
                  fill="#ff3b30"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  RIGHT HIND [PAIN FOCUS]
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

export default Cow2D;
