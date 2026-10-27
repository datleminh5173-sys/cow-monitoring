export const REAL_COW_OUTLINE = "M 196.8 15.0 L 190.9 13.0 L 180.0 14.1 L 168.6 5.8 L 153.6 9.8 L 143.0 2.6 L 140.7 11.2 L 111.6 9.8 L 69.0 14.4 L 14.4 14.4 L 5.9 27.6 L 6.5 58.4 L 2.9 78.6 L 3.8 97.9 L 7.3 103.0 L 12.0 128.1 L 18.2 131.3 L 24.1 129.0 L 22.6 125.2 L 25.8 120.9 L 25.3 110.5 L 32.3 95.3 L 41.7 98.4 L 44.1 93.3 L 47.0 93.0 L 48.8 95.9 L 49.6 91.0 L 52.6 89.5 L 73.1 92.7 L 101.6 83.5 L 104.3 84.6 L 109.5 111.1 L 109.3 120.9 L 106.6 123.5 L 108.4 126.7 L 116.6 126.1 L 117.8 122.6 L 116.0 115.4 L 119.8 104.8 L 120.7 87.8 L 126.6 91.2 L 130.7 123.5 L 135.4 123.2 L 137.4 120.3 L 136.3 110.2 L 139.2 88.7 L 151.5 73.7 L 161.2 53.3 L 171.5 52.7 L 178.6 48.9 L 177.1 38.9 L 180.0 25.9 L 189.7 27.6 Z";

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
  renderMode?: 'photo' | 'vector';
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

// Front leg: flexes at carpus (knee) forward/backward during swing, plants straight in stance
function calcFrontLeg(
  shoulder: Joint2D,
  phase: number,
  amp: number,
  isWalking: boolean,
  standHoofX?: number,
  groundY: number = 118
): FrontLegJoints {
  const sinP = Math.sin(phase);
  const swing = isWalking ? sinP * amp : 0;

  // Carpus (knee) lifts forward and folds lower leg backward during swing (sinP > 0)
  const kneeFlex = isWalking && sinP > 0 ? sinP * 18 : 0;
  const upperAngle = swing;
  const lowerAngle = swing - kneeFlex;

  const upperLen = 24;
  const lowerLen = 30;

  const uRad = (upperAngle * Math.PI) / 180;
  const lRad = (lowerAngle * Math.PI) / 180;

  const knee: Joint2D = {
    x: shoulder.x + Math.sin(uRad) * upperLen,
    y: shoulder.y + Math.cos(uRad) * upperLen,
  };

  const fetlock: Joint2D = {
    x: knee.x + Math.sin(lRad) * (lowerLen - 8),
    y: knee.y + Math.cos(lRad) * (lowerLen - 8),
  };

  let hoofY = groundY;
  let hoofX = knee.x + Math.sin(lRad) * lowerLen;

  if (isWalking && sinP > 0) {
    // Parabolic ground clearance during swing
    hoofY = groundY - sinP * 6.5;
  } else if (!isWalking && standHoofX !== undefined) {
    hoofX = standHoofX;
  }

  const hoof: Joint2D = { x: hoofX, y: hoofY };
  return { shoulder, knee, fetlock, hoof };
}

// Rear leg: authentic bovine hindlimb with backward-pointing hock (~140° angle)
function calcRearLeg(
  hip: Joint2D,
  phase: number,
  amp: number,
  isWalking: boolean,
  isHurt: boolean = false,
  standOffset?: { stifleX: number; hockX: number; hoofX: number },
  groundY: number = 118
): RearLegJoints {
  const sinP = Math.sin(phase);
  let swing = isWalking ? sinP * amp : 0;

  if (isHurt) {
    // Truncated, guarded stride for injured right hind limb
    swing = isWalking ? sinP * amp * 0.4 - 2.0 : 0;
  }

  // Hock flexion folds cannon bone forward/upward during swing
  const hockFlex = isWalking && sinP > 0 ? sinP * (isHurt ? 6 : 18) : 0;

  // Natural bovine hind leg angles:
  // Femur slopes down-forward from hip to stifle (~15° forward)
  // Tibia/gaskin slopes down-backward to the prominent hock (~25° backward)
  // Cannon bone slopes slightly down-forward from hock to hoof (~8° forward)
  const thighAngle = 15 + swing * 0.7;
  const shankAngle = -25 + swing * 0.5;
  const cannonAngle = 8 + swing - hockFlex;

  const femurLen = 19;
  const tibiaLen = 22;
  const cannonLen = 31;

  const fRad = (thighAngle * Math.PI) / 180;
  const tRad = (shankAngle * Math.PI) / 180;
  const cRad = (cannonAngle * Math.PI) / 180;

  let stifle: Joint2D = {
    x: hip.x + Math.sin(fRad) * femurLen,
    y: hip.y + Math.cos(fRad) * femurLen,
  };

  let hock: Joint2D = {
    x: stifle.x + Math.sin(tRad) * tibiaLen - 4.0,
    y: stifle.y + Math.cos(tRad) * tibiaLen,
  };

  let hoofY = groundY;
  let hoofX = hock.x + Math.sin(cRad) * cannonLen + 3.0;

  if (isWalking && sinP > 0) {
    // Hurt foot lifts less, tenderly clearing ground
    hoofY = groundY - sinP * (isHurt ? 2.5 : 6.5);
  } else if (!isWalking && standOffset) {
    stifle.x = standOffset.stifleX;
    hock.x = standOffset.hockX;
    hoofX = standOffset.hoofX;
  }

  const fetlock: Joint2D = {
    x: hock.x + Math.sin(cRad) * (cannonLen - 7) + 2.5,
    y: hoofY - 6.0,
  };

  const hoof: Joint2D = { x: hoofX, y: hoofY };
  return { hip, stifle, hock, fetlock, hoof };
}

// ----------------------------------------------------------------------------
// ANATOMICAL LEG CONTOUR GENERATION (Muscular form & Seamless torso connection)
// ----------------------------------------------------------------------------

function getFrontLegPaths(
  shoulder: Joint2D,
  knee: Joint2D,
  fetlock: Joint2D,
  hoof: Joint2D
) {
  const toeX = hoof.x + 4.5;
  const heelX = hoof.x - 3.5;
  const fetlockY = hoof.y - 6.0;

  // Closed path for solid fill
  const fillPath = `
    M ${shoulder.x - 5.5} ${shoulder.y}
    C ${shoulder.x - 5.0} ${shoulder.y + 10}, ${knee.x - 4.0} ${knee.y - 8}, ${knee.x - 3.5} ${knee.y}
    C ${knee.x - 3.0} ${knee.y + 8}, ${heelX + 0.5} ${fetlockY - 4}, ${heelX + 0.2} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 4}, ${knee.x + 3.8} ${knee.y + 8}, ${knee.x + 3.8} ${knee.y}
    C ${knee.x + 3.8} ${knee.y - 8}, ${shoulder.x + 5.5} ${shoulder.y + 10}, ${shoulder.x + 5.5} ${shoulder.y}
    Z
  `;

  // Open path for stroke (stops below shoulder to avoid harsh seam lines across body)
  const strokePath = `
    M ${shoulder.x - 5.5} ${shoulder.y + 4}
    C ${shoulder.x - 5.0} ${shoulder.y + 10}, ${knee.x - 4.0} ${knee.y - 8}, ${knee.x - 3.5} ${knee.y}
    C ${knee.x - 3.0} ${knee.y + 8}, ${heelX + 0.5} ${fetlockY - 4}, ${heelX + 0.2} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 4}, ${knee.x + 3.8} ${knee.y + 8}, ${knee.x + 3.8} ${knee.y}
    C ${knee.x + 3.8} ${knee.y - 8}, ${shoulder.x + 5.5} ${shoulder.y + 10}, ${shoulder.x + 5.5} ${shoulder.y + 4}
  `;

  return { fillPath, strokePath };
}

function getRearLegPaths(
  hip: Joint2D,
  stifle: Joint2D,
  hock: Joint2D,
  fetlock: Joint2D,
  hoof: Joint2D
) {
  const toeX = hoof.x + 4.5;
  const heelX = hoof.x - 3.5;
  const fetlockY = hoof.y - 6.0;
  const hockTipX = hock.x - 5.0;
  const hockFrontX = hock.x + 4.0;

  const fillPath = `
    M ${hip.x - 6.5} ${hip.y}
    C ${hip.x - 7.5} ${hip.y + 10}, ${hockTipX - 1.2} ${hock.y - 12}, ${hockTipX} ${hock.y}
    C ${hockTipX + 1.2} ${hock.y + 8}, ${heelX + 0.6} ${fetlockY - 4}, ${heelX + 0.2} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 4}, ${hockFrontX} ${hock.y + 6}, ${hockFrontX} ${hock.y}
    C ${hockFrontX} ${hock.y - 8}, ${stifle.x + 4.0} ${stifle.y - 4}, ${hip.x + 5.5} ${hip.y}
    Z
  `;

  const strokePath = `
    M ${hip.x - 6.5} ${hip.y + 4}
    C ${hip.x - 7.5} ${hip.y + 10}, ${hockTipX - 1.2} ${hock.y - 12}, ${hockTipX} ${hock.y}
    C ${hockTipX + 1.2} ${hock.y + 8}, ${heelX + 0.6} ${fetlockY - 4}, ${heelX + 0.2} ${fetlockY}
    L ${heelX} ${hoof.y}
    L ${toeX} ${hoof.y}
    L ${toeX - 0.4} ${fetlockY}
    C ${toeX - 0.2} ${fetlockY - 4}, ${hockFrontX} ${hock.y + 6}, ${hockFrontX} ${hock.y}
    C ${hockFrontX} ${hock.y - 8}, ${stifle.x + 4.0} ${stifle.y - 4}, ${hip.x + 5.5} ${hip.y + 4}
  `;

  return { fillPath, strokePath };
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
  renderMode = 'photo',
}) => {
  // Gait phases: FL (0), RL (PI/2), FR (PI), RR (3PI/2)
  const baseAmp = isWalking ? 13.5 : 0;
  const flPhase = walkPhase;
  const rlPhase = walkPhase + Math.PI * 0.5;
  const frPhase = walkPhase + Math.PI;
  const rrPhase = walkPhase + Math.PI * 1.5;

  // Bovine locomotion kinematics & smooth lameness weighting
  const limpBob = isLimping && isWalking ? Math.sin(rrPhase) * 3.4 : 0;
  const limpHead = isLimping && isWalking ? Math.sin(rrPhase + 0.4) * 3.2 : 0;

  const bodyBobY = (Math.sin(walkPhase * 2) * (isWalking ? 1.5 : 0)) + limpBob;
  const headTilt = (Math.sin(walkPhase * 2 + 0.2) * (isWalking ? 1.2 : 0)) + limpHead;
  const tailSway = Math.sin(walkPhase * 1.2) * (isWalking ? 3.6 : 0);

  const rrAmp = isLimping && isWalking ? 5.5 : baseAmp;

  // Joint Anchors attached to cow anatomy
  // Front legs attach at brisket/elbow level (X = 124, Y = 64)
  // Rear legs attach at pelvis/hip level (X = 44, Y = 48)
  const pivotFR: Joint2D = { x: 124, y: 64 + bodyBobY };
  const pivotFL: Joint2D = { x: 133, y: 62 + bodyBobY };
  const pivotRR: Joint2D = { x: 44, y: 48 + bodyBobY };
  const pivotRL: Joint2D = { x: 48, y: 46 + bodyBobY };

  // Calculate leg articulations (with natural standing stance support)
  const legFR = calcFrontLeg(pivotFR, frPhase, baseAmp, isWalking, 124);
  const legFL = calcFrontLeg(pivotFL, flPhase, baseAmp, isWalking, 133);
  const legRR = calcRearLeg(pivotRR, rrPhase, rrAmp, isWalking, isLimping, {
    stifleX: 50,
    hockX: 34,
    hoofX: 38,
  });
  const legRL = calcRearLeg(pivotRL, rlPhase, baseAmp, isWalking, false, {
    stifleX: 54,
    hockX: 42,
    hoofX: 46,
  });

  const frPaths = getFrontLegPaths(legFR.shoulder, legFR.knee, legFR.fetlock, legFR.hoof);
  const flPaths = getFrontLegPaths(legFL.shoulder, legFL.knee, legFL.fetlock, legFL.hoof);
  const rrPaths = getRearLegPaths(legRR.hip, legRR.stifle, legRR.hock, legRR.fetlock, legRR.hoof);
  const rlPaths = getRearLegPaths(legRL.hip, legRL.stifle, legRL.hock, legRL.fetlock, legRL.hoof);

  // Anatomical Pose Estimation Keypoints (Russello 22 / Bovine Osteology Schema)
  const snout: Joint2D = { x: 182, y: 48 + bodyBobY + headTilt * 0.4 };
  const nostril: Joint2D = { x: 179, y: 47 + bodyBobY + headTilt * 0.4 };
  const eye: Joint2D = { x: 167, y: 32 + bodyBobY + headTilt * 0.3 };
  const poll: Joint2D = { x: 158, y: 22 + bodyBobY + headTilt * 0.2 };
  const earTip: Joint2D = { x: 178, y: 28 + bodyBobY + headTilt * 0.2 };
  const jaw: Joint2D = { x: 160, y: 49 + bodyBobY + headTilt * 0.3 };
  const throat: Joint2D = { x: 151, y: 44 + bodyBobY + headTilt * 0.2 };
  const midNeck: Joint2D = { x: 138, y: 34 + bodyBobY };
  const withers: Joint2D = { x: 124, y: 27 + bodyBobY };
  const midSpine: Joint2D = { x: 90, y: 28.5 + bodyBobY };
  const hip: Joint2D = { x: 55, y: 28 + bodyBobY };
  const pinBone: Joint2D = { x: 26, y: 33 + bodyBobY };
  const tailBase: Joint2D = { x: 26, y: 34 + bodyBobY };

  // Styling & Theme (High-tech cybernetic dairy aesthetic)
  const isAlertState = isFlagged || isAlert;
  const strokeColor = isAlertState ? '#ff3b30' : '#f8fafc';
  const bodyBaseFill = isAlertState ? '#dc2626' : '#ffffff';
  const bodyBaseOpacity = isAlertState ? 0.85 : 0.98;
  const patchFill = isAlertState ? '#2a060e' : '#080c16';
  const patchOpacity = isAlertState ? 0.95 : 0.92;
  const patchEdgeColor = isAlertState ? '#ef4444' : '#38bdf8';
  const patchEdgeOpacity = isAlertState ? 0.65 : 0.22;
  const filterGlow = isAlertState
    ? 'drop-shadow(0 0 14px rgba(239,68,68,0.85))'
    : 'drop-shadow(0 0 5px rgba(255,255,255,0.38))';

  // Respiratory pulse for Cow 2 (Fever & Lungs)
  const lungPulse = showFeverLungs ? 1 + Math.sin(walkPhase * 3.2) * 0.05 : 1;
  const feverWave = showFeverLungs ? (walkPhase * 16) % 36 : 0;

  // Mastitis pulse for Cow 3
  const udderPulse = showMastitisUdder ? (walkPhase * 14) % 24 : 0;

  // Limp reticle pulse for Cow 1
  const limpPulse = isLimping ? (walkPhase * 14) % 24 : 0;

  // --------------------------------------------------------------------------
  // AUTHENTIC HOLSTEIN FRIESIAN ANATOMICAL CONTOUR (Bovine Topline & Body)
  // 100% matched to reference photograph:
  // - Pin bone (tuber ischii) at X=26, Y=33
  // - Hook bone (tuber coxae) at X=55, Y=28
  // - Level, muscular chine & loin at X=90, Y=28.5
  // - Withers crest (u vai nhô cao vững chãi) at X=124, Y=27
  // - Crest of neck rising gracefully to poll at X=158, Y=22
  // - Forehead & bridge of nose sloping smoothly to broad muzzle at X=182, Y=48
  // - Ruminant jawline from chin (179, 54.5) to angle of jaw (159, 49)
  // - Elegant undulating dewlap from throat (151, 44) to brisket (124, 70.5)
  // - Deep brisket chest expanding into deep cylindrical barrel belly (74, 75)
  // - Full flesh-pink dairy udder attached firmly at X=73..43 with 4 teats
  // --------------------------------------------------------------------------
  const bodyContour = `
    M 26 33
    C 35 31, 45 29, 55 28
    C 72 28.5, 94 29, 108 28.5
    C 114 28, 120 27, 124 27
    C 134 26, 146 24, 158 22
    C 163 23, 168 28, 172 35
    C 176 41, 180 44, 182 48
    C 183.5 50.5, 182.5 53.5, 179 54.5
    C 177.5 55, 175 55, 173 54
    C 168 53, 163 51, 159 49
    C 155 46.5, 153 45, 151 44
    C 146 48, 141 55, 136 63
    C 132 67, 128 69.5, 124 70.5
    C 119 71.5, 111 72.5, 103 74
    C 94 76, 84 76.5, 74 75
    C 68 76, 62 78.5, 56 81
    C 48 81, 44 76, 43 66
    C 40 60, 36 54, 32 46
    C 28 42, 26 38, 26 33
    Z
  `;

  // True Bovine Anatomical Lung Organ Contour (filling thoracic cavity inside ribcage)
  const lungsAnatomicalContour = `
    M 124 35
    C 118 34.8, 105 34.8, 90 35
    C 86 36, 84 41, 86 47
    C 88 54, 94 60, 102 62
    C 109 62.5, 114 60, 118 55
    C 122 52, 125 47, 126 42
    Z
  `;

  // Swollen Mastitis Rear Quarter - situated directly on the rear quarter of the udder bag
  const mastitisSwollenQuarterContour = `
    M 56 75
    C 57 78, 56 82, 53.5 84.5
    L 53.5 90.5
    C 52.5 91.3, 49.5 91.3, 48.5 90.5
    L 48.5 83.5
    C 45 81, 44 76, 44 68
    C 47 70, 52 72.5, 56 75
    Z
  `;

  
  // Diagnostic Overlay Helpers (Usable in both Photo and Vector CAD modes)
  const renderFeverLungs = () => {
    if (!showFeverLungs) return null;
    return (
      <g className="transition-all duration-300">
        {/* Thoracic rib cage anatomical guidelines */}
        <g stroke="#ff5500" strokeWidth="0.7" strokeOpacity="0.35" strokeDasharray="3 2" fill="none">
          <path d="M 124 32 C 126 41, 127 50, 122 60" />
          <path d="M 117 33 C 119 42, 119 52, 114 62" />
          <path d="M 110 33.5 C 111 43, 111 53, 106 64" />
          <path d="M 103 34 C 103 44, 102 54, 98 65" />
          <path d="M 96 34.5 C 96 44, 94 54, 90 65" />
        </g>

        {/* Lungs anatomical silhouette in ribcage */}
        <g transform={`translate(108, 48) scale(${lungPulse}) translate(-108, -48)`}>
          {/* Diffuse thoracic fever radiation */}
          <ellipse cx="108" cy="48" rx="26" ry="18" fill={`url(#lungThermal-${id})`} opacity="0.35" />

          {/* Trachea descending through thoracic inlet into carina */}
          <path
            d="M 151 44 C 139 49, 127 51, 116 51"
            fill="none"
            stroke="#ffff00"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M 151 44 C 139 49, 127 51, 116 51"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Tracheal cartilage rings */}
          <line x1="145" y1="45" x2="144" y2="48" stroke="#ff3300" strokeWidth="0.8" />
          <line x1="138" y1="47.5" x2="137" y2="50.5" stroke="#ff3300" strokeWidth="0.8" />
          <line x1="131" y1="49.5" x2="130" y2="52.5" stroke="#ff3300" strokeWidth="0.8" />
          <line x1="124" y1="50.5" x2="123" y2="53.5" stroke="#ff3300" strokeWidth="0.8" />

          {/* TRUE DUAL BOVINE LUNGS: Left lung (far silhouette with depth) */}
          <path
            d="
              M 124 35
              C 118 34.8, 105 34.8, 90 35
              C 86 36, 84 41, 86 47
              C 88 54, 94 60, 102 62
              C 109 62.5, 114 60, 118 55
              C 122 52, 125 47, 126 42
              Z
            "
            fill="#ff4400"
            fillOpacity="0.35"
            stroke="#ff7700"
            strokeWidth="1.0"
          />

          {/* Right Lung: Solid Anatomical Organ Contour */}
          <path
            d={lungsAnatomicalContour}
            fill={`url(#lungThermal-${id})`}
            stroke="#ffea00"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Interlobar Fissure Lines */}
          <path d="M 120 36 C 119 42, 117 48, 114 54" fill="none" stroke="#ffe600" strokeWidth="1.2" strokeOpacity="0.85" />
          <path d="M 114 54 C 110 57, 106 60, 104 63" fill="none" stroke="#ffe600" strokeWidth="1.2" strokeOpacity="0.85" />

          {/* Bronchial Tree */}
          <path d="M 122 49 C 124 46, 126 43, 127 40" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 116 51 C 108 48, 98 45, 90 42" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 116 51 C 114 53, 110 55, 107 57" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />

          {/* Hierarchical Bronchial Branches */}
          <path
            d="
              M 124 43 L 127 39
              M 125 45 L 128 47
              M 120 48 L 122 52
              M 112 51 L 114 56
              M 109 53 L 107 58
              M 110 46 L 108 40
              M 105 45 L 102 38
              M 104 47 L 100 52
              M 98 45 L 95 39
              M 97 46 L 94 52
              M 93 43 L 88 41
              M 92 44 L 88 48
            "
            fill="none"
            stroke="#ffffdd"
            strokeWidth="0.9"
            strokeLinecap="round"
          />

          {/* Illuminated terminal alveoli clusters */}
          <g fill="#ffff00" stroke="#ff0000" strokeWidth="0.5">
            <circle cx="127" cy="39" r="1.3" />
            <circle cx="128" cy="47" r="1.2" />
            <circle cx="122" cy="52" r="1.1" />
            <circle cx="114" cy="56" r="1.2" />
            <circle cx="107" cy="58" r="1.3" />
            <circle cx="108" cy="40" r="1.2" />
            <circle cx="102" cy="38" r="1.3" />
            <circle cx="100" cy="52" r="1.2" />
            <circle cx="95" cy="39" r="1.3" />
            <circle cx="94" cy="52" r="1.3" />
            <circle cx="88" cy="41" r="1.2" />
            <circle cx="88" cy="48" r="1.2" />
          </g>
        </g>

        {/* Head & Muzzle Fever Heat Glow */}
        <ellipse cx="178" cy="47" rx="14" ry="11" fill={`url(#headFever-${id})`} />
        <circle
          cx="180"
          cy="48"
          r={4.2 + Math.sin(walkPhase * 6) * 1.0}
          fill="#ff2200"
          fillOpacity={0.88 + Math.sin(walkPhase * 6) * 0.12}
        />

        {/* Thermal Wave Rings around head */}
        <circle
          cx="178"
          cy="47"
          r={10 + feverWave}
          fill="none"
          stroke="#ff3b30"
          strokeWidth="1.0"
          strokeOpacity={Math.max(0, 0.8 - feverWave / 36)}
        />

        {/* Thermal Sweep Scan Line */}
        <line
          x1={84 + ((walkPhase * 16) % 96)}
          y1="22"
          x2={84 + ((walkPhase * 16) % 96)}
          y2="74"
          stroke="#ff3b30"
          strokeWidth="1.2"
          strokeDasharray="2 2"
          strokeOpacity="0.75"
        />
      </g>
    );
  };

  const renderMastitisUdder = () => {
    if (!showMastitisUdder) return null;
    return (
      <g className="transition-all duration-300">
        {/* Glowing mastitis thermal aura centered on udder rear quarter */}
        <ellipse cx="53" cy="81" rx="16" ry="12" fill={`url(#mastitisGrad-${id})`} opacity="0.45" />

        {/* Swollen rear quarter hotspot (Enlarged inflamed quarter) */}
        <path
          d={mastitisSwollenQuarterContour}
          fill={`url(#mastitisGrad-${id})`}
          stroke="#ffea00"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Inflamed glandular parenchyma lobules */}
        <g fill="#ffffff" stroke="#ff0055" strokeWidth="0.6">
          <circle cx="52" cy="77" r="1.3" />
          <circle cx="48" cy="78" r="1.3" />
          <circle cx="51" cy="82" r="1.4" />
          <circle cx="46" cy="82" r="1.1" />
          <circle cx="51.5" cy="86" r="1.2" />
          <circle cx="49" cy="89" r="1.0" />
        </g>

        {/* Concentric inflammation shockwaves */}
        <circle
          cx="52"
          cy="82"
          r={6 + udderPulse}
          fill="none"
          stroke="#ef4444"
          strokeWidth="1.4"
          strokeOpacity={1 - udderPulse / 24}
        />
        <circle
          cx="52"
          cy="82"
          r={12 + udderPulse}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="1.0"
          strokeOpacity={Math.max(0, 0.85 - udderPulse / 24)}
        />
        <circle
          cx="52"
          cy="82"
          r={18 + udderPulse}
          fill="none"
          stroke="#fb7185"
          strokeWidth="0.8"
          strokeOpacity={Math.max(0, 0.6 - udderPulse / 24)}
        />
      </g>
    );
  };

  return (
    <div
      className={`relative w-full h-full select-none pointer-events-none transition-all duration-300 ${className}`}
      style={style}
    >
      {/* ================= 1. FLOATING BARS / HUD LABELS ================= */}
      {/* A. Bounding Box & AI Target Bracket (Displayed during flagged overview) */}
      {isFlagged && (
        <div className="absolute -inset-3 border border-red-500/80 rounded-lg pointer-events-none animate-pulse">
          {/* Tech Corner Brackets */}
          <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-red-400" />
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-red-400" />
          <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-red-400" />
          <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-red-400" />

          {/* Top Detection Tag */}
          {!alertTitle && (
            <div className="absolute -top-5 left-0 flex items-center gap-1.5 bg-red-950/90 border border-red-500/80 px-2 py-0.5 rounded text-[10px] font-mono text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.6)]">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
              <span className="font-bold">COW #{cowTag}</span>
              <span className="text-red-400/80">· CONF: 98.6%</span>
            </div>
          )}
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
            <div className="mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-[9px] font-mono text-amber-300">
              <span className="truncate">{alertMetric}</span>
              <span className="text-neutral-400 shrink-0">LOC: PEN-B4</span>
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
          {/* Thermal Lung Gradient */}
          <radialGradient id={`lungThermal-${id}`} cx="75%" cy="65%" r="75%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="20%" stopColor="#ffff00" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#ff4400" stopOpacity="0.90" />
            <stop offset="75%" stopColor="#dc2626" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.75" />
          </radialGradient>

          {/* Head Fever Glow */}
          <radialGradient id={`headFever-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff2200" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#ff6600" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ff0000" stopOpacity="0.0" />
          </radialGradient>

          {/* Mastitis Quarter Gradient */}
          <radialGradient id={`mastitisGrad-${id}`} cx="50%" cy="55%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="25%" stopColor="#ffff00" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ff0055" stopOpacity="0.90" />
            <stop offset="80%" stopColor="#dc2626" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#881337" stopOpacity="0.75" />
          </radialGradient>

          {/* Clip path conforming exactly to the Holstein body */}
          <clipPath id={`cowClip-${id}`}>
            <path d={bodyContour} />
          </clipPath>

          {/* Authentic Dairy Udder Soft Flesh-Pink Gradient */}
          <linearGradient id={`udderGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isAlertState ? '#f87171' : '#fdf2f8'} />
            <stop offset="50%" stopColor={isAlertState ? '#ef4444' : '#fce7f3'} />
            <stop offset="100%" stopColor={isAlertState ? '#dc2626' : '#f472b6'} />
          </linearGradient>

          {/* Leg dark hoof gradient */}
          <linearGradient id={`hoofGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* ================= 🐄 PHOTOREALISTIC MODE (Authentic Real Cow with Diagnostic HUD) ================= */}
        {renderMode === 'photo' ? (
          <g transform={`translate(0, ${bodyBobY})`}>
            {/* 1. Ground Contact Shadow with Gaussian Blur */}
            <ellipse
              cx="98"
              cy="128"
              rx="68"
              ry="6"
              fill="#000000"
              fillOpacity="0.75"
              style={{ filter: 'blur(3.5px)' }}
            />

            {/* 2. Authentic High-Resolution Holstein Dairy Cow Cutout */}
            <image
              href="/media/real_cow_cutout.png"
              x="0"
              y="0"
              width="200"
              height="135"
              preserveAspectRatio="xMidYMid meet"
              className={isAlertState ? 'brightness-105 contrast-105' : ''}
            />

            {/* 3. Red Warning Aura & Translucent Wash in Flagged/Alert State */}
            {isAlertState && (
              <path
                d={REAL_COW_OUTLINE}
                fill="#ef4444"
                fillOpacity="0.25"
                stroke="#ef4444"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-pulse"
              />
            )}

            {/* 4. Laser Contour Trace (Spawns cow during Stage 2 stroke-drawing animation) */}
            {isDrawing && (
              <path
                d={REAL_COW_OUTLINE}
                pathLength={650}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-cow-draw"
                style={{
                  filter: 'drop-shadow(0 0 6px #38bdf8)',
                }}
              />
            )}

            {/* 5. Real Cow Diagnostic Overlays: Cow 2 Lungs & Cow 3 Udder Heatmaps */}
            {renderFeverLungs()}
            {renderMastitisUdder()}
          </g>
        ) : (
          /* ================= 📐 VECTOR CAD MODE ================= */
          <>
            {/* ================= FAR LIMBS (Rendered behind body) ================= */}
        <g>
          {/* Far Front Leg (FL) */}
          <path
            d={flPaths.fillPath}
            fill={isAlertState ? '#dc2626' : '#cbd5e1'}
            fillOpacity={isAlertState ? 0.35 : 0.65}
          />
          <path
            d={flPaths.strokePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeOpacity={0.45}
            strokeLinejoin="round"
          />
          <path
            d={`M ${legFL.hoof.x - 3.5} ${legFL.hoof.y} L ${legFL.hoof.x + 4.5} ${legFL.hoof.y} L ${legFL.hoof.x + 3.8} ${legFL.hoof.y - 5.0} L ${legFL.hoof.x - 3.0} ${legFL.hoof.y - 4.5} Z`}
            fill={`url(#hoofGrad-${id})`}
            opacity="0.65"
          />

          {/* Far Rear Leg (RL) */}
          <path
            d={rlPaths.fillPath}
            fill={isAlertState ? '#dc2626' : '#cbd5e1'}
            fillOpacity={isAlertState ? 0.35 : 0.65}
          />
          <path
            d={rlPaths.strokePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeOpacity={0.45}
            strokeLinejoin="round"
          />
          <path
            d={`M ${legRL.hoof.x - 3.5} ${legRL.hoof.y} L ${legRL.hoof.x + 4.5} ${legRL.hoof.y} L ${legRL.hoof.x + 3.8} ${legRL.hoof.y - 5.0} L ${legRL.hoof.x - 3.0} ${legRL.hoof.y - 4.5} Z`}
            fill={`url(#hoofGrad-${id})`}
            opacity="0.65"
          />
        </g>

        {/* ================= MAIN COW TORSO, HEAD, UDDER, TAIL ================= */}
        <g transform={`translate(0, ${bodyBobY})`}>
          {/* Body Base Coat + Holstein Friesian Pied Markings (Clipped to body) */}
          <g clipPath={`url(#cowClip-${id})`}>
            {/* Base Coat: Solid pristine white dairy fur (or red warning glow) */}
            <rect
              x="0"
              y="0"
              width="200"
              height="135"
              fill={bodyBaseFill}
              fillOpacity={bodyBaseOpacity}
            />

            {/* A. Neck & Shoulder Double-Lobe Black Patch (from reference image) */}
            <path
              d="
                M 158 22
                C 150 24, 142 26, 134 27
                C 133 35, 131 43, 136 51
                C 140 56, 146 55, 149 47
                C 152 43, 155 37, 158 31
                Z
              "
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />
            <path
              d="
                M 134 27
                C 128 33, 126 43, 130 53
                C 133 59, 138 63, 143 57
                C 145 53, 140 47, 136 39
                C 135 33, 134 29, 134 27
                Z
              "
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />
            {/* Cheek & Temple patch (around eye, framing white blaze) */}
            <path
              d="
                M 156 24
                C 161 26, 166 31, 168 37
                C 164 45, 156 49, 152 45
                C 149 40, 151 31, 156 24
                Z
              "
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />

            {/* B. The Great Mid-Rib Holstein Saddle Patch (from reference image) */}
            <path
              d="
                M 68 28.5
                C 74 34, 70 44, 75 52
                C 79 58, 86 63, 93 64
                C 100 65, 106 60, 109 52
                C 112 44, 115 50, 118 45
                C 121 38, 118 31, 112 28.5
                C 98 29.5, 84 29, 68 28.5
                Z
              "
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />

            {/* C. Standalone Rump / Flank Patch (from reference image) */}
            <path
              d="
                M 34 38
                C 34 32, 40 31, 46 33
                C 51 36, 51 44, 46 48
                C 40 51, 34 46, 34 38
                Z
              "
              fill={patchFill}
              fillOpacity={patchOpacity}
              stroke={patchEdgeColor}
              strokeWidth="0.8"
              strokeOpacity={patchEdgeOpacity}
            />

            {/* D. White Blaze down the center of the forehead */}
            <path
              d="
                M 158 22
                C 162 23, 166 26, 170 30
                C 174 35, 177 40, 179 45
                C 177 46, 174 46, 171 44
                C 169 39, 165 35, 162 30
                C 159 27, 158 24, 158 22
                Z
              "
              fill="#ffffff"
              fillOpacity="0.96"
            />

            {/* Subtle Milk Vein (Tĩnh mạch sữa nổi đặc trưng ở thành bụng bò sữa cao sản) */}
            <path
              d="M 72 74 C 82 75.5, 92 74, 102 71 C 110 68.5, 116 68, 122 66"
              fill="none"
              stroke={isAlertState ? '#f87171' : '#38bdf8'}
              strokeWidth="0.9"
              strokeOpacity="0.45"
              strokeDasharray="4 2"
            />
          </g>

          {/* ================= DEDICATED ANATOMICAL UDDER LAYER ================= */}
          <g id={`udder-${id}`}>
            {/* Flesh-pink Udder Base Bag */}
            <path
              d="
                M 73 74.8
                C 68 76, 64 78.5, 62 81.5
                C 58 82, 54 82, 51 81
                C 46 79.5, 44 74, 43 66
                C 48 69, 58 71.5, 66 73.5
                C 69 74.2, 71 74.5, 73 74.8
                Z
              "
              fill={`url(#udderGrad-${id})`}
              fillOpacity={isAlertState ? 0.9 : 0.85}
              stroke={isAlertState ? '#ef4444' : '#f472b6'}
              strokeWidth="0.8"
              strokeOpacity="0.5"
            />

            {/* Far teats (Núm vú thùy đối diện - tạo chiều sâu 4 núm vú tách bạch) */}
            <path
              d="M 65.5 80 L 65.5 85 C 65.5 85.8, 63.8 85.8, 63.8 85 L 63.8 80"
              fill={isAlertState ? '#dc2626' : '#fda4af'}
              fillOpacity={0.75}
              stroke={strokeColor}
              strokeWidth="0.7"
            />
            <path
              d="M 54.5 79.5 L 54.5 84.5 C 54.5 85.3, 52.8 85.3, 52.8 84.5 L 52.8 79.5"
              fill={isAlertState ? '#dc2626' : '#fda4af'}
              fillOpacity={0.75}
              stroke={strokeColor}
              strokeWidth="0.7"
            />

            {/* Near front teat */}
            <path
              d="M 61 81.5 L 61 87 C 61 88.2, 63.4 88.2, 63.4 87 L 63.4 81.5 Z"
              fill={`url(#udderGrad-${id})`}
              stroke={strokeColor}
              strokeWidth="0.8"
              strokeOpacity={0.85}
            />
            <ellipse
              cx="62.2"
              cy="87.2"
              rx="1.1"
              ry="0.6"
              fill="#f43f5e"
              fillOpacity={isAlertState ? 0.4 : 0.85}
            />

            {/* Near rear teat */}
            <path
              d="M 51 81 L 51 86.5 C 51 87.7, 53.4 87.7, 53.4 86.5 L 53.4 81 Z"
              fill={`url(#udderGrad-${id})`}
              stroke={strokeColor}
              strokeWidth="0.8"
              strokeOpacity={0.85}
            />
            <ellipse
              cx="52.2"
              cy="86.7"
              rx="1.1"
              ry="0.6"
              fill="#f43f5e"
              fillOpacity={isAlertState ? 0.4 : 0.85}
            />

            {/* Udder Medial Suspensory Groove */}
            <path
              d="M 57 74.5 C 56.5 76.5, 56.2 79, 56.2 81.5"
              fill="none"
              stroke={isAlertState ? '#ef4444' : '#f472b6'}
              strokeWidth="0.8"
              strokeOpacity="0.6"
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
            d={`M 26 34 C 25 49, 24 67, ${25 + tailSway} 84`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.0' : '1.6'}
            strokeLinecap="round"
          />
          {/* Tail Brush Switch (Chùm lông chóp đuôi mềm mại) */}
          <path
            d={`M ${25 + tailSway} 84 C ${21 + tailSway} 90, ${20 + tailSway} 98, ${25 + tailSway} 102 C ${29 + tailSway} 98, ${28 + tailSway} 90, ${25 + tailSway} 84 Z`}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={0.9}
            stroke={strokeColor}
            strokeWidth="1.2"
          />

          {/* ================= BOVINE EARS ================= */}
          {/* Far Ear (Pointing up-left from poll) */}
          <path
            d="M 156 22 C 153 17, 147 13.5, 143 13 C 144 16.5, 148 20, 153 22.5 Z"
            fill={isAlertState ? '#dc2626' : patchFill}
            fillOpacity={isAlertState ? 0.85 : 0.95}
            stroke={strokeColor}
            strokeWidth="1.2"
          />
          <path
            d="M 154 21 C 151 17.5, 147 15, 144 14.5 C 145 17, 149 19, 152 21.3 Z"
            fill={isAlertState ? '#ef4444' : '#fda4af'}
            fillOpacity="0.6"
          />

          {/* Near Ear (Lateral, extending horizontally to the right as in reference photo) */}
          <path
            d="M 164 26 C 171 25.5, 177 27, 182 29.5 C 179 32.5, 173 33.5, 166 30.5 Z"
            fill={isAlertState ? '#dc2626' : patchFill}
            fillOpacity={isAlertState ? 0.85 : 0.95}
            stroke={strokeColor}
            strokeWidth="1.3"
          />
          <path
            d="M 165 27 C 171 26.5, 176 27.8, 180 29.8 C 177 31.8, 173 32.5, 167 30 Z"
            fill={isAlertState ? '#ef4444' : '#fda4af'}
            fillOpacity="0.65"
          />

          {/* ================= LIVESTOCK EAR TAG (Thẻ tai màu cam/đỏ đặc trưng từ ảnh mẫu) ================= */}
          <g id={`earTag-${id}`}>
            {/* Connector Pin piercing ear cartilage */}
            <line
              x1="174"
              y1="30.5"
              x2="174"
              y2="33"
              stroke="#334155"
              strokeWidth="0.9"
            />
            <circle cx="174" cy="31" r="0.8" fill="#0f172a" />

            {/* High-visibility Orange Tag Blade */}
            <polygon
              points="171,33 177,33 178.5,42 169.5,42"
              fill={isAlertState ? '#ef4444' : '#f97316'}
              stroke={isAlertState ? '#b91c1c' : '#c2410c'}
              strokeWidth="0.6"
            />
            {/* Inner Tag Emboss Highlight */}
            <polygon
              points="171.8,33.8 176.2,33.8 177.5,41.2 170.5,41.2"
              fill="none"
              stroke={isAlertState ? '#fca5a5' : '#fed7aa'}
              strokeWidth="0.3"
              strokeOpacity="0.7"
            />
            {/* Fastener Stud */}
            <circle cx="174" cy="34.3" r="0.75" fill="#0f172a" />
            <circle cx="174.2" cy="34.1" r="0.25" fill="#94a3b8" />

            {/* Printed Livestock ID (Micro-typography) */}
            <text
              x="174"
              y="39.7"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="2.8"
              fontWeight="900"
              fontFamily="ui-monospace, monospace"
              letterSpacing="-0.02em"
            >
              {cowTag.slice(-4)}
            </text>

            {/* IoT Smart Sensor Beacon Indicator */}
            <circle
              cx="176.5"
              cy="34.7"
              r="0.5"
              fill={isAlertState ? '#ffffff' : '#22c55e'}
            />
          </g>

          {/* Expressive Eye & Brow (High contrast on cheek patch) */}
          <ellipse cx="167" cy="32" rx="2.4" ry="1.8" fill={strokeColor} />
          <ellipse cx="167.4" cy="32" rx="1.5" ry="1.2" fill="#030712" />
          <circle cx="168" cy="31.5" r="0.55" fill="#ffffff" />
          <path
            d="M 164 29.5 C 166 28.5, 170 29.5, 172 31"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.9"
            strokeLinecap="round"
          />

          {/* Muzzle Flesh-Pink Pad */}
          <path
            d="M 178 45.5 C 181 45.5, 183 47, 183 49.5 C 183 51.5, 181 53.5, 177 54 C 174 54.2, 171 53, 171 51 C 171 48.5, 174 45.8, 178 45.5 Z"
            fill={isAlertState ? '#ef4444' : '#fda4af'}
            fillOpacity={isAlertState ? 0.5 : 0.75}
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeOpacity="0.6"
          />

          {/* Dual Nostrils & Muzzle Line */}
          <ellipse cx="179" cy="47.5" rx="1.4" ry="1.1" fill={strokeColor} />
          <ellipse cx="182" cy="46.5" rx="0.9" ry="1.2" fill={strokeColor} />
          <path
            d="M 180.5 51 C 178 52, 175 52.2, 172 51.8"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeLinecap="round"
          />

          {/* Subtle Jawline & Dewlap Fold Creases */}
          <path
            d="M 167 51 C 161 52.5, 157 52, 153 48"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeOpacity="0.35"
          />
          <path
            d="M 151 44 C 146 49, 141 55, 136 63"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeOpacity="0.4"
          />
          <path
            d="M 147 48 C 143 53, 139 59, 133 66"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.7"
            strokeDasharray="3 2"
            strokeOpacity="0.3"
          />

          {renderFeverLungs()}

          {renderMastitisUdder()}
        </g>

        {/* ================= NEAR LIMBS (Rendered in front of body) ================= */}
        <g>
          {/* Near Front Leg (FR) */}
          <path
            d={frPaths.fillPath}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.45 : 0.95}
          />
          {/* Forearm / Knee Black Spot from Holstein reference photo */}
          <path
            d={`M ${legFR.knee.x - 3.5} ${legFR.knee.y - 8} C ${legFR.knee.x - 4.2} ${legFR.knee.y - 1}, ${legFR.knee.x - 3.2} ${legFR.knee.y + 3}, ${legFR.knee.x + 3.4} ${legFR.knee.y + 2} C ${legFR.knee.x + 3.8} ${legFR.knee.y - 3}, ${legFR.knee.x + 3.2} ${legFR.knee.y - 8}, ${legFR.knee.x - 3.5} ${legFR.knee.y - 8} Z`}
            fill={patchFill}
            fillOpacity={patchOpacity}
          />
          <path
            d={frPaths.strokePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.6' : '2.0'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.95}
          />
          {/* Cloven Hoof with dark horn gradient */}
          <path
            d={`M ${legFR.hoof.x - 3.5} ${legFR.hoof.y} L ${legFR.hoof.x + 4.5} ${legFR.hoof.y} L ${legFR.hoof.x + 3.8} ${legFR.hoof.y - 5.0} L ${legFR.hoof.x - 3.0} ${legFR.hoof.y - 4.5} Z`}
            fill={`url(#hoofGrad-${id})`}
            stroke={strokeColor}
            strokeWidth="0.8"
            strokeOpacity="0.85"
          />
          <line
            x1={legFR.hoof.x + 0.6}
            y1={legFR.hoof.y}
            x2={legFR.hoof.x + 0.6}
            y2={legFR.hoof.y - 4.2}
            stroke={strokeColor}
            strokeWidth="0.6"
            strokeOpacity="0.7"
          />

          {/* Near Rear Leg (RR) - INJURED LIMB FOR COW 1 */}
          <path
            d={rrPaths.fillPath}
            fill={isAlertState ? '#dc2626' : strokeColor}
            fillOpacity={isAlertState ? 0.45 : 0.95}
          />
          <path
            d={rrPaths.strokePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isAlertState ? '2.6' : '2.0'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.95}
          />
          {/* Cloven Hoof (Highlighted red when limping) */}
          <path
            d={`M ${legRR.hoof.x - 3.5} ${legRR.hoof.y} L ${legRR.hoof.x + 4.5} ${legRR.hoof.y} L ${legRR.hoof.x + 3.8} ${legRR.hoof.y - 5.0} L ${legRR.hoof.x - 3.0} ${legRR.hoof.y - 4.5} Z`}
            fill={`url(#hoofGrad-${id})`}
            stroke={isLimping ? '#ef4444' : strokeColor}
            strokeWidth={isLimping ? '1.4' : '0.8'}
            strokeOpacity="0.9"
          />
          <line
            x1={legRR.hoof.x + 0.6}
            y1={legRR.hoof.y}
            x2={legRR.hoof.x + 0.6}
            y2={legRR.hoof.y - 4.2}
            stroke={isLimping ? '#ef4444' : strokeColor}
            strokeWidth="0.6"
            strokeOpacity="0.7"
          />
        </g>
          </>
        )}

        {/* ================= COW 1: POSE SKELETON & LAMENESS TARGET ================= */}
        {showSkeleton && (
          <g className="transition-all duration-300">
            {/* A. Skeleton Connecting Bones (Neon Cyan strictly along bovine osteology) */}
            <g
              stroke="#00f0ff"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.85"
            >
              {/* Cranial / Facial Chain */}
              <line x1={snout.x} y1={snout.y} x2={nostril.x} y2={nostril.y} />
              <line x1={nostril.x} y1={nostril.y} x2={eye.x} y2={eye.y} />
              <line x1={eye.x} y1={eye.y} x2={poll.x} y2={poll.y} />
              <line x1={poll.x} y1={poll.y} x2={earTip.x} y2={earTip.y} />
              <line x1={poll.x} y1={poll.y} x2={jaw.x} y2={jaw.y} />
              <line x1={jaw.x} y1={jaw.y} x2={throat.x} y2={throat.y} />

              {/* Cervical Vertebrae (C1-C7) */}
              <line x1={poll.x} y1={poll.y} x2={midNeck.x} y2={midNeck.y} />
              <line x1={midNeck.x} y1={midNeck.y} x2={withers.x} y2={withers.y} />

              {/* Spine / Pelvis Chain */}
              <line x1={withers.x} y1={withers.y} x2={midSpine.x} y2={midSpine.y} />
              <line x1={midSpine.x} y1={midSpine.y} x2={hip.x} y2={hip.y} />
              <line x1={hip.x} y1={hip.y} x2={pinBone.x} y2={pinBone.y} />
              <line x1={pinBone.x} y1={pinBone.y} x2={tailBase.x} y2={tailBase.y} />
              <line
                x1={tailBase.x}
                y1={tailBase.y}
                x2={25 + tailSway}
                y2={84 + bodyBobY}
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
              <circle cx={jaw.x} cy={jaw.y} r="2.0" />
              <circle cx={throat.x} cy={throat.y} r="2.0" />
              <circle cx={midNeck.x} cy={midNeck.y} r="2.2" />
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
                <circle cx="0" cy="0" r="5" fill="#ef4444" fillOpacity="0.85" />
                <circle
                  cx="0"
                  cy="0"
                  r={8 + limpPulse}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.6"
                  strokeOpacity={Math.max(0, 1 - limpPulse / 24)}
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

                {/* High-contrast Telemetry Badge */}
                <g transform="translate(18, -8)">
                  <rect
                    x="0"
                    y="0"
                    width="125"
                    height="16"
                    rx="3"
                    fill="#050508"
                    fillOpacity="0.88"
                    stroke="#ff3b30"
                    strokeWidth="0.8"
                  />
                  <text
                    x="6"
                    y="11"
                    fill="#ff3b30"
                    fontSize="7.5"
                    fontFamily="monospace"
                    fontWeight="bold"
                    letterSpacing="0.05em"
                  >
                    RIGHT HIND [PAIN DETECTED]
                  </text>
                </g>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

export default Cow2D;
