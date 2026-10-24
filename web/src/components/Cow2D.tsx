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

// ----------------------------------------------------------------------------
// BOVINE LOCOMOTION KINEMATICS (Holstein Friesian Quadruped Walk)
// ----------------------------------------------------------------------------

interface Joint2D {
  x: number;
  y: number;
}

interface FrontLegJoints {
  shoulder: Joint2D;
  knee: Joint2D;
  fetlock: Joint2D;
  hoof: Joint2D;
}

interface RearLegJoints {
  hip: Joint2D;
  stifle: Joint2D;
  hock: Joint2D;
  fetlock: Joint2D;
  hoof: Joint2D;
}

// Front leg: flexes at carpus (knee) backward during swing, plants straight in stance
function calcFrontLeg(
  shoulder: Joint2D,
  phase: number,
  amp: number,
  isWalking: boolean,
  groundY: number = 118
): FrontLegJoints {
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);
  const swing = isWalking ? sinP * amp : 0;

  // Carpus (knee) lifts forward and folds lower leg backward during swing (sinP > 0)
  const kneeFlex = isWalking && sinP > 0 ? sinP * 20 : 0;
  const upperAngle = swing;
  const lowerAngle = swing - kneeFlex;

  const upperLen = 28;
  const lowerLen = 26;

  const uRad = (upperAngle * Math.PI) / 180;
  const lRad = (lowerAngle * Math.PI) / 180;

  const knee: Joint2D = {
    x: shoulder.x + Math.sin(uRad) * upperLen,
    y: shoulder.y + Math.cos(uRad) * upperLen,
  };

  const fetlock: Joint2D = {
    x: knee.x + Math.sin(lRad) * (lowerLen - 5),
    y: knee.y + Math.cos(lRad) * (lowerLen - 5),
  };

  let hoofY = groundY;
  let hoofX = knee.x + Math.sin(lRad) * lowerLen;

  if (isWalking && sinP > 0) {
    // Smooth parabolic ground clearance during swing
    hoofY = groundY - sinP * 6.5;
  }

  const hoof: Joint2D = { x: hoofX, y: hoofY };
  return { shoulder, knee, fetlock, hoof };
}

// Rear leg: backward-pointing hock (tarsus), folds forward/upward during swing
function calcRearLeg(
  hip: Joint2D,
  phase: number,
  amp: number,
  isWalking: boolean,
  isHurt: boolean = false,
  groundY: number = 118
): RearLegJoints {
  const sinP = Math.sin(phase);
  let swing = isWalking ? sinP * amp : 0;

  if (isHurt) {
    // Truncated, guarded stride for injured right hind limb
    swing = isWalking ? (sinP * amp * 0.42 - 2.5) : 0;
  }

  // Hock flexion folds cannon bone forward/upward
  const hockFlex = isWalking && sinP > 0 ? sinP * (isHurt ? 6 : 18) : 0;
  const thighAngle = -4 + swing;
  const shankAngle = 6 + swing - hockFlex;

  const thighLen = 33;
  const shankLen = 29;

  const tRad = (thighAngle * Math.PI) / 180;
  const sRad = (shankAngle * Math.PI) / 180;

  // Stifle (anterior knee of cow hindlimb)
  const stifle: Joint2D = {
    x: hip.x + 2 + Math.sin(tRad) * 14,
    y: hip.y + Math.cos(tRad) * 14,
  };

  // Hock: prominent backward calcaneus spur
  const hock: Joint2D = {
    x: hip.x + Math.sin(tRad) * thighLen - 3.2,
    y: hip.y + Math.cos(tRad) * thighLen,
  };

  let hoofY = groundY;
  let hoofX = hock.x + Math.sin(sRad) * shankLen + 2.5;

  if (isWalking && sinP > 0) {
    // Hurt foot lifts less, dragging or tenderly clearing
    hoofY = groundY - sinP * (isHurt ? 2.5 : 6.0);
  }

  const fetlock: Joint2D = {
    x: hock.x + Math.sin(sRad) * (shankLen - 5) + 2.0,
    y: hoofY - 5.5,
  };

  const hoof: Joint2D = { x: hoofX, y: hoofY };
  return { hip, stifle, hock, fetlock, hoof };
}

// ----------------------------------------------------------------------------
// ANATOMICAL LEG CONTOUR GENERATION
// ----------------------------------------------------------------------------

function drawFrontLegContour(shoulder: Joint2D, knee: Joint2D, hoof: Joint2D): string {
  const toeX = hoof.x + 4.2;
  const heelX = hoof.x - 3.2;
  const fetlockY = hoof.y - 6.0;

  return `
    M ${shoulder.x - 5.5} ${shoulder.y}
    C ${shoulder.x - 5.0} ${shoulder.y + 10}, ${knee.x - 3.8} ${knee.y - 8}, ${knee.x - 3.2} ${knee.y}
    C ${knee.x - 2.8} ${knee.y + 8}, ${heelX + 0.4} ${fetlockY - 4}, ${heelX + 0.2} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 5}, ${knee.x + 3.2} ${knee.y + 8}, ${knee.x + 3.6} ${knee.y}
    C ${knee.x + 4.0} ${knee.y - 8}, ${shoulder.x + 5.5} ${shoulder.y + 12}, ${shoulder.x + 5.5} ${shoulder.y}
    Z
  `;
}

function drawRearLegContour(hip: Joint2D, hock: Joint2D, hoof: Joint2D): string {
  const toeX = hoof.x + 4.2;
  const heelX = hoof.x - 3.2;
  const fetlockY = hoof.y - 6.0;
  const hockTipX = hock.x - 5.0;
  const hockFrontX = hock.x + 3.0;

  return `
    M ${hip.x - 6.5} ${hip.y}
    C ${hip.x - 7.5} ${hip.y + 12}, ${hockTipX - 1.4} ${hock.y - 12}, ${hockTipX} ${hock.y}
    C ${hockTipX + 0.8} ${hock.y + 8}, ${heelX + 0.5} ${fetlockY - 5}, ${heelX + 0.3} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 5}, ${hockFrontX} ${hock.y + 8}, ${hockFrontX} ${hock.y}
    C ${hockFrontX} ${hock.y - 10}, ${hip.x + 7.5} ${hip.y + 16}, ${hip.x + 7.0} ${hip.y}
    Z
  `;
}

// ----------------------------------------------------------------------------
// COMPONENT
// ----------------------------------------------------------------------------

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
  // Gait phases: FL (0), RL (PI/2), FR (PI), RR (3PI/2)
  const baseAmp = isWalking ? 13.5 : 0;
  const flPhase = walkPhase;
  const rlPhase = walkPhase + Math.PI * 0.5;
  const frPhase = walkPhase + Math.PI;
  const rrPhase = walkPhase + Math.PI * 1.5;

  // Bovine locomotion kinematics & smooth lameness weighting
  // In bovine lameness, the head jerks upward and hip hitches when the lame leg bears weight
  const limpBob = isLimping && isWalking ? Math.sin(rrPhase) * 3.4 : 0;
  const limpHead = isLimping && isWalking ? Math.sin(rrPhase + 0.4) * 3.2 : 0;

  const bodyBobY = (Math.sin(walkPhase * 2) * (isWalking ? 1.5 : 0)) + limpBob;
  const headTilt = (Math.sin(walkPhase * 2 + 0.2) * (isWalking ? 1.2 : 0)) + limpHead;
  const tailSway = Math.sin(walkPhase * 1.2) * (isWalking ? 3.6 : 0);

  const rrAmp = isLimping && isWalking ? 5.5 : baseAmp;

  // Joint Anchors (attached to cow anatomy)
  const pivotFR: Joint2D = { x: 122, y: 64 + bodyBobY };
  const pivotFL: Joint2D = { x: 129, y: 62 + bodyBobY };
  const pivotRR: Joint2D = { x: 46, y: 58 + bodyBobY };
  const pivotRL: Joint2D = { x: 53, y: 56 + bodyBobY };

  // Calculate leg articulations
  const legFR = calcFrontLeg(pivotFR, frPhase, baseAmp, isWalking);
  const legFL = calcFrontLeg(pivotFL, flPhase, baseAmp, isWalking);
  const legRR = calcRearLeg(pivotRR, rrPhase, rrAmp, isWalking, isLimping);
  const legRL = calcRearLeg(pivotRL, rlPhase, baseAmp, isWalking, false);

  const pathFR = drawFrontLegContour(legFR.shoulder, legFR.knee, legFR.hoof);
  const pathFL = drawFrontLegContour(legFL.shoulder, legFL.knee, legFL.hoof);
  const pathRR = drawRearLegContour(legRR.hip, legRR.hock, legRR.hoof);
  const pathRL = drawRearLegContour(legRL.hip, legRL.hock, legRL.hoof);

  // Anatomical Pose Estimation Keypoints (Russello 17 / Bovine Pose Schema)
  const snout: Joint2D = { x: 180, y: 46 + bodyBobY + headTilt };
  const nostril: Joint2D = { x: 177, y: 44 + bodyBobY + headTilt };
  const eye: Joint2D = { x: 165, y: 33 + bodyBobY + headTilt };
  const poll: Joint2D = { x: 154, y: 24 + bodyBobY + headTilt };
  const earTip: Joint2D = { x: 142, y: 28 + bodyBobY + headTilt };
  const throat: Joint2D = { x: 151, y: 52 + bodyBobY + headTilt };
  const withers: Joint2D = { x: 124, y: 31 + bodyBobY };
  const midSpine: Joint2D = { x: 86, y: 34 + bodyBobY };
  const hip: Joint2D = { x: 48, y: 29 + bodyBobY };
  const pinBone: Joint2D = { x: 26, y: 37 + bodyBobY };
  const tailBase: Joint2D = { x: 24, y: 39 + bodyBobY };

  // Styling & Theme (High-tech cybernetic dairy aesthetic)
  const isAlertState = isFlagged || isAlert;
  const strokeColor = isAlertState ? '#ff3b30' : '#f8fafc';
  const bodyBaseFill = isAlertState ? '#dc2626' : '#ffffff';
  const bodyBaseOpacity = isAlertState ? 0.38 : 0.88;
  const patchFill = isAlertState ? '#2a060e' : '#090d16';
  const patchOpacity = isAlertState ? 0.95 : 0.92;
  const patchEdgeColor = isAlertState ? '#ef4444' : '#38bdf8';
  const patchEdgeOpacity = isAlertState ? 0.65 : 0.22;
  const filterGlow = isAlertState
    ? 'drop-shadow(0 0 14px rgba(239,68,68,0.85))'
    : 'drop-shadow(0 0 5px rgba(255,255,255,0.35))';

  // Respiratory pulse for Cow 2 (Fever & Lungs)
  const lungPulse = showFeverLungs ? 1 + Math.sin(walkPhase * 3.2) * 0.08 : 1;
  const feverWave = showFeverLungs ? (walkPhase * 16) % 36 : 0;

  // Mastitis pulse for Cow 3
  const udderPulse = showMastitisUdder ? (walkPhase * 14) % 24 : 0;

  // Authentic Holstein Friesian Dairy Cow Silhouette
  // Characterized by: refined dairy head, sloping poll, withers rise, deep dairy wedge belly,
  // prominent hook and pin bones, well-balanced udder with 4 distinct teats
  const bodyContour = `
    M 26 37
    C 32 32, 40 29.5, 48 29
    C 66 30.5, 86 33.5, 106 33.5
    C 114 33.5, 118 31, 124 31
    C 134 30.5, 144 26, 154 24
    C 158 23.5, 161 24.8, 165 28
    C 171 33, 176 38.5, 180 43
    C 182 45.5, 182 48.5, 178 50
    C 175 51.2, 171 52, 167 52
    C 161 51.5, 155 53, 150 56
    C 142 61, 135 66, 127 69
    C 120 71.5, 114 72.5, 108 72.5
    C 96 77, 82 78.5, 70 76.5
    C 66 76, 64 74.5, 63 73.5
    C 63 78, 62 83.5, 59 84.5
    C 59 87, 58 89.5, 57 89.5
    C 56 89.5, 55 87, 55 84.8
    C 53.5 85.2, 51.5 85.2, 50 84.8
    C 50 87, 49 89.5, 48 89.5
    C 47 89.5, 46 87, 46 84.2
    C 42 82.2, 40 76.5, 39 71
    C 37 65.5, 35 60.5, 32 54
    C 28 46, 26 41.5, 26 37
    Z
  `;

  // Udder hotspot contour for Cow 3 Mastitis Overlay
  const udderHotspotContour = `
    M 63 73.5
    C 63 78, 62 83.5, 59 84.5
    C 59 87, 58 89.5, 57 89.5
    C 56 89.5, 55 87, 55 84.8
    C 53.5 85.2, 51.5 85.2, 50 84.8
    C 50 87, 49 89.5, 48 89.5
    C 47 89.5, 46 87, 46 84.2
    C 42 82.2, 40 76.5, 39 71
    Z
  `;

  return (
    <div
      className={`relative w-full h-full select-none pointer-events-none transition-all duration-300 ${className}`}
      style={style}
    >
      {/* ================= 1. FLOATING BARS / HUD LABELS ================= */}
      {/* A. Bounding Box & AI Target Bracket */}
      {isFlagged && (
        <div className="absolute -inset-3 border border-red-500/80 rounded-lg pointer-events-none animate-pulse">
          {/* Tech Corner Brackets */}
          <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-red-400" />
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-red-400" />
          <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-red-400" />
          <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-red-400" />

          {/* Top Detection Tag */}
          <div className="absolute -top-5 left-0 flex items-center gap-1.5 bg-red-950/90 border border-red-500/80 px-2 py-0.5 rounded text-[10px] font-mono text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.6)]">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
            <span className="font-bold">COW #{cowTag}</span>
            <span className="text-red-400/80">· CONF: 98.6%</span>
          </div>
        </div>
      )}

      {/* B. Detailed Zoom Alert Banner (When zoomed in) */}
      {alertTitle && (
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-84 bg-[#0a0a0c]/95 border border-red-500/90 rounded-xl p-2.5 shadow-[0_8px_30px_rgba(239,68,68,0.45)] backdrop-blur-md z-40 text-left">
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

      {/* ================= 2. THE 2D COW VECTOR GRAPHIC ================= */}
      <svg
        viewBox="0 0 200 135"
        className="w-full h-full overflow-visible"
        style={{ filter: filterGlow }}
      >
        <defs>
          {/* Lungs Gradient */}
          <radialGradient id={`lungGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffff00" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#ff5500" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#dc2626" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0.0" />
          </radialGradient>

          {/* Head Fever Glow */}
          <radialGradient id={`headFever-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff2200" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#ff6600" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ff0000" stopOpacity="0.0" />
          </radialGradient>

          {/* Mastitis Udder Glow */}
          <radialGradient id={`udderGlow-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff0066" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#f43f5e" stopOpacity="0.75" />
            <stop offset="80%" stopColor="#e11d48" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#be123c" stopOpacity="0.0" />
          </radialGradient>

          {/* Clip path conforming exactly to the Holstein body */}
          <clipPath id={`cowClip-${id}`}>
            <path d={bodyContour} />
          </clipPath>

          {/* Leg dark hoof gradient */}
          <linearGradient id={`hoofGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* ================= FAR LIMBS (Drawn behind body with lower opacity) ================= */}
        <g>
          {/* Far Front Leg (FL) */}
          <path
            d={pathFL}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.25 : 0.4}
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeOpacity={0.45}
            strokeLinejoin="round"
          />
          {/* Far Front Hoof Cap */}
          <rect
            x={legFL.hoof.x - 3.2}
            y={legFL.hoof.y - 4}
            width="7.4"
            height="4"
            rx="1"
            fill={`url(#hoofGrad-${id})`}
            opacity="0.6"
          />

          {/* Far Rear Leg (RL) */}
          <path
            d={pathRL}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.25 : 0.4}
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeOpacity={0.45}
            strokeLinejoin="round"
          />
          {/* Far Rear Hoof Cap */}
          <rect
            x={legRL.hoof.x - 3.2}
            y={legRL.hoof.y - 4}
            width="7.4"
            height="4"
            rx="1"
            fill={`url(#hoofGrad-${id})`}
            opacity="0.6"
          />
        </g>

        {/* ================= NEAR LIMBS ================= */}
        <g>
          {/* Near Front Leg (FR) */}
          <path
            d={pathFR}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.35 : 0.85}
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.6' : '2.0'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.95}
          />
          {/* Near Front Hoof Cap */}
          <rect
            x={legFR.hoof.x - 3.2}
            y={legFR.hoof.y - 4.5}
            width="7.4"
            height="4.5"
            rx="1"
            fill={`url(#hoofGrad-${id})`}
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeOpacity="0.8"
          />

          {/* Near Rear Leg (RR) - INJURED LIMB FOR COW 1 */}
          <path
            d={pathRR}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.35 : 0.85}
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.6' : '2.0'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.95}
          />
          {/* Near Rear Hoof Cap */}
          <rect
            x={legRR.hoof.x - 3.2}
            y={legRR.hoof.y - 4.5}
            width="7.4"
            height="4.5"
            rx="1"
            fill={`url(#hoofGrad-${id})`}
            stroke={isLimping ? '#ef4444' : strokeColor}
            strokeWidth={isLimping ? '1.4' : '0.8'}
            strokeOpacity="0.9"
          />
        </g>

        {/* ================= MAIN COW TORSO, HEAD, UDDER, TAIL ================= */}
        <g transform={`translate(0, ${bodyBobY})`}>
          {/* Body Base Coat + Holstein Friesian Pied Markings (Clipped to body) */}
          <g clipPath={`url(#cowClip-${id})`}>
            {/* Base Coat: Pristine white dairy fur (or red warning glow) */}
            <rect
              x="0"
              y="0"
              width="200"
              height="135"
              fill={bodyBaseFill}
              fillOpacity={bodyBaseOpacity}
            />

            {/* A. Large Mid-Rib Holstein Saddle Patch */}
            <path
              d="M 68 31 C 72 40, 66 50, 74 59 C 80 66, 88 67, 93 60 C 98 53, 104 62, 108 57 C 112 50, 110 36, 106 32 C 94 32, 80 31.5, 68 31 Z"
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />
            {/* B. Hip / Rump Patch */}
            <path
              d="M 26 37 C 31 35, 40 30.5, 47 30 C 45 41, 37 47, 41 56 C 36 60, 29 55, 27 48 C 25 42, 25 39, 26 37 Z"
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />
            {/* C. Shoulder / Neck Patch */}
            <path
              d="M 119 31 C 123 40, 128 49, 132 56 C 138 54, 145 48, 141 39 C 138 34, 131 30.5, 125 30.5 Z"
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />
            {/* D. Crown / Eye Patch */}
            <path
              d="M 152 24 C 156 30, 161 35, 164 32 C 165 27, 160 24, 154 24 Z"
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />

            {/* Subtle Milk Vein (Tĩnh mạch sữa nổi đặc trưng ở thành bụng bò sữa cao sản) */}
            <path
              d="M 64 74 C 76 75, 88 74, 98 71 C 108 68, 118 67, 124 64"
              fill="none"
              stroke={isAlertState ? '#f87171' : '#38bdf8'}
              strokeWidth="0.8"
              strokeOpacity="0.4"
              strokeDasharray="4 2"
            />
          </g>

          {/* Body Continuous Outer Contour */}
          <path
            d={bodyContour}
            pathLength={650}
            className={isDrawing ? 'animate-cow-draw' : ''}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.8' : '2.2'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Tail (Swishing gently with locomotion) */}
          <path
            d={`M 25 39 C 23 55, 23 73, ${24 + tailSway} 88`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeLinecap="round"
          />
          {/* Tail Brush Switch (Chùm lông chóp đuôi mềm mại) */}
          <path
            d={`M ${24 + tailSway} 88 C ${21 + tailSway} 93, ${20 + tailSway} 101, ${24 + tailSway} 105 C ${28 + tailSway} 101, ${27 + tailSway} 93, ${24 + tailSway} 88 Z`}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={0.88}
            stroke={strokeColor}
            strokeWidth="1.2"
          />

          {/* Lateral Dairy Cow Ear (Tai bò sữa vểnh ngang thanh thoát) */}
          <path
            d="M 153 25 C 146 22.5, 138 24, 136 27.5 C 138 31, 145 30.5, 151 28.5 Z"
            fill={isAlertState ? '#dc2626' : patchFill}
            fillOpacity={isAlertState ? 0.8 : 0.95}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
          {/* Inner ear pink highlight */}
          <path
            d="M 150 26 C 145 24, 140 25, 139 27 C 140 28.5, 145 28, 149 27 Z"
            fill={isAlertState ? '#ef4444' : '#fda4af'}
            fillOpacity={0.5}
          />

          {/* Expressive Eye & Brow */}
          <ellipse cx="165" cy="33.5" rx="2.5" ry="1.8" fill={strokeColor} />
          <ellipse cx="165.6" cy="33.5" rx="1.6" ry="1.2" fill="#030712" />
          <circle cx="166.2" cy="32.8" r="0.6" fill="#ffffff" />
          <path
            d="M 162 31 C 165 30, 168 31, 170 32.5"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Nostril & Muzzle Line */}
          <path
            d="M 176 45.5 C 177 46, 176.5 47.5, 175 47.5"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Subtle Shoulder Blade Crease */}
          <path
            d="M 124 34 C 126 44, 127 54, 124 63"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeDasharray="3 2"
            strokeOpacity="0.3"
          />

          {/* ================= COW 2: THERMAL LUNGS & FEVER OVERLAY ================= */}
          {showFeverLungs && (
            <g className="transition-all duration-300">
              {/* Lungs anatomical silhouette in ribcage */}
              <g
                transform={`translate(104, 53) scale(${lungPulse}) translate(-104, -53)`}
              >
                {/* Glowing thermal aura */}
                <ellipse
                  cx="104"
                  cy="53"
                  rx="20"
                  ry="14"
                  fill={`url(#lungGlow-${id})`}
                />
                {/* Trachea (Khí quản) */}
                <path
                  d="M 132 46 C 124 47, 116 48, 112 50"
                  fill="none"
                  stroke="#ffea00"
                  strokeWidth="2.0"
                  strokeLinecap="round"
                />
                {/* Left Lung Lobe */}
                <path
                  d="M 112 42 C 108 46, 107 51, 109 61 C 107 63, 98 63, 95 57 C 92 51, 95 44, 105 44 Z"
                  fill="#ff2200"
                  fillOpacity="0.88"
                  stroke="#ffea00"
                  strokeWidth="1.2"
                />
                {/* Right Lung Lobe */}
                <path
                  d="M 112 42 C 114 46, 116 51, 115 61 C 117 63, 122 63, 124 57 C 126 51, 123 44, 115 44 Z"
                  fill="#ff4400"
                  fillOpacity="0.88"
                  stroke="#ffea00"
                  strokeWidth="1.2"
                />
                {/* Bronchial Tree Branches */}
                <path
                  d="M 112 46 L 112 54 M 112 50 L 102 54 M 112 50 L 118 54 M 102 54 L 98 57 M 118 54 L 122 57"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>

              {/* Head & Muzzle Fever Heat Glow */}
              <ellipse
                cx="168"
                cy="39"
                rx="16"
                ry="12"
                fill={`url(#headFever-${id})`}
              />
              <circle
                cx="176"
                cy="46"
                r="4.5"
                fill="#ff2200"
                fillOpacity="0.9"
                className="animate-ping"
              />

              {/* Thermal Wave Rings around head */}
              <circle
                cx="168"
                cy="39"
                r={10 + feverWave}
                fill="none"
                stroke="#ff3b30"
                strokeWidth="1.0"
                strokeOpacity={Math.max(0, 0.8 - feverWave / 36)}
              />

              {/* Thermal Sweep Scan Line */}
              <line
                x1={86 + ((walkPhase * 16) % 90)}
                y1="22"
                x2={86 + ((walkPhase * 16) % 90)}
                y2="76"
                stroke="#ff3b30"
                strokeWidth="1.2"
                strokeDasharray="2 2"
                strokeOpacity="0.75"
              />
            </g>
          )}

          {/* ================= COW 3: CLINICAL MASTITIS UDDER INFLAMMATION ================= */}
          {showMastitisUdder && (
            <g className="transition-all duration-300">
              {/* Hot glowing aura over the udder */}
              <ellipse
                cx="53"
                cy="80"
                rx="16"
                ry="12"
                fill={`url(#udderGlow-${id})`}
              />
              {/* Swollen udder quarter hotspot */}
              <path
                d={udderHotspotContour}
                fill="#ff0066"
                fillOpacity="0.9"
                stroke="#ffea00"
                strokeWidth="1.5"
              />
              {/* Concentric inflammation shockwaves */}
              <circle
                cx="53"
                cy="82"
                r={6 + udderPulse}
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.2"
                strokeOpacity={1 - udderPulse / 24}
              />
              <circle
                cx="53"
                cy="82"
                r={12 + udderPulse}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="0.9"
                strokeOpacity={Math.max(0, 0.85 - udderPulse / 24)}
              />
            </g>
          )}
        </g>

        {/* ================= COW 1: POSE SKELETON & LAMENESS TARGET ================= */}
        {showSkeleton && (
          <g className="transition-all duration-300">
            {/* A. Skeleton Connecting Bones (Neon Cyan / Electric Blue) */}
            <g
              stroke="#00f0ff"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.85"
            >
              {/* Spine & Head Chain */}
              <line x1={snout.x} y1={snout.y} x2={nostril.x} y2={nostril.y} />
              <line x1={nostril.x} y1={nostril.y} x2={eye.x} y2={eye.y} />
              <line x1={eye.x} y1={eye.y} x2={poll.x} y2={poll.y} />
              <line x1={poll.x} y1={poll.y} x2={earTip.x} y2={earTip.y} />
              <line x1={poll.x} y1={poll.y} x2={throat.x} y2={throat.y} />
              <line x1={poll.x} y1={poll.y} x2={withers.x} y2={withers.y} />
              <line x1={throat.x} y1={throat.y} x2={withers.x} y2={withers.y} />
              <line x1={withers.x} y1={withers.y} x2={midSpine.x} y2={midSpine.y} />
              <line x1={midSpine.x} y1={midSpine.y} x2={hip.x} y2={hip.y} />
              <line x1={hip.x} y1={hip.y} x2={pinBone.x} y2={pinBone.y} />
              <line x1={pinBone.x} y1={pinBone.y} x2={tailBase.x} y2={tailBase.y} />
              <line
                x1={tailBase.x}
                y1={tailBase.y}
                x2={24 + tailSway}
                y2={96 + bodyBobY}
              />

              {/* Front Right Limb (Near) */}
              <line
                x1={withers.x}
                y1={withers.y}
                x2={legFR.shoulder.x}
                y2={legFR.shoulder.y}
              />
              <line
                x1={legFR.shoulder.x}
                y1={legFR.shoulder.y}
                x2={legFR.knee.x}
                y2={legFR.knee.y}
              />
              <line
                x1={legFR.knee.x}
                y1={legFR.knee.y}
                x2={legFR.fetlock.x}
                y2={legFR.fetlock.y}
              />
              <line
                x1={legFR.fetlock.x}
                y1={legFR.fetlock.y}
                x2={legFR.hoof.x}
                y2={legFR.hoof.y}
              />

              {/* Front Left Limb (Far) */}
              <line
                x1={withers.x}
                y1={withers.y}
                x2={legFL.shoulder.x}
                y2={legFL.shoulder.y}
                strokeOpacity="0.4"
              />
              <line
                x1={legFL.shoulder.x}
                y1={legFL.shoulder.y}
                x2={legFL.knee.x}
                y2={legFL.knee.y}
                strokeOpacity="0.4"
              />
              <line
                x1={legFL.knee.x}
                y1={legFL.knee.y}
                x2={legFL.hoof.x}
                y2={legFL.hoof.y}
                strokeOpacity="0.4"
              />

              {/* Rear Left Limb (Far) */}
              <line
                x1={hip.x}
                y1={hip.y}
                x2={legRL.hip.x}
                y2={legRL.hip.y}
                strokeOpacity="0.4"
              />
              <line
                x1={legRL.hip.x}
                y1={legRL.hip.y}
                x2={legRL.hock.x}
                y2={legRL.hock.y}
                strokeOpacity="0.4"
              />
              <line
                x1={legRL.hock.x}
                y1={legRL.hock.y}
                x2={legRL.hoof.x}
                y2={legRL.hoof.y}
                strokeOpacity="0.4"
              />

              {/* Rear Right Limb (Near - Hurt Leg!) */}
              <line
                x1={hip.x}
                y1={hip.y}
                x2={legRR.hip.x}
                y2={legRR.hip.y}
              />
              <line
                x1={legRR.hip.x}
                y1={legRR.hip.y}
                x2={legRR.stifle.x}
                y2={legRR.stifle.y}
              />
              <line
                x1={legRR.stifle.x}
                y1={legRR.stifle.y}
                x2={legRR.hock.x}
                y2={legRR.hock.y}
              />
              <line
                x1={legRR.hock.x}
                y1={legRR.hock.y}
                x2={legRR.fetlock.x}
                y2={legRR.fetlock.y}
                stroke="#ff3b30"
                strokeWidth="2.4"
              />
              <line
                x1={legRR.fetlock.x}
                y1={legRR.fetlock.y}
                x2={legRR.hoof.x}
                y2={legRR.hoof.y}
                stroke="#ff3b30"
                strokeWidth="2.4"
              />
            </g>

            {/* B. Skeleton Joint Keypoint Nodes */}
            <g fill="#00f0ff">
              <circle cx={snout.x} cy={snout.y} r="2.2" />
              <circle cx={nostril.x} cy={nostril.y} r="2.0" />
              <circle cx={eye.x} cy={eye.y} r="2.2" />
              <circle cx={poll.x} cy={poll.y} r="2.4" />
              <circle cx={earTip.x} cy={earTip.y} r="2.0" />
              <circle cx={throat.x} cy={throat.y} r="2.0" />
              <circle cx={withers.x} cy={withers.y} r="2.8" />
              <circle cx={midSpine.x} cy={midSpine.y} r="2.4" />
              <circle cx={hip.x} cy={hip.y} r="2.8" />
              <circle cx={pinBone.x} cy={pinBone.y} r="2.4" />

              {/* Front Right Keypoints */}
              <circle cx={legFR.shoulder.x} cy={legFR.shoulder.y} r="2.2" />
              <circle cx={legFR.knee.x} cy={legFR.knee.y} r="2.2" />
              <circle cx={legFR.fetlock.x} cy={legFR.fetlock.y} r="2.0" />
              <circle cx={legFR.hoof.x} cy={legFR.hoof.y} r="2.2" />

              {/* Rear Right Keypoints (Hurt leg with highlighted red hoof node!) */}
              <circle cx={legRR.hip.x} cy={legRR.hip.y} r="2.2" />
              <circle cx={legRR.stifle.x} cy={legRR.stifle.y} r="2.0" />
              <circle cx={legRR.hock.x} cy={legRR.hock.y} r="2.4" />
              <circle cx={legRR.fetlock.x} cy={legRR.fetlock.y} r="2.2" fill="#ff3b30" />
              <circle cx={legRR.hoof.x} cy={legRR.hoof.y} r="2.8" fill="#ff3b30" />
            </g>

            {/* C. Pulsing Red Target Circle on Hurt Right Hind Foot */}
            {isLimping && (
              <g transform={`translate(${legRR.hoof.x}, ${legRR.hoof.y})`}>
                <circle cx="0" cy="0" r="5" fill="#ef4444" fillOpacity="0.8" />
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.8"
                  className="animate-ping"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="22"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />

                {/* Reticle Crosshairs */}
                <line
                  x1="-16"
                  y1="0"
                  x2="16"
                  y2="0"
                  stroke="#ff3b30"
                  strokeWidth="1.5"
                />
                <line
                  x1="0"
                  y1="-16"
                  x2="0"
                  y2="16"
                  stroke="#ff3b30"
                  strokeWidth="1.5"
                />

                {/* Telemetry Label */}
                <text
                  x="20"
                  y="4"
                  fill="#ff3b30"
                  fontSize="8"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  RIGHT HIND [PAIN DETECTED]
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
