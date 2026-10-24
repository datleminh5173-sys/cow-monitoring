import fs from 'fs';

function getFrontLegJoints(shoulder, phase, amp, isWalking) {
  const sinP = Math.sin(phase);
  const swing = sinP * amp;
  const kneeFlex = isWalking && sinP > 0 ? sinP * 16 : 0;
  
  const upperAngle = swing;
  const lowerAngle = swing - kneeFlex;
  
  const upperLen = 27;
  const lowerLen = 27;
  
  const upperRad = (upperAngle * Math.PI) / 180;
  const lowerRad = (lowerAngle * Math.PI) / 180;
  
  const knee = {
    x: shoulder.x + Math.sin(upperRad) * upperLen,
    y: shoulder.y + Math.cos(upperRad) * upperLen,
  };
  
  let hoof = {
    x: knee.x + Math.sin(lowerRad) * lowerLen,
    y: knee.y + Math.cos(lowerRad) * lowerLen,
  };
  
  const groundY = 118;
  if (sinP > 0) {
    hoof.y = Math.min(groundY - sinP * 3.5, hoof.y);
  } else {
    hoof.y = groundY;
  }
  
  return { shoulder, knee, hoof };
}

function getRearLegJoints(hip, phase, amp, isWalking, isHurt = false) {
  const sinP = Math.sin(phase);
  let swing = sinP * amp;
  if (isHurt) {
    swing = sinP * amp * 0.45 - 2.0;
  }
  
  const hockFlex = isWalking && sinP > 0 ? sinP * 14 : 0;
  
  const thighAngle = -6 + swing;
  const shankAngle = 4 + swing - (isHurt ? 0 : hockFlex);
  
  const thighLen = 32;
  const shankLen = 30;
  
  const thighRad = (thighAngle * Math.PI) / 180;
  const shankRad = (shankAngle * Math.PI) / 180;
  
  const hock = {
    x: hip.x + Math.sin(thighRad) * thighLen - 2.8,
    y: hip.y + Math.cos(thighRad) * thighLen,
  };
  
  let hoof = {
    x: hock.x + Math.sin(shankRad) * shankLen + 1.8,
    y: hock.y + Math.cos(shankRad) * shankLen,
  };
  
  const groundY = 118;
  if (sinP > 0) {
    hoof.y = Math.min(groundY - sinP * (isHurt ? 2.0 : 4.0), hoof.y);
  } else {
    hoof.y = groundY;
  }
  
  return { hip, hock, hoof };
}

function drawLegPolygon(p1, p2, hoof, isRear = false) {
  const toeX = hoof.x + 3.8;
  const heelX = hoof.x - 3.2;
  const fetlockY = hoof.y - 5.5;

  if (isRear) {
    const hockTipX = p2.x - 4.5;
    const hockFrontX = p2.x + 2.8;
    return `
      M ${p1.x - 5.5} ${p1.y}
      C ${p1.x - 7} ${p1.y + 12}, ${hockTipX - 1.2} ${p2.y - 10}, ${hockTipX} ${p2.y}
      L ${heelX + 0.6} ${fetlockY}
      L ${heelX} ${hoof.y}
      L ${toeX} ${hoof.y}
      L ${toeX - 0.4} ${fetlockY}
      L ${hockFrontX} ${p2.y + 2}
      C ${hockFrontX + 1.2} ${p2.y - 12}, ${p1.x + 6.5} ${p1.y + 16}, ${p1.x + 6} ${p1.y}
      Z
    `;
  } else {
    return `
      M ${p1.x - 4.5} ${p1.y}
      C ${p1.x - 4.5} ${p1.y + 10}, ${p2.x - 3.2} ${p2.y - 8}, ${p2.x - 2.8} ${p2.y}
      L ${heelX + 0.6} ${fetlockY}
      L ${heelX} ${hoof.y}
      L ${toeX} ${hoof.y}
      L ${toeX - 0.4} ${fetlockY}
      L ${p2.x + 3.2} ${p2.y}
      C ${p2.x + 3.2} ${p2.y - 8}, ${p1.x + 4.5} ${p1.y + 10}, ${p1.x + 4.5} ${p1.y}
      Z
    `;
  }
}

function renderCowSvg({
  id = 1,
  cowTag = '01',
  isFlagged = false,
  isAlert = false,
  showSkeleton = false,
  isLimping = false,
  showFeverLungs = false,
  showMastitisUdder = false,
  walkPhase = 0,
  isWalking = true,
}) {
  const baseAmp = isWalking ? 12 : 0;
  const flPhase = walkPhase;
  const rlPhase = walkPhase + Math.PI * 0.5;
  const frPhase = walkPhase + Math.PI;
  const rrPhase = walkPhase + Math.PI * 1.5;

  let bodyBobY = Math.sin(walkPhase * 2) * (isWalking ? 1.4 : 0);
  let headTilt = Math.sin(walkPhase * 2 + 0.3) * (isWalking ? 1.0 : 0);
  let tailSway = Math.sin(walkPhase) * (isWalking ? 2.8 : 0);

  let rrAmp = baseAmp;
  if (isLimping && isWalking) {
    const sinRR = Math.sin(rrPhase);
    rrAmp = 5;
    if (sinRR > 0.1) {
      bodyBobY = -4.2;
      headTilt = -3.6;
    } else {
      bodyBobY = 2.2;
      headTilt = 1.4;
    }
  }

  const pivotFR = { x: 116, y: 65 + bodyBobY };
  const pivotFL = { x: 124, y: 63 + bodyBobY };
  const pivotRR = { x: 45, y: 58 + bodyBobY };
  const pivotRL = { x: 53, y: 56 + bodyBobY };

  const legFR = getFrontLegJoints(pivotFR, frPhase, baseAmp, isWalking);
  const legFL = getFrontLegJoints(pivotFL, flPhase, baseAmp, isWalking);
  const legRR = getRearLegJoints(pivotRR, rrPhase, rrAmp, isWalking, isLimping);
  const legRL = getRearLegJoints(pivotRL, rlPhase, baseAmp, isWalking, false);

  const pathFR = drawLegPolygon(legFR.shoulder, legFR.knee, legFR.hoof, false);
  const pathFL = drawLegPolygon(legFL.shoulder, legFL.knee, legFL.hoof, false);
  const pathRR = drawLegPolygon(legRR.hip, legRR.hock, legRR.hoof, true);
  const pathRL = drawLegPolygon(legRL.hip, legRL.hock, legRL.hoof, true);

  const snout = { x: 177, y: 46 + bodyBobY + headTilt };
  const eye = { x: 164, y: 34 + bodyBobY + headTilt };
  const poll = { x: 153, y: 25 + bodyBobY + headTilt };
  const withers = { x: 122, y: 30 + bodyBobY };
  const midSpine = { x: 86, y: 33 + bodyBobY };
  const hip = { x: 48, y: 30 + bodyBobY };
  const pinBone = { x: 25, y: 36 + bodyBobY };
  const tailBase = { x: 25, y: 38 + bodyBobY };

  let strokeColor = '#f8fafc';
  let bodyFill = '#ffffff';
  let bodyFillOpacity = 0.12; // Translucent frosted dairy white
  let patchFill = '#020617';
  let patchOpacity = 0.85;
  let legFillOpacity = 0.22;
  let filterGlow = 'drop-shadow(0 0 6px rgba(255,255,255,0.4))';

  if (isFlagged || isAlert) {
    strokeColor = '#ff3b30';
    bodyFill = '#dc2626';
    bodyFillOpacity = 0.52;
    patchFill = '#3b0712';
    patchOpacity = 0.9;
    legFillOpacity = 0.38;
    filterGlow = 'drop-shadow(0 0 16px rgba(239,68,68,0.9))';
  }

  const lungPulse = showFeverLungs ? 1 + Math.sin(walkPhase * 2.8) * 0.08 : 1;
  const udderPulse = showMastitisUdder ? (walkPhase * 12) % 24 : 0;

  const bodyContour = `
    M 25 36
    C 31 32, 40 29.5, 48 30
    C 68 31.5, 90 33, 106 33
    C 112 33, 117 30, 122 30
    C 133 29, 143 26.5, 153 25
    C 157 24.5, 160 25.5, 164 28.5
    C 169 32.5, 173 38.5, 177 43
    C 179 45.5, 179 48, 176 49.5
    C 174 51, 171 52, 168 52
    C 162 51.5, 156 52.5, 150 55.5
    C 142 60, 135 65, 128 68.5
    C 122 71, 116 72, 112 72
    C 100 76.5, 84 78, 70 76
    C 66 75.5, 64 74, 63 73
    C 62 78.5, 60 84, 57 85
    L 57 88.5 L 55 88.5 L 55 85.2
    C 53 85.8, 51 85.8, 49 85.2
    L 49 88.5 L 47 88.5 L 47 84.5
    C 43 82.5, 41 77, 40 71.5
    C 38 66, 35 61, 32 54
    C 28 46, 25 41, 25 36
    Z
  `;

  const udderHotspotContour = `
    M 63 73
    C 62 78.5, 60 84, 57 85
    L 57 88.5 L 55 88.5 L 55 85.2
    C 53 85.8, 51 85.8, 49 85.2
    L 49 88.5 L 47 88.5 L 47 84.5
    C 43 82.5, 41 77, 40 71.5
    Z
  `;

  return `
    <svg viewBox="0 0 200 135" style="filter: ${filterGlow}; width: 100%; height: 100%; overflow: visible;">
      <defs>
        <radialGradient id="lungGlow-${id}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffff00" stop-opacity="0.95" />
          <stop offset="35%" stop-color="#ff5500" stop-opacity="0.85" />
          <stop offset="70%" stop-color="#dc2626" stop-opacity="0.5" />
          <stop offset="100%" stop-color="#dc2626" stop-opacity="0.0" />
        </radialGradient>
        <radialGradient id="headFever-${id}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff2200" stop-opacity="0.95" />
          <stop offset="60%" stop-color="#ff6600" stop-opacity="0.6" />
          <stop offset="100%" stop-color="#ff0000" stop-opacity="0.0" />
        </radialGradient>
        <radialGradient id="udderGlow-${id}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff0066" stop-opacity="0.95" />
          <stop offset="40%" stop-color="#f43f5e" stop-opacity="0.75" />
          <stop offset="80%" stop-color="#e11d48" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#be123c" stop-opacity="0.0" />
        </radialGradient>
        <clipPath id="cowClip-${id}">
          <path d="${bodyContour}" />
        </clipPath>
      </defs>

      <!-- 1. FAR LIMBS -->
      <g>
        <path
          d="${pathFL}"
          fill="${isFlagged ? '#dc2626' : strokeColor}"
          fill-opacity="${legFillOpacity * 0.4}"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '2.2' : '1.8'}"
          stroke-opacity="0.45"
          stroke-linejoin="round"
        />
        <path
          d="${pathRL}"
          fill="${isFlagged ? '#dc2626' : strokeColor}"
          fill-opacity="${legFillOpacity * 0.4}"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '2.2' : '1.8'}"
          stroke-opacity="0.45"
          stroke-linejoin="round"
        />
      </g>

      <!-- 2. NEAR LIMBS (Tucked under body contour) -->
      <g>
        <path
          d="${pathFR}"
          fill="${isFlagged ? '#dc2626' : strokeColor}"
          fill-opacity="${legFillOpacity}"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '3.0' : '2.4'}"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-opacity="0.95"
        />
        <path
          d="${pathRR}"
          fill="${isFlagged ? '#dc2626' : strokeColor}"
          fill-opacity="${legFillOpacity}"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '3.0' : '2.4'}"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-opacity="0.95"
        />
      </g>

      <!-- 3. MAIN COW TORSO & HEAD -->
      <g transform="translate(0, ${bodyBobY})">
        <!-- Body Base + Holstein Spots (Clipped) -->
        <g clip-path="url(#cowClip-${id})">
          <rect x="0" y="0" width="200" height="135" fill="${bodyFill}" fill-opacity="${bodyFillOpacity}" />

          <!-- Large Mid-Rib Holstein Saddle Patch -->
          <path
            d="M 68 31.5 C 72 41, 66 51, 74 60 C 80 67, 88 68, 93 61 C 98 54, 104 63, 108 58 C 112 51, 110 37, 106 33 C 94 33, 80 32, 68 31.5 Z"
            fill="${patchFill}"
            fill-opacity="${patchOpacity}"
            stroke="${isFlagged ? '#ef4444' : '#38bdf8'}"
            stroke-width="0.9"
            stroke-opacity="${isFlagged ? 0.75 : 0.4}"
          />
          <!-- Hip / Rump Patch -->
          <path
            d="M 25 36 C 30 35, 40 31, 47 30.5 C 45 42, 37 48, 41 57 C 36 61, 29 56, 27 49 C 25 43, 25 39, 25 36 Z"
            fill="${patchFill}"
            fill-opacity="${patchOpacity}"
            stroke="${isFlagged ? '#ef4444' : '#38bdf8'}"
            stroke-width="0.9"
            stroke-opacity="${isFlagged ? 0.75 : 0.4}"
          />
          <!-- Shoulder / Neck Patch -->
          <path
            d="M 118 30 C 122 39, 127 48, 131 55 C 137 53, 144 47, 140 38 C 137 33, 130 29.5, 124 29.5 Z"
            fill="${patchFill}"
            fill-opacity="${patchOpacity}"
            stroke="${isFlagged ? '#ef4444' : '#38bdf8'}"
            stroke-width="0.9"
            stroke-opacity="${isFlagged ? 0.75 : 0.4}"
          />
          <!-- Crown / Ear Patch -->
          <path
            d="M 148 25.5 C 151 31, 156 35, 158 32 C 159 28, 157 25, 153 25 Z"
            fill="${patchFill}"
            fill-opacity="${patchOpacity}"
            stroke="${isFlagged ? '#ef4444' : '#38bdf8'}"
            stroke-width="0.9"
            stroke-opacity="${isFlagged ? 0.75 : 0.4}"
          />
        </g>

        <!-- Body Outer Contour -->
        <path
          d="${bodyContour}"
          fill="none"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '3.0' : '2.4'}"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Tail (swaying) -->
        <path
          d="M 25 37 C 23 54, 23 72, ${24 + tailSway} 88"
          fill="none"
          stroke="${strokeColor}"
          stroke-width="${isFlagged ? '2.2' : '1.8'}"
          stroke-linecap="round"
        />
        <!-- Tail Brush Switch -->
        <path
          d="M ${24 + tailSway} 88 C ${21 + tailSway} 93, ${21 + tailSway} 101, ${24 + tailSway} 104 C ${27 + tailSway} 101, ${27 + tailSway} 93, ${24 + tailSway} 88 Z"
          fill="${isFlagged ? '#dc2626' : strokeColor}"
          fill-opacity="0.85"
          stroke="${strokeColor}"
          stroke-width="1.2"
        />

        <!-- Ear -->
        <path
          d="M 152 25 C 145 22, 137 23, 135 26.5 C 137 30, 144 29.5, 150 27.5 Z"
          fill="${isFlagged ? '#dc2626' : patchFill}"
          fill-opacity="${isFlagged ? 0.8 : 0.95}"
          stroke="${strokeColor}"
          stroke-width="1.8"
        />
        <path
          d="M 149 26 C 144 24, 139 25, 138 26.8 C 139 28.5, 144 28, 148 27 Z"
          fill="${isFlagged ? '#ef4444' : '#38bdf8'}"
          fill-opacity="0.35"
        />

        <!-- Eye & Brow -->
        <ellipse cx="164" cy="34" rx="2.5" ry="1.8" fill="${strokeColor}" />
        <ellipse cx="164.6" cy="34" rx="1.5" ry="1.2" fill="#030712" />
        <circle cx="165.2" cy="33.4" r="0.6" fill="#ffffff" />
        <path d="M 161 31.5 C 164 30.5, 167 31.5, 169 33" fill="none" stroke="${strokeColor}" stroke-width="1" stroke-linecap="round" />

        <!-- Nostril & Muzzle Line -->
        <path d="M 175 46 C 176 46.5, 175.5 48, 174 48" fill="none" stroke="${strokeColor}" stroke-width="1.2" stroke-linecap="round" />

        <!-- Subtle Shoulder Crease -->
        <path d="M 122 34 C 124 44, 126 54, 122 63" fill="none" stroke="${strokeColor}" stroke-width="0.9" stroke-dasharray="3 2" stroke-opacity="0.35" />

        <!-- COW 2: THERMAL LUNGS OVERLAY -->
        ${
          showFeverLungs
            ? `
          <g>
            <g transform="translate(104, 53) scale(${lungPulse}) translate(-104, -53)">
              <ellipse cx="104" cy="53" rx="19" ry="13" fill="url(#lungGlow-${id})" />
              <path
                d="M 112 42 C 108 46, 107 51, 109 61 C 107 63, 98 63, 95 57 C 92 51, 95 44, 105 44 Z"
                fill="#ff2200"
                fill-opacity="0.85"
                stroke="#ffea00"
                stroke-width="1.2"
              />
              <path
                d="M 112 42 C 114 46, 116 51, 115 61 C 117 63, 122 63, 124 57 C 126 51, 123 44, 115 44 Z"
                fill="#ff4400"
                fill-opacity="0.85"
                stroke="#ffea00"
                stroke-width="1.2"
              />
              <path
                d="M 112 42 L 112 50 M 112 48 L 104 53 M 112 48 L 118 53"
                fill="none"
                stroke="#ffffff"
                stroke-width="0.9"
                stroke-linecap="round"
              />
            </g>

            <ellipse cx="166" cy="39" rx="15" ry="11" fill="url(#headFever-${id})" />
            <circle cx="174" cy="46" r="4.5" fill="#ff2200" fill-opacity="0.9" />

            <line
              x1="${88 + ((walkPhase * 15) % 88)}"
              y1="24"
              x2="${88 + ((walkPhase * 15) % 88)}"
              y2="76"
              stroke="#ff3b30"
              stroke-width="1.2"
              stroke-dasharray="2 2"
              stroke-opacity="0.75"
            />
          </g>
        `
            : ''
        }

        <!-- COW 3: MASTITIS UDDER OVERLAY -->
        ${
          showMastitisUdder
            ? `
          <g>
            <ellipse cx="53" cy="80" rx="15" ry="11" fill="url(#udderGlow-${id})" />
            <path
              d="${udderHotspotContour}"
              fill="#ff0066"
              fill-opacity="0.9"
              stroke="#ffea00"
              stroke-width="1.5"
            />
            <circle
              cx="53"
              cy="82"
              r="${6 + udderPulse}"
              fill="none"
              stroke="#ef4444"
              stroke-width="1.2"
              stroke-opacity="${1 - udderPulse / 24}"
            />
            <circle
              cx="53"
              cy="82"
              r="${12 + udderPulse}"
              fill="none"
              stroke="#f43f5e"
              stroke-width="0.9"
              stroke-opacity="${Math.max(0, 0.85 - udderPulse / 24)}"
            />
          </g>
        `
            : ''
        }
      </g>

      <!-- 4. POSE SKELETON (COW 1) -->
      ${
        showSkeleton
          ? `
        <g>
          <!-- Skeleton Lines -->
          <g stroke="#00f0ff" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.85">
            <!-- Spine Chain -->
            <line x1="${snout.x}" y1="${snout.y}" x2="${eye.x}" y2="${eye.y}" />
            <line x1="${eye.x}" y1="${eye.y}" x2="${poll.x}" y2="${poll.y}" />
            <line x1="${poll.x}" y1="${poll.y}" x2="${withers.x}" y2="${withers.y}" />
            <line x1="${withers.x}" y1="${withers.y}" x2="${midSpine.x}" y2="${midSpine.y}" />
            <line x1="${midSpine.x}" y1="${midSpine.y}" x2="${hip.x}" y2="${hip.y}" />
            <line x1="${hip.x}" y1="${hip.y}" x2="${pinBone.x}" y2="${pinBone.y}" />
            <line x1="${pinBone.x}" y1="${pinBone.y}" x2="${tailBase.x}" y2="${tailBase.y}" />
            <line x1="${tailBase.x}" y1="${tailBase.y}" x2="${24 + tailSway}" y2="${96 + bodyBobY}" />

            <!-- Forelimbs -->
            <line x1="${withers.x}" y1="${withers.y}" x2="${legFR.shoulder.x}" y2="${legFR.shoulder.y}" />
            <line x1="${legFR.shoulder.x}" y1="${legFR.shoulder.y}" x2="${legFR.knee.x}" y2="${legFR.knee.y}" />
            <line x1="${legFR.knee.x}" y1="${legFR.knee.y}" x2="${legFR.hoof.x}" y2="${legFR.hoof.y}" />

            <line x1="${withers.x}" y1="${withers.y}" x2="${legFL.shoulder.x}" y2="${legFL.shoulder.y}" stroke-opacity="0.4" />
            <line x1="${legFL.shoulder.x}" y1="${legFL.shoulder.y}" x2="${legFL.knee.x}" y2="${legFL.knee.y}" stroke-opacity="0.4" />
            <line x1="${legFL.knee.x}" y1="${legFL.knee.y}" x2="${legFL.hoof.x}" y2="${legFL.hoof.y}" stroke-opacity="0.4" />

            <!-- Hindlimbs -->
            <line x1="${hip.x}" y1="${hip.y}" x2="${legRL.hip.x}" y2="${legRL.hip.y}" stroke-opacity="0.4" />
            <line x1="${legRL.hip.x}" y1="${legRL.hip.y}" x2="${legRL.hock.x}" y2="${legRL.hock.y}" stroke-opacity="0.4" />
            <line x1="${legRL.hock.x}" y1="${legRL.hock.y}" x2="${legRL.hoof.x}" y2="${legRL.hoof.y}" stroke-opacity="0.4" />

            <!-- Rear Right (Hurt) -->
            <line x1="${hip.x}" y1="${hip.y}" x2="${legRR.hip.x}" y2="${legRR.hip.y}" />
            <line x1="${legRR.hip.x}" y1="${legRR.hip.y}" x2="${legRR.hock.x}" y2="${legRR.hock.y}" />
            <line x1="${legRR.hock.x}" y1="${legRR.hock.y}" x2="${legRR.hoof.x}" y2="${legRR.hoof.y}" stroke="#ff3b30" stroke-width="2.4" />
          </g>

          <!-- Joint Dots -->
          <g fill="#00f0ff">
            <circle cx="${snout.x}" cy="${snout.y}" r="2.5" />
            <circle cx="${eye.x}" cy="${eye.y}" r="2.5" />
            <circle cx="${poll.x}" cy="${poll.y}" r="2.5" />
            <circle cx="${withers.x}" cy="${withers.y}" r="3" />
            <circle cx="${midSpine.x}" cy="${midSpine.y}" r="2.5" />
            <circle cx="${hip.x}" cy="${hip.y}" r="3" />
            <circle cx="${pinBone.x}" cy="${pinBone.y}" r="2.5" />

            <circle cx="${legFR.shoulder.x}" cy="${legFR.shoulder.y}" r="2.5" />
            <circle cx="${legFR.knee.x}" cy="${legFR.knee.y}" r="2.5" />
            <circle cx="${legFR.hoof.x}" cy="${legFR.hoof.y}" r="2.5" />

            <circle cx="${legRR.hip.x}" cy="${legRR.hip.y}" r="2.5" />
            <circle cx="${legRR.hock.x}" cy="${legRR.hock.y}" r="2.5" />
          </g>

          <!-- RED RETICLE TARGET ON HURT RIGHT HIND FOOT -->
          ${
            isLimping
              ? `
            <g transform="translate(${legRR.hoof.x}, ${legRR.hoof.y})">
              <circle cx="0" cy="0" r="5" fill="#ef4444" fill-opacity="0.8" />
              <circle cx="0" cy="0" r="14" fill="none" stroke="#ef4444" stroke-width="1.8" />
              <circle cx="0" cy="0" r="22" fill="none" stroke="#ef4444" stroke-width="1" stroke-dasharray="3 3" />
              <line x1="-16" y1="0" x2="16" y2="0" stroke="#ff3b30" stroke-width="1.5" />
              <line x1="0" y1="-16" x2="0" y2="16" stroke="#ff3b30" stroke-width="1.5" />
              <text x="20" y="4" fill="#ff3b30" font-size="8" font-family="monospace" font-weight="bold">
                RIGHT HIND [PAIN DETECTED]
              </text>
            </g>
          `
              : ''
          }
        </g>
      `
          : ''
      }
    </svg>
  `;
}

// Render 4 phases of normal walk cycle to verify motion smoothness
const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { background: #000000; color: #fff; font-family: system-ui, -apple-system, sans-serif; padding: 24px; margin: 0; }
    h1 { font-size: 20px; font-weight: 700; margin-bottom: 20px; color: #38bdf8; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
    .card { background: #05070f; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; }
    .card-title { font-size: 13px; font-family: monospace; color: #94a3b8; margin-bottom: 12px; font-weight: 600; }
    .cow-wrap { width: 100%; height: 200px; display: flex; align-items: center; justify-content: center; }
  </style>
</head>
<body>
  <h1>Holstein Friesian Cow Walk Cycle & Diagnoses - v5</h1>
  <div class="grid">
    <div class="card">
      <div class="card-title">1. NORMAL HOLSTEIN COW (WALKING PHASE 0.0)</div>
      <div class="cow-wrap">${renderCowSvg({ id: 1, walkPhase: 0.0 })}</div>
    </div>
    <div class="card">
      <div class="card-title">2. COW 1: POSE SKELETON & LIMPING (PHASE 1.5 - HURT RR)</div>
      <div class="cow-wrap">${renderCowSvg({ id: 2, isFlagged: true, showSkeleton: true, isLimping: true, walkPhase: 1.5 })}</div>
    </div>
    <div class="card">
      <div class="card-title">3. COW 2: HIGH FEVER & RESPIRATORY LUNGS (PHASE 3.14)</div>
      <div class="cow-wrap">${renderCowSvg({ id: 3, isFlagged: true, showFeverLungs: true, walkPhase: 3.14 })}</div>
    </div>
    <div class="card">
      <div class="card-title">4. COW 3: CLINICAL MASTITIS UDDER INFLAMMATION (PHASE 4.71)</div>
      <div class="cow-wrap">${renderCowSvg({ id: 4, isFlagged: true, showMastitisUdder: true, walkPhase: 4.71 })}</div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync('d:/DU_AN_DAT/cow-monitoring/web/test_preview.html', html);
console.log('Generated test_preview.html v5');
